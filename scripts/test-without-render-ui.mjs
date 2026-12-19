import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {chromium} from 'playwright';
const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{...process.env,PORT:'4289'}});let browser;const errors=[];
const library={songs:[{id:'one',title:'Uno',artist:'',lyrics:'Hola músicos\n\nOtra estrofa',lyricFormats:[{start:0,end:4,color:'#ff0000',bold:true}]},{id:'two',title:'Dos',artist:'',lyrics:'Segunda canción'}],order:['one','two']};
try{
 await once(server.stdout,'data');browser=await chromium.launch({headless:true,channel:'chrome'});
 const device=async()=>{const ctx=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});await ctx.addInitScript(()=>{window.__websocketAttempts=0;window.WebSocket=class{constructor(){window.__websocketAttempts++;throw Error('No debe usarse WebSocket.');}};});const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:4289');await page.getByRole('button',{name:'Usar en este dispositivo'}).click();await page.getByLabel('Nombre de la banda o solista').fill('Banda propia');await page.getByRole('button',{name:'Crear espacio vacío'}).click();await page.getByRole('button',{name:'Preferencias visuales',exact:true}).click();await page.locator('input[type=file]').setInputFiles({name:'repertorio.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(library))});await page.getByRole('status').filter({hasText:'Repertorio importado'}).waitFor();return {ctx,page};};
 const a=await device(),b=await device();
 await b.page.getByLabel('Tamaño de fuente',{exact:true}).fill('40');await b.page.getByLabel('Mostrar formato de las canciones').uncheck();
 for(const {page} of [a,b]){await page.getByRole('button',{name:'Volver al inicio',exact:true}).click();assert.equal(await page.getByRole('button',{name:/Sincronizar|Colaborar sin cuenta|Notebook/}).count(),0);await page.getByRole('button',{name:/Entrar al escenario/}).click();await page.getByRole('heading',{name:'Uno',exact:true}).waitFor();}
 assert.equal(await a.page.locator('.lyrics-inner').evaluate(el=>getComputedStyle(el).fontSize),'26px');assert.equal(await b.page.locator('.lyrics-inner').evaluate(el=>getComputedStyle(el).fontSize),'40px');
 assert.ok(await a.page.locator('.lyrics-inner').innerHTML().then(html=>html.includes('rgb(255, 0, 0)')));assert.equal(await b.page.locator('.lyrics-inner').innerHTML().then(html=>html.includes('rgb(255, 0, 0)')),false);
 await b.page.getByRole('button',{name:'Siguiente',exact:true}).click();await b.page.getByRole('heading',{name:'Dos',exact:true}).waitFor();await a.page.getByRole('heading',{name:'Uno',exact:true}).waitFor();
 for(const {page} of [a,b])assert.equal(await page.evaluate(()=>window.__websocketAttempts),0);
 await b.page.getByRole('button',{name:'Salir del modo escenario',exact:true}).click();await b.page.getByRole('button',{name:/^Banda y shows/}).click();await b.page.getByRole('heading',{name:'Listas compartidas con la banda'}).waitFor();
 for(const width of [320,390,768,1440]){await b.page.setViewportSize({width,height:900});assert.ok(await b.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}
 assert.deepEqual(errors,[]);console.log('OK: lectura, canción, fuente y formato independientes en dos dispositivos; cero WebSocket; listas de banda conservadas y diseño responsive.');
}finally{await browser?.close();if(server.exitCode===null){const end=once(server,'exit');server.kill();await end;}}
