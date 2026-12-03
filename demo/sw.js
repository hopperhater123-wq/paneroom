// Paneroom – Service Worker
// SPDX-License-Identifier: AGPL-3.0-only
//
// Einzige Aufgabe: Dateien entgegennehmen, die jemand über das Teilen-Menü
// des Handys an Paneroom schickt. Sie liegen nur so lange im Cache, bis die
// Seite sie verschlüsselt hat. Danach löscht die Seite die Kopie.
// Andere Anfragen fasst der Service Worker nicht an.

const SHARE_CACHE = "paneroom-share";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (event.request.method !== "POST" || !url.pathname.endsWith("/share-target")) return;
  event.respondWith((async () => {
    const form = await event.request.formData();
    const files = form.getAll("media").filter(f => f && typeof f === "object" && f.size > 0);
    await caches.delete(SHARE_CACHE);
    const cache = await caches.open(SHARE_CACHE);
    let i = 0;
    for (const f of files) {
      await cache.put(new URL(`./shared/${i++}`, self.registration.scope), new Response(f, {
        headers: { "content-type": f.type || "application/octet-stream", "x-name": encodeURIComponent(f.name || "Geteilte Datei") }
      }));
    }
    return Response.redirect(new URL(`./?shared=${files.length}#demo`, self.registration.scope).href, 303);
  })());
});
