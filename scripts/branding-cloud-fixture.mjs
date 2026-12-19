// Shared fake cloud used by the branding UI regressions. No real accounts.
export function brandingCloud(){
 const rows=new Map();let unavailable=false;
 return {rows,setUnavailable:value=>{unavailable=value;},async handle(route,user){
  const request=route.request(),url=new URL(request.url()),name=url.pathname.split('/').at(-1);
  if(!['project_branding','save_project_branding'].includes(name))return false;
  const send=(body,status=200)=>route.fulfill({status,headers:{'Content-Type':'application/json','Access-Control-Allow-Origin':'*'},body:JSON.stringify(body)});
  if(unavailable){await send({code:'503',message:'Cloud unavailable'},503);return true;}
  if(name==='project_branding'){
   const project=url.searchParams.get('project_id')?.slice(3),account=url.searchParams.get('user_id')?.slice(3);
   if(account!==user)throw Error('Branding read must be scoped to the signed-in account.');
   const row=rows.get(account+':'+project);await send(row?[structuredClone(row)]:[]);
  }else{
   const args=request.postDataJSON(),key=user+':'+args.p_project,previous=rows.get(key);
   if((previous?.revision||0)!==args.p_expected)await send({code:'40001',message:'Branding conflict'},409);
   else{const next={display:args.p_display,source_base64:args.p_source_base64,remove_white:args.p_remove_white,revision:args.p_expected+1};rows.set(key,next);await send(next.revision);}
  }
  return true;
 }};
}
