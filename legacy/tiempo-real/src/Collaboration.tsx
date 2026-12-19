import {exportJson} from './mobile';
import {useEffect,useRef,useState} from 'react';
import {getContext,receiveCollaboration} from './storage';
import type {Document} from './storage';
import {defaultSyncEndpoint,validateSyncEndpoint} from './sync-config.mjs';
import {createId} from './id.mjs';
type Role='owner'|'editor'|'viewer';
export default function Collaboration({onRole}:{onRole:(role:Role|null)=>void}){
 const [endpoint,setEndpoint]=useState(()=>defaultSyncEndpoint(location,import.meta.env.VITE_SYNC_URL||''));
 const [code,setCode]=useState(''),[role,setRole]=useState<Role|null>(null),[codes,setCodes]=useState({room:'',owner:'',editor:'',viewer:''}),[status,setStatus]=useState('Sin sesión compartida'),[peers,setPeers]=useState(0),[dirty,setDirty]=useState(false),[pending,setPending]=useState<Document|null>(null),[connected,setConnected]=useState(false),[busy,setBusy]=useState(false);
 const socket=useRef<WebSocket|null>(null),revision=useRef(0),changed=useRef(false),request=useRef(''),sent=useRef(''),inbox=useRef(Promise.resolve()),roleCallback=useRef(onRole);roleCallback.current=onRole;
 useEffect(()=>{const mark=()=>{changed.current=true;setDirty(true);};window.addEventListener('playlist-document-change',mark);return()=>{window.removeEventListener('playlist-document-change',mark);const ws=socket.current;socket.current=null;ws?.close();};},[]);
 function leave(){socket.current?.close();socket.current=null;setConnected(false);setBusy(false);setRole(null);roleCallback.current(null);setCodes({room:'',owner:'',editor:'',viewer:''});setPending(null);setStatus('Copia privada en este dispositivo.');changed.current=false;setDirty(false);}
 async function apply(doc:Document){await receiveCollaboration(doc);changed.current=false;setDirty(false);setPending(null);}
 function connect(create:boolean,resume=false){
  try{
   if(socket.current&&socket.current.readyState!==WebSocket.CLOSED)throw Error('Salí de la sesión actual antes de ingresar a otra.');
   const doc=getContext().cache.doc;
   if(!create&&!resume&&(doc.songs.length||doc.sets.length>1))throw Error('Para ingresar, creá un proyecto local vacío. Así conservás tu biblioteca actual.');
   const url=validateSyncEndpoint(endpoint,location.protocol);url.pathname='/collaborate';url.search='';
   const parts=(resume&&role==='owner'?codes.room+'.'+codes.owner:code).trim().split('.');if(!create&&(parts.length!==2||parts.some(p=>!/^[A-Za-z0-9_-]{32}$/.test(p))))throw Error('Pegá el código completo de invitación.');
   if(!resume){changed.current=false;setDirty(false);}setBusy(true);setStatus('Conectando…');const ws=new WebSocket(url);let joined=false;socket.current=ws;
   ws.onopen=()=>ws.send(JSON.stringify(create?{type:'create',doc}:{type:'join',room:parts[0],token:parts[1]}));
   ws.onmessage=e=>{inbox.current=inbox.current.then(async()=>{
    if(socket.current!==ws)return;const m=JSON.parse(e.data);
    if(m.type==='joined'){joined=true;setConnected(true);setBusy(false);setRole(m.role);roleCallback.current(m.role);setCodes({room:m.room,owner:m.owner||'',editor:m.editor||'',viewer:m.viewer||''});setStatus('Conectado · cambios compartidos al enviarlos.');}
    if(m.type==='codes')setCodes(c=>({...c,editor:m.editor,viewer:m.viewer}));
    if(m.type==='presence')setPeers(m.peers);
    if(m.type==='document'||m.type==='conflict'){
     revision.current=m.revision;setBusy(false);
     const own=m.sender&&m.sender===request.current;
     if(own&&JSON.stringify(getContext().cache.doc)!==sent.current){setStatus('Se envió la versión anterior. Tenés cambios nuevos para enviar.');return;}
     if((changed.current&&!own)||m.type==='conflict'){setPending(m.doc);setStatus('Hay otra versión. Tu copia se conserva: exportala antes de cargar la compartida.');}
     else {await apply(m.doc);setStatus('Proyecto compartido actualizado.');}
    }
    if(m.type==='error'){setBusy(false);setStatus(m.message);if(!joined)ws.close();}
    if(m.type==='revoked'||m.type==='ended'){roleCallback.current('viewer');setConnected(false);setBusy(false);setStatus(m.type==='revoked'?'Acceso revocado. Conservás la copia descargada.':'El anfitrión finalizó la sesión. Conservás tu copia.');}
   }).catch(e=>{setBusy(false);setStatus(e.message);});};
   ws.onerror=()=>{setStatus('No se pudo conectar al servidor.');setBusy(false);};
   ws.onclose=()=>{if(socket.current!==ws)return;setConnected(false);setBusy(false);if(!joined){socket.current=null;return;}roleCallback.current('viewer');setStatus(s=>s.startsWith('Acceso revocado')||s.startsWith('El anfitrión')?s:'Sesión desconectada. Conservás tu copia; reconectá o salí de la sesión para trabajar localmente.');};
  }catch(e){setBusy(false);setStatus((e as Error).message);}
 }
 function publish(){if(socket.current?.readyState!==WebSocket.OPEN)return;request.current=createId();sent.current=JSON.stringify(getContext().cache.doc);setBusy(true);socket.current.send(JSON.stringify({type:'save',expected:revision.current,request:request.current,doc:getContext().cache.doc}));}
 function exportCopy(){void exportJson(getContext().cache.doc,'playlist-colaboracion-copia.json').catch(()=>setStatus('No se pudo exportar la copia. Intentá nuevamente.'));}
 return <section className="collaboration-panel portal-card"><h2>Compartir proyecto con tu banda</h2><p>Compartí canciones y shows con tu banda mediante un servidor propio, sin Google ni Supabase. En la misma red podés usar esta computadora como servidor.</p><p className="hint">La sesión es temporal y termina si se reinicia el servidor o queda sin conexión durante 30 minutos. Cada dispositivo conserva su copia. El código permite acceder al proyecto completo: compartilo solo con tu banda.</p><p role="status">{status}{connected?` · ${peers} dispositivos · ${role==='owner'?'Anfitrión':role==='editor'?'Editor':'Consulta'}`:''}</p>
 {!role?<><label className="field">Servidor de colaboración<input value={endpoint} onChange={e=>setEndpoint(e.target.value)} placeholder="wss://tu-servidor/sync"/></label><button disabled={busy} onClick={()=>connect(true)}>Compartir este proyecto</button><label className="field">Código de invitación<input value={code} onChange={e=>setCode(e.target.value)} autoComplete="off"/></label><button disabled={busy||!code.trim()} onClick={()=>connect(false)}>Ingresar a colaboración</button></>:<>
 {role==='owner'&&<><label className="field">Código para editar<input readOnly value={codes.room+'.'+codes.editor} onFocus={e=>e.target.select()}/></label><label className="field">Código para consultar<input readOnly value={codes.room+'.'+codes.viewer} onFocus={e=>e.target.select()}/></label><button disabled={!connected} onClick={()=>socket.current?.send(JSON.stringify({type:'rotate',role:'editor'}))}>Revocar accesos de edición</button><button disabled={!connected} onClick={()=>socket.current?.send(JSON.stringify({type:'rotate',role:'viewer'}))}>Revocar accesos de consulta</button></>}
 {role!=='viewer'&&<button className="primary" disabled={!connected||busy||!!pending||!dirty} onClick={publish}>Enviar mis cambios</button>}
 {pending&&<div className="collaboration-conflict"><p>Se encontraron cambios simultáneos. No se sobrescribió tu trabajo.</p><button onClick={exportCopy}>Exportar mi copia</button><button disabled={busy} onClick={()=>{if(confirm('¿Reemplazar tu copia por la versión compartida? Exportá antes tus cambios.')){setBusy(true);void apply(pending).then(()=>setStatus('Versión compartida cargada.')).catch(e=>setStatus(e.message)).finally(()=>setBusy(false));}}}>Cargar versión compartida</button></div>}
 {!connected&&<button disabled={busy} onClick={()=>connect(false,true)}>Reconectar a sesión</button>}<button onClick={exportCopy}>Exportar copia de la sesión</button>{role==='owner'&&<button disabled={!connected} onClick={()=>{if(confirm('¿Finalizar la colaboración para todos los integrantes?'))socket.current?.send(JSON.stringify({type:'end'}));}}>Finalizar colaboración</button>}<button onClick={leave}>Salir y conservar copia local</button></>}
 </section>;
}
