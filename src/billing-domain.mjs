import config from '../billing.config.json' with {type:'json'};
import {planOffers} from './subscription-plans.mjs';
export const billingDefaults={BILLING_PRICE_CURRENCY:config.referenceCurrency,BILLING_PERSONAL_PRICE:config.monthlyPrices.personal,BILLING_PERSONAL_ANNUAL_PRICE:config.annualPrices?.personal,BILLING_BAND_PRICE:config.monthlyPrices.band,BILLING_BAND_ANNUAL_PRICE:config.annualPrices?.band,BILLING_BAND_XL_PRICE:config.monthlyPrices.bandXL,BILLING_BAND_XL_ANNUAL_PRICE:config.annualPrices?.bandXL,BILLING_RATE_PROVIDER:config.rateProvider,BILLING_USD_ARS_RATE:config.usdToArs,BILLING_RATE_DATE:config.rateDate,BILLING_RATE_SOURCE:config.rateSource};
const definitions=planOffers;
function decimal(value,digits){if(typeof value!=='string'||!new RegExp(`^\\d{1,9}(?:\\.\\d{1,${digits}})?$`).test(value))return null;const [whole,fraction='']=value.split('.');const n=BigInt(whole)*10n**BigInt(digits)+BigInt(fraction.padEnd(digits,'0'));return n>0n?n:null;}
export function billingCatalog(env=billingDefaults,now=Date.now()){
 const currency=env.BILLING_PRICE_CURRENCY||'ARS';
 const rate=decimal(env.BILLING_USD_ARS_RATE,6),rateTime=Date.parse(env.BILLING_RATE_DATE||'');
 const checked=Date.parse(env.BILLING_RATE_CHECKED_AT||'');
 const validRate=rate&&Number.isFinite(rateTime)&&rateTime<=now&&!!env.BILLING_RATE_SOURCE?.trim()&&(env.BILLING_RATE_CHECKED_AT?Number.isFinite(checked)&&checked<=now&&now-checked<=60*60*1000&&now-rateTime<=7*86400000:now-rateTime<=24*60*60*1000);
 const plans=definitions.map(plan=>{
  if(plan.id==='free')return {...plan,referenceCurrency:'USD',referencePrice:0,amountARS:0,rate:null,rateDate:null,rateSource:null,rateSourceURL:null,available:true,reason:null};
  const raw=env[plan.priceKey];const price=decimal(raw,2);
  const available=!!price&&['ARS','USD'].includes(currency)&&(currency==='ARS'||!!validRate);
  const converted=available?(currency==='ARS'?price:(price*rate+500000n)/1000000n):null;
  const total=converted&&converted<=BigInt(Number.MAX_SAFE_INTEGER)?Number(converted):null;
  return {...plan,referenceCurrency:currency==='USD'?'USD':'ARS',referencePrice:price?Number(price)/100:null,amountARS:total&&total>=1?total/100:null,period:plan.period,rate:currency==='USD'&&validRate?Number(rate)/1000000:null,rateDate:currency==='USD'&&validRate?new Date(rateTime).toISOString():null,rateSource:currency==='USD'&&validRate?env.BILLING_RATE_SOURCE:null,rateSourceURL:currency==='USD'&&validRate?env.BILLING_RATE_SOURCE_URL||null:null,available:!!total&&total>=1,reason:!price?'Precio por definir':currency==='USD'&&!validRate?'Cotización oficial no disponible':!available?'Configuración pendiente':null};
 });
 let hash=14695981039346656037n;for(const char of JSON.stringify(plans))hash=BigInt.asUintN(64,(hash^BigInt(char.charCodeAt(0)))*1099511628211n);const version=hash.toString(16).padStart(16,'0');
 return {country:'AR',chargeCurrency:'ARS',provider:'mercadopago',checkoutEnabled:false,version,plans};
}
export function billingQuote(planId,version,env=billingDefaults,now=Date.now()){
 const catalog=billingCatalog(env,now);if(catalog.version!==version)throw Error('Los precios o la cotización cambiaron. Revisá el resumen actualizado.');
 const plan=catalog.plans.find(p=>p.id===planId);if(!plan)throw Error('Plan inválido.');if(plan.id==='free')throw Error('El plan Gratis no requiere pago.');if(!plan.available)throw Error(plan.reason||'Precio no disponible.');
 return {planId:plan.id,name:plan.name,currency:'ARS',amount:plan.amountARS,referencePrice:plan.referencePrice,referenceCurrency:plan.referenceCurrency,rate:plan.rate,rateSource:plan.rateSource,rateDate:plan.rateDate,period:plan.period,expiresAt:new Date(now+10*60*1000).toISOString(),catalogVersion:catalog.version,paymentEnabled:false};
}
