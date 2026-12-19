import {useEffect,useId,useState} from 'react';
import type {useProjectBranding} from '../project-branding';
import {useAppPreferences} from '../app-preferences';

type Appearance=ReturnType<typeof useProjectBranding>;
export function ProjectBrand({name,display,logoUrl,tone='color',mode}:{name:string;display:'name'|'logo';logoUrl:string;tone?:string;mode?:'light'|'dark'}){
 const {prefs}=useAppPreferences();
 const [failed,setFailed]=useState(false);
 useEffect(()=>setFailed(false),[logoUrl]);
 return display==='logo'&&logoUrl&&!failed?<img className="project-logo" data-tone={tone} data-mode={mode||prefs.theme} src={logoUrl} alt={'Logo de '+name} onError={()=>setFailed(true)}/>:<strong>{name}</strong>;
}
export default function ProjectBranding({name,appearance,embedded=false}:{name:string;appearance:Appearance;embedded?:boolean}){
 const id=useId(),disabled=!appearance.loaded||appearance.busy;
 return <section className="project-branding" aria-labelledby={id}>
  <h2 id={id} className={embedded?'sr-only':undefined}>Identidad musical</h2>
  <p className="muted">Elegí qué mostrar en el encabezado de {name}.</p>
  {appearance.display==='logo'&&appearance.logoUrl?<div className="logo-mode-previews">{(['light','dark'] as const).map(mode=><figure key={mode} className="logo-mode-preview" data-mode={mode}><figcaption>{mode==='light'?'Modo claro':'Modo oscuro'}</figcaption><div className="project-brand-preview"><ProjectBrand name={name} display="logo" logoUrl={appearance.logoUrl} tone={appearance.tone} mode={mode}/></div></figure>)}</div>:<div className="project-brand-preview"><ProjectBrand name={name} display="name" logoUrl=""/></div>}
  <fieldset className="branding-display"><legend>Mostrar en el encabezado</legend>
   <div className="branding-options"><label><input type="radio" name={id} checked={appearance.display==='name'} disabled={disabled} onChange={()=>void appearance.setDisplay('name')}/><span>Mostrar nombre</span></label>
   <label><input type="radio" name={id} checked={appearance.display==='logo'} disabled={disabled||!appearance.logo} onChange={()=>void appearance.setDisplay('logo')}/><span>Mostrar logo</span></label></div>
  </fieldset>
  <div className="settings-tools"><label className={'file-button branding-upload'+(disabled?' is-disabled':'')}>{appearance.logo?'Cambiar logo':'Subir logo'}<input type="file" accept="image/png,image/jpeg,image/webp" disabled={disabled} onChange={event=>{const file=event.target.files?.[0];event.target.value='';if(file)void appearance.upload(file);}}/></label>{appearance.logo&&<button className="danger" disabled={disabled} onClick={()=>void appearance.remove()}>Quitar logo</button>}</div>
  {appearance.logo&&<label className="check-setting"><input type="checkbox" checked={appearance.removeWhite} disabled={disabled} onChange={event=>void appearance.setRemoveWhite(event.target.checked)}/><span>Quitar fondo blanco<small>Convierte el fondo blanco o casi blanco conectado a los bordes en transparencia. Podés desmarcarlo para restaurar el original.</small></span></label>}
  {appearance.logo&&<p className="hint">Un solo logo para ambos modos. Los logos en blanco o negro se adaptan automáticamente; los de color conservan sus colores.</p>}
  <p className="hint">PNG, JPG o WebP. Hasta 5 MB. {appearance.remoteEnabled?'Se sincroniza con tu cuenta para esta banda o solista. También queda disponible sin conexión.':'Se guarda para esta banda o solista en este dispositivo.'}</p>
  {appearance.syncStatus&&<p role="status">{appearance.syncStatus}</p>}
  {appearance.syncError&&<div className="portal-error" role="alert"><p>{appearance.syncError}</p><div className="settings-tools">{appearance.conflict?<><button disabled={disabled} onClick={()=>void appearance.useCloud()}>Usar versión de la nube</button><button disabled={disabled} onClick={()=>void appearance.keepLocal()}>Conservar mi versión</button></>:<button disabled={disabled||!navigator.onLine} onClick={()=>void appearance.retry()}>Reintentar sincronización</button>}</div></div>}
  {appearance.busy&&<p role="status">Guardando…</p>}{appearance.error&&<p className="portal-error" role="alert">{appearance.error}</p>}
 </section>;
}
