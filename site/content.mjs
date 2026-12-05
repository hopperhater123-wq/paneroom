// Paneroom – Inhalte der Website, Deutsch und Englisch
// SPDX-License-Identifier: AGPL-3.0-only
//
// Jede Seite ist eine Funktion, die mit dem Kontext `c` aufgerufen wird:
//   c.href(slug)  relativer Link auf eine Seite derselben Sprache
//   c.root        relativer Pfad zur Wurzel der Website
//   c.cfg         Inhalte aus config.mjs
// Regeln für alle Texte: ganze Sätze, aktiv, keine Versprechen, die der Stand nicht hergibt.

export const SLUGS = ["", "film-media", "agencies-teams", "private-personal", "how-it-works", "security", "faq", "roadmap", "about", "contact", "imprint", "privacy"];

export const UI = {
  de: {
    lang: "de", locale: "de_DE", other: "en", otherName: "English", switchLabel: "Diese Seite auf Englisch",
    skip: "Zum Inhalt springen", menu: "Menü", home: "Paneroom Startseite",
    nav: { "how-it-works": "Produkt", "#use-cases": "Lösungen", security: "Sicherheit", faq: "FAQ" },
    cta: "Kostenlos starten", login: "Anmelden",
    footer: {
      status: "Paneroom ist eine öffentliche Beta: kostenlos, im Browser, vorerst auf Deutsch.", app: "Zur App",
      product: "Produkt", areas: "Bereiche", company: "Paneroom", legal: "Rechtliches",
      demo: "Demo im Browser", source: "Quellcode auf GitHub",
      imprint: "Impressum", privacy: "Datenschutz",
      license: "Open Source unter AGPL-3.0",
    },
    names: { "": "Start", "film-media": "Film & Media", "agencies-teams": "Agenturen & Teams", "private-personal": "Privat & Persönlich", "how-it-works": "So funktioniert es", security: "Sicherheit", faq: "FAQ", roadmap: "Roadmap", about: "Über Paneroom", contact: "Kontakt", imprint: "Impressum", privacy: "Datenschutz" },
    missing: "Angabe fehlt",
    notFound: { title: "Seite nicht gefunden", text: "Diese Adresse gibt es nicht oder nicht mehr.", back: "Zur Startseite" },
  },
  en: {
    lang: "en", locale: "en_GB", other: "de", otherName: "Deutsch", switchLabel: "This page in German",
    skip: "Skip to content", menu: "Menu", home: "Paneroom home",
    nav: { "how-it-works": "Product", "#use-cases": "Use cases", security: "Security", faq: "FAQ" },
    cta: "Start free", login: "Sign in",
    footer: {
      status: "Paneroom is a public beta: free, in your browser, in German for now.", app: "Open the app",
      product: "Product", areas: "Use cases", company: "Paneroom", legal: "Legal",
      demo: "Browser demo", source: "Source code on GitHub",
      imprint: "Legal notice", privacy: "Privacy policy",
      license: "Open source under AGPL-3.0",
    },
    names: { "": "Home", "film-media": "Film & Media", "agencies-teams": "Agencies & Teams", "private-personal": "Private & Personal", "how-it-works": "How it works", security: "Security", faq: "FAQ", roadmap: "Roadmap", about: "About Paneroom", contact: "Contact", imprint: "Legal notice", privacy: "Privacy policy" },
    missing: "Missing",
    notFound: { title: "Page not found", text: "This address does not exist or no longer exists.", back: "Go to the home page" },
  },
};

// Bild im Kopf der Startseite: ein Drehbuch im geschützten Viewer, mit dem Namen der Person, die es liest.
// Verliert das Fenster den Fokus, verschwimmt die Seite (site.js setzt dann html.away). Das ist die echte Funktion.
export const pane = (lang) => {
  const de = lang === "de";
  const t = de ? {
    file: "Drehbuch_Staffel2_Folge03.pdf", head: "INT. SCHNITTRAUM. NACHT.",
    action: "Ein enger Raum. Bildschirme flackern. Auf dem Tisch liegen ausgedruckte Fassungen.",
    lines: [["ANNA", "Zeig mir die letzte Einstellung noch mal."], ["SCHNITTASSISTENT", "Die Zeitcodes springen. Wir verlieren Bilder."], ["ANNA", "Dann suchen wir sie. Bild für Bild."]],
    wm: "Ansicht: J. Weber, 21:14", status: ["Wasserzeichen aktiv", "Unschärfe ohne Fokus", "Download deaktiviert"],
    cap: "Beispiel: eine Drehbuchseite im Viewer von Paneroom. Über der Seite stehen Name und Uhrzeit der Person, die sie liest.",
  } : {
    file: "Script_Season2_Ep03.pdf", head: "INT. EDIT SUITE. NIGHT.",
    action: "A cramped room. Monitors flicker. Printed drafts cover the desk.",
    lines: [["ANNA", "Show me the last shot again."], ["ASSISTANT EDITOR", "The timecodes jump. We are losing frames."], ["ANNA", "Then we find them. Frame by frame."]],
    wm: "Viewed by J. Weber, 21:14", status: ["Watermark on", "Blur when out of focus", "Download disabled"],
    cap: "Example: a script page in the Paneroom viewer. The name and time of the person reading it lie over the page.",
  };
  return `<figure class="viewer">
  <div class="viewer-bar" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M7 3h7l5 5v13H7z M14 3v5h5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg><span class="viewer-file">${t.file}</span><span class="viewer-pages">1 / 48</span></div>
  <div class="viewer-page" aria-hidden="true">
    <p class="sp-head">${t.head}</p>
    <p class="sp-action">${t.action}</p>
    ${t.lines.map(([who, line]) => `<p class="sp-char">${who}</p><p class="sp-line">${line}</p>`).join("")}
    <p class="viewer-wm">${t.wm}</p>
  </div>
  <ul class="viewer-status" aria-hidden="true">${t.status.map(x => `<li>${x}</li>`).join("")}</ul>
  <figcaption class="sr">${t.cap}</figcaption>
</figure>`;
};

// Symbole für die Funktionskarten, Linien in currentColor
const ICON = {
  people: '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><path d="M3 19c.6-3.3 3-5 6-5s5.4 1.7 6 5"/><circle cx="17" cy="9" r="2.4"/><path d="M16 14.2c2.6.2 4.4 1.7 5 4.8"/></svg>',
  mark: '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h5"/><path d="M7.5 17.5l9-3.5"/></svg>',
  eye: '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg>',
};
const features = (items) => `<ul class="features">${items.map(([icon, h, p]) => `<li class="feature"><span class="feature-icon">${ICON[icon]}</span><div><h3>${h}</h3><p>${p}</p></div></li>`).join("")}</ul>`;
const play = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10 8.5v7l6-3.5z" fill="currentColor"/></svg>';

const steps = (items) => `<ol class="steps">${items.map(([h, p]) => `<li><h3>${h}</h3><p>${p}</p></li>`).join("")}</ol>`;
const cards = (items) => `<ul class="cards">${items.map(([h, p, link]) => `<li class="card"><h3>${h}</h3><p>${p}</p>${link || ""}</li>`).join("")}</ul>`;
const milestones = (items) => `<ol class="milestones">${items.map(([h, p, st]) => `<li><div><h3>${h}</h3><p>${p}</p></div><span class="badge ${st[0]}">${st[1]}</span></li>`).join("")}</ol>`;
const faqList = (items) => `<div class="faq">${items.map(([q, a]) => `<div class="qa"><h3>${q}</h3><p>${a}</p></div>`).join("")}</div>`;
const status = (rows, head) => `<div class="table-wrap"><table class="status"><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${rows.map(([a, b, s]) => `<tr><th scope="row">${a}</th><td>${b}</td><td><span class="badge ${s[0]}">${s[1]}</span></td></tr>`).join("")}</tbody></table></div>`;

// Sicherheitslücken gehen per E-Mail ein; ohne Adresse bleibt nur die Sicherheitsrichtlinie auf GitHub
const reportHref = (c, subject) => c.cfg.CONTACT_EMAIL ? `mailto:${c.cfg.CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}` : `${c.cfg.REPO_URL}/security`;

const ctaBand = (c, h, p, btn, href = c.href("contact")) => `<section class="band dark"><div class="wrap band-inner"><div><h2>${h}</h2><p>${p}</p></div><a class="btn lime" href="${href}">${btn}</a></div></section>`;
const appStart = (c) => `${c.root}app/#/signup`;

// Gemeinsame Fakten zum Stand, damit beide Sprachen dasselbe sagen
const STATE = {
  de: { done: ["done", "Umgesetzt"], dev: ["dev", "In Arbeit"], plan: ["plan", "Geplant"] },
  en: { done: ["done", "Built"], dev: ["dev", "In progress"], plan: ["plan", "Planned"] },
};

