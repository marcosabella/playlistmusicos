import {App} from '@capacitor/app';
import {Browser} from '@capacitor/browser';
import type {SupabaseClient} from '@supabase/supabase-js';
import {isNative,authScheme} from './mobile';
import {authCallbackCode} from './mobile-domain.mjs';
let started=false;
const pending=new Map<string,Promise<void>>();
export function initializeNativeAuth(client:SupabaseClient|null){
 if(!isNative||!client||started)return;started=true;
 const receive=async(url:string)=>{
  // Ignore unrelated deep links. Only PKCE code exchange can create a session.
  if(!url.startsWith(authScheme+'://auth/callback'))return;
  try{const code=authCallbackCode(url,authScheme);if(!pending.has(code))pending.set(code,(async()=>{const {error}=await client.auth.exchangeCodeForSession(code);if(error)throw error;})());await pending.get(code);await Browser.close().catch(()=>{});}
  catch{window.dispatchEvent(new CustomEvent('musicos-auth-error',{detail:'No se completó el ingreso. Volvé a tocar Continuar con Google.'}));}
 };
 void App.addListener('appUrlOpen',({url})=>void receive(url));
 void App.getLaunchUrl().then(result=>{if(result?.url)void receive(result.url);});
}
