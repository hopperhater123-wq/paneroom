// Paneroom – Demo-Oberfläche
// SPDX-License-Identifier: AGPL-3.0-only
import { seal, open, wipe } from "./crypto.js";

const MAX_BYTES = 50 * 1024 * 1024;
let busy = false;
// Gleichverteilte Zufallszahl in [0, n) ohne Modulo-Verzerrung
const randomBelow = n => { const lim = Math.floor(0x100000000 / n) * n; let x; do { x = crypto.getRandomValues(new Uint32Array(1))[0]; } while(x >= lim); return x % n; };
// Nicht in fremde Seiten einbetten lassen (Schutz vor Clickjacking)
if(window.top !== window.self){ document.documentElement.hidden = true; }

const aadFor = id => new TextEncoder().encode(`paneroom:item:${id}`);
const NAMES = {L:"Lena", T:"Tarek"};
const COLOR = {L:"#141414", T:"#6b6b6b"};
const S = {me:"L", items:[], reqs:[], log:[], sheet:null, viewer:null, code:null};
const $ = s => document.querySelector(s);
const esc = v => String(v).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const now = () => new Date().toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit",second:"2-digit"});
const other = p => p === "L" ? "T" : "L";
const FP = c => `<svg viewBox="0 0 32 32" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round"><path d="M9 10a9 9 0 0114 0M7 15a9 9 0 0118 0M11 26c-2-3-2-6-2-9a7 7 0 0114 0v1M16 17v3c0 3 1 5 3 7M12.5 16a3.5 3.5 0 017 0v4c0 2 .5 4 1.5 5"/></svg>`;
const ICON = {
  photo:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 16l5-5 5 5 3-3 5 5"/></svg>',
  video:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="6" width="13" height="12" rx="3"/><path d="M16 10l5-3v10l-5-3z"/></svg>',
  audio:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/></svg>',
  note:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 3h9l4 4v14H6z"/><path d="M9 12h7M9 16h5"/></svg>'
};

/* Hero pane: both thumbs clear the glass */
const pane = $("#pane"), hold = {L:false, T:false};
function paneState(){
  const both = hold.L && hold.T;
  pane.classList.toggle("clear", both);
  $("#thL").setAttribute("aria-pressed", hold.L);
  $("#thT").setAttribute("aria-pressed", hold.T);
  $("#frostText").textContent = hold.L || hold.T ? `${hold.L ? "Lena" : "Tarek"} hat bestätigt. Es fehlt noch ${hold.L ? "Tarek" : "Lena"}.` : "Das Glas wird erst klar, wenn beide bestätigen.";
  $("#markText").textContent = `Lena und Tarek, ${now().slice(0,5)} Uhr`;
}
$("#thL").addEventListener("click", () => { hold.L = !hold.L; paneState(); });
$("#thT").addEventListener("click", () => { hold.T = !hold.T; paneState(); });

/* Glass tilt follows the pointer */
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const slab = $("#slab");
pane.addEventListener("pointermove", e => {
  if(still) return;
  const b = pane.getBoundingClientRect();
  const x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
  slab.style.setProperty("--ry", `${((x - .5) * 10).toFixed(2)}deg`);
  slab.style.setProperty("--rx", `${((.5 - y) * 8).toFixed(2)}deg`);
  slab.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
  slab.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
});
pane.addEventListener("pointerleave", () => { slab.style.setProperty("--rx","0deg"); slab.style.setProperty("--ry","0deg"); });

