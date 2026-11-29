# Exemple : une course contre 3 bots (difficile, 1 tour), avec images/s et progression des bots.
#   python3 outils/neon-dash/navigateur/exemple_bots.py
import os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "helpers.py")).read())
def btn(s, t): s.click(f'#ov-boutons button:has-text("{t}")'); s.wait_for_timeout(300)
FPS = "(()=>{window.__fr=[];let a=performance.now();const f=t=>{__fr.push(t-a);a=t;requestAnimationFrame(f)};requestAnimationFrame(f)})()"
MES = "(()=>{const v=__fr.slice(5);__fr.length=0;v.sort((a,b)=>a-b);return [Math.round(1000/(v.reduce((a,b)=>a+b,0)/v.length)), Math.round(v[Math.floor(v.length*0.95)])]})()"
with sync_playwright() as p:
    b = navigateur(p); s = ctx2(b, {"width": 1280, "height": 800}).new_page()
    s.goto(B + "jeux/dash/"); s.wait_for_timeout(600)
    for t in ["BOTS", "DIFFICILE", "COURSE", "1 TOUR"]: btn(s, t)
    s.wait_for_timeout(4000); s.evaluate(FPS)
    for k in range(6):
        s.wait_for_timeout(5000)
        print(f"{(k+1)*5}s bots:", s.evaluate("__dash.bots.map(b=>Math.round(b.j.x/30))"), "images/s, pire 5 % (ms):", s.evaluate(MES), "worker:", s.evaluate("__dash.ouvrier"))
    b.close()
