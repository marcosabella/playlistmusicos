begin;
-- Personal display choice per account and musical project, shared across devices.
-- The normalized PNG is small (at most 1024 x 512). Keep it in the same row
-- so the original, display choice and revision commit atomically and cascade
-- with account/project deletion, without orphaned Storage objects.
create table public.project_branding (
 user_id uuid not null references auth.users(id) on delete cascade,
 project_id uuid not null references public.projects(id) on delete cascade,
 display text not null check(display in ('name','logo')),
 source_base64 text,
 remove_white boolean not null,
 revision bigint not null check(revision>0),
 updated_at timestamptz not null default now(),
 primary key(user_id,project_id),
 check(source_base64 is null or (length(source_base64) between 32 and 3000000 and source_base64 ~ '^iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$')),
 check(display<>'logo' or source_base64 is not null)
);
alter table public.project_branding enable row level security;
revoke all on public.project_branding from anon,authenticated;
grant select on public.project_branding to authenticated;
grant all on public.project_branding to service_role;
create policy own_branding on public.project_branding for select to authenticated
 using(user_id=auth.uid() and public.project_role(project_id) is not null);

create function public.save_project_branding(p_project uuid,p_expected bigint,p_display text,p_source_base64 text,p_remove_white boolean)
returns bigint language plpgsql security definer set search_path=public,pg_temp as $$
declare current_revision bigint; result bigint;
begin
 if auth.uid() is null or public.project_role(p_project) is null then raise exception 'No tenés acceso a este proyecto.';end if;
 if p_expected is null or p_expected<0 then raise exception 'Revisión inválida.';end if;
 -- Serialize the initial insert as well as concurrent updates.
 perform id from public.projects where id=p_project for update;
 select revision into current_revision from public.project_branding where user_id=auth.uid() and project_id=p_project;
 if coalesce(current_revision,0)<>p_expected then raise exception 'El logo cambió en otro dispositivo.' using errcode='40001';end if;
 insert into public.project_branding(user_id,project_id,display,source_base64,remove_white,revision)
 values(auth.uid(),p_project,p_display,p_source_base64,p_remove_white,p_expected+1)
 on conflict(user_id,project_id) do update set display=excluded.display,source_base64=excluded.source_base64,
 remove_white=excluded.remove_white,revision=excluded.revision,updated_at=now()
 returning revision into result;
 return result;
end;$$;
revoke all on function public.save_project_branding(uuid,bigint,text,text,boolean) from public;
grant execute on function public.save_project_branding(uuid,bigint,text,text,boolean) to authenticated;
commit;
