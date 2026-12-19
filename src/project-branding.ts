import {prepareLogoPixels} from './logo-image.mjs';
import {useEffect,useRef,useState} from 'react';
import {getContext,record} from './storage';
import {cloud} from './cloud';
import {storageScope} from './workspace-domain.mjs';

type Branding={display:'name'|'logo';logo:Blob|null;source:Blob|null;hasWhiteBackground:boolean;removeWhite:boolean;tone:string};
const initial:Branding={display:'name',logo:null,source:null,hasWhiteBackground:false,removeWhite:false,tone:'color'};
const maxFileBytes=5*1024*1024;
type SavedBranding=Branding&{syncRevision?:number;syncDirty?:boolean};
type RemoteBranding={display:'name'|'logo';source_base64:string|null;remove_white:boolean;revision:number};
function encode(blob:Blob){return new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=()=>reject(Error('No se pudo preparar el logo para sincronizar.'));reader.readAsDataURL(blob);});}
function decode(source:string){if(source.length>3000000||!/^iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$/.test(source))throw Error('El logo de la nube no es válido.');return new Blob([Uint8Array.from(atob(source),value=>value.charCodeAt(0))],{type:'image/png'});}

async function prepareLogo(file:Blob,removeWhite?:boolean):Promise<Omit<Branding,'display'>>{
 if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('Elegí una imagen PNG, JPG o WebP.');
 if(!file.size||file.size>maxFileBytes)throw Error('El logo debe pesar hasta 5 MB.');
 const url=URL.createObjectURL(file);
 try{
  const img=new Image();
  await new Promise<void>((resolve,reject)=>{img.onload=()=>resolve();img.onerror=()=>reject(Error('No se pudo leer la imagen. Probá con otro archivo.'));img.src=url;});
  if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>40000000)throw Error('La imagen es demasiado grande. Elegí una versión más pequeña.');
  const scale=Math.min(1,1024/img.naturalWidth,512/img.naturalHeight),canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
  const ctx=canvas.getContext('2d');if(!ctx)throw Error('No se pudo preparar el logo.');
  ctx.drawImage(img,0,0,canvas.width,canvas.height);
  const png=(value:HTMLCanvasElement)=>new Promise<Blob>((resolve,reject)=>value.toBlob(blob=>blob?resolve(blob):reject(Error('No se pudo preparar el logo.')),'image/png'));
  const source=await png(canvas),result=prepareLogoPixels(ctx.getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height,removeWhite);
  ctx.putImageData(new ImageData(result.pixels,canvas.width,canvas.height),0,0);
  const output=document.createElement('canvas');output.width=result.bounds.width;output.height=result.bounds.height;
  const target=output.getContext('2d');if(!target)throw Error('No se pudo preparar el logo.');
  target.drawImage(canvas,result.bounds.x,result.bounds.y,result.bounds.width,result.bounds.height,0,0,output.width,output.height);
  return {source,logo:await png(output),hasWhiteBackground:result.hasWhiteBackground,removeWhite:result.removeWhite,tone:result.tone};
 }finally{URL.revokeObjectURL(url);}
}

