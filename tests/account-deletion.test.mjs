import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
test('eliminar cuenta propia: confirmación, cascadas, privacidad y bandas ajenas conservadas',async()=>{
 const db=new PGlite();try{
  await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.uid',true),'')::uuid$$;grant usage on schema auth to public;grant execute on function auth.uid() to public;`);
  for(const file of (await readdir('supabase/migrations')).filter(file=>file.endsWith('.sql')).sort())await db.exec(await readFile('supabase/migrations/'+file,'utf8'));
  const A='10000000-0000-4000-8000-000000000091',B='10000000-0000-4000-8000-000000000092',C='10000000-0000-4000-8000-000000000093';
  for(const [id,email] of [[A,'a@example.test'],[B,'b@example.test'],[C,'c@example.test']])await db.query('insert into auth.users values($1,$2,now())',[id,email]);
  const as=async(id,role='authenticated')=>{await db.exec('reset role');await db.query("select set_config('test.uid',$1,false)",[id]);await db.exec('set role '+role);};
  const scalar=async(sql,args=[])=>Object.values((await db.query(sql,args)).rows[0])[0];
  await as(A);await db.query("insert into public.profiles values($1,'Responsable A')",[A]);const own=await scalar("select public.create_project('Banda propia A','band')");await db.query("select public.add_band_member($1,'b@example.test','viewer')",[own]);
  await db.query("select public.save_personal_repertoire($1,0,$2)",[own,{sets:[{id:'a',name:'Privada A',order:[]}],activeSet:'a'}]);
  await as(B);const other=await scalar("select public.create_project('Banda propia B','band')");await db.query("select public.add_band_member($1,'a@example.test','editor')",[other]);await db.query("select public.add_band_member($1,'c@example.test','viewer')",[other]);
  await as(A);await db.query("select public.publish_band_setlist($1,'Publicada por A',$2)",[other,{songs:[]}]);await db.query("insert into public.account_deletion_requests(user_id) values($1)",[A]);
  await db.exec('reset role');for(const [token,user,project] of [['token-a',A,own],['token-b',B,other]])await db.query("insert into public.play_purchases(purchase_token,user_id,project_id,product_id,plan,status,expires_at) values($1,$2,$3,'test','band','test',now()+interval '1 day')",[token,user,project]);
  await as('','anon');await assert.rejects(db.query("select public.delete_my_account('a@example.test','ELIMINAR')"),/permission denied/);
  await as(A);await assert.rejects(db.query("select public.delete_my_account('b@example.test','ELIMINAR')"),/Confirmá/);await assert.rejects(db.query("select public.delete_my_account('a@example.test','NO')"),/Confirmá/);
  assert.equal((await db.query('select id from public.projects')).rows.length,2);
  assert.deepEqual(await scalar("select public.delete_my_account('a@example.test','ELIMINAR')"),{deleted:true});
  await assert.rejects(db.query("select public.delete_my_account('a@example.test','ELIMINAR')"),/Confirmá/);
  await db.exec('reset role');assert.equal(await scalar('select count(*) from auth.users'),2);assert.equal(await scalar('select count(*) from public.projects'),1);assert.equal(await scalar('select id from public.projects'),other);
  for(const table of ['profiles','personal_repertoires','account_deletion_requests'])assert.equal(await scalar('select count(*) from public.'+table),0);
  assert.equal(await scalar('select count(*) from public.shares where created_by=$1',[A]),0);assert.equal(await scalar('select count(*) from public.band_access where user_id=$1 or email=$2',[A,'a@example.test']),0);
  assert.deepEqual((await db.query('select purchase_token from public.play_purchases')).rows,[{purchase_token:'token-b'}]);
  await as(C);assert.equal(await scalar('select public.project_role($1)',[other]),'viewer');assert.equal((await db.query('select * from public.project_documents')).rows.length,1);
  await db.exec('reset role');await db.query('delete from auth.users where id=$1',[B]);assert.equal(await scalar('select count(*) from public.projects'),0);assert.equal(await scalar('select count(*) from auth.users'),1);assert.equal(await scalar('select count(*) from public.play_purchases'),0);
 }finally{await db.close();}
});
