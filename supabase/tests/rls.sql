-- Paneroom: Gegenproben der Zeilenregeln mit drei Testpersonen (Ersteller A, eingeladene Person B, fremde Person C).
-- Läuft komplett in einer Transaktion und wird am Ende zurückgerollt. Ergebnis: eine Zeile je Probe mit ok = true.
-- Stand 5. Dezember 2026: 29 von 29 Proben bestanden.
begin;
create temp table t_result (n serial, check_name text, ok boolean, detail text) on commit drop;
grant all on t_result to authenticated;
grant usage on sequence t_result_n_seq to authenticated;

insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data)
values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'owner@test.invalid', '', now(), now(), now(), '{}', '{}'),
       ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'jonas@test.invalid', '', now(), now(), now(), '{}', '{}'),
       ('00000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'mallory@test.invalid', '', now(), now(), now(), '{}', '{}');

create or replace function pg_temp.as_user(u text) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);
end $$;
create or replace function pg_temp.ok(name text, cond boolean, detail text default null) returns void language sql as $$
  insert into t_result(check_name, ok, detail) values (name, cond, detail);
$$;

select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
insert into public.profiles (id, name, email, public_key) values ('00000000-0000-0000-0000-00000000000a', 'Mara', 'owner@test.invalid', repeat('A', 88));
insert into public.private_keys (id, ct, iv) values ('00000000-0000-0000-0000-00000000000a', 'ct', 'iv');
insert into public.rooms (id, name_ct, name_iv) values ('10000000-0000-0000-0000-000000000001', 'enc', 'iv');
insert into public.members (room_id, user_id, status) values ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 'active');
insert into public.room_keys (room_id, user_id, epk, iv, ct) values ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 'e', 'i', 'c');
insert into public.files (id, room_id, meta_ct, meta_iv, data_iv, size) values ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'm', 'i', 'd', 100);
insert into public.file_keys (file_id, room_id, user_id, epk, iv, ct) values ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 'e', 'i', 'c');
insert into public.invites (id, room_id, token_hash, label_ct, label_iv) values ('30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', encode(sha256(convert_to('geheim', 'UTF8')), 'hex'), 'l', 'i');
select pg_temp.ok('A sieht eigenen Raum', (select count(*) from public.rooms) = 1);

select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
insert into public.profiles (id, name, email, public_key) values ('00000000-0000-0000-0000-00000000000b', 'Jonas', 'jonas@test.invalid', repeat('B', 88));
select pg_temp.ok('B sieht fremden Raum nicht', (select count(*) from public.rooms) = 0);
select pg_temp.ok('B sieht Profil von A nicht', (select count(*) from public.profiles where id = '00000000-0000-0000-0000-00000000000a') = 0);
select pg_temp.ok('B sieht privaten Schlüssel von A nicht', (select count(*) from public.private_keys) = 0);
select pg_temp.ok('B sieht Einladung nicht', (select count(*) from public.invites) = 0);
do $$ begin
  insert into public.members (room_id, user_id, status) values ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b', 'active');
  perform pg_temp.ok('B kann sich nicht selbst eintragen', false);
exception when others then perform pg_temp.ok('B kann sich nicht selbst eintragen', true, sqlerrm); end $$;
do $$ begin
  perform public.accept_invite('30000000-0000-0000-0000-000000000001', 'falsch');
  perform pg_temp.ok('falscher Code wird abgelehnt', false);
exception when others then perform pg_temp.ok('falscher Code wird abgelehnt', sqlerrm = 'invite_invalid', sqlerrm); end $$;
select pg_temp.ok('B nimmt Einladung an', public.accept_invite('30000000-0000-0000-0000-000000000001', 'geheim') = '10000000-0000-0000-0000-000000000001');
select pg_temp.ok('B wartend: sieht Raum, aber keine Dateien', (select count(*) from public.rooms) = 1 and (select count(*) from public.files) = 0);
select pg_temp.ok('B wartend: sieht Profil des Erstellers', (select count(*) from public.profiles where id = '00000000-0000-0000-0000-00000000000a') = 1);
select pg_temp.ok('B wartend: sieht keine Raumschlüssel anderer', (select count(*) from public.room_keys) = 0);
update public.members set status = 'active' where user_id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.ok('B kann sich nicht selbst freigeben', (select status from public.members where user_id = '00000000-0000-0000-0000-00000000000b') = 'pending');
do $$ begin
  insert into public.room_keys (room_id, user_id, epk, iv, ct) values ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b', 'e', 'i', 'c');
  perform pg_temp.ok('B kann keinen Raumschlüssel eintragen', false);
