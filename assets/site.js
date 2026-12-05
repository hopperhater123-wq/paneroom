// Paneroom Website – Menü auf schmalen Bildschirmen
// SPDX-License-Identifier: AGPL-3.0-only
// Das Menü ist ein natives Popover. Dieses Skript hält aria-expanded aktuell
// und springt nur dort ein, wo der Browser kein Popover kennt.
// Fenster ohne Fokus: html.away lässt die Beispielseite verschwimmen, wie im echten Viewer
addEventListener("blur", () => document.documentElement.classList.add("away"));
addEventListener("focus", () => document.documentElement.classList.remove("away"));

(() => {
  const btn = document.querySelector(".menu-btn");
  const menu = document.getElementById("menu");
  if (!btn || !menu) return;

  if (HTMLElement.prototype.hasOwnProperty("popover")) {
    menu.addEventListener("toggle", e => btn.setAttribute("aria-expanded", String(e.newState === "open")));
    return;
  }

  // Ersatz für ältere Browser: Klasse statt Popover
  document.documentElement.classList.add("no-popover");
  const set = open => { menu.classList.toggle("open", open); btn.setAttribute("aria-expanded", String(open)); };
  btn.addEventListener("click", () => set(!menu.classList.contains("open")));
  document.addEventListener("keydown", e => { if (e.key === "Escape" && menu.classList.contains("open")) { set(false); btn.focus(); } });
  document.addEventListener("click", e => { if (!menu.contains(e.target) && e.target !== btn) set(false); });
})();
