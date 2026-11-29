// Set 8 — bulles au-dessus du vide (pas de plateforme ni d'escalier)
const U = 30;
const place = (h, x, v, slots) => { if (v >= 0) { const [c, g] = slots[v]; h.objet(x + c * U, g + 0.5); } };
const bulles = (h, x, l) => l.forEach(([c, g]) => h.bulle(x + c * U, g));
module.exports = [
  { nom: "Pont de bulles", f(h, x) {
    h.sol(x, x + 2 * U, 0);
    bulles(h, x, [[5, 2.6], [9.5, 2.6], [14, 2.6]]);
    h.objet(x + 9.5 * U, 3.8);
    h.sol(x + 18.5 * U, x + 22.5 * U, 0);
    return { l: 22.5, g: 0 };
  } },
  { nom: "Montée", f(h, x) {
    h.sol(x, x + 2 * U, 0);
    bulles(h, x, [[5, 2.2], [9, 3.2], [13, 4.2], [17, 5.2]]);
    h.objet(x + 19.5 * U, 6.4);
    h.sol(x + 25 * U, x + 29 * U, 0);
    return { l: 29, g: 0 };
  } },
  { nom: "Plafond de scies", f(h, x) {
    h.sol(x, x + 2 * U, 0);
    bulles(h, x, [[6, 2.4], [11, 2.4], [16, 2.4]]);
    h.scie(x + 8.5 * U, 5.2, 0.15, 2); h.scie(x + 13.5 * U, 5.2, 0.15, 2, 3.14);
    h.objet(x + 13.5 * U, 3.6);
    h.sol(x + 21 * U, x + 25 * U, 0);
    return { l: 25, g: 0 };
  } },
  { nom: "Zigzag", f(h, x) {
    h.sol(x, x + 2 * U, 0);
    bulles(h, x, [[5, 1.8], [9, 3.8], [13, 1.8]]);
    h.objet(x + 7 * U, 3.4);
    h.sol(x + 17 * U, x + 21 * U, 0);
    return { l: 21, g: 0 };
  } },
  { nom: "Scies battantes", f(h, x) {
    h.sol(x, x + 2 * U, 0);
    bulles(h, x, [[5, 2.6], [10, 2.6], [15, 2.6]]);
    h.scieSync(x + 7.5 * U, 2.6, 1.4, 1.6, 0, 7); h.scieSync(x + 12.5 * U, 2.6, 1.4, 1.6, 0, 7);
    h.objet(x + 10 * U, 4);
    h.sol(x + 20 * U, x + 24 * U, 0);
    return { l: 24, g: 0 };
  } },
  { nom: "Deux chemins", emplacements: 3, f(h, x, g, v) {
    h.sol(x, x + 23 * U, 0);
    [6, 9.5, 13, 16.5].forEach((c) => h.pique(x + c * U, 0));
    bulles(h, x, [[5, 3.6], [9.5, 4.6], [14, 4.6]]);
    place(h, x, v, [[11.2, 0], [11.8, 5.6], [20, 0]]);
    return { l: 23, g: 0 };
  } },
  { nom: "Yo-yo", f(h, x) {
    h.sol(x, x + 2 * U, 0);
    bulles(h, x, [[5, 3], [10, 0.8], [15, 3.4]]);
    h.objet(x + 12.5 * U, 3.4);
    h.sol(x + 20 * U, x + 24 * U, 0);
    return { l: 24, g: 0 };
  } },
  { nom: "Saut de foi", f(h, x) {
    h.sol(x, x + 2 * U, 0);
    bulles(h, x, [[5, 2.4], [13, 2.4]]);
    h.scie(x + 9 * U, 1.2, 0.2, 2);
    h.objet(x + 9 * U, 4.4);
    h.sol(x + 18 * U, x + 22 * U, 0);
    return { l: 22, g: 0 };
  } },
  { nom: "Tapis de piques", f(h, x) {
    h.sol(x, x + 22 * U, 0);
    for (let c = 5; c <= 17; c++) h.pique(x + c * U, 0);
    bulles(h, x, [[6.5, 2.4], [10.5, 3], [14.5, 2.4]]);
    h.objet(x + 12.5 * U, 4.2);
    return { l: 22, g: 0 };
  } },
  { nom: "Grand huit", f(h, x) {
    h.sol(x, x + 2 * U, 0);
    bulles(h, x, [[4.5, 2], [8, 3.4], [11.5, 4.6], [17, 3.4], [20.5, 2]]);
    h.scieSync(x + 14.25 * U, 6.6, 0.6, 1.6, 0, 8);
    h.objet(x + 14.25 * U, 5);
    h.sol(x + 25 * U, x + 29 * U, 0);
    return { l: 29, g: 0 };
  } },
];
