# Paneroom

Paneroom zeigt vertrauliche Dateien, ohne sie herauszugeben: Drehbücher, Pitch-Decks, Entwürfe, private Fotos. Der Browser verschlüsselt alles, bevor es hochgeladen wird. Eingeladene Personen sehen die Dateien im Browser, mit ihrem Namen als Wasserzeichen, und der Ersteller sieht, wer was wann geöffnet hat.

Der Name verbindet *pane*, die Glasscheibe, und *room*, den Raum. Paneroom ist ein Raum hinter Glas: Man sieht hinein, kann aber nichts mitnehmen. So soll die App mit Inhalten umgehen.

> **Paneroom ist eine öffentliche Beta.** Die App unter https://paneroom.com/app/ läuft mit Konten und einem Server in Frankfurt am Main. Es gibt noch kein Sicherheitsaudit. Leg nichts ab, dessen Verlust oder Bekanntwerden dir schaden würde.

- `app/` die App: Anmelden, Räume, verschlüsselter Upload, Einladung per Link mit Freigabe, Viewer mit Wasserzeichen, Protokoll, Zugang beenden. pdf.js liegt unverändert in `app/vendor/pdfjs` (Apache-2.0).
- `supabase/` Tabellen, Zeilenregeln, Serverfunktionen und Gegenproben des Servers.
- `demo/` die Demo ohne Server, mit Projektraum und privatem Tresor.
- `docs/security-design.md` wie die Verschlüsselung gebaut ist und wo sie Grenzen hat.

## Ausprobieren

Die Demo ist eine statische Seite ohne Abhängigkeiten. Sie nutzt ES-Module und muss deshalb über einen lokalen Server laufen.

```bash
git clone https://github.com/hopperhater123-wq/paneroom.git
cd paneroom
python3 -m http.server 8080   # oder: npx serve
```

Öffne danach `http://localhost:8080/de/` für die Website und `http://localhost:8080/demo/` für die Demo. GitHub Pages veröffentlicht beides direkt aus dem Zweig `main`.

Die Tests brauchen Node.js ab Version 20 und keine Pakete.

```bash
npm test
```

## Website

Die Website entsteht aus `site/` mit einem kleinen Generator ohne Pakete. Die gebauten Seiten liegen mit im Repo, damit GitHub Pages sie ohne Build-Schritt ausliefert.

```bash
npm run build   # schreibt index.html, 404.html, de/, en/, sitemap.xml, robots.txt
npm run check   # prüft Links, Titel, Beschreibungen, hreflang und verbotene Aussagen
npm run qa      # optional: Sichtprüfung in fünf Breiten, braucht Python-Playwright
npm run check:domain   # Probeumzug auf eine Testdomain und zurück, ändert nichts im Repo
```

Texte stehen in `site/content.mjs`, Domain, Kontakt und Pflichtangaben in `site/config.mjs`. Den Umzug auf eine eigene Domain beschreibt [docs/domain.md](docs/domain.md).

## Aus der Galerie teilen

Auf Android öffnest du die Demo in Chrome und tippst im Menü auf „App installieren“. Danach steht Paneroom im Teilen-Menü der Galerie, auch bei Samsung. Du tippst ein Bild an, wählst „Teilen“ und dann Paneroom. Das Bild landet verschlüsselt im privaten Tresor. Am Computer ziehst du Dateien einfach in das Handy der Demo.

Auf dem iPhone geht das erst mit einer echten App. Safari lässt Webseiten nicht ins Teilen-Menü.

## Die drei Regeln

1. **Ansehen nur gemeinsam.** Jede Datei bekommt einen eigenen AES-256-GCM-Schlüssel. Paneroom speichert diesen Schlüssel nie. Es zerlegt ihn in so viele Anteile, wie Personen beteiligt sind. Erst alle Anteile zusammen ergeben den Schlüssel, und das nur für eine einzige Entschlüsselung.
2. **Löschen kann jeder allein.** Wer eine Datei löscht, vernichtet den Geheimtext und alle Schlüsselanteile. Niemand muss zustimmen. Bei intimen Aufnahmen nach einer Trennung gibt der Bundesgerichtshof jedem Beteiligten einen Anspruch auf Löschung, Urteil vom 13. Oktober 2015, VI ZR 271/14.
3. **Jede Ansicht trägt einen Namen.** Herunterladen und Kopieren geht nicht. Abfilmen lässt sich ein Bildschirm immer. Deshalb liegt beim Ansehen ein Wasserzeichen mit Name und Uhrzeit über dem Inhalt.

## Wofür

- **Paare.** Ihr öffnet private Fotos und Videos nur gemeinsam.
- **Film und Serie.** Cast und Crew sehen Drehbücher und Dailies, ohne eine Datei zu bekommen, die sie weiterleiten könnten.
- **Agenturen und Design.** Ihr zeigt Kunden Entwürfe vor dem Launch, ohne sie herauszugeben.

## Aufbau

