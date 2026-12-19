import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
test('eliminar banda: solo propietario, nombre confirmado, cascada aislada y comprobantes conservados',async()=>{
 const db=new PGlite();try{
 await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.uid',true),'')::uuid$$;grant usage on schema auth to public;grant execute on function auth.uid() to public;`);
 for(const file of ['202610310001_initial.sql','202610310002_band_email_access.sql','202612150001_mobile_memberships.sql','202612150002_delete_project.sql'])await db.exec(await readFile('supabase/migrations/'+file,'utf8'));
 const A='10000000-0000-4000-8000-000000000001',B='10000000-0000-4000-8000-000000000002';for(const id of [A,B])await db.query('insert into auth.users values($1,$2,now())',[id,id+'@example.com']);
 const as=async id=>{await db.exec('reset role');await db.query("select set_config('test.uid',$1,false)",[id]);await db.exec('set role authenticated');};
 await as(A);const project=(await db.query("select public.create_project('Banda A','band') id")).rows[0].id;const other=(await db.query("select public.create_project('Solista B','solo') id")).rows[0].id;
 await db.query("select public.add_band_member($1,$2,'editor')",[project,B+'@example.com']);
 await db.exec('reset role');await db.query("insert into public.shares(project_id,name,payload) values($1,'Show','{}')",[project]);await db.query("insert into public.play_purchases(purchase_token,user_id,project_id,product_id,plan,status,expires_at) values('token-prueba',$1,$2,'banda','band','SUBSCRIPTION_STATE_CANCELED',now())",[A,project]);
 await as(B);await assert.rejects(db.query('select public.delete_project($1,$2)',[project,'Banda A']),/propietario/);
 await as(A);await assert.rejects(db.query('select public.delete_project($1,$2)',[project,'Otro nombre']),/confirmación/);await assert.rejects(db.query('delete from public.projects where id=$1',[project]),/permission denied/);
 await db.query('select public.delete_project($1,$2)',[project,'Banda A']);await db.exec('reset role');
 for(const table of ['projects','project_documents','members','shares','band_access']){const column=table==='projects'?'id':'project_id';assert.equal((await db.query('select * from public.'+table+' where '+column+'=$1',[project])).rows.length,0);}
 assert.equal((await db.query('select * from public.project_documents where project_id=$1',[other])).rows.length,1);assert.equal((await db.query('select project_id from public.play_purchases')).rows[0].project_id,null);
 }finally{await db.close();}
});
