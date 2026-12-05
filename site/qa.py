# Paneroom – Sichtprüfung im Browser (optional, braucht Python-Playwright)
# SPDX-License-Identifier: AGPL-3.0-only
# Aufruf: python3 site/qa.py [--og]
# Startet einen lokalen Server unter dem Pfad aus SITE_URL (heute /paneroom/, mit eigener Domain /), prüft jede Seite in
# fünf Breiten auf waagrechtes Scrollen, Konsolenfehler und CSP-Verstöße, testet das Menü
# und die Demo. Mit --og werden die Vorschaubilder assets/og-de.png und og-en.png erzeugt.
import functools, http.server, os, pathlib, re, socketserver, sys, tempfile, threading
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
SHOTS = pathlib.Path(tempfile.gettempdir()) / "paneroom-shots"
SHOTS.mkdir(exist_ok=True)
WIDTHS = [360, 390, 768, 1280, 1440]

site_url = os.environ.get("SITE_URL") or re.search(r'SITE_URL = "([^"]+)"', (ROOT / "site/config.mjs").read_text()).group(1)
base_path = urlparse(site_url.rstrip("/") + "/").path  # "/paneroom/" oder "/"
if base_path == "/":
    srv_root = ROOT
else:
    srv_root = pathlib.Path(tempfile.mkdtemp())
    (srv_root / base_path.strip("/")).symlink_to(ROOT)
Handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(srv_root))
http.server.SimpleHTTPRequestHandler.log_message = lambda *a: None
httpd = socketserver.TCPServer(("127.0.0.1", 0), Handler)
threading.Thread(target=httpd.serve_forever, daemon=True).start()
BASE = f"http://127.0.0.1:{httpd.server_address[1]}{base_path}"

pages = sorted(str(p.relative_to(ROOT).parent).replace("\\", "/") for p in ROOT.glob("[de][en]/**/index.html"))
pages = [p + "/" for p in pages] + [""]
problems = []

def og(pw):
    b = pw.chromium.launch()
    for lang, line in (("de", "Zeigen, ohne herzugeben."), ("en", "Show it without handing it over.")):
        pg = b.new_page(viewport={"width": 1200, "height": 630}, bypass_csp=True)
        pg.goto(BASE + f"{lang}/")
        pg.evaluate("""line => {
          const pane = document.querySelector('.viewer').outerHTML;
          document.body.innerHTML = `<div style="height:630px;display:grid;grid-template-columns:1.1fr .9fr;align-items:center;gap:40px;padding:0 80px;background:#ECEDEC">
            <div><div class="brand" style="font-size:34px;margin-bottom:28px"><img src="../assets/icon.svg" width="44" height="44" alt="">paneroom</div>
            <h1 style="font-size:76px;margin:0">${line}</h1></div>
            <div style="height:560px;display:grid;place-items:center">${pane}</div></div>`;
          document.querySelector('.viewer').style.maxWidth = '520px';
        }""", line)
        pg.wait_for_timeout(300)
        pg.screenshot(path=str(ROOT / f"assets/og-{lang}.png"))
        pg.close()
    b.close()

