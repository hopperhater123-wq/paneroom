# Server (Supabase, Frankfurt)

Projekt `paneroom`, Region `eu-central-1`. Alles hier ist so auf dem Server eingespielt.

- `migrations/` Tabellen, Zeilenregeln, Speicher-Bucket. Der Server speichert nur Geheimtext, verpackte Schlüssel und Metadaten.
- `functions/signup` legt ein Konto ohne Bestätigungsmail an. Bremse: 5 je Stunde und Adresse, 300 am Tag.
- `functions/open-file` prüft den Zugang, schreibt das Protokoll und gibt einen Link aus, der 60 Sekunden gilt.
- `functions/delete-account` löscht Dateien, Räume und das Konto.
- `tests/rls.sql` 29 Gegenproben der Zeilenregeln mit drei Testpersonen. Läuft in einer Transaktion und hinterlässt nichts.

Offen: Die Erweiterung `pg_net` aus dem Rauchtest und drei Einträge in `signup_attempts` warten auf das Aufräumen
(`drop extension pg_net; delete from public.signup_attempts;`). Die Einträge verschwinden ohnehin nach zwei Tagen.