const securityRows = {
  de: [
    ["Verschlüsselung im Browser", "AES-256-GCM, ein eigener Schlüssel pro Datei. Läuft in der App und in der Demo und ist mit 18 Tests geprüft.", STATE.de.done],
    ["Schlüssel je Person", "Jedes Konto hat ein eigenes Schlüsselpaar. Raum- und Dateischlüssel werden für jede freigegebene Person einzeln verpackt. Wird ein Zugang beendet, löscht der Server genau diese Verpackungen.", STATE.de.done],
    ["Passwort bleibt im Browser", "Aus dem Passwort entstehen im Browser zwei Werte: einer zum Anmelden und einer, der den privaten Schlüssel schützt. Das Passwort selbst geht nicht an den Server.", STATE.de.done],
    ["Wasserzeichen mit Namen", "In der App liegen Name, E-Mail-Adresse und Uhrzeit der Person über jeder Ansicht.", STATE.de.done],
    ["Konten und Server in der EU", "Konten, verschlüsselte Dateien und verpackte Schlüssel liegen bei Supabase in Frankfurt am Main.", STATE.de.done],
    ["Zugriffsprotokoll", "Jedes Öffnen durch eine eingeladene Person schreibt der Server mit: wer, welche Datei, wann. Die Dauer meldet der Browser beim Schließen.", STATE.de.done],
    ["Schlüssel in Anteilen", "Im privaten Tresor der Demo öffnet sich eine Datei erst, wenn alle Beteiligten ihren Anteil geben. In der App kommt das später.", STATE.de.dev],
    ["Apps für iPhone und Android", "Nur Apps können Screenshots sperren oder erkennen.", STATE.de.plan],
    ["Unabhängige Prüfung", "Ein Audit von Protokoll und Code steht noch aus.", STATE.de.plan],
  ],
  en: [
    ["Encryption in the browser", "AES-256-GCM with its own key for every file. It runs in the app and in the demo and is covered by 18 tests.", STATE.en.done],
    ["Keys per person", "Every account has its own key pair. Space and file keys are wrapped separately for every approved person. When access ends, the server deletes exactly those wrapped keys.", STATE.en.done],
    ["Your password stays in the browser", "The browser derives two values from your password: one to sign in and one that protects your private key. The password itself never goes to the server.", STATE.en.done],
    ["Watermark with the viewer's name", "In the app, the person's name, email address and the time lie over every view.", STATE.en.done],
    ["Accounts and servers in the EU", "Accounts, encrypted files and wrapped keys are stored with Supabase in Frankfurt am Main.", STATE.en.done],
    ["Access log", "Every time an invited person opens a file, the server records who, which file and when. The browser reports the duration on closing.", STATE.en.done],
    ["Keys split into shares", "In the private vault of the demo, a file only opens once everyone involved gives their share. This comes to the app later.", STATE.en.dev],
    ["Apps for iPhone and Android", "Only apps can block or detect screenshots.", STATE.en.plan],
    ["Independent review", "An audit of the protocol and the code is still to come.", STATE.en.plan],
  ],
};

const faqItems = {
  de: [
    ["Was ist Paneroom?", "Paneroom ist ein Raum zum Teilen vertraulicher Dateien. Eingeladene Personen sehen Drehbücher, Entwürfe oder Fotos an, bekommen aber keine Datei, die sie weiterleiten könnten."],
    ["Für wen ist Paneroom gedacht?", "Für kleine Film- und Serienproduktionen, für Agenturen und Teams und für Menschen, die private Erinnerungen bewusst teilen wollen."],
    ["Wie funktioniert das Teilen?", "Du legst einen Raum an, lädst Dateien hoch und erstellst für jede Person einen eigenen Einladungslink. Wer ihn öffnet, legt ein kostenloses Konto an, und du gibst die Person frei. Sie sieht die Dateien im Browser, mit ihrem Namen als Wasserzeichen."],
    ["Wer kann auf Inhalte zugreifen?", "Nur Personen, die du eingeladen und freigegeben hast. Bevor du freigibst, siehst du ihre E-Mail-Adresse. Erst mit der Freigabe bekommen sie Schlüssel."],
    ["Wie werden Inhalte geschützt?", "Dein Browser verschlüsselt Dateien, Dateinamen, Raumnamen und die Namen im Wasserzeichen, bevor etwas hochgeladen wird. Der Server speichert nur Geheimtext. Er sieht Metadaten wie E-Mail-Adressen, Dateigrößen und Zeitpunkte."],
    ["Kann ich einen Zugriff widerrufen?", "Ja. Beendest du einen Zugang, löscht der Server die Schlüssel dieser Person und liefert ihr nichts mehr aus. Was sie vorher gesehen hat, kann sie sich gemerkt oder abgefilmt haben."],
    ["Was bedeutet Ende-zu-Ende-Verschlüsselung?", "Nur die Geräte der Beteiligten können Inhalte entschlüsseln. Der Server speichert verschlüsselte Daten und kann sie nicht lesen. So arbeitet die Beta. Unabhängig geprüft ist das noch nicht, und die App kommt als Webseite, deren Code du dem Server von paneroom.com glauben musst."],
    ["Kann Paneroom Screenshots verhindern?", "Nein, nicht vollständig. Eine Webseite kann Screenshots nicht verhindern. Apps können sie auf Android sperren und auf dem iPhone erkennen. Gegen das Abfilmen mit einem zweiten Gerät hilft nur das Wasserzeichen, das die Quelle zeigt."],
    ["Wo werden Daten gespeichert?", "Bei Supabase in Frankfurt am Main. Dort liegen Konten, verschlüsselte Dateien und verpackte Schlüssel. Die Demo hat keinen Server und speichert nur in deinem Browser."],
    ["Ist Paneroom schon verfügbar?", "Ja, als öffentliche Beta im Browser, kostenlos und vorerst auf Deutsch. Apps für iPhone und Android kommen später."],
    ["Was kostet Paneroom?", "In der Beta nichts. Jedes Konto hat bis zu 20 Räume, 40 Dateien und 200 MB, eine Datei darf bis zu 25 MB groß sein. Preise für später stehen noch nicht fest."],
    ["Wie kann ich Paneroom testen?", "Leg ein kostenloses Konto an oder öffne zuerst die Demo, die ohne Konto läuft. Für einen begleiteten Test mit deiner Produktion schreib uns über die Kontaktseite."],
    ["Was passiert, wenn ich mein Passwort vergesse?", "Dann sind deine Schlüssel und Dateien verloren. Paneroom kennt dein Passwort nicht und kann es nicht zurücksetzen. Darum steht das beim Anlegen des Kontos ausdrücklich da."],
    ["Wie nehme ich Kontakt auf?", "Über die Kontaktseite oder per E-Mail an hallo@paneroom.com."],
  ],
  en: [
    ["What is Paneroom?", "Paneroom is a space for sharing confidential files. Invited people view scripts, designs or photos, but they never receive a file they could forward."],
    ["Who is Paneroom for?", "For small film and series productions, for agencies and teams, and for people who want to share private memories with care."],
    ["How does sharing work?", "You create a space, upload files and create a personal invitation link for every person. Whoever opens it creates a free account, and you approve them. They see the files in the browser, with their name as a watermark."],
    ["Who can access content?", "Only people you invited and approved. Before you approve, you see their email address. Only with your approval do they receive keys."],
    ["How is content protected?", "Your browser encrypts files, file names, space names and the names in the watermark before anything is uploaded. The server stores ciphertext only. It does see metadata such as email addresses, file sizes and times."],
    ["Can I revoke access?", "Yes. When you end someone's access, the server deletes that person's keys and delivers nothing more to them. What they saw before, they may remember or have filmed."],
    ["What does end-to-end encryption mean?", "Only the devices of the people involved can decrypt content. The server stores encrypted data and cannot read it. That is how the beta works. It has not been independently reviewed yet, and the app comes as a website whose code you have to trust the paneroom.com server to deliver unchanged."],
    ["Can Paneroom prevent screenshots?", "No, not completely. A website cannot prevent screenshots. Apps can block them on Android and detect them on iPhone. Against filming with a second device, only the watermark helps, because it shows the source."],
    ["Where is data stored?", "With Supabase in Frankfurt am Main. That is where accounts, encrypted files and wrapped keys are kept. The demo has no server and only stores in your browser."],
    ["Is Paneroom available yet?", "Yes, as a public beta in the browser, free of charge and in German for now. Apps for iPhone and Android come later."],
    ["What does Paneroom cost?", "Nothing during the beta. Every account has up to 20 spaces, 40 files and 200 MB, and a single file can be up to 25 MB. Prices for later are not set yet."],
    ["How can I try Paneroom?", "Create a free account, or open the demo first, which needs no account. For a guided test with your production, write to us through the contact page."],
    ["What happens if I forget my password?", "Then your keys and files are lost. Paneroom does not know your password and cannot reset it. That is why it is stated clearly when you create your account."],
    ["How do I get in touch?", "Through the contact page or by email to hallo@paneroom.com."],
  ],
};

