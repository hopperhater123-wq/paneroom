// Paneroom App – Schlüssel und Verschlüsselung. SPDX-License-Identifier: AGPL-3.0-only
//
// Passwort: PBKDF2-SHA-256 (600 000 Runden, Salz aus der E-Mail) ergibt ein Hauptgeheimnis.
//   Daraus leitet HKDF zwei Werte ab: das Anmeldegeheimnis für den Server und den Schlüssel,
//   der den privaten Schlüssel des Kontos schützt. Das Passwort selbst verlässt den Browser nie.
// Konto: ein ECDH-Schlüsselpaar (P-256). Der private Teil liegt nur verschlüsselt auf dem Server.
// Räume und Dateien: je ein eigener AES-256-GCM-Schlüssel. Für jede Person wird er einzeln
//   verpackt (ECDH mit Einmal-Schlüssel, HKDF, AES-GCM). Jede Verpackung ist an Objekt und Person gebunden.
// Läuft im Browser und in Node.js ab Version 20.

const subtle = globalThis.crypto.subtle;
const te = new TextEncoder();
const td = new TextDecoder();
const rand = (n) => globalThis.crypto.getRandomValues(new Uint8Array(n));
const EC = { name: "ECDH", namedCurve: "P-256" };

export const KDF_ITERATIONS = 600000;

export function b64(u8) {
  let s = "";
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
}
export const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export const b64url = (u8) => b64(u8).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const hex = (u8) => Array.from(u8, (b) => b.toString(16).padStart(2, "0")).join("");
export const wipe = (...arrays) => { for (const a of arrays) if (a) a.fill(0); };

/** Aus E-Mail und Passwort: Anmeldegeheimnis (Hex) und Schlüssel für den privaten Kontoschlüssel. */
export async function deriveAccount(email, password, iterations = KDF_ITERATIONS) {
  const base = await subtle.importKey("raw", te.encode(password.normalize("NFC")), "PBKDF2", false, ["deriveBits"]);
  const salt = te.encode("paneroom-v1|" + email.trim().toLowerCase());
  const master = new Uint8Array(await subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, base, 256));
  const hk = await subtle.importKey("raw", master, "HKDF", false, ["deriveBits", "deriveKey"]);
  wipe(master);
  const zero = new Uint8Array(32);
  const secret = hex(new Uint8Array(await subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: zero, info: te.encode("paneroom auth") }, hk, 256)));
  const wrapKey = await subtle.deriveKey({ name: "HKDF", hash: "SHA-256", salt: zero, info: te.encode("paneroom private key") }, hk,
    { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  return { secret, wrapKey };
}

/** Neues Schlüsselpaar für ein Konto. Gibt den öffentlichen Schlüssel, den verschlüsselten privaten und den nutzbaren privaten zurück. */
export async function newIdentity(wrapKey, userId) {
  const kp = await subtle.generateKey(EC, true, ["deriveBits"]);
  const pub = new Uint8Array(await subtle.exportKey("raw", kp.publicKey));
  const pkcs8 = new Uint8Array(await subtle.exportKey("pkcs8", kp.privateKey));
  const iv = rand(12);
  const ct = new Uint8Array(await subtle.encrypt({ name: "AES-GCM", iv, additionalData: te.encode("private key|" + userId) }, wrapKey, pkcs8));
  const privateKey = await subtle.importKey("pkcs8", pkcs8, EC, false, ["deriveBits"]);
  wipe(pkcs8);
  return { publicKey: b64(pub), ct: b64(ct), iv: b64(iv), privateKey };
}

/** Entsperrt den privaten Kontoschlüssel. Er bleibt im Browser und lässt sich nicht exportieren. */
export async function openIdentity(wrapKey, userId, stored) {
  const pkcs8 = new Uint8Array(await subtle.decrypt({ name: "AES-GCM", iv: unb64(stored.iv), additionalData: te.encode("private key|" + userId) }, wrapKey, unb64(stored.ct)));
  try {
    return await subtle.importKey("pkcs8", pkcs8, EC, false, ["deriveBits"]);
  } finally {
    wipe(pkcs8);
  }
}

const importPublic = (b64raw) => subtle.importKey("raw", unb64(b64raw), EC, false, []);
async function wrapKeyFrom(shared, epk) {
  const hk = await subtle.importKey("raw", shared, "HKDF", false, ["deriveKey"]);
  return subtle.deriveKey({ name: "HKDF", hash: "SHA-256", salt: epk, info: te.encode("paneroom wrap v1") }, hk, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

/** Verpackt Bytes (einen Schlüssel) für eine Person. context bindet die Verpackung an Objekt und Person. */
export async function wrapFor(publicKeyB64, bytes, context) {
  const eph = await subtle.generateKey(EC, true, ["deriveBits"]);
  const epk = new Uint8Array(await subtle.exportKey("raw", eph.publicKey));
  const shared = new Uint8Array(await subtle.deriveBits({ name: "ECDH", public: await importPublic(publicKeyB64) }, eph.privateKey, 256));
  const key = await wrapKeyFrom(shared, epk);
  wipe(shared);
  const iv = rand(12);
  const ct = new Uint8Array(await subtle.encrypt({ name: "AES-GCM", iv, additionalData: te.encode(context) }, key, bytes));
  return { epk: b64(epk), iv: b64(iv), ct: b64(ct) };
}

/** Packt eine Verpackung mit dem eigenen privaten Schlüssel aus. Falscher Kontext oder falscher Schlüssel: Fehler. */
export async function unwrap(privateKey, box, context) {
  const shared = new Uint8Array(await subtle.deriveBits({ name: "ECDH", public: await importPublic(box.epk) }, privateKey, 256));
  const key = await wrapKeyFrom(shared, unb64(box.epk));
  wipe(shared);
  return new Uint8Array(await subtle.decrypt({ name: "AES-GCM", iv: unb64(box.iv), additionalData: te.encode(context) }, key, unb64(box.ct)));
}

export const newKey = () => rand(32);
const aes = (raw, use) => subtle.importKey("raw", raw, "AES-GCM", false, [use]);

/** Verschlüsselt Bytes mit einem Raum- oder Dateischlüssel. */
export async function seal(raw, bytes, context) {
  const iv = rand(12);
  const ct = new Uint8Array(await subtle.encrypt({ name: "AES-GCM", iv, additionalData: te.encode(context) }, await aes(raw, "encrypt"), bytes));
  return { iv, ct };
}
export async function open(raw, iv, ct, context) {
  return new Uint8Array(await subtle.decrypt({ name: "AES-GCM", iv, additionalData: te.encode(context) }, await aes(raw, "decrypt"), ct));
}
export async function sealText(raw, text, context) {
  const { iv, ct } = await seal(raw, te.encode(text), context);
  return { iv: b64(iv), ct: b64(ct) };
}
export async function openText(raw, ivB64, ctB64, context) {
  return td.decode(await open(raw, unb64(ivB64), unb64(ctB64), context));
}

/** Zufälliger Einladungscode und sein Hash, wie ihn der Server prüft. */
export function newToken() { return b64url(rand(32)); }
export async function sha256Hex(text) { return hex(new Uint8Array(await subtle.digest("SHA-256", te.encode(text)))); }

// Kontexte: an welches Objekt und welche Person eine Verschlüsselung gebunden ist
export const CTX = {
  roomName: (room) => `room name|${room}`,
  label: (room) => `label|${room}`,
  roomKey: (room, user) => `room key|${room}|${user}`,
  fileKey: (file, user) => `file key|${file}|${user}`,
  fileData: (file) => `file data|${file}`,
  fileMeta: (file) => `file meta|${file}`,
};
