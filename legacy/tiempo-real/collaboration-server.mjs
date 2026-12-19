import { randomBytes } from 'node:crypto';
import { WebSocketServer, WebSocket } from 'ws';
import { validDocument } from './src/workspace-domain.mjs';

// Temporary sessions: private projects remain in each participant's browser.
export function collaborationServer() {
 const wss=new WebSocketServer({noServer:true,maxPayload:10_000_000});
 const rooms=new Map();
 const secret=()=>randomBytes(24).toString('base64url');
 const send=(ws,value)=>{if(ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify(value));};
 function broadcast(room,value){for(const ws of room.clients)send(ws,value);}
 function snapshot(room){return {type:'document',doc:room.doc,revision:room.revision};}
 function presence(room){broadcast(room,{type:'presence',peers:room.clients.size});}
 function remove(room){rooms.delete(room.id);for(const ws of room.clients){send(ws,{type:'ended'});ws.close(1000,'Sesión finalizada');}}
 const timer=setInterval(()=>{for(const room of rooms.values())if(Date.now()-room.touched>30*60*1000)remove(room);for(const ws of wss.clients){if(!ws.alive)ws.terminate();else{ws.alive=false;ws.ping();}}},30000);timer.unref();
 wss.on('close',()=>clearInterval(timer));
 wss.on('connection',ws=>{
  ws.alive=true;ws.on('pong',()=>{ws.alive=true;if(ws.room)ws.room.touched=Date.now();});
  const authTimer=setTimeout(()=>{if(!ws.room)ws.close(1008,'Ingresá a una sesión');},10000);authTimer.unref();
  let count=0,start=Date.now();
  ws.on('message',raw=>{
   if(Date.now()-start>1000){count=0;start=Date.now();}if(++count>10){ws.close(1008,'Demasiados mensajes');return;}
   try{
    const m=JSON.parse(raw.toString());let room=ws.room;
    if(!room){
     if(m.type==='create'){
      if(rooms.size>=100)throw Error('El servidor está completo.');
      if(!validDocument(m.doc))throw Error('Proyecto inválido.');
      room={id:secret(),owner:secret(),editor:secret(),viewer:secret(),doc:m.doc,revision:0,clients:new Set(),touched:Date.now()};rooms.set(room.id,room);ws.role='owner';
     }else if(m.type==='join'){
      room=rooms.get(m.room);if(!room)throw Error('La sesión no existe o venció.');
      ws.role=m.token===room.owner?'owner':m.token===room.editor?'editor':m.token===room.viewer?'viewer':null;
      if(!ws.role)throw Error('Código inválido o revocado.');
      if(room.clients.size>=30)throw Error('La sesión está completa.');
     }else throw Error('Primero creá o ingresá a una sesión.');
     clearTimeout(authTimer);ws.room=room;room.clients.add(ws);room.touched=Date.now();
     send(ws,{type:'joined',room:room.id,role:ws.role,...(ws.role==='owner'?{owner:room.owner,editor:room.editor,viewer:room.viewer}:{})});send(ws,snapshot(room));presence(room);return;
    }
    room.touched=Date.now();
    if(m.type==='save'){
     if(ws.role==='viewer')throw Error('Tu acceso es de consulta.');
     if(!validDocument(m.doc))throw Error('Proyecto inválido.');
     if(m.expected!==room.revision){send(ws,{...snapshot(room),type:'conflict'});return;}
     room.doc=m.doc;room.revision++;broadcast(room,{...snapshot(room),sender:m.request});
    }else if(m.type==='rotate'){
     if(ws.role!=='owner'||!['editor','viewer'].includes(m.role))throw Error('Solo el anfitrión administra los accesos.');
     room[m.role]=secret();for(const client of room.clients)if(client.role===m.role){send(client,{type:'revoked'});client.close(1008,'Acceso revocado');}
     send(ws,{type:'codes',editor:room.editor,viewer:room.viewer});
    }else if(m.type==='end'){if(ws.role!=='owner')throw Error('Solo el anfitrión puede finalizar.');remove(room);}
    else throw Error('Operación inválida.');
   }catch(e){send(ws,{type:'error',message:e.message||'No se pudo completar la operación.'});}
  });
  ws.on('error',()=>{});ws.on('close',()=>{clearTimeout(authTimer);if(ws.room){ws.room.clients.delete(ws);presence(ws.room);}});
 });
 return wss;
}
