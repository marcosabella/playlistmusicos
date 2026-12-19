import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
const A='20000000-0000-4000-8000-000000000001',B='20000000-0000-4000-8000-000000000002',C='20000000-0000-4000-8000-000000000003',U='20000000-0000-4000-8000-000000000004',F='20000000-0000-4000-8000-000000000005';
async function setup(){
 const db=new PGlite();
 await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.uid',true),'')::uuid$$;grant usage on schema auth to public;grant execute on function auth.uid() to public;`);
 await db.exec(await readFile('supabase/migrations/202610310001_initial.sql','utf8'));
 for(const [id,email] of [[A,'owner@example.com'],[B,'member@example.com'],[C,'other@example.com']])await db.query('insert into auth.users values($1,$2,now())',[id,email]);
 await db.query('insert into auth.users values($1,$2,null)',[U,'unverified@example.com']);
 const as=async(id,role='authenticated')=>{await db.exec('reset role');await db.query("select set_config('test.uid',$1,false)",[id]);await db.exec('set role '+role);};
 const scalar=async(sql,args=[])=>Object.values((await db.query(sql,args)).rows[0])[0];
 await as(A);const project=await scalar("select public.create_project('Banda de prueba','band')");
 return {db,as,scalar,project};
}
test('banda por correo: alta automática, permisos, pausa, reactivación y eliminación',async()=>{
 const {db,as,scalar,project}=await setup();try{
 await db.exec('reset role');await db.exec(await readFile('supabase/migrations/202610310002_band_email_access.sql','utf8'));
 await as(A);await db.query("select public.add_band_member($1,'  MEMBER@EXAMPLE.COM  ','viewer')",[project]);
 assert.equal((await db.query('select email from public.band_access')).rows[0].email,'member@example.com');
 await assert.rejects(db.query("select public.add_band_member($1,'owner@example.com','editor')",[project]),/propietario/);
 await assert.rejects(db.query("select public.add_band_member($1,'member@example.com','editor')",[project]),/ya está agregado/);
 for(const [email,role] of [[null,'editor'],['invalid','editor'],['x@example.com',null],['x@example.com','owner']])await assert.rejects(db.query('select public.add_band_member($1,$2,$3)',[project,email,role]),/inválido/);
 await assert.rejects(db.query("select public.invite_member($1,'other@example.com','editor')",[project]),/sin enlace/);
 await as(C);assert.equal(await scalar('select public.claim_band_memberships()'),0);assert.equal((await db.query('select * from public.projects')).rows.length,0);
 await as(B);assert.equal(await scalar('select public.claim_band_memberships()'),1);assert.equal(await scalar('select public.project_role($1)',[project]),'viewer');assert.equal((await db.query('select * from public.band_access')).rows.length,0);
 const payload=await scalar('select payload from public.project_documents');await assert.rejects(db.query('select public.save_document($1,0,$2)',[project,payload]),/permiso/);
 for(const [sql,args] of [["select public.add_band_member($1,'other@example.com','editor')",[project]],["select public.set_band_member_access($1,'member@example.com',false)",[project]],["select public.set_band_member_role($1,'member@example.com','editor')",[project]],["select public.delete_band_member($1,'member@example.com')",[project]]])await assert.rejects(db.query(sql,args),/propietario/);
 await assert.rejects(db.query("insert into public.band_access(project_id,email,role) values($1,'intruder@example.com','editor')",[project]),/permission denied/);
 await as(A);await db.query("select public.set_band_member_role($1,'member@example.com','editor')",[project]);
 await as(B);assert.equal(await scalar('select public.save_document($1,0,$2)',[project,payload]),1);
 await as(A);await db.query("select public.set_band_member_access($1,'member@example.com',false)",[project]);
 await as(B);assert.equal(await scalar('select public.claim_band_memberships()'),0);assert.equal(await scalar('select public.project_role($1)',[project]),null);assert.equal((await db.query('select * from public.project_documents')).rows.length,0);await assert.rejects(db.query('select public.save_document($1,1,$2)',[project,payload]),/permiso/);
 await as(A);assert.equal((await db.query('select enabled from public.band_access')).rows[0].enabled,false);await assert.rejects(db.query("select public.add_band_member($1,'member@example.com','editor')",[project]),/ya está agregado/);
 await db.query("select public.set_band_member_role($1,'member@example.com','viewer')",[project]);await db.query("select public.set_band_member_access($1,'member@example.com',true)",[project]);
 await as(B);await scalar('select public.claim_band_memberships()');assert.equal(await scalar('select public.project_role($1)',[project]),'viewer');
 await as(A);await db.query("select public.set_member_role($1,$2,'editor')",[project,B]);await as(B);await scalar('select public.claim_band_memberships()');assert.equal(await scalar('select public.project_role($1)',[project]),'editor');
 await as(A);await db.query("select public.delete_band_member($1,'member@example.com')",[project]);
 await as(B);assert.equal(await scalar('select public.claim_band_memberships()'),0);assert.equal(await scalar('select public.project_role($1)',[project]),null);
 await as(A);await db.query("select public.add_band_member($1,'member@example.com','viewer')",[project]);await db.query('select public.remove_member($1,$2)',[project,B]);await as(B);assert.equal(await scalar('select public.claim_band_memberships()'),0);
 await as(A);await assert.rejects(db.query("select public.delete_band_member($1,'owner@example.com')",[project]),/No existe/);await assert.rejects(db.query('select public.remove_member($1,$2)',[project,A]),/propietario/);assert.equal(await scalar('select public.project_role($1)',[project]),'owner');
 await as('','anon');await assert.rejects(db.query('select public.claim_band_memberships()'),/permission denied/);await assert.rejects(db.query('select * from public.band_access'),/permission denied/);
 }finally{await db.close();}
});
test('correos sin cuenta: no acceden sin verificar y la pausa sobrevive al primer ingreso',async()=>{
 const {db,as,scalar,project}=await setup();try{
 await db.exec('reset role');await db.exec(await readFile('supabase/migrations/202610310002_band_email_access.sql','utf8'));
 await as(A);await db.query("select public.add_band_member($1,'unverified@example.com','editor')",[project]);await db.query("select public.add_band_member($1,'future@example.com','viewer')",[project]);await db.query("select public.set_band_member_access($1,'future@example.com',false)",[project]);
 await as(U);await assert.rejects(db.query('select public.claim_band_memberships()'),/verificada/);assert.equal((await db.query('select * from public.projects')).rows.length,0);
 await db.exec('reset role');await db.query('update auth.users set email_confirmed_at=now() where id=$1',[U]);await db.query("insert into auth.users values($1,'future@example.com',now())",[F]);
 await as(U);assert.equal(await scalar('select public.claim_band_memberships()'),1);assert.equal(await scalar('select public.project_role($1)',[project]),'editor');
 await as(F);assert.equal(await scalar('select public.claim_band_memberships()'),0);
 await as(A);await db.query("select public.set_band_member_role($1,'future@example.com','editor')",[project]);await db.query("select public.set_band_member_access($1,'future@example.com',true)",[project]);
 await as(F);assert.equal(await scalar('select public.claim_band_memberships()'),1);assert.equal(await scalar('select public.project_role($1)',[project]),'editor');
 await as(A);await db.query("select public.add_band_member($1,'deleted@example.com','viewer')",[project]);await db.query("select public.delete_band_member($1,'deleted@example.com')",[project]);
 await db.exec('reset role');await db.query("update auth.users set email='deleted@example.com' where id=$1",[B]);await as(B);assert.equal(await scalar('select public.claim_band_memberships()'),0);
 await as(A);const solo=await scalar("select public.create_project('Solista','solo')");await assert.rejects(db.query("select public.add_band_member($1,'member@example.com','editor')",[solo]),/proyecto de banda/);
 }finally{await db.close();}
});
test('migración conserva integrantes e invitaciones pendientes de bandas sin dejar enlaces activos',async()=>{
 const {db,as,scalar,project}=await setup();try{
 const accepted=await scalar("select public.invite_member($1,'member@example.com','viewer')",[project]);await as(B);await db.query('select public.accept_invitation($1)',[accepted]);await as(A);
 const pending=await scalar("select public.invite_member($1,'other@example.com','editor')",[project]);
 await db.exec('reset role');await db.exec(await readFile('supabase/migrations/202610310002_band_email_access.sql','utf8'));await as(A);
 assert.deepEqual((await db.query('select email,role from public.band_access order by email')).rows,[{email:'member@example.com',role:'viewer'},{email:'other@example.com',role:'editor'}]);assert.equal((await db.query('select * from public.invitations')).rows.length,0);
 await db.query("select public.set_band_member_access($1,'member@example.com',false)",[project]);await as(B);assert.equal(await scalar('select public.claim_band_memberships()'),0);await assert.rejects(db.query('select public.accept_invitation($1)',[accepted]),/inválida/);
 await as(C);assert.equal(await scalar('select public.claim_band_memberships()'),1);assert.equal(await scalar('select public.project_role($1)',[project]),'editor');await assert.rejects(db.query('select public.accept_invitation($1)',[pending]),/inválida/);
 }finally{await db.close();}
});
