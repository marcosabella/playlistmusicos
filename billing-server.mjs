// Compatibility adapter for unit tests. No HTTP server or hosting is required.
import {billingCatalog as catalog,billingQuote as quote,billingDefaults} from './src/billing-domain.mjs';
export const billingSettings=()=>({...billingDefaults,...process.env});
export const billingCatalog=(env=billingSettings(),now=Date.now())=>catalog(env,now);
export const billingQuote=(id,version,env=billingSettings(),now=Date.now())=>quote(id,version,env,now);
