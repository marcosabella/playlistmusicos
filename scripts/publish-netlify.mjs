import {readFile,readdir,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';

const {siteId}=JSON.parse(await readFile('.netlify/state.json','utf8'));
const config=JSON.parse(await readFile(path.join(process.env.APPDATA,'netlify/Config/config.json'),'utf8'));
const token=process.env.NETLIFY_AUTH_TOKEN||config.users?.[config.userId]?.auth?.token;
if(!token)throw Error('Falta la sesión de Netlify.');
const endpoint='https://api.netlify.com/api/v1';
async function api(route,options={}){
 const response=await fetch(endpoint+route,{...options,headers:{Authorization:'Bearer '+token,...options.headers}});
 if(!response.ok)throw Error('Netlify '+response.status+' '+(await response.text()).slice(0,300));
 return response.json();
}
const site=await api('/sites/'+siteId);
if(site.name!=='playlistmusicos'||site.url!=='https://playlistmusicos.netlify.app'&&site.ssl_url!=='https://playlistmusicos.netlify.app')throw Error('El sitio no corresponde a Playlist Músicos.');
const files={},contents=new Map();
async function walk(directory){for(const entry of await readdir(directory,{withFileTypes:true})){const full=path.join(directory,entry.name);if(entry.isDirectory())await walk(full);else{const bytes=await readFile(full),hash=createHash('sha1').update(bytes).digest('hex');const name='/'+path.relative('dist',full).split(path.sep).join('/');files[name]=hash;contents.set(hash,{name,bytes});}}}
await walk('dist');
const deploy=await api('/sites/'+siteId+'/deploys',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({files,title:process.argv[2]||'Actualización de Playlist Músicos'})});
console.log(JSON.stringify({id:deploy.id,state:deploy.state,required:deploy.required?.length||0}));
for(const hash of deploy.required||[]){const item=contents.get(hash);if(!item)throw Error('Archivo requerido desconocido.');await api('/deploys/'+deploy.id+'/files'+item.name,{method:'PUT',headers:{'Content-Type':'application/octet-stream'},body:item.bytes});}
await mkdir('test-results',{recursive:true});
await writeFile('test-results/netlify-publish.json',JSON.stringify({id:deploy.id,siteId,url:site.ssl_url||site.url,createdAt:new Date().toISOString()},null,2));
console.log(JSON.stringify(await api('/deploys/'+deploy.id),(key,value)=>['id','state','ssl_url','published_at','deploy_ssl_url','error_message'].includes(key)||key===''?value:undefined));
