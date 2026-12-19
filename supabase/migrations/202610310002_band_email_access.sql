begin;

-- An owner authorizes an email once. The verified account receives membership
-- without an email message, invitation link, or acceptance screen.
create table public.band_access (
 project_id uuid not null references public.projects on delete cascade,
 email text not null check(email=lower(trim(email)) and length(email)<=320),
 role text not null check(role in ('editor','viewer')),
 enabled boolean not null default true,
 user_id uuid references auth.users on delete set null,
 created_at timestamptz not null default now(),
 primary key(project_id,email), unique(project_id,user_id)
);
create index band_access_email on public.band_access(email);
alter table public.band_access enable row level security;
create policy band_access_owner_read on public.band_access for select to authenticated
 using(public.project_role(project_id)='owner');
revoke all on public.band_access from anon,authenticated;
grant select on public.band_access to authenticated;

create function public.add_band_member(p_project uuid,p_email text,p_role text) returns void
language plpgsql security definer set search_path=public,pg_temp as $$
declare normalized text:=lower(trim(p_email)); target uuid;begin
 if public.project_role(p_project) is distinct from 'owner' then raise exception 'Solo el propietario puede agregar integrantes.';end if;
 if (select kind from public.projects where id=p_project) is distinct from 'band' then raise exception 'Los integrantes se agregan a un proyecto de banda.';end if;
 if normalized is null or length(normalized)>320 or normalized !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' or p_role is null or p_role not in ('editor','viewer') then raise exception 'Correo o permiso inválido.';end if;
 if exists(select 1 from auth.users where id=auth.uid() and lower(trim(email))=normalized) then raise exception 'El propietario ya pertenece a la banda.';end if;
 select case when count(*)=1 then min(id::text)::uuid end into target from auth.users where lower(trim(email))=normalized and email_confirmed_at is not null;
 insert into public.band_access(project_id,email,role,user_id) values(p_project,normalized,p_role,target)
 on conflict(project_id,email) do nothing;
 if not found then raise exception 'Este correo ya está agregado. Podés cambiar su permiso o reactivar el acceso.';end if;
 if target is not null then
  insert into public.members(project_id,user_id,role,label) values(p_project,target,p_role,coalesce((select display_name from public.profiles where user_id=target),normalized))
  on conflict(project_id,user_id) do update set role=excluded.role where members.role<>'owner';
 end if;
 delete from public.invitations where project_id=p_project and lower(trim(email))=normalized;
end;$$;

create function public.claim_band_memberships() returns integer
language plpgsql security definer set search_path=public,pg_temp as $$
declare verified_email text; entry public.band_access; added integer:=0;begin
 select lower(trim(email)) into verified_email from auth.users where id=auth.uid() and email_confirmed_at is not null;
 if verified_email is null then raise exception 'Ingresá con una cuenta de Google verificada.';end if;
 for entry in select * from public.band_access where email=verified_email and enabled and (user_id is null or user_id=auth.uid()) for update loop
  -- Row locks serialize login with pause/remove so a revoked grant cannot reappear.
  update public.band_access set user_id=auth.uid() where project_id=entry.project_id and email=entry.email;
  insert into public.members(project_id,user_id,role,label) values(entry.project_id,auth.uid(),entry.role,coalesce((select display_name from public.profiles where user_id=auth.uid()),verified_email))
  on conflict(project_id,user_id) do update set role=excluded.role where members.role<>'owner';
  added:=added+1;
 end loop;
 return added;
end;$$;

create function public.set_band_member_access(p_project uuid,p_email text,p_enabled boolean) returns void
language plpgsql security definer set search_path=public,pg_temp as $$
declare entry public.band_access;begin
 if public.project_role(p_project) is distinct from 'owner' then raise exception 'Solo el propietario puede administrar accesos.';end if;
 if p_enabled is null then raise exception 'Estado inválido.';end if;
 select * into entry from public.band_access where project_id=p_project and email=lower(trim(p_email)) for update;
 if entry.project_id is null then raise exception 'No existe este integrante.';end if;
 update public.band_access set enabled=p_enabled where project_id=p_project and email=entry.email;
 if p_enabled and entry.user_id is not null then
  insert into public.members(project_id,user_id,role,label) values(p_project,entry.user_id,entry.role,coalesce((select display_name from public.profiles where user_id=entry.user_id),entry.email))
  on conflict(project_id,user_id) do update set role=excluded.role where members.role<>'owner';
 elsif not p_enabled then
  delete from public.members where project_id=p_project and user_id=entry.user_id and role<>'owner';
 end if;
 delete from public.invitations where project_id=p_project and lower(trim(email))=entry.email;
end;$$;

