import {createRemoteJWKSet,jwtVerify} from 'npm:jose@6.1.3';
import {required,enabled,service,readPurchase,syncPurchase} from '../_shared/play.ts';
const keys=createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));
Deno.serve(async req=>{
 if(req.method!=='POST')return new Response(null,{status:405});
 try{
  enabled();const jwt=req.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];if(!jwt)return new Response(null,{status:401});
  const {payload}=await jwtVerify(jwt,keys,{audience:required('PLAY_RTDN_AUDIENCE'),issuer:['https://accounts.google.com','accounts.google.com']});
  if(payload.email!==required('PLAY_RTDN_SERVICE_ACCOUNT_EMAIL')||payload.email_verified!==true)return new Response(null,{status:401});
  const text=await req.text();if(text.length>16384)return new Response(null,{status:413});const envelope=JSON.parse(text);const message=JSON.parse(atob(envelope.message.data));
  if(message.packageName!==required('GOOGLE_PLAY_PACKAGE_NAME'))return new Response(null,{status:400});if(message.testNotification)return new Response(null,{status:204});
  const token=message.subscriptionNotification?.purchaseToken;if(typeof token!=='string'||token.length>4096)return new Response(null,{status:204});
  const admin=service();let {data:record,error}=await admin.from('play_purchases').select('user_id,project_id').eq('purchase_token',token).maybeSingle();if(error)throw error;
  const purchase=await readPurchase(token);
  if(!record&&purchase.linkedPurchaseToken){const found=await admin.from('play_purchases').select('user_id,project_id').eq('purchase_token',purchase.linkedPurchaseToken).maybeSingle();if(found.error)throw found.error;record=found.data;}
  if(!record?.project_id)return new Response(null,{status:204});
  await syncPurchase(token,record.user_id,record.project_id,purchase);return new Response(null,{status:204});
 }catch{return new Response(null,{status:503});}
});
