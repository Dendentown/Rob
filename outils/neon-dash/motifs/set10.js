// Set 10 — ZONES SOMBRES (PROPOSITIONS, pas encore dans le jeu) : seul un halo autour du cube éclaire.
// 1 à 3 : les trois situations sombres actuelles (hors sets) ; 4 à 10 : nouvelles.
const U = 30;
const S = (h, x, a, b, g) => h.sol(x + a * U, x + b * U, g);
const P = (h, x, i, g) => h.pique(x + i * U, g), PH = (h, x, i, g) => h.piqueHaut(x + i * U, g);
const B = (h, x, i, n, w, g0) => h.pilier(x + i * U, g0 || 0, n, w || 1); // bloc posé (dessus à g0 + n)
const N = (h, x, a, b) => h.sombre(x + a * U, x + b * U);
module.exports = [
  { nom: "Sombre", f(h, x) {
    S(h, x, 0, 21, 0); N(h, x, 2, 20);
    P(h, x, 5, 0); P(h, x, 9, 0); P(h, x, 10, 0); B(h, x, 13, 1); P(h, x, 17, 0);
    h.bulle(x + 15.2 * U, 2.8); h.dalle(x + 16.5 * U, x + 20.5 * U, 4.2); h.objet(x + 18.5 * U, 5);
    return { l: 21, g: 0 };
  } },
  { nom: "Couloir sombre", f(h, x) {
    S(h, x, 0, 22, 0); N(h, x, 2, 20); h.pilierHaut(x + 4 * U, 3.4, 14);
    P(h, x, 7, 0); PH(h, x, 11, 3.4); P(h, x, 14, 0);
    h.bulle(x + 18.5 * U, 1.8); h.objet(x + 18.5 * U, 3.2);
    return { l: 22, g: 0 };
  } },
  { nom: "Sombre secret", f(h, x) {
    N(h, x, 1, 27); S(h, x, 0, 11, 0);
    B(h, x, 4, 1); P(h, x, 7, 0); B(h, x, 10, 1.5);
    S(h, x, 11, 20, -2.4); B(h, x, 12.3, 2.5, 1, -1); B(h, x, 13.3, 1, 5.7, -1); B(h, x, 16, 1);
    h.objet(x + 17 * U, -1.6); S(h, x, 20, 22, -1.2); S(h, x, 22, 28, 0); P(h, x, 25.5, 0);
    return { l: 28, g: 0 };
  } },
  { nom: "Escalier noir", f(h, x) { // on monte des marches dans le noir, un pique caché sur une marche
    S(h, x, 0, 4, 0); N(h, x, 3, 21);
    S(h, x, 4, 7, 1); S(h, x, 7, 10, 2); S(h, x, 10, 13, 3); S(h, x, 13, 16, 2); S(h, x, 16, 19, 1); S(h, x, 19, 23, 0);
    P(h, x, 11.5, 3); P(h, x, 17.5, 1); h.objet(x + 8.5 * U, 3.5);
    return { l: 23, g: 0 };
  } },
  { nom: "Bulles dans le noir", f(h, x) { // un grand trou dans le noir, des bulles pour le traverser
    S(h, x, 0, 4, 0); N(h, x, 3, 21);
    h.bulle(x + 7 * U, 1.8); h.bulle(x + 11 * U, 2.6); h.bulle(x + 15 * U, 1.8); h.objet(x + 11 * U, 4);
    S(h, x, 19, 23, 0);
    return { l: 23, g: 0 };
  } },
  { nom: "Tapis noir", f(h, x) { // un tapis rapide plonge dans le noir, piques espacés
    S(h, x, 0, 24, 0); N(h, x, 4, 22);
    h.tapis(x + 3 * U, x + 21 * U, 0, 1); P(h, x, 8, 0); P(h, x, 13, 0); P(h, x, 18, 0);
    h.objet(x + 15.5 * U, 2.4);
    return { l: 24, g: 0 };
  } },
  { nom: "Plafond noir", f(h, x) { // plafond bas dans le noir, avec des trous vers le haut : l'objet est caché dans l'un d'eux
    S(h, x, 0, 24, 0); N(h, x, 2, 22);
    h.pilierHaut(x + 4 * U, 2.4, 3); h.pilierHaut(x + 12 * U, 2.4, 2); h.pilierHaut(x + 18.5 * U, 2.4, 2.5);
    P(h, x, 9.5, 0); P(h, x, 16, 0); h.objet(x + 9.5 * U, 2.5); // piques sous les trous du plafond ; l'objet dans un trou
    return { l: 24, g: 0 };
  } },
  { nom: "Scies noires", f(h, x) { // des scies qui montent et descendent dans le noir
    S(h, x, 0, 24, 0); N(h, x, 2, 22);
    h.scie(x + 7 * U, 1.6, 1, 1.6, 0); h.scie(x + 12 * U, 1.6, 1, 1.6, 1.5); h.scie(x + 17 * U, 1.6, 1, 1.6, 3);
    h.objet(x + 14.5 * U, 0.6);
    return { l: 24, g: 0 };
  } },
  { nom: "Trous noirs", f(h, x) { // petits trous dans le noir : on ne les voit qu'au dernier moment
    S(h, x, 0, 6, 0); N(h, x, 3, 23);
    S(h, x, 8, 11, 0); S(h, x, 13, 15, 0); S(h, x, 17.5, 20, 0); S(h, x, 22, 26, 0);
    h.objet(x + 16.2 * U, 1.8);
    return { l: 26, g: 0 };
  } },
  { nom: "Piliers noirs", f(h, x) { // piliers en bas et en haut en alternance ; sous ceux du haut, une stalactite qui tombe après le premier
    S(h, x, 0, 30, 0); N(h, x, 2, 28);
    B(h, x, 5, 1.2); B(h, x, 14, 1.2); B(h, x, 23, 1.2);
    h.pilierHaut(x + 9.5 * U, 3.8, 1); h.pilierHaut(x + 18.5 * U, 3.8, 1);
    h.stalactite(x + 9.5 * U, 3.8, 0); h.stalactite(x + 18.5 * U, 3.8, 0);
    h.objet(x + 16.5 * U, 1.2);
    return { l: 30, g: 0 };
  } },
];
