# SPDX-License-Identifier: AGPL-3.0-only
# Durchlauf der App im Browser mit zwei Personen gegen einen nachgebauten Server.
# Der Nachbau spricht dieselben Adressen und Antworten wie Supabase (geprüft gegen den echten Server),
# Verschlüsselung, Viewer, PDF und CSP laufen echt. Aufruf: python3 test/app_e2e.py
import json, re, sys, uuid, time, hashlib, threading, http.server, functools, pathlib, tempfile
from urllib.parse import urlparse, parse_qsl, unquote
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
SB = "https://qcwnmyvshdnrvyznwnqe.supabase.co"
SHOTS = pathlib.Path(tempfile.gettempdir()) / "paneroom-app"
SHOTS.mkdir(exist_ok=True)
now = lambda: time.strftime("%Y-%m-%dT%H:%M:%S.000Z", time.gmtime())

class Fake:
    def __init__(self):
        self.users = {}; self.tokens = {}; self.objects = {}
        self.t = {k: [] for k in ["profiles", "private_keys", "rooms", "members", "room_keys", "files", "file_keys", "invites", "access_log"]}
        self.log_id = 0

    # Sichtbarkeit wie die Zeilenregeln in der Datenbank
    def owner_of(self, room): return next((r["owner_id"] for r in self.t["rooms"] if r["id"] == room), None)
    def member(self, room, uid, active=True): return any(m["room_id"] == room and m["user_id"] == uid and (m["status"] == "active" or not active) for m in self.t["members"])
    def visible(self, table, row, uid):
        if table == "profiles":
            if row["id"] == uid: return True
            for m in self.t["members"]:
                if m["user_id"] == row["id"] and (self.owner_of(m["room_id"]) == uid or (m["status"] == "active" and self.member(m["room_id"], uid))): return True
            return any(r["owner_id"] == row["id"] and self.member(r["id"], uid, False) for r in self.t["rooms"])
        if table == "private_keys": return row["id"] == uid
        if table == "rooms": return row["owner_id"] == uid or self.member(row["id"], uid, False)
        if table == "members": return row["user_id"] == uid or self.owner_of(row["room_id"]) == uid or (row["status"] == "active" and self.member(row["room_id"], uid))
        if table in ("room_keys", "file_keys"): return row["user_id"] == uid
        if table == "files": return self.member(row["room_id"], uid) or self.owner_of(row["room_id"]) == uid
        if table == "invites": return self.owner_of(row["room_id"]) == uid
        if table == "access_log": return row["user_id"] == uid or self.owner_of(row["room_id"]) == uid
        return False

    def match(self, row, filters):
        for col, op, val in filters:
            v = row.get(col)
            if op == "eq" and str(v) != val: return False
            if op == "in" and str(v) not in val.strip("()").split(","): return False
            if op == "is" and val == "null" and v is not None: return False
            if op == "gt" and not (v is not None and str(v) > val): return False
        return True

    def cascade_member(self, room, user):
        self.t["room_keys"] = [k for k in self.t["room_keys"] if not (k["room_id"] == room and k["user_id"] == user)]
        self.t["file_keys"] = [k for k in self.t["file_keys"] if not (k["room_id"] == room and k["user_id"] == user)]

    def delete_room(self, room):
        for t in ["members", "room_keys", "files", "file_keys", "invites", "access_log"]:
            self.t[t] = [r for r in self.t[t] if r.get("room_id") != room]
        self.t["rooms"] = [r for r in self.t["rooms"] if r["id"] != room]

    def handle(self, method, url, headers, body):
        u = urlparse(url); path = u.path; q = parse_qsl(u.query, keep_blank_values=True)
        auth = headers.get("authorization", "")
        uid = self.tokens.get(auth[7:]) if auth.startswith("Bearer ") else None
        data = json.loads(body) if body and headers.get("content-type", "").startswith("application/json") else None
        if path == "/functions/v1/signup":
            if data["email"] in self.users: return 409, {"error": "email_taken"}
            self.users[data["email"]] = {"id": str(uuid.uuid4()), "secret": data["secret"], "name": data["name"]}
            return 200, {"ok": True}
        if path == "/auth/v1/token":
            if dict(q).get("grant_type") == "refresh_token":
                tok = data["refresh_token"][8:]
                return 200, {"access_token": tok, "refresh_token": "refresh-" + tok, "expires_in": 3600, "user": {"id": self.tokens[tok]}}
            usr = self.users.get(data["email"])
            if not usr or usr["secret"] != data["password"]: return 400, {"code": 400, "error_code": "invalid_credentials", "msg": "Invalid login credentials"}
            tok = "tok-" + uuid.uuid4().hex; self.tokens[tok] = usr["id"]
            return 200, {"access_token": tok, "refresh_token": "refresh-" + tok, "expires_in": 3600, "user": {"id": usr["id"], "email": data["email"], "user_metadata": {"name": usr["name"]}}}
        if path == "/auth/v1/logout": return 204, None
        if not uid and not path.startswith("/storage/v1/object/sign/"): return 401, {"error": "not_signed_in"}
        if path == "/rest/v1/rpc/accept_invite":
            inv = next((i for i in self.t["invites"] if i["id"] == data["p_invite"]), None)
            if not inv or inv["token_hash"] != hashlib.sha256(data["p_token"].encode()).hexdigest(): return 400, {"code": "P0001", "message": "invite_invalid"}
            if inv.get("used_by"): return (200, inv["room_id"]) if inv["used_by"] == uid else (400, {"code": "P0001", "message": "invite_used"})
            if self.owner_of(inv["room_id"]) == uid: return 400, {"code": "P0001", "message": "invite_own_room"}
            self.t["members"].append({"room_id": inv["room_id"], "user_id": uid, "status": "pending", "label_ct": inv["label_ct"], "label_iv": inv["label_iv"], "created_at": now()})
            inv["used_by"] = uid
            return 200, inv["room_id"]
        if path.startswith("/rest/v1/"):
            table = path.split("/")[3]
            filters = [(k, *v.split(".", 1)) for k, v in q if k not in ("select", "order", "limit")]
            if method == "GET":
                rows = [r for r in self.t[table] if self.visible(table, r, uid) and self.match(r, filters)]
                order = dict(q).get("order")
                if order:
                    col, _, d = order.partition(".")
                    rows.sort(key=lambda r: str(r.get(col)), reverse=d == "desc")
                if dict(q).get("limit"): rows = rows[: int(dict(q)["limit"])]
                return 200, rows
            if method == "POST":
                for row in (data if isinstance(data, list) else [data]):
                    row = dict(row); row.setdefault("created_at", now())
                    if table in ("rooms", "files"): row.setdefault("owner_id", uid)
                    if table == "rooms": assert row["owner_id"] == uid
                    if table in ("room_keys", "file_keys", "invites", "files"): assert self.owner_of(row["room_id"]) == uid, "rls"
                    if table == "invites": row.setdefault("expires_at", "2099-01-01T00:00:00.000Z"); row["used_by"] = None
                    if table == "members": assert row["user_id"] == uid and self.owner_of(row["room_id"]) == uid
                    self.t[table].append(row)
                return 201, None
            if method == "PATCH":
                for r in self.t[table]:
                    if self.match(r, filters) and self.visible(table, r, uid):
                        if table == "members": assert self.owner_of(r["room_id"]) == uid
                        r.update(data)
                return 204, None
            if method == "DELETE":
                keep = []
                for r in self.t[table]:
                    if self.match(r, filters) and self.visible(table, r, uid):
                        if table == "members": self.cascade_member(r["room_id"], r["user_id"])
                        if table == "rooms": self.delete_room(r["id"]); continue
                        if table == "files":
                            self.t["file_keys"] = [k for k in self.t["file_keys"] if k["file_id"] != r["id"]]
                            self.t["access_log"] = [k for k in self.t["access_log"] if k["file_id"] != r["id"]]
                        continue
                    keep.append(r)
                if table != "rooms": self.t[table] = keep
                return 204, None
        if path == "/functions/v1/open-file":
            f = next((x for x in self.t["files"] if x["id"] == data["file_id"]), None)
            if not f: return 404, {"error": "not_found"}
            log = None
            if f["owner_id"] != uid:
                if not self.member(f["room_id"], uid): return 403, {"error": "no_access"}
                self.log_id += 1; log = self.log_id
                self.t["access_log"].append({"id": log, "room_id": f["room_id"], "file_id": f["id"], "user_id": uid, "opened_at": now(), "closed_at": None})
            return 200, {"url": f"{SB}/storage/v1/object/sign/files/{f['room_id']}/{f['id']}?token=x", "log_id": log}
        if path.startswith("/storage/v1/object/sign/files/"): return 200, self.objects[path.split("/files/", 1)[1]]
        if path.startswith("/storage/v1/object/files/") and method == "POST":
            p = path.split("/files/", 1)[1]
            room, fid = p.split("/")
            assert any(f["id"] == fid and f["room_id"] == room and f["owner_id"] == uid for f in self.t["files"]), "storage rls"
            self.objects[p] = body; return 200, {"Key": "files/" + p}
        if path == "/storage/v1/object/files" and method == "DELETE":
            for p in data["prefixes"]: self.objects.pop(p, None)
            return 200, []
        if path == "/functions/v1/delete-account":
            for r in [r for r in self.t["rooms"] if r["owner_id"] == uid]:
                self.objects = {k: v for k, v in self.objects.items() if not k.startswith(r["id"] + "/")}
                self.delete_room(r["id"])
            for t in ["members", "room_keys", "file_keys", "access_log"]: self.t[t] = [r for r in self.t[t] if r.get("user_id") != uid]
            self.t["profiles"] = [r for r in self.t["profiles"] if r["id"] != uid]
            self.t["private_keys"] = [r for r in self.t["private_keys"] if r["id"] != uid]
            self.users = {e: v for e, v in self.users.items() if v["id"] != uid}
            return 200, {"ok": True}
        return 404, {"error": "unknown " + path}

