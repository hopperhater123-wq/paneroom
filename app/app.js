// Paneroom App. SPDX-License-Identifier: AGPL-3.0-only
// Räume anlegen, Dateien verschlüsselt hochladen, Personen per Link einladen und freigeben,
// ansehen mit Namen als Wasserzeichen, Protokoll, Zugang beenden. Entschlüsselt wird nur hier im Browser.
import * as api from "./api.js";
import * as K from "./keys.js";

if (window.top !== window.self) document.documentElement.hidden = true; // nicht in fremde Seiten einbetten

const MAX_BYTES = 25 * 1024 * 1024;
const $ = (s, el = document) => el.querySelector(s);
const root = $("#app");
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmtSize = (n) => n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1048576).toFixed(1).replace(".", ",")} MB`;
const fmtDate = (iso) => new Date(iso).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
const fmtTime = (iso) => new Date(iso).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const fmtDur = (a, b) => { const s = Math.max(1, Math.round((new Date(b) - new Date(a)) / 1000)); return s < 60 ? `${s} Sek.` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")} Min.`; };
const ICON = {
  pdf: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>',
  image: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 16l5-5 5 5 3-3 5 5"/></svg>',
  text: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h9l4 4v14H6z"/><path d="M9 12h7M9 16h5"/></svg>',
  video: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="13" height="12" rx="3"/><path d="M16 10l5-3v10l-5-3z"/></svg>',
  audio: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/></svg>',
};

