# Sicherheit von Paneroom: Umsetzung und Entwurf

Stand: 5. Dezember 2026. Der Entwurf 0.1 vom 2. Dezember steht weiter unten. Was davon in der öffentlichen Beta umgesetzt ist und wo sie abweicht, steht direkt hier. Nichts davon ist unabhängig geprüft. Kommentare und Einwände bitte per E-Mail an hallo@paneroom.com oder als Issue.

## Umsetzung in der Beta

Code: `app/keys.js` (Schlüssel), `app/app.js` (Abläufe), `supabase/` (Tabellen, Zeilenregeln, Serverfunktionen, Gegenproben).

**Konto.** Aus Passwort und E-Mail leitet der Browser mit PBKDF2-SHA-256 (600 000 Runden, Salz `paneroom-v1|<E-Mail>`) ein Hauptgeheimnis ab. HKDF macht daraus zwei Werte: das Anmeldegeheimnis, das Supabase Auth statt des Passworts bekommt, und einen AES-256-GCM-Schlüssel für den privaten Kontoschlüssel. Jedes Konto hat ein ECDH-Schlüsselpaar (P-256). Der private Teil liegt nur verschlüsselt auf dem Server, gebunden an die Konto-ID. Im Browser ist er nicht exportierbar und lebt nur im Speicher des Tabs. Neu laden heißt neu anmelden. Ein vergessenes Passwort lässt sich nicht zurücksetzen.

**Räume und Dateien.** Jeder Raum und jede Datei hat einen eigenen zufälligen AES-256-GCM-Schlüssel. Raumname, Dateiname und Dateityp sind damit verschlüsselt. Für jede freigegebene Person wird der Schlüssel einzeln verpackt: ECDH mit einem Einmal-Schlüssel, HKDF (Salz: öffentlicher Einmal-Schlüssel), AES-GCM. Jede Verpackung trägt als Zusatzdaten Objekt und Person, zum Beispiel `file key|<Datei>|<Person>`, und lässt sich nicht umhängen.

**Einladen.** Abweichung vom Entwurf: Leser brauchen ein kostenloses Konto. Der Ersteller erzeugt für jede Person einen Link mit 32 zufälligen Bytes im Fragment. Der Server kennt nur den SHA-256-Hash. Wer den Link annimmt, wird als wartend eingetragen. Der Ersteller sieht E-Mail-Adresse und Kontoname und gibt frei. Erst dann verpackt sein Browser Raum- und Dateischlüssel für diese Person. Ein abgefangener Link führt also nicht von allein zu den Dateien.

**Ansehen und Protokoll.** Eingeladene Personen haben keinen Lesezugriff auf den Speicher. Die Serverfunktion `open-file` prüft die Freigabe, schreibt das Öffnen ins Protokoll und gibt einen Link aus, der 60 Sekunden gilt. Die Dauer meldet der Browser beim Schließen, sie ist also eine Angabe des Lesers. Der Viewer legt Name, E-Mail-Adresse und Uhrzeit über die Ansicht, zeigt PDFs nur als Bild ohne Textebene und blendet die Ansicht aus, wenn das Fenster den Fokus verliert.

**Zugang beenden.** Der Ersteller löscht die Mitgliedschaft. Der Server löscht damit alle verpackten Schlüssel dieser Person und gibt ihr keine Dateien mehr aus. Raumschlüssel werden dabei nicht erneuert. Wer früher Zugang hatte, kennt alte Schlüssel, bekommt aber keinen Geheimtext mehr.

**Server.** Supabase in Frankfurt am Main (`eu-central-1`). Zeilenregeln für jede Tabelle, Spaltenrechte für Änderungen, Grenzen je Konto. Die Hilfsfunktionen der Regeln liegen außerhalb der öffentlichen API. `supabase/tests/rls.sql` enthält 29 Gegenproben mit drei Testpersonen.

**Was der Server sieht.** E-Mail-Adresse und Kontoname, öffentliche Schlüssel, Dateigrößen, Zeitpunkte, wer zu welchem Raum gehört, wer wann welche Datei geöffnet hat, und beim Anmelden die IP-Adresse.

**Bekannte Schwächen der Beta.** Die App kommt als Webseite. Wer paneroom.com ausliefert, könnte veränderten Code ausliefern. E-Mail-Adressen werden beim Anlegen nicht bestätigt, darum zeigt die Freigabe die Adresse nur als Hinweis. Ein Wasserzeichen im Browser lässt sich umgehen. Es gibt noch kein Audit.

# Entwurf 0.1 vom 2. Dezember 2026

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
