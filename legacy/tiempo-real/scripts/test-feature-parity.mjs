import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const port=4284,base='http://127.0.0.1:'+port;
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:String(port)},windowsHide:true});
let browser;const errors=[];
const song={id:'parity',title:'Prueba formato',artist:'',lyrics:'Hola músicos\n\nSegunda estrofa',lyricFormats:[{start:0,end:4,bold:true,color:'#ff0000'}]};
const library={songs:[song],order:[song.id]};
try{
 await once(server.stdout,'data');browser=await chromium.launch({headless:true,channel:'chrome'});
 const device=async()=>{const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});const page=await context.newPage();page.setDefaultTimeout(12000);page.on('pageerror',e=>errors.push(e.message));await page.goto(base);await page.getByRole('button',{name:'Usar en este dispositivo'}).click();await page.getByLabel('Nombre de la banda o solista').fill('Banda prueba');await page.getByRole('button',{name:'Crear espacio vacío'}).click();return page;};
 const settings=p=>p.getByRole('button',{name:'Preferencias visuales',exact:true}).click();
 const home=async p=>{const back=p.getByRole('button',{name:'Volver al inicio',exact:true});if(await back.isVisible())await back.click();};
 const sync=async p=>{await p.getByRole('button',{name:/^Sincronizar/}).first().click();};
 const upload=async(p,doc)=>{await p.locator('input[type=file]').setInputFiles({name:'repertorio.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(doc))});await p.getByRole('status').filter({hasText:'Repertorio importado'}).waitFor();};
 const exportCopy=async p=>{const event=p.waitForEvent('download');await p.getByRole('button',{name:'Exportar copia',exact:true}).click();return JSON.parse(await readFile(await(await event).path(),'utf8'));};
 const stage=async p=>{await home(p);await p.getByRole('button',{name:/Entrar al escenario/}).click();await p.getByRole('heading',{name:song.title,exact:true}).waitFor();};
 const formatted=async(p,want)=>{await p.waitForFunction(want=>{const text=document.querySelector('.lyrics-inner')?.innerHTML||'';return text.includes('font-weight: 700')===want;},want);};
 const leader=await device(),follower=await device();
 await settings(leader);await upload(leader,library);assert.deepEqual(await exportCopy(leader),library);
 await leader.getByLabel('Exportar con formato de texto').uncheck();const plain=await exportCopy(leader);assert.equal(plain.songs[0].lyricFormats,undefined);
 await settings(follower);await follower.getByLabel('Importar con formato de texto').uncheck();await upload(follower,library);assert.equal((await exportCopy(follower)).songs[0].lyricFormats,undefined);await stage(follower);await formatted(follower,false);await follower.getByRole('button',{name:'Salir del modo escenario',exact:true}).click();
 await home(leader);await home(follower);
 const configure=async(p,mode,address)=>{await sync(p);await p.getByRole('button',{name:mode,exact:true}).click();await p.getByRole('button',{name:'Configurar conexión',exact:true}).click();await p.getByLabel(mode==='Internet'?'Servidor de sincronización':'Dirección de la notebook',{exact:true}).fill(address);await p.getByRole('button',{name:'Cerrar configuración',exact:true}).click();};
 const endpoint='ws://127.0.0.1:'+port+'/sync';
 for(const p of [leader,follower]){await configure(p,'Internet',endpoint);await p.getByLabel('Código del grupo').fill('PARIDAD');}
 await leader.getByRole('button',{name:'Crear grupo',exact:true}).click();await leader.waitForFunction(()=>document.querySelector('.sync-status')?.textContent.includes('Director'));
 await follower.getByRole('button',{name:'Unirme',exact:true}).click();await follower.waitForFunction(()=>document.querySelector('.sync-status')?.textContent.includes('Seguidor'));
 await stage(follower);await formatted(follower,true);
 await follower.getByRole('button',{name:'Ajustes de lectura',exact:true}).click();await follower.getByRole('button',{name:'Sincronizar',exact:true}).click();await follower.getByLabel('Recibir formato de las canciones').uncheck();await follower.getByRole('button',{name:'Volver al escenario',exact:true}).click();await formatted(follower,false);
 await follower.getByRole('button',{name:'Ajustes de lectura',exact:true}).click();await follower.getByRole('button',{name:'Sincronizar',exact:true}).click();await follower.getByLabel('Recibir formato de las canciones').check();await follower.getByRole('button',{name:'Volver al escenario',exact:true}).click();await formatted(follower,true);
 await follower.getByRole('button',{name:'Salir del modo escenario',exact:true}).click();await sync(follower);await follower.getByLabel('Recibir formato de las canciones').uncheck();await follower.getByRole('button',{name:'Notebook',exact:true}).click();await follower.getByRole('button',{name:'Configurar conexión',exact:true}).click();await follower.getByLabel('Dirección de la notebook').fill('https://192.168.1.10:4175');
 await follower.reload();await follower.getByRole('button',{name:'Usar en este dispositivo'}).click();await follower.getByRole('button',{name:/BANDA Banda prueba/}).click();await sync(follower);assert.equal(await follower.getByRole('button',{name:'Notebook',exact:true}).getAttribute('aria-pressed'),'true');assert.equal(await follower.getByLabel('Recibir formato de las canciones').isChecked(),false);await follower.getByRole('button',{name:'Configurar conexión',exact:true}).click();assert.equal(await follower.getByLabel('Dirección de la notebook').inputValue(),'https://192.168.1.10:4175');await follower.getByRole('button',{name:'Internet',exact:true}).click();assert.equal(await follower.getByLabel('Servidor de sincronización',{exact:true}).inputValue(),endpoint);
 for(const width of [320,390,768,1440]){await follower.setViewportSize({width,height:900});assert.ok(await follower.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}
 assert.deepEqual(errors,[]);console.log('OK: copias con/sin formato; sincronización real director/seguidor; formato recibido reversible; conexiones y preferencia persistentes; 320–1440 px.');
}finally{await browser?.close();if(server.exitCode===null){const ended=once(server,'exit');server.kill();await ended;}}
