import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {mobileReleaseIssues} from '../src/mobile-domain.mjs';
test('publicación Android no exige servidor de Render ni API persistente',()=>{
 const config={releaseReady:true,appId:'com.musicos.pruebas',authScheme:'musicos-pruebas'};
 const env={VITE_SUPABASE_URL:'https://music.supabase.co',VITE_SUPABASE_PUBLISHABLE_KEY:'public-test-key',VITE_PUBLIC_WEB_URL:'https://musicos.test',VITE_PRIVACY_URL:'https://musicos.test/privacy',VITE_ACCOUNT_DELETION_URL:'https://musicos.test/delete'};
 assert.deepEqual(mobileReleaseIssues(config,env),[]);
});
test('aplicación activa sin WebSocket, sin API local y sin consultas periódicas de lectura',async()=>{
 for(const file of ['src/App.tsx','src/Portal.tsx','src/hooks.ts','src/services.ts','src/song-search.mjs','src/Plans.tsx']){const source=await readFile(file,'utf8');assert.doesNotMatch(source,/new WebSocket|onrender\.com|VITE_SYNC_URL|VITE_API_BASE_URL|setInterval\(/,file);}
 const vite=await readFile('vite.config.ts','utf8');assert.doesNotMatch(vite,/proxy|configureServer|handleChordRequest/);
});
