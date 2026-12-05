-- Ein abgebrochenes erstes Anmelden darf das eigene Profil neu anlegen
create policy "profiles_delete_own" on public.profiles for delete to authenticated using (id = (select auth.uid()));
