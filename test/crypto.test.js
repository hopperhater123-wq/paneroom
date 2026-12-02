// SPDX-License-Identifier: AGPL-3.0-only
import { test } from "node:test";
import assert from "node:assert/strict";
import { seal, open, splitKey, combineKey, wipe } from "../src/crypto.js";

const enc = (s) => new TextEncoder().encode(s);
const dec = (b) => new TextDecoder().decode(b);

test("mit allen Anteilen lässt sich entschlüsseln", async () => {
  const box = await seal(enc("Gardasee, Abend"), 2);
  assert.equal(dec(await open(box, box.shares)), "Gardasee, Abend");
});

test("drei Beteiligte: alle drei werden gebraucht", async () => {
  const box = await seal(enc("Drehbuch Fassung 3"), 3);
  assert.equal(box.shares.length, 3);
  assert.equal(dec(await open(box, box.shares)), "Drehbuch Fassung 3");
  await assert.rejects(open(box, box.shares.slice(0, 2)));
});

test("ein Anteil allein öffnet nichts", async () => {
  const box = await seal(enc("geheim"), 2);
  await assert.rejects(open(box, [box.shares[0]]));
  await assert.rejects(open(box, [box.shares[1]]));
});

test("ein veränderter Anteil öffnet nichts", async () => {
  const box = await seal(enc("geheim"), 2);
  const bad = new Uint8Array(box.shares[1]);
  bad[0] ^= 1;
  await assert.rejects(open(box, [box.shares[0], bad]));
});

test("veränderter Geheimtext wird erkannt", async () => {
  const box = await seal(enc("geheim"), 2);
  box.ciphertext[0] ^= 1;
  await assert.rejects(open(box, box.shares));
});

test("Zusatzdaten (Datei-ID) werden mitgeprüft", async () => {
  const id = enc("datei-1");
  const box = await seal(enc("geheim"), 2, id);
  assert.equal(dec(await open(box, box.shares, id)), "geheim");
  await assert.rejects(open(box, box.shares, enc("datei-2")));
});

test("split und combine sind invers, Anteile sehen nicht aus wie der Schlüssel", () => {
  const key = globalThis.crypto.getRandomValues(new Uint8Array(32));
  const shares = splitKey(key, 4);
  assert.deepEqual(combineKey(shares), key);
  for (const s of shares) assert.notDeepEqual(s, key);
});

test("weniger als zwei Anteile sind nicht erlaubt", () => {
  assert.throws(() => splitKey(new Uint8Array(32), 1));
});

test("wipe überschreibt mit Nullen", () => {
  const a = new Uint8Array([1, 2, 3]);
  wipe(a);
  assert.deepEqual(a, new Uint8Array(3));
});

test("seal lehnt weniger als zwei Beteiligte ab, bevor verschlüsselt wird", async () => {
  await assert.rejects(seal(enc("x"), 1), RangeError);
});
