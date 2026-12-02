// Set 12 — ÉBOULEMENT (PROPOSITIONS, pas encore dans le jeu) : des blocs se détachent du plafond juste avant le joueur et tombent.
// 1 : la situation hors set « éboulement » ; 2 à 10 : nouvelles.
const U = 30;
const S = (h, x, a, b, g) => h.sol(x + a * U, x + b * U, g);
const D = (h, x, a, b, g) => h.dalle(x + a * U, x + b * U, g);
const P = (h, x, i, g) => h.pique(x + i * U, g);
const T = (h, x, i, gHaut, gFin, w, ht, o) => h.tombant(x + i * U, gHaut, gFin, w, ht, o);          // bloc qui tombe
const PL = (h, x, a, b, gBas) => h.pilierHaut(x + a * U, gBas, b - a);                    // plafond
const FENTES = (h, x, a, b, fentes) => { let c = a; for (const [f1, f2] of fentes) { if (f1 > c) S(h, x, c, f1, 0); c = f2; } S(h, x, c, b, 0); }; // sol percé de fentes
const DT_PONT = 0.11; // pont : une case tombe toutes les 0,11 s (le cube fait une case en ≈ 0,09 s)
const VIDE = -9; // les blocs tombent jusque-là : hors de l'écran
const PB = 3.2;
let PYR = { delai: 1.25, vit: 4, porteur: true }, HPYR = 3.6; // pyramides : réglage + hauteur de la plateforme // pyramides : bas des colonnes au niveau PB
let GB = { delai: 0.85, vit: 4, porteur: true }, HGB = 3.6;   // gros bloc : réglage + hauteur de la plateforme
let ESC = { delai: 1.3, vit: 4, porteur: true }, HESC = 3.6; // escalier qui tombe
const LENT = { delai: 0.9, vit: 3, porteur: true }; // descend à vitesse constante (3 blocs/s) ; on peut monter dessus pendant la chute
module.exports = [
  { nom: "Éboulement", f(h, x) { // (hors set) des cubes se détachent du plafond juste avant qu'on arrive : on saute par-dessus
    S(h, x, 0, 18, 0); PL(h, x, 2, 16, 5);
    [5, 10, 14].forEach((i) => T(h, x, i, 5, 0));
    return { l: 18, g: 0 };
  } },
  { nom: "Pyramides qui tombent", f(h, x) { // deux pyramides de boîtes se décrochent du plafond et tombent dans le vide par des fentes du sol :
    // sauter dessus pendant leur chute pour atteindre la plateforme du haut et l'objet ; sinon on continue en bas
    const col = [[7, 2], [8, 3], [9, 2], [13, 2], [14, 3], [15, 4], [16, 3]];
    FENTES(h, x, 0, 30, [[7, 10], [13, 17]]); PL(h, x, 1, 18, 7.4);
    col.forEach(([i, n]) => T(h, x, i, PB + n, VIDE, 1, n, PYR));   // colonnes alignées par le bas (forme de pyramide)
    D(h, x, 18, 25, HPYR); h.objet(x + 23.5 * U, HPYR + 0.6);
    return { l: 30, g: 0 };
  } },
  { nom: "Pont qui s'effondre", f(h, x) { // un long pont au-dessus du vide qui s'effondre case par case à son propre rythme dès qu'on y monte (à toi d'aller vite) ;
    // tombent du plafond sur le pont : un bloc, un pilier (2 de haut), une stalactite, puis un autre pilier ; si on reste bloqué, on tombe
    S(h, x, 0, 4, 0); const pont = h.fragile(x + 4 * U, 0, 20, { dt: DT_PONT }); S(h, x, 24, 30, 0); PL(h, x, 3, 22, 5);
    T(h, x, 7, 5, 0, 1, 1, { sur: pont[3].id }); T(h, x, 12, 5, 0, 1, 2, { sur: pont[8].id });
    h.stalactite(x + 16 * U, 5, 0); T(h, x, 20, 5, 0, 1, 2, { sur: pont[16].id });
    h.objet(x + 10 * U, 1.8);
    return { l: 30, g: 0 };
  } },
  { nom: "Avalanche", f(h, x) { // on descend un escalier pendant que des rochers dégringolent sur les marches
    S(h, x, 0, 4, 3); S(h, x, 4, 8, 2); S(h, x, 8, 12, 1); S(h, x, 12, 20, 0); PL(h, x, 3, 18, 6.5);
    T(h, x, 6, 6.5, 2); T(h, x, 10, 6.5, 1); T(h, x, 15, 6.5, 0);
    return { l: 20, g: 0 };
  } },
  { nom: "Grotte instable", f(h, x) { // tunnel bas : des blocs tombent devant toi, il faut sauter dessus pour continuer
    S(h, x, 0, 24, 0); PL(h, x, 3, 21, 3.2);
    T(h, x, 7, 3.2, 0); T(h, x, 12, 3.2, 0, 2, 1); T(h, x, 17, 3.2, 0);
    h.objet(x + 13 * U, 1.6);
    return { l: 24, g: 0 };
  } },
  { nom: "Gros bloc", f(h, x) { // un gros bloc (2 × 2) tombe dans le vide par une fente : sauter dessus au bon moment pour atteindre
    // la plateforme haute avec l'objet ; sinon on saute la fente et on continue en bas
    FENTES(h, x, 0, 28, [[10, 12]]); PL(h, x, 1, 12, 5.2);
    T(h, x, 10, 5.2, VIDE, 2, 2, GB); D(h, x, 13, 20, HGB); h.objet(x + 18.5 * U, HGB + 0.6);
    return { l: 28, g: 0 };
  } },
  { nom: "Pont de rochers", f(h, x) { // un trou : les rochers tombent dedans et forment un pont pour traverser
    S(h, x, 0, 6, 0); S(h, x, 6, 16, -1); S(h, x, 16, 22, 0); PL(h, x, 4, 18, 5);
    [7, 10, 13].forEach((i) => T(h, x, i, 5, -1));
    P(h, x, 8.5, -1); P(h, x, 11.5, -1); P(h, x, 14.5, -1);
    return { l: 22, g: 0 };
  } },
  { nom: "Escalier qui tombe", f(h, x) { // des blocs de plus en plus hauts tombent dans le vide par des fentes : monter dessus pendant leur
    // chute pour atteindre la plateforme et l'objet ; sinon on continue en bas (piques)
    FENTES(h, x, 0, 28, [[7, 8], [9, 10], [11, 12]]); PL(h, x, 1, 18, 6.5);
    T(h, x, 7, 6.5, VIDE, 1, 1, ESC); T(h, x, 9, 6.5, VIDE, 1, 2, ESC); T(h, x, 11, 6.5, VIDE, 1, 3, ESC);
    D(h, x, 12, 18, HESC); h.objet(x + 17 * U, HESC + 0.6);
    return { l: 28, g: 0 };
  } },
  { nom: "Corniche", f(h, x) { // en haut, des dalles fragiles avec l'objet ; en bas, des rochers tombent
    S(h, x, 0, 26, 0); PL(h, x, 3, 22, 6);
    D(h, x, 4, 6, 1.4); h.fragile(x + 6 * U, 2.8, 10); h.objet(x + 13 * U, 3.4);
    [9, 14, 19].forEach((i) => T(h, x, i, 6, 0));
    return { l: 26, g: 0 };
  } },
  { nom: "Fuite", f(h, x) { // un tapis rapide : les rochers tombent pile devant toi, il faut sauter au dernier moment
    S(h, x, 0, 26, 0); PL(h, x, 3, 23, 5); h.tapis(x + 3 * U, x + 22 * U, 0, 1);
    [8, 13, 18].forEach((i) => T(h, x, i, 5, 0));
    h.objet(x + 15.5 * U, 2);
    return { l: 26, g: 0 };
  } },
];