/* Living dusk behind the glass: sky, sun and rippling water in one fragment shader */
const cv = $("#gl"), gl = cv.getContext("webgl", {antialias:false, premultipliedAlpha:false});
if(gl){
  const vs = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  const fs = `precision mediump float;uniform vec2 r;uniform float t;uniform float k;
  void main(){vec2 u=gl_FragCoord.xy/r;vec2 p=vec2(u.x*r.x/r.y,u.y);
    vec3 c=mix(vec3(.06),vec3(.11),smoothstep(1.,0.,length(u-vec2(.62,.58))));
    float g=0.;
    for(int i=0;i<7;i++){float f=float(i);
      float y=.14+f*.115+.055*sin(p.x*2.1+t*.35+f*1.7)+.025*sin(p.x*5.3-t*.5+f);
      g+=.0022/(abs(p.y-y)+.0045)*(.3+.7*f/6.);}
    c+=vec3(.843,.957,.243)*g*.32*(.65+.35*k);
    gl_FragColor=vec4(c,1.);}`;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(pr);
  if(gl.getProgramParameter(pr, gl.LINK_STATUS)){
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, "p");
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uR = gl.getUniformLocation(pr, "r"), uT = gl.getUniformLocation(pr, "t"), uK = gl.getUniformLocation(pr, "k");
    let k = 0, visible = true, raf = 0;
    const size = () => { const s = Math.min(window.devicePixelRatio || 1, 1.5) * .6; cv.width = Math.max(1, Math.round(cv.clientWidth * s)); cv.height = Math.max(1, Math.round(cv.clientHeight * s)); gl.viewport(0, 0, cv.width, cv.height); };
    const frame = ms => {
      const target = pane.classList.contains("clear") ? 1 : 0;
      k += (target - k) * .05;
      gl.uniform2f(uR, cv.width, cv.height); gl.uniform1f(uT, still ? 0 : ms / 1000); gl.uniform1f(uK, k);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      raf = visible && (!still || Math.abs(target - k) > .01) ? requestAnimationFrame(frame) : 0;
    };
    const kick = () => { if(!raf) raf = requestAnimationFrame(frame); };
    const ro = new ResizeObserver(() => { size(); kick(); }); ro.observe(cv);
    const io = new IntersectionObserver(es => { visible = es[0].isIntersecting; if(visible) kick(); }); io.observe(pane);
    $("#thL").addEventListener("click", kick); $("#thT").addEventListener("click", kick);
    size(); kick();
  }
}

function log(msg){ S.log.unshift({t:now(), msg}); renderLog(); }

async function addItem(title, kind, mime, bytes, by){
  const id = crypto.randomUUID();
  const box = await seal(bytes, 2, aadFor(id));
  bytes.fill(0);
  S.items.unshift({id, title, kind, mime, by, at:now(), dead:false, ciphertext:box.ciphertext, iv:box.iv, shares:{L:box.shares[0], T:box.shares[1]}});
  log(`${NAMES[by]} hat „${title}“ verschlüsselt abgelegt`);
}
function sample(c1, c2, sun){
  return new Promise(res => {
    const c = document.createElement("canvas"); c.width = 640; c.height = 800;
    const g = c.getContext("2d");
    const grad = g.createLinearGradient(0,0,0,800);
    grad.addColorStop(0, c1); grad.addColorStop(1, c2);
    g.fillStyle = grad; g.fillRect(0,0,640,800);
    g.fillStyle = sun; g.beginPath(); g.arc(320,430,120,0,Math.PI*2); g.fill();
    g.fillStyle = "rgba(10,10,10,.5)";
    g.beginPath(); g.moveTo(0,560); g.quadraticCurveTo(200,480,380,560); g.quadraticCurveTo(520,610,640,540); g.lineTo(640,800); g.lineTo(0,800); g.fill();
    c.toBlob(b => b.arrayBuffer().then(x => res(new Uint8Array(x))), "image/png");
  });
}
function reqFor(id, by){ return S.reqs.find(r => r.item === id && r.by === by); }

function tile(it){
  if(it.dead) return `<div class="tile dead"><span class="ic">${ICON[it.kind]}</span><div><div class="t">${esc(it.title)}</div><div class="m">Vernichtet</div></div></div>`;
  const r = reqFor(it.id, S.me);
  const st = r ? (r.ok ? '<div class="s ok">Freigegeben</div>' : '<div class="s">Wartet auf Freigabe</div>') : '<div class="s">Gesperrt</div>';
  return `<button type="button" class="tile fg" data-open="${it.id}"><span class="ic">${ICON[it.kind]}</span><div><div class="t">${esc(it.title)}</div><div class="m">von ${NAMES[it.by]}, ${it.at.slice(0,5)} Uhr</div>${st}</div></button>`;
}
function fpRow(p, ok){
  return `<div class="fp">${FP(COLOR[p])}<span>${p === S.me ? "Du" : NAMES[p]}</span><span class="st ${ok ? "ok" : ""}">${ok ? "Bestätigt" : "Ausstehend"}</span></div>`;
}
function approvalCards(){
  return S.reqs.map(r => {
    const it = S.items.find(i => i.id === r.item);
    if(!it || it.dead) return "";
    const mine = r.by === S.me;
    let acts = "";
    if(!mine && !r.ok) acts = `<div class="acts"><button type="button" class="go" data-approve="${r.item}">Freigeben</button><button type="button" data-deny="${r.item}">Ablehnen</button></div>`;
    if(mine && r.ok) acts = `<div class="acts"><button type="button" class="go" data-view="${r.item}">Entsperren</button></div>`;
    const sub = r.ok ? (mine ? "Ihr habt beide bestätigt." : `${NAMES[r.by]} kann jetzt einmal ansehen.`) : (mine ? `Wartet auf ${NAMES[other(S.me)]}.` : `${NAMES[r.by]} möchte das ansehen.`);
    return `<div class="appr fg"><div class="ti">${esc(it.title)}</div><div class="sub">${sub}</div>${fpRow(r.by, true)}${fpRow(other(r.by), r.ok)}${acts}</div>`;
  }).join("");
}

