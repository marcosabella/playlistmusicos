begin;
create table public.profiles (
 user_id uuid primary key references auth.users on delete cascade,
 display_name text not null check(length(trim(display_name)) between 1 and 100)
);
create table public.projects (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users,
 name text not null check(length(trim(name)) between 1 and 100),
 kind text not null check(kind in ('solo','band')), created_at timestamptz not null default now()
);
create table public.members (
 project_id uuid not null references public.projects on delete cascade,
 user_id uuid not null references auth.users on delete cascade,
 role text not null check(role in ('owner','editor','viewer')), label text not null default '',
 primary key(project_id,user_id)
);
create index members_by_user on public.members(user_id);
create table public.project_documents (
 project_id uuid primary key references public.projects on delete cascade,
 payload jsonb not null, revision bigint not null default 0, updated_at timestamptz not null default now(),
 check(jsonb_typeof(payload)='object' and pg_column_size(payload)<12000000)
);
create table public.invitations (
 id uuid primary key default gen_random_uuid(), token uuid unique not null default gen_random_uuid(),
 project_id uuid not null references public.projects on delete cascade,
 email text not null check(length(email)<=320), role text not null check(role in ('editor','viewer')),
 created_at timestamptz not null default now(), expires_at timestamptz not null default now()+interval '7 days', accepted_at timestamptz
);
create table public.shares (
 id uuid primary key default gen_random_uuid(), token uuid unique not null default gen_random_uuid(),
 project_id uuid not null references public.projects on delete cascade,
 name text not null check(length(name) between 1 and 100), payload jsonb not null,
 enabled boolean not null default true, created_at timestamptz not null default now(),
 check(pg_column_size(payload)<12000000)
);
create index invitations_project on public.invitations(project_id);
create index shares_project on public.shares(project_id);
create function public.project_role(p_project uuid) returns text language sql stable security definer set search_path=public,pg_temp as $$
 select role from public.members where project_id=p_project and user_id=(select auth.uid());
$$;
revoke all on function public.project_role(uuid) from public;
grant execute on function public.project_role(uuid) to authenticated;

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.members enable row level security;
alter table public.project_documents enable row level security;
alter table public.invitations enable row level security;
alter table public.shares enable row level security;
create policy profile_self on public.profiles for all to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy project_read on public.projects for select to authenticated using(public.project_role(id) is not null);
create policy project_rename on public.projects for update to authenticated using(owner_id=(select auth.uid())) with check(owner_id=(select auth.uid()));
create policy member_read on public.members for select to authenticated using(public.project_role(project_id) is not null);
create policy document_read on public.project_documents for select to authenticated using(public.project_role(project_id) is not null);
create policy invitation_owner_read on public.invitations for select to authenticated using(public.project_role(project_id)='owner');
create policy invitation_owner_delete on public.invitations for delete to authenticated using(public.project_role(project_id)='owner');
create policy share_owner_read on public.shares for select to authenticated using(public.project_role(project_id)='owner');
create policy share_owner_revoke on public.shares for update to authenticated using(public.project_role(project_id)='owner') with check(public.project_role(project_id)='owner');
-- Explicit privileges: documents, membership and invitation creation go through checked RPCs.
revoke all on public.profiles,public.projects,public.members,public.project_documents,public.invitations,public.shares from anon,authenticated;
grant select,insert,update on public.profiles to authenticated;
grant select on public.projects,public.members,public.project_documents,public.invitations,public.shares to authenticated;
grant update(name) on public.projects to authenticated;
grant delete on public.invitations to authenticated;
grant update(enabled) on public.shares to authenticated;

create function public.create_project(p_name text,p_kind text) returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare result uuid;begin
 if auth.uid() is null then raise exception 'Ingresá con tu cuenta.';end if;
 insert into public.projects(owner_id,name,kind) values(auth.uid(),trim(p_name),p_kind) returning id into result;
 insert into public.members(project_id,user_id,role,label) values(result,auth.uid(),'owner',coalesce((select display_name from public.profiles where user_id=auth.uid()),'Propietario'));
 insert into public.project_documents(project_id,payload) values(result,'{"songs":[],"order":[],"sets":[{"id":"default","name":"Mi primer show","order":[]}],"activeSet":"default"}');
 return result;