exception when others then perform pg_temp.ok('B kann keinen Raumschlüssel eintragen', true, sqlerrm); end $$;

select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
insert into public.profiles (id, name, email, public_key) values ('00000000-0000-0000-0000-00000000000c', 'Mallory', 'mallory@test.invalid', repeat('C', 88));
do $$ begin
  perform public.accept_invite('30000000-0000-0000-0000-000000000001', 'geheim');
  perform pg_temp.ok('benutzter Code gilt nicht für C', false);
exception when others then perform pg_temp.ok('benutzter Code gilt nicht für C', sqlerrm = 'invite_used', sqlerrm); end $$;

select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
select pg_temp.ok('A sieht wartendes Profil von B', (select count(*) from public.profiles where id = '00000000-0000-0000-0000-00000000000b') = 1);
insert into public.room_keys (room_id, user_id, epk, iv, ct) values ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b', 'e', 'i', 'c');
insert into public.file_keys (file_id, room_id, user_id, epk, iv, ct) values ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b', 'e', 'i', 'c');
update public.members set status = 'active' where user_id = '00000000-0000-0000-0000-00000000000b';

select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok('B aktiv: sieht Datei und nur eigene Schlüssel', (select count(*) from public.files) = 1 and (select count(*) from public.file_keys) = 1 and (select count(*) from public.room_keys) = 1);
select pg_temp.ok('B sieht kein Protokoll und keine Einladungen', (select count(*) from public.invites) = 0);
do $$ begin
  insert into public.files (room_id, meta_ct, meta_iv, data_iv, size) values ('10000000-0000-0000-0000-000000000001', 'm', 'i', 'd', 1);
  perform pg_temp.ok('B kann keine Datei hochladen', false);
exception when others then perform pg_temp.ok('B kann keine Datei hochladen', true, sqlerrm); end $$;
delete from public.files;
select pg_temp.ok('B kann keine Datei löschen', (select count(*) from public.files) = 1);
delete from public.members where user_id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.ok('B kann den Ersteller nicht entfernen', (select count(*) from public.members where user_id = '00000000-0000-0000-0000-00000000000a') = 1);

reset role;
insert into public.access_log (room_id, file_id, user_id) values ('10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
update public.access_log set closed_at = now();
select pg_temp.ok('B schließt eigenen Eintrag', (select count(*) from public.access_log where closed_at is not null) = 1);
do $$ begin
  update public.access_log set opened_at = now() - interval '1 day';
  perform pg_temp.ok('B kann Öffnungszeit nicht ändern', false);
exception when others then perform pg_temp.ok('B kann Öffnungszeit nicht ändern', true, sqlerrm); end $$;
do $$ begin
  insert into public.access_log (room_id, file_id, user_id) values ('10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b');
  perform pg_temp.ok('B kann keine Einträge erfinden', false);
exception when others then perform pg_temp.ok('B kann keine Einträge erfinden', true, sqlerrm); end $$;

select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
select pg_temp.ok('C sieht nichts', (select count(*) from public.rooms) + (select count(*) from public.files) + (select count(*) from public.file_keys) + (select count(*) from public.access_log) + (select count(*) from public.members) = 0);
select pg_temp.ok('C sieht keine fremden Profile', (select count(*) from public.profiles) = 1);

select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
select pg_temp.ok('A sieht das Protokoll', (select count(*) from public.access_log) = 1);
delete from public.members where user_id = '00000000-0000-0000-0000-00000000000b';
reset role;
select pg_temp.ok('Zugang beendet: Schlüssel von B gelöscht', (select count(*) from public.room_keys where user_id = '00000000-0000-0000-0000-00000000000b') = 0 and (select count(*) from public.file_keys where user_id = '00000000-0000-0000-0000-00000000000b') = 0);
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok('B nach Ende: sieht weder Raum noch Datei', (select count(*) from public.rooms) = 0 and (select count(*) from public.files) = 0);

select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
do $$ begin
  update public.profiles set public_key = repeat('Z', 88) where id = '00000000-0000-0000-0000-00000000000a';
  perform pg_temp.ok('öffentlicher Schlüssel unveränderlich', false);
exception when others then perform pg_temp.ok('öffentlicher Schlüssel unveränderlich', true, sqlerrm); end $$;

reset role;
select n, check_name, ok, left(detail, 80) as detail from t_result order by n;
rollback;
