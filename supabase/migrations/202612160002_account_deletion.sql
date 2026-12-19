begin;
-- Complete ownership cleanup for both self-deletion and operator deletion.
alter table public.projects drop constraint projects_owner_id_fkey;
alter table public.projects add constraint projects_owner_id_fkey foreign key(owner_id) references auth.users(id) on delete cascade;
alter table public.play_purchases drop constraint play_purchases_user_id_fkey;
alter table public.play_purchases add constraint play_purchases_user_id_fkey foreign key(user_id) references auth.users(id) on delete cascade;
create function public.cleanup_deleted_account_links() returns trigger language plpgsql security definer set search_path='' as $$
begin
 delete from public.band_access where user_id=old.id or email=lower(trim(old.email));
 delete from public.invitations where lower(trim(email))=lower(trim(old.email));
 delete from public.shares where created_by=old.id;
 return old;
end;$$;
revoke all on function public.cleanup_deleted_account_links() from public,anon,authenticated;
create trigger playlist_account_cleanup before delete on auth.users for each row execute function public.cleanup_deleted_account_links();
create function public.delete_my_account(p_email text,p_confirmation text) returns jsonb language plpgsql security definer set search_path='' as $$
declare target uuid:=auth.uid(); verified_email text;
begin
 if target is null then raise exception 'Ingresá con la cuenta que querés eliminar.' using errcode='28000';end if;
 select lower(trim(email)) into verified_email from auth.users where id=target and email_confirmed_at is not null for update;
 if verified_email is null or p_email is null or lower(trim(p_email)) is distinct from verified_email or p_confirmation is distinct from 'ELIMINAR' then raise exception 'Confirmá el correo de tu cuenta y la eliminación.' using errcode='22023';end if;
 delete from auth.users where id=target;
 return jsonb_build_object('deleted',true);
end;$$;
revoke all on function public.delete_my_account(text,text) from public,anon;
grant execute on function public.delete_my_account(text,text) to authenticated;
commit;
