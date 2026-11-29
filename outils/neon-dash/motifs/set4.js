// Set 4 — escaliers, scies, plateformes et bulles (blocs depuis le début du motif, sol au niveau 0)
const U = 30;
const esc = (h, x, c0, hauts, w) => hauts.forEach((n, i) => h.pilier(x + (c0 + i * (w || 3)) * U, 0, n, w || 3));
module.exports = [
  { nom: "Escalier gardé", f(h, x) {
    h.sol(x, x + 22 * U, 0);
    esc(h, x, 1, [1, 2, 3]);
    h.scieSync(x + 5.5 * U, 3.6, 1.2, 1.6, 4.8, 8);   // synchronisée : en plein sur le chemin           // monte et descend au-dessus de la 2e marche
    [11, 12, 13].forEach((c) => h.pique(x + c * U, 0));
    return { l: 22, g: 0 };
  } },
  { nom: "Balancier", f(h, x) {
    h.sol(x, x + 10 * U, 0);
    esc(h, x, 1, [1, 2, 3]);
    h.bulle(x + 13 * U, 4);
    h.pendule(x + 19.5 * U, 7.4, 2.8, 0.6, 2.4);
    h.dalle(x + 18 * U, x + 22 * U, 2);
    h.sol(x + 23 * U, x + 27 * U, 0);
    return { l: 27, g: 0 };
  } },
  { nom: "Sous la scie", f(h, x) {
    h.sol(x, x + 10 * U, 0);
    esc(h, x, 1, [1, 2, 3]);
    h.bulle(x + 12 * U, 4.2);
    h.pilierHaut(x + 15 * U, 6.2, 3); // 29/11 : plafond un peu bas à la place de la scie (trop difficile)
    h.dalle(x + 16 * U, x + 21 * U, 4);
    h.sol(x + 21 * U, x + 26 * U, 0);
    return { l: 26, g: 0 };
  } },
  { nom: "Ascension", f(h, x) {
    h.sol(x, x + 2 * U, 0);
    [[3, 1.5], [9, 3], [15, 4.5]].forEach(([c, g]) => h.dalle(x + c * U, x + (c + 3) * U, g));
    h.scie(x + 7.5 * U, 2, 0.5, 2.2); h.scie(x + 13.5 * U, 3.5, 0.5, 2.2, 1.6); // scies qui bougent (remises le 29/11)
    h.objet(x + 19.5 * U, 6.2); // 29/11 : dans le vide à la fin, il faut sauter de la dernière plateforme
    h.sol(x + 21 * U, x + 25 * U, 0);
    return { l: 25, g: 0 };
  } },
  { nom: "Rampe de bulles", f(h, x) {
    h.sol(x, x + 8 * U, 0);
    esc(h, x, 1, [1, 2]);
    h.bulle(x + 9.5 * U, 3.2); h.bulle(x + 12.5 * U, 4.2);
    h.dalle(x + 15 * U, x + 23 * U, 3.8);
    h.scie(x + 19 * U, 6.2, 0.4, 2);
    h.objet(x + 22 * U, 5);
    h.sol(x + 23 * U, x + 28 * U, 0);
    return { l: 28, g: 0 };
  } },
  { nom: "Double tranchant", f(h, x) {
    h.sol(x, x + 23 * U, 0);
    [[1, 1], [5, 2], [9, 3], [13, 2]].forEach(([c, n]) => h.pilier(x + c * U, 0, n, 3));
    h.scie(x + 2.5 * U, 1.6, 0.15, 2);   // basse : grand saut par-dessus
    h.scie(x + 6.5 * U, 4.6, 0.15, 2);   // haute : petit saut en dessous
    h.scie(x + 10.5 * U, 3.6, 0.15, 2);  // basse
    return { l: 23, g: 0 };
  } },
  { nom: "Scie-ascenseur", f(h, x) {
    h.sol(x, x + 2 * U, 0);
    h.dalle(x + 3 * U, x + 8 * U, 2); h.dalle(x + 12 * U, x + 17 * U, 2);
    h.scieSync(x + 10 * U, 3.5, 1.6, 1.6, 5.4, 8);
    h.sol(x + 19 * U, x + 22 * U, 0);
    return { l: 22, g: 0 };
  } },
  { nom: "Couloir de scies", f(h, x) { // 29/11 (v2) : couloir au sol sous un plafond bas, 2 scies au ras du sol, bulle au-dessus d'un trou entre les deux
    h.sol(x, x + 14 * U, 0); h.sol(x + 20 * U, x + 32 * U, 0);
    h.pilierHaut(x + 4 * U, 4.8, 22);
    h.scieH(x + 8 * U, 0.5, 2, 1.6, 0, 8); // scie horizontale : un saut bien placé la passe
    h.bulle(x + 17 * U, 2.2);
    h.scieH(x + 24 * U, 0.5, 2, 1.6, 3.14, 8);
    return { l: 32, g: 0 };
  } },
  { nom: "La cage", f(h, x) {
    h.sol(x, x + 26 * U, 0);
    h.pilier(x + 2 * U, 0, 1, 3);
    h.dalle(x + 7 * U, x + 16 * U, 2.6);
    h.scie(x + 9.5 * U, 4.7, 0.2, 2);          // scie d'entrée, au-dessus de la plateforme
    h.scie(x + 16.5 * U, 1.6, 0.3, 2, 3.14);   // scie de sortie, sous le bout de la plateforme
    h.bulle(x + 15 * U, 4.6); h.objet(x + 18 * U, 5.6);
    [9, 11, 13, 15].forEach((c) => h.pique(x + c * U, 0));
    return { l: 26, g: 0 };
  } },
  { nom: "Grand final", f(h, x) {
    h.sol(x, x + 8 * U, 0);
    esc(h, x, 1, [1, 2]);
    h.bulle(x + 9.5 * U, 3.8);
    h.dalle(x + 11 * U, x + 16 * U, 3.5);
    h.bulle(x + 18 * U, 5);
    h.scie(x + 20.5 * U, 7.2, 0.5, 2);
    h.objet(x + 20.5 * U, 5.8);
    h.sol(x + 11 * U, x + 30 * U, 0);
    [12, 13, 14, 15].forEach((c) => h.pique(x + c * U, 0));
    return { l: 30, g: 0 };
  } },
];
