import test from 'node:test';
import assert from 'node:assert/strict';
import {billingCatalog,billingQuote} from '../billing-server.mjs';
const now=Date.parse('2026-10-31T18:00:00Z');
test('esquema final configurado sin cotización inventada',()=>{const c=billingCatalog();assert.deepEqual(c.plans.map(p=>[p.id,p.referencePrice,p.period]),[['free',0,'month'],['personal',4.99,'month'],['personal-annual',49.99,'year'],['band',6.99,'month'],['band-annual',null,'year'],['band-xl',8.99,'month'],['band-xl-annual',null,'year']]);assert.ok(c.plans.filter(p=>p.id!=='free').every(p=>!p.available&&p.amountARS===null));});
test('planes sin precios definidos nunca habilitan cobros ni inventan importes',()=>{
 const catalog=billingCatalog({},now);assert.equal(catalog.checkoutEnabled,false);assert.ok(catalog.plans.filter(p=>p.id!=='free').every(p=>!p.available&&p.amountARS===null));
 assert.throws(()=>billingQuote('band',catalog.version,{},now),/Precio por definir/);
});
test('USD se cotiza en ARS con fuente y vigencia y se congela el resumen',()=>{
 const env={BILLING_PRICE_CURRENCY:'USD',BILLING_PERSONAL_PRICE:'3.99',BILLING_BAND_PRICE:'10.50',BILLING_USD_ARS_RATE:'1234.56789',BILLING_RATE_DATE:new Date(now-1000).toISOString(),BILLING_RATE_SOURCE:'Cotización de prueba'};
 const catalog=billingCatalog(env,now),q=billingQuote('personal',catalog.version,env,now);
 assert.equal(q.amount,4925.93);assert.equal(q.currency,'ARS');assert.equal(q.paymentEnabled,false);assert.equal(q.referencePrice,3.99);assert.equal(q.expiresAt,'2026-10-31T18:10:00.000Z');
 const changed={...env,BILLING_USD_ARS_RATE:'1300'};assert.throws(()=>billingQuote('personal',catalog.version,changed,now),/cambiaron/);
 for(const invalid of [{...env,BILLING_RATE_DATE:new Date(now-86400001).toISOString()},{...env,BILLING_RATE_SOURCE:''},{...env,BILLING_RATE_DATE:new Date(now+1000).toISOString()}])assert.ok(billingCatalog(invalid,now).plans.filter(p=>p.id!=='free').every(p=>!p.available));
});
test('ARS no requiere cotización y el cliente no decide el importe',()=>{
 const env={BILLING_PERSONAL_PRICE:'1234.56',BILLING_PRICE_CURRENCY:'ARS'};const c=billingCatalog(env,now);
 assert.equal(billingQuote('personal',c.version,env,now).amount,1234.56);
 assert.throws(()=>billingQuote('inventado',c.version,env,now),/inválido/);
 for(const invalid of ['0','-1','Infinity','2e3','3.123'])assert.equal(billingCatalog({...env,BILLING_PERSONAL_PRICE:invalid},now).plans.find(p=>p.id==='personal').available,false);
});

 test('cotización anual conserva importe y período sin habilitar cobros',()=>{const env={BILLING_PRICE_CURRENCY:'USD',BILLING_PERSONAL_PRICE:'4.99',BILLING_PERSONAL_ANNUAL_PRICE:'49.99',BILLING_USD_ARS_RATE:'1000',BILLING_RATE_DATE:new Date(now-1000).toISOString(),BILLING_RATE_SOURCE:'Prueba'};const catalog=billingCatalog(env,now);const monthly=billingQuote('personal',catalog.version,env,now),annual=billingQuote('personal-annual',catalog.version,env,now);assert.equal(monthly.amount,4990);assert.equal(monthly.period,'month');assert.equal(annual.amount,49990);assert.equal(annual.period,'year');assert.equal(annual.paymentEnabled,false);});
