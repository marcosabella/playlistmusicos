import {cloud} from './cloud';
export async function invokeService<T=any>(name:string,body:Record<string,unknown>,signal?:AbortSignal):Promise<T>{
 if(!['song-search','billing-catalog','billing-quote'].includes(name))throw Error('Servicio inválido.');
 if(!cloud)throw Error('El servicio estará disponible al configurar tu cuenta de nube.');
 const {data,error}=await cloud.functions.invoke(name,{body,signal});
 if(error){let message='No se pudo consultar el servicio. Intentá nuevamente.';try{const value=await error.context?.json();if(typeof value?.error==='string')message=value.error;}catch{}throw Error(message);}
 return data as T;
}
