import {brandingCloud} from './branding-cloud-fixture.mjs';
import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
const base='http://127.0.0.1:4298',url='https://smart-sync.supabase.test',owner='10000000-0000-4000-8000-000000000071',project='20000000-0000-4000-8000-000000000071';
const secondProject='20000000-0000-4000-8000-000000000072';
const clone=value=>structuredClone(value),scope='playlist-musicos:'+owner+':'+project;
const doc={songs:[{id:'a',title:'Uno',artist:'Banda',lyrics:'Inicial A'},{id:'b',title:'Dos',artist:'Banda',lyrics:'Inicial B'}],sets:[{id:'one',name:'Show uno',order:['a','b']},{id:'two',name:'Show dos',order:['b']}],activeSet:'one',order:['a','b']};
let library={payload:{songs:clone(doc.songs),sets:[{id:'default',name:'Mi primer show',order:[]}],activeSet:'default',order:[]},revision:1};
let personal={payload:{sets:clone(doc.sets),activeSet:'one'},revision:1},holdLibrary=false,releaseLibrary,libraryRequested;
let holdBrandingRead=false,releaseBrandingRead,brandingReadStarted;
const errors=[],conflicts=[];let ws=0;
const build=spawnSync(process.execPath,['node_modules/vite/bin/vite.js','build','--mode','cloud-test','--outDir','test-results/dist-project-branding'],{stdio:'inherit',windowsHide:true,env:{...process.env,VITE_SUPABASE_URL:url,VITE_SUPABASE_PUBLISHABLE_KEY:'test-public-key',VITE_PLAY_BILLING_ENABLED:'false',VITE_ENFORCE_PLAN_LIMITS:'false'}});if(build.status!==0)throw Error('Falló la compilación de prueba.');
const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{...process.env,PORT:'4298',DIST_DIR:'test-results/dist-project-branding'}});let browser;
const wait=async(predicate,label)=>{const until=Date.now()+15000;while(!await predicate()){if(Date.now()>until)throw Error('Tiempo agotado: '+label);await new Promise(resolve=>setTimeout(resolve,40));}};
try{
 await once(server.stdout,'data');browser=await chromium.launch({channel:'chrome',headless:true});
 async function device(width){
  const branding=brandingCloud();
  const context=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'}),user={id:owner,email:'sync@example.test',aud:'authenticated',app_metadata:{provider:'google'},user_metadata:{}};
  const token=Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url')+'.'+Buffer.from(JSON.stringify({sub:owner,role:'authenticated',exp:Math.floor(Date.now()/1000)+3600})).toString('base64url')+'.test';
  await context.addInitScript(({user,token})=>{localStorage.setItem('playlist-musicos-auth',JSON.stringify({access_token:token,refresh_token:'test-refresh',expires_at:Math.floor(Date.now()/1000)+3600,expires_in:3600,token_type:'bearer',user}));window.WebSocket=class{constructor(){throw Error('No debe usarse WebSocket.');}};},{user,token});
  await context.route(url+'/**',async route=>{
   const request=route.request(),u=new URL(request.url());const headers={'Content-Type':'application/json','Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'};const send=(value,status=200)=>route.fulfill({status,headers,body:JSON.stringify(value)});
   if(request.method()==='OPTIONS')return route.fulfill({status:204,headers,body:''});
   if(u.pathname.endsWith('/project_branding')&&holdBrandingRead){holdBrandingRead=false;brandingReadStarted();await new Promise(resolve=>{releaseBrandingRead=resolve;});}
   if(await branding.handle(route,owner))return;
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
   else if(table==='members')rows=[{user_id:owner,role:'owner',label:'Responsable',projects:{id:project,name:'Banda de prueba',kind:'band'}},{user_id:owner,role:'viewer',projects:{id:secondProject,name:'Otra banda',kind:'band'}}];
   else if(table==='project_documents'){if(holdLibrary){holdLibrary=false;libraryRequested?.();await new Promise(resolve=>{releaseLibrary=resolve;});}rows=[u.searchParams.get('project_id')==='eq.'+secondProject?{revision:1,payload:{songs:[{id:'other',title:'Cancion exclusiva',artist:'Otra banda',lyrics:'Solo otra banda'}],sets:[{id:'other-set',name:'Otro show',order:['other']}],activeSet:'other-set',order:['other']}}:clone(library)];}
   else if(table==='personal_repertoires'){assert.equal(u.searchParams.get('user_id'),'eq.'+owner);rows=u.searchParams.get('project_id')==='eq.'+secondProject?[{revision:1,payload:{sets:[{id:'other-set',name:'Otro show',order:['other']}],activeSet:'other-set'}}]:[clone(personal)];}
   else if(['shares','band_access','project_memberships'].includes(table))rows=[];
   else throw Error('Tabla inesperada: '+table);
   return send(request.headers().accept?.includes('vnd.pgrst.object')?(rows[0]||null):rows);
  });
  const page=await context.newPage();page.setDefaultTimeout(15000);page.on('pageerror',error=>errors.push(error.message));page.on('websocket',()=>ws++);await page.goto(base);await page.getByRole('heading',{name:'Mis proyectos',exact:true}).waitFor();const labels=()=>page.locator('.sidebar-links').locator(':scope > button, .sidebar-group-toggle').evaluateAll(buttons=>buttons.map(button=>button.getAttribute('aria-label')));const before=await labels();await page.getByRole('button',{name:/BANDA Banda de prueba/}).click();await page.locator('.project-brand').waitFor();assert.deepEqual(await labels(),before);assert.deepEqual(before,['Mis proyectos','Suscripciones','Mi cuenta','Ajustes','Cambiar de proyecto']);await page.getByRole('button',{name:/^Banda y shows/}).click();await page.getByRole('navigation',{name:'Administraci\u00f3n del proyecto',exact:true}).waitFor();return {context,page};
 }

 const cache=async(page,id)=>page.evaluate(async key=>{const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('playlist-musicos-private',1);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});try{return await new Promise((resolve,reject)=>{const r=db.transaction('records').objectStore('records').get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}finally{db.close();}},'playlist-musicos:'+owner+':'+id);


 for(const width of [390,1440]){
  const {context,page}=await device(width);
  await page.locator('.project-manager .screen-back').click();
  const settings=async()=>{await page.getByRole('button',{name:'Identidad musical',exact:true}).click();await page.getByRole('heading',{name:'Identidad musical',level:1,exact:true}).waitFor();await wait(()=>page.getByRole('radio',{name:'Mostrar nombre',exact:true}).isEnabled(),'branding ready');};
  const home=async()=>{await page.getByRole('button',{name:'Volver al inicio',exact:true}).click();await page.locator('.project-brand').waitFor();};
  const checkProjectCards=async hasLogo=>{
   const menu=page.getByRole('button',{name:/^Men. de proyectos:/});
   if(await menu.getAttribute('aria-expanded')!=='true')await menu.click();
   await page.locator('.sidebar-links').getByRole('button',{name:'Mis proyectos',exact:true}).click();
   await page.getByRole('heading',{name:'Mis proyectos',exact:true}).waitFor();
   const card=page.locator('.project-card').filter({has:page.getByRole('heading',{name:hasLogo?'Logo de Banda de prueba':'Banda de prueba',exact:true})});
   await card.waitFor();
   if(hasLogo){await wait(()=>card.locator('img').evaluate(el=>el.complete&&el.naturalWidth>0),'project card logo');assert.equal(await card.locator('h2').innerText(),'');}
   else assert.equal(await card.locator('img').count(),0);
   const other=page.getByRole('button',{name:/BANDA Otra banda/});assert.equal(await other.locator('img').count(),0);assert.equal(await other.locator('h2').innerText(),'Otra banda');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await mkdir('test-results/project-branding',{recursive:true});await page.screenshot({path:`test-results/project-branding/cards-${hasLogo?'logo':'name'}-${width}.png`,fullPage:true});
   await card.click();await page.locator('.project-brand').waitFor();
  };
  const upload=()=>page.locator('.branding-upload input');
  const data=await page.evaluate(()=>{const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=512;const ctx=canvas.getContext('2d');ctx.fillStyle='#619bce';ctx.fillRect(0,0,2048,512);ctx.fillStyle='#fff';ctx.font='bold 200px sans-serif';ctx.fillText('BANDA',100,330);return canvas.toDataURL('image/png').split(',')[1];});
  const file={name:'logo.png',mimeType:'image/png',buffer:Buffer.from(data,'base64')};
  assert.equal(await page.locator('.project-brand').innerText(),'Banda de prueba');
  await checkProjectCards(false);
  await settings();assert.ok(await page.getByRole('radio',{name:'Mostrar logo',exact:true}).isDisabled());
  // Returning from the native picker triggers focus before it delivers the file.
  // Hold that background read to reproduce a slow connection deterministically.
  const readStarted=new Promise(resolve=>{brandingReadStarted=resolve;});holdBrandingRead=true;
  const chooserPromise=page.waitForEvent('filechooser');await page.locator('.branding-upload').click();const chooser=await chooserPromise;
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await readStarted;
  try{assert.ok(await upload().isEnabled(),'A background focus refresh must not disable the open file picker.');await chooser.setFiles(file);}finally{releaseBrandingRead();}
  await page.locator('.project-brand-preview img').first().waitFor();assert.ok(await page.getByRole('radio',{name:'Mostrar logo',exact:true}).isChecked());
  await home();const img=page.locator('.project-brand img');await img.waitFor();await wait(()=>img.evaluate(el=>el.complete&&el.naturalWidth>0),'header logo loaded');assert.deepEqual(await img.evaluate(el=>[el.naturalWidth,el.naturalHeight]),[1024,256]);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await mkdir('test-results/project-branding',{recursive:true});await page.screenshot({path:'test-results/project-branding/logo-'+width+'.png',fullPage:true});
  await settings();await page.getByRole('radio',{name:'Mostrar nombre',exact:true}).click();await wait(()=>page.getByRole('radio',{name:'Mostrar nombre',exact:true}).isChecked(),'name selected');await home();assert.equal(await page.locator('.project-brand img').count(),0);assert.equal(await page.locator('.project-brand').innerText(),'Banda de prueba');
  await checkProjectCards(true);
  await settings();await page.getByRole('radio',{name:'Mostrar logo',exact:true}).click();await page.locator('.project-brand-preview img').first().waitFor();await home();await img.waitFor();
  await page.reload();await page.getByRole('button',{name:/BANDA Banda de prueba/}).click();await img.waitFor();await wait(()=>img.evaluate(el=>el.complete&&el.naturalWidth>0),'logo persisted after reload');
  await settings();for(const invalid of [{name:'texto.txt',mimeType:'text/plain',buffer:Buffer.from('bad')},{name:'corrupto.png',mimeType:'image/png',buffer:Buffer.from('bad png')},{name:'grande.png',mimeType:'image/png',buffer:Buffer.alloc(5*1024*1024+1)}]){await upload().setInputFiles(invalid);await page.locator('.project-branding [role=alert]').waitFor();assert.ok(await page.getByRole('radio',{name:'Mostrar logo',exact:true}).isChecked());}
  await page.evaluate(()=>{window.originalBrandingPut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(value,key){if(String(key).endsWith(':branding'))throw new DOMException('Full','QuotaExceededError');return window.originalBrandingPut.call(this,value,key);};});
  await upload().setInputFiles(file);await page.locator('.project-branding [role=alert]').filter({hasText:/No se pudo guardar/}).waitFor();await page.evaluate(()=>{IDBObjectStore.prototype.put=window.originalBrandingPut;delete window.originalBrandingPut;});await home();await img.waitFor();
  const toggle=page.getByRole('button',{name:/^Men. de proyectos:/}),nav=page.getByRole('navigation',{name:'Navegaci\u00f3n de proyectos'});
  const changeBand=async name=>{if(await toggle.getAttribute('aria-expanded')!=='true')await toggle.click();await nav.getByRole('button',{name,exact:true}).click();await wait(async()=>await page.locator('.project-brand').getAttribute('title')===name,'band switched');if(width<1024)await page.getByRole('complementary',{name:'Men\u00fa principal'}).waitFor({state:'hidden'});};
  await changeBand('Otra banda');assert.equal(await img.count(),0);assert.equal(await page.locator('.project-brand').innerText(),'Otra banda');
  await settings();await upload().setInputFiles(file);await page.locator('.project-brand-preview img').first().waitFor();await home();await img.waitFor();
  await changeBand('Banda de prueba');await img.waitFor();await settings();await page.getByRole('button',{name:'Quitar logo',exact:true}).click();await wait(()=>page.getByRole('radio',{name:'Mostrar logo',exact:true}).isDisabled(),'removed logo');await home();assert.equal(await img.count(),0);
  await changeBand('Otra banda');await img.waitFor();await context.setOffline(true);await settings();assert.ok(await page.getByRole('radio',{name:'Mostrar logo',exact:true}).isChecked());await home();await img.waitFor();await context.setOffline(false);
  assert.equal(library.revision,1);assert.equal(personal.revision,1);await context.close();
 }
 assert.deepEqual(errors,[]);console.log('OK: upload and resize, header logo/name toggle, reload, invalid/oversized/corrupt files, storage failure, project separation, offline logo and removal. Libraries unchanged.');
}finally{releaseLibrary?.();releaseBrandingRead?.();await browser?.close();if(server.exitCode===null){const exit=once(server,'exit');server.kill();await exit;}}
