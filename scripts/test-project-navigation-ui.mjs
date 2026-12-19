import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
const base='http://127.0.0.1:4297',url='https://smart-sync.supabase.test',owner='10000000-0000-4000-8000-000000000071',project='20000000-0000-4000-8000-000000000071';
const secondProject='20000000-0000-4000-8000-000000000072';
const clone=value=>structuredClone(value),scope='playlist-musicos:'+owner+':'+project;
const doc={songs:[{id:'a',title:'Uno',artist:'Banda',lyrics:'Inicial A'},{id:'b',title:'Dos',artist:'Banda',lyrics:'Inicial B'}],sets:[{id:'one',name:'Show uno',order:['a','b']},{id:'two',name:'Show dos',order:['b']}],activeSet:'one',order:['a','b']};
let library={payload:{songs:clone(doc.songs),sets:[{id:'default',name:'Mi primer show',order:[]}],activeSet:'default',order:[]},revision:1};
let personal={payload:{sets:clone(doc.sets),activeSet:'one'},revision:1},holdLibrary=false,releaseLibrary,libraryRequested;
const errors=[],conflicts=[];let ws=0;
const build=spawnSync(process.execPath,['node_modules/vite/bin/vite.js','build','--mode','cloud-test','--outDir','test-results/dist-project-navigation'],{stdio:'inherit',windowsHide:true,env:{...process.env,VITE_SUPABASE_URL:url,VITE_SUPABASE_PUBLISHABLE_KEY:'test-public-key',VITE_PLAY_BILLING_ENABLED:'false',VITE_ENFORCE_PLAN_LIMITS:'false'}});if(build.status!==0)throw Error('Falló la compilación de prueba.');
const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{...process.env,PORT:'4297',DIST_DIR:'test-results/dist-project-navigation'}});let browser;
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
   if(table==='profiles')rows=[{display_name:'Músico de prueba'}];
   else if(table==='members')rows=[{user_id:owner,role:'owner',label:'Responsable',projects:{id:project,name:'Banda de prueba',kind:'band'}},{user_id:owner,role:'viewer',projects:{id:secondProject,name:'Otra banda',kind:'band'}}];
   else if(table==='project_documents'){if(holdLibrary){holdLibrary=false;libraryRequested?.();await new Promise(resolve=>{releaseLibrary=resolve;});}rows=[u.searchParams.get('project_id')==='eq.'+secondProject?{revision:1,payload:{songs:[{id:'other',title:'Cancion exclusiva',artist:'Otra banda',lyrics:'Solo otra banda'}],sets:[{id:'other-set',name:'Otro show',order:['other']}],activeSet:'other-set',order:['other']}}:clone(library)];}
   else if(table==='personal_repertoires'){assert.equal(u.searchParams.get('user_id'),'eq.'+owner);rows=u.searchParams.get('project_id')==='eq.'+secondProject?[{revision:1,payload:{sets:[{id:'other-set',name:'Otro show',order:['other']}],activeSet:'other-set'}}]:[clone(personal)];}
   else if(['shares','band_access','project_memberships'].includes(table))rows=[];
   else throw Error('Tabla inesperada: '+table);
   return send(request.headers().accept?.includes('vnd.pgrst.object')?(rows[0]||null):rows);
  });
  const page=await context.newPage();page.setDefaultTimeout(15000);page.on('pageerror',error=>errors.push(error.message));page.on('websocket',()=>ws++);await page.goto(base);await page.getByRole('heading',{name:'Mis proyectos',exact:true}).waitFor();const labels=()=>page.locator('.sidebar-links').locator(':scope > button, .sidebar-group-toggle').evaluateAll(buttons=>buttons.map(button=>button.getAttribute('aria-label')));const before=await labels();await page.getByRole('button',{name:/BANDA Banda de prueba/}).click();await page.locator('.project-brand').waitFor();assert.deepEqual(await labels(),before);assert.deepEqual(before,['Mis proyectos','Suscripciones','Mi cuenta','Ajustes','Cambiar de proyecto']);await page.getByRole('button',{name:/^Banda y shows/}).click();await page.getByRole('button',{name:'Copias y respaldo en nube',exact:true}).click();await page.getByRole('heading',{name:'Copias y respaldo en nube',exact:true}).waitFor();return {context,page};
 }

 const cache=async(page,id)=>page.evaluate(async key=>{const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('playlist-musicos-private',1);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});try{return await new Promise((resolve,reject)=>{const r=db.transaction('records').objectStore('records').get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}finally{db.close();}},'playlist-musicos:'+owner+':'+id);

 for(const width of (process.argv.length>2?process.argv.slice(2).map(Number):[320,390,768,1024,1440])){
  const {context,page}=await device(width),desktop=width>=1024;
  const toggle=page.getByRole('button',{name:/^Men. de proyectos:/}),nav=page.getByRole('navigation',{name:'Navegaci\u00f3n de proyectos'}),panel=page.getByRole('complementary',{name:'Men\u00fa principal'});
  const opened=async()=>{if(await toggle.getAttribute('aria-expanded')!=='true')await toggle.click();await panel.waitFor();await page.waitForTimeout(250);};
  const afterAction=async()=>{if(desktop)assert.equal(await toggle.getAttribute('aria-expanded'),'true');else{assert.equal(await toggle.getAttribute('aria-expanded'),'false');await panel.waitFor({state:'hidden'});}};
  if(!desktop){const buttonBounds=await toggle.boundingBox();assert.equal(Math.round(buttonBounds.width),44);assert.equal(Math.round(buttonBounds.height),44);assert.ok(buttonBounds.width<width/2);}
  await opened();const bounds=await panel.boundingBox();assert.equal(Math.round(bounds.x),0);assert.equal(Math.round(bounds.y),desktop?0:56);assert.equal(Math.round(bounds.height),desktop?900:844);assert.equal(Math.round(bounds.width),256);
  await page.keyboard.press('Escape');assert.equal(await toggle.getAttribute('aria-expanded'),'false');await page.waitForTimeout(250);
  if(desktop){assert.equal(Math.round((await panel.boundingBox()).width),64);await nav.getByRole('button',{name:'Cambiar de proyecto',exact:true}).click();assert.equal(await toggle.getAttribute('aria-expanded'),'true');}else{await panel.waitFor({state:'hidden'});await opened();await page.mouse.click(width-2,880);await panel.waitFor({state:'hidden'});}
  await opened();const group=nav.getByRole('button',{name:'Cambiar de proyecto',exact:true});await group.click();assert.equal(await group.getAttribute('aria-expanded'),'false');assert.equal(await nav.getByRole('button',{name:'Otra banda',exact:true}).count(),0);await group.click();
  await nav.getByRole('button',{name:'Suscripciones',exact:true}).click();await page.getByRole('heading',{name:'Suscripciones',level:1,exact:true}).waitFor();await afterAction();
  await page.getByRole('button',{name:/Volver al proyecto/}).click();await page.locator('.project-manager').waitFor();
  await opened();await nav.getByRole('button',{name:'Mi cuenta',exact:true}).click();await page.getByRole('heading',{name:'Mi cuenta',level:1,exact:true}).waitFor();await afterAction();
  assert.equal(await page.locator('.account-privacy').count(),1);await page.getByRole('button',{name:/Volver al proyecto/}).click();await page.locator('.project-manager').waitFor();
  await opened();await nav.getByRole('button',{name:'Otra banda',exact:true}).click();await page.getByRole('button',{name:'Men\u00fa de proyectos: Otra banda',exact:true}).waitFor();await afterAction();
  assert.equal(await page.locator('.dashboard>.page-heading').count(),0);
  await page.getByRole('button',{name:/^Biblioteca/}).click();await page.getByRole('button',{name:/^Cancion exclusiva/}).waitFor();assert.equal(await page.getByRole('button',{name:/Uno.*Banda/}).count(),0);
  assert.equal((await cache(page,secondProject)).doc.songs[0].id,'other');assert.equal((await cache(page,project)).doc.songs[0].id,'a');
  await opened();await nav.getByRole('button',{name:'Banda de prueba',exact:true}).click();await page.getByRole('button',{name:'Men\u00fa de proyectos: Banda de prueba',exact:true}).waitFor();await afterAction();
  await page.getByRole('button',{name:/^Banda y shows/}).click();await page.locator('.project-manager').waitFor();await page.getByRole('button',{name:'Copias y respaldo en nube',exact:true}).click();await afterAction();
  await context.setOffline(true);const edited=clone((await cache(page,project)).doc);edited.songs[0].lyrics='Pendiente offline '+width;
  await page.getByLabel('Importar proyecto',{exact:true}).setInputFiles({name:'prueba.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(edited))});
  await wait(async()=>((await cache(page,project)).doc.songs[0].lyrics===edited.songs[0].lyrics),'offline saved');
  await opened();await nav.getByRole('button',{name:'Otra banda',exact:true}).click();await page.getByRole('button',{name:'Men\u00fa de proyectos: Otra banda',exact:true}).waitFor();await afterAction();
  await opened();await nav.getByRole('button',{name:'Banda de prueba',exact:true}).click();await page.getByRole('button',{name:'Men\u00fa de proyectos: Banda de prueba',exact:true}).waitFor();await afterAction();
  assert.equal((await cache(page,project)).doc.songs[0].lyrics,edited.songs[0].lyrics);assert.equal((await cache(page,secondProject)).doc.songs[0].lyrics,'Solo otra banda');
  await context.setOffline(false);await opened();await nav.getByRole('button',{name:'Mis proyectos',exact:true}).click();await page.getByRole('heading',{name:'Mis proyectos',exact:true}).waitFor();await afterAction();
  await opened();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await mkdir('test-results/project-navigation',{recursive:true});
  if(desktop)assert.ok(await page.locator('#root').evaluate(el=>el.getBoundingClientRect().x>=256));await page.screenshot({path:'test-results/project-navigation/'+width+'.png',fullPage:true});
  if(width===390){await page.evaluate(()=>{document.documentElement.dataset.theme='light';});assert.equal(await page.locator('.mobile-navigation-header').evaluate(el=>getComputedStyle(el).color),'rgb(23, 36, 27)');await page.screenshot({path:'test-results/project-navigation/mobile-light.png',fullPage:true});await page.evaluate(()=>{document.documentElement.dataset.theme='dark';});}
  if(desktop){await page.evaluate(()=>{document.documentElement.dataset.theme='light';});await page.waitForTimeout(250);assert.ok(await page.locator('#root').evaluate(el=>el.getBoundingClientRect().x>=256));await page.screenshot({path:'test-results/project-navigation/light.png',fullPage:true});assert.equal(await panel.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(255, 255, 255)');await toggle.click();await page.waitForTimeout(250);await page.screenshot({path:'test-results/project-navigation/sidebar-collapsed.png',fullPage:true});}
  assert.equal(await page.locator('.session-exit').count(),0);const logout=panel.getByRole('button',{name:/^Cerrar sesi.n$/});assert.equal(await logout.count(),1);await logout.click();await page.getByRole('button',{name:/Iniciar sesi.n con Google/}).waitFor();assert.equal(await page.locator('.project-navigation').count(),0);
  await context.close();
 }
 assert.deepEqual(errors,[]);console.log('OK: sidebar expanded/collapsed, mobile drawer, grouped bands, navigation, logout, separate libraries and offline pending edits preserved.');
}finally{releaseLibrary?.();await browser?.close();if(server.exitCode===null){const exit=once(server,'exit');server.kill();await exit;}}
