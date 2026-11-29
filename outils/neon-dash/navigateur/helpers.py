# Outils Playwright pour tester les jeux de Rob en local (sans GitHub Pages ni vrai Firebase).
#   exec(open("outils/neon-dash/navigateur/helpers.py").read())
#   with sync_playwright() as p:
#       b = navigateur(p); c = ctx2(b, {"width": 1280, "height": 800}); s = c.new_page()
#       s.goto(B + "jeux/dash/")
# Le dépôt est servi sous http://localhost:8766/rob/ ; Firebase est remplacé par fakefb.js, qui parle
# à l'émulateur fbemu.js (lancer d'abord : cd outils/neon-dash/navigateur && npm i && node fbemu.js &).
import os, mimetypes
from playwright.sync_api import sync_playwright
# dossier de ce fichier (même quand il est chargé par exec depuis un autre script, ou lancé depuis la racine du dépôt)
_cands = [os.environ.get("ROB_OUTILS", ""), os.path.abspath("outils/neon-dash/navigateur"), os.path.abspath("navigateur"), os.path.abspath(".")]
if "__file__" in globals(): _cands += [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), "outils/neon-dash/navigateur")]
ICI = next(c for c in _cands if c and os.path.exists(os.path.join(c, "fakefb.js")))
DEPOT = os.path.abspath(os.path.join(ICI, "../../.."))
FAKE = open(os.path.join(ICI, "fakefb.js")).read()
B = "http://localhost:8766/rob/"
def serve(route):
    url = route.request.url.split("?")[0]; chemin = url.replace(B, "")
    if chemin.endswith("lib/firebase-app-compat.js"): return route.fulfill(body=FAKE, content_type="application/javascript")
    if chemin.endswith("lib/firebase-database-compat.js"): return route.fulfill(body="", content_type="application/javascript")
    fp = os.path.join(DEPOT, chemin)
    if os.path.isdir(fp): fp = os.path.join(fp, "index.html")
    if not os.path.exists(fp): return route.fulfill(status=404, body="introuvable")
    route.fulfill(path=fp, content_type=mimetypes.guess_type(fp)[0] or "text/plain")
def ctx2(b, vp, tactile=False):
    c = b.new_context(viewport=vp, has_touch=tactile, is_mobile=tactile)
    c.route("http://localhost:8766/**", serve)
    c.route("https://fonts.googleapis.com/**", lambda r: r.fulfill(body="", content_type="text/css"))
    return c
def navigateur(p):
    chrome = "/usr/bin/google-chrome"
    args = ["--disable-features=LocalNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"]
    return p.chromium.launch(executable_path=chrome, args=args) if os.path.exists(chrome) else p.chromium.launch(args=args)
