import {combineRepertoire,personalRepertoire} from './personal-repertoire.mjs';
import {validDocument} from './workspace-domain.mjs';

const copy=value=>value===undefined?undefined:JSON.parse(JSON.stringify(value));
const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonical(value[key])])):value;
export const sameValue=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
const itemsEqual=(a,b)=>sameValue([...a].sort((x,y)=>x.id.localeCompare(y.id)),[...b].sort((x,y)=>x.id.localeCompare(y.id)));
export const sameSongs=(a,b)=>itemsEqual(a.songs,b.songs);
export const sameLists=(a,b)=>itemsEqual(a.sets,b.sets);
function hash(value){let n=2166136261;for(const c of JSON.stringify(canonical(value)))n=Math.imul(n^c.charCodeAt(0),16777619);return (n>>>0).toString(16);}

function compatibleEntity(base,local,remote,kind){
 if(!base||!local||!remote)return null;
 const result={id:local.id};
 const groups=kind==='song'?[['title'],['artist'],['tonality'],['lyrics','lyricFormats']]:[['name'],['order']];
 for(const group of groups){
  const select=obj=>Object.fromEntries(group.filter(key=>obj[key]!==undefined).map(key=>[key,obj[key]]));
  const b=select(base),l=select(local),r=select(remote);
  const chosen=sameValue(l,r)||sameValue(r,b)?l:sameValue(l,b)?r:null;
  if(!chosen)return null;Object.assign(result,copy(chosen));
 }
 return result;
}
function mergeItems(kind,base,local,remote,choices,conflicts){
 const known=base!==undefined,b=new Map((base||[]).map(x=>[x.id,x])),l=new Map(local.map(x=>[x.id,x])),r=new Map(remote.map(x=>[x.id,x]));
 const ids=[...new Set([...remote,...local,...(base||[])].map(x=>x.id))];
 const occupied=new Map([...remote,...local].map(x=>[x.id,x]));const result=[];
 const add=value=>{if(value&&!result.some(item=>item.id===value.id))result.push(copy(value));};
 for(const id of ids){
  const bv=b.get(id),lv=l.get(id),rv=r.get(id);
  if(sameValue(lv,rv)){add(lv);continue;}
  if(known&&sameValue(lv,bv)){add(rv);continue;}
  if(known&&sameValue(rv,bv)){add(lv);continue;}
  const compatible=known?compatibleEntity(bv,lv,rv,kind):null;
  if(compatible){add(compatible);continue;}
  const key=kind+':'+id;
  const conflict={key,kind,id,name:lv?.title||rv?.title||lv?.name||rv?.name||'Sin nombre',local:copy(lv),remote:copy(rv),reason:!lv||!rv?'deletion':known?'edit':'legacy'};
  conflicts.push(conflict);
  const choice=choices[key];
  if(choice==='remote'){add(rv);continue;}
  if(choice==='local'||!choice){add(lv);continue;}
  if(choice!=='both')throw Error('Elegí cómo conservar cada cambio.');
  add(lv||rv);if(!lv||!rv)continue;
  const nameKey=kind==='song'?'title':'name',max=kind==='song'?200:100;
  const duplicate={...copy(rv),[nameKey]:rv[nameKey].slice(0,max-16)+' (otra versión)'};
  let candidate=id.slice(0,65)+'-copy-'+hash(rv),suffix=0;
  while(occupied.has(candidate)&&!sameValue({...duplicate,id:candidate},occupied.get(candidate)))candidate=id.slice(0,60)+'-copy-'+hash(rv)+'-'+(++suffix);
  duplicate.id=candidate;occupied.set(candidate,duplicate);add(duplicate);
 }
 return result;
}

// Undefined baseline means an old cache without a common ancestor. A null
// personal baseline means that no personal row existed: an empty known base.
export function mergeRepertoire({local,remoteLibrary,remotePersonal,baseLibrary,basePersonal,libraryDirty=false,personalDirty=false,editable=true,choices={}}){
 const conflicts=[];
 const songs=libraryDirty&&editable?mergeItems('song',baseLibrary?.songs,local.songs,remoteLibrary.songs,choices,conflicts):libraryDirty?copy(local.songs):copy(remoteLibrary.songs);
 const own=personalRepertoire(local),remote=remotePersonal||{sets:[],activeSet:''};
 let sets=personalDirty?mergeItems('set',basePersonal===null?[]:basePersonal?.sets,own.sets,remote.sets,choices,conflicts):copy(remotePersonal?.sets||own.sets);
 const unresolved=conflicts.filter(item=>!choices[item.key]);
 // Never silently turn a delete-versus-edit decision into a fresh blank list.
 if(!sets.length)sets=[{id:'default',name:'Mi primer show',order:[]}];
 const activeSet=sets.some(set=>set.id===local.activeSet)?local.activeSet:sets[0].id;
 const doc=combineRepertoire({songs,order:[]},{sets,activeSet});
 if(!validDocument(doc))throw Error('La combinación supera los límites del repertorio. Elegí una versión para los elementos en conflicto.');
 return {doc,conflicts,unresolved};
}

export function recoverRepertoire(current,backup){
 const songs=copy(current.songs),sets=copy(current.sets),mapping=new Map();
 const uniqueId=(prefix,value,items)=>{let id=prefix.slice(0,64)+'-recovered-'+hash(value),suffix=0;while(items.some(item=>item.id===id))id=prefix.slice(0,60)+'-recovered-'+hash(value)+'-'+(++suffix);return id;};
 for(const song of backup.songs){
  const existing=songs.find(item=>item.id===song.id);
  if(existing&&sameValue(existing,song)){mapping.set(song.id,song.id);continue;}
  const restored=copy(song);
  if(existing){restored.id=uniqueId(song.id,song,songs);restored.title=song.title.slice(0,185)+' (recuperada)';}
  songs.push(restored);mapping.set(song.id,restored.id);
 }
 for(const set of backup.sets){const restored={...copy(set),id:uniqueId(set.id,[set,[...mapping]],sets),name:set.name.slice(0,85)+' (recuperada)',order:set.order.map(id=>mapping.get(id)).filter(Boolean)};sets.push(restored);}
 const doc=combineRepertoire({songs,order:[]},{sets,activeSet:current.activeSet});
 if(!validDocument(doc))throw Error('La copia supera el espacio disponible del repertorio. Podés exportarla para conservarla.');return doc;
}

export function mergeLatestRepertoire(args){
 const preview=mergeRepertoire(args);
 if(!preview.unresolved.length)return preview;
 const choices=Object.fromEntries(preview.unresolved.map(item=>[item.key,'remote']));
 return mergeRepertoire({...args,choices});
}

// Apply only what the displayed editor changed. A refresh can arrive between
// rendering a song and pressing Save: untouched newer cloud songs must survive.
export function applyLibraryEdit(current,previous,next,editable=true){
 const base=copy(current),local=copy(current);
 base.songs=copy(previous.songs);local.songs=copy(next.songs);
 base.sets=base.sets.map(set=>set.id===base.activeSet?{...set,order:copy(previous.order)}:set);
 local.sets=local.sets.map(set=>set.id===local.activeSet?{...set,order:copy(next.order)}:set);
 const args={local,remoteLibrary:current,remotePersonal:personalRepertoire(current),baseLibrary:base,basePersonal:personalRepertoire(base),libraryDirty:!sameSongs(previous,next),personalDirty:!sameValue(previous.order,next.order),editable};
 const preview=mergeRepertoire(args),choices=Object.fromEntries(preview.unresolved.map(item=>[item.key,'local']));
 return mergeRepertoire({...args,choices}).doc;
}
