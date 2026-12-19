import {isNative,Device} from './mobile';
import {useEffect,useRef,useState} from 'react';
export {useAppPreferences as useVisualPreferences} from './app-preferences';
export type {Preferences} from './app-preferences';
export function useWakeLock(enabled: boolean) {
 const [status,setStatus]=useState('Desactivada');
 useEffect(()=>{if(isNative){void Device.keepAwake({enabled}).then(()=>setStatus(enabled?'Activa':'Desactivada')).catch(()=>setStatus('No disponible'));return()=>{void Device.keepAwake({enabled:false}).catch(()=>{});};}let alive=true;let lock: WakeLockSentinel | undefined;let pending=false;
 async function acquire(){if(!alive||document.visibilityState!=='visible'||pending||lock&&!lock.released)return;if(!('wakeLock' in navigator)){setStatus('No disponible');return;}pending=true;try{const next=await navigator.wakeLock.request('screen');if(!alive){await next.release();return;}lock=next;setStatus('Activa');lock.addEventListener('release',()=>{if(alive)setStatus('Liberada por el sistema');});}catch{if(alive)setStatus('No disponible');}finally{pending=false;}}
 if(enabled){void acquire();document.addEventListener('visibilitychange',acquire);}else setStatus('Desactivada');
 return ()=>{alive=false;document.removeEventListener('visibilitychange',acquire);void lock?.release();};},[enabled]);return status;
}
export function useAutoScroll(ref: React.RefObject<HTMLDivElement | null>,running:boolean,speed:number,onEnd:()=>void){
 const end=useRef(onEnd);end.current=onEnd;
 useEffect(()=>{if(!running)return;let frame=0;let last=0;let position=ref.current?.scrollTop||0;
 const step=(time:number)=>{const el=ref.current;if(!el)return;if(last&&document.visibilityState==='visible'){position+=Math.min(time-last,100)*speed/1000;el.scrollTop=position;if(el.scrollTop>=el.scrollHeight-el.clientHeight-1){end.current();return;}}last=time;frame=requestAnimationFrame(step);};frame=requestAnimationFrame(step);return()=>cancelAnimationFrame(frame);},[ref,running,speed]);
}
