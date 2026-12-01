// Set 6 — plateformes sur 3 niveaux (bas A, milieu B, haut C)
// Motifs à choix : plateformes traversables par le bas, 2 objets au hasard parmi 3 emplacements
// (variante k = on ne place que l'emplacement k, pour vérifier qu'il est atteignable ; -1 = aucun)
const U = 30, A = 1, B = 3.7, C = 6.5;
const a = 1.2, b = 2.6, c = 4.0; // niveaux des motifs SANS choix (plateformes pleines)
const T = (h, x, a, b, g) => h.traverse(x + a * U, x + b * U, g);
const D = (h, x, a, b, g) => h.dalle(x + a * U, x + b * U, g);
let PH = 0; // phase du pendule de « Trois couloirs » (réglée par balayage)
const place = (h, x, v, slots) => { if (v >= 0) { const [c, g] = slots[v]; h.objet(x + c * U, g + 0.5); } };
module.exports = [
].concat([
  { nom: "Étagère", emplacements: 3, f(h, x, g, v) {
    h.sol(x, x + 3 * U, 0);
    T(h, x, 4, 20, A); T(h, x, 6, 20, B); T(h, x, 8, 20, C);
    h.pique(x + 11 * U, A); h.pique(x + 12 * U, A); h.pique(x + 15 * U, B);
    place(h, x, v, [[17.5, A], [11, B], [14, C]]);
    h.sol(x + 22 * U, x + 26 * U, 0);
    return { l: 26, g: 0 };
  } },
  { nom: "Cascade", f(h, x) {
    h.sol(x, x + 2 * U, 0);
    h.bulle(x + 4 * U, 3);
    D(h, x, 6, 14, c); D(h, x, 13, 20, b); D(h, x, 19, 26, a);
    h.pique(x + 11 * U, c); h.pique(x + 17 * U, b); h.pique(x + 23 * U, a);
    h.sol(x + 28 * U, x + 31 * U, 0);
    return { l: 31, g: 0 };
  } },
  { nom: "Aiguillage", emplacements: 3, f(h, x, g, v) {
    h.sol(x, x + 2 * U, 0);
    T(h, x, 2, 7, A); T(h, x, 9, 14, B);   // au bout : sauter vers le haut ou se laisser tomber
    T(h, x, 14.5, 22, C); T(h, x, 14.5, 25, A);
    h.pique(x + 18 * U, A);
    place(h, x, v, [[11, B], [20, C], [22.5, A]]);
    h.sol(x + 27 * U, x + 31 * U, 0);
    return { l: 31, g: 0 };
  } },
  { nom: "Mille-feuille", emplacements: 3, f(h, x, g, v) {
    h.sol(x, x + 2 * U, 0);
    T(h, x, 3, 24, A); T(h, x, 3, 24, C);
    T(h, x, 7, 9, B); T(h, x, 12.5, 14.5, B);
    [10, 11, 17].forEach((c) => h.pique(x + c * U, A));
    h.pique(x + 21 * U, C);
    place(h, x, v, [[15, A], [13.5, B], [18.5, C]]);
    h.sol(x + 26 * U, x + 30 * U, 0);
    return { l: 30, g: 0 };
  } },
  { nom: "Montée sous plafonds", f(h, x) { // 2 fois : saut → bulle sous le plafond → longue marche → petit saut sur le pilier suivant (+2,2)
    const P = (a, b, g) => h.sol(x + a * U, x + b * U, g); // piliers comme le sol (jusqu'en bas)
    h.sol(x, x + 7 * U, 0);
    let a = 7, g = 0;
    for (let k = 0; k < 2; k++) {
      h.pilierHaut(x + (a + 0.5) * U, g + 2.7, 5); // plafond au-dessus de la bulle et de la marche
      h.bulle(x + (a + 2.5) * U, g + 0.4);
      P(a + 3.5, a + 7.5, g + 0.6);               // marche (obligatoire)
      g += 2.2; P(a + 8.5, a + 12.5, g);          // pilier suivant, après la fin du plafond
      a += 12.5;
    }
    h.objet(x + (a - 1) * U, g + 0.5);
    h.sol(x + (a + 2) * U, x + (a + 6) * U, 0);
    return { l: a + 6, g: 0 };
  } },
  { nom: "Trois couloirs", emplacements: 3, f(h, x, g, v) {
    h.sol(x, x + 33 * U, 0);
    T(h, x, 2, 16, A); T(h, x, 4.5, 16, B); T(h, x, 7.5, 16, C);
    T(h, x, 19, 27, A); T(h, x, 19, 27, B); T(h, x, 19, 27, C);
    [17, 18].forEach((c) => h.pique(x + c * U, 0));
    h.pique(x + 23 * U, A);
    h.penduleSync(x + 17.5 * U, 9.8, 4.8, 0.6, 2.2, PH, 8);
    place(h, x, v, [[20.5, A], [22.5, B], [22, C]]);
    return { l: 33, g: 0 };
  } },
  { nom: "Tisserand", emplacements: 3, f(h, x, g, v) {
    h.sol(x, x + 2 * U, 0);
    T(h, x, 3, 8, A); T(h, x, 10, 17, B); T(h, x, 12, 17, C);
    [13, 14, 15].forEach((c) => h.pique(x + c * U, B));
    T(h, x, 16, 24, A); T(h, x, 23, 28, B);
    place(h, x, v, [[15, C], [20, A], [26.5, B]]);
    h.sol(x + 30 * U, x + 33 * U, 0);
    return { l: 33, g: 0 };
  } },
  { nom: "Catapulte", emplacements: 3, f(h, x, g, v) {
    h.sol(x, x + 12 * U, 0);
    h.tremplin(x + 3 * U, 0);
    T(h, x, 6, 21, C); T(h, x, 13, 24, A);
    h.pique(x + 16 * U, A); h.pique(x + 19 * U, A);
    T(h, x, 26, 29, B);
    place(h, x, v, [[15, C], [21.5, A], [27.5, B]]);
    h.sol(x + 31 * U, x + 35 * U, 0);
    return { l: 35, g: 0 };
  } },
  { nom: "Arche", f(h, x) {
    h.sol(x, x + 2 * U, 0);
    [[3, a], [8, b], [13, c], [18, b], [23, a]].forEach(([c, g]) => D(h, x, c, c + 3, g));
    h.objet(x + 14.5 * U, c + 1.5);
    h.sol(x + 28 * U, x + 31 * U, 0);
    return { l: 31, g: 0 };
  } },
  { nom: "Perchoir", f(h, x) {
    h.sol(x, x + 2 * U, 0);
    D(h, x, 3, 7, a); D(h, x, 10, 11.5, b); D(h, x, 15, 19, c);
    h.objet(x + 13 * U, c);
    h.sol(x + 21 * U, x + 25 * U, 0);
    return { l: 25, g: 0 };
  } },
]);
module.exports.reglerPH = (p) => { PH = p; };
