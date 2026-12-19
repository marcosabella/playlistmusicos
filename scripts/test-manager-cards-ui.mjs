import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
const base='http://127.0.0.1:4301',url='https://smart-sync.supabase.test',owner='10000000-0000-4000-8000-000000000071',project='20000000-0000-4000-8000-000000000071';
let linkRows=[],failRevoke=false,serial=0;
const secondProject='20000000-0000-4000-8000-000000000072';
const clone=value=>structuredClone(value),scope='playlist-musicos:'+owner+':'+project;
const doc={songs:[{id:'a',title:'Uno',artist:'Banda',lyrics:'Inicial A'},{id:'b',title:'Dos',artist:'Banda',lyrics:'Inicial B'}],sets:[{id:'one',name:'Show uno',order:['a','b']},{id:'two',name:'Show dos',order:['b']}],activeSet:'one',order:['a','b']};
let library={payload:{songs:clone(doc.songs),sets:[{id:'default',name:'Mi primer show',order:[]}],activeSet:'default',order:[]},revision:1};
let personal={payload:{sets:clone(doc.sets),activeSet:'one'},revision:1},holdLibrary=false,releaseLibrary,libraryRequested;
const errors=[],conflicts=[];let ws=0;
const build=spawnSync(process.execPath,['node_modules/vite/bin/vite.js','build','--mode','cloud-test','--outDir','test-results/dist-manager-cards'],{stdio:'inherit',windowsHide:true,env:{...process.env,VITE_SUPABASE_URL:url,VITE_SUPABASE_PUBLISHABLE_KEY:'test-public-key',VITE_PLAY_BILLING_ENABLED:'false',VITE_ENFORCE_PLAN_LIMITS:'false'}});if(build.status!==0)throw Error('Falló la compilación de prueba.');
const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{...process.env,PORT:'4301',DIST_DIR:'test-results/dist-manager-cards'}});let browser;
const wait=async(predicate,label)=>{const until=Date.now()+15000;while(!await predicate()){if(Date.now()>until)throw Error('Tiempo agotado: '+label);await new Promise(resolve=>setTimeout(resolve,40));}};
try{
 await once(server.stdout,'data');browser=await chromium.launch({channel:'chrome',headless:true});
 async function device(width,role='owner',native=false){
  const context=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'}),user={id:owner,email:'sync@example.test',aud:'authenticated',app_metadata:{provider:'google'},user_metadata:{}};
  const token=Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url')+'.'+Buffer.from(JSON.stringify({sub:owner,role:'authenticated',exp:Math.floor(Date.now()/1000)+3600})).toString('base64url')+'.test';
  await context.addInitScript(({user,token})=>{localStorage.setItem('playlist-musicos-auth',JSON.stringify({access_token:token,refresh_token:'test-refresh',expires_at:Math.floor(Date.now()/1000)+3600,expires_in:3600,token_type:'bearer',user}));window.WebSocket=class{constructor(){throw Error('No debe usarse WebSocket.');}};},{user,token});
  if(native)await context.addInitScript(()=>{window.androidBridge={};window.__nativeCalls=[];window.__nativeListeners={};const methods={App:['getLaunchUrl','minimizeApp','removeListener'],StageDevice:['keepAwake'],Share:['share'],Browser:['open','close']};window.Capacitor={PluginHeaders:Object.entries(methods).map(([name,methods])=>({name,methods:[...methods.map(name=>({name,rtype:'promise'})),{name:'addListener',rtype:'callback'}]})),nativePromise:async(plugin,method,options)=>{window.__nativeCalls.push({plugin,method,options});return {};},nativeCallback:(plugin,method,options,callback)=>{window.__nativeListeners[options.eventName]=callback;return 'listener';}};});
  await context.route(url+'/**',async route=>{
   const request=route.request(),u=new URL(request.url());const headers={'Content-Type':'application/json','Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'};const send=(value,status=200)=>route.fulfill({status,headers,body:JSON.stringify(value)});
   if(request.method()==='OPTIONS')return route.fulfill({status:204,headers,body:''});
   if(u.pathname==='/auth/v1/user')return send(user);if(u.pathname==='/auth/v1/logout')return send({});
   if(u.pathname.endsWith('/functions/v1/billing-catalog'))return send({version:'test',plans:[]});
   if(u.pathname.includes('/rpc/')){
    const name=u.pathname.split('/').at(-1),body=request.postDataJSON()||{};
    if(name==='create_share'){assert.equal(role,'owner');serial++;const token='50000000-0000-4000-8000-'+String(serial).padStart(12,'0');linkRows.push({id:'40000000-0000-4000-8000-'+String(serial).padStart(12,'0'),token,name:body.p_name,enabled:true,payload:body.p_payload});return send(token);}
    if(name==='read_share')return send(linkRows.find(row=>row.token===body.p_token&&row.enabled)?.payload||null);
    if(name==='claim_band_memberships')return send(0);if(name==='project_role')return send(role);
    if(name==='save_document'){if(body.p_expected!==library.revision){conflicts.push('library');return send({code:'40001',message:'Revisión distinta'},409);}library={payload:clone(body.p_payload),revision:library.revision+1};return send(library.revision);}
    if(name==='save_personal_repertoire'){if(body.p_expected!==personal.revision){conflicts.push('personal');return send({code:'40001',message:'Revisión distinta'},409);}personal={payload:clone(body.p_payload),revision:personal.revision+1};return send(personal.revision);}
    throw Error('RPC inesperada: '+name);
   }
   const table=u.pathname.split('/').at(-1);let rows=[];
   if(table==='shares'&&request.method()==='PATCH'){if(failRevoke)return send({message:'temporary failure'},503);const row=linkRows.find(row=>'eq.'+row.id===u.searchParams.get('id'));assert.ok(row);row.enabled=false;return send(null);}
   if(table==='shares')return send(u.searchParams.get('scope')==='eq.link'?linkRows:[]);
   if(table==='profiles')rows=[{display_name:'Músico de prueba'}];
   else if(table==='members')rows=[{user_id:owner,role,label:'Responsable',projects:{id:project,name:'Banda de prueba',kind:'band'}},{user_id:owner,role:'viewer',projects:{id:secondProject,name:'Otra banda',kind:'band'}}];
   else if(table==='project_documents'){if(holdLibrary){holdLibrary=false;libraryRequested?.();await new Promise(resolve=>{releaseLibrary=resolve;});}rows=[u.searchParams.get('project_id')==='eq.'+secondProject?{revision:1,payload:{songs:[{id:'other',title:'Cancion exclusiva',artist:'Otra banda',lyrics:'Solo otra banda'}],sets:[{id:'other-set',name:'Otro show',order:['other']}],activeSet:'other-set',order:['other']}}:clone(library)];}
   else if(table==='personal_repertoires'){assert.equal(u.searchParams.get('user_id'),'eq.'+owner);rows=u.searchParams.get('project_id')==='eq.'+secondProject?[{revision:1,payload:{sets:[{id:'other-set',name:'Otro show',order:['other']}],activeSet:'other-set'}}]:[clone(personal)];}
   else if(['shares','band_access','project_memberships'].includes(table))rows=[];
   else throw Error('Tabla inesperada: '+table);
   return send(request.headers().accept?.includes('vnd.pgrst.object')?(rows[0]||null):rows);
  });
  const page=await context.newPage();page.setDefaultTimeout(15000);page.on('pageerror',error=>errors.push(error.message));page.on('websocket',()=>ws++);await page.goto(base);await page.getByRole('heading',{name:'Mis proyectos',exact:true}).waitFor();const labels=()=>page.locator('.sidebar-links').locator(':scope > button, .sidebar-group-toggle').evaluateAll(buttons=>buttons.map(button=>button.getAttribute('aria-label')));const before=await labels();await page.getByRole('button',{name:/BANDA Banda de prueba/}).click();await page.locator('.project-brand').waitFor();assert.deepEqual(await labels(),before);assert.deepEqual(before,['Mis proyectos','Suscripciones','Mi cuenta','Ajustes','Cambiar de proyecto']);await page.getByRole('button',{name:/^Banda y shows/}).click();await page.getByRole('navigation',{name:'Administraci\u00f3n del proyecto',exact:true}).waitFor();return {context,page};
 }

 const cache=async(page,id)=>page.evaluate(async key=>{const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('playlist-musicos-private',1);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});try{return await new Promise((resolve,reject)=>{const r=db.transaction('records').objectStore('records').get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}finally{db.close();}},'playlist-musicos:'+owner+':'+id);


 for(const [width,native] of [[390,false],[1440,false],[390,true]]){
  linkRows=[];failRevoke=false;const {context,page}=await device(width,'owner',native),board=page.getByRole('navigation',{name:'Administraci\u00f3n del proyecto'});
  assert.equal(await board.getByRole('button').count(),7);assert.equal(await page.locator('.project-manager .portal-card').count(),0);assert.equal(await page.getByRole('heading',{name:'Planes para tu m\u00fasica',exact:true}).count(),0);
  await mkdir('test-results/manager-cards',{recursive:true});await page.screenshot({path:'test-results/manager-cards/overview-'+width+(native?'-android':'')+'.png',fullPage:true});
  for(const title of ['Perfil del proyecto','Mis listas de shows','Copias y respaldo en nube','Listas compartidas con la banda','Integrantes de la banda']){await board.getByRole('button',{name:title,exact:true}).click();await page.getByRole('heading',{name:title,exact:true}).waitFor();await page.getByRole('button',{name:'Volver a Banda y shows',exact:true}).click();await board.waitFor();}
  await board.getByRole('button',{name:'Compartir el show actual',exact:true}).click();const field=page.getByRole('textbox',{name:'Enlace para compartir',exact:true}),copy=page.getByRole('button',{name:'Copiar enlace',exact:true}),share=page.getByRole('button',{name:'Compartir enlace',exact:true});
  assert.equal(await field.inputValue(),'');assert.ok(await copy.isDisabled());assert.ok(await share.isDisabled());
  await page.getByRole('button',{name:'Crear enlace compartido',exact:true}).click();await wait(async()=>!!await field.inputValue(),'link created');const first=await field.inputValue();assert.equal(new URL(first).searchParams.get('share'),linkRows[0].token);
  await page.evaluate(()=>{window.copied='';Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.copied=text;}}});});await copy.click();await wait(()=>page.evaluate(()=>!!window.copied),'copied');assert.equal(await page.evaluate(()=>window.copied),first);
  if(native){await share.click();await wait(()=>page.evaluate(()=>window.__nativeCalls.some(call=>call.plugin==='Share'&&call.method==='share')),'Android share');const data=await page.evaluate(()=>window.__nativeCalls.find(call=>call.plugin==='Share').options);assert.equal(data.url,first);assert.equal(data.dialogTitle,'Compartir enlace');}
  else{
   await page.evaluate(()=>{window.shared=[];Object.defineProperty(navigator,'share',{configurable:true,value:async data=>{window.shared.push(data);}});});await share.click();await wait(()=>page.evaluate(()=>window.shared.length===1),'web share');assert.equal(await page.evaluate(()=>window.shared[0].url),first);
   await page.evaluate(()=>Object.defineProperty(navigator,'share',{configurable:true,value:async()=>{throw new DOMException('Canceled','AbortError');}}));await share.click();assert.equal(await field.inputValue(),first);
   await page.evaluate(()=>{Object.defineProperty(navigator,'share',{configurable:true,value:undefined});window.opened=[];window.open=url=>{window.opened.push(url);return null;};});await share.click();await wait(()=>page.evaluate(()=>window.opened.length===1),'WhatsApp fallback');const whatsapp=new URL(await page.evaluate(()=>window.opened[0]));assert.equal(whatsapp.hostname,'wa.me');assert.ok(whatsapp.searchParams.get('text').includes(first));
  }
  await page.getByRole('button',{name:'Crear enlace compartido',exact:true}).click();await wait(async()=>(await field.inputValue())!==first,'second link');const second=await field.inputValue(),rows=page.locator('.manager-panel .portal-rows>div');
  await rows.nth(0).getByRole('button',{name:'Revocar enlace',exact:true}).click();await wait(()=>Promise.resolve(!linkRows[0].enabled),'first revoked');assert.equal(await field.inputValue(),second);
  failRevoke=true;await rows.nth(1).getByRole('button',{name:'Revocar enlace',exact:true}).click();await page.locator('.account-notices [role=alert]').waitFor();assert.equal(await field.inputValue(),second);assert.equal(linkRows[1].enabled,true);failRevoke=false;
  await rows.nth(1).getByRole('button',{name:'Revocar enlace',exact:true}).click();await wait(async()=>await field.inputValue()==='','revoked field cleared');assert.ok(await copy.isDisabled());assert.ok(await share.isDisabled());
  await page.screenshot({path:'test-results/manager-cards/revoked-'+width+(native?'-android':'')+'.png',fullPage:true});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const publicPage=await context.newPage();await publicPage.goto(base+'/?share='+new URL(second).searchParams.get('share'));await publicPage.getByRole('alert').waitFor();assert.ok((await publicPage.getByRole('alert').innerText()).includes('revocado'));await publicPage.close();
  await page.getByRole('button',{name:'Volver a Banda y shows',exact:true}).click();await page.getByRole('button',{name:'Volver al inicio',exact:true}).click();if(await page.getByRole('button',{name:/^Men. de proyectos:/}).getAttribute('aria-expanded')!=='true')await page.getByRole('button',{name:/^Men. de proyectos:/}).click();await page.getByRole('navigation',{name:'Navegaci\u00f3n de proyectos'}).getByRole('button',{name:'Mis proyectos',exact:true}).click();await page.getByRole('heading',{name:'Mis proyectos',exact:true}).waitFor();assert.equal(await page.locator('.project-delete').count(),0);await context.close();
 }
 const viewer=await device(390,'viewer');await viewer.page.getByRole('navigation',{name:'Administraci\u00f3n del proyecto'}).waitFor();assert.equal(await viewer.page.getByRole('button',{name:'Eliminar banda',exact:true}).count(),0);await viewer.page.getByRole('button',{name:'Perfil del proyecto',exact:true}).click();assert.ok(await viewer.page.getByRole('textbox',{name:'Nombre',exact:true}).isDisabled());await viewer.page.getByRole('button',{name:'Volver a Banda y shows',exact:true}).click();await viewer.page.getByRole('button',{name:'Compartir el show actual',exact:true}).click();assert.ok(await viewer.page.getByRole('button',{name:'Crear enlace compartido',exact:true}).isDisabled());await viewer.context.close();
 assert.deepEqual(errors,[]);console.log('OK: administration cards and return, existing sections, web/native/WhatsApp share, copy, multiple links, failed revoke preserved, successful revoke clears field and disables actions, revoked public link denied, viewer permissions, no deletion from project picker.');
}finally{releaseLibrary?.();await browser?.close();if(server.exitCode===null){const exit=once(server,'exit');server.kill();await exit;}}
