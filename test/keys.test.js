// SPDX-License-Identifier: AGPL-3.0-only
// Tests für die Schlüssel der App. Wenige PBKDF2-Runden, damit die Tests schnell bleiben; der Ablauf ist derselbe.
import { test } from "node:test";
import assert from "node:assert/strict";
import { deriveAccount, newIdentity, openIdentity, wrapFor, unwrap, newKey, seal, open, sealText, openText, newToken, sha256Hex, CTX, KDF_ITERATIONS } from "../app/keys.js";

const N = 1000;

test("Passwort: gleiches Ergebnis für gleiche Eingabe, E-Mail ohne Rücksicht auf Groß- und Kleinschreibung", async () => {
  const a = await deriveAccount("Jonas@Example.de ", "langes passwort 1", N);
  const b = await deriveAccount("jonas@example.de", "langes passwort 1", N);
  const c = await deriveAccount("jonas@example.de", "langes passwort 2", N);
  assert.match(a.secret, /^[0-9a-f]{64}$/);
  assert.equal(a.secret, b.secret);
  assert.notEqual(a.secret, c.secret);
});

test("Anmeldegeheimnis verrät nicht den Schlüssel des Kontos", async () => {
  const { secret, wrapKey } = await deriveAccount("a@b.de", "langes passwort 1", N);
  const id = await newIdentity(wrapKey, "u1");
  // Mit dem Anmeldegeheimnis als Schlüssel lässt sich der private Schlüssel nicht öffnen
  const fake = await crypto.subtle.importKey("raw", Uint8Array.from(secret.match(/../g).map((h) => parseInt(h, 16))), "AES-GCM", false, ["decrypt"]);
  await assert.rejects(openIdentity(fake, "u1", id));
});

test("privater Schlüssel: mit richtigem Passwort zu öffnen, mit falschem nicht, und an das Konto gebunden", async () => {
  const { wrapKey } = await deriveAccount("a@b.de", "langes passwort 1", N);
  const id = await newIdentity(wrapKey, "user-1");
  const priv = await openIdentity(wrapKey, "user-1", id);
  assert.equal(priv.extractable, false);
  const wrong = await deriveAccount("a@b.de", "falsches passwort", N);
  await assert.rejects(openIdentity(wrong.wrapKey, "user-1", id));
  await assert.rejects(openIdentity(wrapKey, "user-2", id));
});

test("Verpacken für eine Person: nur sie packt aus, nur im richtigen Kontext", async () => {
  const jonas = await newIdentity((await deriveAccount("j@x.de", "passwort jonas 1", N)).wrapKey, "J");
  const lea = await newIdentity((await deriveAccount("l@x.de", "passwort lea 12", N)).wrapKey, "L");
  const key = newKey();
  const box = await wrapFor(jonas.publicKey, key, CTX.fileKey("f1", "J"));
  assert.deepEqual(await unwrap(jonas.privateKey, box, CTX.fileKey("f1", "J")), key);
  await assert.rejects(unwrap(lea.privateKey, box, CTX.fileKey("f1", "J")));
  await assert.rejects(unwrap(jonas.privateKey, box, CTX.fileKey("f2", "J")));
  await assert.rejects(unwrap(jonas.privateKey, box, CTX.fileKey("f1", "L")));
});

test("Datei und Name: verschlüsselt, an die Datei gebunden, verändert nicht zu öffnen", async () => {
  const key = newKey();
  const data = new TextEncoder().encode("INT. SCHNITTRAUM. NACHT.");
  const { iv, ct } = await seal(key, data, CTX.fileData("f1"));
  assert.deepEqual(await open(key, iv, ct, CTX.fileData("f1")), data);
  await assert.rejects(open(key, iv, ct, CTX.fileData("f2")));
  ct[0] ^= 1;
  await assert.rejects(open(key, iv, ct, CTX.fileData("f1")));
  const name = await sealText(key, "Drehbuch Folge 3.pdf", CTX.fileMeta("f1"));
  assert.equal(await openText(key, name.iv, name.ct, CTX.fileMeta("f1")), "Drehbuch Folge 3.pdf");
});

test("Einladungscode: 43 Zeichen, zufällig, Hash wie in Postgres", async () => {
  const t = newToken();
  assert.match(t, /^[A-Za-z0-9_-]{43}$/);
  assert.notEqual(t, newToken());
  assert.equal(await sha256Hex("abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
});

test("Standard für echte Konten bleibt bei 600 000 Runden", () => {
  assert.equal(KDF_ITERATIONS, 600000);
});
