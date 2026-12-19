import {Capacitor,registerPlugin} from '@capacitor/core';
import {Browser} from '@capacitor/browser';
import {App as NativeApp} from '@capacitor/app';
import {Filesystem,Directory} from '@capacitor/filesystem';
import {Share} from '@capacitor/share';
export const isAndroid=Capacitor.getPlatform()==='android';
export const isNative=Capacitor.isNativePlatform();
export const authScheme=import.meta.env.VITE_AUTH_SCHEME||'playlistmusicos-preview';
export const authRedirect=authScheme+'://auth/callback';
export function publicWebUrl(){const value=import.meta.env.VITE_PUBLIC_WEB_URL||(!isNative?location.origin:'');const url=new URL(value);if(url.protocol!=='https:'&&isNative)throw Error('Falta configurar la dirección pública de la app.');return url;}
export const Device=registerPlugin<{keepAwake(options:{enabled:boolean}):Promise<void>}>('StageDevice');
export async function openExternal(url:string){const parsed=new URL(url);if(parsed.protocol!=='https:')throw Error('El enlace debe usar HTTPS.');if(isNative)await Browser.open({url});else window.open(url,'_blank','noopener,noreferrer');}
export async function shareLink(url:string,title:string){
 const parsed=new URL(url);if(!['https:','http:'].includes(parsed.protocol))throw Error('El enlace no es válido.');
 try{
  if(isNative){await Share.share({title,text:title,url:parsed.href,dialogTitle:'Compartir enlace'});return;}
  if(navigator.share){await navigator.share({title,text:title,url:parsed.href});return;}
  const whatsapp=new URL('https://wa.me/');whatsapp.searchParams.set('text',title+'\n'+parsed.href);await openExternal(whatsapp.href);
 }catch(error){
  const value=error as {name?:string;message?:string;code?:string};
  if(value?.name==='AbortError'||/cancel|dismiss/i.test(value?.message||value?.code||''))return;
  throw Error('No se pudo abrir la opción de compartir. Podés copiar el enlace y pegarlo en la aplicación que prefieras.');
 }
}
export async function exportJson(value:unknown,name:string){
 const text=JSON.stringify(value,null,2);
 if(isNative){const data=btoa(unescape(encodeURIComponent(text)));const file=await Filesystem.writeFile({path:name.replace(/[^a-zA-Z0-9._-]/g,'-'),data,directory:Directory.Cache,recursive:true});await Share.share({title:'Copia de Playlist Músicos',files:[file.uri]});return;}
 const url=URL.createObjectURL(new Blob([text],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
let initialized=false;
export function initializeNativeNavigation(){
 if(!isNative||initialized)return;initialized=true;
 void NativeApp.addListener('appStateChange',({isActive})=>{if(isActive)window.dispatchEvent(new Event('focus'));});
 void NativeApp.addListener('backButton',()=>{
  if(document.querySelector('.app.stage.immersive')){window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));return;}
  const selectors=['.screen-back','.home-back','button[aria-label="Salir del modo escenario"]'];
  for(const selector of selectors){const button=[...document.querySelectorAll<HTMLButtonElement>(selector)].find(el=>el.getClientRects().length>0&&!el.disabled);if(button){button.click();return;}}
  void NativeApp.minimizeApp();
 });
 document.addEventListener('click',event=>{const link=(event.target as HTMLElement)?.closest<HTMLAnchorElement>('a[target="_blank"]');if(link?.href.startsWith('https://')){event.preventDefault();void openExternal(link.href).catch(()=>{});}});
}
