import config from '../billing.config.json' with {type:'json'};
export const subscriptionPlans=[
 {id:'free',name:'Gratis (Prueba)',monthlyUSD:0,annualUSD:0,maxMembers:1,maxSongs:10,maxSets:1,features:['1 usuario','1 lista de show','Hasta 10 canciones']},
 {id:'personal',name:'Solista',monthlyUSD:Number(config.monthlyPrices.personal),annualUSD:Number(config.annualPrices.personal),maxMembers:1,maxSongs:5000,maxSets:100,features:['1 usuario','Biblioteca completa','Listas de shows','Lectura sin conexión']},
 {id:'band',name:'Banda',monthlyUSD:Number(config.monthlyPrices.band),annualUSD:config.annualPrices.band===null?null:Number(config.annualPrices.band),maxMembers:6,maxSongs:5000,maxSets:100,features:['Hasta 6 integrantes, incluido el responsable','Biblioteca y shows compartidos','Permisos de edición y consulta','Lectura sin conexión']},
 {id:'band-xl',name:'Banda XL / Orquesta',monthlyUSD:Number(config.monthlyPrices.bandXL),annualUSD:config.annualPrices.bandXL===null?null:Number(config.annualPrices.bandXL),maxMembers:15,maxSongs:5000,maxSets:100,features:['Hasta 15 integrantes, incluido el responsable','Biblioteca y shows compartidos','Permisos de edición y consulta','Lectura sin conexión']}
];
export const planOffers=subscriptionPlans.flatMap(plan=>plan.id==='free'?[{...plan,period:'month',planId:plan.id,priceKey:''}]:['month','year'].map(period=>({...plan,id:plan.id+(period==='year'?'-annual':''),planId:plan.id,period,priceKey:plan.id==='personal'?(period==='year'?'BILLING_PERSONAL_ANNUAL_PRICE':'BILLING_PERSONAL_PRICE'):plan.id==='band'?(period==='year'?'BILLING_BAND_ANNUAL_PRICE':'BILLING_BAND_PRICE'):(period==='year'?'BILLING_BAND_XL_ANNUAL_PRICE':'BILLING_BAND_XL_PRICE')})));
export function assertPlanCapacity(next,previous,planId='free'){
 const plan=subscriptionPlans.find(p=>p.id===planId)||subscriptionPlans[0];
 if(next.songs.length>plan.maxSongs&&next.songs.length>previous.songs.length)throw Error('Tu plan permite hasta '+plan.maxSongs+' canciones por proyecto.');
 if(next.sets.length>plan.maxSets&&next.sets.length>previous.sets.length)throw Error('Tu plan permite '+plan.maxSets+' lista de show por proyecto.');
}
export function monthlyProjection(planId,commission=0.15,cost=25){const plan=subscriptionPlans.find(p=>p.id===planId);if(!plan)throw Error('Plan inválido.');const net=Math.round(plan.monthlyUSD*100*(1-commission))/100;return {net,subscriptions:net?Math.ceil(cost/net):null};}
