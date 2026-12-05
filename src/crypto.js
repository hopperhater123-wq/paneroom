// Paneroom – Kryptokern
// SPDX-License-Identifier: AGPL-3.0-only
//
// Jede Datei bekommt einen eigenen, zufälligen AES-256-GCM-Schlüssel.
// Dieser Schlüssel wird nie als Ganzes gespeichert, sondern in n Anteile
// zerlegt (n-von-n, XOR). Jeder Anteil allein ist reines Zufallsrauschen.
// Erst wenn alle Anteile zusammenkommen, entsteht der Schlüssel – und nur
// für die Dauer einer einzigen Entschlüsselung.
//
// Läuft unverändert im Browser und in Node.js ≥ 20 (globalThis.crypto).

const subtle = globalThis.crypto.subtle;
const random = (n) => globalThis.crypto.getRandomValues(new Uint8Array(n));

export const KEY_BYTES = 32;
export const IV_BYTES = 12;

/** Überschreibt Byte-Arrays mit Nullen. */
export function wipe(...arrays) {
  for (const a of arrays) if (a) a.fill(0);
}

/**
 * Zerlegt einen Schlüssel in n Anteile. Alle n werden zum Zusammensetzen gebraucht.
 * @param {Uint8Array} key
 * @param {number} n  mindestens 2
 * @returns {Uint8Array[]}
 */
export function splitKey(key, n) {
  if (!Number.isInteger(n) || n < 2) throw new RangeError("Es braucht mindestens zwei Anteile.");
  const shares = [];
  const last = new Uint8Array(key);
  for (let i = 0; i < n - 1; i++) {
    const s = random(key.length);
    for (let j = 0; j < key.length; j++) last[j] ^= s[j];
    shares.push(s);
  }
  shares.push(last);
  return shares;
}

/**
 * Setzt einen Schlüssel aus allen Anteilen zusammen.
 * Fehlt ein Anteil, entsteht ein falscher Schlüssel und die Entschlüsselung schlägt fehl.
 * @param {Uint8Array[]} shares
 */
export function combineKey(shares) {
  if (!shares.length) throw new RangeError("Keine Anteile übergeben.");
  const len = shares[0].length;
  const key = new Uint8Array(len);
  for (const s of shares) {
    if (s.length !== len) throw new RangeError("Anteile haben unterschiedliche Längen.");
    for (let j = 0; j < len; j++) key[j] ^= s[j];
  }
  return key;
}

/**
 * Teilt einen Schlüssel neu auf: Aus vorhandenen Anteilen entstehen n neue, unabhängige Anteile.
 * So bekommt jede eingeladene Person eigene Anteile, die sich einzeln löschen lassen.
 * Der zusammengesetzte Schlüssel existiert nur für die Dauer dieses Aufrufs.
 * @param {Uint8Array[]} shares  alle bisherigen Anteile
 * @param {number} n  mindestens 2
 */
export function reshare(shares, n) {
  const key = combineKey(shares);
  try {
    return splitKey(key, n);
  } finally {
    wipe(key);
  }
}

/**
 * Verschlüsselt Daten und teilt den Schlüssel in n Anteile.
 * @param {Uint8Array} plaintext
 * @param {number} n  Zahl der Beteiligten
 * @param {Uint8Array} [aad]  Zusatzdaten, die mitgeprüft werden (z. B. die Datei-ID)
 */
export async function seal(plaintext, n, aad) {
  if (!Number.isInteger(n) || n < 2) throw new RangeError("Es braucht mindestens zwei Anteile.");
  const raw = random(KEY_BYTES);
  const iv = random(IV_BYTES);
  try {
    const key = await subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt"]);
    const params = aad ? { name: "AES-GCM", iv, additionalData: aad } : { name: "AES-GCM", iv };
    const ciphertext = new Uint8Array(await subtle.encrypt(params, key, plaintext));
    return { ciphertext, iv, shares: splitKey(raw, n) };
  } finally {
    wipe(raw);
  }
}

/**
 * Entschlüsselt mit allen Anteilen. Wirft einen Fehler, wenn ein Anteil fehlt,
 * falsch ist oder der Geheimtext verändert wurde.
 * @param {{ciphertext: Uint8Array, iv: Uint8Array}} box
 * @param {Uint8Array[]} shares
 * @param {Uint8Array} [aad]
 */
export async function open(box, shares, aad) {
  const raw = combineKey(shares);
  try {
    const key = await subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);
    const params = aad ? { name: "AES-GCM", iv: box.iv, additionalData: aad } : { name: "AES-GCM", iv: box.iv };
    return new Uint8Array(await subtle.decrypt(params, key, box.ciphertext));
  } finally {
    wipe(raw);
  }
}