end;$$;
create function public.save_document(p_project uuid,p_expected bigint,p_payload jsonb) returns bigint language plpgsql security definer set search_path=public,pg_temp as $$
declare result bigint;begin
 if public.project_role(p_project) is null or public.project_role(p_project) not in ('owner','editor') then raise exception 'No tenés permiso para editar.';end if;
 if jsonb_typeof(p_payload->'songs') is distinct from 'array' or jsonb_typeof(p_payload->'order') is distinct from 'array' or jsonb_typeof(p_payload->'sets') is distinct from 'array' or jsonb_typeof(p_payload->'activeSet') is distinct from 'string' then raise exception 'Repertorio inválido.';end if;
 update public.project_documents set payload=p_payload,revision=revision+1,updated_at=now() where project_id=p_project and revision=p_expected returning revision into result;
 if result is null then raise exception 'Hay cambios en otro dispositivo. Exportá tu copia local y cargá la versión de la nube antes de continuar.' using errcode='40001';end if;
 return result;
end;$$;
create function public.invite_member(p_project uuid,p_email text,p_role text) returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare result uuid;begin
 if public.project_role(p_project) is distinct from 'owner' then raise exception 'Solo el propietario puede invitar.';end if;
 if p_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' or p_role not in ('editor','viewer') then raise exception 'Correo o permiso inválido.';end if;
 insert into public.invitations(project_id,email,role) values(p_project,lower(trim(p_email)),p_role) returning token into result;return result;
end;$$;
create function public.accept_invitation(p_token uuid) returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare inv public.invitations; verified_email text;begin
 select lower(email) into verified_email from auth.users where id=auth.uid() and email_confirmed_at is not null;
 if verified_email is null then raise exception 'Ingresá con una cuenta de Google verificada.';end if;
 select * into inv from public.invitations where token=p_token and accepted_at is null and expires_at>now() for update;
 if inv.id is null or inv.email<>verified_email then raise exception 'Invitación inválida, vencida o destinada a otro correo.';end if;
 insert into public.members(project_id,user_id,role,label) values(inv.project_id,auth.uid(),inv.role,coalesce((select display_name from public.profiles where user_id=auth.uid()),verified_email)) on conflict do nothing;
 update public.invitations set accepted_at=now() where id=inv.id;return inv.project_id;
end;$$;
create function public.set_member_role(p_project uuid,p_user uuid,p_role text) returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if public.project_role(p_project) is distinct from 'owner' or p_role not in ('editor','viewer') then raise exception 'Permiso insuficiente o rol inválido.';end if;
 update public.members set role=p_role where project_id=p_project and user_id=p_user and role<>'owner';
 if not found then raise exception 'No se puede modificar este integrante.';end if;
end;$$;
create function public.remove_member(p_project uuid,p_user uuid) returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if public.project_role(p_project) is distinct from 'owner' then raise exception 'Solo el propietario puede quitar integrantes.';end if;
 delete from public.members where project_id=p_project and user_id=p_user and role<>'owner';
end;$$;
create function public.create_share(p_project uuid,p_name text,p_payload jsonb) returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare result uuid;begin
 if public.project_role(p_project) is null or public.project_role(p_project) not in ('owner','editor') then raise exception 'No tenés permiso para compartir.';end if;
 if jsonb_typeof(p_payload->'songs') is distinct from 'array' then raise exception 'Lista inválida.';end if;
 insert into public.shares(project_id,name,payload) values(p_project,p_name,jsonb_build_object('name',p_name,'songs',p_payload->'songs')) returning token into result;return result;
end;$$;
create function public.read_share(p_token uuid) returns jsonb language sql stable security definer set search_path=public,pg_temp as $$
 select payload from public.shares where token=p_token and enabled;
$$;
revoke all on function public.create_project(text,text),public.save_document(uuid,bigint,jsonb),public.invite_member(uuid,text,text),public.accept_invitation(uuid),public.set_member_role(uuid,uuid,text),public.remove_member(uuid,uuid),public.create_share(uuid,text,jsonb),public.read_share(uuid) from public;
grant execute on function public.create_project(text,text),public.save_document(uuid,bigint,jsonb),public.invite_member(uuid,text,text),public.accept_invitation(uuid),public.set_member_role(uuid,uuid,text),public.remove_member(uuid,uuid),public.create_share(uuid,text,jsonb) to authenticated;
grant execute on function public.read_share(uuid) to anon,authenticated;
commit;
