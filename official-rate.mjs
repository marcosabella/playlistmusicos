export const officialRateURL='https://www.bna.com.ar/Personas';
const text=html=>html.replace(/<[^>]*>/g,' ').replace(/&nbsp;|&#160;/g,' ').replace(/\s+/g,' ').trim();
export function parseOfficialRate(html,now=Date.now()){
 // Select the first USD table (Billetes); Divisas is a different quote.
 const table=[...html.matchAll(/<table\b[^>]*>[\s\S]*?<\/table>/gi)].map(m=>m[0]).find(t=>/D[oó]lar\s+U\.?S\.?A/i.test(text(t)));
 if(!table)throw Error('No se encontró la cotización de billetes del Banco Nación.');
 const date=text(table).match(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/);
 const row=[...table.matchAll(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi)].map(m=>m[0]).find(r=>/D[oó]lar\s+U\.?S\.?A/i.test(text(r)));
 const cells=[...(row||'').matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(m=>text(m[1]));
 if(!date||cells.length!==3||!/^\d{1,3}(?:\.\d{3})*,\d{2}$|^\d+,\d{2}$/.test(cells[2]))throw Error('Cambió el formato de la cotización del Banco Nación.');
 const published=`${date[3]}-${date[2].padStart(2,'0')}-${date[1].padStart(2,'0')}`;
 const rateDate=new Date(published+'T00:00:00-03:00').toISOString();const age=now-Date.parse(rateDate);
 if(age<0||age>7*86400000)throw Error('La cotización publicada está fuera de vigencia.');
 const rate=cells[2].replaceAll('.','').replace(',','.');if(!Number.isFinite(Number(rate))||Number(rate)<=0)throw Error('Cotización inválida.');
 return {rate,rateDate,source:'Banco Nación · dólar billete vendedor',sourceURL:officialRateURL,checkedAt:new Date(now).toISOString()};
}
export function officialRateProvider(fetcher=fetch){
 let cached=null,expires=0,inflight=null;
 return async(now=Date.now())=>{
  if(cached&&now<expires)return cached;
  if(inflight)return inflight;
  inflight=(async()=>{const r=await fetcher(officialRateURL,{signal:AbortSignal.timeout(5000),headers:{Accept:'text/html'}});if(!r.ok)throw Error('No se pudo consultar el Banco Nación.');const html=await r.text();if(html.length>2_000_000)throw Error('Respuesta excesiva del Banco Nación.');const value=parseOfficialRate(html,now);cached=value;expires=now+60*60*1000;return value;})().finally(()=>{inflight=null;});
  return inflight;
 };
}
