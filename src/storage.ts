import {assertPlanCapacity} from './subscription-plans.mjs';
import {migrateLegacyVisualPreferences} from './app-preferences';
import {cloud,rpc,rpcForAccount} from './cloud';
import {blankDocument,validDocument,mergeLibrary,storageScope,canEdit} from './workspace-domain.mjs';
import {personalRepertoire,sharedLibrary,combineRepertoire,validPersonal} from './personal-repertoire.mjs';
import {mergeLatestRepertoire,applyLibraryEdit,recoverRepertoire,sameValue,sameSongs,sameLists} from './sync-merge.mjs';
import {createId} from './id.mjs';
import type {Library} from './data';
export type Document=Library&{sets:{id:string;name:string;order:string[]}[];activeSet:string};
export type Project={id:string;name:string;kind:'solo'|'band';role:'owner'|'editor'|'viewer'};
type Cache={doc:Document;revision:number;dirty:boolean;personalRevision?:number;personalDirty?:boolean;baseLibrary?:Document;basePersonal?:ReturnType<typeof personalRepertoire>|null};
type Context={scope:string;user:string;project:Project;cache:Cache;notify:()=>void;status:(message:string)=>void;deferred:boolean};
let context:Context|null=null;
let queue:Promise<unknown>=Promise.resolve();
function db():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const r=indexedDB.open('playlist-musicos-private',1);r.onupgradeneeded=()=>r.result.createObjectStore('records');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
export async function record<T>(key:string,value?:T):Promise<T|undefined>{const d=await db();return new Promise((resolve,reject)=>{const t=d.transaction('records',value===undefined?'readonly':'readwrite');const r=value===undefined?t.objectStore('records').get(key):t.objectStore('records').put(value,key);t.oncomplete=()=>{d.close();resolve(value===undefined?r.result:value);};t.onerror=()=>{d.close();reject(t.error);};t.onabort=()=>{d.close();reject(t.error);};});}
export async function removeRecord(key:string){const d=await db();return new Promise<void>((resolve,reject)=>{const t=d.transaction('records','readwrite');t.objectStore('records').delete(key);t.oncomplete=()=>{d.close();resolve();};t.onerror=()=>{d.close();reject(t.error);};t.onabort=()=>{d.close();reject(t.error);};});}
export function getContext(){if(!context)throw Error('Abrí un proyecto musical.');return context;}
export function clearContext(){context=null;}
export function privateKey(suffix:string){return getContext().scope+':'+suffix;}
type Personal=ReturnType<typeof personalRepertoire>;
type Copies=Awaited<ReturnType<typeof cloudCopies>>;
type Version={id:string;createdAt:string;reason:string;doc:Document};
let stageReading=false;
function announce(){window.dispatchEvent(new Event('musicos-sync-state'));}
export function isStageReading(){return stageReading||!!document.querySelector('.app.stage');}
export function setStageReading(value:boolean){const previous=stageReading;stageReading=value;if(previous&&!value&&context?.deferred){const ctx=context;queueMicrotask(()=>{if(context===ctx&&!isStageReading())void syncDocument({pull:true}).catch(error=>{if(context===ctx)ctx.status(error.message);});});} }

