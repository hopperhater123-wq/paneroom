# Vitreo

**Ansehen, ohne herzugeben.** Ein Ende-zu-Ende verschlüsselter Tresor für Fotos, Videos und Dokumente. Geöffnet wird nur, wenn alle Beteiligten zustimmen. Löschen kann jeder allein. Jede Ansicht trägt den Namen dessen, der schaut.

Der Name kommt vom lateinischen *vitreus*, gläsern: Man sieht durch das Glas hindurch, aber man kann nicht hineingreifen. Genau das soll die App mit Inhalten machen.

> **Status: Prototyp.** Die Verschlüsselung ist echt, alles andere ist eine Demo im Browser. Kein Sicherheitsaudit, kein Server. Bitte keine wirklich privaten Inhalte damit schützen.

## Ausprobieren

Die Demo ist eine statische Seite ohne Abhängigkeiten. Weil sie ES-Module nutzt, muss sie über einen lokalen Server laufen:

```bash
git clone https://github.com/hopperhater123-wq/vitreo.git
cd vitreo
python3 -m http.server 8080   # oder: npx serve
```

Dann `http://localhost:8080` öffnen. Über GitHub Pages lässt sich die Seite direkt aus dem Hauptzweig veröffentlichen.

Tests (Node.js ab Version 20, keine Pakete nötig):

```bash
npm test
```

## Die drei Regeln

1. **Ansehen nur gemeinsam.** Jede Datei bekommt einen eigenen AES-256-GCM-Schlüssel. Der Schlüssel wird nie gespeichert, sondern in so viele Anteile zerlegt, wie Personen beteiligt sind. Erst alle Anteile zusammen ergeben den Schlüssel, und das nur für eine einzige Entschlüsselung.
2. **Löschen kann jeder allein.** Wer eine Datei löscht, vernichtet Geheimtext und Schlüsselanteile. Niemand muss zustimmen. Für intime Aufnahmen nach einer Trennung sieht der Bundesgerichtshof das genauso (Urteil vom 13.10.2015, VI ZR 271/14).
3. **Jede Ansicht trägt einen Namen.** Kein Download, kein Kopieren. Weil sich ein Bildschirm immer abfilmen lässt, liegt beim Ansehen ein Wasserzeichen mit Name und Uhrzeit über dem Inhalt.

## Wofür

- **Paare:** private Fotos und Videos, die nur gemeinsam geöffnet werden.
- **Film und Serie:** Drehbücher und Dailies für Cast und Crew, ohne Datei zum Weiterleiten.
- **Agenturen und Design:** Entwürfe vor dem Launch zeigen, ohne sie herauszugeben.

## Aufbau

```
index.html            Demo-Seite, strenge Content-Security-Policy (keine Netzwerkzugriffe)
src/crypto.js         Kryptokern: seal, open, splitKey, combineKey, wipe
src/app.js            Demo-Oberfläche: Freigabe, Viewer mit Wasserzeichen, Löschen
src/style.css         Gestaltung
test/crypto.test.js   Tests für den Kryptokern (node --test)
```

### Kryptokern in Kürze

```js
import { seal, open } from "./src/crypto.js";

const box = await seal(bytes, 2, dateiId);   // { ciphertext, iv, shares: [a, b] }
const klar = await open(box, box.shares, dateiId);
await open(box, [box.shares[0]], dateiId);   // wirft: ein Anteil allein öffnet nichts
```

- AES-256-GCM über die Web-Crypto-Schnittstelle, 96-Bit-Zufalls-IV pro Datei.
- Schlüsselteilung n-von-n per XOR. Jeder einzelne Anteil ist gleichverteiltes Rauschen.
- Die Datei-ID geht als Zusatzdaten (AAD) in die Prüfung ein, damit Geheimtexte nicht zwischen Dateien vertauscht werden können.
- Schlüsselmaterial wird nach Gebrauch mit Nullen überschrieben, soweit JavaScript das zulässt.

## Was fehlt bis zur echten App

- **Geräteschlüssel:** Jeder Anteil muss verschlüsselt auf dem Gerät seines Besitzers liegen (z. B. X25519 plus Secure Enclave oder Android Keystore). In der Demo sitzen alle im selben Browser.
- **Server:** Ein Dienst, der nur Geheimtext und verschlüsselte Anteile vermittelt, gehostet in Deutschland.
- **Handy-Apps:** Nur sie können Screenshots sperren (Android `FLAG_SECURE`) oder erkennen (iOS). Eine Webseite kann das nicht.
- **Widerruf und Einladungen:** Einladung per Code, Gerätewechsel, Zugriff entziehen.
- **k-von-n:** Für Teams eine Schwelle statt „alle“, z. B. mit Shamir Secret Sharing.
- **Audit:** Unabhängige Prüfung von Protokoll und Code.

Grenzen, die bleiben: Wer etwas sehen darf, kann es abfilmen. Das Wasserzeichen macht das nachvollziehbar, nicht unmöglich. Details in [SECURITY.md](SECURITY.md).

## Mitmachen

Fehler, Ideen und Pull Requests sind willkommen. Für Beiträge gilt die [Beitragsvereinbarung (CLA)](CLA.md), Details in [CONTRIBUTING.md](CONTRIBUTING.md). Sicherheitslücken bitte nicht öffentlich melden, sondern wie in [SECURITY.md](SECURITY.md) beschrieben.

## Lizenz

[GNU AGPL-3.0](LICENSE). Du darfst den Code nutzen, ändern und weitergeben. Wer eine geänderte Fassung als Online-Dienst betreibt, muss den Quellcode dieser Fassung ebenfalls offenlegen. Für Firmen, die das nicht können, gibt es auf Anfrage eine kommerzielle Lizenz.

---

## English

**Vitreo** (from Latin *vitreus*, made of glass) is an end-to-end encrypted vault where content can be viewed but not taken: every file needs the consent of all participants to open, anyone can delete on their own, and every view is watermarked with the viewer's name. This repository is an early prototype: real AES-256-GCM with n-of-n key splitting in the browser, a simulated two-person demo, no server and no audit yet. Run `python3 -m http.server` and open the page, or `npm test` for the crypto tests. Licensed under AGPL-3.0.
