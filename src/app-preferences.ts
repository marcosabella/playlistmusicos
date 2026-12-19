import {useSyncExternalStore} from 'react';
import type {Dispatch,SetStateAction} from 'react';
import {defaults,normalizePreferences} from './domain.mjs';
import {applyDeviceTheme,appPreferencesKey} from './device-theme';

export type Preferences=typeof defaults;
type Snapshot={prefs:Preferences;storageError:boolean};
let snapshot:Snapshot|undefined,hasSaved=false,listening=false;
const listeners=new Set<()=>void>();
function read():Snapshot{
 const theme=document.documentElement.dataset.theme==='light'?'light':'dark';
 const initial={...defaults,theme,fontSize:matchMedia('(min-width:1200px)').matches?28:matchMedia('(min-width:600px)').matches?32:26};
 try{const raw=JSON.parse(localStorage.getItem(appPreferencesKey)||'null');hasSaved=!!raw&&typeof raw==='object';return {prefs:normalizePreferences(raw||initial,initial),storageError:false};}
 catch{return {prefs:initial,storageError:false};}
}
function emit(){listeners.forEach(listener=>listener());}
function getSnapshot(){return snapshot??=read();}
function subscribe(listener:()=>void){
 listeners.add(listener);
 if(!listening){listening=true;window.addEventListener('storage',event=>{if(event.key===appPreferencesKey||event.key===null){snapshot=read();applyDeviceTheme(snapshot.prefs.theme);emit();}});}
 return()=>{listeners.delete(listener);};
}
export const setAppPreferences:Dispatch<SetStateAction<Preferences>>=update=>{
 const previous=getSnapshot().prefs,next=normalizePreferences(typeof update==='function'?update(previous):update,previous);
 snapshot={prefs:next,storageError:false};hasSaved=true;
 try{localStorage.setItem(appPreferencesKey,JSON.stringify(next));}catch{snapshot.storageError=true;}
 applyDeviceTheme(next.theme);emit();
};
export function migrateLegacyVisualPreferences(key:string){
 const current=getSnapshot();if(hasSaved)return;
 let legacy:unknown;try{legacy=JSON.parse(localStorage.getItem(key)||'null');}catch{}
 const previous=legacy&&typeof legacy==='object'?normalizePreferences(legacy,current.prefs):current.prefs;
 setAppPreferences({...previous,theme:current.prefs.theme});
}
export function useAppPreferences(){const value=useSyncExternalStore(subscribe,getSnapshot);return {...value,setPrefs:setAppPreferences};}
