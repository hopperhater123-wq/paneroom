// Paneroom App – Verbindung zum Server (Supabase in Frankfurt). SPDX-License-Identifier: AGPL-3.0-only
// Ohne Bibliothek: Anmeldung, Datenbank, Speicher und Funktionen über fetch.
// Die Sitzung liegt nur im Speicher dieses Tabs. Neu laden heißt neu anmelden.

export const SB_URL = "https://qcwnmyvshdnrvyznwnqe.supabase.co";
export const SB_KEY = "sb_publishable_iHvKuK67YxAwB9cfo_ye5Q_tCSc-wSL"; // öffentlich, Zugriff regelt der Zeilenschutz

let session = null;

export class ApiError extends Error {
  constructor(status, code, message, hint) { super(message || code || String(status)); this.status = status; this.code = code; this.hint = hint; }
}

async function request(path, { method = "GET", body, headers = {}, auth = true, keepalive = false } = {}) {
  if (auth) await fresh();
  const h = { apikey: SB_KEY, ...headers };
  if (auth && session) h.Authorization = "Bearer " + session.access_token;
  if (body !== undefined && !(body instanceof Blob)) { h["Content-Type"] = "application/json"; body = JSON.stringify(body); }
  let res;
  try { res = await fetch(SB_URL + path, { method, headers: h, body, keepalive }); }
  catch { throw new ApiError(0, "offline", "Keine Verbindung zum Server."); }
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = null; }
  if (!res.ok) {
    const d = data || {};
    throw new ApiError(res.status, d.error_code || d.error || d.code || "", d.message || d.msg || d.error_description || res.statusText, d.hint);
  }
  return data;
}

function keep(data) {
  session = { access_token: data.access_token, refresh_token: data.refresh_token, expires_at: Math.floor(Date.now() / 1000) + (data.expires_in || 3600), user: data.user };
  return session.user;
}
let refreshing = null;
async function fresh() {
  if (!session || session.expires_at - 90 > Date.now() / 1000) return;
  refreshing ??= request("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: { refresh_token: session.refresh_token }, auth: false })
    .then(keep).finally(() => { refreshing = null; });
  await refreshing;
}

export const signedIn = () => !!session;
export const uid = () => session?.user?.id;
export const signUp = (email, secret, name) => request("/functions/v1/signup", { method: "POST", body: { email, secret, name }, auth: false });
export async function signIn(email, secret) {
  return keep(await request("/auth/v1/token?grant_type=password", { method: "POST", body: { email, password: secret }, auth: false }));
}
export async function signOut() {
  try { if (session) await request("/auth/v1/logout?scope=local", { method: "POST" }); } catch { /* lokal trotzdem abmelden */ }
  session = null;
}
export function forget() { session = null; }

// Datenbank (PostgREST). q ist der Abfrageteil, z. B. "select=id&room_id=eq.<id>"
export const select = (table, q) => request(`/rest/v1/${table}?${q}`);
export const insert = (table, rows) => request(`/rest/v1/${table}`, { method: "POST", body: rows, headers: { Prefer: "return=minimal" } });
export const update = (table, q, patch, keepalive = false) => request(`/rest/v1/${table}?${q}`, { method: "PATCH", body: patch, headers: { Prefer: "return=minimal" }, keepalive });
export const remove = (table, q) => request(`/rest/v1/${table}?${q}`, { method: "DELETE", headers: { Prefer: "return=minimal" } });
export const rpc = (name, args) => request(`/rest/v1/rpc/${name}`, { method: "POST", body: args });
export const fn = (name, body = {}) => request(`/functions/v1/${name}`, { method: "POST", body });

// Speicher: nur Geheimtext
export const upload = (path, bytes) => request(`/storage/v1/object/files/${path}`, {
  method: "POST", body: new Blob([bytes], { type: "application/octet-stream" }), headers: { "Content-Type": "application/octet-stream", "x-upsert": "false" },
});
export const removeObjects = (paths) => paths.length ? request("/storage/v1/object/files", { method: "DELETE", body: { prefixes: paths } }) : null;
export async function download(url) {
  let res;
  try { res = await fetch(url); } catch { throw new ApiError(0, "offline", "Keine Verbindung zum Server."); }
  if (!res.ok) throw new ApiError(res.status, "download_failed", "Die Datei ließ sich nicht laden.");
  return new Uint8Array(await res.arrayBuffer());
}
