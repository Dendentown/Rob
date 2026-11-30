# Commandes tactiles de Néon Jam avec de vrais appuis multi-doigts (Chrome, CDP Input.dispatchTouchEvent).
#   python3 outils/neon-jam/tactile.py
# Vérifie : 1er doigt = joystick invisible (le robot se déplace), 2e doigt glissé vers le haut = lob au service,
# 2e doigt maintenu = jauge de charge (capture /tmp/neon-jam/charge.png).
# Attention : dans touchEnd, on donne le(s) doigt(s) qu'on LÈVE.
import os
RACINE = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../.."))
os.chdir(RACINE)
exec(open("outils/neon-dash/navigateur/helpers.py").read())
os.makedirs("/tmp/neon-jam", exist_ok=True)
with sync_playwright() as p:
    b = navigateur(p)
    c = ctx2(b, {"width": 390, "height": 844}, tactile=True); s = c.new_page()
    err = []; s.on("pageerror", lambda e: err.append(str(e)))
    s.goto(B + "jeux/jam/"); s.wait_for_timeout(500)
    s.tap('#ov-boutons button:has-text("FACILE")')
    cdp = c.new_cdp_session(s)
    T = lambda typ, pts: cdp.send("Input.dispatchTouchEvent", {"type": typ, "touchPoints": pts})
    s.wait_for_timeout(1200)
    x0 = s.evaluate("__jam.E.joueurs[0].x")
    T("touchStart", [{"x": 100, "y": 500, "id": 1}]); s.wait_for_timeout(50)
    T("touchMove", [{"x": 170, "y": 500, "id": 1}]); s.wait_for_timeout(400)
    x1 = s.evaluate("__jam.E.joueurs[0].x")
    print(f"joystick : x {x0:.2f} → {x1:.2f}", "OK" if x1 > x0 + 1 else "ÉCHEC")
    T("touchStart", [{"x": 170, "y": 500, "id": 1}, {"x": 300, "y": 600, "id": 2}]); s.wait_for_timeout(60)
    T("touchMove", [{"x": 170, "y": 500, "id": 1}, {"x": 300, "y": 540, "id": 2}]); s.wait_for_timeout(60)
    T("touchEnd", [{"x": 300, "y": 540, "id": 2}]); s.wait_for_timeout(100)
    m = s.evaluate("__jam.E.disque.mode")
    print("glissé haut au service → disque", m, "OK" if m == "lob" else "ÉCHEC")
    T("touchEnd", [{"x": 170, "y": 500, "id": 1}]); s.wait_for_timeout(2500)
    T("touchStart", [{"x": 100, "y": 500, "id": 3}]); T("touchStart", [{"x": 100, "y": 500, "id": 3}, {"x": 300, "y": 600, "id": 4}]); s.wait_for_timeout(250)
    s.locator("#terrain").screenshot(path="/tmp/neon-jam/charge.png")
    T("touchEnd", [{"x": 300, "y": 600, "id": 4}]); T("touchEnd", [{"x": 100, "y": 500, "id": 3}])
    print("erreurs :", err or "aucune", "· jauge : /tmp/neon-jam/charge.png")
    b.close()
