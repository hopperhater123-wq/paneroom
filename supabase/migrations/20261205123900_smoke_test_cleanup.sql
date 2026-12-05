-- Rauchtest beendet: Hilfserweiterung und Testspuren entfernen
drop extension if exists pg_net;
delete from public.signup_attempts;
