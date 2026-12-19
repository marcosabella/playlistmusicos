import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
test('cupos activables: Gratis 10 canciones/1 lista/1 usuario, Banda 6 y XL 15 con responsable incluido',async()=>{
 const db=new PGlite();try{
 await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.uid',true),'')::uuid$$;grant usage on schema auth to public;grant execute on function auth.uid() to public;`);
 for(const file of (await readdir('supabase/migrations')).filter(f=>f.endsWith('.sql')).sort())await db.exec(await readFile('supabase/migrations/'+file,'utf8'));
 const owner='10000000-0000-4000-8000-000000000001';await db.query("insert into auth.users values($1,'owner@example.com',now())",[owner]);
 const asOwner=async()=>{await db.exec('reset role');await db.query("select set_config('test.uid',$1,false)",[owner]);await db.exec('set role authenticated');};await asOwner();const project=(await db.query("select public.create_project('Banda','band') id")).rows[0].id;
 const doc=(songs,sets)=>({songs:Array.from({length:songs},(_,n)=>({id:'s'+n,title:'Canción '+n,artist:'',lyrics:'Letra'})),order:[],sets:Array.from({length:sets},(_,n)=>({id:'set'+n,name:'Show '+n,order:[]})),activeSet:'set0'});
 let revision=0;const save=async payload=>{const result=await db.query('select public.save_document($1,$2,$3) revision',[project,revision,payload]);revision=Number(result.rows[0].revision);};
 await save(doc(12,2));await db.exec('reset role;update public.subscription_settings set enforce_limits=true;');await asOwner();await assert.rejects(db.query('update public.subscription_settings set enforce_limits=false'),/permission denied/);
 await save(doc(12,2));await assert.rejects(save(doc(13,2)),/canciones/);await assert.rejects(save(doc(12,3)),/listas/);await save(doc(10,1));await assert.rejects(save(doc(11,1)),/canciones/);await assert.rejects(db.query("select public.add_band_member($1,'first@example.com','viewer')",[project]),/límite/);
 await db.exec('reset role');await db.query("insert into public.project_memberships values($1,'personal','SUBSCRIPTION_STATE_ACTIVE',now()+interval '1 year',true,'hash',now())",[project]);await asOwner();await save(doc(20,3));await assert.rejects(db.query("select public.add_band_member($1,'first@example.com','viewer')",[project]),/límite/);
 await db.exec("reset role;update public.project_memberships set plan='band';");await asOwner();for(let n=1;n<=5;n++)await db.query("select public.add_band_member($1,$2,'viewer')",[project,'member'+n+'@example.com']);await assert.rejects(db.query("select public.add_band_member($1,'member6@example.com','viewer')",[project]),/límite/);
 await db.query("select public.set_band_member_access($1,'member1@example.com',false)",[project]);await db.query("select public.add_band_member($1,'member6@example.com','viewer')",[project]);await assert.rejects(db.query("select public.set_band_member_access($1,'member1@example.com',true)",[project]),/límite/);
 await db.exec("reset role;update public.project_memberships set plan='band-xl';");await asOwner();for(let n=7;n<=15;n++)await db.query("select public.add_band_member($1,$2,'viewer')",[project,'member'+n+'@example.com']);await assert.rejects(db.query("select public.add_band_member($1,'member16@example.com','viewer')",[project]),/límite/);
 }finally{await db.close();}
});
