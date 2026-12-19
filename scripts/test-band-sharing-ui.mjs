import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {chromium} from 'playwright';
import {billingCatalog} from '../billing-server.mjs';
const url='https://music-test.supabase.test',key='test-public-key',project='20000000-0000-4000-8000-000000000001';
const owner='10000000-0000-4000-8000-000000000001',viewer='10000000-0000-4000-8000-000000000002';
const songs=[{id:'one',title:'Uno',artist:'',lyrics:'Primera canción'},{id:'two',title:'Dos',artist:'',lyrics:'Segunda canción'}];
const library={songs,order:[],sets:[{id:'default',name:'Mi primer show',order:[]}],activeSet:'default'};
const personals=new Map([[owner,{payload:{sets:[{id:'owner-list',name:'Show banda',order:['one','two']}],activeSet:'owner-list'},revision:1}],[viewer,{payload:{sets:[{id:'viewer-list',name:'Mi lista',order:['two']}],activeSet:'viewer-list'},revision:1}]]);
const shares=[];let libraryWrites=0;const errors=[];
const build=spawnSync(process.execPath,['node_modules/vite/bin/vite.js','build','--mode','cloud-test','--outDir','test-results/dist-cloud-test'],{stdio:'inherit',windowsHide:true,env:{...process.env,VITE_SUPABASE_URL:url,VITE_SUPABASE_PUBLISHABLE_KEY:key,VITE_PLAY_BILLING_ENABLED:'false',VITE_ENFORCE_PLAN_LIMITS:'false'}});if(build.status!==0)throw Error('Falló la compilación de prueba.');
const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{...process.env,PORT:'4290',DIST_DIR:'test-results/dist-cloud-test'}});let browser;
try{
 await once(server.stdout,'data');browser=await chromium.launch({headless:true,channel:'chrome'});
 async function device(id){
  const role=id===owner?'owner':'viewer',user={id,email:id===owner?'owner@example.test':'viewer@example.test',aud:'authenticated',app_metadata:{provider:'google'},user_metadata:{}};
  const jwt=Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url')+'.'+Buffer.from(JSON.stringify({sub:id,role:'authenticated',exp:Math.floor(Date.now()/1000)+3600})).toString('base64url')+'.test';
  const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
  await context.addInitScript(({jwt,user})=>{localStorage.setItem('playlist-musicos-auth',JSON.stringify({access_token:jwt,refresh_token:'test-refresh',expires_at:Math.floor(Date.now()/1000)+3600,expires_in:3600,token_type:'bearer',user}));window.__ws=0;window.WebSocket=class{constructor(){window.__ws++;throw Error('No debe abrir conexiones WebSocket.');}};},{jwt,user});
  await context.route(url+'/**',async route=>{
   const request=route.request(),u=new URL(request.url());const headers={'Content-Type':'application/json','Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'};
   if(request.method()==='OPTIONS')return route.fulfill({status:204,headers,body:''});
   const send=(body,status=200)=>route.fulfill({status,headers,body:JSON.stringify(body)});
   if(u.pathname==='/auth/v1/user')return send(user);
   if(u.pathname.includes('/functions/v1/billing-catalog'))return send(billingCatalog());
   if(u.pathname.startsWith('/rest/v1/rpc/')){
    const name=u.pathname.split('/').at(-1),body=request.postDataJSON()||{};
    if(name==='claim_band_memberships')return send(0);if(name==='project_role')return send(role);
    if(name==='publish_band_setlist'){assert.equal(id,owner);shares.push({id:'30000000-0000-4000-8000-000000000001',name:body.p_name,payload:body.p_payload,created_by:id,scope:'band',enabled:true});return send(shares[0].id);}
    if(name==='save_personal_repertoire'){const current=personals.get(id);assert.equal(body.p_expected,current.revision);personals.set(id,{payload:body.p_payload,revision:current.revision+1});return send(current.revision+1);}
    if(name==='save_document'){libraryWrites++;return send(2);}
    throw Error('RPC inesperada: '+name);
   }
   const table=u.pathname.split('/').at(-1);let rows=[];
   if(table==='profiles')rows=[{display_name:role==='owner'?'Responsable':'Integrante'}];
   else if(table==='members')rows=[{role,projects:{id:project,name:'Banda compartida',kind:'band'}}];
   else if(table==='project_documents')rows=[{payload:library,revision:1}];
   else if(table==='personal_repertoires')rows=[personals.get(id)];
   else if(table==='shares')rows=u.searchParams.get('scope')==='eq.band'?shares:[];
   else if(table==='band_access')rows=[];
   else if(table==='project_memberships')rows=[];
   else throw Error('Tabla inesperada: '+table);
   return send(request.headers().accept?.includes('vnd.pgrst.object')?(rows[0]||null):rows);
  });
  const page=await context.newPage();page.setDefaultTimeout(12000);page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:4290');await page.getByRole('button',{name:/BANDA Banda compartida/}).click();await page.getByRole('button',{name:/^Banda y shows/}).click();await page.getByRole('button',{name:'Listas compartidas con la banda',exact:true}).click();await page.getByRole('heading',{name:'Listas compartidas con la banda'}).waitFor();return {page,context};
 }
 const a=await device(owner);await a.page.getByRole('button',{name:'Compartir mi lista con la banda',exact:true}).click();await a.page.getByText('Lista compartida con tu banda. Cada integrante maneja su copia y su lectura.',{exact:true}).waitFor();assert.equal(shares.length,1);
 const b=await device(viewer);assert.equal(await b.page.getByRole('button',{name:'Compartir mi lista con la banda',exact:true}).count(),0);const personalSaved=b.page.waitForResponse(response=>response.url().includes('/rest/v1/rpc/save_personal_repertoire')&&response.request().method()==='POST'&&response.status()===200);await b.page.getByRole('button',{name:'Usar esta lista',exact:true}).click();await b.page.getByRole('button',{name:/Entrar al escenario/}).waitFor();
 await personalSaved;
 assert.deepEqual(personals.get(owner).payload,{sets:[{id:'owner-list',name:'Show banda',order:['one','two']}],activeSet:'owner-list'});assert.equal(personals.get(viewer).payload.sets.length,2);assert.equal(libraryWrites,0);
 await a.page.getByRole('button',{name:'Volver a Banda y shows',exact:true}).click();await a.page.getByRole('button',{name:'Volver al inicio',exact:true}).click();await a.page.getByRole('button',{name:/Entrar al escenario/}).click();await a.page.getByRole('heading',{name:'Uno',exact:true}).waitFor();
 await b.page.getByRole('button',{name:/^Biblioteca/}).click();await b.page.getByRole('button',{name:'Dos Sin artista',exact:true}).click();await b.page.getByRole('heading',{name:'Dos',exact:true}).waitFor();await a.page.getByRole('heading',{name:'Uno',exact:true}).waitFor();
 assert.equal(await a.page.evaluate(()=>window.__ws),0);assert.equal(await b.page.evaluate(()=>window.__ws),0);assert.deepEqual(errors,[]);
 console.log('OK: Supabase simulado con dos cuentas; responsable comparte lista, integrante de consulta hace copia privada y elige otra canción sin cambiar la lectura del responsable. Cero WebSocket y cero escrituras de biblioteca al copiar listas.');
}finally{await browser?.close();if(server.exitCode===null){const end=once(server,'exit');server.kill();await end;}}
