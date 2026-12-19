import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {chromium} from 'playwright';
const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{...process.env,PORT:'4288',BILLING_RATE_PROVIDER:'test-disabled'}});let browser;const errors=[];
try{await once(server.stdout,'data');browser=await chromium.launch({headless:true,channel:'chrome'});const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:4288');await page.getByRole('button',{name:'Usar en este dispositivo'}).click();await page.getByRole('heading',{name:'Planes para tu música',exact:true}).waitFor();
 const names=['Gratis (Prueba)','Solista','Banda','Banda XL / Orquesta'];const card=name=>page.locator('.plan-option').filter({has:page.getByRole('heading',{name,exact:true})});
 for(const [i,value] of ['0,00','4,99','6,99','8,99'].entries())assert.ok((await card(names[i]).innerText()).includes(value));
 assert.ok((await card(names[0]).innerText()).includes('10 canciones'));assert.ok((await card(names[2]).innerText()).includes('6 integrantes'));assert.ok((await card(names[3]).innerText()).includes('15 integrantes'));
 await page.getByRole('button',{name:'Anual',exact:true}).click();for(const [i,value] of ['0,00','49,99','Precio por definir','Precio por definir'].entries())assert.ok((await card(names[i]).innerText()).includes(value));
 await page.getByRole('button',{name:'Elegir Solista',exact:true}).click();await page.getByRole('button',{name:'Guardar elección de plan',exact:true}).click();assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('playlist-musicos:plan-draft:local')).planId),'personal-annual');
 await page.reload();await page.getByRole('button',{name:'Usar en este dispositivo'}).click();assert.equal(await page.getByRole('button',{name:'Anual',exact:true}).getAttribute('aria-pressed'),'true');for(const width of [320,390,768,1440]){await page.setViewportSize({width,height:900});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}
 assert.deepEqual(errors,[]);console.log('OK: cuatro planes, precios mensuales/anuales, integrantes, límite Gratis, elección anual persistente y diseño responsive.');
}finally{await browser?.close();if(server.exitCode===null){const end=once(server,'exit');server.kill();await end;}}
