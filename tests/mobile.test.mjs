import test from 'node:test';
import assert from 'node:assert/strict';
import {nativeApiUrl,authCallbackCode,mobileReleaseIssues} from '../src/mobile-domain.mjs';
import {subscriptionResult,fingerprint} from '../supabase/functions/_shared/play-domain.mjs';
test('Android exige API HTTPS propia y retorno PKCE exacto',()=>{
 assert.equal(nativeApiUrl('/api/chords/search','https://musicos.example'), 'https://musicos.example/api/chords/search');
 for(const origin of ['', 'http://example.com','https://user:pass@example.com','https://example.com/otra'])assert.throws(()=>nativeApiUrl('/api/chords/search',origin));
 assert.equal(authCallbackCode('playlistmusicos-preview://auth/callback?code=abcdefgh','playlistmusicos-preview'),'abcdefgh');
 for(const url of ['https://evil.example/auth/callback?code=abcdefgh','playlistmusicos-preview://otro/callback?code=abcdefgh','playlistmusicos-preview://auth/callback?code=abcdefgh&code=ijklmnop','playlistmusicos-preview://auth/callback#access_token=123'])assert.throws(()=>authCallbackCode(url,'playlistmusicos-preview'));
});
test('una compilación de prueba no habilita la publicación',()=>{
 assert.ok(mobileReleaseIssues({appId:'com.playlistmusicos.preview',authScheme:'playlistmusicos-preview',releaseReady:false},{}).length>=6);
});
test('Google Play: valida cuenta y proyecto; cancelación conserva período, impagos/pending/expirados no activan',async()=>{
 const userId='cuenta-1',projectId='banda-1',now=Date.now(),options={userId,projectId,products:{banda:'band'}};
 const purchase={externalAccountIdentifiers:{obfuscatedExternalAccountId:await fingerprint(userId),obfuscatedExternalProfileId:await fingerprint(projectId)},lineItems:[{productId:'banda',expiryTime:new Date(now+86400000).toISOString()}]};
 for(const state of ['ACTIVE','IN_GRACE_PERIOD','CANCELED'])assert.equal((await subscriptionResult({...purchase,subscriptionState:'SUBSCRIPTION_STATE_'+state},options,now)).active,true);
 for(const state of ['PENDING','ON_HOLD','PAUSED','EXPIRED','PENDING_PURCHASE_CANCELED'])assert.equal((await subscriptionResult({...purchase,subscriptionState:'SUBSCRIPTION_STATE_'+state},options,now)).active,false);
 assert.equal((await subscriptionResult({...purchase,subscriptionState:'SUBSCRIPTION_STATE_ACTIVE'},options,now+2*86400000)).active,false);
 await assert.rejects(subscriptionResult(purchase,{...options,userId:'otra'}),/no pertenece/);await assert.rejects(subscriptionResult(purchase,{...options,projectId:'otra'}),/no pertenece/);
 await assert.rejects(subscriptionResult({...purchase,lineItems:[{productId:'desconocido',expiryTime:new Date(now+1000).toISOString()}]},options),/no reconocida/);
});
