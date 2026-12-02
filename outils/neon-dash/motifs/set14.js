// Set 14 — ASCENSEURS (PROPOSITIONS, pas encore dans le jeu) : plateformes qui montent et descendent (h.mobile).
// 1 : la situation hors set « ascenseurs » ; 2 à 10 : nouvelles.
const U = 30;
const S = (h, x, a, b, g) => h.sol(x + a * U, x + b * U, g);
const P = (h, x, i, g) => h.pique(x + i * U, g);
const A = (h, x, a, g, w, amp, per, ph) => h.mobile(x + a * U, g, w, amp, per, ph); // ascenseur : centre au niveau g, monte et descend de ±amp
module.exports = [
  { nom: "Ascenseurs", f(h, x) { // (hors set) trois plateformes qui montent et descendent au-dessus du vide
    S(h, x, 0, 2, 0); A(h, x, 3.5, 0.5, 3, 1.5, 2.4, 0); A(h, x, 8, 0.5, 3, 1.5, 2.6, 2); A(h, x, 12.5, 0.5, 3, 1.5, 2.2, 4); S(h, x, 17, 20, 0);
    return { l: 20, g: 0 };
  } },
  { nom: "Monte-charge", f(h, x) { // un grand ascenseur monte jusqu'à une corniche avec l'objet ; sinon on reste en bas, avec des piques
    S(h, x, 0, 26, 0); A(h, x, 4, 1.8, 3, 1.6, 3, 0); h.dalle(x + 8 * U, x + 16 * U, 4.2); h.objet(x + 13 * U, 5); [10, 14, 18].forEach((i) => P(h, x, i, 0));
    return { l: 26, g: 0 };
  } },
  { nom: "Montée en ascenseurs", f(h, x) { // des ascenseurs de plus en plus hauts : on monte jusqu'à un sol plus haut
    S(h, x, 0, 3, 0); A(h, x, 4, 0.8, 3, 1, 2.4, 0); A(h, x, 9, 2, 3, 1, 2.4, 2); A(h, x, 14, 3.2, 3, 1, 2.4, 4); S(h, x, 19, 23, 3);
    h.objet(x + 15.5 * U, 5.4);
    return { l: 23, g: 3 };
  } },
  { nom: "Plafond à piques", f(h, x) { // un plafond hérissé de piques au-dessus des ascenseurs : sauter avant d'y être écrasé
    S(h, x, 0, 2, 0); h.pilierHaut(x + 2 * U, 4.2, 16); for (let i = 3; i < 17; i += 2) h.piqueHaut(x + i * U, 4.2);
    A(h, x, 3, 1, 3, 1.4, 2.4, 0); A(h, x, 8, 1, 3, 1.4, 2.4, 2.1); A(h, x, 13, 1, 3, 1.4, 2.4, 4.2); S(h, x, 18, 21, 0);
    return { l: 21, g: 0 };
  } },
  { nom: "Contretemps", f(h, x) { // deux ascenseurs côte à côte, l'un monte quand l'autre descend : passer de l'un à l'autre pour atteindre l'objet
    S(h, x, 0, 3, 0); A(h, x, 4, 1.5, 3, 1.5, 2.6, 0); A(h, x, 8, 1.5, 3, 1.5, 2.6, Math.PI); A(h, x, 12, 1.5, 3, 1.5, 2.6, 0); h.objet(x + 13.5 * U, 4.6); S(h, x, 17, 20, 0);
    return { l: 20, g: 0 };
  } },
  { nom: "Bulle en haut", f(h, x) { // en haut de sa course, l'ascenseur amène près d'une bulle : rebond vers l'objet très haut
    S(h, x, 0, 3, 0); A(h, x, 4, 1.2, 3, 1.4, 2.6, 0); h.bulle(x + 9 * U, 3.6); h.objet(x + 11 * U, 6); A(h, x, 11, 0.8, 3, 1, 2.2, 1); S(h, x, 16, 20, 0);
    return { l: 20, g: 0 };
  } },
  { nom: "Ascenseurs rapides", f(h, x) { // petits ascenseurs qui montent et descendent vite, au-dessus du vide
    S(h, x, 0, 2, 0); [3, 6.5, 10, 13.5].forEach((a, k) => A(h, x, a, 0.6, 2, 1.2, 1.3, k * 1.6)); h.objet(x + 11 * U, 3.4); S(h, x, 17, 20, 0);
    return { l: 20, g: 0 };
  } },
  { nom: "Ascenseur et scie", f(h, x) { // une scie va et vient au-dessus de l'ascenseur : monter quand elle est loin
    S(h, x, 0, 3, 0); A(h, x, 4, 1, 4, 1.4, 2.6, 0); h.scieH(x + 6 * U, 3.6, 2, 1.8, 0, 10); A(h, x, 10, 1, 3, 1, 2.2, 2); h.objet(x + 6 * U, 4.6); S(h, x, 15, 19, 0);
    return { l: 19, g: 0 };
  } },
  { nom: "Ascenseur laser", f(h, x) { // un laser horizontal clignote à mi-hauteur : traverser sur l'ascenseur quand il est éteint
    S(h, x, 0, 3, 0); A(h, x, 4, 1, 3, 1.4, 2.4, 0); A(h, x, 9, 1, 3, 1.4, 2.4, 2); h.laserH(x + 3 * U, x + 14 * U, 2.2, 1.6, 0); S(h, x, 14, 18, 0); h.objet(x + 10.5 * U, 3.6);
    return { l: 18, g: 0 };
  } },
  { nom: "Deux étages", f(h, x) { // en bas, le sol avec des piques ; en haut, une file d'ascenseurs qui mène à l'objet
    S(h, x, 0, 26, 0); [8, 13, 18].forEach((i) => P(h, x, i, 0)); A(h, x, 3, 1.6, 3, 1, 2.4, 0); A(h, x, 8, 3, 3, 1, 2.4, 2); A(h, x, 13, 3.4, 3, 1, 2.4, 4); A(h, x, 18, 3, 3, 1, 2.4, 0.5);
    h.objet(x + 21.5 * U, 4.6);
    return { l: 26, g: 0 };
  } },
];
