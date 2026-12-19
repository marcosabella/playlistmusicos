import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {once} from 'node:events';
import {WebSocket} from 'ws';
import {collaborationServer} from '../collaboration-server.mjs';
import {blankDocument,mergeLibrary} from '../src/workspace-domain.mjs';
function client(endpoint){const ws=new WebSocket(endpoint),buffer=[],waiters=[];ws.on('error',()=>{});ws.on('message',raw=>{const m=JSON.parse(raw);const i=waiters.findIndex(w=>w.type===m.type);if(i>=0){const [w]=waiters.splice(i,1);clearTimeout(w.timer);w.resolve(m);}else buffer.push(m);});ws.next=type=>{const i=buffer.findIndex(m=>m.type===type);if(i>=0)return Promise.resolve(buffer.splice(i,1)[0]);return new Promise((resolve,reject)=>{const w={type,resolve,timer:setTimeout(()=>reject(Error('No llegó '+type)),3000)};waiters.push(w);});};ws.sendMessage=m=>ws.send(JSON.stringify(m));return ws;}
test('colaboración sin cuenta: permisos, conflictos, revocación y finalización',async t=>{
 const httpServer=http.createServer(),wss=collaborationServer();httpServer.on('upgrade',(req,socket,head)=>wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws)));httpServer.listen(0,'127.0.0.1');await once(httpServer,'listening');
 const clients=[];t.after(async()=>{for(const ws of clients)ws.terminate();await new Promise(r=>wss.close(r));await new Promise(r=>httpServer.close(r));});
 const endpoint='ws://127.0.0.1:'+httpServer.address().port;
 async function connect(message){const ws=client(endpoint);clients.push(ws);await once(ws,'open');ws.sendMessage(message);return ws;}
 const doc=blankDocument(),host=await connect({type:'create',doc});const codes=await host.next('joined');await host.next('document');assert.equal(codes.role,'owner');
 const denied=await connect({type:'join',room:codes.room,token:'invalid'});assert.match((await denied.next('error')).message,/inválido/);denied.terminate();
 const viewer=await connect({type:'join',room:codes.room,token:codes.viewer});assert.equal((await viewer.next('joined')).role,'viewer');await viewer.next('document');
 viewer.sendMessage({type:'save',expected:0,doc});assert.match((await viewer.next('error')).message,/consulta/);
 const editor=await connect({type:'join',room:codes.room,token:codes.editor});assert.equal((await editor.next('joined')).role,'editor');await editor.next('document');
 editor.sendMessage({type:'rotate',role:'viewer'});assert.match((await editor.next('error')).message,/anfitrión/);
 const updated=mergeLibrary(doc,{songs:[{id:'s1',title:'Canción compartida',artist:'Banda de prueba',lyrics:'Una estrofa'}],order:['s1']});
 editor.sendMessage({type:'save',expected:0,doc:updated,request:'one'});assert.equal((await viewer.next('document')).revision,1);assert.equal((await editor.next('document')).doc.songs[0].title,'Canción compartida');await host.next('document');
 host.sendMessage({type:'save',expected:0,doc});const conflict=await host.next('conflict');assert.equal(conflict.revision,1);assert.equal(conflict.doc.songs.length,1);
 host.sendMessage({type:'save',expected:1,doc:{...doc,sets:[]}});assert.match((await host.next('error')).message,/inválido/);
 host.sendMessage({type:'rotate',role:'viewer'});assert.equal((await viewer.next('revoked')).type,'revoked');const rotated=await host.next('codes');assert.notEqual(rotated.viewer,codes.viewer);
 const old=await connect({type:'join',room:codes.room,token:codes.viewer});assert.match((await old.next('error')).message,/revocado/);old.terminate();
 host.sendMessage({type:'end'});await editor.next('ended');
 const late=await connect({type:'join',room:codes.room,token:codes.editor});assert.match((await late.next('error')).message,/no existe/);late.terminate();
});
