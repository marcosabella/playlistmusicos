import {searchLyrics} from './lyrics.mjs';
import {invokeService} from './services';
export async function searchSongs(title,artist='',signal){
 let unavailable=false;
 try{
  const controller=new AbortController(),abort=()=>controller.abort();signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)controller.abort();const timer=setTimeout(abort,18000);
  try{const data=await invokeService('song-search',{title,artist},controller.signal);if(!Array.isArray(data.results))throw Error();if(data.results.length)return {results:data.results,unavailable:false};}
  finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
 }catch{if(signal?.aborted)throw new DOMException('Cancelado','AbortError');unavailable=true;}
 return {results:await searchLyrics(title,artist,signal),unavailable};
}