async function cloudCopies(ctx:Context){
 if(!cloud)throw Error('Nube no configurada.');
 const [library,personal]=await Promise.all([
  cloud.from('project_documents').select('payload,revision,updated_at').eq('project_id',ctx.project.id).single(),
  cloud.from('personal_repertoires').select('payload,revision,updated_at').eq('project_id',ctx.project.id).eq('user_id',ctx.user).maybeSingle()
 ]);
 if(library.error||personal.error)throw Error('No se pudo consultar la nube. Tus cambios siguen guardados en este dispositivo.');
 if(!validDocument(library.data.payload)||personal.data&&!validPersonal(personal.data.payload)||!Number.isSafeInteger(library.data.revision)||library.data.revision<0||personal.data&&(!Number.isSafeInteger(personal.data.revision)||personal.data.revision<0))throw Error('La copia de la nube no es válida. Se conserva tu versión actual.');
 return {library:library.data,personal:personal.data};
}
async function backup(ctx:Context,entries:{doc:Document;reason:string}[]){
 const key=ctx.scope+':versions',previous=(await record<Version[]>(key)||[]).filter(version=>version&&typeof version.id==='string'&&validDocument(version.doc)),versions=[...previous];let changed=false;
 for(const entry of entries){if(!validDocument(entry.doc))throw Error('No se pudo verificar la copia de seguridad.');if(versions.some(version=>sameValue(version.doc,entry.doc)))continue;versions.unshift({id:createId(),createdAt:new Date().toISOString(),reason:entry.reason,doc:JSON.parse(JSON.stringify(entry.doc))});changed=true;}
 if(!changed)return;
 let used=0;const keep:Version[]=[];for(const version of versions){const bytes=new Blob([JSON.stringify(version)]).size;if(keep.length>=10||used+bytes>32*1024*1024)break;keep.push(version);used+=bytes;}
 if(!keep.length)throw Error('No hay espacio para guardar una copia de seguridad. Exportá el proyecto antes de actualizar.');
 try{await record(key,keep);}catch{throw Error('No se pudo guardar la copia de seguridad. Liberá espacio o exportá el proyecto antes de actualizar.');}
}
async function checkCapacity(ctx:Context,next:Document){
 if(import.meta.env.VITE_ENFORCE_PLAN_LIMITS!=='true')return;
 let plan='free';const key=ctx.scope+':membership';
 if(ctx.user!=='local'&&cloud){let membership:any;if(navigator.onLine){const result=await cloud.from('project_memberships').select('plan,active,expires_at').eq('project_id',ctx.project.id).maybeSingle();if(result.error)throw Error('No se pudo comprobar tu plan.');membership=result.data;await record(key,membership||{});}else membership=await record(key);if(membership?.active&&Date.parse(membership.expires_at)>Date.now())plan=membership.plan;}
 assertPlanCapacity(next,ctx.cache.doc,plan);
}
async function reconcile(ctx:Context,copies:Copies){
 if(context!==ctx)return false;
 if(isStageReading()){ctx.deferred=true;return false;}
 const cache=ctx.cache,remote=copies.library,personal=copies.personal;
 const baseLibrary=cache.revision===remote.revision?remote.payload:cache.baseLibrary;
 const basePersonal=(cache.personalRevision||0)===(personal?.revision||0)?personal?.payload||null:cache.basePersonal;
 const args={local:cache.doc,remoteLibrary:remote.payload,remotePersonal:personal?.payload||null,baseLibrary,basePersonal,libraryDirty:cache.dirty,personalDirty:!!cache.personalDirty,editable:canEdit(ctx.project.role)};
 const merged=mergeLatestRepertoire(args);
 // A conflicting cloud edit is the latest confirmed version, independent of
 // whether it was saved from PC or mobile. Pending local work stays in history.
 const changed=!sameValue(cache.doc,merged.doc),blocked=cache.dirty&&!canEdit(ctx.project.role);
 if(changed||merged.conflicts.length){const cloudDoc=combineRepertoire(remote.payload,personal?.payload||personalRepertoire(blankDocument()));await backup(ctx,[{doc:cache.doc,reason:'Antes de actualizar'},{doc:cloudDoc,reason:'Copia recibida de la nube'}]);}
 await checkCapacity(ctx,merged.doc);
 if(context!==ctx)return false;if(isStageReading()){ctx.deferred=true;return false;}
 const next:Cache={...cache,doc:merged.doc,revision:blocked?cache.revision:remote.revision,personalRevision:personal?.revision||0,dirty:blocked||!sameSongs(merged.doc,remote.payload),personalDirty:!sameLists(merged.doc,personal?.payload||{sets:[]}),baseLibrary:blocked?cache.baseLibrary:remote.payload,basePersonal:personal?.payload||null};
 await record(ctx.scope,next);
 if(context!==ctx)return false;
 if(isStageReading()){await record(ctx.scope,cache);ctx.deferred=true;return false;}
 ctx.cache=next;ctx.deferred=false;if(changed)ctx.notify();announce();return true;
}
export async function openProject(user:string,project:Project,notify:()=>void,status:(s:string)=>void){
 const scope=storageScope(user,project.id),saved=await record<Cache>(scope);
 const cache:Cache=saved?{...saved,personalDirty:saved.personalDirty??saved.dirty}:{doc:blankDocument(),revision:0,dirty:false,personalRevision:0,personalDirty:false};
 if(!validDocument(cache.doc))throw Error('La copia local no es válida. Conservá una exportación antes de continuar.');
 const previous=context,ctx:Context={scope,user,project,cache,notify,status,deferred:false};context=ctx;
 try{
  if(user!=='local'&&navigator.onLine&&cloud){const copies=await cloudCopies(ctx);if(!saved&&copies.personal)ctx.cache.doc=combineRepertoire(copies.library.payload,copies.personal.payload);await reconcile(ctx,copies);}
  else status(user==='local'?'':'Sin conexión · cambios guardados en este dispositivo');
  migrateLegacyVisualPreferences(scope+':visual');return ctx.cache.doc;
 }catch(error){if(context===ctx)context=previous;throw error;}
}
export function updateDocument(transform:(doc:Document)=>Document,notify=true){
 const ctx=getContext();const task=queue.catch(()=>{}).then(async()=>{
  if(context!==ctx)throw Error('Cambió la sesión. Abrí nuevamente el proyecto.');
  const next=transform(ctx.cache.doc);if(!validDocument(next))throw Error('Datos inválidos.');
  const libraryChanged=!sameSongs(next,ctx.cache.doc),listsChanged=!sameLists(next,ctx.cache.doc);
  if(libraryChanged&&!canEdit(ctx.project.role))throw Error('Tenés permiso de consulta sobre la biblioteca. Podés organizar tus propias listas.');
  await checkCapacity(ctx,next);
  if(libraryChanged||listsChanged)await backup(ctx,[{doc:ctx.cache.doc,reason:'Antes de editar el repertorio'}]);
  const dirty=ctx.user!=='local'&&(ctx.cache.baseLibrary?!sameSongs(next,ctx.cache.baseLibrary):ctx.cache.dirty||libraryChanged);
  const personalDirty=ctx.user!=='local'&&(ctx.cache.basePersonal!==undefined?!sameLists(next,ctx.cache.basePersonal||{sets:[]}):!!ctx.cache.personalDirty||listsChanged);
  const cache={...ctx.cache,doc:next,dirty,personalDirty};await record(ctx.scope,cache);ctx.cache=cache;if(notify)ctx.notify();
  ctx.status(dirty||personalDirty?'Guardado en este dispositivo · respaldo pendiente':'');
 });queue=task;return task.then(()=>{void syncDocument().catch(error=>{if(context===ctx)ctx.status(error.message);});});
}
async function syncNow(ctx:Context,pull:boolean){
 if(context!==ctx||ctx.user==='local'||!navigator.onLine||!cloud)return;
 if(pull){if(isStageReading()){ctx.deferred=true;return;}const copies=await cloudCopies(ctx);if(!await reconcile(ctx,copies))return;}
 for(let attempt=0;attempt<3;attempt++){
  if(context!==ctx)return;
  try{
   const blocked=ctx.cache.dirty&&!canEdit(ctx.project.role);
   if(ctx.cache.dirty&&!blocked){const payload=sharedLibrary(ctx.cache.doc),revision=await rpcForAccount('save_document',{p_project:ctx.project.id,p_expected:ctx.cache.revision,p_payload:payload},ctx.user);if(context!==ctx)return;ctx.cache={...ctx.cache,revision,baseLibrary:payload,dirty:false};await record(ctx.scope,ctx.cache);}
   if(ctx.cache.personalDirty){const payload=personalRepertoire(ctx.cache.doc),personalRevision=await rpcForAccount('save_personal_repertoire',{p_project:ctx.project.id,p_expected:ctx.cache.personalRevision||0,p_payload:payload},ctx.user);if(context!==ctx)return;ctx.cache={...ctx.cache,personalRevision,basePersonal:payload,personalDirty:false};await record(ctx.scope,ctx.cache);}
   ctx.status(blocked?'Tus listas están guardadas. Los cambios de canciones se conservan en este dispositivo porque tu permiso es de consulta.':'');return;
  }catch(error){
   if((error as {code?:string}).code!=='40001')throw error;
   if(context!==ctx)return;if(isStageReading()){ctx.deferred=true;return;}
   const copies=await cloudCopies(ctx);if(!await reconcile(ctx,copies))return;
  }
 }
 ctx.status('Tus cambios están guardados. La nube sigue cambiando; volveremos a intentar al recuperar la conexión.');
}
export async function syncDocument({pull=false}:{pull?:boolean}={}){const ctx=getContext();const task=queue.catch(()=>{}).then(()=>syncNow(ctx,pull));queue=task;return task;}
export async function useCloudVersion(){return syncDocument({pull:true});}
export async function listVersions(){const ctx=getContext(),versions=await record<Version[]>(ctx.scope+':versions')||[];return versions.map(({id,createdAt,reason,doc})=>({id,createdAt,reason,songs:doc.songs.length,sets:doc.sets.length}));}
export async function readVersion(id:string){const ctx=getContext(),versions=await record<Version[]>(ctx.scope+':versions')||[],version=versions.find(item=>item.id===id);if(!version||!validDocument(version.doc))throw Error('La copia no está disponible en este proyecto.');return version.doc;}
export async function recoverVersion(id:string){
 const ctx=getContext();const task=queue.catch(()=>{}).then(async()=>{
  if(context!==ctx||isStageReading())throw Error('Salí del escenario para recuperar una copia.');
  const versions=await record<Version[]>(ctx.scope+':versions')||[],version=versions.find(item=>item.id===id);if(!version||!validDocument(version.doc))throw Error('La copia no está disponible en este proyecto.');
  const next=recoverRepertoire(ctx.cache.doc,version.doc);
  if(!canEdit(ctx.project.role)&&!sameSongs(next,ctx.cache.doc))throw Error('Necesitás permiso de edición para recuperar estas canciones. Podés exportar la copia para conservarla.');
  await checkCapacity(ctx,next);await backup(ctx,[{doc:ctx.cache.doc,reason:'Antes de recuperar una copia'}]);
  ctx.cache={...ctx.cache,doc:next,dirty:ctx.user!=='local'&&(!sameSongs(next,ctx.cache.doc)||ctx.cache.dirty),personalDirty:ctx.user!=='local'};await record(ctx.scope,ctx.cache);ctx.notify();announce();
  await syncNow(ctx,false);ctx.status('Copia recuperada. Las canciones y listas actuales se conservaron.');
 });queue=task;return task;
}
export async function readLibrary(){return getContext().cache.doc;}
export async function writeLibrary(library:Library,previous?:Library){return updateDocument(doc=>previous?applyLibraryEdit(doc,previous,library,canEdit(getContext().project.role)):mergeLibrary(doc,library),false);}


