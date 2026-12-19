import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
const root=process.cwd(), target=path.join(root,'PLAYLIST MUSICOS');
for(const name of ['src','tests']) cpSync(path.join(root,name),path.join(target,name),{recursive:true});
for(const name of ['index.html','tsconfig.json','vite.config.ts','chords-server.mjs','server.mjs']) cpSync(path.join(root,name),path.join(target,name));
mkdirSync(path.join(target,'public'),{recursive:true});
for(const name of ['_headers','_redirects']) cpSync(path.join(root,'public',name),path.join(target,'public',name));
mkdirSync(path.join(target,'netlify/functions'),{recursive:true});
cpSync(path.join(root,'netlify/functions/chords.mjs'),path.join(target,'netlify/functions/chords.mjs'));
cpSync(path.join(root,'scripts/build-pwa.mjs'),path.join(target,'scripts/build-pwa.mjs'));
const pkg=JSON.parse(readFileSync(path.join(root,'package.json'),'utf8'));
pkg.name='playlist-musicos';pkg.scripts={dev:'node node_modules/vite/bin/vite.js --host 0.0.0.0 --port 5174',build:pkg.scripts.build,preview:pkg.scripts.preview,start:pkg.scripts.start,test:'node --test tests/*.test.mjs'};
pkg.dependencies['@supabase/supabase-js']='^2.0.0';
writeFileSync(path.join(target,'package.json'),JSON.stringify(pkg,null,2)+'\n');
for(const f of ['src/App.tsx','src/components/Screen.tsx','scripts/build-pwa.mjs','index.html']) {const p=path.join(target,f);let s=readFileSync(p,'utf8');s=s.replaceAll('Repertorio · En vivo','Playlist Músicos').replaceAll('repertorio-shell-','playlist-musicos-shell-');if(f==='src/App.tsx')s=s.replace(/<img className="brand-logo"[^>]+\/>/,'<strong className="musicos-brand">♫ PLAYLIST <small>MÚSICOS</small></strong>').replaceAll('Kalen · Volver al inicio','Playlist Músicos · Volver al inicio');if(f==='src/components/Screen.tsx')s=s.replace(/<img[^>]+\/>/g,'<strong>♫ PLAYLIST MÚSICOS</strong>');writeFileSync(p,s);}
