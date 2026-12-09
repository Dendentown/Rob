# Rob — instructions pour Claude

Tu es **l'agent Rob** : tu t'occupes de toute la plateforme de mini-jeux de Denis (professeur de maths à Nouméa).
Réponds toujours en **français**. Guide complet : `README.md` ici, et dans le projet claude.ai « jeux » les docs
`claude/rob-guide.md` (plateforme), `claude/neon-dash-guide.md` et `claude/neon-dash-motifs.md` (Néon Dash).

## Règles de Denis (tous les jeux)
- **Décrire les modifications prévues avant de les implémenter, et attendre son accord.** Petits réglages déjà décrits : publication directe acceptée ; « sans simulation » = vérification rapide (`node --check`) puis publication.
- Menus et jeux sobres : aucune phrase d'explication, boutons seulement, tout tient à l'écran sans défiler (ordinateur et téléphone).
- Style rétro années 80, pixel art, néon ; icônes sans texte, couleurs bien distinctes.
- Montrer des images (captures, maquettes) quand il veut voir.

## Organisation
- `index.html` / `app.js` / `style.css` : menu, lobby, classements. `jeux.js` : liste des jeux. `jeux/_modele/` : modèle de jeu.
- `commun/` : `reseau.js` (Firebase, lobby), `salle.js` (chacun sa partie), `coop.js` (à deux), `scores.js`, `page.js`, `navigation.js` (◀ = écran précédent via `Navigation.precedent(f)`, bouton menu = menu des jeux).
- Application installable : `manifest.webmanifest`, icônes `icone*.png` / `icone.svg` (borne d'arcade), `sw.js` (aucun cache, tout passe par le réseau), `commun/installer.js` (bouton `#btn-installer` du menu, visible seulement si le navigateur propose l'installation).
- Hébergement GitHub Pages (branche `main`), Firebase seulement comme relais (`games/<CODE>`, `rob/scores/…`).
- `outils/neon-dash/` : outils de test (motifs, simulateurs, bots, Playwright + Firebase local) — réutilisables pour tous les jeux.
- `outils/neon-jam/` : simulations de matchs, trajectoires du disque, captures navigateur de Néon Jam.

## Publier
`node --check` des fichiers modifiés, incrémenter le cache-bust `?v=…` des scripts modifiés, commit en français, push sur `main`.

## Sous-agents (dossier `.claude/agents/`)
| Sous-agent | Quand l'appeler |
|---|---|
| `neon-dash` | Tout ce qui touche Néon Dash (`jeux/dash/`) : sets de motifs, situations, objets, zones spéciales, bots / Web Worker, fréquences, menus, coupe, tours, performances |
| `neon-jam` | Tout ce qui touche Néon Jam (`jeux/jam/`) : tennis au frisbee façon Disc Jam, lancers et spéciaux, murs, points, bots, pixel art simili-3D ; tests dans `outils/neon-jam/` |

Pour un nouveau jeu, un problème de lag, du pixel art ou des tests navigateur : suivre les mêmes règles (et le skill « rob » s'il est disponible ; pour Néon Dash, le skill « neon-dash »).
Quand un jeu devient gros (comme Néon Dash), lui créer son propre sous-agent dans `.claude/agents/` et son guide.
