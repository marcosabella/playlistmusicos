import {createClient} from 'npm:@supabase/supabase-js@2.109.0';
import {fingerprint,subscriptionResult} from './play-domain.mjs';
export function required(name:string){const value=Deno.env.get(name);if(!value)throw Error('Servicio pendiente de configuración.');return value;}
export function enabled(){if(Deno.env.get('PLAY_BILLING_ENABLED')!=='true')throw Error('Las suscripciones todavía no están habilitadas.');}
export const service=()=>createClient(required('SUPABASE_URL'),required('SUPABASE_SERVICE_ROLE_KEY'),{auth:{persistSession:false,autoRefreshToken:false}});
const bytes=(s:string)=>new TextEncoder().encode(s);
const b64=(v:Uint8Array)=>btoa(String.fromCharCode(...v)).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');
let cached:{token:string;expires:number}|null=null;
async function accessToken(){
 if(cached&&cached.expires>Date.now()+60000)return cached.token;
 const credentials=JSON.parse(required('GOOGLE_PLAY_SERVICE_ACCOUNT_JSON'));
 const now=Math.floor(Date.now()/1000),head=b64(bytes(JSON.stringify({alg:'RS256',typ:'JWT'}))),body=b64(bytes(JSON.stringify({iss:credentials.client_email,scope:'https://www.googleapis.com/auth/androidpublisher',aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+3600})));
 const der=Uint8Array.from(atob(credentials.private_key.replace(/-----[^-]+-----|\s/g,'')),c=>c.charCodeAt(0));
 const key=await crypto.subtle.importKey('pkcs8',der,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['sign']);
 const jwt=head+'.'+body+'.'+b64(new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key,bytes(head+'.'+body))));
 const response=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion:jwt}),signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw Error('No se pudo consultar Google Play.');const result=await response.json();cached={token:result.access_token,expires:Date.now()+Number(result.expires_in)*1000};return cached.token;
}
async function google(path:string,method='GET'){
 const response=await fetch('https://androidpublisher.googleapis.com/androidpublisher/v3/applications/'+encodeURIComponent(required('GOOGLE_PLAY_PACKAGE_NAME'))+'/'+path,{method,headers:{Authorization:'Bearer '+await accessToken(),'Content-Type':'application/json'},body:method==='POST'?'{}':undefined,signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw Error('Google Play no confirmó la operación. Reintentá la verificación.');return method==='GET'?response.json():null;
}
export const readPurchase=(token:string)=>google('purchases/subscriptionsv2/tokens/'+encodeURIComponent(token));
export async function syncPurchase(token:string,userId:string,projectId:string,purchase?:any){
 enabled();const admin=service();const {data:project,error:projectError}=await admin.from('projects').select('owner_id,kind').eq('id',projectId).single();if(projectError||project?.owner_id!==userId)throw Error('Solo el responsable puede administrar esta membresía.');
 const details=purchase||await readPurchase(token);
 const products:{[key:string]:string}={[required('PLAY_PERSONAL_PRODUCT')]:'personal',[required('PLAY_PERSONAL_ANNUAL_PRODUCT')]:'personal',[required('PLAY_BAND_PRODUCT')]:'band',[required('PLAY_BAND_ANNUAL_PRODUCT')]:'band',[required('PLAY_BAND_XL_PRODUCT')]:'band-xl',[required('PLAY_BAND_XL_ANNUAL_PRODUCT')]:'band-xl'};
 const result=await subscriptionResult(details,{userId,projectId,products});
 if(project.kind==='solo'?result.plan!=='personal':!['band','band-xl'].includes(result.plan))throw Error('El plan no corresponde al tipo de proyecto.');
 const {data:existing,error:readError}=await admin.from('play_purchases').select('user_id,project_id').eq('purchase_token',token).maybeSingle();if(readError)throw readError;
 if(existing&&(existing.user_id!==userId||existing.project_id!==projectId))throw Error('Esta compra ya está asociada a otro proyecto.');
 if(result.active&&details.acknowledgementState==='ACKNOWLEDGEMENT_STATE_PENDING')await google('purchases/subscriptions/'+encodeURIComponent(result.product_id)+'/tokens/'+encodeURIComponent(token)+':acknowledge','POST');
 const {error}=await admin.from('play_purchases').upsert({purchase_token:token,user_id:userId,project_id:projectId,...result,checked_at:new Date().toISOString()},{onConflict:'purchase_token'});if(error)throw error;
 // Recompute from all verified tokens, so restoring an expired purchase cannot remove a newer membership.
 const {data:all,error:allError}=await admin.from('play_purchases').select('plan,status,expires_at,active,purchase_token').eq('project_id',projectId).order('expires_at',{ascending:false});if(allError||!all?.length)throw Error('No se pudo actualizar la membresía.');
 const best=all.find(p=>p.active&&Date.parse(p.expires_at)>Date.now())||all[0];
 const {error:saveError}=await admin.from('project_memberships').upsert({project_id:projectId,plan:best.plan,status:best.status,expires_at:best.expires_at,active:best.active&&Date.parse(best.expires_at)>Date.now(),purchase_fingerprint:await fingerprint(best.purchase_token),checked_at:new Date().toISOString()},{onConflict:'project_id'});if(saveError)throw saveError;
 return {plan:best.plan,status:best.status,expires_at:best.expires_at};
}
export function cors(req:Request){const origin=req.headers.get('origin')||'',allowed=(Deno.env.get('APP_ALLOWED_ORIGINS')||'').split(',').map(s=>s.trim());if(origin&&!allowed.includes(origin))throw Error('Origen no autorizado.');return {'Access-Control-Allow-Origin':origin||'null','Access-Control-Allow-Headers':'authorization,apikey,content-type,x-client-info','Access-Control-Allow-Methods':'POST,OPTIONS','Vary':'Origin'};}
