import { validateLibrary } from './domain.mjs';
export function blankDocument(){return {songs:[],order:[],sets:[{id:'default',name:'Mi primer show',order:[]}],activeSet:'default'};}
export function validDocument(doc){return validateLibrary(doc)&&Array.isArray(doc.sets)&&doc.sets.length>0&&doc.sets.length<=100&&doc.sets.every(s=>typeof s.id==='string'&&typeof s.name==='string'&&s.name.trim()&&s.name.length<=100&&validateLibrary({songs:doc.songs,order:s.order}))&&new Set(doc.sets.map(s=>s.id)).size===doc.sets.length&&doc.sets.some(s=>s.id===doc.activeSet);}
export function mergeLibrary(doc,library){
 if(!validateLibrary(library))throw Error('Repertorio inválido.');
 const ids=new Set(library.songs.map(s=>s.id));
 return {...doc,songs:library.songs,order:library.order,sets:doc.sets.map(s=>({...s,order:s.id===doc.activeSet?library.order:s.order.filter(id=>ids.has(id))}))};
}
export function selectSet(doc,id){const set=doc.sets.find(s=>s.id===id);if(!set)throw Error('No existe el show.');return {...doc,activeSet:id,order:[...set.order]};}
export function storageScope(user,project){if(!user||!project)throw Error('Falta la cuenta o el proyecto.');return 'playlist-musicos:'+encodeURIComponent(user)+':'+encodeURIComponent(project);}
export function canEdit(role){return role==='owner'||role==='editor';}
export function shareSnapshot(doc,setId){const set=doc.sets.find(s=>s.id===setId);if(!set)throw Error('No existe el show.');return {name:set.name,songs:set.order.map(id=>doc.songs.find(s=>s.id===id)).filter(Boolean)};}
