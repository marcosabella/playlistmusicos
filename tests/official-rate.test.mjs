import test from 'node:test';
import assert from 'node:assert/strict';
import {parseOfficialRate,officialRateProvider} from '../official-rate.mjs';
const html='<table><thead><tr><th>30/10/2026</th><th>Compra</th><th>Venta</th></tr></thead><tbody><tr><td>Dolar U.S.A</td><td>1.510,00</td><td>1.560,00</td></tr></tbody></table><table><tr><td>Dolar U.S.A</td><td>1525.0000</td><td>1534.0000</td></tr></table>';
const now=Date.parse('2026-10-31T18:00:00Z');
test('cotización oficial usa venta billete, conserva fecha y admite fines de semana',()=>{
 const rate=parseOfficialRate(html,now);assert.equal(rate.rate,'1560.00');assert.equal(rate.rateDate,'2026-10-30T03:00:00.000Z');assert.match(rate.source,/billete vendedor/);assert.equal(parseOfficialRate(html,now+86400000).rate,'1560.00');
 assert.throws(()=>parseOfficialRate(html,now+8*86400000),/vigencia/);assert.throws(()=>parseOfficialRate('<table></table>',now),/No se encontró/);
 assert.throws(()=>parseOfficialRate(html.replace('1.560,00','cambió el formato'),now),/formato/);
});
test('fuente oficial agrupa consultas concurrentes y limita la caché a una hora',async()=>{
 let count=0;const provider=officialRateProvider(async()=>{count++;return {ok:true,text:async()=>html};});
 const [a,b]=await Promise.all([provider(now),provider(now)]);assert.equal(a.rate,b.rate);assert.equal(count,1);await provider(now+1000);assert.equal(count,1);await provider(now+3600001);assert.equal(count,2);
 const broken=officialRateProvider(async()=>{throw Error('Sin red');});await assert.rejects(broken(now),/Sin red/);
});
