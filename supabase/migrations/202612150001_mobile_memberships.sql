-- Server-verified Google Play purchases. Never grant token access to app users.
create table public.play_purchases (
 purchase_token text primary key,
 user_id uuid not null references auth.users(id),
 project_id uuid not null references public.projects(id) on delete cascade,
 product_id text not null,
 plan text not null check(plan in ('personal','band')),
 status text not null,
 expires_at timestamptz not null,
 active boolean not null default false,
 checked_at timestamptz not null default now()
);
create index play_purchases_project on public.play_purchases(project_id);
alter table public.play_purchases enable row level security;
revoke all on public.play_purchases from anon,authenticated;
grant all on public.play_purchases to service_role;
create table public.project_memberships (
 project_id uuid primary key references public.projects(id) on delete cascade,
 plan text not null check(plan in ('personal','band')),
 status text not null,
 expires_at timestamptz not null,
 active boolean not null default false,
 purchase_fingerprint text not null,
 checked_at timestamptz not null default now()
);
alter table public.project_memberships enable row level security;
revoke all on public.project_memberships from anon,authenticated;
grant select on public.project_memberships to authenticated;
grant all on public.project_memberships to service_role;
create policy membership_project_read on public.project_memberships for select to authenticated using(public.project_role(project_id) is not null);
create function public.has_active_membership(p_project uuid) returns boolean language sql stable security definer set search_path=public,pg_temp as $$
 select public.project_role(p_project) is not null and exists(select 1 from public.project_memberships where project_id=p_project and active and expires_at>now());
$$;
revoke all on function public.has_active_membership(uuid) from public;
grant execute on function public.has_active_membership(uuid) to authenticated;
-- Requests are handled by the operator; this does not claim that deletion has already happened.
create table public.account_deletion_requests (
 user_id uuid primary key references auth.users(id) on delete cascade,
 requested_at timestamptz not null default now()
);
alter table public.account_deletion_requests enable row level security;
revoke all on public.account_deletion_requests from anon,authenticated;
grant select(user_id,requested_at),insert(user_id) on public.account_deletion_requests to authenticated;
grant all on public.account_deletion_requests to service_role;
create policy deletion_self_read on public.account_deletion_requests for select to authenticated using(user_id=auth.uid());
create policy deletion_self_request on public.account_deletion_requests for insert to authenticated with check(user_id=auth.uid());
