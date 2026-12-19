import {createClient} from 'npm:@supabase/supabase-js@2.109.0';
import {required,enabled,syncPurchase,cors} from '../_shared/play.ts';
Deno.serve(async req=>{
 let headers:Record<string,string>={};
 try{
  headers=cors(req);if(req.method==='OPTIONS')return new Response(null,{status:204,headers});if(req.method!=='POST')return new Response(null,{status:405,headers});enabled();
  const token=req.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];if(!token)return Response.json({error:'Ingresá con Google.'},{status:401,headers});
  const client=createClient(required('SUPABASE_URL'),required('SUPABASE_ANON_KEY'),{auth:{persistSession:false}});const {data,error}=await client.auth.getUser(token);if(error||!data.user)return Response.json({error:'Sesión inválida.'},{status:401,headers});
  const text=await req.text();if(text.length>8192)throw Error('Solicitud demasiado grande.');const body=JSON.parse(text);
  if(typeof body.projectId!=='string'||!/^[a-f0-9-]{36}$/i.test(body.projectId)||typeof body.purchaseToken!=='string'||body.purchaseToken.length<10||body.purchaseToken.length>4096)throw Error('Datos de compra inválidos.');
  return Response.json(await syncPurchase(body.purchaseToken,data.user.id,body.projectId),{headers});
 }catch{return Response.json({error:'No se pudo verificar la compra. Conservá el comprobante y usá Restaurar compras para reintentar.'},{status:400,headers});}
});
