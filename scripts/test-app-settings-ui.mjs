import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
const base='http://127.0.0.1:4302',url='https://smart-sync.supabase.test',owner='10000000-0000-4000-8000-000000000071',project='20000000-0000-4000-8000-000000000071';
const secondProject='20000000-0000-4000-8000-000000000072';
const clone=value=>structuredClone(value),scope='playlist-musicos:'+owner+':'+project;
const doc={songs:[{id:'a',title:'Uno',artist:'Banda',lyrics:'Ini[C]cial [G]A',lyricFormats:[{start:6,end:10,bold:true}]},{id:'b',title:'Dos',artist:'Banda',lyrics:'Inicial B'}],sets:[{id:'one',name:'Show uno',order:['a','b']},{id:'two',name:'Show dos',order:['b']}],activeSet:'one',order:['a','b']};
let library={payload:{songs:clone(doc.songs),sets:[{id:'default',name:'Mi primer show',order:[]}],activeSet:'default',order:[]},revision:1};
let personal={payload:{sets:clone(doc.sets),activeSet:'one'},revision:1},holdLibrary=false,releaseLibrary,libraryRequested;
const errors=[],conflicts=[];let ws=0;
const build=spawnSync(process.execPath,['node_modules/vite/bin/vite.js','build','--mode','cloud-test','--outDir','test-results/dist-app-settings'],{stdio:'inherit',windowsHide:true,env:{...process.env,VITE_SUPABASE_URL:url,VITE_SUPABASE_PUBLISHABLE_KEY:'test-public-key',VITE_PLAY_BILLING_ENABLED:'false',VITE_ENFORCE_PLAN_LIMITS:'false'}});if(build.status!==0)throw Error('Falló la compilación de prueba.');
const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{...process.env,PORT:'4302',DIST_DIR:'test-results/dist-app-settings'}});let browser;
const wait=async(predicate,label)=>{const until=Date.now()+15000;while(!await predicate()){if(Date.now()>until)throw Error('Tiempo agotado: '+label);await new Promise(resolve=>setTimeout(resolve,40));}};
try{
 await once(server.stdout,'data');browser=await chromium.launch({channel:'chrome',headless:true});
 async function device(width){
  const context=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'}),user={id:owner,email:'sync@example.test',aud:'authenticated',app_metadata:{provider:'google'},user_metadata:{}};
  const token=Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url')+'.'+Buffer.from(JSON.stringify({sub:owner,role:'authenticated',exp:Math.floor(Date.now()/1000)+3600})).toString('base64url')+'.test';
  await context.addInitScript(({user,token})=>{localStorage.setItem('playlist-musicos-auth',JSON.stringify({access_token:token,refresh_token:'test-refresh',expires_at:Math.floor(Date.now()/1000)+3600,expires_in:3600,token_type:'bearer',user}));window.WebSocket=class{constructor(){throw Error('No debe usarse WebSocket.');}};},{user,token});
  await context.addInitScript(({owner,project,secondProject})=>{localStorage.setItem('playlist-musicos:device-theme','dark');localStorage.setItem('playlist-musicos:'+owner+':'+project+':visual',JSON.stringify({theme:'light',fontSize:42,speed:31,highContrast:false}));localStorage.setItem('playlist-musicos:'+owner+':'+secondProject+':visual',JSON.stringify({theme:'dark',fontSize:22,speed:9}));},{owner,project,secondProject});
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
   else if(['shares','band_access','project_memberships','project_branding'].includes(table))rows=[];
   else throw Error('Tabla inesperada: '+table);
   return send(request.headers().accept?.includes('vnd.pgrst.object')?(rows[0]||null):rows);
  });
  const page=await context.newPage();page.setDefaultTimeout(15000);page.on('pageerror',error=>errors.push(error.message));page.on('websocket',()=>ws++);await page.goto(base);await page.getByRole('heading',{name:'Mis proyectos',exact:true}).waitFor();return {context,page};
 }

 const cache=async(page,id)=>page.evaluate(async key=>{const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('playlist-musicos-private',1);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});try{return await new Promise((resolve,reject)=>{const r=db.transaction('records').objectStore('records').get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}finally{db.close();}},'playlist-musicos:'+owner+':'+id);


 for(const width of [390,1440]){
  const {context,page}=await device(width),menu=page.getByRole('navigation',{name:'Navegaci\u00f3n de proyectos'}),toggle=page.getByRole('button',{name:/^Men. de proyectos:/});
  const openMenu=async()=>{if(await toggle.getAttribute('aria-expanded')!=='true')await toggle.click();await menu.waitFor();};
  const settings=async()=>{await openMenu();await menu.getByRole('button',{name:'Ajustes',exact:true}).click();await page.getByRole('heading',{name:'Ajustes',level:1,exact:true}).waitFor();};
  const changeBand=async name=>{await openMenu();await menu.getByRole('button',{name,exact:true}).click();await wait(async()=>await page.locator('.project-brand').getAttribute('title')===name,'band opened');};
  assert.equal(await page.evaluate(()=>document.documentElement.dataset.theme),'dark');await settings();assert.equal(await page.locator('.project-branding').count(),0);assert.equal(await page.getByRole('switch',{name:'Modo oscuro'}).count(),0);
  await page.getByRole('button',{name:'Claro',exact:true}).click();await page.waitForFunction(()=>document.documentElement.dataset.theme==='light');
  await page.getByRole('slider',{name:'Tama\u00f1o de fuente',exact:true}).evaluate(el=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,'36');el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));});
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('playlist-musicos:app-preferences')).fontSize===36);
  await changeBand('Banda de prueba');assert.ok(await page.locator('.app.theme-light').isVisible());assert.equal(await page.locator('.dashboard').getByRole('button',{name:/^Ajustes/}).count(),0);await page.getByRole('button',{name:'Identidad musical',exact:true}).click();await page.getByRole('heading',{name:'Identidad musical',level:1,exact:true}).waitFor();assert.equal(await page.getByRole('button',{name:'Claro',exact:true}).count(),0);assert.equal(await page.getByRole('slider',{name:'Tama\u00f1o de fuente',exact:true}).count(),0);await page.getByRole('button',{name:'Volver al inicio',exact:true}).click();
  await changeBand('Otra banda');assert.ok(await page.locator('.app.theme-light').isVisible());assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('playlist-musicos:app-preferences')).fontSize),36);await settings();assert.equal(await page.getByRole('slider',{name:'Tama\u00f1o de fuente',exact:true}).inputValue(),'36');
  await mkdir('test-results/app-settings',{recursive:true});await page.screenshot({path:'test-results/app-settings/'+width+'.png',fullPage:true});
  await page.reload();await page.getByRole('heading',{name:'Mis proyectos',exact:true}).waitFor();assert.equal(await page.evaluate(()=>document.documentElement.dataset.theme),'light');await changeBand('Banda de prueba');assert.ok(await page.locator('.app.theme-light').isVisible());
  const second=await context.newPage();await second.goto(base);await second.getByRole('heading',{name:'Mis proyectos',exact:true}).waitFor();const secondToggle=second.getByRole('button',{name:/^Men. de proyectos:/});if(await secondToggle.getAttribute('aria-expanded')!=='true')await secondToggle.click();await second.getByRole('navigation',{name:'Navegaci\u00f3n de proyectos'}).getByRole('button',{name:'Ajustes',exact:true}).click();await second.getByRole('button',{name:'Oscuro',exact:true}).click();await page.waitForFunction(()=>document.documentElement.dataset.theme==='dark');assert.ok(await page.locator('.app.theme-dark').isVisible());await second.close();
  await page.getByRole('button',{name:/Entrar al escenario/}).click();const selected=await page.locator('.stage-song h1').innerText();await page.getByRole('button',{name:'Ajustes de lectura',exact:true}).click();await page.getByRole('button',{name:'Claro',exact:true}).click();await page.getByRole('button',{name:'Volver al escenario',exact:true}).click();assert.ok(await page.locator('.app.stage.theme-light').isVisible());assert.equal(await page.locator('.stage-song h1').innerText(),selected);
  assert.equal(await page.locator('.lyrics-reader .chord-name').count(),2);
  const cleanView=async label=>{
   await page.getByRole('button',{name:'Ocultar controles',exact:true}).click();
   await page.locator('.app.stage.immersive').waitFor();
   assert.equal(await page.locator('button:visible').count(),0,'El monitor debe mostrar solo el contenido de lectura');
   assert.equal(await page.locator('.lyrics-end').isVisible(),false);
   const box=await page.locator('.app.stage').boundingBox();
   assert.deepEqual(box,{x:0,y:0,width,height:900},'La vista limpia debe ocupar todo el monitor');
   await page.screenshot({path:`test-results/app-settings/monitor-${label}-${width}.png`});
  };
  await cleanView('chords');assert.equal(await page.locator('.lyrics-reader .chord-name:visible').count(),2);
  await page.keyboard.press('Escape');await page.locator('.stage-header').waitFor({state:'visible'});
  await page.getByRole('button',{name:'Ajustes de lectura',exact:true}).click();
  await page.setViewportSize({width,height:620});
  await page.mouse.move(width-30,350);await page.mouse.wheel(0,2400);
  await page.waitForFunction(()=>window.scrollY>100);
  const lastSetting=page.locator('.app-settings .hint').last();
  assert.ok(await lastSetting.evaluate(el=>{const r=el.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;}),'Debe poder llegarse al final de Ajustes con scroll');
  await page.screenshot({path:`test-results/app-settings/reader-settings-scroll-${width}.png`});
  await page.mouse.wheel(0,-2400);await page.waitForFunction(()=>window.scrollY===0);
  assert.ok(await page.getByRole('button',{name:'Volver al escenario',exact:true}).isVisible());
  await page.setViewportSize({width,height:900});
  await page.getByRole('checkbox',{name:/Mostrar acordes/}).uncheck();
  await page.getByRole('button',{name:'Volver al escenario',exact:true}).click();
  assert.equal(await page.evaluate(()=>getComputedStyle(document.body).overflow),'hidden','El lector debe recuperar su propio scroll al cerrar Ajustes');
  assert.equal(await page.locator('.lyrics-reader .chord-name').count(),0);
  assert.equal(await page.locator('[data-stanza]').first().innerText(),'Inicial A');
  assert.equal(await page.locator('[data-stanza] span').filter({hasText:/^cial$/}).evaluate(el=>getComputedStyle(el).fontWeight),'700','El formato debe conservar su posición al ocultar acordes');
  await cleanView('singer');await page.locator('.lyrics-reader').click({position:{x:50,y:50}});
  await page.locator('.stage-header').waitFor({state:'visible'});
  await page.keyboard.press('h');await page.locator('.app.immersive').waitFor();await page.keyboard.press('Enter');await page.locator('.stage-header').waitFor({state:'visible'});
  await page.getByRole('button',{name:'Salir del modo escenario',exact:true}).click();
  await page.reload();await page.getByRole('heading',{name:'Mis proyectos',exact:true}).waitFor();await changeBand('Banda de prueba');
  await page.getByRole('button',{name:/Entrar al escenario/}).click();assert.equal(await page.locator('.lyrics-reader .chord-name').count(),0,'La preferencia sin acordes debe conservarse al recargar');
  await page.getByRole('button',{name:'Ajustes de lectura',exact:true}).click();await page.getByRole('checkbox',{name:/Mostrar acordes/}).check();await page.getByRole('button',{name:'Volver al escenario',exact:true}).click();assert.equal(await page.locator('.lyrics-reader .chord-name').count(),2);
  await page.getByRole('button',{name:'Salir del modo escenario',exact:true}).click();
  await openMenu();await page.getByRole('button',{name:/^Cerrar sesi.n$/}).click();await page.getByRole('button',{name:/Iniciar sesi.n con Google/}).waitFor();assert.equal(await page.evaluate(()=>document.documentElement.dataset.theme),'light');assert.equal(await page.locator('.login-screen').evaluate(el=>getComputedStyle(el).color),'rgb(23, 36, 27)');await context.close();
 }
 const legacy=await device(1440);await legacy.page.getByRole('button',{name:/BANDA Banda de prueba/}).click();await legacy.page.locator('.project-brand').waitFor();const migrated=await legacy.page.evaluate(()=>JSON.parse(localStorage.getItem('playlist-musicos:app-preferences')));assert.equal(migrated.theme,'dark');assert.equal(migrated.fontSize,42);assert.equal(migrated.speed,31);await legacy.context.close();
 assert.deepEqual(errors,[]);console.log('OK: general settings without a project, global theme/reading across bands/reload/tabs/login, legacy migration without theme resets, stage quick settings preserve reading, identity screen only logo/name.');
}finally{releaseLibrary?.();await browser?.close();if(server.exitCode===null){const exit=once(server,'exit');server.kill();await exit;}}
