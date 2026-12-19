import {isNative} from '../mobile';
import type {useInstallation} from '../useInstallation';

export default function InstallationSettings({installation}:{installation:ReturnType<typeof useInstallation>}){
 if(isNative)return null;
 return <section className="installation-settings"><h2>Aplicación</h2>{installation.prompt?<button className="primary full" onClick={()=>void installation.install()}>Instalar aplicación</button>:<p className="hint">En iPhone o iPad: menú Compartir → Agregar a inicio. En Android: menú del navegador → Instalar aplicación. La instalación depende del navegador.</p>}{installation.waiting&&<button className="full" onClick={()=>{navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true});installation.waiting?.postMessage({type:'ACTIVATE_UPDATE'});}}>Aplicar actualización disponible</button>}{installation.error&&<p className="hint">{installation.error}</p>}</section>;
}
