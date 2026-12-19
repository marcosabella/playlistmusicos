begin;
-- Retain the billing ledger after deleting a project. Deletion never cancels a payment provider subscription.
alter table public.play_purchases alter column project_id drop not null;
alter table public.play_purchases drop constraint play_purchases_project_id_fkey;
alter table public.play_purchases add constraint play_purchases_project_id_fkey foreign key(project_id) references public.projects(id) on delete set null;
create function public.delete_project(p_project uuid,p_name text) returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare target public.projects;
begin
 if auth.uid() is null then raise exception 'Ingresá con tu cuenta.';end if;
 select * into target from public.projects where id=p_project for update;
 if target.id is null or target.owner_id is distinct from auth.uid() then raise exception 'Solo el propietario puede eliminar este proyecto.';end if;
 if p_name is null or trim(p_name) is distinct from target.name then raise exception 'El nombre de confirmación no coincide.';end if;
 delete from public.projects where id=p_project;
end;$$;
revoke all on function public.delete_project(uuid,text) from public;
grant execute on function public.delete_project(uuid,text) to authenticated;
commit;