export async function deleteProject(project:Project,user:string){
 if(project.role!=='owner')throw Error('Solo el propietario puede eliminar este proyecto.');
 const task=queue.catch(()=>{}).then(async()=>{
  const scope=storageScope(user,project.id),indexKey='playlist-musicos:'+user+':projects';
  let cloudDeleted=false;
  if(user!=='local'){if(!navigator.onLine)throw Error('Conectate a Internet para eliminar la banda de tu cuenta.');await rpc('delete_project',{p_project:project.id,p_name:project.name});cloudDeleted=true;}
  let warning='';
  try{const database=await db();await new Promise<void>((resolve,reject)=>{
   const tx=database.transaction('records','readwrite'),store=tx.objectStore('records'),index=store.get(indexKey);
   index.onsuccess=()=>{const projects=(index.result||[]) as Project[];const stored=projects.find(p=>p.id===project.id);if(user==='local'&&(!stored||stored.role!=='owner')){tx.abort();return;}store.put(projects.filter(p=>p.id!==project.id),indexKey);};
   const cursor=store.openCursor();cursor.onsuccess=()=>{const entry=cursor.result;if(!entry)return;const key=String(entry.key);if(key===scope||key.startsWith(scope+':'))entry.delete();entry.continue();};
   tx.oncomplete=()=>{database.close();resolve();};tx.onerror=()=>{database.close();reject(tx.error||Error('No se pudo borrar la copia local.'));};tx.onabort=()=>{database.close();reject(tx.error||Error('No se pudo eliminar el proyecto local.'));};
  });}catch(error){if(!cloudDeleted)throw error;warning='El proyecto se eliminó de tu cuenta, pero no se pudo limpiar toda la copia de este dispositivo.';}
  if(context?.scope===scope)context=null;
  try{for(let i=localStorage.length-1;i>=0;i--){const key=localStorage.key(i);if(key&&(key===scope||key.startsWith(scope+':')))localStorage.removeItem(key);}}catch{warning='El proyecto se eliminó, pero el navegador no permitió limpiar todas sus preferencias.';}
  return warning;
 });queue=task;return task;
}

export async function purgeAccountCache(user:string){
 if(!user||user==='local')throw Error('Falta la cuenta.');
 await queue.catch(()=>{});if(context?.user===user)context=null;
 const prefix='playlist-musicos:'+encodeURIComponent(user)+':';
 const database=await db();await new Promise<void>((resolve,reject)=>{const tx=database.transaction('records','readwrite'),cursor=tx.objectStore('records').openCursor();cursor.onsuccess=()=>{const entry=cursor.result;if(!entry)return;if(String(entry.key).startsWith(prefix))entry.delete();entry.continue();};tx.oncomplete=()=>{database.close();resolve();};tx.onerror=()=>{database.close();reject(tx.error);};tx.onabort=()=>{database.close();reject(tx.error);};});
 for(let i=localStorage.length-1;i>=0;i--){const key=localStorage.key(i);if(key&&(key.startsWith(prefix)||key==='playlist-musicos:plan-draft:'+encodeURIComponent(user)))localStorage.removeItem(key);}
}
