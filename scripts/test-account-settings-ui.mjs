import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
const base='http://127.0.0.1:4300',url='https://smart-sync.supabase.test',owner='10000000-0000-4000-8000-000000000071',project='20000000-0000-4000-8000-000000000071';
let profileName='Dixon',failProfileUpdate=false;const updates=[];
const secondProject='20000000-0000-4000-8000-000000000072';
const clone=value=>structuredClone(value),scope='playlist-musicos:'+owner+':'+project;
const doc={songs:[{id:'a',title:'Uno',artist:'Banda',lyrics:'Inicial A'},{id:'b',title:'Dos',artist:'Banda',lyrics:'Inicial B'}],sets:[{id:'one',name:'Show uno',order:['a','b']},{id:'two',name:'Show dos',order:['b']}],activeSet:'one',order:['a','b']};
let library={payload:{songs:clone(doc.songs),sets:[{id:'default',name:'Mi primer show',order:[]}],activeSet:'default',order:[]},revision:1};
let personal={payload:{sets:clone(doc.sets),activeSet:'one'},revision:1},holdLibrary=false,releaseLibrary,libraryRequested;
const errors=[],conflicts=[];let ws=0;
const build=spawnSync(process.execPath,['node_modules/vite/bin/vite.js','build','--mode','cloud-test','--outDir','test-results/dist-account-settings'],{stdio:'inherit',windowsHide:true,env:{...process.env,VITE_SUPABASE_URL:url,VITE_SUPABASE_PUBLISHABLE_KEY:'test-public-key',VITE_PLAY_BILLING_ENABLED:'false',VITE_ENFORCE_PLAN_LIMITS:'false'}});if(build.status!==0)throw Error('Falló la compilación de prueba.');
const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{...process.env,PORT:'4300',DIST_DIR:'test-results/dist-account-settings'}});let browser;
const wait=async(predicate,label)=>{const until=Date.now()+15000;while(!await predicate()){if(Date.now()>until)throw Error('Tiempo agotado: '+label);await new Promise(resolve=>setTimeout(resolve,40));}};
try{
 await once(server.stdout,'data');browser=await chromium.launch({channel:'chrome',headless:true});
 async function device(width){
  const context=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'}),user={id:owner,email:'sync@example.test',aud:'authenticated',app_metadata:{provider:'google'},user_metadata:{}};
  const token=Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url')+'.'+Buffer.from(JSON.stringify({sub:owner,role:'authenticated',exp:Math.floor(Date.now()/1000)+3600})).toString('base64url')+'.test';
  await context.addInitScript(({user,token})=>{localStorage.setItem('playlist-musicos-auth',JSON.stringify({access_token:token,refresh_token:'test-refresh',expires_at:Math.floor(Date.now()/1000)+3600,expires_in:3600,token_type:'bearer',user}));window.WebSocket=class{constructor(){throw Error('No debe usarse WebSocket.');}};},{user,token});
  await context.route(url+'/**',async route=>{
   const request=route.request(),u=new URL(request.url());const headers={'Content-Type':'application/json','Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'};const send=(value,status=200)=>route.fulfill({status,headers,body:JSON.stringify(value)});
   if(request.method()==='OPTIONS')return route.fulfill({status:204,headers,body:''});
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
   if(table==='profiles'&&request.method()==='PATCH'){const body=request.postDataJSON();assert.equal(u.searchParams.get('user_id'),'eq.'+owner);assert.deepEqual(Object.keys(body),['display_name']);updates.push(body);if(failProfileUpdate)return send({message:'temporary error'},503);profileName=body.display_name;return send({display_name:profileName});}
   if(table==='profiles')rows=[{display_name:profileName}];
   else if(table==='projects'){assert.equal(u.searchParams.get('owner_id'),'eq.'+owner);rows=[{id:project,name:'Banda de prueba'}];}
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
  profileName='Dixon';const {context,page}=await device(width),nav=page.getByRole('navigation',{name:'Navegaci\u00f3n de proyectos'}),toggle=page.getByRole('button',{name:/^Men. de proyectos:/});
  const account=async()=>{if(await toggle.getAttribute('aria-expanded')!=='true')await toggle.click();await nav.getByRole('button',{name:'Mi cuenta',exact:true}).waitFor();await nav.getByRole('button',{name:'Mi cuenta',exact:true}).click();await page.getByRole('heading',{name:'Mi cuenta',level:1,exact:true}).waitFor();};
  await account();const name=page.getByRole('textbox',{name:'Nombre para mostrar',exact:true}),save=page.getByRole('button',{name:'Guardar nombre',exact:true});
  assert.equal(await name.inputValue(),'Dixon');assert.ok(await save.isDisabled());assert.equal(await page.locator('.account-email dd').innerText(),'sync@example.test');assert.equal(await page.locator('.account-settings input[type=email]').count(),0);
  await name.fill('  Dixon Nuevo  ');await save.click();await page.getByText('Nombre actualizado.',{exact:true}).waitFor();assert.equal(profileName,'Dixon Nuevo');assert.equal(await page.locator('.sidebar-user-name').textContent(),'Dixon Nuevo');
  await page.reload();await page.getByRole('heading',{name:'Mis proyectos',exact:true}).waitFor();await account();assert.equal(await name.inputValue(),'Dixon Nuevo');
  await name.fill('   ');assert.ok(await save.isDisabled());await name.fill('No guardar');failProfileUpdate=true;await save.click();await page.locator('.account-settings [role=alert]').waitFor();assert.equal(profileName,'Dixon Nuevo');assert.equal(await page.locator('.sidebar-user-name').textContent(),'Dixon Nuevo');failProfileUpdate=false;
  await name.fill('Sin conexion');await context.setOffline(true);await save.click();await page.locator('.account-settings [role=alert]').waitFor();assert.equal(profileName,'Dixon Nuevo');await context.setOffline(false);
  await name.fill('Dixon Final');await save.click();await page.getByText('Nombre actualizado.',{exact:true}).waitFor();assert.equal(profileName,'Dixon Final');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await mkdir('test-results/account-settings',{recursive:true});await page.screenshot({path:'test-results/account-settings/'+width+'.png',fullPage:true});
  assert.equal(await page.locator('.account-privacy').count(),1);assert.equal(await nav.getByRole('button',{name:'Mi espacio musical',exact:true}).count(),0);
  const buttons=page.locator('.account-privacy button'),sizes=await buttons.evaluateAll(buttons=>buttons.map(button=>({w:button.getBoundingClientRect().width,h:button.getBoundingClientRect().height})));assert.equal(sizes.length,4);assert.ok(sizes.every(size=>Math.abs(size.w-sizes[0].w)<1&&Math.abs(size.h-sizes[0].h)<1),JSON.stringify(sizes));
  for(const label of ['Privacidad','Soporte','Eliminar cuenta']){await page.locator('.account-privacy').getByRole('button',{name:label,exact:true}).click();await page.getByRole('dialog').waitFor();await page.getByRole('dialog').getByRole('button',{name:'Cerrar',exact:true}).click();}
  await page.getByRole('button',{name:'Eliminar cuenta y datos',exact:true}).click();const deletion=page.getByRole('dialog');await deletion.getByRole('heading',{name:'Eliminar cuenta y datos',exact:true}).waitFor();assert.ok(await deletion.getByRole('button',{name:'Eliminar definitivamente mi cuenta',exact:true}).isDisabled());await deletion.getByRole('button',{name:'Cerrar',exact:true}).click();
  if(await toggle.getAttribute('aria-expanded')!=='true')await toggle.click();await nav.getByRole('button',{name:'Mis proyectos',exact:true}).click();await page.getByRole('heading',{name:'Mis proyectos',exact:true}).waitFor();assert.equal(await page.locator('.account-privacy').count(),0);
  await context.close();
 }
 assert.deepEqual(errors,[]);console.log('OK: account privacy shown once, old space removed, equal privacy cards, legal dialogs and account-deletion cancellation work; profile save/reload and non-editable email preserved. Synthetic accounts only.');
}finally{releaseLibrary?.();await browser?.close();if(server.exitCode===null){const exit=once(server,'exit');server.kill();await exit;}}