with sync_playwright() as pw:
    if "--og" in sys.argv:
        og(pw)
    b = pw.chromium.launch()
    for w in WIDTHS:
        ctx = b.new_context(viewport={"width": w, "height": 900})
        for p in pages:
            pg = ctx.new_page()
            errs = []
            pg.on("console", lambda m: errs.append(m.text) if m.type in ("error", "warning") else None)
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.on("request", lambda r: errs.append("fremder Aufruf " + r.url) if not r.url.startswith(BASE) and not r.url.startswith("data:") else None)
            pg.goto(BASE + p)
            pg.wait_for_load_state("networkidle")
            sw = pg.evaluate("document.documentElement.scrollWidth")
            if sw > w: problems.append(f"{w}px {p or '/'}: waagrechtes Scrollen ({sw}px)")
            for e in errs: problems.append(f"{w}px {p or '/'}: {e}")
            if w in (390, 1440) and p in ("de/", "en/", "de/security/", "de/contact/", "de/imprint/", ""):
                pg.screenshot(path=str(SHOTS / f"{(p or 'root').strip('/').replace('/', '_')}_{w}.png"), full_page=True)
            pg.close()
        ctx.close()

    # Menü auf dem Handy: öffnen per Klick, schließen per Escape, aria-expanded folgt
    pg = b.new_page(viewport={"width": 390, "height": 844})
    pg.goto(BASE + "de/")
    btn = pg.locator(".menu-btn")
    assert not pg.locator("#menu").is_visible(), "Menü sollte zu sein"
    btn.click(); assert pg.locator("#menu").is_visible(), "Menü öffnet nicht"
    pg.wait_for_function("document.querySelector('.menu-btn').getAttribute('aria-expanded') === 'true'", timeout=2000)
    pg.screenshot(path=str(SHOTS / "menu_open_390.png"))
    pg.keyboard.press("Escape"); pg.wait_for_timeout(400)
    assert not pg.locator("#menu").is_visible(), "Escape schließt nicht"
    pg.reload(); pg.keyboard.press("Tab")
    assert pg.evaluate("document.activeElement.className") == "skip", "Sprunglink nicht zuerst"
    pg.close()

    # Desktop: Menü steht in der Zeile, aktuelle Seite markiert
    pg = b.new_page(viewport={"width": 1280, "height": 800})
    pg.goto(BASE + "de/security/")
    assert pg.locator("#menu").is_visible(), "Menü auf Desktop unsichtbar"
    assert pg.locator('#menu a[aria-current="page"]').inner_text() == "Sicherheit"
    pg.close()

    # Demo unter /demo/: Seite lädt, Datei per Auswahl wird verschlüsselt, Logo führt zur Website
    pg = b.new_page(viewport={"width": 390, "height": 844})
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(BASE + "demo/")
    pg.wait_for_load_state("networkidle")
    assert pg.locator(".logo").get_attribute("href") == "../"
    inp = pg.locator('input[type="file"]')
    if inp.count():
        tmp = pathlib.Path(tempfile.gettempdir()) / "probe.txt"; tmp.write_text("Probe")
        inp.first.set_input_files(str(tmp)); pg.wait_for_timeout(600)
        if "probe.txt" not in pg.content(): problems.append("Demo: Datei taucht nach Auswahl nicht auf")
    # Projektraum: Jonas öffnet das Drehbuch mit seinem Namen, nach dem Beenden öffnet sich nichts mehr
    pg.click("#asJ"); pg.click("#screenP [data-view]:has-text('Drehbuch Folge 3')"); pg.wait_for_timeout(300)
    if "Jonas Weber" not in pg.locator("#screenP .wm span").first.inner_text(): problems.append("Demo: Wasserzeichen im Projektraum ohne Namen")
    pg.click("#screenP [data-closeview]"); pg.click("#asM")
    if "geschlossen" not in pg.locator("#logP").inner_text(): problems.append("Demo: Protokoll ohne Dauer")
    pg.click("#screenP [data-endask='J']"); pg.click("#screenP [data-end='J']"); pg.click("#asJ")
    if not pg.locator("#screenP .gone").count() or pg.locator("#screenP [data-view]").count(): problems.append("Demo: Zugang beendet, aber Dateien noch offen")
    # Privater Tresor: Reiter wechselt, Freigabe zu zweit bleibt erhalten
    pg.click("#tab-privat"); pg.wait_for_timeout(200)
    if not pg.locator("#screen [data-approve]").is_visible(): problems.append("Demo: Privater Tresor ohne Freigabe-Anfrage")
    sw = pg.evaluate("navigator.serviceWorker.getRegistration().then(r => r ? r.scope : null)")
    if not sw or not sw.endswith(base_path + "demo/"): problems.append(f"Demo: Service Worker Scope {sw}")
    problems += [f"Demo: {e}" for e in errs]
    pg.screenshot(path=str(SHOTS / "demo_390.png"))
    b.close()

httpd.shutdown()
print("\n".join(problems) if problems else f"OK unter {base_path}: {len(pages)} Seiten in {len(WIDTHS)} Breiten, Menü und Demo geprüft. Bilder in {SHOTS}")
sys.exit(1 if problems else 0)
