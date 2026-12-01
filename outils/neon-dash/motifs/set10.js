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
    h.bulle(x + 18.5 * U, 1.8); h.objet(x + 20.5 * U, 5.2); // objet haut à droite : saut + bulle
    return { l: 22, g: 0 };
  } },
  { nom: "Sombre secret", f(h, x) { // un escalier descend au souterrain (objet) ; dessus, sur la dalle, un tapis rapide pour ceux qui passent par le haut
    N(h, x, 1, 31); S(h, x, 0, 8, 0);
    B(h, x, 3, 1); P(h, x, 6, 0);
    S(h, x, 8, 9.5, -0.8); S(h, x, 9.5, 11, -1.6); S(h, x, 11, 25, -2.4);   // escalier qui descend, puis le fond du souterrain
    B(h, x, 12.5, 1, 10.5, -1);                                              // dalle au-dessus du souterrain (dessus au niveau 0)
    h.tapis(x + 15 * U, x + 22.5 * U, 0, 1);                                 // tapis rapide en haut, un peu plus loin
    h.objet(x + 19 * U, -1.9);
    S(h, x, 25, 27, -1.2); S(h, x, 27, 32, 0); P(h, x, 29.5, 0);
    return { l: 32, g: 0 };
  } },
  { nom: "Escalier noir", f(h, x) { // marches dans le noir ; en redescendant, un trou vide : l'objet est dedans contre la paroi de droite, et juste en dessous une bulle
    // qui permet de ressauter jusqu'au bord (sans elle, on ne ressort pas)
    S(h, x, 0, 4, 0); N(h, x, 3, 25);
    S(h, x, 4, 7, 1); S(h, x, 7, 10, 2); S(h, x, 10, 13, 3); S(h, x, 13, 16, 2);
    S(h, x, 16, 16.5, 1); S(h, x, 19.5, 22, 1.6);   // trou vide (16,5 → 19,5) : S(h, x, 22, 26, 0); // bord de sortie plus haut : sans la bulle on ne ressort pas
    P(h, x, 11.5, 3); h.objet(x + 19 * U, 0.6); h.bulle(x + 19 * U, -0.3); // objet et bulle collés à la paroi de droite
    return { l: 26, g: 0 };
  } },
  { nom: "Bulles dans le noir", f(h, x) { // un grand trou dans le noir : il faut les 3 bulles pour en sortir (la 3e plus loin)
    S(h, x, 0, 4, 0); N(h, x, 3, 24);
    h.bulle(x + 7 * U, 1.8); h.bulle(x + 11 * U, 2.6); h.bulle(x + 16.5 * U, 2.2); h.objet(x + 11 * U, 4);
    S(h, x, 21, 25, 0);
    return { l: 25, g: 0 };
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
  { nom: "Scies noires", f(h, x) { // trois scies espacées qui montent et descendent ; près de la 3e, une marche haute → bulle → objet en haut
    S(h, x, 0, 32, 0); N(h, x, 2, 30);
    h.scie(x + 7 * U, 1.6, 1, 1.6, 0); h.scie(x + 14 * U, 1.6, 1, 1.6, 1.5); h.scie(x + 22 * U, 1.6, 1, 1.6, 3);
    h.dalle(x + 18 * U, x + 19.5 * U, 2.2); h.bulle(x + 22 * U, 4.2); h.objet(x + 25 * U, 5.6);
    return { l: 32, g: 0 };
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
