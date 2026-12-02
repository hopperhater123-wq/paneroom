# Sicherheit

## Status

Vitreo ist ein Prototyp. Es gab kein Sicherheitsaudit. Die Demo speichert nichts dauerhaft und sendet nichts: Die Content-Security-Policy in `index.html` verbietet jeden Netzwerkzugriff.

## Was geschützt ist

- **Inhalt:** AES-256-GCM, ein frischer Schlüssel und ein frischer IV pro Datei.
- **Schlüssel:** n-von-n-Teilung per XOR. Weniger als alle Anteile verraten nichts über den Schlüssel.
- **Integrität:** GCM erkennt veränderte Geheimtexte. Die Datei-ID wird als AAD mitgeprüft.
- **Löschen:** Geheimtext und Anteile werden überschrieben. Ohne Anteile ist der Geheimtext unlesbar.

## Was nicht geschützt ist

- **Abfilmen und Abschreiben.** Wer etwas sehen darf, kann es mit einer zweiten Kamera aufnehmen. Das Wasserzeichen macht die Quelle erkennbar, verhindert die Aufnahme aber nicht.
- **Screenshots im Browser.** Webseiten können Screenshots weder sperren noch zuverlässig erkennen. Das Verschwimmen bei Fokusverlust ist nur eine Hürde.
- **Kompromittierte Geräte.** Schadsoftware auf einem Gerät, das gerade entschlüsselt, sieht den Klartext.
- **Speicherreste.** JavaScript garantiert nicht, dass Kopien im Speicher verschwinden. `wipe()` überschreibt nur die Arrays, die wir kontrollieren.
- **Demo-Aufbau.** In der Demo liegen alle Anteile im selben Browser. Die Freigabe zu zweit ist dort nur gespielt.

## Selbst geprüft (Dezember 2026)

- **Keine Netzwerkzugriffe:** Ein automatisierter Durchlauf aller Abläufe erzeugt keine einzige Anfrage nach außen. Die Content-Security-Policy würde jede verbieten.
- **Kein Einschleusen von Code:** Dateinamen und Titel werden vor der Anzeige maskiert. Getestet mit einem Dateinamen, der HTML und JavaScript enthält.
- **Einbetten:** Die Seite blendet sich aus, wenn eine fremde Seite sie einbettet (Schutz vor Clickjacking). GitHub Pages erlaubt keine eigenen HTTP-Header, deshalb geschieht das per Skript und nicht per `frame-ancestors`.
- **Entschlüsseln:** nur mit gültiger, noch nicht verbrauchter Freigabe. Doppelklicks öffnen den Viewer nicht doppelt. Bei Bildern, Videos und Audio wird der Klartext sofort nach Übergabe an den Player überschrieben.
- **Einladecodes:** gleichverteilt, ohne Modulo-Verzerrung.

## Lücke melden

Bitte keine öffentlichen Issues für Sicherheitslücken. Nutze stattdessen die Funktion „Report a vulnerability“ unter *Security* in diesem GitHub-Repository. Wir antworten so schnell wie möglich und nennen dich auf Wunsch im Changelog.
