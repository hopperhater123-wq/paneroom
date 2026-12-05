# Sicherheit

## Stand

Paneroom ist eine öffentliche Beta, und es gab noch kein Sicherheitsaudit. Wie die App verschlüsselt, was der Server sieht und wo die Grenzen liegen, steht in [docs/security-design.md](docs/security-design.md). Die Regeln des Servers und ihre Gegenproben liegen in `supabase/`.

Die folgenden Abschnitte beschreiben die Demo. Sie speichert nichts dauerhaft und sendet nichts. Die Content-Security-Policy in `demo/index.html` verbietet jeden Netzwerkzugriff. Die Website nutzt dieselbe strenge Regel und lädt nichts von fremden Servern.

## Was geschützt ist

- **Inhalt.** Paneroom verschlüsselt mit AES-256-GCM und erzeugt für jede Datei einen neuen Schlüssel und einen neuen IV.
- **Schlüssel.** Paneroom teilt jeden Schlüssel per XOR in n Anteile, von denen alle n nötig sind. Fehlt auch nur ein Anteil, verraten die übrigen nichts über den Schlüssel.
- **Integrität.** GCM erkennt veränderte Geheimtexte. Die Datei-ID fließt als AAD in die Prüfung ein.
- **Löschen.** Paneroom überschreibt Geheimtext und Anteile. Ohne Anteile bleibt der Geheimtext unlesbar.

## Was nicht geschützt ist

- **Abfilmen und Abschreiben.** Wer etwas sehen darf, kann es mit einer zweiten Kamera aufnehmen. Das Wasserzeichen zeigt die Quelle, verhindert die Aufnahme aber nicht.
- **Screenshots im Browser.** Eine Webseite kann Screenshots weder sperren noch zuverlässig erkennen. Das Verschwimmen bei Fokusverlust ist nur eine Hürde.
- **Kompromittierte Geräte.** Schadsoftware auf einem Gerät, das gerade entschlüsselt, sieht den Klartext.
- **Speicherreste.** JavaScript garantiert nicht, dass Kopien im Speicher verschwinden. `wipe()` überschreibt nur die Arrays, die Paneroom selbst verwaltet.
- **Teilen aus der Galerie.** Was über das Teilen-Menü kommt, liegt kurz unverschlüsselt im Cache des Browsers. Die Seite verschlüsselt die Dateien beim nächsten Laden und löscht die Kopie sofort. Stürzt der Browser genau dazwischen ab, bleibt die Kopie bis zum nächsten Teilen liegen.
- **Aufbau der Demo.** In der Demo liegen alle Anteile im selben Browser. Die Freigabe zu zweit ist dort nur gespielt.

## Selbst geprüft im Dezember 2026

- **Keine Netzwerkzugriffe.** Ein automatischer Durchlauf aller Abläufe erzeugte keine einzige Anfrage nach außen. Die Content-Security-Policy würde jede verbieten.
- **Kein eingeschleuster Code.** Paneroom maskiert Dateinamen und Titel vor der Anzeige. Getestet wurde das mit einem Dateinamen, der HTML und JavaScript enthält.
- **Einbetten.** Bettet eine fremde Seite die Demo ein, blendet sie sich aus. Das schützt vor Clickjacking. GitHub Pages erlaubt keine eigenen HTTP-Header. Deshalb erledigt das ein Skript und nicht die Regel `frame-ancestors`.
- **Entschlüsseln.** Paneroom entschlüsselt nur mit einer gültigen Freigabe, die noch nicht verbraucht ist. Ein Doppelklick öffnet den Viewer nicht doppelt. Bei Bildern, Videos und Audio überschreibt Paneroom den Klartext, sobald der Player ihn übernommen hat.
- **Einladecodes.** Die Codes sind gleichverteilt und ohne Modulo-Verzerrung.

## Lücke melden

Melde Sicherheitslücken bitte nicht in öffentlichen Issues. Schreib stattdessen eine E-Mail an hallo@paneroom.com mit dem Betreff „Sicherheitslücke“. Beschreib, was du gefunden hast und wie es sich nachstellen lässt. Wir antworten innerhalb von drei Werktagen und nennen dich auf Wunsch im Changelog. Dieselbe Adresse steht maschinenlesbar in https://paneroom.com/.well-known/security.txt.
