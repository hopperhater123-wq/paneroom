# Sicherheitsentwurf für die erste echte Version

Stand: 2. Dezember 2026, Entwurf 0.1. Noch nicht umgesetzt und noch nicht geprüft. Kommentare und Einwände bitte als Issue.

Dieser Entwurf prüft, ob sich die Anforderungen des MVP vertragen: echte Ende-zu-Ende-Verschlüsselung, PDF und Bilder im Browser, Wasserzeichen mit Namen, kostenlose Leser ohne Konto, Zugriff entziehen und Hosting in der EU. Das Ergebnis vorweg: Es geht, aber mit drei Grenzen, die Paneroom offen sagen muss. Sie stehen im Abschnitt „Grenzen“.

## Ziele

1. **Der Server sieht keine Inhalte.** Er speichert nur Geheimtext, verschlüsselte Schlüssel und Metadaten.
2. **Leser brauchen kein Konto.** Ein Einladungslink reicht.
3. **Jede Ansicht trägt Namen und Uhrzeit des Lesers.**
4. **Der Eigentümer kann Zugriff entziehen und löschen.**
5. **Alles läuft im Browser.** Apps für iPhone und Android kommen später und nutzen dasselbe Protokoll.

Nicht-Ziele: Schutz gegen Abfilmen, Schutz gegen einen manipulierten Browser des Lesers, DRM.

## Bausteine

| Baustein | Wahl | Grund |
| --- | --- | --- |
| Symmetrische Verschlüsselung | AES-256-GCM, 96-Bit-Zufalls-IV | in allen Browsern über Web Crypto, schon im Kryptokern getestet |
| Schlüsselaustausch | ECDH P-256 | in allen Browsern über Web Crypto. X25519 als spätere Option |
| Signaturen | ECDSA P-256 | Einladungen und Namen fälschungssicher machen |
| Schlüsselableitung | HKDF-SHA-256 | aus ECDH-Ergebnissen Schlüssel ableiten |
| PDF-Anzeige | pdf.js, rendert auf Canvas | der Leser bekommt Pixel, keine PDF-Datei |
| Server | Postgres und S3-kompatibler Speicher in Frankfurt, zum Beispiel Hetzner oder Supabase | EU-Hosting |

## Schlüssel

- **Gerätschlüssel.** Jedes Gerät eines Eigentümers erzeugt ein Schlüsselpaar für ECDH und eines für Signaturen. Der private Teil verlässt das Gerät nie und liegt als nicht exportierbarer Web-Crypto-Schlüssel in IndexedDB.
- **Projektschlüssel.** Jeder Projektraum hat einen symmetrischen Schlüssel. Er liegt auf dem Server nur verschlüsselt, einmal pro berechtigtem Gerät.
- **Dateischlüssel.** Jede Datei hat einen eigenen Schlüssel. Er ist mit dem Projektschlüssel verschlüsselt. Dateiname und Typ sind mit verschlüsselt.

## Ablauf

1. **Hochladen.** Der Browser des Eigentümers erzeugt den Dateischlüssel, verschlüsselt die Datei und lädt nur den Geheimtext hoch. Der Dateischlüssel geht mit dem Projektschlüssel verschlüsselt mit.
2. **Einladen.** Der Eigentümer gibt Name und E-Mail des Lesers ein. Sein Browser erzeugt ein Einladungsgeheimnis und verschlüsselt damit ein Paket aus Projektschlüssel, Name des Lesers und Signatur des Eigentümers. Das Geheimnis steht im Link hinter dem `#`. Browser schicken diesen Teil nie an den Server.
3. **Öffnen.** Der Leser öffnet den Link. Sein Browser holt das Paket, entschlüsselt es mit dem Geheimnis aus dem Link, prüft die Signatur und erzeugt einen eigenen Gerätschlüssel. Danach verschlüsselt er den Projektschlüssel für dieses Gerät neu und meldet das Gerät an. Der Link ist damit verbraucht.
4. **Ansehen.** Der Browser holt Geheimtext und Dateischlüssel, entschlüsselt lokal und zeigt das Ergebnis auf einem Canvas. Das Wasserzeichen mit dem signierten Namen und der Uhrzeit wird in dieselben Pixel gezeichnet. Ein Screenshot enthält es deshalb immer.
5. **Protokoll.** Der Server notiert, welches Gerät wann welchen Dateischlüssel geholt hat. Er sieht dabei keine Inhalte.
6. **Entziehen.** Der Eigentümer sperrt das Gerät. Der Server liefert ihm nichts mehr aus. Zusätzlich erzeugt der Eigentümer einen neuen Projektschlüssel und verschlüsselt alle Dateischlüssel damit neu. Die Dateien selbst müssen dafür nicht neu verschlüsselt werden.
7. **Löschen.** Der Server löscht Geheimtext und alle verschlüsselten Schlüssel. Ohne Schlüssel bleiben Sicherungskopien des Geheimtexts unlesbar.

