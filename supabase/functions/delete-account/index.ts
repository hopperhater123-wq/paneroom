// Paneroom: Konto löschen. SPDX-License-Identifier: AGPL-3.0-only
// Löscht die verschlüsselten Dateien aller eigenen Räume und danach das Konto.
// Räume, Schlüssel, Mitgliedschaften und Protokoll verschwinden über die Fremdschlüssel mit.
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

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });
  if (req.method !== "POST") return json(req, 405, { error: "method" });
  const jwt = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: auth, error: authError } = await admin.auth.getUser(jwt);
  if (authError || !auth?.user) return json(req, 401, { error: "not_signed_in" });
  const uid = auth.user.id;

  const { data: rooms } = await admin.from("rooms").select("id").eq("owner_id", uid);
  for (const r of rooms ?? []) {
    const { data: files } = await admin.from("files").select("id").eq("room_id", r.id);
    const paths = (files ?? []).map(f => `${r.id}/${f.id}`);
    for (let i = 0; i < paths.length; i += 100) {
      const { error } = await admin.storage.from("files").remove(paths.slice(i, i + 100));
      if (error) return json(req, 500, { error: "storage_delete_failed" });
    }
  }
  const { error } = await admin.auth.admin.deleteUser(uid);
  if (error) return json(req, 500, { error: "delete_failed" });
  return json(req, 200, { ok: true });
});