function render(){
  $("#asL").setAttribute("aria-pressed", S.me === "L");
  $("#asT").setAttribute("aria-pressed", S.me === "T");
  let sheet = "";
  if(S.sheet && S.sheet.type === "item"){
    const it = S.items.find(i => i.id === S.sheet.id);
    const r = reqFor(it.id, S.me);
    const view = r && r.ok ? `<button type="button" class="go" data-view="${it.id}">Entsperren</button>`
      : r ? `<p>Wartet auf die Freigabe von ${NAMES[other(S.me)]}.</p>`
      : `<button type="button" class="go" data-ask="${it.id}">Ansehen anfragen</button><p>${NAMES[other(S.me)]} muss zustimmen. Ohne die zweite Schlüsselhälfte bleibt die Datei unlesbar.</p>`;
    const del = S.sheet.confirm
      ? `<button type="button" class="danger" data-kill="${it.id}">Endgültig löschen</button>`
      : `<button type="button" class="danger" data-delask="${it.id}">Löschen</button>`;
    sheet = `<div class="shade" data-close></div><div class="sheet"><h3>${esc(it.title)}</h3>${view}${del}<button type="button" data-close>Schließen</button></div>`;
  }
  if(S.sheet && S.sheet.type === "invite"){
    sheet = `<div class="shade" data-close></div><div class="sheet"><h3>Partner einladen</h3><div class="code">${S.code}</div><p>Der Code gilt 10 Minuten und für eine Person. Euer Tresor hat genau zwei Plätze, und beide sind belegt.</p><button type="button" data-close>Fertig</button></div>`;
  }
  if(S.sheet && S.sheet.type === "panic"){
    sheet = `<div class="shade" data-close></div><div class="sheet"><h3>Ganzen Tresor löschen?</h3><p>Paneroom löscht sofort alle Dateien und Schlüsselanteile. In der echten App geschieht das auch auf dem Gerät von ${NAMES[other(S.me)]}. Das lässt sich nicht rückgängig machen.</p><button type="button" class="danger" data-wipe>Alles löschen</button><button type="button" data-close>Abbrechen</button></div>`;
  }
  const live = S.items.filter(i => !i.dead).length;
  $("#screen").innerHTML = `
    <div class="sbar"><span>${now().slice(0,5)}</span><span>Paneroom</span></div>
    <div class="ahead"><div><h3>Unser Tresor</h3><small>${live} ${live === 1 ? "Datei" : "Dateien"}, nur für euch zwei</small></div><div class="duo"><span class="av l">L</span><span class="av t">T</span></div></div>
    <div class="scroll">${approvalCards()}<div class="grid">${S.items.map(tile).join("")}<label class="tile add" for="up">Datei hinzufügen</label></div>
    <input type="file" id="up" accept="image/*,video/*,audio/*,text/plain" hidden></div>
    <div class="tool"><button type="button" data-invite>Einladen</button><button type="button" class="panic" data-panic>Alles löschen</button></div>
    ${sheet}${S.viewer ? viewerHtml() : ""}`;
  if(S.viewer) mountViewer();
}
function viewerHtml(){
  const v = S.viewer;
  const stamp = `${NAMES[S.me]}, ${v.t}`;
  return `<div class="viewer"><header><span>${esc(v.title)}</span><button type="button" data-closeview>Schließen</button></header>
    <div class="media"><div class="wm" aria-hidden="true">${Array(40).fill(`<span>${esc(stamp)}</span>`).join("")}</div><div class="veil"${v.blur ? "" : " hidden"}><div><p class="veil-t">Ansicht verborgen</p><p class="veil-s">Das Fenster war nicht im Vordergrund.</p></div></div></div>
    <footer>Nur auf diesem Gerät entschlüsselt. Kein Download.</footer></div>`;
}
function mountViewer(){
  const v = S.viewer, m = $("#screen .media");
  let el;
  if(v.kind === "note"){ el = document.createElement("pre"); el.textContent = new TextDecoder().decode(v.bytes); }
  else if(v.kind === "audio"){ el = document.createElement("audio"); el.controls = true; el.setAttribute("controlslist","nodownload"); el.src = v.url; }
  else if(v.kind === "video"){ el = document.createElement("video"); el.controls = true; el.setAttribute("controlslist","nodownload noremoteplayback"); el.disablePictureInPicture = true; el.src = v.url; }
  else { el = document.createElement("img"); el.src = v.url; el.alt = v.title; el.draggable = false; }
  m.prepend(el);
}
function closeViewer(){
  if(!S.viewer) return;
  if(S.viewer.url) URL.revokeObjectURL(S.viewer.url);
  if(S.viewer.bytes) S.viewer.bytes.fill(0);
  S.viewer = null;
}
function renderLog(){
  $("#log").innerHTML = S.log.slice(0,30).map(e => `<li><time>${e.t}</time><span>${esc(e.msg)}</span></li>`).join("");
}
function kill(it){ wipe(it.ciphertext, it.shares.L, it.shares.T); it.dead = true; S.reqs = S.reqs.filter(r => r.item !== it.id); }

