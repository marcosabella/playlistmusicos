import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {chromium} from 'playwright';
const base='http://127.0.0.1:4286';
const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{...process.env,PORT:'4286',DIST_DIR:'dist-android',ALLOWED_ORIGINS:'https://localhost'}});
let browser;const errors=[];
try{
 await once(server.stdout,'data');
 assert.equal((await fetch(base+'/api/chords/search?title=a')).status,404);
 browser=await chromium.launch({channel:'chrome',headless:true});const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
 await context.addInitScript(()=>{
  window.androidBridge={};window.__nativeCalls=[];window.__nativeListeners={};
  const methods={App:['getLaunchUrl','minimizeApp','removeListener'],StageDevice:['keepAwake'],Filesystem:['writeFile'],Share:['share'],Browser:['open','close']};
  window.Capacitor={PluginHeaders:Object.entries(methods).map(([name,methods])=>({name,methods:[...methods.map(name=>({name,rtype:'promise'})),{name:'addListener',rtype:'callback'}]})),nativePromise:async(plugin,method,options)=>{window.__nativeCalls.push({plugin,method,options});return plugin==='Filesystem'?{uri:'content://musicos/copia.json'}:{};},nativeCallback:(plugin,method,options,callback)=>{window.__nativeListeners[options.eventName]=callback;return 'listener';}};
 });
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto(base);await page.getByRole('button',{name:'Usar en este dispositivo'}).click();await page.getByLabel('Nombre de la banda o solista').fill('Banda Android');await page.getByRole('button',{name:'Crear espacio vacío'}).click();
 await page.getByRole('button',{name:'Preferencias visuales',exact:true}).click();const library={songs:[{id:'android',title:'Canción Android',artist:'',lyrics:'Hola músicos\n\nSegunda estrofa'}],order:['android']};await page.locator('input[type=file]').setInputFiles({name:'repertorio.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(library))});await page.getByRole('status').filter({hasText:'Repertorio importado'}).waitFor();
 await page.getByRole('button',{name:'Exportar copia',exact:true}).click();await page.waitForFunction(()=>window.__nativeCalls.some(c=>c.plugin==='Share'&&c.method==='share'));const copy=await page.evaluate(()=>window.__nativeCalls.find(c=>c.plugin==='Filesystem').options.data);assert.deepEqual(JSON.parse(Buffer.from(copy,'base64').toString()),library);
 await page.getByLabel('Mantener pantalla encendida').check();await page.getByRole('button',{name:'Volver al inicio',exact:true}).click();await page.getByRole('button',{name:/Entrar al escenario/}).click();await page.waitForFunction(()=>window.__nativeCalls.some(c=>c.plugin==='StageDevice'&&c.options.enabled===true));await page.evaluate(()=>window.__nativeListeners.backButton({canGoBack:false}));await page.getByRole('button',{name:/Entrar al escenario/}).waitFor();
 await page.getByRole('button',{name:/Guardar para offline/}).click();await page.getByRole('button',{name:'Guardar para offline',exact:true}).click();await page.getByText('Disponible sin conexión',{exact:true}).waitFor();await page.getByRole('button',{name:'Volver al inicio',exact:true}).click();
 await page.getByRole('button',{name:/^Mi espacio/}).click();await page.getByRole('button',{name:'Banda y shows',exact:true}).click();await page.getByRole('heading',{name:'Membresía de tu proyecto'}).waitFor();assert.equal(await page.getByText(/Mercado Pago|Banco Nación/).count(),0);assert.equal(await page.getByRole('button',{name:'Suscribirme con Google Play'}).count(),0);
 for(const width of [320,390,768]){await page.setViewportSize({width,height:900});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}
 assert.deepEqual(errors,[]);console.log('OK Android con puente simulado: biblioteca, compartir JSON nativo, pantalla encendida, botón Atrás, offline sin service worker, planes Android sin cobros habilitados sin API local ni servidor de sincronización.');
}finally{await browser?.close();if(server.exitCode===null){const end=once(server,'exit');server.kill();await end;}}
