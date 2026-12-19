-- Usuarios sinteticos y ROLLBACK. Nunca usar cuentas reales para esta prueba.
begin;
select set_config('playlist_delete_test.a',gen_random_uuid()::text,true),set_config('playlist_delete_test.b',gen_random_uuid()::text,true);
insert into auth.users(id,email,email_confirmed_at) select current_setting('playlist_delete_test.'||kind)::uuid,current_setting('playlist_delete_test.'||kind)||'@example.invalid',now() from unnest(array['a','b']) kind;
select set_config('request.jwt.claim.sub',current_setting('playlist_delete_test.a'),true);
set local role authenticated;
select set_config('playlist_delete_test.own',public.create_project('Prueba eliminacion propia','band')::text,true);
select public.add_band_member(current_setting('playlist_delete_test.own')::uuid,current_setting('playlist_delete_test.b')||'@example.invalid','viewer');
select public.save_personal_repertoire(current_setting('playlist_delete_test.own')::uuid,0,'{"sets":[{"id":"mine","name":"Privada","order":[]}],"activeSet":"mine"}');
reset role;
select set_config('request.jwt.claim.sub',current_setting('playlist_delete_test.b'),true);
set local role authenticated;
select set_config('playlist_delete_test.other',public.create_project('Prueba banda ajena','band')::text,true);
select public.add_band_member(current_setting('playlist_delete_test.other')::uuid,current_setting('playlist_delete_test.a')||'@example.invalid','editor');
reset role;
select set_config('request.jwt.claim.sub',current_setting('playlist_delete_test.a'),true);
set local role authenticated;
select public.publish_band_setlist(current_setting('playlist_delete_test.other')::uuid,'Publicada por cuenta a eliminar','{"songs":[]}');
do $$begin
 begin
  perform public.delete_my_account(current_setting('playlist_delete_test.b')||'@example.invalid','ELIMINAR');
  raise exception 'La confirmacion con otro correo fue aceptada.';
 exception when invalid_parameter_value then null;end;
end;$$;
select public.delete_my_account(current_setting('playlist_delete_test.a')||'@example.invalid','ELIMINAR');
reset role;
do $$begin
 if exists(select 1 from auth.users where id=current_setting('playlist_delete_test.a')::uuid) then raise exception 'El usuario sigue presente.';end if;
 if exists(select 1 from public.projects where id=current_setting('playlist_delete_test.own')::uuid) then raise exception 'El proyecto propio sigue presente.';end if;
 if not exists(select 1 from public.projects where id=current_setting('playlist_delete_test.other')::uuid and owner_id=current_setting('playlist_delete_test.b')::uuid) then raise exception 'Se modifico una banda ajena.';end if;
 if exists(select 1 from public.band_access where email=current_setting('playlist_delete_test.a')||'@example.invalid') then raise exception 'Queda una autorizacion por correo.';end if;
 if exists(select 1 from public.shares where created_by=current_setting('playlist_delete_test.a')::uuid) then raise exception 'Quedan publicaciones de la cuenta.';end if;
 if exists(select 1 from public.personal_repertoires where user_id=current_setting('playlist_delete_test.a')::uuid) then raise exception 'Quedan listas personales.';end if;
end;$$;
rollback;
select 'OK: eliminacion propia y cascadas; banda ajena conservada; prueba revertida.' as result;
