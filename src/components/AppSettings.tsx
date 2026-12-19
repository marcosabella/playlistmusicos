import {useAppPreferences} from '../app-preferences';

export default function AppSettings({wakeStatus}:{wakeStatus?:string}){
 const {prefs,setPrefs,storageError}=useAppPreferences();
 return <section className={'app-settings theme-'+prefs.theme+' '+(prefs.highContrast?'contrast':'soft')}>
  <p className="muted">Preferencias generales de Playlist Músicos en este dispositivo. Se mantienen al cambiar de banda o solista.</p>
  <fieldset className="theme-setting"><legend>Modo de visualización</legend><div className="theme-options"><button className="theme-choice" aria-pressed={prefs.theme==='dark'} onClick={()=>setPrefs(p=>({...p,theme:'dark'}))}><span aria-hidden="true">☾</span>Oscuro</button><button className="theme-choice" aria-pressed={prefs.theme==='light'} onClick={()=>setPrefs(p=>({...p,theme:'light'}))}><span aria-hidden="true">☀</span>Claro</button></div></fieldset>
  {prefs.theme==='dark'&&<label className="check-setting"><input type="checkbox" checked={prefs.highContrast} onChange={event=>setPrefs(p=>({...p,highContrast:event.target.checked}))}/><span>Oscuro de alto contraste</span></label>}
  <h2>Lectura</h2>
  <label className="check-setting"><input type="checkbox" checked={prefs.showChords} onChange={event=>setPrefs(p=>({...p,showChords:event.target.checked}))}/><span>Mostrar acordes<small>Desactivá para ver solo la letra del cantante. También se aplica a la vista del ojito.</small></span></label>
  <p className="hint">El ojito oculta los controles para usar el monitor de piso. Tocá la letra o presioná Escape para volver.</p>
  <label className="setting" htmlFor="app-font-size">Tamaño de fuente <output>{prefs.fontSize} px</output><input id="app-font-size" aria-label="Tamaño de fuente" type="range" min="18" max="64" value={prefs.fontSize} onChange={event=>setPrefs(p=>({...p,fontSize:+event.target.value}))}/></label>
  <label className="setting" htmlFor="app-line-height">Interlineado <output>{prefs.lineHeight.toFixed(2)}</output><input id="app-line-height" aria-label="Interlineado" type="range" min="1.2" max="2.2" step="0.05" value={prefs.lineHeight} onChange={event=>setPrefs(p=>({...p,lineHeight:+event.target.value}))}/></label>
  <label className="setting" htmlFor="app-scroll-speed">Desplazamiento automático <output>{prefs.speed} px/s</output><input id="app-scroll-speed" aria-label="Velocidad de lectura" type="range" min="5" max="90" value={prefs.speed} onChange={event=>setPrefs(p=>({...p,speed:+event.target.value}))}/></label>
  <label className="check-setting"><input type="checkbox" checked={prefs.wakeLock} onChange={event=>setPrefs(p=>({...p,wakeLock:event.target.checked}))}/><span>Mantener pantalla encendida<small>{wakeStatus||'Se activa al entrar al escenario'}</small></span></label>
  <div className="font-preview" style={{fontSize:prefs.fontSize,lineHeight:prefs.lineHeight}}>Que suene fuerte<br/>esta canción.</div>
  <label className="check-setting"><input type="checkbox" checked={prefs.syncFormatting} onChange={event=>setPrefs(p=>({...p,syncFormatting:event.target.checked}))}/><span>Mostrar formato de las canciones<small>Colores, negrita, cursiva y subrayado. Esta preferencia es solo tuya.</small></span></label>
  <p className="hint">Teclado en escenario: ← / → canción · Espacio auto · H controles · Esc cerrar panel.</p>
  {storageError&&<p className="portal-error" role="alert">Los cambios se aplicaron, pero no se pudieron guardar en este dispositivo.</p>}
 </section>;
}