```
site/                 Generator, Inhalte (DE und EN), Konfiguration und Prüfskripte der Website
de/, en/, index.html  Gebaute Website, nicht von Hand bearbeiten
assets/               Schrift, Icons, Vorschaubilder, site.css und site.js der Website
demo/index.html       Demo-Seite mit strenger Content-Security-Policy, ohne Netzwerkzugriffe
demo/manifest.webmanifest  Macht die Demo installierbar und trägt sie ins Teilen-Menü von Android ein
demo/sw.js            Service Worker, nimmt Dateien aus dem Teilen-Menü entgegen
src/crypto.js         Kryptokern mit seal, open, splitKey, combineKey, reshare, wipe
src/project.js        Demo, Projektraum: Dateien an benannte Personen, Wasserzeichen, Protokoll, Zugang beenden
src/app.js            Demo, privater Tresor: Freigabe durch beide, Viewer, Wasserzeichen und Löschen
src/style.css         Gestaltung
test/crypto.test.js   Tests für den Kryptokern der Demo, Aufruf mit node --test
test/keys.test.js     Tests für die Schlüssel der App
test/app_e2e.py       Durchlauf der App mit zwei Personen gegen einen nachgebauten Server
```

### So benutzt du den Kryptokern

```js
import { seal, open } from "./src/crypto.js";

const box = await seal(bytes, 2, dateiId);   // { ciphertext, iv, shares: [a, b] }
const klar = await open(box, box.shares, dateiId);
await open(box, [box.shares[0]], dateiId);   // wirft einen Fehler, ein Anteil allein öffnet nichts
```

- Paneroom verschlüsselt mit AES-256-GCM über die Web-Crypto-Schnittstelle des Browsers. Jede Datei bekommt einen zufälligen IV mit 96 Bit.
- Den Schlüssel teilt Paneroom per XOR in n Anteile, von denen alle n nötig sind. Jeder einzelne Anteil ist gleichverteiltes Rauschen.
- Die Datei-ID fließt als Zusatzdaten (AAD) in die Prüfung ein. So lassen sich Geheimtexte nicht zwischen Dateien vertauschen.
- Nach Gebrauch überschreibt Paneroom das Schlüsselmaterial mit Nullen, soweit JavaScript das zulässt.

## Was bis zur echten App fehlt

- **Geräteschlüssel.** Jeder Anteil muss verschlüsselt auf dem Gerät seines Besitzers liegen, zum Beispiel mit X25519 und der Secure Enclave oder dem Android Keystore. In der Demo sitzen alle im selben Browser.
- **Server.** Ein Dienst soll nur Geheimtext und verschlüsselte Anteile vermitteln. Er soll in Deutschland laufen.
- **Handy-Apps.** Auf dem iPhone braucht Paneroom eine echte App, um im Teilen-Menü der Galerie zu erscheinen. Nur Apps können außerdem Screenshots sperren, auf Android mit `FLAG_SECURE`, oder auf iOS erkennen. Eine Webseite kann das nicht.
- **Einladungen und Widerruf.** Dazu gehören Einladung per Code, Gerätewechsel und das Entziehen von Zugriff.
- **Schwelle für Teams.** Teams brauchen eine Mindestzahl statt „alle“, zum Beispiel mit Shamir Secret Sharing.
- **Audit.** Eine unabhängige Stelle muss Protokoll und Code prüfen.

Wie die erste echte Version Schlüssel, Einladungen und Wasserzeichen umsetzen soll, beschreibt der [Sicherheitsentwurf](docs/security-design.md). Er ist noch nicht umgesetzt.

Eine Grenze bleibt. Wer etwas sehen darf, kann es abfilmen. Das Wasserzeichen macht das nachvollziehbar, aber nicht unmöglich. Mehr dazu steht in [SECURITY.md](SECURITY.md).

## Mitmachen

Fehlerberichte, Ideen und Pull Requests sind willkommen. Für Beiträge gilt die [Beitragsvereinbarung (CLA)](CLA.md). Den Ablauf beschreibt [CONTRIBUTING.md](CONTRIBUTING.md). Melde Sicherheitslücken bitte nicht öffentlich, sondern wie in [SECURITY.md](SECURITY.md) beschrieben.

## Lizenz

Paneroom steht unter der [GNU AGPL-3.0](LICENSE). Du darfst den Code nutzen, ändern und weitergeben. Wer eine geänderte Fassung als Online-Dienst betreibt, muss den Quellcode dieser Fassung offenlegen. Firmen, die das nicht können, bekommen auf Anfrage eine kommerzielle Lizenz.

---

## English

Paneroom is an end-to-end encrypted vault for viewing content without handing it over. A file opens only when every participant agrees. Anyone can delete on their own. Every view carries the viewer's name as a watermark. The name joins a pane of glass and a room: you can look inside, but you cannot take anything with you.

This repository is an early prototype. The encryption is real AES-256-GCM with n-of-n key splitting in the browser. The demo has a project space, where every invited person gets their own key shares that can be deleted, and a private two-person vault. Both are simulated in one browser, and there is no server and no audit yet. Run `python3 -m http.server` and open `/en/` for the website or `/demo/` for the demo, or run `npm test` for the crypto tests. Paneroom is licensed under the AGPL-3.0.
