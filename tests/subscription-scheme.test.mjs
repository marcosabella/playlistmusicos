import test from 'node:test';
import assert from 'node:assert/strict';
import {subscriptionPlans,assertPlanCapacity,monthlyProjection} from '../src/subscription-plans.mjs';
test('esquema definitivo y proyección mensual con comisión del escenario solicitado',()=>{
 assert.deepEqual(subscriptionPlans.map(p=>[p.id,p.monthlyUSD,p.annualUSD,p.maxMembers]),[['free',0,0,1],['personal',4.99,49.99,1],['band',6.99,null,6],['band-xl',8.99,null,15]]);
 assert.deepEqual(['personal','band','band-xl'].map(p=>monthlyProjection(p)),[{net:4.24,subscriptions:6},{net:5.94,subscriptions:5},{net:7.64,subscriptions:4}]);
});
test('Gratis limita aumentos a 10 canciones y una lista sin impedir reducir bibliotecas anteriores',()=>{
 const doc=(songs,sets)=>({songs:Array(songs).fill({}),sets:Array(sets).fill({})});
 assert.doesNotThrow(()=>assertPlanCapacity(doc(10,1),doc(9,1),'free'));assert.throws(()=>assertPlanCapacity(doc(11,1),doc(10,1),'free'),/10 canciones/);assert.throws(()=>assertPlanCapacity(doc(0,2),doc(0,1),'free'),/1 lista/);
 assert.doesNotThrow(()=>assertPlanCapacity(doc(20,3),doc(20,3),'free'));assert.doesNotThrow(()=>assertPlanCapacity(doc(19,2),doc(20,3),'free'));assert.doesNotThrow(()=>assertPlanCapacity(doc(11,2),doc(10,1),'personal'));
});
