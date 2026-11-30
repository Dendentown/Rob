# Captures du vrai jeu Néon Jam dans Chrome (Playwright), ordinateur et téléphone.
#   python3 outils/neon-jam/captures.py [dossier_sortie]
# Un bot « fort » joue à ta place (__jam.autoJouer) contre le bot « fort » ;
# captures du menu, puis du terrain quand le disque est en vol. Affiche les erreurs de la page.
import os, sys
RACINE = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../.."))
os.chdir(RACINE)
exec(open("outils/neon-dash/navigateur/helpers.py").read())
SORTIE = sys.argv[1] if len(sys.argv) > 1 else "/tmp/neon-jam"
os.makedirs(SORTIE, exist_ok=True)
with sync_playwright() as p:
    b = navigateur(p)
    for nom, vp, tact in [("pc", {"width": 1280, "height": 800}, False), ("tel", {"width": 390, "height": 844}, True)]:
        s = ctx2(b, vp, tactile=tact).new_page()
        err = []; s.on("pageerror", lambda e: err.append(str(e)))
        s.goto(B + "jeux/jam/"); s.wait_for_timeout(600)
        s.screenshot(path=f"{SORTIE}/{nom}_menu.png")
        s.click('#ov-boutons button:has-text("FORT")'); s.evaluate("__jam.autoJouer('fort')")
        n = 0
        for i in range(60):
            s.wait_for_timeout(250)
            if s.evaluate("['vol','lob','roule'].includes(__jam.E.disque.mode)") and n < 3:
                s.screenshot(path=f"{SORTIE}/{nom}_vol{n}.png"); n += 1
        print(nom, "erreurs :", err or "aucune", "· score", s.evaluate("__jam.E.score"))
    b.close()
print("captures dans", SORTIE)
