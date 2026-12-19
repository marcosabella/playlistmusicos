import {createClient} from 'npm:@supabase/supabase-js@2.109.0';
import {parseChordSearch,parseChordPage} from '../_shared/chords.mjs';
import {functionCors,requestBody} from '../_shared/http.ts';
const cache=new Map<string,{time:number;results:unknown[]}>();
async function readPage(url:string|URL){const response=await fetch(url,{signal:AbortSignal.timeout(10000),redirect:'error',headers:{'User-Agent':'PlaylistMusicos/0.1 (song lookup)'}});if(!response.ok)throw Error('Fuente no disponible.');const html=await response.text();if(html.length>2000000)throw Error('Respuesta demasiado grande.');return html;}
Deno.serve(async req=>{let headers:Record<string,string>={};try{
 headers=functionCors(req);if(req.method==='OPTIONS')return new Response(null,{status:204,headers});if(req.method!=='POST')return new Response(null,{status:405,headers});
 const authorization=req.headers.get('authorization')||'';const token=authorization.match(/^Bearer (.+)$/i)?.[1];if(!token)return Response.json({error:'Ingresá con Google para buscar acordes.'},{status:401,headers});
 const client=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_ANON_KEY')!,{global:{headers:{Authorization:authorization}},auth:{persistSession:false}});const {data:user,error:authError}=await client.auth.getUser(token);if(authError||!user.user)return Response.json({error:'Ingresá con Google para buscar acordes.'},{status:401,headers});
 const body=await requestBody(req);const title=typeof body.title==='string'?body.title.trim():'',artist=typeof body.artist==='string'?body.artist.trim():'';if(title.length<3||title.length>200||artist.length>200)throw Error('Título o artista inválido.');
 const {data:allowed,error:limitError}=await client.rpc('consume_song_search');if(limitError||!allowed)return Response.json({error:'Esperá un minuto antes de hacer otra búsqueda.'},{status:429,headers});
 const key=title.toLowerCase()+'|'+artist.toLowerCase(),saved=cache.get(key);if(saved&&Date.now()-saved.time<300000)return Response.json({results:saved.results},{headers});
 const search=new URL('https://acordes.lacuerda.net/busca.php');search.searchParams.set('exp',title);search.searchParams.set('canc','1');const matches=parseChordSearch(await readPage(search),title,artist);
 const settled=await Promise.allSettled(matches.slice(0,5).map(async(match:any)=>{const url=new URL(match.sourceUrl);if(url.protocol!=='https:'||!['acordes.lacuerda.net','lacuerda.net'].includes(url.hostname))throw Error('Fuente inválida.');const lyrics=parseChordPage(await readPage(url));return lyrics?{...match,lyrics}:null;}));const results=settled.flatMap(result=>result.status==='fulfilled'&&result.value?[result.value]:[]);
 cache.set(key,{time:Date.now(),results});if(cache.size>100)cache.delete(cache.keys().next().value!);return Response.json({results},{headers});
 }catch{return Response.json({error:'No se pudo consultar la búsqueda de acordes. Podés escribir la letra manualmente o reintentar.'},{status:502,headers});}});