fake = Fake()
CORS = {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*"}
def route(r):
    req = r.request
    if req.method == "OPTIONS": return r.fulfill(status=204, headers=CORS)
    try:
        status, out = fake.handle(req.method, req.url, req.headers, req.post_data_buffer or b"")
    except AssertionError as e:
        status, out = 403, {"message": "new row violates row-level security policy", "code": "42501"}
    if isinstance(out, bytes): return r.fulfill(status=status, body=out, headers={**CORS, "content-type": "application/octet-stream"})
    return r.fulfill(status=status, body="" if out is None else json.dumps(out), headers={**CORS, "content-type": "application/json"})

def make_pdf(path):
    from reportlab.lib.pagesizes import letter
    from reportlab.pdfgen import canvas
    c = canvas.Canvas(str(path), pagesize=letter)
    for n in range(1, 4):
        c.setFont("Courier", 12)
        c.drawString(72, 720, f"STAFFEL 2, FOLGE 3. SEITE {n}")
        c.drawString(72, 690, "INT. SCHNITTRAUM. NACHT.")
        c.drawString(200, 650, "ANNA")
        c.drawString(130, 635, "Zeig mir die letzte Einstellung noch mal.")
        c.showPage()
    c.save()

def main():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8766), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = "http://127.0.0.1:8766/app/"
    tmp = pathlib.Path(tempfile.mkdtemp())
    make_pdf(tmp / "Drehbuch Folge 3.pdf")
    (tmp / "Notiz.txt").write_text("Bitte bis Freitag lesen.\nMara")
    (tmp / "Tabelle.xlsx").write_bytes(b"PK")
    problems = []
    with sync_playwright() as p:
        b = p.chromium.launch()
        def page(name):
            ctx = b.new_context(viewport={"width": 1280, "height": 900})
            ctx.route(f"{SB}/**", route)
            pg = ctx.new_page()
            pg.on("console", lambda m: m.type in ("error", "warning") and problems.append(f"{name} Konsole: {m.text}"))
            pg.on("pageerror", lambda e: problems.append(f"{name} Fehler: {e}"))
            return pg
        A, B = page("Mara"), page("Jonas")

        def signup(pg, name, email, pw):
            pg.click("text=Konto anlegen")
            pg.fill("input[name=name]", name); pg.fill("input[name=email]", email)
            pg.fill("input[name=password]", pw); pg.fill("input[name=password2]", pw)
            pg.check("input[name=lost]"); pg.check("input[name=privacy]")
            pg.click("button[type=submit]")

        A.goto(base); A.wait_for_selector(".auth-card")
        A.screenshot(path=str(SHOTS / "1_anmelden.png"))
        signup(A, "Mara Köhler", "mara@paneroom.test", "ein langes passwort")
        A.wait_for_selector("text=Meine Räume", timeout=20000)
        A.click("text=Neuer Raum"); A.fill("input[name=name]", "Staffel 2, Folge 3"); A.click("text=Anlegen")
        A.wait_for_selector("h1:has-text('Staffel 2, Folge 3')")
        A.set_input_files("#up", [str(tmp / "Drehbuch Folge 3.pdf"), str(tmp / "Notiz.txt"), str(tmp / "Tabelle.xlsx")])
        A.wait_for_selector(".file-name:has-text('Notiz.txt')", timeout=20000)
        if "Tabelle.xlsx" not in A.inner_text(".flash"): problems.append("Nicht unterstütztes Format ohne Hinweis")
        names = fake.t["files"]
        if any("Drehbuch" in json.dumps(f) for f in names): problems.append("Dateiname im Klartext auf dem Server")
        if any(b"STAFFEL" in v for v in fake.objects.values()): problems.append("Dateiinhalt im Klartext auf dem Server")
        if any("Staffel" in json.dumps(r) for r in fake.t["rooms"]): problems.append("Raumname im Klartext auf dem Server")
        A.click("text=Person einladen"); A.fill("input[name=label]", "Jonas Weber"); A.click("text=Link erstellen")
        link = A.input_value(".link-field")
        A.screenshot(path=str(SHOTS / "2_raum_ersteller.png"), full_page=True)
        if not re.search(r"#invite=[0-9a-f-]{36}\.[A-Za-z0-9_-]{43}$", link): problems.append(f"Einladungslink seltsam: {link}")
        if any("Jonas" in json.dumps(i) for i in fake.t["invites"]): problems.append("Name der eingeladenen Person im Klartext")

        B.goto(link.replace("http://localhost", "http://127.0.0.1")); B.wait_for_selector("text=Du wurdest in einen Raum eingeladen")
        signup(B, "Jonas W.", "jonas@paneroom.test", "noch ein langes passwort")
        B.wait_for_selector("text=Einladung angenommen", timeout=20000)
        B.screenshot(path=str(SHOTS / "3_wartet.png"))

        A.click("text=Alle Räume"); A.click(".room-card")
        A.wait_for_selector("text=wartet auf Freigabe")
        if "jonas@paneroom.test" not in A.inner_text(".people"): problems.append("Ersteller sieht die E-Mail der wartenden Person nicht")
        A.click("button:has-text('Freigeben')"); A.wait_for_selector("text=Freigegeben")

        B.click("text=Neu laden"); B.wait_for_selector(".file-name:has-text('Drehbuch Folge 3.pdf')")
        B.click(".file-open:has-text('Drehbuch')")
        B.wait_for_selector(".pdf-page canvas", timeout=20000); B.wait_for_timeout(1500)
        wm = B.inner_text(".v-wm span")
        if "Jonas Weber" not in wm or "jonas@paneroom.test" not in wm: problems.append(f"Wasserzeichen falsch: {wm}")
        drawn = B.evaluate("[...document.querySelectorAll('.pdf-page canvas')].filter(c => c.width > 0).length")
        if drawn < 1: problems.append("PDF-Seite nicht gezeichnet")
        B.screenshot(path=str(SHOTS / "4_viewer_pdf.png"))
        B.evaluate("window.dispatchEvent(new Event('blur'))"); B.wait_for_timeout(100)
        if B.locator(".v-veil").is_hidden(): problems.append("Schleier fehlt ohne Fokus")
        B.screenshot(path=str(SHOTS / "5_schleier.png"))
        B.evaluate("window.dispatchEvent(new Event('focus'))")
        B.wait_for_timeout(1200); B.keyboard.press("Escape"); B.wait_for_timeout(400)
        if B.locator(".viewer").count(): problems.append("Viewer schließt nicht mit Escape")
        B.click(".file-open:has-text('Notiz')"); B.wait_for_selector(".paper"); B.click(".v-close")

        A.click("text=Alle Räume"); A.click(".room-card"); A.wait_for_selector(".log li")
        logtxt = A.inner_text(".log")
        if "Jonas Weber" not in logtxt or "angesehen" not in logtxt: problems.append(f"Protokoll unvollständig: {logtxt}")
        A.screenshot(path=str(SHOTS / "6_protokoll.png"), full_page=True)
        A.click("button:has-text('Zugang beenden')"); A.click("button.danger:has-text('Zugang beenden')"); A.wait_for_selector("text=Zugang beendet")
        if any(k["user_id"] != fake.t["rooms"][0]["owner_id"] for k in fake.t["file_keys"]): problems.append("Schlüssel nach Zugang beenden noch da")

        B.click("text=Alle Räume"); B.wait_for_selector("text=Meine Räume")
        if B.locator(".room-card").count(): problems.append("Raum nach Zugang beenden noch sichtbar")
        A.goto(base + "#/account"); A.reload(); A.wait_for_selector(".auth-card")  # neu laden heißt neu anmelden
        A.fill("input[name=email]", "mara@paneroom.test"); A.fill("input[name=password]", "falsches passwort"); A.click("button[type=submit]")
        A.wait_for_selector(".flash.err")
        A.fill("input[name=password]", "ein langes passwort"); A.click("button[type=submit]"); A.wait_for_selector("text=Meine Räume")
        A.click(".room-card"); A.wait_for_selector(".file-name:has-text('Drehbuch')")
        A.click(".me"); A.click("button:has-text('Konto löschen')"); A.click("text=Endgültig löschen"); A.wait_for_selector("text=Dein Konto und alle deine Räume sind gelöscht")
        if fake.t["rooms"] or fake.objects: problems.append("Nach Konto löschen bleiben Daten")
        for w, pg in ((390, B),):
            pg.set_viewport_size({"width": w, "height": 844}); pg.screenshot(path=str(SHOTS / f"7_handy_{w}.png"), full_page=True)
        b.close()
    srv.shutdown()
    problems = [x for x in problems if "Failed to load resource" not in x]  # erwartete 400/403 aus den Gegenproben
    print("\n".join(problems) if problems else f"OK: Anmelden, Raum, Upload, Einladen, Freigeben, Viewer mit PDF, Protokoll, Zugang beenden, Konto löschen. Bilder in {SHOTS}")
    sys.exit(1 if problems else 0)

if __name__ == "__main__":
    main()
