// Paneroom – Generator für die Website. Ohne Abhängigkeiten: node site/build.mjs
// SPDX-License-Identifier: AGPL-3.0-only
//
// Schreibt /index.html (Sprachwahl), /404.html, /de/**, /en/**, /sitemap.xml, /robots.txt, /.well-known/security.txt.
// Alle internen Links sind relativ, damit die Seite unter /paneroom/ und später unter einer eigenen Domain läuft.

import { mkdir, writeFile, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as cfg from "./config.mjs";
import { PAGES, SLUGS, UI } from "./content.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

// Domain: aus config.mjs, für Tests per Umgebungsvariable überschreibbar (SITE_URL=https://… node site/build.mjs)
const SITE_URL = String(process.env.SITE_URL || cfg.SITE_URL).replace(/\/+$/, "");
const site = new URL(SITE_URL + "/");
if (site.protocol !== "https:" || site.search || site.hash) throw new Error(`SITE_URL muss mit https:// beginnen und darf keine ? oder # enthalten: ${SITE_URL}`);
const onGithubIo = site.hostname.endsWith(".github.io");
if (!onGithubIo && site.pathname !== "/") throw new Error(`Eine eigene Domain liegt bei GitHub Pages an der Wurzel. SITE_URL ohne Pfad angeben, z. B. https://${site.hostname}`);
const LANGS = ["de", "en"];
const BUILD = new Date().toISOString().slice(0, 10);
const legalComplete = ["name", "street", "city", "email"].every(k => cfg.LEGAL[k]);

const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'none'; manifest-src 'self'; form-action 'none'; base-uri 'none'";
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const url = (lang, slug) => `${SITE_URL}/${lang}/${slug ? slug + "/" : ""}`;

const LABELS = {
  de: { name: "Name", street: "Straße und Hausnummer", city: "PLZ und Ort", email: "E-Mail" },
  en: { name: "Name", street: "Street and number", city: "Postcode and town", email: "Email" },
};

function ctx(lang, slug) {
  const root = slug ? "../../" : "../";
  return {
    lang, cfg, root, legalComplete,
    href: s => `${root}${lang}/${s ? s + "/" : ""}`,
    v: k => cfg.LEGAL[k] ? esc(cfg.LEGAL[k]) : `<mark class="missing">${UI[lang].missing}: ${LABELS[lang][k]}</mark>`,
  };
}

function header(c, slug) {
  const ui = UI[c.lang];
  const other = `${c.root}${ui.other}/${slug ? slug + "/" : ""}`;
  // Ein Eintrag mit # zeigt auf einen Abschnitt der Startseite (Lösungen), alle anderen auf eigene Seiten
  const items = Object.entries(ui.nav).map(([s, label]) =>
    `<li><a href="${s.startsWith("#") ? c.href("") + s : c.href(s)}"${s === slug ? ' aria-current="page"' : ""}>${label}</a></li>`).join("");
  return `<a class="skip" href="#main">${ui.skip}</a>
<header class="top"><div class="wrap top-inner">
  <a class="brand" href="${c.href("")}" aria-label="${ui.home}"${slug === "" ? ' aria-current="page"' : ""}><img src="${c.root}assets/icon.svg" alt="" width="28" height="28">paneroom</a>
  <nav class="nav" aria-label="${c.lang === "de" ? "Hauptnavigation" : "Main navigation"}">
    <button class="menu-btn" type="button" popovertarget="menu" aria-controls="menu" aria-expanded="false">${ui.menu}</button>
    <ul id="menu" class="menu" popover>${items}
      <li class="lang"><a href="${other}" hreflang="${ui.other}" lang="${ui.other}" aria-label="${ui.switchLabel}">${ui.otherName}</a></li>
      <li class="login"><a href="${c.root}app/">${ui.login}</a></li>
      <li class="menu-cta"><a class="btn small" href="${c.root}app/#/signup">${ui.cta}</a></li>
    </ul>
  </nav>
</div></header>`;
}

function footer(c) {
  const ui = UI[c.lang], f = ui.footer, n = ui.names;
  const link = s => `<li><a href="${c.href(s)}">${n[s]}</a></li>`;
  return `<footer class="foot"><div class="wrap">
  <div class="foot-grid">
    <div class="foot-brand"><a class="brand" href="${c.href("")}"><img src="${c.root}assets/icon.svg" alt="" width="24" height="24">paneroom</a><p>${f.status}</p></div>
    <nav aria-label="${f.areas}"><h2>${f.areas}</h2><ul>${["film-media", "agencies-teams", "private-personal"].map(link).join("")}</ul></nav>
    <nav aria-label="${f.product}"><h2>${f.product}</h2><ul>${["how-it-works", "security", "faq", "roadmap"].map(link).join("")}<li><a href="${c.root}demo/">${f.demo}</a></li><li><a href="${c.root}app/">${f.app}</a></li></ul></nav>
    <nav aria-label="${f.company}"><h2>${f.company}</h2><ul>${["about", "contact"].map(link).join("")}<li><a href="${cfg.REPO_URL}">${f.source}</a></li></ul></nav>
  </div>
  <div class="foot-legal"><p>${f.license}</p><ul><li><a href="${c.href("imprint")}">${f.imprint}</a></li><li><a href="${c.href("privacy")}">${f.privacy}</a></li></ul></div>
</div></footer>`;
}

function head({ lang, title, description, canonical, alternates, root, noindex, ogImage }) {
  const ui = UI[lang] || UI.de;
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${noindex ? '<meta name="robots" content="noindex">\n' : ""}<link rel="canonical" href="${canonical}">
${alternates.map(([l, h]) => `<link rel="alternate" hreflang="${l}" href="${h}">`).join("\n")}
<meta name="theme-color" content="#ECEDEC">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Paneroom">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:locale" content="${ui.locale}">
<meta property="og:image" content="${ogImage}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${root}assets/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${root}assets/icon-192.png">
<link rel="preload" href="${root}assets/fonts/familjen-grotesk-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${root}assets/site.css">
<script src="${root}assets/site.js" defer></script>
</head>`;
}

const out = [];
async function emit(path, html) {
  const file = join(ROOT, path);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, html);
  out.push(path);
}

const sitemap = [];

for (const lang of LANGS) {
  await rm(join(ROOT, lang), { recursive: true, force: true });
  for (const slug of SLUGS) {
    const c = ctx(lang, slug);
    const p = PAGES[slug][lang](c);
    const alternates = [["de", url("de", slug)], ["en", url("en", slug)], ["x-default", url("en", slug)]];
    const jsonLd = slug === "" ? `\n<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "WebSite", name: "Paneroom", url: url(lang, ""), inLanguage: lang })}</script>` : "";
    // JSON-LD steht als Datenblock im Body; CSP blockiert ihn nicht, weil er nicht ausgeführt wird.
    const html = `${head({ lang, title: p.title, description: p.description, canonical: url(lang, slug), alternates, root: c.root, noindex: p.noindex, ogImage: `${SITE_URL}/assets/og-${lang}.png` })}