export const PAGES = {
  "": {
    de: (c) => ({
      title: "Paneroom: Vertrauliche Dateien zeigen, ohne sie herzugeben",
      description: "Drehbücher, Entwürfe und Erinnerungen teilen, ohne die Datei herzugeben. Eingeladene sehen Inhalte mit ihrem Namen als Wasserzeichen. In Entwicklung, Open Source.",
      body: `
<section class="hero"><div class="wrap hero-grid">
  <div class="hero-copy">
    <p class="status-pill">Öffentliche Beta, kostenlos</p>
    <h1>Zeigen, ohne herzugeben.</h1>
    <p class="lead">Drehbücher, Pitch-Decks und Entwürfe zeigen, ohne die Datei herauszugeben. Jede Ansicht trägt den Namen der Person, die liest.</p>
    <div class="actions"><a class="btn" href="${appStart(c)}">Kostenlos starten</a><a class="btn ghost" href="${c.root}demo/">${play}Demo ansehen</a></div>
    <p class="note">Konto in einer Minute, ohne Zahlungsdaten. Die Verschlüsselung ist noch nicht unabhängig geprüft. Wechsle kurz das Fenster: Die Beispielseite verschwimmt.</p>
  </div>
  ${pane("de")}
</div></section>

<section class="section features-section"><div class="wrap">
  <h2 class="sr">So soll Paneroom arbeiten</h2>
  ${features([
    ["people", "Eigener Zugang je Person", "Jede eingeladene Person bekommt ihren eigenen Link. Du beendest ihn mit einem Klick, die anderen merken nichts davon."],
    ["mark", "Wasserzeichen mit Namen", "Name und Uhrzeit liegen auf jeder Seite. Taucht ein Foto davon auf, ist klar, aus wessen Ansicht es stammt."],
    ["eye", "Zugriff ist sichtbar", "Du siehst, wer welche Datei wann geöffnet hat und wie lange."],
  ])}
  <p class="note">So arbeitet die Beta heute. Ohne Konto zeigt es dir die Demo.</p>
</div></section>

<section class="section"><div class="wrap narrow">
  <h2>Teilen heißt heute meistens herausgeben</h2>
  <p class="lead">Wer ein Drehbuch per Mail oder Cloud-Link verschickt, gibt die Kontrolle ab. Die Datei lässt sich kopieren, weiterleiten und nicht mehr zurückholen. Paneroom dreht das um. Inhalte bleiben im Raum, und jede Ansicht ist einer Person zugeordnet.</p>
</div></section>

<section class="section alt" id="use-cases"><div class="wrap">
  <h2>Wofür Paneroom gedacht ist</h2>
  <div class="areas">
    <article class="area main">
      <h3>Film & Media</h3>
      <p>Drehbücher, Pitch-Decks und Produktionsunterlagen gehen an Cast, Crew und Geldgeber. Jede Seite zeigt den Namen der Person, die sie liest. Taucht etwas online auf, ist klar, aus wessen Ansicht es stammt.</p>
      <a class="more" href="${c.href("film-media")}">Mehr zu Film & Media</a>
    </article>
    <article class="area">
      <h3>Agenturen & Teams</h3>
      <p>Entwürfe und Präsentationen gehen an Kunden, bevor sie öffentlich sind. Jede Person bekommt einen eigenen Zugang, den du jederzeit beendest.</p>
      <a class="more" href="${c.href("agencies-teams")}">Mehr zu Agenturen & Teams</a>
    </article>
    <article class="area">
      <h3>Privat & Persönlich</h3>
      <p>Fotos und Erinnerungen, die ihr nur gemeinsam öffnet. Löschen kann jeder allein.</p>
      <a class="more" href="${c.href("private-personal")}">Mehr zu Privat & Persönlich</a>
    </article>
  </div>
</div></section>

<section class="section"><div class="wrap">
  <h2>So läuft es ab</h2>
  <p class="sub">Fünf Schritte, alle in der Beta. Verschlüsselt wird in deinem Browser.</p>
  ${steps([
    ["Raum anlegen", "Ein Raum pro Projekt oder pro Anlass."],
    ["Dateien hinzufügen", "Dein Gerät verschlüsselt sie vor dem Hochladen."],
    ["Personen einladen", "Per Link, mit Name. Du gibst jede Person frei, der Name erscheint im Wasserzeichen."],
    ["Ansehen", "Die Eingeladenen sehen die Inhalte im Browser, ohne Download."],
    ["Zugriff verwalten", "Du siehst, wer was geöffnet hat, und beendest Zugänge mit einem Klick."],
  ])}
  <a class="more" href="${c.href("how-it-works")}">Den Ablauf im Detail</a>
</div></section>

<section class="section alt"><div class="wrap narrow">
  <h2>Ehrlich bei der Sicherheit</h2>
  <p class="lead">Paneroom verspricht nicht, dass Kopieren unmöglich ist. Wer etwas sehen darf, kann es abfilmen. Deshalb zeigt jede Ansicht den Namen der Person, und deshalb steht auf der Sicherheitsseite genau, was schon gebaut ist und was erst geplant ist.</p>
  <a class="more" href="${c.href("security")}">Zur Sicherheitsseite</a>
</div></section>

<section class="section"><div class="wrap">
  <h2>Häufige Fragen</h2>
  ${faqList(faqItems.de.filter((_, i) => [0, 7, 9, 8].includes(i)))}
  <a class="more" href="${c.href("faq")}">Alle Fragen</a>
</div></section>

${ctaBand(c, "Leg deinen ersten Raum an", "Kostenlos in der Beta, ohne Zahlungsdaten. Produktionen, die Paneroom begleitet testen wollen, schreiben uns über die Kontaktseite.", "Kostenlos starten", appStart(c))}`,
    }),
    en: (c) => ({
      title: "Paneroom: Show confidential files without handing them over",
      description: "Share scripts, designs and memories without handing over the file. Invited people view content with their name as a watermark. In development, open source.",
      body: `
<section class="hero"><div class="wrap hero-grid">
  <div class="hero-copy">
    <p class="status-pill">Public beta, free</p>
    <h1>Show it without handing it over.</h1>
    <p class="lead">Show scripts, pitch decks and designs without handing over the file. Every view carries the name of the person reading.</p>
    <div class="actions"><a class="btn" href="${appStart(c)}">Start free</a><a class="btn ghost" href="${c.root}demo/">${play}View the demo</a></div>
    <p class="note">An account takes a minute and needs no payment details. The app is in German for now, and the encryption has not been independently audited yet. Switch to another window for a moment: the sample page blurs.</p>
  </div>
  ${pane("en")}
</div></section>

<section class="section features-section"><div class="wrap">
  <h2 class="sr">How Paneroom is meant to work</h2>
  ${features([
    ["people", "Access per person", "Every invited person gets their own link. You end it with one click, and nobody else notices."],
    ["mark", "Watermark with the viewer's name", "Name and time lie on every page. If a photo of it turns up, it is clear whose view it came from."],
    ["eye", "Access is visible", "You see who opened which file, when and for how long."],
  ])}
  <p class="note">This is how the beta works today. The demo shows it without an account.</p>
</div></section>

<section class="section"><div class="wrap narrow">
  <h2>Sharing today usually means handing over</h2>
  <p class="lead">Send a script by email or cloud link, and you give up control. The file can be copied and forwarded, and you cannot get it back. Paneroom turns this around. Content stays in the space, and every view belongs to a named person.</p>
</div></section>

<section class="section alt" id="use-cases"><div class="wrap">
  <h2>What Paneroom is for</h2>
  <div class="areas">
    <article class="area main">
      <h3>Film & Media</h3>
      <p>Scripts, pitch decks and production documents go to cast, crew and financiers. Every page shows the name of the person reading it. If something turns up online, it is clear whose view it came from.</p>
      <a class="more" href="${c.href("film-media")}">More on Film & Media</a>
    </article>
    <article class="area">
      <h3>Agencies & Teams</h3>
      <p>Designs and presentations go to clients before they are public. Every person gets their own access, which you can end at any time.</p>
      <a class="more" href="${c.href("agencies-teams")}">More on Agencies & Teams</a>
    </article>
    <article class="area">
      <h3>Private & Personal</h3>
      <p>Photos and memories that you open only together. Anyone can delete on their own.</p>
      <a class="more" href="${c.href("private-personal")}">More on Private & Personal</a>
    </article>
  </div>
</div></section>

<section class="section"><div class="wrap">
  <h2>How it works</h2>
  <p class="sub">Five steps, all in the beta. Encryption happens in your browser.</p>
  ${steps([
    ["Create a space", "One space per project or occasion."],
    ["Add files", "Your device encrypts them before upload."],
    ["Invite people", "By link, with a name. You approve every person, and the name appears in the watermark."],
    ["View", "Invited people see the content in the browser, without downloads."],
    ["Manage access", "You see who opened what, and you end access with one click."],
  ])}
  <a class="more" href="${c.href("how-it-works")}">The process in detail</a>
</div></section>

<section class="section alt"><div class="wrap narrow">
  <h2>Honest about security</h2>
  <p class="lead">Paneroom does not promise that copying is impossible. Anyone who may see something can film it. That is why every view shows the person's name, and why the security page states exactly what is built and what is only planned.</p>
  <a class="more" href="${c.href("security")}">Go to the security page</a>
</div></section>

<section class="section"><div class="wrap">
  <h2>Frequent questions</h2>
  ${faqList(faqItems.en.filter((_, i) => [0, 7, 9, 8].includes(i)))}
  <a class="more" href="${c.href("faq")}">All questions</a>
</div></section>

${ctaBand(c, "Create your first space", "Free during the beta, no payment details. Productions that want a guided test can write to us through the contact page.", "Start free", appStart(c))}`,
    }),
  },

  "film-media": {
    de: (c) => ({
      title: "Drehbuch sicher teilen: Paneroom für Film & Media",
      description: "Drehbücher, Pitch-Decks und Produktionsunterlagen an Cast und Crew geben, ohne Download und mit Namen in jeder Ansicht. Öffentliche Beta, kostenlos.",
      body: `
<section class="page-head"><div class="wrap narrow">
  <h1>Das Drehbuch geht raus. Die Datei bleibt bei dir.</h1>
  <p class="lead">Paneroom ist für kleine Film- und Serienproduktionen gedacht, denen Studio-Lösungen zu groß und zu teuer sind. Cast, Crew und Geldgeber lesen im Browser. Jede Seite trägt ihren Namen.</p>
</div></section>
<section class="section"><div class="wrap">
  <h2>Wofür Produktionen Paneroom nutzen</h2>
  ${cards([
    ["Drehbücher", "Fassungen an Cast und Department-Leitungen geben. Wer liest, sieht seinen Namen und die Uhrzeit auf jeder Seite."],
    ["Pitch-Decks", "Senderinnen, Förderungen und Geldgeber sehen das Deck, können es aber nicht herunterladen."],
    ["Produktionsunterlagen", "Drehpläne, Budgets und Verträge bleiben im Projektraum und verlassen ihn nicht als Datei."],
    ["Zugriff verwalten", "Wer das Projekt verlässt, verliert den Zugang. Du siehst, wer welche Fassung geöffnet hat."],
  ])}
</div></section>
<section class="section alt"><div class="wrap narrow">
  <h2>Was Paneroom nicht kann</h2>
  <p>Paneroom verhindert nicht, dass jemand den Bildschirm abfilmt. Das Wasserzeichen zeigt dann, aus wessen Ansicht das Material stammt. Video-Screener mit DRM bietet Paneroom nicht an, dafür gibt es spezialisierte Anbieter. Paneroom ist für Dokumente und Bilder gebaut. Kurze Videos bis 25 MB gehen auch, aber ohne DRM.</p>
</div></section>
<section class="section"><div class="wrap narrow">
  <h2>Stand</h2>
  <p>Paneroom läuft als öffentliche Beta im Browser, kostenlos und noch nicht unabhängig geprüft. Für einen begleiteten Test suchen wir drei Produktionen, die Paneroom in einem echten Projekt nutzen. Wir helfen beim Einrichten und bauen, was fehlt.</p>
  <div class="actions"><a class="btn" href="${appStart(c)}">Kostenlos starten</a><a class="btn ghost" href="${c.root}demo/#projekt">Projektraum in der Demo ansehen</a></div>
</div></section>
${ctaBand(c, "Begleiteter Test für Produktionen", "Wir richten Paneroom mit euch ein, mit direktem Draht zum Entwickler, und bauen, was im Alltag einer Produktion fehlt. Kostenlos.", "Kontakt aufnehmen")}`,
    }),
    en: (c) => ({
      title: "Share scripts securely: Paneroom for Film & Media",
      description: "Give scripts, pitch decks and production documents to cast and crew without downloads and with a name on every view. Public beta, free.",
      body: `
<section class="page-head"><div class="wrap narrow">
  <h1>The script goes out. The file stays with you.</h1>
  <p class="lead">Paneroom is meant for small film and series productions for which studio tools are too big and too expensive. Cast, crew and financiers read in the browser. Every page carries their name.</p>
</div></section>
<section class="section"><div class="wrap">
  <h2>What productions use Paneroom for</h2>
  ${cards([
    ["Scripts", "Send drafts to cast and heads of department. Readers see their name and the time on every page."],
    ["Pitch decks", "Broadcasters, funds and financiers view the deck but cannot download it."],
    ["Production documents", "Schedules, budgets and contracts stay in the project space and never leave it as a file."],
    ["Manage access", "Whoever leaves the project loses access. You see who opened which draft."],
  ])}
</div></section>
<section class="section alt"><div class="wrap narrow">
  <h2>What Paneroom cannot do</h2>
  <p>Paneroom does not stop anyone from filming the screen. The watermark then shows whose view the material came from. Paneroom does not offer video screeners with DRM, as specialised providers cover that. Paneroom is built for documents and images. Short videos up to 25 MB work too, but without DRM.</p>
</div></section>
<section class="section"><div class="wrap narrow">
  <h2>Status</h2>
  <p>Paneroom runs as a public beta in the browser, free of charge and not yet independently audited. The app is in German for now. For a guided test, we are looking for three productions to use Paneroom on a real project. We help with the setup and build what is missing.</p>
  <div class="actions"><a class="btn" href="${appStart(c)}">Start free</a><a class="btn ghost" href="${c.root}demo/#projekt">See the project space in the demo</a></div>
</div></section>
${ctaBand(c, "Guided test for productions", "We set up Paneroom with you, with a direct line to the developer, and build what a production needs day to day. Free of charge.", "Get in touch")}`,
    }),
  },

  "agencies-teams": {
    de: (c) => ({
      title: "Entwürfe sicher freigeben: Paneroom für Agenturen & Teams",
      description: "Designentwürfe, Präsentationen und Kundenmaterial kontrolliert zeigen. Eigener Zugang pro Person, Wasserzeichen mit Namen, Zugang, den du jederzeit beendest.",
      body: `
<section class="page-head"><div class="wrap narrow">
  <h1>Entwürfe zeigen, bevor sie öffentlich sind.</h1>
  <p class="lead">Agenturen und Teams zeigen Kunden Kampagnen, Designs und Präsentationen vor dem Launch. Mit Paneroom bekommt jede Person einen eigenen Zugang. Eine Datei zum Weiterleiten bekommt niemand.</p>
</div></section>
<section class="section"><div class="wrap">
  <h2>Wofür Teams Paneroom nutzen</h2>
  ${cards([
    ["Vertrauliche Kundenprojekte", "Material für einen Launch bleibt im Raum, bis der Kunde ihn freigibt."],
    ["Designentwürfe und Präsentationen", "Kunden sehen Entwürfe in voller Qualität, mit ihrem Namen als Wasserzeichen."],
    ["Gemeinsam prüfen", "Mehrere Personen sehen dieselbe Fassung. Du weißt, wer sie geöffnet hat."],
    ["Zugang mit Ende", "Nach der Präsentation oder dem Launch beendest du den Zugang mit einem Klick."],
  ])}
</div></section>
<section class="section alt"><div class="wrap narrow">
  <h2>Was Paneroom nicht ersetzt</h2>
  <p>Paneroom ist kein Werkzeug für Kommentare und Freigabeschleifen. Es schützt, was du zeigst. Kommentare und Versionen bleiben vorerst in den Werkzeugen, die dein Team schon nutzt.</p>
</div></section>
${ctaBand(c, "Probier es mit deinem Team aus", "Leg einen Raum an und lade dein Team per Link ein. Kostenlos in der Beta.", "Kostenlos starten", appStart(c))}`,
    }),
    en: (c) => ({
      title: "Share designs securely: Paneroom for Agencies & Teams",
      description: "Show design drafts, presentations and client material under control. Individual access per person, watermark with the viewer's name, access you can end at any time.",
      body: `
<section class="page-head"><div class="wrap narrow">
  <h1>Show designs before they are public.</h1>
  <p class="lead">Agencies and teams show clients campaigns, designs and presentations before launch. With Paneroom, every person gets their own access. Nobody receives a file to forward.</p>
</div></section>
<section class="section"><div class="wrap">
  <h2>What teams use Paneroom for</h2>
  ${cards([
    ["Confidential client projects", "Launch material stays in the space until the client releases it."],
    ["Designs and presentations", "Clients see drafts in full quality, with their name as a watermark."],
    ["Review together", "Several people see the same version. You know who opened it."],
    ["Access with an end", "After the presentation or the launch, you end access with one click."],
  ])}
</div></section>
<section class="section alt"><div class="wrap narrow">
  <h2>What Paneroom does not replace</h2>
  <p>Paneroom is not a tool for comments and approval rounds. It protects what you show. For now, comments and versions stay in the tools your team already uses.</p>
</div></section>
${ctaBand(c, "Try it with your team", "Create a space and invite your team by link. Free during the beta, in German for now.", "Start free", appStart(c))}`,
    }),
  },

  "private-personal": {
    de: (c) => ({
      title: "Erinnerungen gemeinsam teilen: Paneroom Privat & Persönlich",
      description: "Fotos und Erinnerungen, die ihr nur gemeinsam öffnet. Jede Person behält ihr Löschrecht. Paneroom Privat & Persönlich ist in Entwicklung.",
      body: `
<section class="page-head"><div class="wrap narrow">
  <h1>Erinnerungen, die ihr gemeinsam öffnet.</h1>
  <p class="lead">Für Paare, Familien und Freunde, die Fotos und Videos bewusst teilen wollen. Ein Inhalt öffnet sich erst, wenn alle Beteiligten zustimmen. Löschen kann jede Person allein.</p>
</div></section>
<section class="section"><div class="wrap">
  <h2>Was Paneroom privat leisten soll</h2>
  ${cards([
    ["Gemeinsam ansehen", "Ein Foto oder Video öffnet sich erst, wenn alle Beteiligten zugestimmt haben."],
    ["Bewusst freigeben", "Du entscheidest für jeden Inhalt neu, ob du ihn freigibst."],
    ["Selbst löschen", "Jede Person kann Inhalte löschen, auf denen sie zu sehen ist, ohne zu fragen."],
    ["Aus der Galerie teilen", "Auf Android teilst du Bilder direkt aus der Galerie in die Demo. Für das iPhone braucht es die App."],
  ])}
</div></section>
<section class="section alt"><div class="wrap narrow">
  <h2>Was Paneroom nicht verspricht</h2>
  <p>Paneroom ist keine Geheimablage, aus der nichts herauskommt. Wer etwas sehen darf, kann es abfilmen. Paneroom macht Teilen bewusster und gibt jeder Person ihr Löschrecht. Lege in der Demo nichts ab, das wirklich privat ist.</p>
</div></section>
<section class="section"><div class="wrap narrow">
  <h2>Ausprobieren</h2>
  <p>In der App kannst du heute schon Räume für Fotos und Videos anlegen und Personen einladen, mit ihrem Namen im Wasserzeichen. Dass ein Inhalt erst aufgeht, wenn alle zustimmen, gibt es bisher nur im privaten Tresor der Demo.</p>
  <a class="btn ghost" href="${c.root}demo/#privat">Privaten Tresor ausprobieren</a>
</div></section>`,
    }),
    en: (c) => ({
      title: "Share memories together: Paneroom Private & Personal",
      description: "Photos and memories that you open only together. Every person keeps the right to delete. Paneroom Private & Personal is in development.",
      body: `
<section class="page-head"><div class="wrap narrow">
  <h1>Memories you open together.</h1>
  <p class="lead">For couples, families and friends who want to share photos and videos with care. Content opens only once everyone involved agrees. Every person can delete on their own.</p>
</div></section>
<section class="section"><div class="wrap">
  <h2>What Paneroom is meant to do in private</h2>
  ${cards([
    ["Shared viewing", "A photo or video opens only once everyone involved has agreed."],
    ["Share with intent", "You decide for each item whether you release it."],
    ["Delete on your own", "Every person can delete content they appear in, without asking."],
    ["Share from your gallery", "On Android, you share pictures straight from your gallery into the demo. iPhone needs the app."],
  ])}
</div></section>
<section class="section alt"><div class="wrap narrow">
  <h2>What Paneroom does not promise</h2>
  <p>Paneroom is not a vault that nothing ever leaves. Anyone who may see something can film it. Paneroom makes sharing more deliberate and gives every person their right to delete. Do not add anything truly private to the demo.</p>
</div></section>
<section class="section"><div class="wrap narrow">
  <h2>Try it</h2>
  <p>In the app, you can already create spaces for photos and videos and invite people, with their name in the watermark. Content that only opens once everyone agrees exists only in the private vault of the demo so far. Both are in German for now.</p>
  <a class="btn ghost" href="${c.root}demo/#privat">Try the private vault</a>
</div></section>`,
    }),
  },

  "how-it-works": {
    de: (c) => ({
      title: "So funktioniert Paneroom",
      description: "Raum anlegen, Dateien verschlüsselt hochladen, Personen per Link einladen und freigeben, ansehen mit Namen im Wasserzeichen, Zugang beenden.",
      body: `
<section class="page-head"><div class="wrap narrow">
  <h1>So funktioniert Paneroom</h1>
  <p class="lead">Fünf Schritte vom Raum bis zum beendeten Zugang. Alle laufen heute in der Beta. Verschlüsselt und entschlüsselt wird nur in den Browsern der Beteiligten.</p>
</div></section>
<section class="section"><div class="wrap">
  <h2 class="sr">Die fünf Schritte</h2>
  ${steps([
    ["Raum anlegen", "Du legst einen Raum für ein Projekt oder einen Anlass an. Auch der Name des Raums wird verschlüsselt, bevor er den Browser verlässt."],
    ["Dateien hinzufügen", "Dein Browser verschlüsselt jede Datei mit einem eigenen Schlüssel und lädt nur den Geheimtext hoch, auf einen Server in Frankfurt am Main. PDF, Bilder, Text, Audio und Video bis 25 MB je Datei."],
    ["Personen einladen", "Du erstellst für jede Person einen eigenen Link und gibst ihren Namen an. Wer den Link öffnet, legt ein kostenloses Konto an. Du siehst die E-Mail-Adresse und gibst die Person frei. Erst dann bekommt sie Schlüssel."],
    ["Ansehen", "Freigegebene Personen sehen die Inhalte im Browser, mit ihrem Namen, ihrer E-Mail-Adresse und der Uhrzeit als Wasserzeichen. Verliert das Fenster den Fokus, verschwindet die Ansicht. Einen Download gibt es nicht."],
    ["Zugriff verwalten", "Im Protokoll siehst du, wer welche Datei wann geöffnet hat und wie lange. Beendest du einen Zugang, löscht der Server die Schlüssel dieser Person. Dateien und Räume löschst du jederzeit."],
  ])}
</div></section>
<section class="section alt"><div class="wrap narrow">
  <h2>Selbst ausprobieren</h2>
  <p>Leg ein kostenloses Konto an, oder spiel den Ablauf zuerst ohne Konto in der Demo durch. Dort gibst du als Produktion ein Drehbuch an Jonas, öffnest es als Jonas und beendest danach seinen Zugang.</p>
  <div class="actions"><a class="btn" href="${appStart(c)}">Kostenlos starten</a><a class="btn ghost" href="${c.root}demo/">Demo öffnen</a></div>
</div></section>`,
    }),
    en: (c) => ({
      title: "How Paneroom works",
      description: "Create a space, upload encrypted files, invite and approve people by link, view with a name in the watermark, end access.",
      body: `
<section class="page-head"><div class="wrap narrow">
  <h1>How Paneroom works</h1>
  <p class="lead">Five steps from creating a space to ending access. All of them run in the beta today. Encryption and decryption happen only in the browsers of the people involved.</p>
</div></section>
<section class="section"><div class="wrap">
  <h2 class="sr">The five steps</h2>
  ${steps([
    ["Create a space", "You create a space for a project or an occasion. Even the name of the space is encrypted before it leaves your browser."],
    ["Add files", "Your browser encrypts every file with its own key and uploads only the ciphertext, to a server in Frankfurt am Main. PDF, images, text, audio and video up to 25 MB per file."],
    ["Invite people", "You create a personal link for every person and enter their name. Whoever opens the link creates a free account. You see the email address and approve the person. Only then do they receive keys."],
    ["View", "Approved people see the content in the browser, with their name, email address and the time as a watermark. When the window loses focus, the view disappears. There is no download."],
    ["Manage access", "The access log shows who opened which file, when and for how long. When you end someone's access, the server deletes that person's keys. You can delete files and spaces at any time."],
  ])}
</div></section>
<section class="section alt"><div class="wrap narrow">
  <h2>Try it yourself</h2>
  <p>Create a free account, or play through the flow in the demo first, without an account. There you give a script to Jonas as the production, open it as Jonas and then end his access. The app and the demo are in German for now.</p>
  <div class="actions"><a class="btn" href="${appStart(c)}">Start free</a><a class="btn ghost" href="${c.root}demo/">Open the demo</a></div>
</div></section>`,
    }),
  },

  security: {
    de: (c) => ({
      title: "Sicherheit bei Paneroom: was gebaut ist und was geplant ist",
      description: "Verschlüsselung, Zugriffsrechte, Löschrechte, Serverstandort und Grenzen. Paneroom trennt klar zwischen umgesetzt, in Arbeit und geplant.",
      body: `
<section class="page-head"><div class="wrap narrow">
  <h1>Sicherheit, ehrlich erklärt</h1>
  <p class="lead">In der Beta verschlüsselt dein Browser Inhalte, Dateinamen, Raumnamen und die Namen im Wasserzeichen, bevor etwas den Browser verlässt. Unabhängig geprüft ist das noch nicht. Diese Seite trennt, was heute läuft, woran gearbeitet wird und was geplant ist.</p>
</div></section>
<section class="section"><div class="wrap">
  <h2>Der Stand im Überblick</h2>
  ${status(securityRows.de, ["Baustein", "Was er tut", "Stand"])}
</div></section>
<section class="section alt"><div class="wrap narrow">
  <h2>Der Grundgedanke</h2>
  <p>Inhalte werden nur auf den Geräten der Beteiligten entschlüsselt. Der Server speichert verschlüsselte Dateien und verpackte Schlüssel und sieht keine Inhalte. Jede Ansicht ist einer Person zugeordnet.</p>
  <h2>So ist es gebaut</h2>
  <ul class="plain">
    <li>Aus deinem Passwort leitet dein Browser mit PBKDF2 (600 000 Runden) und HKDF zwei Werte ab: einen zum Anmelden und einen, der deinen privaten Schlüssel schützt. Das Passwort selbst geht nicht an den Server.</li>
    <li>Jedes Konto hat ein Schlüsselpaar (ECDH P-256). Jede Datei und jeder Raum hat einen eigenen AES-256-GCM-Schlüssel. Für jede freigegebene Person wird er einzeln verpackt.</li>
    <li>Eine Einladung ist ein Link mit einem Geheimnis, das nur als Hash auf dem Server liegt. Wer ihn annimmt, bekommt erst Schlüssel, wenn du die Person freigibst.</li>
    <li>Eingeladene Personen bekommen den Geheimtext nur über eine Serverfunktion, die den Zugang prüft, das Öffnen protokolliert und einen Link ausgibt, der 60 Sekunden gilt.</li>
  </ul>
  <h2>Daten und Standort</h2>
  <p>Konten, verschlüsselte Dateien und verpackte Schlüssel liegen bei Supabase in Frankfurt am Main. Der Server sieht Metadaten: E-Mail-Adresse und Kontoname, Dateigrößen, Zeitpunkte, wer zu welchem Raum gehört und wer wann welche Datei geöffnet hat. Inhalte, Dateinamen und Raumnamen sieht er nicht. Die Demo hat keinen Server und sendet nichts.</p>
  <h2>Grenzen, die bleiben</h2>
  <ul class="plain">
    <li>Wer etwas sehen darf, kann es abfilmen. Das Wasserzeichen zeigt die Quelle, verhindert die Aufnahme aber nicht.</li>
    <li>Eine Webseite kann Screenshots nicht verhindern. Apps können sie auf Android sperren und auf dem iPhone erkennen.</li>
    <li>Ein entzogener Zugang wirkt ab diesem Moment. Was jemand vorher gesehen hat, kann er behalten haben.</li>
    <li>Ein Wasserzeichen im Browser lässt sich mit Entwicklerwerkzeugen umgehen. Ein forensisches Wasserzeichen vom Server passt nicht zu Ende-zu-Ende-Verschlüsselung.</li>
    <li>Die App kommt als Webseite von paneroom.com. Wer diese Seite ausliefert, könnte veränderten Code ausliefern. Der Code ist offen, aber das schützt nicht von allein. Apps und ein Audit sollen das verbessern.</li>
    <li>Paneroom kann Passwörter nicht zurücksetzen. Ohne Passwort sind Schlüssel und Dateien verloren.</li>
  </ul>
  <h2>Prüfen statt glauben</h2>
  <p>Der gesamte Code ist offen, auch die Regeln des Servers und ihre Gegenproben. Sicherheitslücken meldest du bitte per E-Mail und nicht in öffentlichen Issues.</p>
  <div class="actions"><a class="btn ghost" href="${c.cfg.REPO_URL}/blob/main/docs/security-design.md">Aufbau im Detail lesen</a><a class="btn ghost" href="${reportHref(c, "Paneroom: Sicherheitslücke")}">Lücke melden</a></div>
</div></section>`,
    }),
    en: (c) => ({
      title: "Security at Paneroom: what is built and what is planned",
      description: "Encryption, access rights, deletion rights, server location and limits. Paneroom separates clearly between built, in progress and planned.",
      body: `
<section class="page-head"><div class="wrap narrow">
  <h1>Security, honestly explained</h1>
  <p class="lead">In the beta, your browser encrypts content, file names, space names and the names in the watermark before anything leaves it. This has not been independently reviewed yet. This page separates what runs today, what is in progress and what is planned.</p>
</div></section>
<section class="section"><div class="wrap">
  <h2>Status at a glance</h2>
  ${status(securityRows.en, ["Component", "What it does", "Status"])}
</div></section>
<section class="section alt"><div class="wrap narrow">
  <h2>The core idea</h2>
  <p>Content is decrypted only on the devices of the people involved. The server stores encrypted files and wrapped keys and sees no content. Every view belongs to a named person.</p>
  <h2>How it is built</h2>
  <ul class="plain">
    <li>Your browser derives two values from your password with PBKDF2 (600,000 rounds) and HKDF: one to sign in and one that protects your private key. The password itself never goes to the server.</li>
    <li>Every account has a key pair (ECDH P-256). Every file and every space has its own AES-256-GCM key, wrapped separately for every approved person.</li>
    <li>An invitation is a link with a secret that the server only stores as a hash. Whoever accepts it receives keys only after you approve them.</li>
    <li>Invited people get the ciphertext only through a server function that checks access, logs the opening and hands out a link valid for 60 seconds.</li>
  </ul>
  <h2>Data and location</h2>
  <p>Accounts, encrypted files and wrapped keys are stored with Supabase in Frankfurt am Main. The server sees metadata: email address and account name, file sizes, times, who belongs to which space and who opened which file when. It does not see content, file names or space names. The demo has no server and sends nothing.</p>
  <h2>Limits that remain</h2>
  <ul class="plain">
    <li>Anyone who may see something can film it. The watermark shows the source but does not stop the recording.</li>
    <li>A website cannot prevent screenshots. Apps can block them on Android and detect them on iPhone.</li>
    <li>Revoked access takes effect from that moment. What someone saw before, they may have kept.</li>
    <li>A watermark drawn in the browser can be bypassed with developer tools. A forensic watermark added by the server does not fit end-to-end encryption.</li>
    <li>The app comes as a website from paneroom.com. Whoever serves that website could serve changed code. The code is open, but that alone does not protect you. Apps and an audit are meant to improve this.</li>
    <li>Paneroom cannot reset passwords. Without your password, keys and files are lost.</li>
  </ul>
  <h2>Check instead of trust</h2>
  <p>All of the code is open, including the server rules and the checks against them. Please report vulnerabilities by email and not in public issues.</p>
  <div class="actions"><a class="btn ghost" href="${c.cfg.REPO_URL}/blob/main/docs/security-design.md">Read the design in detail</a><a class="btn ghost" href="${reportHref(c, "Paneroom: vulnerability")}">Report a vulnerability</a></div>
</div></section>`,
    }),
  },

  faq: {
    de: () => ({
      title: "Häufige Fragen zu Paneroom",
      description: "Antworten zu Paneroom: für wen, wie das Teilen funktioniert, Verschlüsselung, Screenshots, Datenspeicherung, Verfügbarkeit und Kontakt.",
      body: `
<section class="page-head"><div class="wrap narrow"><h1>Häufige Fragen</h1><p class="lead">Kurze Antworten, passend zum heutigen Stand.</p></div></section>
<section class="section"><div class="wrap narrow"><h2 class="sr">Fragen und Antworten</h2>${faqList(faqItems.de)}</div></section>`,
    }),
    en: () => ({
      title: "Frequently asked questions about Paneroom",
      description: "Answers about Paneroom: who it is for, how sharing works, encryption, screenshots, data storage, availability and contact.",
      body: `
<section class="page-head"><div class="wrap narrow"><h1>Frequently asked questions</h1><p class="lead">Short answers that match where Paneroom stands today.</p></div></section>
<section class="section"><div class="wrap narrow"><h2 class="sr">Questions and answers</h2>${faqList(faqItems.en)}</div></section>`,
    }),
  },

  roadmap: {
    de: (c) => ({
      title: "Roadmap: so entsteht Paneroom",
      description: "Was heute läuft, was als Nächstes gebaut wird und wann Paneroom für Teams und Entwickler offen ist. Drei Phasen, acht Meilensteine.",
      body: `
<section class="page-head"><div class="wrap narrow">
  <h1>Roadmap</h1>
  <p class="lead">Paneroom entsteht in drei Phasen. Jede beginnt erst, wenn die vorige ihre Bedingung erfüllt. Termine nennen wir, sobald wir sie halten können.</p>
</div></section>
<section class="section"><div class="wrap narrow">
  <h2>Phase 1: Paneroom für Produktionen</h2>
  <p>Am Ende von Phase 1 legt eine Produktion ohne Hilfe einen Raum an, lädt Personen ein und beendet Zugänge wieder. Das geht seit Dezember 2026 in der öffentlichen Beta.</p>
  ${milestones([
    ["Website und Demo", "Startseite, Demo im Browser, ehrlicher Stand auf der Sicherheitsseite.", STATE.de.done],
    ["Sicherheit beschreiben", "Schlüssel, Einladung und Widerruf beschreiben und öffentlich zur Prüfung stellen.", STATE.de.done],
    ["Grundgerüst", "Konten, Räume und verschlüsselter Speicher in Frankfurt am Main.", STATE.de.done],
    ["Teilen", "Upload, geschützter Viewer mit Wasserzeichen, Einladung per Link mit Freigabe.", STATE.de.done],
    ["Kontrolle", "Zugriffsprotokoll und Widerruf sind fertig. Ein Ablaufdatum für Zugänge fehlt noch.", STATE.de.dev],
    ["Begleiteter Test", "Produktionen nutzen die Beta vier Wochen lang in einem echten Projekt.", STATE.de.dev],
    ["Tarife", "Free und Pro, Bezahlung, AGB.", STATE.de.plan],
    ["Start", "Erst wenn alle Punkte der Abnahme erfüllt sind.", STATE.de.plan],
  ])}
</div></section>
<section class="section alt"><div class="wrap narrow">
  <h2>Phase 2: Paneroom Business</h2>
  <p>Beginnt nach dem Start von Phase 1. Teams und Rollen, Organisationen, erweitertes Protokoll, eine öffentliche API mit Webhooks und der private Raum, der sich nur mit Zustimmung aller öffnet.</p>
  <h2>Phase 3: Paneroom für Entwickler</h2>
  <p>Beginnt, wenn Geschäftskunden Integrationen verlangen. MCP-Anbindung, SDK, ein einbettbarer Viewer und ein Entwicklerportal.</p>
</div></section>
${ctaBand(c, "Willst du mitreden?", "Probier die Beta aus und schreib uns, was fehlt. Produktionen im begleiteten Test bestimmen mit, was als Nächstes kommt.", "Kostenlos starten", appStart(c))}`,
    }),
    en: (c) => ({
      title: "Roadmap: how Paneroom is built",
      description: "What runs today, what gets built next and when Paneroom opens to teams and developers. Three phases, eight milestones.",
      body: `
<section class="page-head"><div class="wrap narrow">
  <h1>Roadmap</h1>
  <p class="lead">Paneroom is built in three phases. Each starts only once the previous one meets its condition. We will name dates as soon as we can keep them.</p>
</div></section>
<section class="section"><div class="wrap narrow">
  <h2>Phase 1: Paneroom for productions</h2>
  <p>By the end of Phase 1, a production creates a space, invites people and ends access again without help. Since December 2026, this works in the public beta.</p>
  ${milestones([
    ["Website and demo", "Home page, browser demo, an honest status on the security page.", STATE.en.done],
    ["Describe security", "Describe keys, invitations and revocation and publish them for review.", STATE.en.done],
    ["Foundation", "Accounts, spaces and encrypted storage in Frankfurt am Main.", STATE.en.done],
    ["Sharing", "Upload, protected viewer with watermark, invitation by link with approval.", STATE.en.done],
    ["Control", "Access log and revocation are done. Expiry dates for access are still missing.", STATE.en.dev],
    ["Guided test", "Productions use the beta for four weeks on a real project.", STATE.en.dev],
    ["Plans", "Free and Pro, payment, terms.", STATE.en.plan],
    ["Launch", "Only once every acceptance criterion is met.", STATE.en.plan],
  ])}
</div></section>
<section class="section alt"><div class="wrap narrow">
  <h2>Phase 2: Paneroom Business</h2>
  <p>Starts after Phase 1 launches. Teams and roles, organisations, an extended access log, a public API with webhooks, and the private space that opens only when everyone agrees.</p>
  <h2>Phase 3: Paneroom for developers</h2>
  <p>Starts when business customers ask for integrations. MCP connection, SDK, an embeddable viewer and a developer portal.</p>
</div></section>
${ctaBand(c, "Want to have a say?", "Try the beta and tell us what is missing. Productions in the guided test help decide what comes next.", "Start free", appStart(c))}`,
    }),
  },

  about: {
    de: (c) => ({
      title: "Über Paneroom",
      description: "Warum es Paneroom gibt, welche Grundsätze gelten und wie das Projekt gebaut wird: offen, in kleinen Schritten, mit einem geschlossenen Test vor dem Start.",
      body: `
<section class="page-head"><div class="wrap narrow">
  <h1>Über Paneroom</h1>
  <p class="lead">Der Name verbindet zwei englische Wörter: <i lang="en">pane</i>, die Glasscheibe, und <i lang="en">room</i>, der Raum. Paneroom ist ein Raum hinter Glas. Man sieht hinein, kann aber nichts mitnehmen. So soll Paneroom mit Inhalten umgehen.</p>
</div></section>
<section class="section"><div class="wrap narrow">
  <h2>Warum es Paneroom gibt</h2>
  <p>Wer heute etwas Vertrauliches zeigen will, muss es meistens herausgeben. Eine Datei per Mail oder Link lässt sich nicht zurückholen. Paneroom soll Zeigen und Herausgeben trennen.</p>
  <h2>Wie Paneroom gebaut wird</h2>
  <p>Paneroom ist ein junges, unabhängiges Projekt aus Deutschland. Der Code ist offen unter der AGPL-3.0, damit jede Person prüfen kann, was er tut. Gebaut wird in kleinen Schritten: zuerst die Demo, dann die Beschreibung der Sicherheit, seit Dezember 2026 die App als öffentliche Beta. Als Nächstes kommen begleitete Tests mit Produktionen und eine unabhängige Prüfung.</p>
  <h2>Woran wir uns halten</h2>
  <ul class="plain">
    <li>Wir versprechen nur, was gebaut und geprüft ist.</li>
    <li>Wir sammeln keine Daten für Werbung. Diese Website setzt keine Cookies und lädt nichts von fremden Servern.</li>
    <li>Jede beteiligte Person behält ihr Löschrecht.</li>
  </ul>
  <a class="btn ghost" href="${c.href("contact")}">Kontakt aufnehmen</a>
</div></section>`,
    }),
    en: (c) => ({
      title: "About Paneroom",
      description: "Why Paneroom exists, which principles apply and how the project is built: in the open, in small steps, with a closed test before launch.",
      body: `
<section class="page-head"><div class="wrap narrow">
  <h1>About Paneroom</h1>
  <p class="lead">The name joins two words: a pane of glass and a room. Paneroom is a room behind glass. You can look inside, but you cannot take anything with you. That is how Paneroom is meant to treat content.</p>
</div></section>
<section class="section"><div class="wrap narrow">
  <h2>Why Paneroom exists</h2>
  <p>Today, showing something confidential usually means handing it over. A file sent by email or link cannot be called back. Paneroom is meant to separate showing from handing over.</p>
  <h2>How Paneroom is built</h2>
  <p>Paneroom is a young, independent project from Germany. The code is open under the AGPL-3.0, so anyone can check what it does. It is built in small steps: first the demo, then a description of the security, and since December 2026 the app as a public beta. Next come guided tests with productions and an independent review.</p>
  <h2>What we hold to</h2>
  <ul class="plain">
    <li>We only promise what is built and checked.</li>
    <li>We collect no data for advertising. This website sets no cookies and loads nothing from other servers.</li>
    <li>Every person involved keeps their right to delete.</li>
  </ul>
  <a class="btn ghost" href="${c.href("contact")}">Get in touch</a>
</div></section>`,
    }),
  },

  contact: {
    de: (c) => {
      const m = c.cfg.CONTACT_EMAIL;
      const mail = (s, body = "") => `mailto:${m}?subject=${encodeURIComponent(s)}${body ? `&body=${encodeURIComponent(body)}` : ""}`;
      const form = "Name:\nProduktion oder Firma:\nWas wollt ihr teilen (z. B. Drehbücher, Pitch-Decks):\nMit wie vielen Personen ungefähr:\n";
      const ways = m ? `
  ${cards([
    ["Begleiteter Test für Produktionen", "Schreib uns kurz, was ihr produziert und welche Unterlagen ihr teilt. Wir richten Paneroom mit euch ein und melden uns innerhalb von drei Werktagen.", `<a class="btn" href="${mail("Paneroom: begleiteter Test", form)}">Test anfragen</a>`],
    ["Fragen zur App", "Etwas klappt nicht oder fehlt dir? Schreib uns, was du versucht hast. Schick bitte keine vertraulichen Dateien mit.", `<a class="btn ghost" href="${mail("Paneroom: Frage zur App")}">E-Mail schreiben</a>`],
    ["Alle anderen Fragen", "Presse, Partnerschaften oder Privates.", `<a class="btn ghost" href="${mail("Paneroom: Frage")}">E-Mail schreiben</a>`],
    ["Sicherheitslücken", "Bitte per E-Mail melden und nicht öffentlich, damit eine Lücke erst bekannt wird, wenn sie behoben ist.", `<a class="btn ghost" href="${reportHref(c, "Paneroom: Sicherheitslücke")}">Lücke melden</a>`],
  ])}
  <p class="note">Kein Mailprogramm zur Hand? Schreib einfach an <a href="mailto:${m}">${m}</a>. Deine E-Mail nutzen wir nur, um dir zu antworten. Mehr dazu in der <a href="${c.href("privacy")}">Datenschutzerklärung</a>.</p>` : `
  <div class="notice"><p><strong>Die Kontakt-E-Mail wird gerade eingerichtet.</strong> Bis dahin erreichst du uns über GitHub. Dafür brauchst du ein kostenloses GitHub-Konto.</p></div>
  <div class="actions"><a class="btn" href="${c.cfg.REPO_URL}/issues/new?title=${encodeURIComponent("Anfrage")}">Anfrage auf GitHub stellen</a></div>
  <p class="note">Anfragen auf GitHub sind öffentlich. Schreib dort keine vertraulichen Details.</p>
  <h2>Sicherheitslücken</h2>
  <p>Melde Sicherheitslücken bitte nicht in öffentlichen Issues. Wie du sie meldest, steht in der <a href="${c.cfg.REPO_URL}/security">Sicherheitsrichtlinie auf GitHub</a>.</p>`;
      return {
        title: "Kontakt | Paneroom",
        description: "Fragen zur App, begleitete Tests für Produktionen, Presse und Sicherheitslücken. Per E-Mail an hallo@paneroom.com.",
        body: `
<section class="page-head"><div class="wrap narrow">
  <h1>Kontakt</h1>
  <p class="lead">Paneroom läuft als öffentliche Beta. Für Fragen, begleitete Tests mit Produktionen und alles andere erreichst du uns per E-Mail.</p>
</div></section>
<section class="section"><div class="wrap narrow"><h2 class="sr">So erreichst du uns</h2>${ways}
</div></section>`,
      };
    },
    en: (c) => {
      const m = c.cfg.CONTACT_EMAIL;
      const mail = (s, body = "") => `mailto:${m}?subject=${encodeURIComponent(s)}${body ? `&body=${encodeURIComponent(body)}` : ""}`;
      const form = "Name:\nProduction or company:\nWhat you want to share (e.g. scripts, pitch decks):\nRoughly how many people:\n";
      const ways = m ? `
  ${cards([
    ["Guided test for productions", "Tell us briefly what you produce and which documents you share. We set up Paneroom with you and reply within three working days.", `<a class="btn" href="${mail("Paneroom: guided test", form)}">Request a test</a>`],
    ["Questions about the app", "Something does not work or is missing? Tell us what you tried. Please do not attach confidential files.", `<a class="btn ghost" href="${mail("Paneroom: app question")}">Write an email</a>`],
    ["All other questions", "Press, partnerships or private use.", `<a class="btn ghost" href="${mail("Paneroom: question")}">Write an email</a>`],
    ["Security vulnerabilities", "Please report them by email and not in public, so a gap only becomes known once it is fixed.", `<a class="btn ghost" href="${reportHref(c, "Paneroom: vulnerability")}">Report a vulnerability</a>`],
  ])}
  <p class="note">No mail app at hand? Just write to <a href="mailto:${m}">${m}</a>. We use your email only to reply. Read more in the <a href="${c.href("privacy")}">privacy policy</a>.</p>` : `
  <div class="notice"><p><strong>The contact email is being set up.</strong> Until then, you can reach us through GitHub. You need a free GitHub account for this.</p></div>
  <div class="actions"><a class="btn" href="${c.cfg.REPO_URL}/issues/new?title=${encodeURIComponent("Request")}">Send a request on GitHub</a></div>
  <p class="note">Requests on GitHub are public. Do not share confidential details there.</p>
  <h2>Vulnerabilities</h2>
  <p>Please do not report vulnerabilities in public issues. The <a href="${c.cfg.REPO_URL}/security">security policy on GitHub</a> explains how to report them.</p>`;
      return {
        title: "Contact | Paneroom",
        description: "Questions about the app, guided tests for productions, press and security vulnerabilities. By email to hallo@paneroom.com.",
        body: `
<section class="page-head"><div class="wrap narrow">
  <h1>Contact</h1>
  <p class="lead">Paneroom runs as a public beta. For questions, guided tests with productions and everything else, reach us by email.</p>
</div></section>
<section class="section"><div class="wrap narrow"><h2 class="sr">How to reach us</h2>${ways}
</div></section>`,
      };
    },
  },

  imprint: {
    de: (c) => ({
      title: "Impressum | Paneroom",
      description: "Impressum von Paneroom.",
      noindex: !c.legalComplete,
      body: `
<section class="page-head"><div class="wrap narrow"><h1>Impressum</h1>${c.legalComplete ? "" : `<div class="notice warn"><p><strong>Entwurf.</strong> Die markierten Angaben fehlen noch.</p></div>`}</div></section>
<section class="section"><div class="wrap narrow legal">
  <h2>Angaben gemäß § 5 DDG</h2>
  <p>${c.v("name")}<br>${c.v("street")}<br>${c.v("city")}<br>${c.cfg.LEGAL.country}</p>
  <h2>Kontakt</h2>
  <p>E-Mail: ${c.v("email")}</p>
  ${c.cfg.LEGAL.vatId ? `<h2>Umsatzsteuer-ID</h2><p>Umsatzsteuer-Identifikationsnummer gemäß § 27 a Umsatzsteuergesetz: ${c.cfg.LEGAL.vatId}</p>` : ""}
  <h2>Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV</h2>
  <p>${c.cfg.LEGAL.responsibleContent || c.v("name")}<br>Anschrift wie oben</p>
</div></section>`,
    }),
    en: (c) => ({
      title: "Legal notice | Paneroom",
      description: "Legal notice of Paneroom.",
      noindex: !c.legalComplete,
      body: `
<section class="page-head"><div class="wrap narrow"><h1>Legal notice</h1>${c.legalComplete ? "" : `<div class="notice warn"><p><strong>Draft.</strong> The marked details are still missing.</p></div>`}<p class="lead">The German version is the binding one.</p></div></section>
<section class="section"><div class="wrap narrow legal">
  <h2>Information according to § 5 DDG (German Digital Services Act)</h2>
  <p>${c.v("name")}<br>${c.v("street")}<br>${c.v("city")}<br>Germany</p>
  <h2>Contact</h2>
  <p>Email: ${c.v("email")}</p>
  ${c.cfg.LEGAL.vatId ? `<h2>VAT ID</h2><p>${c.cfg.LEGAL.vatId}</p>` : ""}
  <h2>Responsible for content according to § 18 (2) MStV</h2>
  <p>${c.cfg.LEGAL.responsibleContent || c.v("name")}<br>Address as above</p>
</div></section>`,
    }),
  },

  privacy: {
    de: (c) => ({
      title: "Datenschutzerklärung | Paneroom",
      description: "Wie Paneroom mit Daten umgeht: keine Cookies, kein Tracking. Website, App mit Konto, Speicherung in Frankfurt, Demo und Kontakt.",
      noindex: !c.legalComplete,
      body: `
<section class="page-head"><div class="wrap narrow"><h1>Datenschutzerklärung</h1></div></section>
<section class="section"><div class="wrap narrow legal">
  <h2>Verantwortlich</h2>
  <p>${c.v("name")}, ${c.v("street")}, ${c.v("city")}. E-Mail: ${c.v("email")}</p>
  <h2>Kurz gesagt</h2>
  <p>Diese Website und die App setzen keine Cookies und nutzen kein Tracking und keine Analysewerkzeuge. Schriften, Bilder und Skripte liegen auf demselben Server wie die Website. Die App spricht zusätzlich nur mit ihrem eigenen Server in Frankfurt am Main.</p>
  <h2>Hosting</h2>
  <p>Die Website liegt bei GitHub Pages, einem Dienst der GitHub, Inc., USA. Beim Aufruf verarbeitet GitHub technisch notwendige Daten, etwa die IP-Adresse, um die Seiten auszuliefern und den Dienst abzusichern. Dabei können Daten in die USA übermittelt werden. Rechtsgrundlage ist das berechtigte Interesse an einer sicheren und erreichbaren Website, Art. 6 Abs. 1 lit. f DSGVO. Details stehen in der Datenschutzerklärung von GitHub.</p>
  <h2>Konto und App</h2>
  <p>Für die App unter paneroom.com/app brauchst du ein Konto. Wir verarbeiten dafür die Daten, die nötig sind, um dir die App bereitzustellen. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO.</p>
  <ul class="plain">
    <li><strong>Konto:</strong> E-Mail-Adresse, der Name, den du angibst, ein aus deinem Passwort im Browser abgeleiteter Anmeldewert (gespeichert wird nur ein Hash davon), dein öffentlicher Schlüssel und dein privater Schlüssel in verschlüsselter Form. Dein Passwort selbst erhalten wir nicht.</li>
    <li><strong>Inhalte:</strong> Dateien, Dateinamen, Raumnamen und die Namen, die du für eingeladene Personen vergibst, speichern wir nur verschlüsselt. Wir können sie nicht lesen.</li>
    <li><strong>Metadaten:</strong> Dateigrößen, Zeitpunkte, welche Konten zu welchem Raum gehören, offene Einladungen und das Protokoll, wer wann welche Datei geöffnet hat und wie lange. Das Protokoll sieht der Ersteller des Raums. Wer eingeladen ist, wird darauf beim Freigeben hingewiesen, und der Ersteller sieht Name und E-Mail-Adresse.</li>
    <li><strong>Technik:</strong> Bei jeder Anfrage verarbeitet der Server deine IP-Adresse und schreibt kurzzeitig technische Protokolle. Um massenhaftes Anlegen von Konten zu bremsen, speichern wir beim Anlegen einen Hash aus IP-Adresse und Datum für zwei Tage. Rechtsgrundlage dafür ist das berechtigte Interesse an einem sicheren Dienst, Art. 6 Abs. 1 lit. f DSGVO.</li>
  </ul>
  <p>Die App setzt keine Cookies. Die Anmeldung gilt nur, solange der Tab offen ist. Öffnest du einen Einladungslink, merkt sich der Tab den Einladungscode im Sitzungsspeicher, bis du die Einladung angenommen hast.</p>
  <p>Gespeichert wird bei Supabase (Supabase, Inc.) in einem Rechenzentrum in Frankfurt am Main. Supabase verarbeitet die Daten in unserem Auftrag. Für Zugriffe von außerhalb der EU, etwa durch Unterauftragnehmer von Supabase, gelten die Standardvertragsklauseln der EU-Kommission.</p>
  <p>Wir speichern die Daten, bis du sie löschst. Löschst du dein Konto in der App, löschen wir sofort deine Räume mit allen Dateien, Einladungen und Protokollen, deine Schlüssel und deine Mitgliedschaften in anderen Räumen.</p>
  <h2>Demo im Browser</h2>
  <p>Die Demo verarbeitet alles in deinem Browser. Dateien, die du dort ablegst, verlassen dein Gerät nicht. Teilst du auf Android Dateien aus der Galerie in die Demo, liegen sie kurz im Speicher deines Browsers, bis die Demo sie verschlüsselt hat. Danach wird diese Kopie gelöscht.</p>
  <h2>Kontakt</h2>
  <p>Schreibst du uns eine E-Mail, nutzen wir deine Angaben nur, um deine Anfrage zu beantworten. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b oder f DSGVO. Wir löschen die Nachricht, wenn sie erledigt ist und keine Aufbewahrungspflicht besteht. Anfragen über GitHub sind öffentlich und unterliegen den Regeln von GitHub.</p>
  <h2>Deine Rechte</h2>
  <p>Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit und Widerspruch nach Art. 15 bis 21 DSGVO. Du kannst dich außerdem bei einer Datenschutzaufsichtsbehörde beschweren.</p>
  ${c.cfg.LEGAL.reviewed ? "" : `<p class="note">Diese Erklärung beschreibt die Technik dieser Website und der App. Sie wurde noch nicht anwaltlich geprüft. Stand: 5. Dezember 2026.</p>`}
</div></section>`,
    }),
    en: (c) => ({
      title: "Privacy policy | Paneroom",
      description: "How Paneroom handles data: no cookies, no tracking. Website, app with account, storage in Frankfurt, demo and contact.",
      noindex: !c.legalComplete,
      body: `
<section class="page-head"><div class="wrap narrow"><h1>Privacy policy</h1><p class="lead">The German version is the binding one.</p></div></section>
<section class="section"><div class="wrap narrow legal">
  <h2>Controller</h2>
  <p>${c.v("name")}, ${c.v("street")}, ${c.v("city")}. Email: ${c.v("email")}</p>
  <h2>In short</h2>
  <p>This website and the app set no cookies and use no tracking or analytics tools. Fonts, images and scripts are served from the same server as the website. The app also talks only to its own server in Frankfurt am Main.</p>
  <h2>Hosting</h2>
  <p>The website is hosted on GitHub Pages, a service of GitHub, Inc., USA. When you visit, GitHub processes technically necessary data such as your IP address to deliver the pages and keep the service secure. Data may be transferred to the USA. The legal basis is the legitimate interest in a secure and available website, Art. 6 (1) (f) GDPR. Details are in GitHub's privacy statement.</p>
  <h2>Account and app</h2>
  <p>The app at paneroom.com/app needs an account. We process the data needed to provide the app to you. The legal basis is Art. 6 (1) (b) GDPR.</p>
  <ul class="plain">
    <li><strong>Account:</strong> email address, the name you enter, a sign-in value that your browser derives from your password (only a hash of it is stored), your public key and your private key in encrypted form. We never receive your password itself.</li>
    <li><strong>Content:</strong> files, file names, space names and the names you give invited people are stored only in encrypted form. We cannot read them.</li>
    <li><strong>Metadata:</strong> file sizes, times, which accounts belong to which space, open invitations and the access log of who opened which file when and for how long. The creator of a space sees its log. Invited people are told about this, and the creator sees their name and email address.</li>
    <li><strong>Technical data:</strong> for every request, the server processes your IP address and briefly keeps technical logs. To slow down mass sign-ups, we store a hash of IP address and date for two days when an account is created. The legal basis is the legitimate interest in a secure service, Art. 6 (1) (f) GDPR.</li>
  </ul>
  <p>The app sets no cookies. Signing in only lasts while the tab is open. If you open an invitation link, the tab remembers the invitation code in session storage until you have accepted it.</p>
  <p>Data is stored with Supabase (Supabase, Inc.) in a data centre in Frankfurt am Main. Supabase processes the data on our behalf. For access from outside the EU, for example by Supabase's subprocessors, the European Commission's standard contractual clauses apply.</p>
  <p>We keep the data until you delete it. When you delete your account in the app, we immediately delete your spaces with all files, invitations and logs, your keys and your memberships in other spaces.</p>
  <h2>Browser demo</h2>
  <p>The demo processes everything in your browser. Files you add there never leave your device. If you share files from your Android gallery into the demo, they stay briefly in your browser's storage until the demo has encrypted them. That copy is then deleted.</p>
  <h2>Contact</h2>
  <p>If you email us, we use your details only to answer your request. The legal basis is Art. 6 (1) (b) or (f) GDPR. We delete the message once it is settled and no retention duty applies. Requests through GitHub are public and subject to GitHub's terms.</p>
  <h2>Your rights</h2>
  <p>You have the right of access, rectification, erasure, restriction of processing, data portability and objection under Art. 15 to 21 GDPR. You can also lodge a complaint with a data protection supervisory authority.</p>
  ${c.cfg.LEGAL.reviewed ? "" : `<p class="note">This policy describes the technology of this website and the app. It has not been reviewed by a lawyer yet. As of 5 December 2026.</p>`}
</div></section>`,
    }),
  },
};
