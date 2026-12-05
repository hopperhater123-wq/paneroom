// Paneroom – Probeumzug auf eine eigene Domain und zurück, in einer Kopie des Repos.
// SPDX-License-Identifier: AGPL-3.0-only
// Aufruf: node site/domain-test.mjs [https://deine-domain.tld] [--qa]
// Ändert nichts im echten Repo. Baut die Seite in einem Temp-Ordner mit der Testdomain,
// prüft alles mit check.mjs, sucht Reste der alten Adresse und baut dann wieder zurück.

import { cp, mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { SITE_URL as OLD } from "./config.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const NEW = (process.argv.slice(2).find(a => a.startsWith("https://")) || "https://paneroom.example").replace(/\/+$/, "");
const tmp = await mkdtemp(join(tmpdir(), "paneroom-domain-"));
await cp(ROOT, tmp, { recursive: true, filter: s => !/[\\/](\.git|node_modules)$/.test(s) });

const run = (url, script) => execFileSync(process.execPath, [join(tmp, "site", script)], { env: { ...process.env, SITE_URL: url }, encoding: "utf8" }).trim();
const scan = async (needle) => {
  const hits = [];
  for (const e of await readdir(tmp, { recursive: true, withFileTypes: true })) {
    const p = join(e.parentPath ?? e.path, e.name);
    if (!e.isFile() || !/\.(html|xml|txt)$/.test(e.name) || /[\\/]node_modules[\\/]/.test(p)) continue;
    if ((await readFile(p, "utf8")).includes(needle)) hits.push(p.slice(tmp.length + 1));
  }
  return hits;
};

try {
  console.log(`Hin:    ${NEW}`);
  console.log("  " + run(NEW, "build.mjs").split("\n")[0]);
  console.log("  " + run(NEW, "check.mjs"));
  // Gesucht wird die volle Adresse mit https://, damit eine E-Mail wie hallo@domain nicht als Rest zählt
  const left = await scan(OLD + "/");
  if (left.length) throw new Error(`Alte Adresse steht noch in: ${left.join(", ")}`);
  console.log("  Keine Reste der alten Adresse.");
  if (process.argv.includes("--qa")) {
    // Browserprüfung aller Seiten an der Wurzel der neuen Domain (braucht Python-Playwright)
    console.log("  " + execFileSync("python3", [join(tmp, "site", "qa.py")], { env: { ...process.env, SITE_URL: NEW }, encoding: "utf8" }).trim());
  }

  console.log(`Zurück: ${OLD}`);
  console.log("  " + run(OLD, "build.mjs").split("\n")[0]);
  console.log("  " + run(OLD, "check.mjs"));
  const back = await scan(NEW + "/");
  if (back.length) throw new Error(`Testdomain steht noch in: ${back.join(", ")}`);
  console.log("  Keine Reste der Testdomain. Umzug und Rückweg funktionieren.");
} catch (e) {
  console.error(e.stderr?.toString() || e.stdout?.toString() || e.message);
  process.exitCode = 1;
} finally {
  await rm(tmp, { recursive: true, force: true });
}