<body${slug === "" ? ' class="home"' : ""}>
${header(c, slug)}
<main id="main" tabindex="-1">${p.body}
</main>
${footer(c)}${jsonLd}
</body>
</html>
`;
    await emit(`${lang}/${slug ? slug + "/" : ""}index.html`, html);
    if (!p.noindex) sitemap.push(slug);
  }
}

// Sprachwahl an der Wurzel: kein automatisches Umleiten per Skript, Suchmaschinen sehen beide Sprachen.
await emit("index.html", `${head({ lang: "en", title: "Paneroom: choose your language / Sprache wählen", description: "Paneroom is a space for sharing scripts, designs and private memories without handing over the file. Choose your language.", canonical: `${SITE_URL}/`, alternates: [["de", url("de", "")], ["en", url("en", "")], ["x-default", `${SITE_URL}/`]], root: "./", ogImage: `${SITE_URL}/assets/og-en.png` })}
<body class="chooser">
<main id="main" class="wrap chooser-inner">
  <img src="assets/icon.svg" alt="" width="56" height="56">
  <h1>paneroom</h1>
  <p lang="de">Zeigen, ohne herzugeben.</p>
  <p>Show it without handing it over.</p>
  <ul class="choose">
    <li><a class="btn" href="de/" hreflang="de" lang="de">Deutsch</a></li>
    <li><a class="btn ghost" href="en/" hreflang="en">English</a></li>
  </ul>
</main>
</body>
</html>
`);

// 404 liegt an der Wurzel, wird aber unter beliebigen Pfaden ausgeliefert. Darum absolute Pfade aus SITE_URL.
const base = new URL(SITE_URL + "/").pathname;
await emit("404.html", `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${UI.de.notFound.title} | Paneroom</title>
<link rel="icon" href="${base}assets/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${base}assets/site.css">
</head>
<body class="chooser">
<main id="main" class="wrap chooser-inner">
  <img src="${base}assets/icon.svg" alt="" width="56" height="56">
  <h1>${UI.de.notFound.title}</h1>
  <p>${UI.de.notFound.text}</p>
  <p lang="en">${UI.en.notFound.text}</p>
  <ul class="choose">
    <li><a class="btn" href="${base}de/">${UI.de.notFound.back}</a></li>
    <li><a class="btn ghost" href="${base}en/" lang="en">${UI.en.notFound.back}</a></li>
  </ul>
</main>
</body>
</html>
`);

await emit("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${sitemap.filter((s, i, a) => a.indexOf(s) === i).flatMap(slug => LANGS.map(lang => `  <url>
    <loc>${url(lang, slug)}</loc>
    <lastmod>${BUILD}</lastmod>
    <xhtml:link rel="alternate" hreflang="de" href="${url("de", slug)}"/>
    <xhtml:link rel="alternate" hreflang="en" href="${url("en", slug)}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${url("en", slug)}"/>
  </url>`)).join("\n")}
</urlset>
`);

// CNAME folgt automatisch aus SITE_URL: eigene Domain → Datei schreiben, github.io → Datei entfernen
if (onGithubIo) await rm(join(ROOT, "CNAME"), { force: true });
else await emit("CNAME", site.hostname + "\n");

// security.txt nach RFC 9116: wohin Sicherheitslücken gehen. Nur mit Kontakt-E-Mail.
const secTxt = ".well-known/security.txt";
if (cfg.CONTACT_EMAIL) await emit(secTxt, `Contact: mailto:${cfg.CONTACT_EMAIL}
Expires: ${cfg.SECURITY_TXT_EXPIRES}
Preferred-Languages: de, en
Canonical: ${SITE_URL}/${secTxt}
Policy: ${cfg.REPO_URL}/blob/main/SECURITY.md
`);
else await rm(join(ROOT, secTxt), { force: true });

await emit("robots.txt", `User-agent: *
Allow: /

Sitemap: ${SITE_URL}/sitemap.xml
`);

console.log(`Adresse: ${SITE_URL}/ ${onGithubIo ? "(GitHub Pages, keine CNAME-Datei)" : "(eigene Domain, CNAME geschrieben)"}`);
console.log(`Gebaut: ${out.length} Dateien. Pflichtangaben ${legalComplete ? "vollständig" : "unvollständig (Impressum und Datenschutz auf noindex)"}. Kontakt-E-Mail ${cfg.CONTACT_EMAIL ? "gesetzt" : "fehlt (Hinweis plus GitHub)"}.`);
