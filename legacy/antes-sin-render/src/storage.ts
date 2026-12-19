import {assertPlanCapacity} from './subscription-plans.mjs';
import { cloud, rpc } from './cloud';
import { blankDocument, validDocument, mergeLibrary, storageScope, canEdit, selectSet } from './workspace-domain.mjs';
import type { Library } from './data';
export type Document=Library & {sets:{id:string;name:string;order:string[]}[];activeSet:string};
export type Project={id:string;name:string;kind:'solo'|'band';role:'owner'|'editor'|'viewer'};
type Cache={doc:Document;revision:number;dirty:boolean};
type Context={scope:string;user:string;project:Project;cache:Cache;notify:()=>void;status:(s:string)=>void};
let context:Context|null=null;
function db():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const r=indexedDB.open('playlist-musicos-private',1);r.onupgradeneeded=()=>r.result.createObjectStore('records');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
export async function record<T>(key:string,value?:T):Promise<T|undefined>{const d=await db();return new Promise((resolve,reject)=>{const t=d.transaction('records',value===undefined?'readonly':'readwrite');const r=value===undefined?t.objectStore('records').get(key):t.objectStore('records').put(value,key);t.oncomplete=()=>{d.close();resolve(value===undefined?r.result:value);};t.onerror=()=>{d.close();reject(t.error);};t.onabort=()=>{d.close();reject(t.error);};});}
export function getContext(){if(!context)throw Error('Abrí un proyecto musical.');return context;}
export function clearContext(){context=null;}
export async function openProject(user:string,project:Project,notify:()=>void,status:(s:string)=>void){
 const scope=storageScope(user,project.id);let cache=await record<Cache>(scope)||{doc:blankDocument(),revision:0,dirty:false};
 if(!validDocument(cache.doc))throw Error('La copia local no es válida. Conservá una exportación antes de continuar.');
 const ctx:Context={scope,user,project,cache,notify,status};
 if(user!=='local'&&navigator.onLine&&cloud){
  const {data,error}=await cloud.from('project_documents').select('payload,revision').eq('project_id',project.id).single();
  if(error)throw Error('No se pudo verificar el acceso al proyecto: '+error.message);
  if(!validDocument(data.payload))throw Error('La información de la nube no es válida.');
  if(cache.dirty&&cache.revision!==data.revision){status('Hay cambios en otro dispositivo. Exportá la copia local o elegí cargar la versión de la nube.');}
  else if(!cache.dirty)ctx.cache={doc:data.payload,revision:data.revision,dirty:false};
  await record(scope,ctx.cache);
 }else status(user==='local'?'':'Sin conexión · copia de esta cuenta');
 context=ctx;return ctx.cache.doc;
}
let queue:Promise<unknown>=Promise.resolve();
export function updateDocument(transform:(doc:Document)=>Document,notify=true){const ctx=getContext();const task=queue.catch(()=>{}).then(async()=>{
 if(context!==ctx)throw Error('Cambió la sesión. Abrí nuevamente el proyecto.');
 if(!canEdit(ctx.project.role))throw Error('Tenés permiso de consulta.');
 const next=transform(ctx.cache.doc);if(!validDocument(next))throw Error('Datos inválidos.');
 if(import.meta.env.VITE_ENFORCE_PLAN_LIMITS==='true'){
  let plan='free';const key=ctx.scope+':membership';
  if(ctx.user!=='local'&&cloud){let membership:any;if(navigator.onLine){const result=await cloud.from('project_memberships').select('plan,active,expires_at').eq('project_id',ctx.project.id).maybeSingle();if(result.error)throw Error('No se pudo comprobar tu plan.');membership=result.data;await record(key,membership||{});}else membership=await record(key);if(membership?.active&&Date.parse(membership.expires_at)>Date.now())plan=membership.plan;}
  assertPlanCapacity(next,ctx.cache.doc,plan);
 }

 const cache={...ctx.cache,doc:next,dirty:ctx.user!=='local'};await record(ctx.scope,cache);ctx.cache=cache;if(notify)ctx.notify();window.dispatchEvent(new Event('playlist-document-change'));
 ctx.status(cache.dirty?'Cambios guardados en el dispositivo · pendientes de sincronizar':'Guardado en este dispositivo');
 });queue=task;return task.then(()=>{void syncDocument().catch(e=>ctx.status(e.message));});}
export async function syncDocument(){const ctx=getContext();const task=queue.catch(()=>{}).then(async()=>{
 if(context!==ctx||ctx.user==='local'||!navigator.onLine||!cloud)return;
 if(!ctx.cache.dirty){const {data,error}=await cloud.from('project_documents').select('payload,revision').eq('project_id',ctx.project.id).single();if(error)throw Error('No se pudo verificar el acceso a la nube: '+error.message);if(context!==ctx)return;if(data.revision!==ctx.cache.revision){if(!validDocument(data.payload))throw Error('Datos de nube inválidos.');ctx.cache={doc:data.payload,revision:data.revision,dirty:false};await record(ctx.scope,ctx.cache);ctx.notify();ctx.status('Se recibieron cambios de la banda.');}return;}
 const sent=ctx.cache;const revision=await rpc('save_document',{p_project:ctx.project.id,p_expected:sent.revision,p_payload:sent.doc});
 if(context!==ctx)return;ctx.cache={...sent,revision,dirty:false};await record(ctx.scope,ctx.cache);ctx.status('Sincronizado con la nube');
 });queue=task;return task;}
export async function useCloudVersion(){const ctx=getContext();if(!cloud)throw Error('Nube no configurada.');const {data,error}=await cloud.from('project_documents').select('payload,revision').eq('project_id',ctx.project.id).single();if(error)throw error;if(!validDocument(data.payload))throw Error('Datos inválidos.');if(context!==ctx)return;ctx.cache={doc:data.payload,revision:data.revision,dirty:false};await record(ctx.scope,ctx.cache);ctx.notify();ctx.status('Versión de la nube cargada');}
export async function readLibrary(){return getContext().cache.doc;}
export async function receiveCollaboration(doc:Document){const ctx=getContext();if(ctx.user!=='local'||!validDocument(doc))throw Error('La colaboración temporal requiere un proyecto local válido.');const task=queue.catch(()=>{}).then(async()=>{if(context!==ctx)throw Error('Cambió el proyecto.');const selected=doc.sets.some(s=>s.id===ctx.cache.doc.activeSet)?ctx.cache.doc.activeSet:doc.activeSet;const cache={...ctx.cache,doc:selectSet(doc,selected),dirty:false};await record(ctx.scope,cache);ctx.cache=cache;ctx.notify();});queue=task;return task;}
export async function writeLibrary(library:Library){return updateDocument(doc=>mergeLibrary(doc,library),false);}
export function privateKey(suffix:string){return getContext().scope+':'+suffix;}

export async function removeRecord(key:string){const d=await db();return new Promise<void>((resolve,reject)=>{const t=d.transaction('records','readwrite');t.objectStore('records').delete(key);t.oncomplete=()=>{d.close();resolve();};t.onerror=()=>{d.close();reject(t.error);};t.onabort=()=>{d.close();reject(t.error);};});}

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