$("#screen").addEventListener("click", async e => {
  const d = e.target.closest("[data-open],[data-ask],[data-approve],[data-deny],[data-view],[data-delask],[data-kill],[data-close],[data-invite],[data-panic],[data-wipe],[data-closeview]");
  if(!d) return;
  const ds = d.dataset;
  if(ds.open){ S.sheet = {type:"item", id:ds.open}; }
  else if(ds.ask){ if(!reqFor(ds.ask, S.me)) S.reqs.push({item:ds.ask, by:S.me, ok:false}); const it = S.items.find(i => i.id === ds.ask); S.sheet = null; log(`${NAMES[S.me]} möchte „${it.title}“ ansehen`); }
  else if(ds.approve){ const r = S.reqs.find(r => r.item === ds.approve && r.by !== S.me); if(!r) return; r.ok = true; const it = S.items.find(i => i.id === ds.approve); log(`${NAMES[S.me]} gibt „${it.title}“ frei. Beide Schlüsselhälften liegen jetzt bereit`); }
  else if(ds.deny){ S.reqs = S.reqs.filter(r => !(r.item === ds.deny && r.by !== S.me)); log(`${NAMES[S.me]} lehnt die Anfrage ab`); }
  else if(ds.view){
    if(S.viewer || busy) return;
    const it = S.items.find(i => i.id === ds.view);
    const r = reqFor(ds.view, S.me);
    if(!it || it.dead || !r || !r.ok) return;
    busy = true;
    let bytes;
    try { bytes = await open({ciphertext:it.ciphertext, iv:it.iv}, [it.shares.L, it.shares.T], aadFor(it.id)); }
    catch(_) { busy = false; log(`„${it.title}“ ließ sich nicht entschlüsseln. Die Datei ist beschädigt oder ein Schlüsselanteil fehlt`); render(); return; }
    finally { busy = false; }
    let url = null;
    if(it.kind !== "note"){ url = URL.createObjectURL(new Blob([bytes], {type:it.mime})); bytes.fill(0); bytes = null; }
    S.viewer = {title:it.title, kind:it.kind, bytes, url, t:now(), blur:!document.hasFocus()};
    S.reqs = S.reqs.filter(r => !(r.item === it.id && r.by === S.me));
    S.sheet = null;
    log(`${NAMES[S.me]} sieht „${it.title}“ an. Damit ist die Freigabe verbraucht`);
  }
  else if(ds.delask){ S.sheet.confirm = true; }
  else if(ds.kill){ const it = S.items.find(i => i.id === ds.kill); kill(it); S.sheet = null; log(`${NAMES[S.me]} hat „${it.title}“ allein gelöscht`); }
  else if("invite" in ds){ S.code = String(randomBelow(1000000)).padStart(6,"0").replace(/(\d{3})(\d{3})/,"$1 $2"); S.sheet = {type:"invite"}; }
  else if("panic" in ds){ S.sheet = {type:"panic"}; }
  else if("wipe" in ds){ closeViewer(); S.items.forEach(kill); S.reqs = []; S.sheet = null; log(`${NAMES[S.me]} hat den ganzen Tresor ohne Zustimmung gelöscht`); }
  else if("closeview" in ds){ closeViewer(); }
  else if("close" in ds){ S.sheet = null; }
  render();
});
// Eine Datei verschlüsselt ablegen, egal ob gewählt, hineingezogen oder aus der Galerie geteilt
async function importFile(f, how){
  const name = (f.name || "Geteilte Datei").slice(0,40);
  if(f.size > MAX_BYTES){ log(`„${name}“ ist größer als 50 MB. Die Demo nimmt nur kleinere Dateien an`); return false; }
  const type = f.type || "text/plain";
  const kind = type.startsWith("image/") ? "photo" : type.startsWith("video/") ? "video" : type.startsWith("audio/") ? "audio" : "note";
  await addItem(name, kind, type, new Uint8Array(await f.arrayBuffer()), S.me);
  if(how) log(`„${name}“ kam ${how}`);
  return true;
}
async function importFiles(files, how){
  for(const f of files) await importFile(f, how);
  render();
}

