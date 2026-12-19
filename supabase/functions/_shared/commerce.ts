import {billingCatalog,billingQuote,billingDefaults} from './billing-domain.mjs';
import {officialRateProvider} from './official-rate.mjs';
const getRate=officialRateProvider();
export async function commerceSettings(){
 const settings={...billingDefaults};
 for(const key of Object.keys(settings)){const value=Deno.env.get(key);if(value!==undefined)(settings as any)[key]=value;}
 if(settings.BILLING_RATE_PROVIDER==='bna-billete-vendedor'&&!settings.BILLING_USD_ARS_RATE){try{const rate=await getRate();Object.assign(settings,{BILLING_USD_ARS_RATE:rate.rate,BILLING_RATE_DATE:rate.rateDate,BILLING_RATE_SOURCE:rate.source,BILLING_RATE_SOURCE_URL:rate.sourceURL,BILLING_RATE_CHECKED_AT:rate.checkedAt});}catch{/* Keep USD reference prices. Never invent an ARS quote. */}}
 return settings;
}
export {billingCatalog,billingQuote};
