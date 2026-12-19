import {useEffect,useState} from 'react';
import {isNative} from './mobile';

type InstallPrompt=Event&{prompt:()=>Promise<void>;userChoice:Promise<{outcome:string}>};
export function useInstallation(){
 const [prompt,setPrompt]=useState<InstallPrompt|null>(null),[waiting,setWaiting]=useState<ServiceWorker|null>(null),[error,setError]=useState('');
 useEffect(()=>{
  if(isNative)return;let alive=true;
  const before=(event:Event)=>{event.preventDefault();setPrompt(event as InstallPrompt);},installed=()=>setPrompt(null);
  window.addEventListener('beforeinstallprompt',before);window.addEventListener('appinstalled',installed);
  if('serviceWorker' in navigator&&import.meta.env.PROD)void navigator.serviceWorker.register('/sw.js').then(reg=>{
   if(!alive)return;if(reg.waiting)setWaiting(reg.waiting);
   reg.addEventListener('updatefound',()=>{const worker=reg.installing;worker?.addEventListener('statechange',()=>{if(alive&&worker.state==='installed'&&navigator.serviceWorker.controller)setWaiting(worker);});});
  }).catch(()=>{if(alive)setError('No se pudo preparar la aplicación offline. Verificá que esté abierta por HTTPS o localhost.');});
  return()=>{alive=false;window.removeEventListener('beforeinstallprompt',before);window.removeEventListener('appinstalled',installed);};
 },[]);
 return {prompt,waiting,error,install:async()=>{if(!prompt)return;await prompt.prompt();const result=await prompt.userChoice;if(result.outcome==='accepted')setPrompt(null);}};
}
