// Vitreo – Prüfungen für die gebaute Website. Ohne Abhängigkeiten: node site/check.mjs
// SPDX-License-Identifier: AGPL-3.0-only
// Prüft interne Links, Anker, eindeutige Titel und Beschreibungen, hreflang-Paare,
// eine h1 pro Seite, Bilder mit alt und verbotene Aussagen.

import { readFile, readdir, stat } from "node:fs/promises";
import { join, dirname, normalize, relative } from "node:path";
import { fileURLToPath } from "node:url";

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

if (errors.length) { console.error(errors.join("\n")); console.error(`\n${errors.length} Fehler in ${files.length} Seiten.`); process.exit(1); }
console.log(`OK: ${files.length} Seiten, alle internen Links, Titel, Beschreibungen, h1 und hreflang geprüft.`);
