import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
test('membresías: integrantes consultan, clientes no activan ni leen tokens; eliminación solo de cuenta propia',async()=>{
 const db=new PGlite();try{
 await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.uid',true),'')::uuid$$;grant usage on schema auth to public;grant execute on function auth.uid() to public;`);
 await db.exec(await readFile('supabase/migrations/202610310001_initial.sql','utf8'));await db.exec(await readFile('supabase/migrations/202612150001_mobile_memberships.sql','utf8'));
 const A='10000000-0000-4000-8000-000000000001',B='10000000-0000-4000-8000-000000000002';for(const id of [A,B])await db.query('insert into auth.users values($1,$2,now())',[id,id+'@example.com']);
 const as=async id=>{await db.exec('reset role');await db.query("select set_config('test.uid',$1,false)",[id]);await db.exec('set role authenticated');};
 await as(A);const project=(await db.query("select public.create_project('Banda','band') id")).rows[0].id;await db.exec('reset role');
 await db.query("insert into public.project_memberships values($1,'band','SUBSCRIPTION_STATE_ACTIVE',now()+interval '1 day',true,'hash',now())",[project]);
 await as(A);assert.equal((await db.query('select * from public.project_memberships')).rows.length,1);assert.equal((await db.query('select public.has_active_membership($1) active',[project])).rows[0].active,true);
 await assert.rejects(db.query('update public.project_memberships set active=true'),/permission denied/);await assert.rejects(db.query('select * from public.play_purchases'),/permission denied/);
 await db.query('insert into public.account_deletion_requests(user_id) values($1)',[A]);await assert.rejects(db.query('insert into public.account_deletion_requests(user_id) values($1)',[B]),/row-level security/);
 await as(B);assert.equal((await db.query('select * from public.project_memberships')).rows.length,0);assert.equal((await db.query('select * from public.account_deletion_requests')).rows.length,0);assert.equal((await db.query('select public.has_active_membership($1) active',[project])).rows[0].active,false);
 await db.exec('reset role');await db.query("insert into public.members(project_id,user_id,role) values($1,$2,'viewer')",[project,B]);await as(B);assert.equal((await db.query('select * from public.project_memberships')).rows.length,1);
 await db.exec('reset role');await db.query("update public.project_memberships set expires_at=now()-interval '1 hour' where project_id=$1",[project]);await as(B);assert.equal((await db.query('select public.has_active_membership($1) active',[project])).rows[0].active,false);
 }finally{await db.close();}
});
