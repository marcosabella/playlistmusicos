import {functionCors} from '../_shared/http.ts';
import {commerceSettings,billingCatalog} from '../_shared/commerce.ts';
Deno.serve(async req=>{let headers:Record<string,string>={};try{headers=functionCors(req);if(req.method==='OPTIONS')return new Response(null,{status:204,headers});if(req.method!=='POST')return new Response(null,{status:405,headers});return Response.json(billingCatalog(await commerceSettings()),{headers});}catch{return Response.json({error:'No se pudo consultar el catálogo.'},{status:400,headers});}});