create function public.set_band_member_role(p_project uuid,p_email text,p_role text) returns void
language plpgsql security definer set search_path=public,pg_temp as $$
declare entry public.band_access;begin
 if public.project_role(p_project) is distinct from 'owner' then raise exception 'Solo el propietario puede cambiar permisos.';end if;
 if p_role is null or p_role not in ('editor','viewer') then raise exception 'Permiso inválido.';end if;
 select * into entry from public.band_access where project_id=p_project and email=lower(trim(p_email)) for update;
 if entry.project_id is null then raise exception 'No existe este integrante.';end if;
 update public.band_access set role=p_role where project_id=p_project and email=entry.email;
 update public.members set role=p_role where project_id=p_project and user_id=entry.user_id and role<>'owner';
end;$$;

create function public.delete_band_member(p_project uuid,p_email text) returns void
language plpgsql security definer set search_path=public,pg_temp as $$
declare entry public.band_access;begin
 if public.project_role(p_project) is distinct from 'owner' then raise exception 'Solo el propietario puede eliminar integrantes.';end if;
 delete from public.band_access where project_id=p_project and email=lower(trim(p_email)) returning * into entry;
 if entry.project_id is null then raise exception 'No existe este integrante.';end if;
 delete from public.members where project_id=p_project and user_id=entry.user_id and role<>'owner';
 delete from public.invitations where project_id=p_project and lower(trim(email))=entry.email;
end;$$;

-- Migrate previously accepted invitations/members and pending invitations for
-- bands, retaining existing memberships and permissions. Pending grants no
-- longer expire: the owner pauses or removes them explicitly.
insert into public.band_access(project_id,email,role,user_id)
select m.project_id,lower(trim(u.email)),m.role,m.user_id
from public.members m join public.projects p on p.id=m.project_id join auth.users u on u.id=m.user_id
where p.kind='band' and m.role<>'owner' and u.email is not null
on conflict do nothing;
insert into public.band_access(project_id,email,role)
select distinct on(i.project_id,lower(trim(i.email))) i.project_id,lower(trim(i.email)),i.role
from public.invitations i join public.projects p on p.id=i.project_id
where p.kind='band' and i.accepted_at is null and i.expires_at>now()
and not exists(select 1 from auth.users u where u.id=p.owner_id and lower(trim(u.email))=lower(trim(i.email)))
order by i.project_id,lower(trim(i.email)),i.created_at desc,i.id desc
on conflict do nothing;
delete from public.invitations i using public.projects p where i.project_id=p.id and p.kind='band';

-- Keep old RPC callers consistent with email authorizations.
create or replace function public.set_member_role(p_project uuid,p_user uuid,p_role text) returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if public.project_role(p_project) is distinct from 'owner' or p_role is null or p_role not in ('editor','viewer') then raise exception 'Permiso insuficiente o rol inválido.';end if;
 if not exists(select 1 from public.members where project_id=p_project and user_id=p_user and role<>'owner') then raise exception 'No se puede modificar este integrante.';end if;
 perform 1 from public.band_access where project_id=p_project and user_id=p_user for update;
 update public.band_access set role=p_role where project_id=p_project and user_id=p_user;
 update public.members set role=p_role where project_id=p_project and user_id=p_user and role<>'owner';
end;$$;
create or replace function public.remove_member(p_project uuid,p_user uuid) returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if public.project_role(p_project) is distinct from 'owner' then raise exception 'Solo el propietario puede quitar integrantes.';end if;
 if exists(select 1 from public.members where project_id=p_project and user_id=p_user and role='owner') then raise exception 'No se puede eliminar al propietario.';end if;
 delete from public.band_access where project_id=p_project and user_id=p_user;
 delete from public.members where project_id=p_project and user_id=p_user and role<>'owner';
 delete from public.invitations where project_id=p_project and lower(trim(email))=(select lower(trim(email)) from auth.users where id=p_user);
end;$$;

-- The legacy invitation API cannot create new band links or bypass a pause.
create or replace function public.invite_member(p_project uuid,p_email text,p_role text) returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare result uuid;begin
 if public.project_role(p_project) is distinct from 'owner' then raise exception 'Solo el propietario puede invitar.';end if;
 if (select kind from public.projects where id=p_project)='band' then raise exception 'Agregá al integrante por su correo de Google, sin enlace.';end if;
 if p_email is null or length(p_email)>320 or trim(p_email) !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' or p_role is null or p_role not in ('editor','viewer') then raise exception 'Correo o permiso inválido.';end if;
 insert into public.invitations(project_id,email,role) values(p_project,lower(trim(p_email)),p_role) returning token into result;return result;
end;$$;

revoke all on function public.add_band_member(uuid,text,text),public.claim_band_memberships(),public.set_band_member_access(uuid,text,boolean),public.set_band_member_role(uuid,text,text),public.delete_band_member(uuid,text) from public;
grant execute on function public.add_band_member(uuid,text,text),public.claim_band_memberships(),public.set_band_member_access(uuid,text,boolean),public.set_band_member_role(uuid,text,text),public.delete_band_member(uuid,text) to authenticated;
commit;
