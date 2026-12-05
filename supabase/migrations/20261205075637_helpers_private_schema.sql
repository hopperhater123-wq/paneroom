-- Hilfsfunktionen der Zeilenregeln aus der öffentlichen API nehmen: Sie liegen jetzt im Schema private,
-- das PostgREST nicht ausliefert. Die Regeln verweisen weiter auf dieselben Funktionen.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;
alter function public.is_room_owner(uuid) set schema private;
alter function public.is_room_member(uuid) set schema private;
alter function public.in_room(uuid) set schema private;
alter function public.can_see_profile(uuid) set schema private;
alter function public.check_limits() set schema private;
comment on table public.signup_attempts is 'Bremse für neue Konten. Nur die Funktion signup liest und schreibt (Dienstschlüssel), darum keine Regeln für Nutzer.';
