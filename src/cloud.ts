import {Browser} from '@capacitor/browser';
import {isNative,authRedirect} from './mobile';
import { createClient } from '@supabase/supabase-js';
const url=import.meta.env.VITE_SUPABASE_URL?.trim();
const key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
export const cloud=url&&key?createClient(url,key,{auth:{storageKey:'playlist-musicos-auth',flowType:'pkce',detectSessionInUrl:!isNative,persistSession:true,autoRefreshToken:true}}):null;
export async function rpc(name:string,args:Record<string,unknown>={}) {
 if(!cloud)throw Error('La nube todavía no está configurada.');
 const {data,error}=await cloud.rpc(name,args);if(error)throw Object.assign(new Error(error.message),{code:error.code});return data;
}
export async function googleLogin(){
 if(!cloud)throw Error('Falta configurar Supabase y Google para habilitar el ingreso.');
 const {data,error}=await cloud.auth.signInWithOAuth({provider:'google',options:{redirectTo:isNative?authRedirect:location.origin+location.pathname,skipBrowserRedirect:isNative}});
 if(error)throw error;
 if(isNative&&data.url)await Browser.open({url:data.url});
}

export async function rpcForAccount(name:string,args:Record<string,unknown>,user:string){
 if(!cloud)throw Error('La nube todavía no está configurada.');
 const {data,error:sessionError}=await cloud.auth.getSession();
 if(sessionError||data.session?.user.id!==user)throw Error('Cambió la cuenta. Abrí nuevamente el proyecto.');
 const {data:result,error}=await cloud.rpc(name,args).setHeader('Authorization','Bearer '+data.session.access_token);
 if(error)throw Object.assign(new Error(error.message),{code:error.code});return result;
}
