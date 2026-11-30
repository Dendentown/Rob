# Outils de test de Néon Jam

Pas utilisés par le jeu : ils servent à vérifier la physique, l'équilibre et l'affichage avant de publier.
Tous utilisent le vrai moteur `jeux/jam/moteur.js` (et `bot.js` pour les bots).

| Outil | Ce qu'il mesure | Commande |
|---|---|---|
| `match_sim.js` | Matchs bot contre bot : victoires, durée, lancers par échange, comment les points sont gagnés (but, lob, ace, météore, recul), types de lancers, % de parfaits, glissades et spéciaux par match, vitesse max | `NIV=moyen,fort NB=50 node outils/neon-jam/match_sim.js` (`PTS=30` = match plus court) |
| `trajectoire.js` | Chaque lancer du joueur 0 selon la visée : vitesse, temps de vol, rebonds sur les murs, point d'arrivée ; vitesse selon la longueur de l'échange | `node outils/neon-jam/trajectoire.js` · `node outils/neon-jam/trajectoire.js courbe` |
| `tactile.py` | Commandes tactiles avec de vrais appuis multi-doigts : déplacement là où on appuie, glissé du 2e doigt = lob, jauge de charge | `python3 outils/neon-jam/tactile.py` |
| `captures.py` | Le vrai jeu dans Chrome (ordinateur 1280×800 et téléphone 390×844) : menu + terrain disque en vol, erreurs de la page | `python3 outils/neon-jam/captures.py /tmp/neon-jam` |

Les tests navigateur réutilisent `outils/neon-dash/navigateur/helpers.py` (Playwright, Firebase remplacé).
Dans le jeu, `window.__jam` donne l'état (`E`, `memBot`) et des commandes de test :
`__jam.nouvellePartie("fort")`, `__jam.autoJouer("moyen")` (un bot joue à ta place ; `autoJouer(null)` pour reprendre la main).
