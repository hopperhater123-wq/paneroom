# Server (Supabase, Frankfurt)

Projekt `paneroom`, Region `eu-central-1`. Alles hier ist so auf dem Server eingespielt.

- `migrations/` Tabellen, Zeilenregeln, Speicher-Bucket. Der Server speichert nur Geheimtext, verpackte Schlüssel und Metadaten.
- `functions/signup` legt ein Konto ohne Bestätigungsmail an. Bremse: 5 je Stunde und Adresse, 300 am Tag.
- `functions/open-file` prüft den Zugang, schreibt das Protokoll und gibt einen Link aus, der 60 Sekunden gilt.
- `functions/delete-account` löscht Dateien, Räume und das Konto.
- `tests/rls.sql` 29 Gegenproben der Zeilenregeln mit drei Testpersonen. Läuft in einer Transaktion und hinterlässt nichts.

Rauchtest am 5. Dezember 2026: Registrierung, Anmeldung, Upload, Einladung, Freigabe, Öffnen mit Protokoll, Zugang beenden und Konto löschen liefen gegen den echten Server. Danach wurden die Hilfserweiterung `pg_net` und alle Testspuren entfernt.

Hinweise des Supabase-Linters, die so gewollt sind: `accept_invite` ist für angemeldete Personen aufrufbar, denn darüber nimmt man Einladungen an. `signup_attempts` hat keine Regeln für Nutzer, weil nur die Funktion `signup` mit dem Dienstschlüssel darauf zugreift.