Für den Bereich Private & Personal kommt eine Regel dazu: Der Dateischlüssel wird in Anteile zerlegt, einer pro Person. Zum Ansehen muss jede Person ihren Anteil freigeben. Das ist die Freigabe aus der heutigen Demo, nur über echte Geräte.

## Grenzen

1. **Entziehen wirkt nur nach vorn.** Was ein Leser schon gesehen hat, kann er abgefilmt oder sich gemerkt haben. Dateischlüssel, die sein Browser schon geholt hat, kann ein technisch versierter Leser behalten. Gegen dieses Risiko hilft nur, dass das Wasserzeichen die Quelle zeigt.
2. **Das Wasserzeichen ist nicht fälschungssicher.** Ein Leser mit Entwicklerwerkzeugen kann den Browser so verändern, dass er ohne Wasserzeichen anzeigt. Ein forensisches Wasserzeichen, das der Server einbettet, ist mit Ende-zu-Ende-Verschlüsselung nicht vereinbar, weil der Server den Inhalt nie sieht.
3. **Der Server sieht Metadaten.** Dazu gehören Dateigrößen, Zeitpunkte, Zahl der Leser und deren E-Mail-Adressen, wenn Einladungen per Mail verschickt werden. Inhalte und Dateinamen sieht er nicht.
4. **Der Link ist so geheim wie der Kanal.** Wer den Link vor dem Leser öffnet, bekommt den Zugang. Abhilfe: Der Eigentümer bestätigt jedes neue Gerät mit einem Klick, bevor es Schlüssel erhält. Für Film-Projekte sollte das die Voreinstellung sein.
5. **Der Code kommt vom Server.** Eine Web-App lädt ihren Code bei jedem Besuch neu. Ein kompromittierter Server könnte veränderten Code ausliefern. Offener Code, Subresource Integrity und später die Apps aus den Stores mindern das Risiko, beseitigen es aber nicht.

## Was Paneroom daraus sagen darf

- Erlaubt: „Unser Server speichert nur verschlüsselte Dateien. Entschlüsselt wird auf den Geräten der Eingeladenen.“
- Erlaubt: „Jede Ansicht zeigt Name und Uhrzeit des Lesers. Abgefilmtes Material verrät seine Quelle.“
- Nicht erlaubt: „Kopieren unmöglich“, „100 % sicher“, „forensisches Wasserzeichen“.
- Vergleiche mit anderen Anbietern nur nach Prüfung von deren Unterlagen. Serverseitige Verschlüsselung ist nicht Ende-zu-Ende.

## Offene Fragen für die Prüfung

1. Reicht ECDH P-256, oder lohnt X25519 trotz älterer Browser?
2. Soll die Gerätebestätigung durch den Eigentümer Pflicht sein?
3. Wie lange darf ein Dateischlüssel im Speicher des Lesers bleiben, und wie erzwingen wir das?
4. Wie sichern Eigentümer ihre Schlüssel, wenn das einzige Gerät verloren geht? Vorschlag: ein Wiederherstellungsschlüssel zum Ausdrucken.

## Reihenfolge

1. Diesen Entwurf prüfen lassen, öffentlich als Issue und wenn möglich durch eine kundige Person.
2. Klickbare Demo der App im dunklen Design, ohne Server, mit den Abläufen oben.
3. Erst danach Server und echte Konten.