export function useProjectBranding(projectContext?:{user:string;project:{id:string}}){
 const [context]=useState(()=>projectContext||getContext());
 const [key]=useState(()=>storageScope(context.user,context.project.id)+':branding');
 const remoteEnabled=!!cloud&&context.user!=='local';
 const [branding,setBranding]=useState<SavedBranding>(initial),[loaded,setLoaded]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[logoUrl,setLogoUrl]=useState('');
 const [syncError,setSyncError]=useState(''),[conflict,setConflict]=useState(false);
 const current=useRef<SavedBranding>(initial),queue=useRef<Promise<unknown>>(Promise.resolve());
 const alive=useRef(true),locked=useRef(false),pendingChanges=useRef(0);
 function active(){try{return alive.current&&(!!projectContext||getContext()===context);}catch{return false;}}
 function apply(value:SavedBranding){current.current=value;if(active())setBranding(value);}
 async function persist(value:SavedBranding){await record(key,value);if(active())apply(value);}
 async function auth(){
  const {data,error}=await cloud!.auth.getSession();
  if(error||data.session?.user.id!==context.user||!active())throw Error('Cambió la cuenta. Abrí nuevamente el proyecto.');
  return data.session.access_token;
 }
 async function readRemote(full=false):Promise<RemoteBranding|null>{
  const token=await auth();
  const {data,error}=await cloud!.from('project_branding').select(full?'display,source_base64,remove_white,revision':'revision').eq('project_id',context.project.id).eq('user_id',context.user).setHeader('Authorization','Bearer '+token).abortSignal(AbortSignal.timeout(12000)).maybeSingle<RemoteBranding>();
  if(error)throw Object.assign(Error(error.message),{code:error.code});
  if(data&&(!Number.isSafeInteger(data.revision)||data.revision<1||full&&(!['name','logo'].includes(data.display)||typeof data.remove_white!=='boolean'||data.source_base64!==null&&typeof data.source_base64!=='string')))throw Error('La configuración del logo en la nube no es válida.');
  return data as RemoteBranding|null;
 }
 async function receive(value:RemoteBranding|null){
  if(!active())return;
  const prepared=value?.source_base64?{display:value.display,...await prepareLogo(decode(value.source_base64),value.remove_white)}:{...initial};
  if(active())await persist({...prepared,syncRevision:value?.revision||0,syncDirty:false});
  if(active())setConflict(false);
 }
 async function synchronize(resolve?:'cloud'|'local'){
  if(!remoteEnabled||!navigator.onLine||!active())return;
  try{
   const remote=await readRemote(),revision=remote?.revision||0;
   if(!active())return;
   const local=current.current;
   if(resolve==='cloud'){await receive(remote?await readRemote(true):null);}
   else if(local.syncDirty||resolve==='local'||local.syncRevision===undefined&&local.source&&!remote){
    if(resolve!=='local'&&(local.syncRevision||0)!==revision){setConflict(true);setSyncError('El logo cambió en otro dispositivo. Elegí qué versión conservar.');return;}
    const source=local.source?await encode(local.source):null,token=await auth();
    const {data,error}=await cloud!.rpc('save_project_branding',{p_project:context.project.id,p_expected:resolve==='local'?revision:local.syncRevision||0,p_display:local.display,p_source_base64:source,p_remove_white:local.removeWhite}).setHeader('Authorization','Bearer '+token).abortSignal(AbortSignal.timeout(12000));
    if(error)throw Object.assign(Error(error.message),{code:error.code});
    if(!Number.isSafeInteger(data)||data<1)throw Error('No se pudo confirmar el logo en la nube.');
    if(active()){await persist({...local,syncRevision:data,syncDirty:false});setConflict(false);}
   }else if(revision!==(local.syncRevision||0)||local.syncRevision===undefined&&remote){await receive(remote?await readRemote(true):null);}
   if(active())setSyncError('');
  }catch(e){if(!active())return;const code=(e as {code?:string}).code;
   if(code==='40001'){setConflict(true);setSyncError('El logo cambió en otro dispositivo. Elegí qué versión conservar.');}
   else setSyncError(['42P01','PGRST202','PGRST205'].includes(code||'')?'Falta habilitar la sincronización de logos en la nube. Tu logo sigue guardado en este dispositivo.':'No se pudo sincronizar el logo. Se conserva en este dispositivo; reintentaremos al recuperar la conexión.');
  }
 }
 function enqueue(task:()=>Promise<void>,foreground=false){
  if(foreground){pendingChanges.current++;if(active())setBusy(true);}
  const next=queue.current.catch(()=>{}).then(async()=>{try{if(!active())return;locked.current=true;await task();}finally{locked.current=false;if(foreground){pendingChanges.current--;if(active())setBusy(pendingChanges.current>0);}}});
  queue.current=next;return next;
 }
 function refresh(resolve?:'cloud'|'local',foreground=false){return enqueue(()=>synchronize(resolve),foreground);}
 useEffect(()=>{
  alive.current=true;let current=true;
  void record<Partial<SavedBranding>>(key).then(async value=>{
   if(!current)return;
   const logo=value?.logo instanceof Blob&&value.logo.type==='image/png'&&value.logo.size<=4*1024*1024?value.logo:null;
   const metadata={syncRevision:value?.syncRevision,syncDirty:!!value?.syncDirty};
   if(!logo){apply({...initial,...metadata});return;}
   const source=value?.source instanceof Blob&&['image/png','image/jpeg','image/webp'].includes(value.source.type)&&value.source.size<=maxFileBytes?value.source:logo;
   const prepared=await prepareLogo(source,typeof value?.removeWhite==='boolean'?value.removeWhite:undefined);
   if(current)apply({display:value?.display==='logo'?'logo':'name',...prepared,...metadata});
  }).catch(()=>{if(current)setError('No se pudo leer el logo guardado en este dispositivo.');}).finally(async()=>{if(current){await refresh();if(current)setLoaded(true);}});
  return()=>{current=false;alive.current=false;};
 },[key]);
 useEffect(()=>{
  if(!loaded||!remoteEnabled)return;
  const update=()=>{if(!locked.current&&document.visibilityState!=='hidden')void refresh();};
  const timer=window.setInterval(update,30000);
  window.addEventListener('online',update);window.addEventListener('focus',update);document.addEventListener('visibilitychange',update);
  return()=>{clearInterval(timer);window.removeEventListener('online',update);window.removeEventListener('focus',update);document.removeEventListener('visibilitychange',update);};
 },[loaded,key]);
 useEffect(()=>{
  const url=branding.logo?URL.createObjectURL(branding.logo):'';setLogoUrl(url);
  return()=>{if(url)URL.revokeObjectURL(url);};
 },[branding.logo]);
 async function change(work:()=>Promise<Branding>){
  // A focus refresh may already be running when the native picker returns.
  // Preserve the selected file and process it after that refresh.
  if(!loaded||!active())return;
  await enqueue(async()=>{
   setError('');
   try{const next=await work();if(!active())return;
    try{await persist({...next,syncRevision:current.current.syncRevision||0,syncDirty:remoteEnabled});}catch{throw Error('No se pudo guardar el logo. Liberá espacio en este dispositivo y volvé a intentar.');}
    await synchronize();
   }catch(e){if(active())setError(e instanceof Error?e.message:'No se pudo guardar el logo.');}
  },true);
 }
 return {...branding,logoUrl,loaded,busy,error,syncError,conflict,remoteEnabled,
  syncStatus:!remoteEnabled?'Guardado en este dispositivo':branding.syncDirty?'Pendiente de sincronizar':branding.syncRevision?'Sincronizado con tu cuenta':'',
  retry:()=>refresh(undefined,true),useCloud:()=>refresh('cloud',true),keepLocal:()=>refresh('local',true),
  upload:(file:File)=>change(async()=>({display:'logo',...await prepareLogo(file)})),
  setRemoveWhite:(enabled:boolean)=>change(async()=>{const latest=current.current;return latest.source?{display:latest.display,...await prepareLogo(latest.source,enabled)}:latest;}),
  setDisplay:(display:Branding['display'])=>change(async()=>({...current.current,display:display==='logo'&&current.current.logo?'logo':'name'})),
  remove:()=>change(async()=>({...initial}))
 };
}
