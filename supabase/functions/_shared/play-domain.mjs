export async function fingerprint(value){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))].map(n=>n.toString(16).padStart(2,'0')).join('');}
export async function subscriptionResult(purchase,{userId,projectId,products},now=Date.now()){
 const identifiers=purchase.externalAccountIdentifiers;
 if(identifiers?.obfuscatedExternalAccountId!==await fingerprint(userId)||identifiers?.obfuscatedExternalProfileId!==await fingerprint(projectId))throw Error('La compra no pertenece a esta cuenta y proyecto.');
 const items=(purchase.lineItems||[]).filter(item=>products[item.productId]&&Number.isFinite(Date.parse(item.expiryTime)));
 if(items.length!==1)throw Error('Suscripción no reconocida.');
 const item=items[0],state=purchase.subscriptionState;
 const allowed=['SUBSCRIPTION_STATE_ACTIVE','SUBSCRIPTION_STATE_IN_GRACE_PERIOD','SUBSCRIPTION_STATE_CANCELED'].includes(state);
 return {plan:products[item.productId],product_id:item.productId,status:state,expires_at:new Date(item.expiryTime).toISOString(),active:allowed&&Date.parse(item.expiryTime)>now};
}
