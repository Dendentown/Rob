// Set 16 — MURS À REBOND (PROPOSITIONS, pas encore dans le jeu) : murs verts qu'on escalade en rebondissant dessus
// (collé contre en l'air, garder appuyé : on remonte, jusqu'à 4 rebonds avant de retoucher le sol).
// 1 : la situation hors set « mur-rebond » ; 2 à 10 : nouvelles.
const U = 30;
const S = (h, x, a, b, g) => h.sol(x + a * U, x + b * U, g);
const P = (h, x, i, g) => h.pique(x + i * U, g);
const R = (h, x, a, gb, n, w) => h.rebond(x + a * U, gb, n, w || 2); // mur à rebond en a, posé au niveau gb, haut de n
module.exports = [
  { nom: "Mur-rebond", f(h, x) { // (hors set) un mur trop haut pour un seul saut : on rebondit dessus ; l'objet au-dessus
    S(h, x, 0, 13, 0); R(h, x, 5, 0, 6); h.objet(x + 6 * U, 7.5);
    return { l: 13, g: 0 };
  } },
  { nom: "Fenêtre", f(h, x) { // un mur percé d'une fenêtre où est l'objet : lâcher au bon moment pour passer dedans, sinon on passe par-dessus
    S(h, x, 0, 16, 0); R(h, x, 6, 0, 3, 3); R(h, x, 6, 4.4, 3.6, 3); h.objet(x + 7.5 * U, 3.2);
    return { l: 16, g: 0 };
  } },
  { nom: "Deux murs", f(h, x) { // escalier de deux murs : on escalade le premier, puis le second posé dessus ; l'objet tout en haut
    S(h, x, 0, 4, 0); R(h, x, 4, 0, 4, 3); h.pilier(x + 7 * U, 0, 4, 3); R(h, x, 10, 4, 3.5, 2); S(h, x, 12, 18, 0); h.objet(x + 11 * U, 8.2);
    return { l: 18, g: 0 };
  } },
  { nom: "Au-dessus du vide", f(h, x) { // un trou, et un mur qui sort du vide : sauter, s'y coller et grimper (sans appui, on tombe)
    S(h, x, 0, 4, 0); R(h, x, 7, -3, 7, 2); S(h, x, 9, 15, 0); h.objet(x + 8 * U, 6.4);
    return { l: 15, g: 0 };
  } },
  { nom: "Plafond de piques", f(h, x) { // au-dessus du mur, un plafond de piques : lâcher à temps pour se poser sans s'y piquer
    S(h, x, 0, 16, 0); R(h, x, 6, 0, 4, 4); h.pilierHaut(x + 5 * U, 6.4, 6); [6, 7, 8, 9].forEach((i) => h.piqueHaut(x + i * U, 6.4)); h.objet(x + 8 * U, 4.6);
    return { l: 16, g: 0 };
  } },
  { nom: "Scie sur le mur", f(h, x) { // une scie monte et descend le long du mur : grimper entre ses passages
    S(h, x, 0, 14, 0); R(h, x, 6, 0, 6, 2); h.scie(x + 5.5 * U, 3.5, 2, 2.2, 0); h.objet(x + 7 * U, 7.4);
    return { l: 14, g: 0 };
  } },
  { nom: "Bulle au sommet", f(h, x) { // en haut du mur, un grand trou : sauter du sommet vers la bulle, double saut jusqu'en face ; l'objet au-dessus de la bulle
    S(h, x, 0, 5, 0); R(h, x, 5, 0, 5, 2); h.bulle(x + 10.5 * U, 5.6); h.objet(x + 10.5 * U, 7.8); S(h, x, 15, 20, 2);
    return { l: 20, g: 2 };
  } },
  { nom: "Tremplin et mur", f(h, x) { // le tremplin projette contre un très haut mur : un ou deux rebonds de plus pour passer ; l'objet au sommet
    S(h, x, 0, 16, 0); h.tremplin(x + 3 * U, 0); R(h, x, 6, 0, 8.5, 2); h.objet(x + 7 * U, 9.8);
    return { l: 16, g: 0 };
  } },
  { nom: "Dessous ou dessus", f(h, x) { // un mur suspendu : rester au sol pour passer dessous (piques après), ou grimper dessus pour l'objet
    S(h, x, 0, 18, 0); R(h, x, 6, 1.4, 5.6, 3); P(h, x, 11, 0); P(h, x, 14, 0); h.objet(x + 7.5 * U, 8);
    return { l: 18, g: 0 };
  } },
  { nom: "Murs en zigzag", f(h, x) { // trois murs qui sortent du vide : grimper, se laisser tomber vers le suivant, s'y coller, regrimper
    S(h, x, 0, 3, 0); R(h, x, 5, -3, 6, 2); R(h, x, 10, -3, 8, 2); R(h, x, 15, -3, 7, 2); S(h, x, 19, 23, 0); h.objet(x + 11 * U, 6.4);
    return { l: 23, g: 0 };
  } },
];
