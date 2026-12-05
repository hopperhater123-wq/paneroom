// Paneroom: Konto anlegen. SPDX-License-Identifier: AGPL-3.0-only
// Der Browser schickt kein Passwort, sondern ein daraus abgeleitetes Geheimnis (PBKDF2 + HKDF).
// Das Konto wird ohne Bestätigungsmail angelegt. Einladungen laufen über Links, nicht über E-Mail-Adressen.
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

const sha256 = async (s: string) =>
  [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, "0")).join("");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });
  if (req.method !== "POST") return json(req, 405, { error: "method" });
  let body: { email?: string; secret?: string; name?: string };
  try { body = await req.json(); } catch { return json(req, 400, { error: "bad_request" }); }
  const email = String(body.email ?? "").trim().toLowerCase();
  const name = String(body.name ?? "").trim().replace(/\s+/g, " ");
  const secret = String(body.secret ?? "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return json(req, 400, { error: "email_invalid" });
  if (name.length < 1 || name.length > 80) return json(req, 400, { error: "name_invalid" });
  if (!/^[0-9a-f]{64}$/.test(secret)) return json(req, 400, { error: "secret_invalid" });

  // Bremse gegen Massenanmeldungen: 5 je Stunde und Adresse, 300 am Tag insgesamt. Gespeichert wird nur ein Hash der IP mit Tagesdatum.
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  const day = new Date().toISOString().slice(0, 10);
  const ipHash = await sha256(`${day}|${ip}`);
  await admin.from("signup_attempts").delete().lt("at", new Date(Date.now() - 2 * 864e5).toISOString());
  const hourAgo = new Date(Date.now() - 36e5).toISOString();
  const dayAgo = new Date(Date.now() - 864e5).toISOString();
  const [{ count: perIp }, { count: total }] = await Promise.all([
    admin.from("signup_attempts").select("id", { count: "exact", head: true }).eq("ip_hash", ipHash).gt("at", hourAgo),
    admin.from("signup_attempts").select("id", { count: "exact", head: true }).gt("at", dayAgo),
  ]);
  if ((perIp ?? 0) >= 5 || (total ?? 0) >= 300) return json(req, 429, { error: "rate_limited" });
  await admin.from("signup_attempts").insert({ ip_hash: ipHash });

  const { error } = await admin.auth.admin.createUser({ email, password: secret, email_confirm: true, user_metadata: { name } });
  if (error) {
    const exists = /already|registered|exists/i.test(error.message);
    return json(req, exists ? 409 : 500, { error: exists ? "email_taken" : "signup_failed" });
  }
  return json(req, 200, { ok: true });
});
