// Set 3 — escaliers et plateformes (blocs depuis le début du motif, sol au niveau 0)
const U = 30;
const esc = (h, x, c0, hauts, w) => hauts.forEach((n, i) => h.pilier(x + (c0 + i * (w || 2)) * U, 0, n, w || 2));
module.exports = [
  { nom: "Escalier", f(h, x) {
    h.sol(x, x + 22 * U, 0);
    esc(h, x, 2, [1, 2, 3], 3);
    [12, 13, 14, 15, 16].forEach((c) => h.pique(x + c * U, 0));
    return { l: 22, g: 0 };
  } },
  { nom: "Escalier à trous", f(h, x) {
    h.sol(x, x + 2 * U, 0);
    [[4, 1], [8, 2], [12, 3], [16, 2]].forEach(([c, n]) => h.pilier(x + c * U, 0, n, 2));
    h.sol(x + 20 * U, x + 23 * U, 0);
    return { l: 23, g: 0 };
  } },
  { nom: "Descente", f(h, x) {
    h.sol(x, x + 20 * U, 0);
    esc(h, x, 1, [2, 3, 2, 1]);
    [9, 10, 11].forEach((c) => h.pique(x + c * U, 0));
    return { l: 20, g: 0 };
  } },
  { nom: "Mezzanine", f(h, x) {
    h.sol(x, x + 24 * U, 0);
    esc(h, x, 2, [1, 2]);
    h.dalle(x + 7 * U, x + 19 * U, 3);
    h.pique(x + 12.5 * U, 3);
    [8, 10, 12, 14, 16].forEach((c) => h.pique(x + c * U, 0));
    return { l: 24, g: 0 };
  } },
  { nom: "Zigzag", f(h, x) {
    h.sol(x, x + 2 * U, 0);
    [[3.5, 2], [9, 1], [14.5, 2]].forEach(([c, g]) => h.dalle(x + c * U, x + (c + 3) * U, g));
    h.sol(x + 20 * U, x + 23 * U, 0);
    return { l: 23, g: 0 };
  } },
  { nom: "Échelle", f(h, x) {
    h.sol(x, x + 2 * U, 0);
    h.dalle(x + 3.5 * U, x + 7 * U, 1);
    h.dalle(x + 9 * U, x + 14 * U, 2.2); h.pique(x + 11 * U, 2.2);
    h.bulle(x + 16 * U, 4);
    h.dalle(x + 18 * U, x + 22 * U, 4.6); h.objet(x + 21 * U, 5.6);
    h.sol(x + 22 * U, x + 30 * U, 0);
    [23, 24, 25, 26].forEach((c) => h.pique(x + c * U, 0));
    return { l: 30, g: 0 };
  } },
  { nom: "Balcon", f(h, x) {
    h.sol(x, x + 10 * U, 0);
    esc(h, x, 1, [1, 2, 3], 3);
    h.objet(x + 13 * U, 5);
    h.dalle(x + 15 * U, x + 19 * U, 1);
    h.sol(x + 20 * U, x + 23 * U, 0);
    return { l: 23, g: 0 };
  } },
  { nom: "Deux étages", f(h, x) {
    h.sol(x, x + 26 * U, 0);
    h.pilier(x + 2 * U, 0, 1, 2);
    h.dalle(x + 5 * U, x + 15 * U, 3);
    h.bulle(x + 17 * U, 4.2); h.bulle(x + 20 * U, 4.8);
    h.objet(x + 22.5 * U, 5.4);
    // voie basse : piques en rythme court · court · long
    [7, 10, 15].forEach((c) => h.pique(x + c * U, 0));
    return { l: 26, g: 0 };
  } },
  { nom: "Escalier-pont", f(h, x) {
    h.sol(x, x + 26 * U, 0);
    esc(h, x, 1, [1, 2, 3]);
    h.bulle(x + 10 * U, 4.6);
    h.objet(x + 12.5 * U, 5.6);
    h.dalle(x + 14 * U, x + 21 * U, 3.6);
    [10, 13, 16, 19].forEach((c) => h.pique(x + c * U, 0));
    return { l: 26, g: 0 };
  } },
  { nom: "Remparts", f(h, x) {
    h.sol(x, x + 26 * U, 0);
    h.pilier(x + 2 * U, 0, 2, 2);
    [[6, 9], [12, 15], [18, 21]].forEach(([a, b]) => h.dalle(x + a * U, x + b * U, 2.6));
    for (let c = 5; c <= 21; c++) h.pique(x + c * U, 0);
    return { l: 26, g: 0 };
  } },
];
