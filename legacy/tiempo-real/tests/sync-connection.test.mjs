import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultInternetEndpoint, initialSyncConnection, notebookEndpoint } from '../src/sync-connection.mjs';

test('la misma app separa Internet y Notebook y recuerda ambos al reiniciar',()=>{
 const page=new URL('https://musicos.example');
 const online='wss://playlist-musicos.example/sync';
 assert.deepEqual(initialSyncConnection(page,online),{mode:'internet',internet:online,notebook:''});
 const saved={mode:'notebook',internet:online,notebook:'https://192.168.1.10:4175'};
 assert.deepEqual(initialSyncConnection(page,online,JSON.parse(JSON.stringify(saved))),saved);
 assert.equal(notebookEndpoint(saved.notebook),'wss://192.168.1.10:4175/sync');
 assert.equal(initialSyncConnection(page,online,{...saved,mode:'internet'}).internet,online);
});
test('acepta la direccion mostrada por la notebook o solo su IP',()=>{
 for(const address of ['192.168.1.10','192.168.1.10:4175','https://192.168.1.10:4175/','wss://192.168.1.10:4175/sync'])assert.equal(notebookEndpoint(address),'wss://192.168.1.10:4175/sync');
 assert.equal(notebookEndpoint(''),'');
 for(const address of ['http://192.168.1.10:4173','https://user:pass@192.168.1.10','https://192.168.1.10/#x','https://192.168.1.10/?room=demo','https://192.168.1.10/ruta'])assert.throws(()=>notebookEndpoint(address));
});
test('Internet queda sin servidor prestado y permite configurar el propio',()=>{
 const page=new URL('https://192.168.36.126:4175');
 for(const saved of [null,{mode:'internet',internet:''},{mode:'internet',internet:'   '}]) {
  const connection=initialSyncConnection(page,'',saved);
  assert.equal(connection.internet,defaultInternetEndpoint);
  assert.equal(connection.notebook,page.origin);
 }
 assert.equal(initialSyncConnection(page).mode,'notebook');
 const custom='wss://otro.example/sync';
 assert.equal(initialSyncConnection(page,'',{internet:custom}).internet,custom);
});
test('configuracion dañada no bloquea el inicio ni cambia al servidor inseguro',()=>{
 const page=new URL('https://musicos.example');
 const initial=initialSyncConnection(page,'wss://playlist-musicos.example/sync');
 for(const value of [null,0,'texto',[],{mode:'desconocido',internet:'ws://example/sync',notebook:'javascript:alert(1)'}])assert.deepEqual(initialSyncConnection(page,initial.internet,value),initial);
 assert.equal(initialSyncConnection(new URL('https://192.168.1.10:4175')).mode,'notebook');
});
