# Outils de test de Néon Dash

Pas utilisés par le jeu : ils servent à vérifier les motifs, les parcours et les bots avant de publier.
Tous utilisent le vrai moteur `jeux/dash/moteur.js` (et `cerveau.js` pour les bots).

| Dossier | Outil | Commande |
|---|---|---|
| `motifs/` | Banc d'essai d'un motif : passage sans choc et fenêtre de chaque saut (≥ 0,1 s = fluide) | `node tester.js set5 Yo` (set + début du nom) |
| `motifs/` | Trace pas à pas du chemin trouvé (sans objet / avec objet) | `node trace.js set5 Yo` · `node trace.js set5 Yo 1` |
| `motifs/` | Dessin SVG d'un set | `node dessin.js set5 > set5.svg` |
| `motifs/` | Les 8 sets source (`set1.js`…`set8.js`), recopiés dans le bloc `SETS` de `moteur.js` | |
| `sim/` | Tous les passages d'une course sont-ils franchissables ? (« trop long » = budget de recherche épuisé, pas forcément impossible) | `NB=10 node course_sim.js` · `node course_sim.js x 1` (détails) |
| `sim/` | Zones vaisseau | `node vaisseau_sim.js` |
| `bots/` | Un bot joue des parcours complets (temps, tours, chutes) | `NIV=moyen TOURS=3 GS=5,9 node bots_sim.js` · `MS=0.5` = calcul limité |
| `navigateur/` | Tests Playwright du vrai jeu (`helpers.py`), Firebase local (`fakefb.js` + `fbemu.js`), pilote automatique (`pilote_dash.js`) | `python3 navigateur/exemple_bots.py` |

Multi en local : `cd navigateur && npm i && node fbemu.js &` avant les tests de lobby.
Dans le jeu, l'objet `window.__dash` donne l'état (joueur, monde, bots…) et des commandes de test (`demarrer`, `allerA`, `objet`, `utiliserObjet`…).
