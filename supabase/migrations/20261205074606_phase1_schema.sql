-- Paneroom Phase 1: Konten, Räume, Dateien, Einladungen, Protokoll.
-- Inhalte, Raumnamen, Dateinamen und von der Produktion vergebene Namen liegen hier nur verschlüsselt.
-- Schlüssel werden im Browser erzeugt; der Server speichert nur verpackte Schlüssel.

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  email text not null check (char_length(email) <= 254),
  public_key text not null check (char_length(public_key) between 60 and 200),
  created_at timestamptz not null default now()
);

create table public.private_keys (
  id uuid primary key references auth.users(id) on delete cascade,
  ct text not null check (char_length(ct) <= 1000),
  iv text not null,
  kdf text not null default 'pbkdf2-sha256-600000+hkdf-v1',
  created_at timestamptz not null default now()
);

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name_ct text not null check (char_length(name_ct) <= 1000),
  name_iv text not null,
  created_at timestamptz not null default now()
);

create table public.members (
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'active')),
  label_ct text check (char_length(label_ct) <= 1000),
  label_iv text,
  created_at timestamptz not null default now(),
  primary key (room_id, user_id)
);

create table public.room_keys (
  room_id uuid not null,
  user_id uuid not null,
  epk text not null, iv text not null, ct text not null check (char_length(ct) <= 200),
  primary key (room_id, user_id),
  foreign key (room_id, user_id) references public.members(room_id, user_id) on delete cascade
);

create table public.files (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  meta_ct text not null check (char_length(meta_ct) <= 2000),
  meta_iv text not null,
  data_iv text not null,
  size bigint not null check (size between 1 and 26214400),
  created_at timestamptz not null default now()
);

create table public.file_keys (
  file_id uuid not null references public.files(id) on delete cascade,
  room_id uuid not null,
  user_id uuid not null,
  epk text not null, iv text not null, ct text not null check (char_length(ct) <= 200),
  primary key (file_id, user_id),
  foreign key (room_id, user_id) references public.members(room_id, user_id) on delete cascade
);

