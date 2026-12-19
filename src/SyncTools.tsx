import {useState} from 'react';
import {syncDocument,listVersions,recoverVersion,readVersion} from './storage';
import {exportJson} from './mobile';
import Modal from './components/Modal';
import './sync-tools.css';
type Version=Awaited<ReturnType<typeof listVersions>>[number];
type Props={local:boolean;busy:boolean;run:(work:()=>Promise<unknown>)=>Promise<void>};
export default function SyncTools({local,busy,run}:Props){
 const [versions,setVersions]=useState<Version[]>([]),[open,setOpen]=useState(false);
 function showHistory(){void run(async()=>{setVersions(await listVersions());setOpen(true);});}
 return <>{!local&&<button disabled={busy||!navigator.onLine} onClick={()=>void run(()=>syncDocument({pull:true}))}>Actualizar sin perder mis cambios</button>}<button disabled={busy} onClick={showHistory}>Recuperar una versión</button>{open&&<Modal title="Recuperar una versión" onClose={()=>{if(!busy)setOpen(false);}}><div className="recovery-history"><p>Copias automáticas de este proyecto, guardadas en este dispositivo. Recuperar agrega una copia de las canciones y listas; no reemplaza las versiones actuales.</p>{!versions.length?<p>Todavía no hay copias anteriores. Se guardarán al editar o recibir cambios.</p>:versions.map(version=><article key={version.id} className="recovery-entry"><h3>{version.reason}</h3><p><time dateTime={version.createdAt}>{new Date(version.createdAt).toLocaleString('es-AR')}</time></p><p>{version.songs} canciones · {version.sets} listas</p><div><button disabled={busy} onClick={()=>void run(async()=>{if(!confirm('¿Recuperar esta versión como una copia? Tus canciones y listas actuales se conservan.'))return;await recoverVersion(version.id);setOpen(false);})}>Recuperar como copia</button><button disabled={busy} onClick={()=>void run(async()=>{await exportJson(await readVersion(version.id),'playlist-copia-'+version.id+'.json');})}>Exportar esta copia</button></div></article>)}<p className="hint">Se conservan hasta 10 versiones según el espacio disponible. Para llevar una copia a otro dispositivo, exportala.</p></div></Modal>}</>;
}
