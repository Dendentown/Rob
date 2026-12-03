// Set 7 — tapis roulants (rapide dir 1 : vitesse ×1,6 ; lent dir -1 : ×0,5)
const U = 30, A = 1, B = 3.7;
const D = (h, x, a, b, g) => h.dalle(x + a * U, x + b * U, g);
const Tr = (h, x, a, b, g) => h.traverse(x + a * U, x + b * U, g);
const tap = (h, x, a, b, g, d) => h.tapis(x + a * U, x + b * U, g, d);
const place = (h, x, v, slots) => { if (v >= 0) { const [c, g] = slots[v]; h.objet(x + c * U, g + 0.5); } };
module.exports = [
  { nom: "Lance-pierre", f(h, x) {
    h.sol(x, x + 10 * U, 0); tap(h, x, 2, 10, 0, 1);
    h.objet(x + 14.5 * U, 3.2);
    h.sol(x + 19 * U, x + 23 * U, 0);   // trou de 9 blocs : impossible sans l'élan du tapis
    return { l: 23, g: 0 };
  } },
  { nom: "Deux voies", f(h, x) { // (hors set « deux-voies », dans le set 7 depuis le 03/12/2026, à la place de « Ralenti ») en haut : piques et objet ; en bas : tapis qui accélère
    h.sol(x, x + 20 * U, 0); h.dalle(x + 3 * U, x + 17 * U, 2.8); h.pique(x + 7 * U, 2.8); h.pique(x + 13 * U, 2.8);
    tap(h, x, 3, 17, 0, 1); h.objet(x + 12.5 * U, 4.8);
    return { l: 20, g: 0 };
  } },
  { nom: "Coup de frein", f(h, x) {
    h.sol(x, x + 26 * U, 0); tap(h, x, 2, 11, 0, 1); tap(h, x, 11, 24, 0, -1);
    h.pique(x + 8 * U, 0); h.objet(x + 8.5 * U, 2.4);
    h.pique(x + 20 * U, 0);
    return { l: 26, g: 0 };
  } },
  { nom: "Plateformes roulantes", f(h, x) {
    h.sol(x, x + 2 * U, 0);
    D(h, x, 3, 8, 1.5); tap(h, x, 3, 8, 1.5, 1);
    h.objet(x + 11.5 * U, 3.2);
    D(h, x, 15, 19, 2); tap(h, x, 15, 19, 2, 1);
    h.sol(x + 27 * U, x + 31 * U, 0);
    return { l: 31, g: 0 };
  } },
  { nom: "Attente", f(h, x) {
    h.sol(x, x + 20 * U, 0); tap(h, x, 4, 13, 0, -1);
    h.scieSync(x + 15 * U, 1.6, 1.3, 1.8, 0, 9);
    return { l: 20, g: 0 };
  } },
  { nom: "Contre-courant", emplacements: 3, f(h, x, g, v) {
    const H = 4.2; // voie haute : hors de portée depuis le sol
    h.sol(x, x + 28 * U, 0); tap(h, x, 6, 26, 0, -1);
    Tr(h, x, 2, 6, 1.5);
    Tr(h, x, 6, 13, H); tap(h, x, 6, 13, H, 1);
    Tr(h, x, 18, 26, H); tap(h, x, 18, 26, H, 1);
    h.penduleSync(x + 15.5 * U, 4.5, 3.6, 0.7, 2, 0, 9);
    place(h, x, v, [[22, 0], [15.5, 6], [23, H]]);
    return { l: 28, g: 0 };
  } },
  { nom: "Escalier roulant", f(h, x) {
    h.sol(x, x + 2 * U, 0);
    [[2, 1], [8, 2.2], [14, 3.4]].forEach(([c, g]) => { D(h, x, c, c + 3, g); tap(h, x, c, c + 3, g, 1); });
    h.objet(x + 20 * U, 5);
    h.sol(x + 24 * U, x + 28 * U, 0);
    return { l: 28, g: 0 };
  } },
  { nom: "Accordéon", f(h, x) {
    h.sol(x, x + 32 * U, 0);
    tap(h, x, 1, 8, 0, 1); tap(h, x, 8, 13, 0, -1); tap(h, x, 13, 20, 0, 1); tap(h, x, 20, 30, 0, -1);
    h.pique(x + 5.5 * U, 0); h.pique(x + 17 * U, 0); h.pique(x + 27 * U, 0);
    h.objet(x + 17.5 * U, 2.4);
    return { l: 32, g: 0 };
  } },
  { nom: "Recul", f(h, x) {
    h.sol(x, x + 2 * U, 0);
    D(h, x, 3, 10, 1.5); tap(h, x, 3, 10, 1.5, -1); h.pique(x + 6.5 * U, 1.5);
    D(h, x, 12, 15, 1.5); tap(h, x, 12, 15, 1.5, 1); h.objet(x + 14 * U, 2.5);
    h.sol(x + 21 * U, x + 25 * U, 0);
    return { l: 25, g: 0 };
  } },
  { nom: "Envol final", f(h, x) {
    h.sol(x, x + 9 * U, 0);
    h.pilier(x, 0, 1.5, 4); h.pilier(x + 4 * U, 0, 3, 5); tap(h, x, 4, 9, 3, 1);
    h.bulle(x + 14 * U, 4.5); h.objet(x + 17 * U, 5.2);
    h.sol(x + 26 * U, x + 30 * U, 0);
    return { l: 30, g: 0 };
  } },
];
