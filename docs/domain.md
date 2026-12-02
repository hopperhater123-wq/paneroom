# Eigene Domain für Vitreo

Die Website läuft heute unter https://hopperhater123-wq.github.io/vitreo/. Der Umzug auf eine eigene Domain kostet bei GitHub Pages nichts außer der Domain selbst. Diese Anleitung beschreibt die Schritte. Nichts davon ist schon erledigt.

## 1. Domain kaufen

Das machst du selbst bei einem Registrar deiner Wahl. Prüfe vorher, ob Name und Marke frei sind. Eine Adresse mit E-Mail-Postfach oder Weiterleitung spart später einen zweiten Anbieter.

## 2. Domain in der Website eintragen

In `site/config.mjs`:

```js
export const SITE_URL = "https://deine-domain.tld"; // ohne Schrägstrich am Ende
export const CONTACT_EMAIL = "hallo@deine-domain.tld";
```

Dann eine Datei `CNAME` im Wurzelordner des Repos anlegen. Sie enthält nur eine Zeile, die Domain ohne `https://`:

```
deine-domain.tld
```

Danach `npm run build` und `npm run check` ausführen und alles pushen. Canonical-Links, hreflang, Sitemap, robots.txt, Vorschaubilder und die 404-Seite folgen automatisch der neuen Adresse.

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

## 5. Nach dem Umzug

- Impressum und Datenschutz vollständig ausfüllen (`LEGAL` in `site/config.mjs`). Erst dann nimmt der Build die beiden Seiten aus dem noindex heraus.
- Die Datenschutzerklärung rechtlich prüfen lassen.
- robots.txt und Sitemap wirken erst unter einer eigenen Domain, weil Suchmaschinen robots.txt nur an der Wurzel einer Domain lesen.
- Die Sitemap in der Google Search Console und den Bing Webmaster Tools einreichen.
- Die alte Adresse unter github.io leitet GitHub automatisch auf die neue Domain um.
