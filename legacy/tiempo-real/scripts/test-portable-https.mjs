import assert from 'node:assert/strict';
import {access,cp,mkdir,mkdtemp,readFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import path from 'node:path';
import https from 'node:https';
import WebSocket from 'ws';
const source=path.resolve(process.argv[2]||'releases/Playlist Musicos-Servidor-Local-HTTPS-Permanente-Windows');
await assert.rejects(access(path.join(source,'.local-https/ca/rootCA-key.pem')));
await mkdir('test-results',{recursive:true});const folder=await mkdtemp(path.resolve('test-results/portable-'));
await cp(source,folder,{recursive:true});
const origin='https://musicos.example',port=4295,setup=4296;let child;let logs='';const sockets=[];
async function start(){child=spawn(path.join(folder,'runtime/node.exe'),[path.join(folder,'scripts/start-local-https.mjs')],{cwd:process.env.TEMP,windowsHide:true,env:{...process.env,MUSICOS_NO_BROWSER:'1',MUSICOS_HTTPS_PORT:String(port),MUSICOS_SETUP_PORT:String(setup),MUSICOS_ALLOWED_ORIGINS:origin,MUSICOS_LOCAL_DIST:path.join(folder,'dist')}});child.stdout.on('data',b=>logs+=b);child.stderr.on('data',b=>logs+=b);for(let i=0;i<150;i++){if(child.exitCode!==null)throw Error(logs);try{if((await fetch('http://127.0.0.1:'+setup)).ok)return;}catch{}await new Promise(r=>setTimeout(r,100));}throw Error('No inició: '+logs);}
async function stop(){if(child?.exitCode===null){const ended=once(child,'exit');child.kill();await ended;}}
const message=(ws,predicate)=>new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('WebSocket timeout')),10000);ws.on('message',b=>{const m=JSON.parse(b);if(predicate(m)){clearTimeout(timer);resolve(m);}});ws.once('error',e=>{clearTimeout(timer);reject(e);});});
try{
 await start();const ca=await readFile(path.join(folder,'.local-https/ca/rootCA.pem'));
 const get=name=>new Promise((resolve,reject)=>{const req=https.get('https://127.0.0.1:'+port+name,{ca,agent:false},res=>{const authorized=res.socket.authorized;let body='';res.on('data',b=>body+=b);res.on('end',()=>resolve({status:res.statusCode,authorized,body}));});req.on('error',reject);});
 assert.deepEqual(await get('/healthz'),{status:200,authorized:true,body:'{"ok":true}'});
 for(const file of ['/server-key.pem','/ca/rootCA-key.pem','/.local-https/ca/rootCA-key.pem'])assert.equal((await get(file)).status,404);
 assert.equal((await get('/manifest.webmanifest')).status,200);assert.equal((await get('/sw.js')).status,200);assert.equal((await get('/api/billing/catalog')).status,200);
 const help=await(await fetch('http://127.0.0.1:'+setup)).text();assert.ok(help.includes('wss://127.0.0.1:'+port+'/sync'));assert.ok(!/kalen/i.test(help));assert.equal(await(await fetch('http://127.0.0.1:'+setup+'/certificado.crt')).text(),ca.toString());
 const ws=name=>{const socket=new WebSocket('wss://127.0.0.1:'+port+name,{origin,ca});sockets.push(socket);return socket;};
 const leader=ws('/sync?room=PORTABLE');assert.equal((await message(leader,m=>m.type==='status')).role,'leader');const follower=ws('/sync?room=PORTABLE');assert.equal((await message(follower,m=>m.type==='status')).role,'follower');const cue={song:{id:'portable',title:'Portable',artist:'',lyrics:'Hola',lyricFormats:[{start:0,end:4,bold:true}]},stanza:0,fraction:0.2};const received=message(follower,m=>m.type==='cue');leader.send(JSON.stringify({type:'cue',cue}));assert.deepEqual((await received).cue,cue);
 const collaboration=ws('/collaborate');await once(collaboration,'open');const joined=message(collaboration,m=>m.type==='joined');collaboration.send(JSON.stringify({type:'create',doc:{songs:[],order:[],sets:[{id:'set',name:'Show',order:[]}],activeSet:'set'}}));assert.equal((await joined).role,'owner');
 for(const socket of sockets)socket.terminate();await stop();await start();assert.equal(await readFile(path.join(folder,'.local-https/ca/rootCA.pem'),'utf8'),ca.toString());assert.equal((await get('/healthz')).authorized,true);
 console.log('OK: paquete portable sin claves, runtime independiente, HTTPS validado, PWA, WSS con origen propio, formato musical, colaboración, planes y confianza persistente al reiniciar.');
}finally{for(const socket of sockets)socket.terminate();await stop();}
