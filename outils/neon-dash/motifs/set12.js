// Set 12 — ÉBOULEMENT (PROPOSITIONS, pas encore dans le jeu) : des blocs se détachent du plafond juste avant le joueur et tombent.
// 1 : la situation hors set « éboulement » ; 2 à 10 : nouvelles.
const U = 30;
const S = (h, x, a, b, g) => h.sol(x + a * U, x + b * U, g);
const D = (h, x, a, b, g) => h.dalle(x + a * U, x + b * U, g);
const P = (h, x, i, g) => h.pique(x + i * U, g);
const T = (h, x, i, gHaut, gFin, w, ht) => h.tombant(x + i * U, gHaut, gFin, w, ht);          // bloc qui tombe
const PL = (h, x, a, b, gBas) => h.pilierHaut(x + a * U, gBas, b - a);                    // plafond
module.exports = [
  { nom: "Éboulement", f(h, x) { // (hors set) des cubes se détachent du plafond juste avant qu'on arrive : on saute par-dessus
    S(h, x, 0, 18, 0); PL(h, x, 2, 16, 5);
    [5, 10, 14].forEach((i) => T(h, x, i, 5, 0));
    return { l: 18, g: 0 };
  } },
  { nom: "Pyramides qui tombent", f(h, x) { // au-dessus d'une fosse à piques, des blocs tombent et forment deux pyramides de boîtes :
    // une petite puis une grande ; l'objet est au sommet de la grande
    S(h, x, 0, 5, 0); S(h, x, 5, 24, -1); S(h, x, 24, 29, 0); PL(h, x, 4, 25, 6);
    [5.5, 11, 19.5, 22.5].forEach((i) => P(h, x, i, -1));
    [[7, 2], [8, 3], [9, 2]].forEach(([i, n]) => T(h, x, i, 6, -1, 1, n));                       // petite pyramide
    [[13, 2], [14, 3], [15, 4], [16, 3], [17, 2]].forEach(([i, n]) => T(h, x, i, 6, -1, 1, n));   // grande pyramide
    h.objet(x + 15.5 * U, 3.7);
    return { l: 29, g: 0 };
  } },
  { nom: "Pont qui s'effondre", f(h, x) { // un pont fragile au-dessus d'un trou, des rochers tombent dessus : ne pas traîner
    S(h, x, 0, 4, 0); h.fragile(x + 4 * U, 0, 12); S(h, x, 16, 22, 0); PL(h, x, 3, 17, 5);
    [7, 12].forEach((i) => T(h, x, i, 5, 0));
    h.objet(x + 10 * U, 1.8);
    return { l: 22, g: 0 };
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
  { nom: "Gros bloc", f(h, x) { // un gros bloc (2 × 2) tombe : on monte dessus pour atteindre une plateforme haute avec l'objet
    S(h, x, 0, 26, 0); PL(h, x, 3, 12, 6);
    T(h, x, 8, 6, 0, 2, 2); D(h, x, 12, 17, 3.6); h.objet(x + 16 * U, 4.2);
    return { l: 26, g: 0 };
  } },
  { nom: "Pont de rochers", f(h, x) { // un trou : les rochers tombent dedans et forment un pont pour traverser
    S(h, x, 0, 6, 0); S(h, x, 6, 16, -1); S(h, x, 16, 22, 0); PL(h, x, 4, 18, 5);
    [7, 10, 13].forEach((i) => T(h, x, i, 5, -1));
    P(h, x, 8.5, -1); P(h, x, 11.5, -1); P(h, x, 14.5, -1);
    return { l: 22, g: 0 };
  } },
  { nom: "Escalier qui tombe", f(h, x) { // des blocs tombent les uns après les autres et forment un escalier pour monter
    S(h, x, 0, 28, 0); PL(h, x, 3, 18, 6.5);
    T(h, x, 7, 6.5, 0); T(h, x, 9, 6.5, 0, 1, 2); T(h, x, 11, 6.5, 0, 1, 3);
    D(h, x, 12, 18, 3); h.objet(x + 17 * U, 3.6); P(h, x, 14, 0); P(h, x, 16, 0);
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
