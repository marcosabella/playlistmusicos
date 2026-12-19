import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
test('PostgreSQL: RLS, invitaciones, roles, conflictos y enlaces revocables',async()=>{
 const db=new PGlite();
 try{
 await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.uid',true),'')::uuid$$;grant usage on schema auth to public;grant execute on function auth.uid() to public;`);
 await db.exec(await readFile('supabase/migrations/202610310001_initial.sql','utf8'));
 const A='10000000-0000-4000-8000-000000000001',B='10000000-0000-4000-8000-000000000002',C='10000000-0000-4000-8000-000000000003';
 for(const [id,email] of [[A,'a@example.com'],[B,'b@example.com'],[C,'c@example.com']])await db.query('insert into auth.users values($1,$2,now())',[id,email]);
 async function as(id,role='authenticated'){await db.exec('reset role');await db.query("select set_config('test.uid',$1,false)",[id]);await db.exec('set role '+role);}
 async function scalar(sql,args=[]){return Object.values((await db.query(sql,args)).rows[0])[0];}
 await as(A);await db.query('insert into public.profiles values($1,$2)',[A,'Banda A']);
 const project=await scalar("select public.create_project('Banda A','band')");
 assert.equal((await db.query('select * from public.project_documents')).rows.length,1);
 const payload=(await db.query('select payload from public.project_documents')).rows[0].payload;
 const song={id:'one',title:'Pública',artist:'Banda A',lyrics:'Letra de prueba'};payload.songs=[song];payload.order=['one'];payload.sets[0].order=['one'];
 assert.equal(await scalar('select public.save_document($1,0,$2)',[project,payload]),1);
 await assert.rejects(db.query('select public.save_document($1,0,$2)',[project,payload]),/otro dispositivo/);
 const invite=await scalar("select public.invite_member($1,'b@example.com','viewer')",[project]);
 await as(C);assert.equal((await db.query('select * from public.projects')).rows.length,0);
 assert.equal((await db.query('select * from public.project_documents')).rows.length,0);
 await assert.rejects(db.query('select public.accept_invitation($1)',[invite]),/otro correo/);
 await as(B);assert.equal(await scalar('select public.accept_invitation($1)',[invite]),project);
 assert.equal((await db.query('select * from public.project_documents')).rows.length,1);
 await assert.rejects(db.query('select public.save_document($1,1,$2)',[project,payload]),/permiso/);
 await assert.rejects(db.query("select public.invite_member($1,'c@example.com','editor')",[project]),/propietario/);
 await assert.rejects(db.query("update public.members set role='owner' where user_id=$1",[B]),/permission denied/);
 await as(A);await db.query("select public.set_member_role($1,$2,'editor')",[project,B]);
 await as(B);assert.equal(await scalar('select public.save_document($1,1,$2)',[project,payload]),2);
 const token=await scalar('select public.create_share($1,$2,$3)',[project,'Show',{name:'Show',songs:[song]}]);
 await as('','anon');assert.equal((await scalar('select public.read_share($1)',[token])).songs[0].title,'Pública');
 await assert.rejects(db.query('select * from public.project_documents'),/permission denied/);
 await assert.rejects(db.query('select * from public.shares'),/permission denied/);
 await as(A);await db.exec('update public.shares set enabled=false');
 await db.query('select public.remove_member($1,$2)',[project,B]);
 await assert.rejects(db.query("select public.set_member_role($1,$2,'viewer')",[project,A]),/modificar/);
 const expired=await scalar("select public.invite_member($1,'c@example.com','editor')",[project]);
 await db.exec('reset role');await db.query("update public.invitations set expires_at=now()-interval '1 day' where token=$1",[expired]);
 await as(C);await assert.rejects(db.query('select public.accept_invitation($1)',[expired]),/vencida/);
 await as(B);assert.equal((await db.query('select * from public.project_documents')).rows.length,0);
 await assert.rejects(db.query('select public.save_document($1,2,$2)',[project,payload]),/permiso/);
 await as('','anon');assert.equal(await scalar('select public.read_share($1)',[token]),null);
 }finally{await db.close();}
});
