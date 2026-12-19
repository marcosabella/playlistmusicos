-- Prueba transaccional: no deja usuarios, bandas ni canciones de prueba.
begin;
select set_config('playlist_test.owner',gen_random_uuid()::text,true),set_config('playlist_test.viewer',gen_random_uuid()::text,true),set_config('playlist_test.outsider',gen_random_uuid()::text,true);
insert into auth.users(id,email,email_confirmed_at)
select current_setting('playlist_test.'||kind)::uuid,current_setting('playlist_test.'||kind)||'@example.invalid',now() from unnest(array['owner','viewer','outsider']) kind;
select set_config('request.jwt.claim.sub',current_setting('playlist_test.owner'),true);
set local role authenticated;
select set_config('playlist_test.project',public.create_project('Prueba transaccional Playlist Músicos','band')::text,true);
select public.add_band_member(current_setting('playlist_test.project')::uuid,current_setting('playlist_test.viewer')||'@example.invalid','viewer');
select public.save_document(current_setting('playlist_test.project')::uuid,0,'{"songs":[{"id":"one","title":"Prueba","artist":"","lyrics":"Letra"}],"order":[],"sets":[{"id":"default","name":"Mi primer show","order":[]}],"activeSet":"default"}');
select public.save_personal_repertoire(current_setting('playlist_test.project')::uuid,0,'{"sets":[{"id":"owner-list","name":"Privada responsable","order":["one"]}],"activeSet":"owner-list"}');
select set_config('playlist_test.share',public.publish_band_setlist(current_setting('playlist_test.project')::uuid,'Lista compartida','{"songs":[{"id":"one","title":"Prueba","artist":"","lyrics":"Letra"}]}')::text,true);
select set_config('playlist_test.token',token::text,true) from public.shares where id=current_setting('playlist_test.share')::uuid;
reset role;
select set_config('request.jwt.claim.sub',current_setting('playlist_test.viewer'),true);
set local role authenticated;
do $$begin
 if (select count(*) from public.project_documents)<>1 then raise exception 'El integrante no puede leer la biblioteca.';end if;
 if (select count(*) from public.personal_repertoires)<>0 then raise exception 'Se filtraron las listas del responsable.';end if;
 if (select count(*) from public.shares where scope='band')<>1 then raise exception 'El integrante no ve la lista de banda.';end if;
 begin
  perform public.save_document(current_setting('playlist_test.project')::uuid,1,'{}');
  raise exception 'El integrante de consulta pudo editar canciones.';
 exception when raise_exception then
  if sqlerrm not like '%permiso%' then raise;end if;
 end;
 begin
  update public.project_memberships set active=true;
  raise exception 'El cliente pudo activar membresías.';
 exception when insufficient_privilege then null;end;
 begin
  perform 1 from public.play_purchases;
  raise exception 'El cliente pudo leer tokens de compra.';
 exception when insufficient_privilege then null;end;
end;$$;
select public.save_personal_repertoire(current_setting('playlist_test.project')::uuid,0,'{"sets":[{"id":"viewer-list","name":"Privada integrante","order":["one"]}],"activeSet":"viewer-list"}');
reset role;
select set_config('request.jwt.claim.sub',current_setting('playlist_test.owner'),true);
set local role authenticated;
do $$begin
 if (select count(*) from public.personal_repertoires)<>1 or (select payload->>'activeSet' from public.personal_repertoires)<>'owner-list' then raise exception 'El responsable puede leer listas ajenas.';end if;
end;$$;
select public.set_band_member_access(current_setting('playlist_test.project')::uuid,current_setting('playlist_test.viewer')||'@example.invalid',false);
reset role;
select set_config('request.jwt.claim.sub',current_setting('playlist_test.viewer'),true);
set local role authenticated;
do $$begin
 if exists(select 1 from public.project_documents) or exists(select 1 from public.personal_repertoires) or exists(select 1 from public.shares) then raise exception 'El integrante pausado conserva acceso remoto.';end if;
end;$$;
reset role;
select set_config('request.jwt.claim.sub',current_setting('playlist_test.outsider'),true);
set local role authenticated;
do $$begin
 if exists(select 1 from public.projects) or exists(select 1 from public.shares) then raise exception 'Una cuenta ajena ve la banda.';end if;
end;$$;
reset role;
select set_config('request.jwt.claim.sub','',true);
set local role anon;
do $$begin
 if public.read_share(current_setting('playlist_test.token')::uuid) is not null then raise exception 'Un anónimo puede leer listas de banda.';end if;
end;$$;
reset role;
rollback;
select 'OK: permisos, listas privadas, banda, revocación y tokens; datos de prueba revertidos.' as result;