$("#screen").addEventListener("change", async e => {
  if(e.target.id !== "up" || !e.target.files.length) return;
  const files = [...e.target.files];
  e.target.value = "";
  await importFiles(files);
});

// Dateien in das Handy ziehen
const scr = $("#screen");
["dragenter","dragover"].forEach(t => scr.addEventListener(t, e => { if([...(e.dataTransfer?.types || [])].includes("Files")){ e.preventDefault(); scr.classList.add("drop"); } }));
["dragleave","drop"].forEach(t => scr.addEventListener(t, e => { if(t === "dragleave" && scr.contains(e.relatedTarget)) return; scr.classList.remove("drop"); }));
scr.addEventListener("drop", async e => { e.preventDefault(); const files = [...(e.dataTransfer?.files || [])]; if(files.length) await importFiles(files, "per Ziehen in den Tresor"); });

// Teilen aus der Galerie: Der Service Worker legt geteilte Dateien kurz ab, die Seite holt sie, verschlüsselt sie und löscht die Kopie.
const SHARE_CACHE = "paneroom-share";
async function takeShared(){
  const p = new URLSearchParams(location.search);
  if(!p.has("shared") || !("caches" in window)) return;
  history.replaceState(null, "", location.pathname + location.hash);
  try {
    const cache = await caches.open(SHARE_CACHE);
    const keys = await cache.keys();
    const files = [];
    for(const k of keys){
      const r = await cache.match(k);
      const name = decodeURIComponent(r.headers.get("x-name") || "Geteilte Datei");
      files.push(new File([await r.blob()], name, {type: r.headers.get("content-type") || ""}));
      await cache.delete(k);
    }
    await caches.delete(SHARE_CACHE);
    if(files.length){ await importFiles(files, "aus der Galerie, geteilt über das Teilen-Menü"); document.getElementById("tab-privat")?.click(); document.getElementById("demo").scrollIntoView(); }
  } catch(_) { log("Die geteilten Dateien ließen sich nicht übernehmen. Versuche es noch einmal"); }
}
if("serviceWorker" in navigator && window.isSecureContext){
  navigator.serviceWorker.register("./sw.js", {scope: "./"}).catch(() => {});
}

// Nur den Schleier umschalten, nicht neu zeichnen: sonst startet ein laufendes Video neu.
const setVeil = on => { if(!S.viewer) return; S.viewer.blur = on; const v = document.querySelector("#screen .viewer .veil"); if(v) v.hidden = !on; };
const blurOn = () => setVeil(true);
const blurOff = () => { if(!document.hidden) setVeil(false); };
window.addEventListener("blur", blurOn);
window.addEventListener("focus", blurOff);
document.addEventListener("visibilitychange", () => document.hidden ? blurOn() : blurOff());

$("#asL").addEventListener("click", () => { closeViewer(); S.sheet = null; S.me = "L"; render(); });
$("#asT").addEventListener("click", () => { closeViewer(); S.sheet = null; S.me = "T"; render(); });

(async () => {
  paneState(); render(); renderLog();
  await addItem("Notiz für dich", "note", "text/plain", new TextEncoder().encode("Danke für das Wochenende am See.\nNächstes Mal wieder die kleine Pension?"), "T");
  await addItem("Gardasee, Abend", "photo", "image/png", await sample("#1c1c1c", "#8f8f8c", "#d7f43e"), "L");
  await addItem("Hotelzimmer, Wien", "photo", "image/png", await sample("#3a3a38", "#dcdcd8", "#f6f6f4"), "T");
  S.reqs.push({item:S.items[1].id, by:"T", ok:false});
  log("Tarek möchte „Gardasee, Abend“ ansehen");
  render();
  await takeShared();
})();
document.addEventListener("contextmenu", e => { if(e.target.closest(".viewer")) e.preventDefault(); });
