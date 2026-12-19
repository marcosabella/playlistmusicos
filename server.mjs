// Local static preview only. Production web hosting and the Android APK do not need this process.
import http from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
const base=path.resolve(process.env.DIST_DIR||'dist');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webmanifest':'application/manifest+json','.json':'application/json'};
const server=http.createServer(async(req,res)=>{
 try{
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);return res.end();}
  const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  if(name==='/healthz'){res.writeHead(200,{'Content-Type':'application/json'});return res.end(req.method==='HEAD'?undefined:'{"ok":true,"mode":"static"}');}
  if(name.startsWith('/api/')){res.writeHead(404);return res.end('Servicio no disponible en el servidor estático.');}
  const file=path.resolve(base,'.'+(name==='/'?'/index.html':name));if(file!==base&&!file.startsWith(base+path.sep)){res.writeHead(403);return res.end();}
  if(!(await stat(file)).isFile())throw Error();const content=await readFile(file);
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':name.startsWith('/assets/')?'public, max-age=31536000, immutable':'no-cache','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:content);
 }catch{res.writeHead(404);res.end('No encontrado');}
});
server.on('upgrade',(_req,socket)=>{socket.end('HTTP/1.1 410 Gone\r\nConnection: close\r\n\r\n');});
server.listen(Number(process.env.PORT)||4174,'0.0.0.0',()=>console.log('Playlist Músicos · vista local estática en http://localhost:'+(process.env.PORT||4174)));
