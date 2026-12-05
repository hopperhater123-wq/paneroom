// Paneroom – Demo: Projektraum für Film, Agenturen und Teams
// SPDX-License-Identifier: AGPL-3.0-only
//
// Eine Produktion gibt Dateien an benannte Personen. Jede Datei hat einen eigenen Schlüssel.
// Jede eingeladene Person bekommt für jede Datei eigene Schlüsselanteile (reshare).
// Beendet die Produktion einen Zugang, löscht die Demo genau diese Anteile.
// Alle Personen sitzen hier im selben Browser. Die Demo sendet nichts.
import { seal, open, reshare, wipe } from "./crypto.js";

const MAX_BYTES = 50 * 1024 * 1024;
const OWNER = "M";
const PEOPLE = {
  M: { name: "Mara Köhler", short: "MK", role: "Produktion" },
  J: { name: "Jonas Weber", short: "JW", role: "Schauspiel" },
  L: { name: "Lea Brandt", short: "LB", role: "Kamera" },
};
const GUESTS = ["J", "L"];
const P = { me: OWNER, items: [], active: { J: true, L: true }, log: [], sheet: null, viewer: null, busy: false };

const $ = s => document.querySelector(s);
const scr = $("#screenP");
const esc = v => String(v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const now = () => new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
const hm = t => t.slice(0, 5);
const aadFor = id => new TextEncoder().encode(`paneroom:item:${id}`);
const dur = ms => { const s = Math.max(1, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")} Min.`; };
const ICON = {
  doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 3h9l4 4v14H6z"/><path d="M9 12h7M9 16h5"/></svg>',
  image: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 16l5-5 5 5 3-3 5 5"/></svg>',
  video: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="6" width="13" height="12" rx="3"/><path d="M16 10l5-3v10l-5-3z"/></svg>',
  audio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/></svg>',
};
ICON.script = ICON.doc;

function log(msg) { P.log.unshift({ t: now(), msg }); $("#logP").innerHTML = P.log.slice(0, 40).map(e => `<li><time>${e.t}</time><span>${esc(e.msg)}</span></li>`).join(""); }

/* Dateien: verschlüsseln, je Person eigene Anteile, löschen */
async function addItem(title, kind, mime, bytes, note = "") {
  const id = crypto.randomUUID();
  const box = await seal(bytes, 2, aadFor(id));
  bytes.fill(0);
  const grants = {};
  for (const g of GUESTS) if (P.active[g]) grants[g] = reshare(box.shares, 2);
  P.items.unshift({ id, title, kind, mime, note, at: now(), dead: false, ciphertext: box.ciphertext, iv: box.iv, own: box.shares, grants, seen: [] });
  log(`${PEOPLE.M.name} hat „${title}“ verschlüsselt abgelegt`);
}
function killItem(it) {
  wipe(it.ciphertext, ...it.own, ...Object.values(it.grants).flat());
  it.grants = {}; it.dead = true;
}
function endAccess(g) {
  let n = 0;
  for (const it of P.items) if (it.grants[g]) { wipe(...it.grants[g]); delete it.grants[g]; n++; }
  P.active[g] = false;
  log(`${PEOPLE.M.name} hat den Zugang von ${PEOPLE[g].name} beendet. Seine Schlüsselanteile für ${n} ${n === 1 ? "Datei sind" : "Dateien sind"} gelöscht`);
}
function restoreAccess(g) {
  for (const it of P.items) if (!it.dead) it.grants[g] = reshare(it.own, 2);
  P.active[g] = true;
  log(`${PEOPLE.M.name} hat ${PEOPLE[g].name} wieder eingeladen. Paneroom hat neue Schlüsselanteile erzeugt`);
}

/* Ansicht */
async function view(id) {
  if (P.viewer || P.busy) return;
  const it = P.items.find(i => i.id === id);
  if (!it || it.dead) return;
  const shares = P.me === OWNER ? it.own : it.grants[P.me];
  if (!shares) { log(`${PEOPLE[P.me].name} kann „${it.title}“ nicht öffnen. Es fehlen die Schlüsselanteile`); return; }
  P.busy = true;
  let bytes;
  try { bytes = await open({ ciphertext: it.ciphertext, iv: it.iv }, shares, aadFor(it.id)); }
  catch (_) { log(`„${it.title}“ ließ sich nicht entschlüsseln`); return; }
  finally { P.busy = false; }
  let url = null;
  if (!["script", "doc"].includes(it.kind)) { url = URL.createObjectURL(new Blob([bytes], { type: it.mime })); bytes.fill(0); bytes = null; }
  P.viewer = { id: it.id, title: it.title, kind: it.kind, bytes, url, t: now(), start: Date.now(), who: P.me, blur: !document.hasFocus() };
  P.sheet = null;
  log(`${PEOPLE[P.me].name} hat „${it.title}“ geöffnet`);
}
function closeViewer() {
  const v = P.viewer;
  if (!v) return;
  if (v.url) URL.revokeObjectURL(v.url);
  if (v.bytes) v.bytes.fill(0);
  const it = P.items.find(i => i.id === v.id);
  const d = dur(Date.now() - v.start);
  if (it) it.seen.unshift({ who: v.who, t: v.t, d });
  log(`${PEOPLE[v.who].name} hat „${v.title}“ geschlossen, ${d} angesehen`);
  P.viewer = null;
}
// Drehbuchzeilen tragen ein Kürzel: T Titel, H Szene, A Handlung, C Figur, D Dialog
function paper(kind, text) {
  const page = document.createElement("div");
  page.className = `paper ${kind}`;
  if (kind === "doc") { page.textContent = text; return page; }
  for (const line of text.split("\n")) {
    const m = line.match(/^([TAHCD]):(.*)$/);
    const p = document.createElement("p");
    if (m) p.className = `s-${m[1].toLowerCase()}`;
    p.textContent = m ? m[2] : line;
    page.append(p);
  }
  return page;
}
function mountViewer() {
  const v = P.viewer, m = scr.querySelector(".media");
  let el;
  if (v.kind === "script" || v.kind === "doc") {
    el = document.createElement("div"); el.className = "paper-scroll";
    el.append(paper(v.kind, new TextDecoder().decode(v.bytes)));
    m.classList.add("on-paper");
  } else if (v.kind === "audio") { el = document.createElement("audio"); el.controls = true; el.setAttribute("controlslist", "nodownload"); el.src = v.url; }
  else if (v.kind === "video") { el = document.createElement("video"); el.controls = true; el.setAttribute("controlslist", "nodownload noremoteplayback"); el.disablePictureInPicture = true; el.src = v.url; }
  else { el = document.createElement("img"); el.src = v.url; el.alt = v.title; el.draggable = false; }
  m.prepend(el);
}
function viewerHtml() {
  const v = P.viewer, stamp = `${PEOPLE[v.who].name}, ${hm(v.t)}`;
  return `<div class="viewer"><header><span>${esc(v.title)}</span><button type="button" data-closeview>Schließen</button></header>
    <div class="media"><div class="wm" aria-hidden="true">${Array(36).fill(`<span>${esc(stamp)}</span>`).join("")}</div><div class="veil"${v.blur ? "" : " hidden"}><div><p class="veil-t">Ansicht verborgen</p><p class="veil-s">Das Fenster war nicht im Vordergrund.</p></div></div></div>
    <footer>Nur auf diesem Gerät entschlüsselt. Kein Download.</footer></div>`;
}

/* Oberfläche */
const live = () => P.items.filter(i => !i.dead);
function tile(it) {
  if (it.dead) return P.me === OWNER ? `<div class="tile dead"><span class="ic">${ICON[it.kind]}</span><div><div class="t">${esc(it.title)}</div><div class="m">Gelöscht</div></div></div>` : "";
  const last = it.seen.find(s => s.who !== OWNER);
  const meta = it.note || `${hm(it.at)} Uhr`;
  const st = P.me === OWNER
    ? `<div class="s${last ? " ok" : ""}">${last ? `${PEOPLE[last.who].name.split(" ")[0]} hat es um ${hm(last.t)} geöffnet` : "Noch nicht geöffnet"}</div>`
    : '<div class="s ok">Öffnen</div>';
  return `<button type="button" class="tile fg" data-${P.me === OWNER ? "item" : "view"}="${it.id}"><span class="ic">${ICON[it.kind]}</span><div><div class="t">${esc(it.title)}</div><div class="m">${esc(meta)}</div>${st}</div></button>`;
}
function people() {
  return `<div class="people fg">${GUESTS.map(g => `<div class="person"><span class="av ${g === "J" ? "t" : "g"}">${PEOPLE[g].short}</span><div><div class="pn">${PEOPLE[g].name}</div><div class="pr">${PEOPLE[g].role}, ${P.active[g] ? "Zugang aktiv" : "Zugang beendet"}</div></div>${P.active[g] ? `<button type="button" data-endask="${g}">Beenden</button>` : `<button type="button" data-restore="${g}">Einladen</button>`}</div>`).join("")}</div>`;
}
function sheetHtml() {
  const s = P.sheet;
  if (!s) return "";
  let body = "";
  if (s.type === "item") {
    const it = P.items.find(i => i.id === s.id);
    const seen = it.seen.filter(x => x.who !== OWNER).slice(0, 3).map(x => `<li>${PEOPLE[x.who].name}, ${hm(x.t)} Uhr, ${x.d}</li>`).join("");
    body = `<h3>${esc(it.title)}</h3>${seen ? `<ul class="seen">${seen}</ul>` : "<p>Noch niemand hat diese Datei geöffnet.</p>"}<button type="button" class="go" data-view="${it.id}">Ansehen</button>${s.confirm ? `<button type="button" class="danger" data-kill="${it.id}">Endgültig löschen</button>` : `<button type="button" class="danger" data-delask="${it.id}">Löschen</button>`}<button type="button" data-close>Schließen</button>`;
  }
  if (s.type === "end") {
    const g = s.who;
    body = `<h3>Zugang von ${PEOPLE[g].name} beenden?</h3><p>Paneroom löscht die Schlüsselanteile von ${PEOPLE[g].name.split(" ")[0]} für alle Dateien in diesem Raum. Was schon angesehen wurde, kann sich jemand gemerkt oder abgefilmt haben.</p><button type="button" class="danger" data-end="${g}">Zugang beenden</button><button type="button" data-close>Abbrechen</button>`;
  }
  if (s.type === "invite") {
    body = `<h3>Person einladen</h3><div class="link">paneroom.com/r/${s.token}</div><p>So sieht ein Einladungslink in der App aus. Jede Person bekommt ihren eigenen Link, und ihr Name steht später im Wasserzeichen. In der Demo sind Jonas und Lea schon eingeladen.</p><button type="button" data-close>Fertig</button>`;
  }
  return `<div class="shade" data-close></div><div class="sheet">${body}</div>`;
}
function render() {
  $("#asM").setAttribute("aria-pressed", P.me === OWNER);
  $("#asJ").setAttribute("aria-pressed", P.me === "J");
  const owner = P.me === OWNER, n = live().length;
  let main;
  if (owner) {
    main = `<p class="label">Personen</p>${people()}<p class="label">Dateien</p><div class="grid">${P.items.map(tile).join("")}<label class="tile add" for="upP">Datei hinzufügen</label></div>
      <input type="file" id="upP" accept="image/*,video/*,audio/*,text/plain" hidden>`;
  } else if (P.active[P.me]) {
    main = `<div class="info fg">Alles, was du hier öffnest, trägt deinen Namen. Herunterladen geht nicht.</div><div class="grid">${P.items.map(tile).join("")}</div>`;
  } else {
    main = `<div class="gone fg"><h4>Zugang beendet</h4><p>${PEOPLE.M.name} hat deinen Zugang zu diesem Projektraum beendet. Deine Schlüsselanteile sind gelöscht, und keine Datei lässt sich mehr öffnen.</p></div>`;
  }
  scr.innerHTML = `
    <div class="sbar"><span>${hm(now())}</span><span>Paneroom</span></div>
    <div class="ahead"><div><h3>Staffel 2, Folge 3</h3><small>${owner ? `Projektraum, ${n} ${n === 1 ? "Datei" : "Dateien"}` : `Geteilt von ${PEOPLE.M.name}`}</small></div><div class="duo"><span class="av l">MK</span><span class="av t">JW</span><span class="av g">LB</span></div></div>
    <div class="scroll">${main}</div>
    ${owner ? '<div class="tool"><button type="button" data-invite>Person einladen</button></div>' : ""}
    ${sheetHtml()}${P.viewer ? viewerHtml() : ""}`;
  if (P.viewer) mountViewer();
}

scr.addEventListener("click", async e => {
  const d = e.target.closest("[data-item],[data-view],[data-delask],[data-kill],[data-endask],[data-end],[data-restore],[data-invite],[data-close],[data-closeview]");
  if (!d) return;
  const ds = d.dataset;
  if (ds.item) P.sheet = { type: "item", id: ds.item };
  else if (ds.view) await view(ds.view);
  else if (ds.delask) P.sheet.confirm = true;
  else if (ds.kill) { const it = P.items.find(i => i.id === ds.kill); killItem(it); P.sheet = null; log(`${PEOPLE.M.name} hat „${it.title}“ gelöscht. Für niemanden lässt sie sich noch öffnen`); }
  else if (ds.endask) P.sheet = { type: "end", who: ds.endask };
  else if (ds.end) { endAccess(ds.end); P.sheet = null; }
  else if (ds.restore) restoreAccess(ds.restore);
  else if ("invite" in ds) {
    const abc = "abcdefghjkmnpqrstuvwxyz23456789";
    P.sheet = { type: "invite", token: [...crypto.getRandomValues(new Uint8Array(10))].map(b => abc[b % abc.length]).join("") };
  }
  else if ("closeview" in ds) closeViewer();
  else if ("close" in ds) P.sheet = null;
  render();
});

/* Eigene Dateien: wählen oder in das Handy ziehen, nur als Produktion */
async function importFiles(files, how) {
  for (const f of files) {
    const name = (f.name || "Datei").slice(0, 40);
    if (f.size > MAX_BYTES) { log(`„${name}“ ist größer als 50 MB. Die Demo nimmt nur kleinere Dateien an`); continue; }
    const type = f.type || "text/plain";
    const kind = type.startsWith("image/") ? "image" : type.startsWith("video/") ? "video" : type.startsWith("audio/") ? "audio" : "doc";
    await addItem(name, kind, type, new Uint8Array(await f.arrayBuffer()));
    if (how) log(`„${name}“ kam ${how}`);
  }
  render();
}
scr.addEventListener("change", async e => {
  if (e.target.id !== "upP" || !e.target.files.length) return;
  const files = [...e.target.files];
  e.target.value = "";
  await importFiles(files);
});
const canDrop = e => P.me === OWNER && [...(e.dataTransfer?.types || [])].includes("Files");
["dragenter", "dragover"].forEach(t => scr.addEventListener(t, e => { if (canDrop(e)) { e.preventDefault(); scr.classList.add("drop"); } }));
["dragleave", "drop"].forEach(t => scr.addEventListener(t, e => { if (t === "dragleave" && scr.contains(e.relatedTarget)) return; scr.classList.remove("drop"); }));
scr.addEventListener("drop", async e => { if (!canDrop(e)) return; e.preventDefault(); const files = [...(e.dataTransfer?.files || [])]; if (files.length) await importFiles(files, "per Ziehen in den Projektraum"); });

/* Fenster ohne Fokus: nur den Schleier umschalten, damit ein laufendes Video nicht neu startet */
const setVeil = on => { if (!P.viewer) return; P.viewer.blur = on; const v = scr.querySelector(".viewer .veil"); if (v) v.hidden = !on; };
window.addEventListener("blur", () => setVeil(true));
window.addEventListener("focus", () => { if (!document.hidden) setVeil(false); });
document.addEventListener("visibilitychange", () => setVeil(document.hidden || !document.hasFocus()));

const asRole = r => { closeViewer(); P.sheet = null; P.me = r; render(); };
$("#asM").addEventListener("click", () => asRole(OWNER));
$("#asJ").addEventListener("click", () => asRole("J"));

/* Reiter: Projektraum und privater Tresor. Pfeiltasten wechseln, die Adresse merkt sich den Reiter. */
const tabs = [...document.querySelectorAll('#demo [role="tab"]')];
function selectTab(tab, focus) {
  for (const t of tabs) {
    const on = t === tab;
    t.setAttribute("aria-selected", on);
    t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
  }
  if (focus) tab.focus();
}
tabs.forEach((t, i) => {
  t.addEventListener("click", () => { selectTab(t); history.replaceState(null, "", location.pathname + location.search + "#" + t.getAttribute("aria-controls")); });
  t.addEventListener("keydown", e => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = tabs[(i + step + tabs.length) % tabs.length];
    selectTab(next, true);
    history.replaceState(null, "", location.pathname + location.search + "#" + next.getAttribute("aria-controls"));
  });
});
const fromHash = tabs.find(t => "#" + t.getAttribute("aria-controls") === location.hash);
if (fromHash) { selectTab(fromHash); document.getElementById("demo").scrollIntoView(); }

/* Beispielinhalte */
const SCRIPT = [
  "T:STAFFEL 2, FOLGE 3", "T:Fassung 4. Vertraulich.",
  "H:1  INT. SCHNITTRAUM. NACHT.",
  "A:Ein enger Raum. Bildschirme flackern. Auf dem Tisch liegen ausgedruckte Fassungen.",
  "C:ANNA", "D:Zeig mir die letzte Einstellung noch mal.",
  "C:SCHNITTASSISTENT", "D:Die Zeitcodes springen. Wir verlieren Bilder.",
  "C:ANNA", "D:Dann suchen wir sie. Bild für Bild.",
  "H:2  EXT. HINTERHOF. MORGENGRAUEN.",
  "A:Anna tritt hinaus, das Telefon am Ohr. Niemand meldet sich.",
  "C:ANNA (leise)", "D:Geh ran. Bitte.",
  "H:3  INT. WOHNUNG ANNA. TAG.",
  "A:Auf dem Küchentisch liegt ein Umschlag ohne Absender. Darin ein einzelnes Standbild.",
].join("\n");
const PLAN = "DREHPLAN WOCHE 1\nStand: Fassung 4\n\nMo  Schnittraum       Sz. 1, 4, 9\nDi  Hinterhof         Sz. 2, 7\nMi  Wohnung Anna      Sz. 3, 5, 6\nDo  Reservetag\nFr  Kopierwerk        Sz. 8, 10\n\nCall Sheets folgen am Vorabend.";
function slide() {
  return new Promise(res => {
    const c = document.createElement("canvas"); c.width = 1280; c.height = 720;
    const g = c.getContext("2d");
    g.fillStyle = "#141414"; g.fillRect(0, 0, 1280, 720);
    g.fillStyle = "#d7f43e"; g.fillRect(96, 300, 120, 10);
    g.fillStyle = "#ffffff"; g.font = "600 120px ui-sans-serif, system-ui, sans-serif"; g.fillText("Staffel 2", 90, 260);
    g.fillStyle = "#a9a9a3"; g.font = "400 40px ui-sans-serif, system-ui, sans-serif";
    g.fillText("Pitch für Sender und Förderung", 96, 390); g.fillText("Sechs Folgen, je 45 Minuten", 96, 450);
    g.font = "400 28px ui-sans-serif, system-ui, sans-serif"; g.fillText("Vertraulich. Stand Dezember.", 96, 640);
    c.toBlob(b => b.arrayBuffer().then(x => res(new Uint8Array(x))), "image/png");
  });
}

(async () => {
  render();
  log(`${PEOPLE.M.name} hat Jonas Weber und Lea Brandt eingeladen`);
  const enc = s => new TextEncoder().encode(s);
  await addItem("Drehplan Woche 1", "doc", "text/plain", enc(PLAN), "Stand Fassung 4");
  await addItem("Pitch-Deck Staffel 2", "image", "image/png", await slide(), "Für Sender und Förderung");
  await addItem("Drehbuch Folge 3", "script", "text/plain", enc(SCRIPT), "Fassung 4");
  render();
})();
