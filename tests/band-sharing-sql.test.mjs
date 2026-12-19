import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
test('Supabase: listas personales privadas, listas de banda compartidas por membresía y sin lectura dirigida',async()=>{
 const db=new PGlite();try{
 await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.uid',true),'')::uuid$$;grant usage on schema auth to public;grant execute on function auth.uid() to public;`);
 for(const file of (await readdir('supabase/migrations')).filter(f=>f.endsWith('.sql')).sort())await db.exec(await readFile('supabase/migrations/'+file,'utf8'));
 const A='10000000-0000-4000-8000-000000000001',B='10000000-0000-4000-8000-000000000002',C='10000000-0000-4000-8000-000000000003';for(const [id,email] of [[A,'a@example.com'],[B,'b@example.com'],[C,'c@example.com']])await db.query('insert into auth.users values($1,$2,now())',[id,email]);
 const as=async(id,role='authenticated')=>{await db.exec('reset role');await db.query("select set_config('test.uid',$1,false)",[id]);await db.exec('set role '+role);};
 const scalar=async(sql,args=[])=>Object.values((await db.query(sql,args)).rows[0])[0];
 await as(A);const project=await scalar("select public.create_project('Banda','band')");await db.query("select public.add_band_member($1,'b@example.com','viewer')",[project]);
 const ownA={sets:[{id:'a',name:'Mi lista A',order:['s2','s1']}],activeSet:'a'},ownB={sets:[{id:'b',name:'Mi lista B',order:['s1']}],activeSet:'b'};
 assert.equal(await scalar('select public.save_personal_repertoire($1,0,$2)',[project,ownA]),1);
 const published=await scalar('select public.publish_band_setlist($1,$2,$3)',[project,'Show banda',{songs:[{id:'s1',title:'Uno',artist:'',lyrics:'Letra'}]}]);const token=(await db.query('select token from public.shares where id=$1',[published])).rows[0].token;
 await as(B);assert.equal(await scalar('select public.save_personal_repertoire($1,0,$2)',[project,ownB]),1);const own=(await db.query('select payload from public.personal_repertoires')).rows;assert.equal(own.length,1);assert.deepEqual(own[0].payload,ownB);assert.equal((await db.query('select name from public.shares')).rows[0].name,'Show banda');
 await assert.rejects(db.query('select public.publish_band_setlist($1,$2,$3)',[project,'No permitido',{songs:[]}]),/responsable/);
 assert.equal(await scalar('select public.save_personal_repertoire($1,1,$2)',[project,{...ownB,sets:[{...ownB.sets[0],name:'Copia propia B'}]}]),2);await assert.rejects(db.query('select public.save_personal_repertoire($1,1,$2)',[project,ownB]),/otro dispositivo/);
 await as(A);assert.deepEqual((await db.query('select payload from public.personal_repertoires')).rows[0].payload,ownA);
 await as(C);assert.equal((await db.query('select * from public.shares')).rows.length,0);await assert.rejects(db.query('select public.save_personal_repertoire($1,0,$2)',[project,ownB]),/acceso/);
 await as('','anon');assert.equal(await scalar('select public.read_share($1)',[token]),null);await assert.rejects(db.query('select * from public.personal_repertoires'),/permission denied/);
 await as(A);await db.query("select public.set_band_member_access($1,'b@example.com',false)",[project]);await as(B);assert.equal((await db.query('select * from public.shares')).rows.length,0);assert.equal((await db.query('select * from public.personal_repertoires')).rows.length,0);
 }finally{await db.close();}
});

test('la migración conserva los shows anteriores como listas privadas y deja las canciones compartidas',async()=>{
 const db=new PGlite();try{
 await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.uid',true),'')::uuid$$;grant usage on schema auth to public;grant execute on function auth.uid() to public;`);
 for(const file of (await readdir('supabase/migrations')).filter(f=>f.endsWith('.sql')&&f<'202612160001_independent_reading.sql').sort())await db.exec(await readFile('supabase/migrations/'+file,'utf8'));
 const A='10000000-0000-4000-8000-000000000011',B='10000000-0000-4000-8000-000000000012';await db.query("insert into auth.users values($1,'owner@example.com',now()),($2,'member@example.com',now())",[A,B]);await db.query("select set_config('test.uid',$1,false)",[A]);await db.exec('set role authenticated');
 const project=(await db.query("select public.create_project('Anterior','band') id")).rows[0].id;await db.query("select public.add_band_member($1,'member@example.com','viewer')",[project]);
 const song={id:'legacy',title:'Canción anterior',artist:'',lyrics:'Letra conservada'};const previous={songs:[song],order:['legacy'],sets:[{id:'legacy-set',name:'Show anterior',order:['legacy']}],activeSet:'legacy-set'};await db.query('select public.save_document($1,0,$2)',[project,previous]);await db.exec('reset role');
 await db.exec(await readFile('supabase/migrations/202612160001_independent_reading.sql','utf8'));
 const copies=(await db.query('select payload from public.personal_repertoires')).rows;assert.equal(copies.length,2);for(const copy of copies)assert.deepEqual(copy.payload,{sets:previous.sets,activeSet:'legacy-set'});
 const shared=(await db.query('select payload from public.project_documents')).rows[0].payload;assert.deepEqual(shared.songs,[song]);assert.deepEqual(shared.order,[]);assert.equal(shared.activeSet,'default');
 }finally{await db.close();}
});
