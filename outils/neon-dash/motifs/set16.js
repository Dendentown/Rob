// Set 16 — MURS À REBOND (PROPOSITIONS, pas encore dans le jeu) : murs verts qu'on escalade en rebondissant dessus
// (collé contre en l'air, garder appuyé : on remonte, jusqu'à 4 rebonds avant de retoucher le sol).
// Murs qui montent et descendent : h.mobile(..., { rebond: true, h }) (mur mobile).
// 1 : la situation hors set « mur-rebond » ; 2 à 10 : enchaînements de montées.
const U = 30;
const S = (h, x, a, b, g) => h.sol(x + a * U, x + b * U, g);
const R = (h, x, a, gb, n, w) => h.rebond(x + a * U, gb, n, w || 2); // mur à rebond en a, posé au niveau gb, haut de n
const RM = (h, x, a, gHaut, n, w, amp, per, ph) => h.mobile(x + a * U, gHaut, w || 2, amp, per, ph, { rebond: true, h: n * U }); // mur qui monte et descend (sommet autour de gHaut, ±amp)
module.exports = [
  { nom: "Mur-rebond", f(h, x) { // (hors set) un mur trop haut pour un seul saut : on rebondit dessus ; l'objet au-dessus
    S(h, x, 0, 13, 0); R(h, x, 5, 0, 6); h.objet(x + 6 * U, 7.5);
    return { l: 13, g: 0 };
  } },
  { nom: "Deux murs dans le vide", f(h, x) { // monter le premier, sauter, se coller au second plus haut et le monter
    S(h, x, 0, 3, 0); R(h, x, 5, -3, 6, 1.5); R(h, x, 10, -3, 9, 1.5); S(h, x, 14, 20, 3); h.objet(x + 10.7 * U, 7);
    return { l: 20, g: 3 };
  } },
  { nom: "Escalier de murs", f(h, x) { // trois murs d'affilée, chacun posé sur le précédent : monter, avancer, remonter, remonter ; l'objet tout en haut
    S(h, x, 0, 4, 0); R(h, x, 4, 0, 3, 3); R(h, x, 7, 3, 2.5, 3); R(h, x, 10, 5.5, 2.5, 2); h.objet(x + 11 * U, 8.8); S(h, x, 13, 19, 0);
    return { l: 19, g: 0 };
  } },
  { nom: "Mur qui bouge", f(h, x) { // dans le vide, un mur monte et descend : s'y coller, grimper, sauter de son sommet vers la plateforme
    S(h, x, 0, 3, 0); RM(h, x, 5.5, 2, 9, 2, 1.8, 2.6, 0); S(h, x, 11, 16, 3); h.objet(x + 6.5 * U, 6.2);
    return { l: 16, g: 3 };
  } },
  { nom: "Deux murs qui bougent", f(h, x) { // deux murs mobiles en décalé au-dessus du vide : de l'un à l'autre
    S(h, x, 0, 3, 0); RM(h, x, 5, 2, 9, 1.5, 1.5, 2.4, 0); RM(h, x, 10, 4, 9, 1.5, 1.5, 2.4, Math.PI); S(h, x, 15, 20, 3); h.objet(x + 13 * U, 7.6);
    return { l: 20, g: 3 };
  } },
  { nom: "Mur, bulle, mur", f(h, x) { // monter un petit mur, sauter vers une bulle au-dessus du vide, double saut jusqu'au grand mur d'en face, le monter
    S(h, x, 0, 3, 0); R(h, x, 4, -3, 6, 1.5); h.bulle(x + 8 * U, 3.6); R(h, x, 11, -3, 10, 1.5); S(h, x, 14, 20, 3); h.objet(x + 8 * U, 1.8);
    return { l: 20, g: 3 };
  } },
  { nom: "Grand saut", f(h, x) { // un haut mur, un grand vide, un mur plus bas en face : sauter du sommet, attraper l'objet au milieu, se coller en face
    S(h, x, 0, 3, 0); R(h, x, 4, -3, 10, 1.5); R(h, x, 13, -3, 6, 1.5); S(h, x, 15, 20, 3); h.objet(x + 9.5 * U, 6.5);
    return { l: 20, g: 3 };
  } },
  { nom: "Tour", f(h, x) { // quatre petits murs en escalier dans le vide : monter, sauter, monter, sauter… sans retoucher le sol
    S(h, x, 0, 3, 0); [[5, -3, 4], [9, -3, 6], [13, -3, 8], [17, -3, 10]].forEach(([a, gb, n]) => R(h, x, a, gb, n, 1.5));
    S(h, x, 21, 26, 0); h.objet(x + 18 * U, 8);
    return { l: 26, g: 0 };
  } },
  { nom: "Murs et scie", f(h, x) { // deux murs dans le vide ; entre les deux, une scie monte et descend : sauter au bon moment
    S(h, x, 0, 3, 0); R(h, x, 5, -3, 7, 1.5); h.scie(x + 9 * U, 4, 1.8, 2.2, 0); R(h, x, 11, -3, 8, 1.5); S(h, x, 15, 20, 3); h.objet(x + 9 * U, 7.5);
    return { l: 20, g: 3 };
  } },
  { nom: "Murs en zigzag", f(h, x) { // trois murs qui sortent du vide : grimper, se laisser tomber vers le suivant, s'y coller, regrimper
    S(h, x, 0, 3, 0); R(h, x, 5, -3, 6, 2); R(h, x, 10, -3, 8, 2); R(h, x, 15, -3, 7, 2); S(h, x, 19, 23, 0); h.objet(x + 11 * U, 6.4);
    return { l: 23, g: 0 };
  } },
];
