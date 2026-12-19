begin;
create table public.personal_repertoires (
 user_id uuid not null references auth.users(id) on delete cascade,
 project_id uuid not null references public.projects(id) on delete cascade,
 payload jsonb not null,
 revision bigint not null default 0,
 updated_at timestamptz not null default now(),
 primary key(user_id,project_id),
 check(jsonb_typeof(payload->'sets')='array' and jsonb_typeof(payload->'activeSet')='string' and pg_column_size(payload)<1000000)
);
alter table public.personal_repertoires enable row level security;
revoke all on public.personal_repertoires from anon,authenticated;
grant select on public.personal_repertoires to authenticated;
grant all on public.personal_repertoires to service_role;
create policy own_repertoires on public.personal_repertoires for select to authenticated using(user_id=auth.uid() and public.project_role(project_id) is not null);
-- Preserve previous shows for every member before separating the shared song library.
insert into public.personal_repertoires(user_id,project_id,payload)
select m.user_id,m.project_id,jsonb_build_object('sets',d.payload->'sets','activeSet',d.payload->'activeSet')
from public.members m join public.project_documents d on d.project_id=m.project_id;
update public.project_documents set payload=payload||'{"sets":[{"id":"default","name":"Mi primer show","order":[]}],"activeSet":"default","order":[]}'::jsonb,revision=revision+1;
create function public.save_personal_repertoire(p_project uuid,p_expected bigint,p_payload jsonb) returns bigint language plpgsql security definer set search_path=public,pg_temp as $$
declare result bigint;previous integer:=0;limits jsonb;entry jsonb;all_ids text[]:='{}';
begin
 if auth.uid() is null or public.project_role(p_project) is null then raise exception 'No tenés acceso a este proyecto.';end if;
 if jsonb_typeof(p_payload->'sets') is distinct from 'array' or jsonb_typeof(p_payload->'activeSet') is distinct from 'string' or jsonb_array_length(p_payload->'sets') not between 1 and 100 then raise exception 'Listas personales inválidas.';end if;
 for entry in select value from jsonb_array_elements(p_payload->'sets') loop
  if jsonb_typeof(entry->'id') is distinct from 'string' or length(entry->>'id') not between 1 and 100 or entry->>'id'=any(all_ids) or jsonb_typeof(entry->'name') is distinct from 'string' or length(trim(entry->>'name')) not between 1 and 100 or jsonb_typeof(entry->'order') is distinct from 'array' or jsonb_array_length(entry->'order')>5000 then raise exception 'Lista personal inválida.';end if;
  if exists(select 1 from jsonb_array_elements(entry->'order') x where jsonb_typeof(x) is distinct from 'string') then raise exception 'Canciones de la lista inválidas.';end if;
  all_ids:=array_append(all_ids,entry->>'id');
 end loop;
 if not (p_payload->>'activeSet'=any(all_ids)) then raise exception 'La lista seleccionada no existe.';end if;
 perform id from public.projects where id=p_project for update;
 select jsonb_array_length(payload->'sets') into previous from public.personal_repertoires where project_id=p_project and user_id=auth.uid();
 limits:=public.project_plan_limits(p_project);
 if limits is not null and jsonb_array_length(p_payload->'sets')>(limits->>'sets')::integer and jsonb_array_length(p_payload->'sets')>coalesce(previous,0) then raise exception 'Tu plan no permite agregar más listas de shows.';end if;
 insert into public.personal_repertoires(user_id,project_id,payload,revision) values(auth.uid(),p_project,jsonb_build_object('sets',p_payload->'sets','activeSet',p_payload->'activeSet'),1)
 on conflict(user_id,project_id) do update set payload=excluded.payload,revision=personal_repertoires.revision+1,updated_at=now() where personal_repertoires.revision=p_expected returning revision into result;
 if p_expected<>0 and result=1 or result is null then raise exception 'Tus listas cambiaron en otro dispositivo. Exportá tu copia antes de recuperar la nube.' using errcode='40001';end if;
 return result;
end;$$;
revoke all on function public.save_personal_repertoire(uuid,bigint,jsonb) from public;
grant execute on function public.save_personal_repertoire(uuid,bigint,jsonb) to authenticated;
alter table public.shares add column scope text not null default 'link' check(scope in ('link','band'));
alter table public.shares add column created_by uuid references auth.users(id) on delete set null default auth.uid();
drop policy share_owner_read on public.shares;
create policy share_member_read on public.shares for select to authenticated using(public.project_role(project_id)='owner' or scope='band' and public.project_role(project_id) is not null);
drop policy share_owner_revoke on public.shares;
create policy share_manage_revoke on public.shares for update to authenticated using(public.project_role(project_id)='owner' or scope='band' and created_by=auth.uid() and public.project_role(project_id) in ('owner','editor')) with check(public.project_role(project_id)='owner' or scope='band' and created_by=auth.uid() and public.project_role(project_id) in ('owner','editor'));
create or replace function public.read_share(p_token uuid) returns jsonb language sql stable security definer set search_path=public,pg_temp as $$select payload from public.shares where token=p_token and enabled and scope='link';$$;
create function public.publish_band_setlist(p_project uuid,p_name text,p_payload jsonb) returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare result uuid;limits jsonb;
begin
 if public.project_role(p_project) is null or public.project_role(p_project) not in ('owner','editor') or not exists(select 1 from public.projects where id=p_project and kind='band') then raise exception 'Solo el responsable o un editor de la banda puede compartir una lista.';end if;
 limits:=public.project_plan_limits(p_project);if limits is not null and (limits->>'members')::integer<2 then raise exception 'Compartir listas con integrantes requiere un plan Banda o Banda XL.';end if;
 if length(trim(p_name)) not between 1 and 100 or jsonb_typeof(p_payload->'songs') is distinct from 'array' or jsonb_array_length(p_payload->'songs')>5000 then raise exception 'Lista inválida.';end if;
 insert into public.shares(project_id,name,payload,scope,created_by) values(p_project,trim(p_name),jsonb_build_object('name',trim(p_name),'songs',p_payload->'songs'),'band',auth.uid()) returning id into result;
 return result;
end;$$;
revoke all on function public.publish_band_setlist(uuid,text,jsonb) from public;
grant execute on function public.publish_band_setlist(uuid,text,jsonb) to authenticated;
create table public.song_search_limits(user_id uuid primary key references auth.users(id) on delete cascade,window_start timestamptz not null default now(),requests integer not null default 0);
alter table public.song_search_limits enable row level security;
revoke all on public.song_search_limits from anon,authenticated;
grant all on public.song_search_limits to service_role;
create function public.consume_song_search() returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
declare count_now integer;
begin
 if auth.uid() is null then return false;end if;
 insert into public.song_search_limits(user_id,requests) values(auth.uid(),1) on conflict(user_id) do update set window_start=case when song_search_limits.window_start<now()-interval '1 minute' then now() else song_search_limits.window_start end,requests=case when song_search_limits.window_start<now()-interval '1 minute' then 1 else song_search_limits.requests+1 end returning requests into count_now;
 return count_now<=12;
end;$$;
revoke all on function public.consume_song_search() from public;
grant execute on function public.consume_song_search() to authenticated;
commit;
