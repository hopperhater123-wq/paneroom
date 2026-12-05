// Paneroom – Prüfungen für die gebaute Website. Ohne Abhängigkeiten: node site/check.mjs
// SPDX-License-Identifier: AGPL-3.0-only
// Prüft interne Links, Anker, eindeutige Titel und Beschreibungen, hreflang-Paare,
// eine h1 pro Seite, Bilder mit alt und verbotene Aussagen.

import { readFile, readdir, stat } from "node:fs/promises";
import { join, dirname, normalize, relative } from "node:path";
import { fileURLToPath } from "node:url";
import * as cfg from "./config.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const files = [];
async function walk(d) {
  for (const e of await readdir(d, { withFileTypes: true })) {
    const p = join(d, e.name);
    if (e.isDirectory()) await walk(p);
    else if (e.name.endsWith(".html")) files.push(p);
  }
}
for (const d of ["de", "en"]) await walk(join(ROOT, d));
files.push(join(ROOT, "index.html"));

const errors = [], titles = new Map(), descs = new Map();
const SITE_URL = String(process.env.SITE_URL || cfg.SITE_URL).replace(/\/+$/, "");
// Jede absolute Adresse in canonical, hreflang, og:url, og:image, Sitemap und robots.txt muss mit SITE_URL beginnen
const ABS = /(?:rel="(?:canonical|alternate)"[^>]*href|property="og:(?:url|image)"[^>]*content)="([^"]+)"/g;
const onDomain = (where, u) => { if (!u.startsWith(SITE_URL + "/")) errors.push(`${where}: Adresse passt nicht zu SITE_URL: ${u}`); };
const exists = async p => { try { await stat(p); return true; } catch { return false; } };
// Aussagen, die die Website nie machen darf (Auftrag, Abschnitt Texte)
const FORBIDDEN = [/100\s?%\s?sicher/i, /screenshots? (sind )?unmöglich/i, /absolut geschützt/i, /vollständig anonym/i, /screenshots? impossible/i, /completely anonymous/i, /100\s?% secure/i, /ist bereits vollständig ende-zu-ende/i, /is (already )?fully end-to-end encrypted/i];

for (const f of files) {
  const html = await readFile(f, "utf8");
  const rel = relative(ROOT, f);
  const text = html.replace(/<[^>]+>/g, " ");
  const title = html.match(/<title>(.*?)<\/title>/)?.[1];
  const desc = html.match(/<meta name="description" content="(.*?)"/)?.[1];
  if (!title) errors.push(`${rel}: kein <title>`);
  if (!desc) errors.push(`${rel}: keine Beschreibung`);
  if (titles.has(title)) errors.push(`${rel}: Titel doppelt mit ${titles.get(title)}`); else titles.set(title, rel);
  if (descs.has(desc)) errors.push(`${rel}: Beschreibung doppelt mit ${descs.get(desc)}`); else descs.set(desc, rel);
  if (desc && desc.length > 170) errors.push(`${rel}: Beschreibung zu lang (${desc.length})`);
  const h1 = (html.match(/<h1[\s>]/g) || []).length;
  if (h1 !== 1) errors.push(`${rel}: ${h1} h1-Überschriften`);
  if (!/hreflang="de"/.test(html) || !/hreflang="en"/.test(html)) errors.push(`${rel}: hreflang fehlt`);
  for (const img of html.match(/<img\b[^>]*>/g) || []) if (!/\balt=/.test(img)) errors.push(`${rel}: Bild ohne alt`);
  for (const re of FORBIDDEN) if (re.test(text)) errors.push(`${rel}: verbotene Aussage ${re}`);
  if (/—|–/.test(text.replace(/<title>.*?<\/title>/, ""))) errors.push(`${rel}: Gedankenstrich im Text`);
  for (const [, u] of html.matchAll(ABS)) onDomain(rel, u);
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]));
  for (const [, href] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    if (/^(https?:|mailto:|data:)/.test(href)) continue;
    const [path, hash] = href.split("#");
    if (!path) { if (hash && !ids.has(hash)) errors.push(`${rel}: Anker #${hash} fehlt`); continue; }
    let target = normalize(join(dirname(f), path));
    if (path.endsWith("/")) target = join(target, "index.html");
    if (!(await exists(target))) errors.push(`${rel}: Link ins Leere ${href}`);
  }
}

const sm = await readFile(join(ROOT, "sitemap.xml"), "utf8");
for (const [, u] of sm.matchAll(/(?:<loc>|href=")([^<"]+)/g)) onDomain("sitemap.xml", u);
const robots = await readFile(join(ROOT, "robots.txt"), "utf8");
onDomain("robots.txt", robots.match(/Sitemap: (\S+)/)?.[1] || "");
const notFound = await readFile(join(ROOT, "404.html"), "utf8");
const base = new URL(SITE_URL + "/").pathname;
for (const [, h] of notFound.matchAll(/\s(?:href|src)="([^"]+)"/g)) if (!h.startsWith(base)) errors.push(`404.html: Pfad passt nicht zu SITE_URL: ${h}`);
const host = new URL(SITE_URL).hostname;
const cname = await readFile(join(ROOT, "CNAME"), "utf8").then(t => t.trim(), () => null);
if (host.endsWith(".github.io") ? cname !== null : cname !== host) errors.push(`CNAME passt nicht zu SITE_URL (Datei: ${cname}, erwartet: ${host.endsWith(".github.io") ? "keine" : host})`);

// security.txt: Kontakt wie in config.mjs, Canonical auf SITE_URL, Ablaufdatum mehr als 30 Tage und höchstens ein gutes Jahr entfernt
const sec = await readFile(join(ROOT, ".well-known/security.txt"), "utf8").catch(() => null);
if (cfg.CONTACT_EMAIL) {
  if (!sec) errors.push("security.txt fehlt, obwohl eine Kontakt-E-Mail gesetzt ist");
  else {
    if (!sec.includes(`Contact: mailto:${cfg.CONTACT_EMAIL}\n`)) errors.push("security.txt: Contact passt nicht zu CONTACT_EMAIL");
    onDomain("security.txt", sec.match(/Canonical: (\S+)/)?.[1] || "");
    const days = (Date.parse(sec.match(/Expires: (\S+)/)?.[1]) - Date.now()) / 864e5;
    if (!(days > 30)) errors.push(`security.txt läuft in ${Math.floor(days)} Tagen ab. SECURITY_TXT_EXPIRES in config.mjs verlängern.`);
    if (days > 400) errors.push("security.txt: Ablaufdatum liegt mehr als ein Jahr in der Zukunft");
  }
}

if (errors.length) { console.error(errors.join("\n")); console.error(`\n${errors.length} Fehler in ${files.length} Seiten.`); process.exit(1); }
console.log(`OK: ${files.length} Seiten für ${SITE_URL}/. Links, Titel, Beschreibungen, h1, hreflang, Sitemap, robots.txt, security.txt, 404 und CNAME passen.`);