create table public.invites (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  token_hash text not null check (char_length(token_hash) = 64),
  label_ct text not null check (char_length(label_ct) <= 1000),
  label_iv text not null,
  expires_at timestamptz not null default now() + interval '7 days',
  used_by uuid references auth.users(id) on delete set null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.access_log (
  id bigint generated always as identity primary key,
  room_id uuid not null references public.rooms(id) on delete cascade,
  file_id uuid not null references public.files(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  opened_at timestamptz not null default now(),
  closed_at timestamptz
);

create table public.signup_attempts (
  id bigint generated always as identity primary key,
  ip_hash text not null,
  at timestamptz not null default now()
);

create index on public.rooms(owner_id);
create index on public.members(user_id);
create index on public.files(room_id);
create index on public.files(owner_id);
create index on public.file_keys(room_id, user_id);
create index on public.invites(room_id);
create index on public.invites(used_by);
create index on public.access_log(room_id, opened_at desc);
create index on public.access_log(file_id);
create index on public.access_log(user_id);
create index on public.signup_attempts(at);
create index on public.signup_attempts(ip_hash, at);

-- Hilfsfunktionen für die Regeln (security definer, damit sich die Regeln nicht gegenseitig aufrufen)
create function public.is_room_owner(r uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.rooms where id = r and owner_id = (select auth.uid()));
$$;

create function public.is_room_member(r uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.members where room_id = r and user_id = (select auth.uid()) and status = 'active');
$$;

create function public.in_room(r uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.members where room_id = r and user_id = (select auth.uid()));
$$;

-- Profile sieht man von sich selbst, von Personen in eigenen Räumen, von aktiven Personen in gemeinsamen Räumen
-- und vom Ersteller eines Raums, in dem man Mitglied ist oder auf Freigabe wartet.
create function public.can_see_profile(u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select u = (select auth.uid())
    or exists (
      select 1 from public.members b join public.rooms r on r.id = b.room_id
      where b.user_id = u and r.owner_id = (select auth.uid()))
    or exists (
      select 1 from public.members a join public.members b on a.room_id = b.room_id
      where a.user_id = (select auth.uid()) and a.status = 'active' and b.user_id = u and b.status = 'active')
    or exists (
      select 1 from public.rooms r join public.members a on a.room_id = r.id
      where r.owner_id = u and a.user_id = (select auth.uid()));
$$;

revoke execute on function public.is_room_owner(uuid), public.is_room_member(uuid), public.in_room(uuid), public.can_see_profile(uuid) from public, anon;
grant execute on function public.is_room_owner(uuid), public.is_room_member(uuid), public.in_room(uuid), public.can_see_profile(uuid) to authenticated;

-- Grenzen je Konto, damit der kostenlose Speicher für alle reicht
create function public.check_limits() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'rooms' then
    if (select count(*) from public.rooms where owner_id = new.owner_id) >= 20 then
      raise exception 'limit_rooms' using hint = 'Höchstens 20 Räume je Konto';
    end if;
  elsif tg_table_name = 'files' then
    if (select count(*) from public.files where owner_id = new.owner_id) >= 40 then
      raise exception 'limit_files' using hint = 'Höchstens 40 Dateien je Konto';
    end if;
    if (select coalesce(sum(size), 0) from public.files where owner_id = new.owner_id) + new.size > 209715200 then
      raise exception 'limit_storage' using hint = 'Höchstens 200 MB je Konto';
    end if;
  elsif tg_table_name = 'members' then
    if (select count(*) from public.members where room_id = new.room_id) >= 30 then
      raise exception 'limit_members' using hint = 'Höchstens 30 Personen je Raum';
    end if;
  elsif tg_table_name = 'invites' then
    if (select count(*) from public.invites where room_id = new.room_id and used_by is null and expires_at > now()) >= 20 then
      raise exception 'limit_invites' using hint = 'Höchstens 20 offene Einladungen je Raum';
    end if;
  end if;
  return new;
end;
$$;
revoke execute on function public.check_limits() from public, anon, authenticated;
create trigger rooms_limits before insert on public.rooms for each row execute function public.check_limits();
create trigger files_limits before insert on public.files for each row execute function public.check_limits();
create trigger members_limits before insert on public.members for each row execute function public.check_limits();
create trigger invites_limits before insert on public.invites for each row execute function public.check_limits();

-- Einladung annehmen: Token prüfen, Person als wartend eintragen. Schlüssel bekommt sie erst, wenn der Ersteller freigibt.
create function public.accept_invite(p_invite uuid, p_token text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v public.invites;
  uid uuid := (select auth.uid());
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  if not exists (select 1 from public.profiles where id = uid) then raise exception 'no_profile'; end if;
  select * into v from public.invites where id = p_invite for update;
  if v.id is null or v.token_hash <> encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex') then
    raise exception 'invite_invalid';
  end if;
  if v.used_by is not null then
    if v.used_by = uid then return v.room_id; end if;
    raise exception 'invite_used';
  end if;
  if v.expires_at < now() then raise exception 'invite_expired'; end if;
  if exists (select 1 from public.rooms where id = v.room_id and owner_id = uid) then raise exception 'invite_own_room'; end if;
  insert into public.members (room_id, user_id, status, label_ct, label_iv)
    values (v.room_id, uid, 'pending', v.label_ct, v.label_iv)
    on conflict (room_id, user_id) do nothing;
  update public.invites set used_by = uid, used_at = now() where id = v.id;
  return v.room_id;
end;
$$;
revoke execute on function public.accept_invite(uuid, text) from public, anon;
grant execute on function public.accept_invite(uuid, text) to authenticated;

-- Zeilenschutz
alter table public.profiles enable row level security;
alter table public.private_keys enable row level security;
alter table public.rooms enable row level security;
alter table public.members enable row level security;
alter table public.room_keys enable row level security;
alter table public.files enable row level security;
alter table public.file_keys enable row level security;
alter table public.invites enable row level security;
alter table public.access_log enable row level security;
alter table public.signup_attempts enable row level security;

create policy "profiles_select" on public.profiles for select to authenticated using (public.can_see_profile(id));
create policy "profiles_insert" on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy "profiles_update" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "private_keys_select" on public.private_keys for select to authenticated using (id = (select auth.uid()));
create policy "private_keys_insert" on public.private_keys for insert to authenticated with check (id = (select auth.uid()));

create policy "rooms_select" on public.rooms for select to authenticated using (owner_id = (select auth.uid()) or public.in_room(id));
create policy "rooms_insert" on public.rooms for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "rooms_update" on public.rooms for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "rooms_delete" on public.rooms for delete to authenticated using (owner_id = (select auth.uid()));

create policy "members_select" on public.members for select to authenticated
  using (user_id = (select auth.uid()) or public.is_room_owner(room_id) or (status = 'active' and public.is_room_member(room_id)));
create policy "members_insert_self_owner" on public.members for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'active' and public.is_room_owner(room_id));
create policy "members_update_owner" on public.members for update to authenticated
  using (public.is_room_owner(room_id)) with check (public.is_room_owner(room_id));
create policy "members_delete" on public.members for delete to authenticated
  using ((public.is_room_owner(room_id) and user_id <> (select auth.uid()))
      or (user_id = (select auth.uid()) and not public.is_room_owner(room_id)));

create policy "room_keys_select" on public.room_keys for select to authenticated using (user_id = (select auth.uid()));
create policy "room_keys_insert" on public.room_keys for insert to authenticated with check (public.is_room_owner(room_id));
create policy "room_keys_delete" on public.room_keys for delete to authenticated using (public.is_room_owner(room_id));

create policy "files_select" on public.files for select to authenticated using (public.is_room_member(room_id) or public.is_room_owner(room_id));
create policy "files_insert" on public.files for insert to authenticated with check (owner_id = (select auth.uid()) and public.is_room_owner(room_id));
create policy "files_delete" on public.files for delete to authenticated using (public.is_room_owner(room_id));

create policy "file_keys_select" on public.file_keys for select to authenticated using (user_id = (select auth.uid()));
create policy "file_keys_insert" on public.file_keys for insert to authenticated
  with check (public.is_room_owner(room_id) and exists (select 1 from public.files f where f.id = file_id and f.room_id = file_keys.room_id));
create policy "file_keys_delete" on public.file_keys for delete to authenticated using (public.is_room_owner(room_id));

create policy "invites_select" on public.invites for select to authenticated using (public.is_room_owner(room_id));
create policy "invites_insert" on public.invites for insert to authenticated with check (public.is_room_owner(room_id) and used_by is null);
create policy "invites_delete" on public.invites for delete to authenticated using (public.is_room_owner(room_id));

create policy "access_log_select" on public.access_log for select to authenticated using (user_id = (select auth.uid()) or public.is_room_owner(room_id));
create policy "access_log_close" on public.access_log for update to authenticated
  using (user_id = (select auth.uid()) and closed_at is null) with check (user_id = (select auth.uid()));

-- Spaltenrechte: nur ändern, was sich ändern darf
revoke all on public.profiles, public.private_keys, public.rooms, public.members, public.room_keys, public.files, public.file_keys, public.invites, public.access_log, public.signup_attempts from anon;
revoke all on public.signup_attempts from authenticated;
revoke update on public.profiles, public.private_keys, public.rooms, public.members, public.room_keys, public.files, public.file_keys, public.invites, public.access_log from authenticated;
grant update (name) on public.profiles to authenticated;
grant update (name_ct, name_iv) on public.rooms to authenticated;
grant update (status, label_ct, label_iv) on public.members to authenticated;
grant update (closed_at) on public.access_log to authenticated;
revoke insert on public.access_log from authenticated;

-- Speicher: nur verschlüsselte Daten, nur der Ersteller lädt hoch und löscht, gelesen wird über die Funktion open-file
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('files', 'files', false, 26215424, array['application/octet-stream']);

create policy "files_bucket_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'files'
    and exists (select 1 from public.files f
                where f.room_id::text = (storage.foldername(name))[1]
                  and f.id::text = split_part(name, '/', 2)
                  and f.owner_id = (select auth.uid())));
create policy "files_bucket_select_owner" on storage.objects for select to authenticated
  using (bucket_id = 'files' and exists (select 1 from public.rooms r where r.id::text = (storage.foldername(name))[1] and r.owner_id = (select auth.uid())));
create policy "files_bucket_delete_owner" on storage.objects for delete to authenticated
  using (bucket_id = 'files' and exists (select 1 from public.rooms r where r.id::text = (storage.foldername(name))[1] and r.owner_id = (select auth.uid())));
