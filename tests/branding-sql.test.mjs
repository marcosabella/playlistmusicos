import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';

test('logos: acceso privado por cuenta/proyecto, revisiones, borrado y cascadas',async()=>{
 const db=new PGlite();try{
  await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.uid',true),'')::uuid$$;grant usage on schema auth to public;grant execute on function auth.uid() to public;`);
  for(const file of ['202610310001_initial.sql','202612160003_project_branding.sql'])await db.exec(await readFile('supabase/migrations/'+file,'utf8'));
  const A='10000000-0000-4000-8000-000000000001',B='10000000-0000-4000-8000-000000000002';
  for(const id of [A,B])await db.query('insert into auth.users values($1,$2,now())',[id,id+'@example.test']);
  const as=async id=>{await db.exec('reset role');await db.query("select set_config('test.uid',$1,false)",[id]);await db.exec('set role authenticated');};
  await as(A);const project=(await db.query("select public.create_project('Banda','band') id")).rows[0].id;
  const source='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=';
  const save=(revision,display='logo',image=source)=>db.query('select public.save_project_branding($1,$2,$3,$4,true) revision',[project,revision,display,image]);
  assert.equal((await save(0)).rows[0].revision,1);
  await assert.rejects(save(0),/otro dispositivo/);
  assert.equal((await db.query('select source_base64 from public.project_branding')).rows[0].source_base64,source);
  await assert.rejects(db.query("update public.project_branding set display='name'"),/permission denied/);
  await assert.rejects(save(1,'invalid'),/check constraint/);
  await assert.rejects(save(1,'logo','invalid'),/check constraint/);
  await assert.rejects(save(1,'logo','iVBORw0KGgo'+'A'.repeat(3000000)),/check constraint/);
  await assert.rejects(save(1,'logo',null),/check constraint/);
  assert.equal((await save(1,'name',null)).rows[0].revision,2);
  assert.equal((await db.query('select source_base64 from public.project_branding')).rows[0].source_base64,null);
  await as(B);assert.equal((await db.query('select * from public.project_branding')).rows.length,0);await assert.rejects(save(0),/acceso/);
  await db.exec('reset role');await db.query("insert into public.members(project_id,user_id,role) values($1,$2,'viewer')",[project,B]);
  await as(B);assert.equal((await save(0)).rows[0].revision,1);assert.equal((await db.query('select * from public.project_branding')).rows.length,1);
  await as(A);assert.equal((await db.query('select revision from public.project_branding')).rows[0].revision,2);
  await db.exec('reset role');await db.query('delete from auth.users where id=$1',[B]);assert.equal((await db.query('select * from public.project_branding')).rows.length,1);
  await db.query('delete from public.projects where id=$1',[project]);assert.equal((await db.query('select * from public.project_branding')).rows.length,0);
 }finally{await db.close();}
});