// Welche Formate Paneroom anzeigen kann
const EXT = { pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", avif: "image/avif",
  txt: "text/plain", md: "text/plain", fountain: "text/plain", mp4: "video/mp4", webm: "video/webm", mov: "video/quicktime", mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav", ogg: "audio/ogg" };
function kindOf(mime) {
  if (mime === "application/pdf") return "pdf";
  if (/^image\/(png|jpeg|gif|webp|avif)$/.test(mime)) return "image";
  if (/^text\//.test(mime)) return "text";
  if (/^video\//.test(mime)) return "video";
  if (/^audio\//.test(mime)) return "audio";
  return null;
}
const mimeOf = (f) => (f.type && kindOf(f.type) ? f.type : EXT[(f.name.split(".").pop() || "").toLowerCase()] || f.type || "");

const ERR = {
  invalid_credentials: "E-Mail oder Passwort stimmt nicht.",
  invalid_grant: "E-Mail oder Passwort stimmt nicht.",
  email_taken: "Für diese E-Mail gibt es schon ein Konto. Melde dich an.",
  email_invalid: "Diese E-Mail-Adresse sieht nicht richtig aus.",
  rate_limited: "Gerade werden zu viele Konten angelegt. Versuch es in einer Stunde noch einmal.",
  over_request_rate_limit: "Zu viele Versuche. Warte ein paar Minuten.",
  invite_invalid: "Dieser Einladungslink stimmt nicht.",
  invite_used: "Dieser Einladungslink wurde schon von einer anderen Person benutzt. Bitte um einen neuen.",
  invite_expired: "Dieser Einladungslink ist abgelaufen. Bitte um einen neuen.",
  invite_own_room: "Das ist dein eigener Raum.",
  no_access: "Du hast keinen Zugang mehr zu dieser Datei.",
  not_signed_in: "Deine Anmeldung ist abgelaufen. Melde dich neu an.",
  offline: "Keine Verbindung zum Server. Prüf deine Internetverbindung.",
};
function message(e) {
  if (e instanceof api.ApiError) {
    if (/^limit_/.test(e.message) && e.hint) return e.hint + ".";
    return ERR[e.code] || ERR[e.message] || "Etwas ist schiefgegangen. Versuch es noch einmal.";
  }
  console.error(e);
  return "Etwas ist schiefgegangen. Versuch es noch einmal.";
}

const S = { draft: { email: "", name: "" }, me: null, priv: null, view: "auth", tab: "login", flash: null, busy: false, rooms: [], room: null, confirm: null, creating: false, inviteLink: null, inviting: false, uploads: [] };
const INVITE_KEY = "paneroom-invite";
const flash = (text, kind = "ok") => { S.flash = { text, kind }; };

/* ---------- Ansichten ---------- */

const bar = () => `<header class="bar"><div class="wrap bar-in"><a class="brand" href="#/"><img src="../assets/icon.svg" alt="" width="26" height="26">paneroom</a>
  <nav class="bar-nav"><span class="beta">Beta</span><a href="#/account" class="me">${esc(S.me.name)}</a></nav></div></header>`;
const flashHtml = () => S.flash ? `<p class="flash ${S.flash.kind}" role="status">${esc(S.flash.text)}</p>` : "";

function authView() {
  const invite = sessionStorage.getItem(INVITE_KEY);
  const login = S.tab === "login";
  return `<header class="bar"><div class="wrap bar-in"><a class="brand" href="../"><img src="../assets/icon.svg" alt="" width="26" height="26">paneroom</a><nav class="bar-nav"><span class="beta">Beta</span></nav></div></header>
  <main class="wrap auth" id="main">
    <div class="auth-copy">
      <h1>${login ? "Anmelden" : "Konto anlegen"}</h1>
      <p class="lead">Dateien zeigen, ohne sie herzugeben. Jede Ansicht trägt den Namen der Person, die liest.</p>
      ${invite ? '<p class="flash ok">Du wurdest in einen Raum eingeladen. Melde dich an oder leg ein kostenloses Konto an, um die Einladung anzunehmen.</p>' : ""}
    </div>
    <div class="card auth-card">
      <div class="seg" role="tablist" aria-label="Anmelden oder Konto anlegen">
        <button type="button" role="tab" aria-selected="${login}" data-act="tab" data-tab="login">Anmelden</button>
        <button type="button" role="tab" aria-selected="${!login}" data-act="tab" data-tab="signup">Konto anlegen</button>
      </div>
      ${flashHtml()}
      <form data-form="${login ? "login" : "signup"}" novalidate>
        ${login ? "" : `<label>Dein Name<input name="name" autocomplete="name" required maxlength="80" value="${esc(S.draft.name)}"></label>`}
        <label>E-Mail<input name="email" type="email" autocomplete="email" required value="${esc(S.draft.email)}"></label>
        <label>Passwort${login ? "" : " <small>mindestens 10 Zeichen</small>"}<input name="password" type="password" autocomplete="${login ? "current-password" : "new-password"}" required minlength="${login ? 1 : 10}"></label>
        ${login ? "" : `<label>Passwort wiederholen<input name="password2" type="password" autocomplete="new-password" required></label>
        <label class="check"><input type="checkbox" name="lost" required><span>Mir ist klar: Paneroom kann mein Passwort nicht zurücksetzen. Ohne Passwort sind meine Dateien verloren.</span></label>
        <label class="check"><input type="checkbox" name="privacy" required><span>Ich habe die <a href="../de/privacy/" target="_blank" rel="noopener">Datenschutzerklärung</a> gelesen.</span></label>`}
        <button class="btn wide" type="submit"${S.busy ? " disabled" : ""}>${S.busy ? "Schlüssel werden berechnet …" : login ? "Anmelden" : "Konto anlegen"}</button>
      </form>
      <p class="fine">Öffentliche Beta, kostenlos. Die Verschlüsselung läuft in deinem Browser und ist noch nicht unabhängig geprüft. Lege noch nichts ab, dessen Verlust dir schaden würde.</p>
    </div>
  </main>`;
}

function homeView() {
  const rooms = S.rooms.map((r) => `<li><a class="card room-card" href="#/r/${r.id}">
      <span class="room-name">${esc(r.name)}</span>
      <span class="room-meta">${r.isOwner ? "Dein Raum" : r.pending ? `Wartet auf Freigabe von ${esc(r.ownerName)}` : `Geteilt von ${esc(r.ownerName)}`}</span></a></li>`).join("");
  return `${bar()}<main class="wrap home" id="main">
    <div class="head"><h1>Meine Räume</h1><button class="btn" type="button" data-act="new-room">Neuer Raum</button></div>
    ${flashHtml()}
    ${S.creating ? `<form class="card inline-form" data-form="room"><label>Name des Raums<input name="name" required maxlength="120" placeholder="z. B. Staffel 2, Folge 3" autofocus></label>
      <div class="row"><button class="btn" type="submit"${S.busy ? " disabled" : ""}>Anlegen</button><button class="btn ghost" type="button" data-act="cancel">Abbrechen</button></div>
      <p class="fine">Auch der Name wird verschlüsselt. Der Server sieht ihn nicht.</p></form>` : ""}
    ${rooms ? `<ul class="rooms">${rooms}</ul>` : `<div class="empty card"><h2>Noch kein Raum</h2><p>Leg einen Raum für ein Projekt an, lade Dateien hoch und lade Personen per Link ein. Jede Person sieht die Dateien mit ihrem Namen als Wasserzeichen.</p></div>`}
  </main>`;
}

function fileRow(f, R) {
  const k = kindOf(f.mime) || "text";
  const last = R.isOwner ? R.log.find((l) => l.file_id === f.id) : null;
  const info = [fmtSize(f.size), fmtDate(f.created_at), last ? `zuletzt geöffnet von ${esc(personName(R, last.user_id))}` : R.isOwner ? "noch nicht geöffnet" : ""].filter(Boolean).join(", ");
  const confirming = S.confirm === "file:" + f.id;
  return `<li class="file">
    <button type="button" class="file-open" data-act="open" data-id="${f.id}"${f.key ? "" : " disabled"}><span class="ic">${ICON[k]}</span>
      <span class="file-text"><span class="file-name">${esc(f.name)}</span><span class="file-info">${info}</span></span></button>
    ${R.isOwner ? (confirming
      ? `<span class="confirm"><button type="button" class="btn small danger" data-act="delete-file" data-id="${f.id}">Löschen</button><button type="button" class="btn small ghost" data-act="cancel">Behalten</button></span>`
      : `<button type="button" class="link" data-act="ask" data-key="file:${f.id}" aria-label="${esc(f.name)} löschen">Löschen</button>`) : ""}
  </li>`;
}
const personName = (R, userId) => {
  if (userId === R.ownerId) return R.ownerName;
  const m = R.members.find((x) => x.user_id === userId);
  return m ? (m.label || m.profile?.name || "Person") : "eine entfernte Person";
};

function peopleSection(R) {
  const rows = [];
  rows.push(`<li class="person"><span class="av">${esc(initials(S.me.name))}</span><span class="p-text"><span class="p-name">${esc(S.me.name)} (du)</span><span class="p-info">Ersteller, ${esc(S.me.email)}</span></span></li>`);
  for (const m of R.members.filter((x) => x.user_id !== R.ownerId)) {
    const p = m.profile || {};
    if (m.status === "pending") {
      rows.push(`<li class="person pending"><span class="av">${esc(initials(p.name || "?"))}</span><span class="p-text">
        <span class="p-name">${esc(p.name || "Unbekannt")} wartet auf Freigabe</span>
        <span class="p-info">${esc(p.email || "")} hat die Einladung für „${esc(m.label || "ohne Namen")}“ angenommen. Gib nur frei, wenn du die Adresse kennst.</span></span>
        <span class="row"><button type="button" class="btn small" data-act="approve" data-id="${m.user_id}">Freigeben</button><button type="button" class="btn small ghost" data-act="revoke" data-id="${m.user_id}">Ablehnen</button></span></li>`);
    } else {
      const ask = S.confirm === "member:" + m.user_id;
      rows.push(`<li class="person"><span class="av">${esc(initials(m.label || p.name || "?"))}</span><span class="p-text">
        <span class="p-name">${esc(m.label || p.name)}</span><span class="p-info">${esc(p.email || "")}${m.label && p.name && m.label !== p.name ? `, Konto: ${esc(p.name)}` : ""}</span></span>
        ${ask ? `<span class="confirm"><button type="button" class="btn small danger" data-act="revoke" data-id="${m.user_id}">Zugang beenden</button><button type="button" class="btn small ghost" data-act="cancel">Abbrechen</button></span>`
              : `<button type="button" class="link" data-act="ask" data-key="member:${m.user_id}">Zugang beenden</button>`}</li>`);
    }
  }
  for (const i of R.invites) {
    rows.push(`<li class="person invite"><span class="av ghost">?</span><span class="p-text"><span class="p-name">Einladung für ${esc(i.label)}</span>
      <span class="p-info">offen bis ${fmtDate(i.expires_at)}</span></span><button type="button" class="link" data-act="withdraw" data-id="${i.id}">Zurückziehen</button></li>`);
  }
  const inviteBox = S.inviteLink
    ? `<div class="card invite-box"><p><strong>Link für ${esc(S.inviteLink.label)}</strong></p><input class="link-field" readonly value="${esc(S.inviteLink.url)}" aria-label="Einladungslink">
       <div class="row"><button type="button" class="btn small" data-act="copy">Link kopieren</button><button type="button" class="btn small ghost" data-act="cancel">Fertig</button></div>
       <p class="fine">Schick den Link selbst, zum Beispiel per Mail oder Messenger. Er gilt 7 Tage und für eine Person. Paneroom zeigt ihn nur jetzt. Wer ihn öffnet, legt ein Konto an, und du gibst die Person danach hier frei.</p></div>`
    : S.inviting
      ? `<form class="card inline-form" data-form="invite"><label>Name der Person<small>steht später im Wasserzeichen</small><input name="label" required maxlength="80" placeholder="z. B. Jonas Weber" autofocus></label>
         <div class="row"><button class="btn small" type="submit"${S.busy ? " disabled" : ""}>Link erstellen</button><button class="btn small ghost" type="button" data-act="cancel">Abbrechen</button></div></form>`
      : `<button type="button" class="btn ghost" data-act="invite">Person einladen</button>`;
  return `<section class="panel"><h2>Personen</h2><ul class="people">${rows.join("")}</ul>${inviteBox}</section>`;
}

function logSection(R) {
  const items = R.log.slice(0, 60).map((l) => {
    const f = R.files.find((x) => x.id === l.file_id);
    return `<li><time>${fmtTime(l.opened_at)}</time><span>${esc(personName(R, l.user_id))} hat „${esc(f ? f.name : "eine gelöschte Datei")}“ geöffnet${l.closed_at ? `, ${fmtDur(l.opened_at, l.closed_at)} angesehen` : ""}</span></li>`;
  }).join("");
  return `<section class="panel"><h2>Protokoll</h2>${items ? `<ul class="log">${items}</ul>` : '<p class="muted">Noch hat niemand eine Datei geöffnet. Jedes Öffnen durch eine eingeladene Person steht hier, mit Uhrzeit und Dauer.</p>'}</section>`;
}

function roomView() {
  const R = S.room;
  if (R.pending) {
    return `${bar()}<main class="wrap room" id="main"><a class="back" href="#/">Alle Räume</a>${flashHtml()}
      <div class="card empty"><h1>Einladung angenommen</h1><p>Sobald ${esc(R.ownerName)} dich freigibt, siehst du hier die Dateien. ${esc(R.ownerName)} sieht dazu deinen Namen und deine E-Mail-Adresse. Was du danach öffnest, steht mit Uhrzeit und Dauer im Protokoll des Raums.</p>
      <div class="row"><button type="button" class="btn" data-act="reload">Neu laden</button><button type="button" class="btn ghost" data-act="leave">Einladung zurückgeben</button></div></div></main>`;
  }
  const files = R.files.map((f) => fileRow(f, R)).join("");
  const uploads = S.uploads.map((u) => `<li class="upload">${esc(u)}</li>`).join("");
  const askRoom = S.confirm === "room";
  return `${bar()}<main class="wrap room" id="main">
    <a class="back" href="#/">Alle Räume</a>
    <div class="head"><div><h1>${esc(R.name)}</h1><p class="sub">${R.isOwner ? "Dein Raum. Inhalte, Namen und Dateinamen sind Ende-zu-Ende verschlüsselt." : `Geteilt von ${esc(R.ownerName)}. Alles, was du hier öffnest, trägt deinen Namen und steht im Protokoll.`}</p></div>
      ${R.isOwner ? `<label class="btn" for="up">Dateien hochladen</label><input id="up" type="file" multiple hidden accept=".pdf,image/png,image/jpeg,image/gif,image/webp,image/avif,.txt,.md,.fountain,video/mp4,video/webm,video/quicktime,audio/*">` : ""}</div>
    ${flashHtml()}
    <section class="panel${R.isOwner ? " drop" : ""}" id="files"><h2>Dateien</h2>
      ${uploads ? `<ul class="uploads" aria-live="polite">${uploads}</ul>` : ""}
      ${files ? `<ul class="files">${files}</ul>` : `<p class="muted">${R.isOwner ? "Zieh Dateien hierher oder wähle sie aus. PDF, Bilder, Text, Audio und Video bis 25 MB je Datei." : "Noch keine Dateien in diesem Raum."}</p>`}
    </section>
    ${R.isOwner ? peopleSection(R) + logSection(R) : ""}
    <section class="panel quiet">${R.isOwner
      ? (askRoom ? `<p>Raum mit allen Dateien, Einladungen und dem Protokoll löschen? Das lässt sich nicht rückgängig machen.</p><div class="row"><button type="button" class="btn danger" data-act="delete-room">Endgültig löschen</button><button type="button" class="btn ghost" data-act="cancel">Abbrechen</button></div>`
        : `<button type="button" class="link danger" data-act="ask" data-key="room">Raum löschen</button>`)
      : `<button type="button" class="link" data-act="leave">Raum verlassen</button>`}</section>
  </main>`;
}

function accountView() {
  const ask = S.confirm === "account";
  return `${bar()}<main class="wrap account" id="main"><a class="back" href="#/">Alle Räume</a><h1>Konto</h1>${flashHtml()}
    <section class="panel"><dl class="facts"><dt>Name</dt><dd>${esc(S.me.name)}</dd><dt>E-Mail</dt><dd>${esc(S.me.email)}</dd></dl>
      <button type="button" class="btn ghost" data-act="logout">Abmelden</button></section>
    <section class="panel"><h2>Konto löschen</h2><p class="muted">Löscht dein Konto, alle deine Räume mit ihren Dateien und deine Mitgliedschaften in anderen Räumen. Das lässt sich nicht rückgängig machen.</p>
      ${ask ? `<div class="row"><button type="button" class="btn danger" data-act="delete-account"${S.busy ? " disabled" : ""}>Endgültig löschen</button><button type="button" class="btn ghost" data-act="cancel">Abbrechen</button></div>`
            : `<button type="button" class="link danger" data-act="ask" data-key="account">Konto löschen</button>`}</section>
    </main>`;
}

const initials = (n) => String(n).trim().split(/\s+/).slice(0, 2).map((w) => w[0] || "").join("").toUpperCase() || "?";

const legal = `<footer class="wrap app-foot"><a href="../de/imprint/">Impressum</a><a href="../de/privacy/">Datenschutz</a><a href="../de/security/">Sicherheit</a><a href="../">paneroom.com</a></footer>`;

function render() {
  const keepFocus = document.activeElement?.id;
  root.innerHTML = (S.view === "auth" ? authView() : S.view === "home" ? homeView() : S.view === "room" ? roomView() : S.view === "account" ? accountView()
    : `<main class="wrap loading" id="main"><p>Lädt …</p></main>`) + legal;
  const af = root.querySelector("[autofocus]");
  if (af) af.focus(); else if (keepFocus && document.getElementById(keepFocus)) document.getElementById(keepFocus).focus();
}

/* ---------- Anmelden ---------- */

async function signIn(email, password, name) {
  const { secret, wrapKey } = await K.deriveAccount(email, password);
  if (name) await api.signUp(email.trim().toLowerCase(), secret, name);
  const user = await api.signIn(email.trim().toLowerCase(), secret);
  const [profile] = await api.select("profiles", `select=id,name,email,public_key&id=eq.${user.id}`);
  const [stored] = await api.select("private_keys", `select=ct,iv&id=eq.${user.id}`);
  let me = profile, priv;
  if (profile && stored) {
    try { priv = await K.openIdentity(wrapKey, user.id, stored); }
    catch { await api.signOut(); throw new Error("key_locked"); }
  } else {
    // Erstes Anmelden: Schlüsselpaar erzeugen. Auch wenn das Anlegen zuvor abgebrochen ist.
    const id = await K.newIdentity(wrapKey, user.id);
    const displayName = (name || user.user_metadata?.name || email.split("@")[0]).slice(0, 80);
    me = { id: user.id, name: displayName, email: user.email, public_key: id.publicKey };
    if (profile) await api.remove("profiles", `id=eq.${user.id}`);
    await api.insert("profiles", [me]);
    await api.insert("private_keys", [{ id: user.id, ct: id.ct, iv: id.iv }]);
    priv = id.privateKey;
  }
  S.me = me; S.priv = priv;
}

async function acceptPendingInvite() {
  const raw = sessionStorage.getItem(INVITE_KEY);
  if (!raw) return null;
  sessionStorage.removeItem(INVITE_KEY);
  const [id, token] = raw.split(".");
  try {
    const roomId = await api.rpc("accept_invite", { p_invite: id, p_token: token });
    return roomId;
  } catch (e) { flash(message(e), "err"); return null; }
}

/* ---------- Räume ---------- */

async function loadRooms() {
  const me = api.uid();
  const [rooms, keys, members] = await Promise.all([
    api.select("rooms", "select=id,owner_id,name_ct,name_iv,created_at&order=created_at.desc"),
    api.select("room_keys", `select=room_id,epk,iv,ct&user_id=eq.${me}`),
    api.select("members", `select=room_id,status&user_id=eq.${me}`),
  ]);
  const owners = [...new Set(rooms.map((r) => r.owner_id).filter((o) => o !== me))];
  const profiles = owners.length ? await api.select("profiles", `select=id,name&id=in.(${owners.join(",")})`) : [];
  const nameOf = (id) => profiles.find((p) => p.id === id)?.name || "jemandem";
  S.rooms = await Promise.all(rooms.map(async (r) => {
    const k = keys.find((x) => x.room_id === r.id);
    const m = members.find((x) => x.room_id === r.id);
    let name = "Einladung";
    if (k) { try { const key = await K.unwrap(S.priv, k, K.CTX.roomKey(r.id, me)); name = await K.openText(key, r.name_iv, r.name_ct, K.CTX.roomName(r.id)); K.wipe(key); } catch { name = "Raum (Schlüssel fehlt)"; } }
    return { id: r.id, name, isOwner: r.owner_id === me, pending: !k || m?.status === "pending", ownerName: nameOf(r.owner_id) };
  }));
}

async function createRoom(name) {
  const me = api.uid();
  const id = crypto.randomUUID();
  const key = K.newKey();
  const enc = await K.sealText(key, name, K.CTX.roomName(id));
  await api.insert("rooms", [{ id, name_ct: enc.ct, name_iv: enc.iv }]);
  await api.insert("members", [{ room_id: id, user_id: me, status: "active" }]);
  await api.insert("room_keys", [{ room_id: id, user_id: me, ...(await K.wrapFor(S.me.public_key, key, K.CTX.roomKey(id, me))) }]);
  K.wipe(key);
  return id;
}

async function loadRoom(id) {
  const me = api.uid();
  const [room] = await api.select("rooms", `select=id,owner_id,name_ct,name_iv&id=eq.${id}`);
  if (!room) return null;
  const isOwner = room.owner_id === me;
  const [ownerProfile] = isOwner ? [S.me] : await api.select("profiles", `select=id,name&id=eq.${room.owner_id}`);
  const ownerName = ownerProfile?.name || "der Ersteller";
  const [rk] = await api.select("room_keys", `select=epk,iv,ct&room_id=eq.${id}&user_id=eq.${me}`);
  if (!rk) return { id, pending: true, ownerName, ownerId: room.owner_id };
  const key = await K.unwrap(S.priv, rk, K.CTX.roomKey(id, me));
  const name = await K.openText(key, room.name_iv, room.name_ct, K.CTX.roomName(id));
  const [members, files, fileKeys] = await Promise.all([
    api.select("members", `select=user_id,status,label_ct,label_iv&room_id=eq.${id}&order=created_at.asc`),
    api.select("files", `select=id,meta_ct,meta_iv,data_iv,size,created_at&room_id=eq.${id}&order=created_at.desc`),
    api.select("file_keys", `select=file_id,epk,iv,ct&room_id=eq.${id}&user_id=eq.${me}`),
  ]);
  const ids = members.map((m) => m.user_id);
  const profiles = ids.length ? await api.select("profiles", `select=id,name,email,public_key&id=in.(${ids.join(",")})`) : [];
  for (const m of members) {
    m.profile = profiles.find((p) => p.id === m.user_id);
    m.label = m.label_ct ? await K.openText(key, m.label_iv, m.label_ct, K.CTX.label(id)).catch(() => null) : null;
  }
  for (const f of files) {
    const fk = fileKeys.find((x) => x.file_id === f.id);
    f.name = "Datei ohne Schlüssel"; f.mime = ""; f.key = null;
    if (!fk) continue;
    try {
      f.key = await K.unwrap(S.priv, fk, K.CTX.fileKey(f.id, me));
      const meta = JSON.parse(await K.openText(f.key, f.meta_iv, f.meta_ct, K.CTX.fileMeta(f.id)));
      f.name = String(meta.name || "Datei"); f.mime = String(meta.mime || "");
    } catch { f.key = null; }
  }
  let invites = [], log = [];
  if (isOwner) {
    [invites, log] = await Promise.all([
      api.select("invites", `select=id,label_ct,label_iv,expires_at&room_id=eq.${id}&used_by=is.null&expires_at=gt.${new Date().toISOString()}&order=created_at.desc`),
      api.select("access_log", `select=file_id,user_id,opened_at,closed_at&room_id=eq.${id}&order=opened_at.desc&limit=100`),
    ]);
    for (const i of invites) i.label = await K.openText(key, i.label_iv, i.label_ct, K.CTX.label(id)).catch(() => "ohne Namen");
  }
  const mine = members.find((m) => m.user_id === me);
  return { id, name, key, isOwner, ownerId: room.owner_id, ownerName, members, files, invites, log, myLabel: mine?.label || null };
}

async function approve(userId) {
  const R = S.room;
  const m = R.members.find((x) => x.user_id === userId);
  const pub = m?.profile?.public_key;
  if (!pub) throw new Error("no_public_key");
  // Wiederholbar: alte Teilstände zuerst entfernen
  await api.remove("file_keys", `room_id=eq.${R.id}&user_id=eq.${userId}`);
  await api.remove("room_keys", `room_id=eq.${R.id}&user_id=eq.${userId}`);
  await api.insert("room_keys", [{ room_id: R.id, user_id: userId, ...(await K.wrapFor(pub, R.key, K.CTX.roomKey(R.id, userId))) }]);
  const rows = [];
  for (const f of R.files) if (f.key) rows.push({ file_id: f.id, room_id: R.id, user_id: userId, ...(await K.wrapFor(pub, f.key, K.CTX.fileKey(f.id, userId))) });
  if (rows.length) await api.insert("file_keys", rows);
  await api.update("members", `room_id=eq.${R.id}&user_id=eq.${userId}`, { status: "active" });
}

async function uploadFiles(list) {
  const R = S.room;
  const me = api.uid();
  const recipients = R.members.filter((m) => m.status === "active" && m.profile?.public_key);
  for (const file of list) {
    const mime = mimeOf(file);
    if (!kindOf(mime)) { flash(`„${file.name}“ kann Paneroom noch nicht anzeigen. Möglich sind PDF, Bilder, Text, Audio und Video.`, "err"); continue; }
    if (file.size > MAX_BYTES) { flash(`„${file.name}“ ist größer als 25 MB.`, "err"); continue; }
    if (!file.size) continue;
    const id = crypto.randomUUID();
    S.uploads.push(`„${file.name}“ wird verschlüsselt …`); render();
    const key = K.newKey();
    const plain = new Uint8Array(await file.arrayBuffer());
    const { iv, ct } = await K.seal(key, plain, K.CTX.fileData(id));
    K.wipe(plain);
    const meta = await K.sealText(key, JSON.stringify({ name: file.name.slice(0, 200), mime }), K.CTX.fileMeta(id));
    S.uploads[S.uploads.length - 1] = `„${file.name}“ wird hochgeladen …`; render();
    await api.insert("files", [{ id, room_id: R.id, meta_ct: meta.ct, meta_iv: meta.iv, data_iv: K.b64(iv), size: file.size }]);
    try {
      await api.upload(`${R.id}/${id}`, ct);
      const rows = [];
      for (const m of recipients) rows.push({ file_id: id, room_id: R.id, user_id: m.user_id, ...(await K.wrapFor(m.profile.public_key, key, K.CTX.fileKey(id, m.user_id))) });
      if (!rows.some((r) => r.user_id === me)) rows.push({ file_id: id, room_id: R.id, user_id: me, ...(await K.wrapFor(S.me.public_key, key, K.CTX.fileKey(id, me))) });
      await api.insert("file_keys", rows);
    } catch (e) {
      await api.removeObjects([`${R.id}/${id}`]).catch(() => {});
      await api.remove("files", `id=eq.${id}`).catch(() => {});
      throw e;
    } finally {
      K.wipe(key);
      S.uploads.pop();
    }
  }
}

async function deleteRoom() {
  const R = S.room;
  await api.removeObjects(R.files.map((f) => `${R.id}/${f.id}`));
  await api.remove("rooms", `id=eq.${R.id}`);
}

/* ---------- Ansehen ---------- */

const V = { open: false, file: null, logId: null, url: null, pdf: null, io: null, tasks: new Set(), returnFocus: null };
let pdfjs = null;
async function loadPdfjs() {
  if (!pdfjs) {
    pdfjs = await import("./vendor/pdfjs/pdf.min.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = new URL("./vendor/pdfjs/pdf.worker.min.mjs", import.meta.url).href;
  }
  return pdfjs;
}

function stamp() {
  const R = S.room;
  const who = R.isOwner ? S.me.name : (R.myLabel || S.me.name);
  return `${who}, ${S.me.email}, ${new Date().toLocaleString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })}`;
}

function viewerShell(f) {
  const el = document.createElement("div");
  el.className = "viewer";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-modal", "true");
  el.setAttribute("aria-label", f.name);
  const marks = Array(60).fill(`<span>${esc(stamp())}</span>`).join("");
  el.innerHTML = `<header class="v-head"><span class="v-title">${esc(f.name)}</span><button type="button" class="v-close" data-act="close-viewer">Schließen</button></header>
    <div class="v-body"><div class="v-content" tabindex="0"><p class="v-wait">Wird entschlüsselt …</p></div><div class="v-wm" aria-hidden="true">${marks}</div>
      <div class="v-veil"${document.hasFocus() ? " hidden" : ""}><div><p class="v-veil-t">Ansicht verborgen</p><p class="v-veil-s">Das Fenster war nicht im Vordergrund.</p></div></div></div>
    <footer class="v-foot">Ende-zu-Ende verschlüsselt. Kein Download. Auf jeder Ansicht steht dein Name.</footer>`;
  return el;
}

async function openFile(id) {
  const R = S.room;
  const f = R.files.find((x) => x.id === id);
  if (!f?.key || V.open) return;
  V.open = true; V.file = f; V.returnFocus = document.activeElement;
  const shell = viewerShell(f);
  document.body.append(shell);
  document.body.classList.add("viewing");
  shell.querySelector(".v-close").focus();
  const content = shell.querySelector(".v-content");
  try {
    const { url, log_id } = await api.fn("open-file", { file_id: id });
    V.logId = log_id;
    const ct = await api.download(url);
    const bytes = await K.open(f.key, K.unb64(f.data_iv), ct, K.CTX.fileData(id));
    if (!V.open || V.file !== f) { K.wipe(bytes); return; }
    const kind = kindOf(f.mime);
    content.textContent = "";
    if (kind === "pdf") await showPdf(content, bytes);
    else if (kind === "text") { const page = document.createElement("pre"); page.className = "paper"; page.textContent = new TextDecoder().decode(bytes); K.wipe(bytes); content.append(page); }
    else {
      V.url = URL.createObjectURL(new Blob([bytes], { type: f.mime }));
      K.wipe(bytes);
      let el;
      if (kind === "image") { el = document.createElement("img"); el.alt = f.name; el.draggable = false; }
      else { el = document.createElement(kind); el.controls = true; el.setAttribute("controlslist", "nodownload noremoteplayback noplaybackrate"); if (kind === "video") { el.disablePictureInPicture = true; el.playsInline = true; } }
      el.src = V.url;
      el.className = "v-media";
      content.append(el);
    }
  } catch (e) {
    content.innerHTML = `<p class="v-wait">${esc(message(e))}</p>`;
  }
}

async function showPdf(content, bytes) {
  const lib = await loadPdfjs();
  const doc = await lib.getDocument({ data: bytes, isEvalSupported: false, enableXfa: false, disableAutoFetch: true,
    standardFontDataUrl: new URL("./vendor/pdfjs/standard_fonts/", import.meta.url).href }).promise;
  V.pdf = doc;
  const first = await doc.getPage(1);
  const base = first.getViewport({ scale: 1 });
  const pages = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const box = document.createElement("div");
    box.className = "pdf-page";
    box.style.aspectRatio = `${base.width} / ${base.height}`;
    box.dataset.n = n;
    const c = document.createElement("canvas");
    box.append(c);
    content.append(box);
    pages.push(box);
  }
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const draw = async (box) => {
    if (box.dataset.drawn === "1" || !V.pdf) return;
    box.dataset.drawn = "1";
    const page = await doc.getPage(Number(box.dataset.n));
    const vp1 = page.getViewport({ scale: 1 });
    box.style.aspectRatio = `${vp1.width} / ${vp1.height}`;
    const vp = page.getViewport({ scale: (box.clientWidth * dpr) / vp1.width });
    const c = box.querySelector("canvas");
    c.width = Math.floor(vp.width); c.height = Math.floor(vp.height);
    const task = page.render({ canvasContext: c.getContext("2d"), viewport: vp });
    V.tasks.add(task);
    try { await task.promise; } catch { /* abgebrochen */ } finally { V.tasks.delete(task); }
  };
  const release = (box) => { if (box.dataset.drawn !== "1") return; box.dataset.drawn = ""; const c = box.querySelector("canvas"); c.width = 0; c.height = 0; };
  V.io = new IntersectionObserver((entries) => { for (const e of entries) e.isIntersecting ? draw(e.target) : release(e.target); }, { root: content, rootMargin: "1200px 0px" });
  pages.forEach((p) => V.io.observe(p));
}

function closeViewer() {
  if (!V.open) return;
  const logId = V.logId;
  V.open = false; V.file = null; V.logId = null;
  for (const t of V.tasks) t.cancel();
  V.tasks.clear();
  V.io?.disconnect(); V.io = null;
  V.pdf?.destroy(); V.pdf = null;
  if (V.url) { URL.revokeObjectURL(V.url); V.url = null; }
  document.querySelector(".viewer")?.remove();
  document.body.classList.remove("viewing");
  if (logId) api.update("access_log", `id=eq.${logId}`, { closed_at: new Date().toISOString() }, true).catch(() => {});
  V.returnFocus?.focus?.();
}
const veil = (on) => { const v = document.querySelector(".viewer .v-veil"); if (v) v.hidden = !on; };
window.addEventListener("blur", () => veil(true));
window.addEventListener("focus", () => { if (!document.hidden) veil(false); });
document.addEventListener("visibilitychange", () => veil(document.hidden || !document.hasFocus()));
window.addEventListener("pagehide", closeViewer);
document.addEventListener("contextmenu", (e) => { if (e.target.closest(".viewer")) e.preventDefault(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && V.open) closeViewer(); });

/* ---------- Navigation ---------- */

async function route() {
  const m = location.hash.match(/^#invite=([0-9a-f-]{36})\.([A-Za-z0-9_-]{43})$/);
  if (m) { sessionStorage.setItem(INVITE_KEY, `${m[1]}.${m[2]}`); history.replaceState(null, "", location.pathname + "#/"); }
  if (!api.signedIn() || !S.priv) { if (location.hash === "#/signup") S.tab = "signup"; S.view = "auth"; render(); return; }
  closeViewer();
  const roomMatch = location.hash.match(/^#\/r\/([0-9a-f-]{36})$/);
  try {
    if (roomMatch) {
      S.view = "loading"; render();
      const R = await loadRoom(roomMatch[1]);
      if (!R) { flash("Diesen Raum gibt es nicht mehr, oder du hast keinen Zugang.", "err"); location.hash = "#/"; return; }
      if (S.room && S.room.id !== R.id) S.flash = S.flash?.keep ? S.flash : null;
      S.room = R; S.view = "room";
    } else if (location.hash === "#/account") {
      S.view = "account";
    } else {
      S.view = "loading"; render();
      await loadRooms();
      S.room = null; S.view = "home";
    }
  } catch (e) {
    if (e instanceof api.ApiError && e.status === 401) { api.forget(); S.priv = null; flash(ERR.not_signed_in, "err"); S.view = "auth"; }
    else flash(message(e), "err");
  }
  render();
}

async function go(hash) { S.confirm = null; S.inviting = false; S.inviteLink = null; S.creating = false; if (location.hash === hash) await route(); else location.hash = hash; }
window.addEventListener("hashchange", () => { S.flash = S.flash?.keep ? S.flash : null; S.confirm = null; S.inviting = false; S.inviteLink = null; S.creating = false; route(); });

/* ---------- Eingaben ---------- */

root.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (S.busy) return;
  const form = e.target;
  const data = Object.fromEntries(new FormData(form));
  const kind = form.dataset.form;
  S.flash = null;
  try {
    if (kind === "login" || kind === "signup") {
      const email = String(data.email || "").trim();
      S.draft = { email, name: String(data.name || "").trim() }; // nur im Speicher, damit nach einem Fehler nichts neu getippt werden muss
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("check:Bitte gib eine gültige E-Mail-Adresse ein.");
      if (kind === "signup") {
        if (!String(data.name || "").trim()) throw new Error("check:Bitte gib deinen Namen ein.");
        if (String(data.password).length < 10) throw new Error("check:Das Passwort braucht mindestens 10 Zeichen.");
        if (data.password !== data.password2) throw new Error("check:Die Passwörter stimmen nicht überein.");
        if (!data.lost || !data.privacy) throw new Error("check:Bitte bestätige beide Punkte.");
      }
      S.busy = true; render();
      await signIn(email, String(data.password), kind === "signup" ? String(data.name).trim() : null);
      S.busy = false; S.draft = { email: "", name: "" };
      const invited = await acceptPendingInvite();
      if (invited) { flash("Einladung angenommen.", "ok"); S.flash.keep = true; }
      await go(invited ? `#/r/${invited}` : "#/");
      if (S.flash?.keep) S.flash.keep = false;
      return;
    }
    if (kind === "room") {
      const name = String(data.name || "").trim();
      if (!name) return;
      S.busy = true; render();
      const id = await createRoom(name);
      S.busy = false;
      await go(`#/r/${id}`);
      return;
    }
    if (kind === "invite") {
      const label = String(data.label || "").trim();
      if (!label) return;
      S.busy = true; render();
      const R = S.room;
      const token = K.newToken();
      const enc = await K.sealText(R.key, label, K.CTX.label(R.id));
      const id = crypto.randomUUID();
      await api.insert("invites", [{ id, room_id: R.id, token_hash: await K.sha256Hex(token), label_ct: enc.ct, label_iv: enc.iv }]);
      S.inviteLink = { label, url: `${location.origin}${location.pathname}#invite=${id}.${token}` };
      S.inviting = false; S.busy = false;
      R.invites.unshift({ id, label, expires_at: new Date(Date.now() + 7 * 864e5).toISOString() });
      render();
    }
  } catch (err) {
    S.busy = false;
    if (err.message === "key_locked") flash("Dein Konto ließ sich nicht entsperren. Prüf das Passwort.", "err");
    else if (String(err.message).startsWith("check:")) flash(err.message.slice(6), "err");
    else flash(message(err), "err");
    render();
  }
});

root.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-act]");
  if (!b || b.disabled) return;
  const act = b.dataset.act, id = b.dataset.id;
  try {
    if (act === "tab") { S.tab = b.dataset.tab; S.flash = null; render(); return; }
    if (act === "new-room") { S.creating = true; render(); return; }
    if (act === "cancel") { S.creating = false; S.inviting = false; S.inviteLink = null; S.confirm = null; render(); return; }
    if (act === "ask") { S.confirm = b.dataset.key; render(); return; }
    if (act === "invite") { S.inviting = true; S.inviteLink = null; render(); return; }
    if (act === "copy") {
      const field = root.querySelector(".link-field");
      try { await navigator.clipboard.writeText(field.value); flash("Link kopiert. Schick ihn jetzt an die Person."); }
      catch { field.select(); flash("Markiert. Kopiere den Link mit Strg+C oder lange tippen."); }
      render(); return;
    }
    if (act === "open") { await openFile(id); return; }
    if (act === "reload" ) { await route(); return; }
    if (act === "logout") { await api.signOut(); S.me = null; S.priv = null; S.rooms = []; S.room = null; flash("Du bist abgemeldet."); S.view = "auth"; history.replaceState(null, "", location.pathname + "#/"); render(); return; }
    S.busy = true;
    if (act === "approve") { await approve(id); flash("Freigegeben. Die Person sieht die Dateien jetzt mit ihrem Namen als Wasserzeichen."); }
    else if (act === "revoke") { await api.remove("members", `room_id=eq.${S.room.id}&user_id=eq.${id}`); flash("Zugang beendet. Die Schlüssel dieser Person für den Raum sind gelöscht."); }
    else if (act === "withdraw") { await api.remove("invites", `id=eq.${id}`); flash("Einladung zurückgezogen."); }
    else if (act === "delete-file") { const R = S.room; await api.removeObjects([`${R.id}/${id}`]); await api.remove("files", `id=eq.${id}`); flash("Datei gelöscht."); }
    else if (act === "delete-room") { await deleteRoom(); S.busy = false; flash("Raum gelöscht."); S.flash.keep = true; await go("#/"); return; }
    else if (act === "leave") { await api.remove("members", `room_id=eq.${S.room.id}&user_id=eq.${api.uid()}`); S.busy = false; flash("Du hast den Raum verlassen."); S.flash.keep = true; await go("#/"); return; }
    else if (act === "delete-account") {
      render();
      await api.fn("delete-account");
      api.forget(); S.me = null; S.priv = null; S.busy = false;
      sessionStorage.clear();
      flash("Dein Konto und alle deine Räume sind gelöscht.");
      S.view = "auth"; history.replaceState(null, "", location.pathname + "#/"); render(); return;
    }
    S.busy = false; S.confirm = null;
    const keepFlash = S.flash;
    S.room = await loadRoom(S.room.id);
    S.flash = keepFlash;
    if (!S.room) { await go("#/"); return; }
    render();
  } catch (err) {
    S.busy = false;
    flash(message(err), "err");
    render();
  }
});
document.addEventListener("click", (e) => { if (e.target.closest("[data-act='close-viewer']")) closeViewer(); });

// Dateien wählen oder in den Bereich ziehen
root.addEventListener("change", async (e) => {
  if (e.target.id !== "up" || !e.target.files.length) return;
  const list = [...e.target.files];
  e.target.value = "";
  await runUpload(list);
});
async function runUpload(list) {
  S.flash = null;
  try { await uploadFiles(list); } catch (err) { flash(message(err), "err"); }
  try { const keep = S.flash; S.room = await loadRoom(S.room.id); S.flash = keep; } catch (err) { flash(message(err), "err"); }
  render();
}
root.addEventListener("dragover", (e) => { if (S.view === "room" && S.room?.isOwner && e.dataTransfer?.types?.includes("Files")) { e.preventDefault(); root.querySelector("#files")?.classList.add("over"); } });
root.addEventListener("dragleave", (e) => { if (!root.contains(e.relatedTarget)) root.querySelector("#files")?.classList.remove("over"); });
root.addEventListener("drop", async (e) => {
  if (!(S.view === "room" && S.room?.isOwner)) return;
  e.preventDefault();
  root.querySelector("#files")?.classList.remove("over");
  const list = [...(e.dataTransfer?.files || [])];
  if (list.length) await runUpload(list);
});

// Abgelaufene Anmeldung abfangen, die Seite nicht verlassen, während etwas hochlädt
window.addEventListener("beforeunload", (e) => { if (S.uploads.length) e.preventDefault(); });

route();
