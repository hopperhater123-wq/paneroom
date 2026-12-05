// Paneroom: Datei öffnen. SPDX-License-Identifier: AGPL-3.0-only
// Der einzige Weg für eingeladene Personen an den Geheimtext: Zugang prüfen, Öffnen protokollieren,
// dann einen Link ausgeben, der 60 Sekunden gilt. Entschlüsselt wird nur im Browser.
import { createClient } from "npm:@supabase/supabase-js@2";

const ORIGINS = ["https://paneroom.com", "https://www.paneroom.com", "http://localhost:8765"];
const cors = (req: Request) => {
  const o = req.headers.get("origin") ?? "";
  return {
    "Access-Control-Allow-Origin": ORIGINS.includes(o) ? o : ORIGINS[0],
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
};
const json = (req: Request, status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(req), "Content-Type": "application/json" } });

const secretKey = (() => {
  try { return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}").default; } catch { return undefined; }
})() ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const admin = createClient(Deno.env.get("SUPABASE_URL")!, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });
  if (req.method !== "POST") return json(req, 405, { error: "method" });
  const jwt = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: auth, error: authError } = await admin.auth.getUser(jwt);
  if (authError || !auth?.user) return json(req, 401, { error: "not_signed_in" });
  const uid = auth.user.id;
  let fileId = "";
  try { fileId = String((await req.json()).file_id ?? ""); } catch { /* leer */ }
  if (!UUID.test(fileId)) return json(req, 400, { error: "bad_request" });

  const { data: file } = await admin.from("files").select("id, room_id, owner_id").eq("id", fileId).maybeSingle();
  if (!file) return json(req, 404, { error: "not_found" });
  const isOwner = file.owner_id === uid;
  let logId: number | null = null;
  if (!isOwner) {
    const { data: m } = await admin.from("members").select("status").eq("room_id", file.room_id).eq("user_id", uid).maybeSingle();
    if (!m || m.status !== "active") return json(req, 403, { error: "no_access" });
    const { data: log, error: logError } = await admin.from("access_log").insert({ room_id: file.room_id, file_id: file.id, user_id: uid }).select("id").single();
    if (logError) return json(req, 500, { error: "log_failed" });
    logId = log.id;
  }
  const { data: signed, error: signError } = await admin.storage.from("files").createSignedUrl(`${file.room_id}/${file.id}`, 60);
  if (signError || !signed) return json(req, 404, { error: "object_missing" });
  return json(req, 200, { url: signed.signedUrl, log_id: logId });
});
