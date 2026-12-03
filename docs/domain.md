# Eigene Domain für Paneroom

Die Website läuft heute unter https://hopperhater123-wq.github.io/paneroom/. Der Umzug auf eine eigene Domain kostet bei GitHub Pages nichts außer der Domain selbst. Diese Anleitung beschreibt die Schritte. Nichts davon ist schon erledigt.

## 1. Domain kaufen

Das machst du selbst bei einem Registrar deiner Wahl. Prüfe vorher, ob Name und Marke frei sind. Eine Adresse mit E-Mail-Postfach oder Weiterleitung spart später einen zweiten Anbieter.

## 2. Domain in der Website eintragen

In `site/config.mjs`:

```js
export const SITE_URL = "https://deine-domain.tld"; // ohne Schrägstrich am Ende
export const CONTACT_EMAIL = "hallo@deine-domain.tld";
```

Vorher einmal den Probeumzug laufen lassen. Er ändert nichts im Repo:

```bash
node site/domain-test.mjs https://deine-domain.tld        # Build und Prüfung hin und zurück
node site/domain-test.mjs https://deine-domain.tld --qa   # zusätzlich alle Seiten im Browser
```

Danach `npm run check` ausführen und alles pushen. Der Build schreibt die Datei `CNAME` mit der Domain selbst. Canonical-Links, hreflang, Open-Graph-Adressen, Sitemap, robots.txt und die 404-Seite folgen automatisch der neuen Adresse. `npm run check` bricht ab, wenn irgendwo noch eine andere Adresse steht.

Der Build lehnt eine Adresse ohne `https://` ab und eine eigene Domain mit Pfad, weil GitHub Pages eine eigene Domain immer an der Wurzel ausliefert.

## 3. DNS beim Registrar setzen

Für die Domain ohne www (Apex):

| Typ  | Name | Wert |
|------|------|------|
| A    | @    | 185.199.108.153 |
| A    | @    | 185.199.109.153 |
| A    | @    | 185.199.110.153 |
| A    | @    | 185.199.111.153 |
| AAAA | @    | 2606:50c0:8000::153 |
| AAAA | @    | 2606:50c0:8001::153 |
| AAAA | @    | 2606:50c0:8002::153 |
| AAAA | @    | 2606:50c0:8003::153 |

Für www:

| Typ   | Name | Wert |
|-------|------|------|
| CNAME | www  | hopperhater123-wq.github.io |

Prüfe die Adressen vor dem Eintragen in der GitHub-Dokumentation unter „Managing a custom domain for your GitHub Pages site“. Sie ändern sich selten, aber die Doku ist maßgeblich.

## 4. In GitHub bestätigen

1. Repo, Settings, Pages, Custom domain: Domain eintragen, speichern.
2. Warten, bis der DNS-Check grün ist. Das dauert Minuten bis Stunden.
3. „Enforce HTTPS“ einschalten.
4. In deinen GitHub-Profileinstellungen unter Pages die Domain verifizieren. Das verhindert, dass jemand anderes sie mit einem eigenen Repo übernimmt.

## 5. Rückweg, falls etwas schiefgeht

1. In `site/config.mjs` die alte Adresse eintragen: `https://hopperhater123-wq.github.io/paneroom`
2. `npm run check` ausführen. Der Build entfernt die Datei `CNAME` dabei selbst.
3. Pushen.
4. In GitHub unter Settings, Pages das Feld „Custom domain“ leeren.

Danach ist die Seite wieder unter der github.io-Adresse erreichbar. Die DNS-Einträge beim Registrar können bleiben, sie stören nicht. Der Probeumzug oben prüft diesen Rückweg jedes Mal mit.

## 6. Nach dem Umzug

- Impressum und Datenschutz vollständig ausfüllen (`LEGAL` in `site/config.mjs`). Erst dann nimmt der Build die beiden Seiten aus dem noindex heraus.
- Beide Texte rechtlich prüfen lassen und erst danach `reviewed: true` setzen. Bis dahin steht auf beiden Seiten sichtbar „Entwurf“.
- robots.txt und Sitemap wirken erst unter einer eigenen Domain, weil Suchmaschinen robots.txt nur an der Wurzel einer Domain lesen.
- Die Sitemap in der Google Search Console und den Bing Webmaster Tools einreichen.
- Die alte Adresse unter github.io leitet GitHub automatisch auf die neue Domain um.
