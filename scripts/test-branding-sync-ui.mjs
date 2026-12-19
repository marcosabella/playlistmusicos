import {brandingCloud} from './branding-cloud-fixture.mjs';
import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
const base='http://127.0.0.1:4306',url='https://smart-sync.supabase.test',owner='10000000-0000-4000-8000-000000000071',project='20000000-0000-4000-8000-000000000071';
const secondProject='20000000-0000-4000-8000-000000000072';
const clone=value=>structuredClone(value),scope='playlist-musicos:'+owner+':'+project;
const doc={songs:[{id:'a',title:'Uno',artist:'Banda',lyrics:'Inicial A'},{id:'b',title:'Dos',artist:'Banda',lyrics:'Inicial B'}],sets:[{id:'one',name:'Show uno',order:['a','b']},{id:'two',name:'Show dos',order:['b']}],activeSet:'one',order:['a','b']};
let library={payload:{songs:clone(doc.songs),sets:[{id:'default',name:'Mi primer show',order:[]}],activeSet:'default',order:[]},revision:1};
let personal={payload:{sets:clone(doc.sets),activeSet:'one'},revision:1},holdLibrary=false,releaseLibrary,libraryRequested;
const errors=[],conflicts=[];let ws=0;const branding=brandingCloud();
const build=spawnSync(process.execPath,['node_modules/vite/bin/vite.js','build','--mode','cloud-test','--outDir','test-results/dist-branding-sync'],{stdio:'inherit',windowsHide:true,env:{...process.env,VITE_SUPABASE_URL:url,VITE_SUPABASE_PUBLISHABLE_KEY:'test-public-key',VITE_PLAY_BILLING_ENABLED:'false',VITE_ENFORCE_PLAN_LIMITS:'false'}});if(build.status!==0)throw Error('Falló la compilación de prueba.');
const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{...process.env,PORT:'4306',DIST_DIR:'test-results/dist-branding-sync'}});let browser;
const wait=async(predicate,label)=>{const until=Date.now()+15000;while(!await predicate()){if(Date.now()>until)throw Error('Tiempo agotado: '+label);await new Promise(resolve=>setTimeout(resolve,40));}};
try{
 await once(server.stdout,'data');browser=await chromium.launch({channel:'chrome',headless:true});
 async function device(width,account=owner){
  const context=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'}),user={id:account,email:'sync@example.test',aud:'authenticated',app_metadata:{provider:'google'},user_metadata:{}};
  const token=Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url')+'.'+Buffer.from(JSON.stringify({sub:account,role:'authenticated',exp:Math.floor(Date.now()/1000)+3600})).toString('base64url')+'.test';
  await context.addInitScript(({user,token})=>{localStorage.setItem('playlist-musicos-auth',JSON.stringify({access_token:token,refresh_token:'test-refresh',expires_at:Math.floor(Date.now()/1000)+3600,expires_in:3600,token_type:'bearer',user}));window.WebSocket=class{constructor(){throw Error('No debe usarse WebSocket.');}};},{user,token});
  await context.route(url+'/**',async route=>{
   const request=route.request(),u=new URL(request.url());const headers={'Content-Type':'application/json','Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'};const send=(value,status=200)=>route.fulfill({status,headers,body:JSON.stringify(value)});
   if(request.method()==='OPTIONS')return route.fulfill({status:204,headers,body:''});
   if(await branding.handle(route,account))return;
   if(u.pathname==='/auth/v1/user')return send(user);if(u.pathname==='/auth/v1/logout')return send({});
   if(u.pathname.endsWith('/functions/v1/billing-catalog'))return send({version:'test',plans:[]});
   if(u.pathname.includes('/rpc/')){
    const name=u.pathname.split('/').at(-1),body=request.postDataJSON()||{};
    if(name==='claim_band_memberships')return send(0);if(name==='project_role')return send('owner');
    if(name==='save_document'){if(body.p_expected!==library.revision){conflicts.push('library');return send({code:'40001',message:'Revisión distinta'},409);}library={payload:clone(body.p_payload),revision:library.revision+1};return send(library.revision);}
    if(name==='save_personal_repertoire'){if(body.p_expected!==personal.revision){conflicts.push('personal');return send({code:'40001',message:'Revisión distinta'},409);}personal={payload:clone(body.p_payload),revision:personal.revision+1};return send(personal.revision);}
    throw Error('RPC inesperada: '+name);
   }
   const table=u.pathname.split('/').at(-1);let rows=[];
   if(table==='profiles')rows=[{display_name:'Músico de prueba'}];
   else if(table==='members')rows=[{user_id:account,role:'owner',label:'Responsable',projects:{id:project,name:'Banda de prueba',kind:'band'}},{user_id:account,role:'viewer',projects:{id:secondProject,name:'Otra banda',kind:'band'}}];
   else if(table==='project_documents'){if(holdLibrary){holdLibrary=false;libraryRequested?.();await new Promise(resolve=>{releaseLibrary=resolve;});}rows=[u.searchParams.get('project_id')==='eq.'+secondProject?{revision:1,payload:{songs:[{id:'other',title:'Cancion exclusiva',artist:'Otra banda',lyrics:'Solo otra banda'}],sets:[{id:'other-set',name:'Otro show',order:['other']}],activeSet:'other-set',order:['other']}}:clone(library)];}
   else if(table==='personal_repertoires'){assert.equal(u.searchParams.get('user_id'),'eq.'+account);rows=u.searchParams.get('project_id')==='eq.'+secondProject?[{revision:1,payload:{sets:[{id:'other-set',name:'Otro show',order:['other']}],activeSet:'other-set'}}]:[clone(personal)];}
   else if(['shares','band_access','project_memberships'].includes(table))rows=[];
   else throw Error('Tabla inesperada: '+table);
   return send(request.headers().accept?.includes('vnd.pgrst.object')?(rows[0]||null):rows);
  });
  const page=await context.newPage();page.setDefaultTimeout(15000);page.on('pageerror',error=>errors.push(error.message));page.on('websocket',()=>ws++);await page.goto(base);await page.getByRole('heading',{name:'Mis proyectos',exact:true}).waitFor();const labels=()=>page.locator('.sidebar-links').locator(':scope > button, .sidebar-group-toggle').evaluateAll(buttons=>buttons.map(button=>button.getAttribute('aria-label')));const before=await labels();await page.getByRole('button',{name:/BANDA Banda de prueba/}).click();await page.locator('.project-brand').waitFor();assert.deepEqual(await labels(),before);assert.deepEqual(before,['Mis proyectos','Suscripciones','Mi cuenta','Ajustes','Cambiar de proyecto']);await page.getByRole('button',{name:/^Banda y shows/}).click();await page.getByRole('navigation',{name:'Administraci\u00f3n del proyecto',exact:true}).waitFor();return {context,page};
 }

 const phone=await device(390),pc=await device(1440);
 const key=owner+':'+project;
 const settings=async page=>{await page.getByRole('button',{name:'Identidad musical',exact:true}).click();await page.getByRole('heading',{name:'Identidad musical',level:1,exact:true}).waitFor();await wait(()=>page.getByRole('radio',{name:'Mostrar nombre',exact:true}).isEnabled(),'branding loaded');};
 const home=async page=>{await page.getByRole('button',{name:'Volver al inicio',exact:true}).click();};
 const refresh=page=>page.evaluate(()=>window.dispatchEvent(new Event('focus')));
 const ready=page=>page.getByText('Sincronizado con tu cuenta',{exact:true}).waitFor();
 const fixture=async(page,color)=>({name:'logo.png',mimeType:'image/png',buffer:Buffer.from(await page.evaluate(color=>{const c=document.createElement('canvas');c.width=300;c.height=150;const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,300,150);ctx.fillStyle=color;ctx.fillRect(60,30,180,90);return c.toDataURL().split(',')[1];},color),'base64')});
 for(const {page} of [phone,pc])await page.locator('.project-manager .screen-back').click();
 await settings(phone.page);await phone.page.locator('.branding-upload input').setInputFiles(await fixture(phone.page,'black'));await ready(phone.page);assert.equal(branding.rows.get(key).revision,1);assert.equal(branding.rows.get(key).remove_white,true);
 await refresh(pc.page);await pc.page.locator('.project-brand img').waitFor();await settings(pc.page);await ready(pc.page);assert.ok(await pc.page.getByRole('checkbox',{name:/Quitar fondo blanco/}).isChecked());
 // PC -> mobile: display choice and background processing are synchronized too.
 await pc.page.getByRole('checkbox',{name:/Quitar fondo blanco/}).click();await wait(()=>branding.rows.get(key).revision===2,'PC background saved');await refresh(phone.page);await wait(async()=>!(await phone.page.getByRole('checkbox',{name:/Quitar fondo blanco/}).isChecked()),'background reached phone');
 await pc.page.getByRole('radio',{name:'Mostrar nombre',exact:true}).click();await wait(()=>branding.rows.get(key).revision===3,'name saved');await refresh(phone.page);await wait(()=>phone.page.getByRole('radio',{name:'Mostrar nombre',exact:true}).isChecked(),'name reached phone');
 await phone.page.getByRole('radio',{name:'Mostrar logo',exact:true}).click();await wait(()=>branding.rows.get(key).revision===4,'logo display saved');await refresh(pc.page);await wait(()=>pc.page.getByRole('radio',{name:'Mostrar logo',exact:true}).isChecked(),'logo reached PC');
 // Pending offline upload must survive until connection returns.
 await phone.context.setOffline(true);await phone.page.locator('.branding-upload input').setInputFiles(await fixture(phone.page,'red'));await phone.page.getByText('Pendiente de sincronizar',{exact:true}).waitFor();assert.equal(branding.rows.get(key).revision,4);
 await phone.context.setOffline(false);await refresh(phone.page);await wait(()=>branding.rows.get(key).revision===5,'offline upload synchronized');await ready(phone.page);const redSource=branding.rows.get(key).source_base64;
 await refresh(pc.page);await wait(()=>pc.page.locator('.project-brand-preview img').first().getAttribute('data-tone').then(tone=>tone==='color'),'red logo reached PC');
 // Explicit conflict resolution prevents an older offline file overwriting a newer one.
 await phone.context.setOffline(true);await phone.page.locator('.branding-upload input').setInputFiles(await fixture(phone.page,'blue'));await phone.page.getByText('Pendiente de sincronizar',{exact:true}).waitFor();
 await pc.page.locator('.branding-upload input').setInputFiles(await fixture(pc.page,'green'));await wait(()=>branding.rows.get(key).revision===6,'PC new logo');const greenSource=branding.rows.get(key).source_base64;assert.notEqual(greenSource,redSource);
 await phone.context.setOffline(false);await refresh(phone.page);await phone.page.getByRole('button',{name:'Usar versión de la nube',exact:true}).waitFor();assert.equal(branding.rows.get(key).source_base64,greenSource);await phone.page.getByRole('button',{name:'Usar versión de la nube',exact:true}).click();await ready(phone.page);
 // Cloud errors retain a pending local copy and retry is explicit.
 branding.setUnavailable(true);await pc.page.locator('.branding-upload input').setInputFiles(await fixture(pc.page,'purple'));await pc.page.getByRole('button',{name:'Reintentar sincronización',exact:true}).waitFor();assert.equal(branding.rows.get(key).revision,6);
 await pc.page.reload();await pc.page.getByRole('button',{name:/BANDA Banda de prueba/}).click();await settings(pc.page);await pc.page.getByText('Pendiente de sincronizar',{exact:true}).waitFor();
 branding.setUnavailable(false);await pc.page.getByRole('button',{name:'Reintentar sincronización',exact:true}).click();await wait(()=>branding.rows.get(key).revision===7,'retry saved');await ready(pc.page);
 // Removal is a revisioned tombstone; old devices do not resurrect their logo.
 await pc.page.getByRole('button',{name:'Quitar logo',exact:true}).click();await wait(()=>branding.rows.get(key).revision===8,'removal saved');assert.equal(branding.rows.get(key).source_base64,null);await refresh(phone.page);await wait(()=>phone.page.getByRole('radio',{name:'Mostrar logo',exact:true}).isDisabled(),'removal reached phone');
 await home(phone.page);await phone.page.reload();await phone.page.getByRole('button',{name:/BANDA Banda de prueba/}).click();await settings(phone.page);assert.ok(await phone.page.getByRole('radio',{name:'Mostrar logo',exact:true}).isDisabled());
 // A second account on the same project has no access to the first account logo.
 const otherId='10000000-0000-4000-8000-000000000099',other=await device(390,otherId);await other.page.locator('.project-manager .screen-back').click();await settings(other.page);assert.ok(await other.page.getByRole('radio',{name:'Mostrar logo',exact:true}).isDisabled());
 // Upgrade a legacy local-only record, without asking for another upload.
 const legacy=await fixture(other.page,'orange');
 await other.page.evaluate(async({key,source})=>{const blob=new Blob([Uint8Array.from(atob(source),c=>c.charCodeAt(0))],{type:'image/png'});const db=await new Promise(resolve=>{const r=indexedDB.open('playlist-musicos-private',1);r.onsuccess=()=>resolve(r.result);});await new Promise(resolve=>{const tx=db.transaction('records','readwrite');tx.objectStore('records').put({display:'logo',logo:blob},key);tx.oncomplete=resolve;});db.close();},{key:'playlist-musicos:'+otherId+':'+project+':branding',source:legacy.buffer.toString('base64')});
 await other.page.reload();await other.page.getByRole('button',{name:/BANDA Banda de prueba/}).click();await settings(other.page);await ready(other.page);assert.equal(branding.rows.get(otherId+':'+project).revision,1);assert.ok(branding.rows.get(otherId+':'+project).source_base64);
 // The other resolution deliberately publishes the pending copy with a new revision.
 await other.context.setOffline(true);await other.page.locator('.branding-upload input').setInputFiles(await fixture(other.page,'blue'));await other.page.getByText('Pendiente de sincronizar',{exact:true}).waitFor();
 branding.rows.get(otherId+':'+project).revision=2;
 await other.context.setOffline(false);await refresh(other.page);await other.page.getByRole('button',{name:'Conservar mi versión',exact:true}).click();await ready(other.page);assert.equal(branding.rows.get(otherId+':'+project).revision,3);await other.context.close();
 assert.equal(library.revision,1);assert.equal(personal.revision,1);assert.deepEqual(errors,[]);assert.equal(ws,0);
 await mkdir('test-results/branding-sync',{recursive:true});await pc.page.screenshot({path:'test-results/branding-sync/pc.png',fullPage:true});await phone.page.screenshot({path:'test-results/branding-sync/mobile.png',fullPage:true});
 console.log('OK: mobile/PC cloud logo sync, display and cleanup preferences, offline upload, conflicts, retry, removal tombstone, reload, separate accounts and unchanged repertoire.');
}finally{releaseLibrary?.();await browser?.close();if(server.exitCode===null){const exit=once(server,'exit');server.kill();await exit;}}

