begin;
alter table public.play_purchases drop constraint play_purchases_plan_check;
alter table public.play_purchases add constraint play_purchases_plan_check check(plan in ('personal','band','band-xl'));
alter table public.project_memberships drop constraint project_memberships_plan_check;
alter table public.project_memberships add constraint project_memberships_plan_check check(plan in ('personal','band','band-xl'));
create table public.subscription_settings (
 singleton boolean primary key default true check(singleton),
 enforce_limits boolean not null default false
);
insert into public.subscription_settings values(true,false);
alter table public.subscription_settings enable row level security;
revoke all on public.subscription_settings from anon,authenticated;
grant all on public.subscription_settings to service_role;
create function public.project_plan_limits(p_project uuid) returns jsonb language plpgsql stable security definer set search_path=public,pg_temp as $$
declare plan_id text;
begin
 if not coalesce((select enforce_limits from public.subscription_settings where singleton),false) then return null;end if;
 select plan into plan_id from public.project_memberships where project_id=p_project and active and expires_at>now();
 return case plan_id
  when 'personal' then '{"members":1,"songs":5000,"sets":100}'::jsonb
  when 'band' then '{"members":6,"songs":5000,"sets":100}'::jsonb
  when 'band-xl' then '{"members":15,"songs":5000,"sets":100}'::jsonb
  else '{"members":1,"songs":10,"sets":1}'::jsonb end;
end;$$;
revoke all on function public.project_plan_limits(uuid) from public;
create function public.guard_project_document_plan() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare limits jsonb;old_songs integer:=0;old_sets integer:=0;
begin
 perform id from public.projects where id=new.project_id for update;
 limits:=public.project_plan_limits(new.project_id);if limits is null then return new;end if;
 if tg_op='UPDATE' then old_songs:=jsonb_array_length(old.payload->'songs');old_sets:=jsonb_array_length(old.payload->'sets');end if;
 if jsonb_array_length(new.payload->'songs')>(limits->>'songs')::integer and jsonb_array_length(new.payload->'songs')>old_songs then raise exception 'Tu plan no permite agregar más canciones.';end if;
 if jsonb_array_length(new.payload->'sets')>(limits->>'sets')::integer and jsonb_array_length(new.payload->'sets')>old_sets then raise exception 'Tu plan no permite agregar más listas de shows.';end if;
 return new;
end;$$;
revoke all on function public.guard_project_document_plan() from public;
create trigger project_document_plan before insert or update on public.project_documents for each row execute function public.guard_project_document_plan();
create function public.guard_band_seats() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare limits jsonb;occupied integer;
begin
 if not new.enabled then return new;end if;
 if tg_op='UPDATE' and old.enabled then return new;end if;
 perform id from public.projects where id=new.project_id for update;
 limits:=public.project_plan_limits(new.project_id);if limits is null then return new;end if;
 select count(*) into occupied from public.band_access where project_id=new.project_id and enabled and email<>new.email;
 if occupied+2>(limits->>'members')::integer then raise exception 'Se alcanzó el límite de integrantes de este plan (incluye al responsable).';end if;
 return new;
end;$$;
revoke all on function public.guard_band_seats() from public;
create trigger band_plan_seats before insert or update on public.band_access for each row execute function public.guard_band_seats();
create function public.guard_member_seats() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare limits jsonb;occupied integer;
begin
 perform id from public.projects where id=new.project_id for update;
 limits:=public.project_plan_limits(new.project_id);if limits is null then return new;end if;
 select count(*) into occupied from public.members where project_id=new.project_id;
 if occupied+1>(limits->>'members')::integer then raise exception 'Se alcanzó el límite de integrantes de este plan.';end if;
 return new;
end;$$;
revoke all on function public.guard_member_seats() from public;
create trigger membership_plan_seats before insert on public.members for each row execute function public.guard_member_seats();
commit;
