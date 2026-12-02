// Set 2 — positions en blocs depuis le début du motif (x), sol au niveau 0
const U = 30;
module.exports = [
  { nom: "Toits", f(h, x) { // 02/12/2026 : les 3 toits, deux scies horizontales qui parcourent tout leur toit (au bout quand on arrive), un tapis accélérateur sur le 3e
    const PH = Math.PI / 2 - (2 * Math.PI * (14 / 11)) / 2.4; // les scies partent quand le cube est à 20 blocs ; ≈ 1,27 s plus tard elles sont au bout du toit
    h.sol(x, x + 49 * U, 0);
    for (let k = 0; k < 3; k++) { const c = 3 + k * 14; h.pilier(x + c * U, 0, 2, 12); if (k < 2) { h.pique(x + (c + 12) * U, 0); h.pique(x + (c + 13) * U, 0); } }
    h.scieH(x + 9 * U, 2.5, 5.5, 2.4, PH, 20); h.scieH(x + 23 * U, 2.5, 5.5, 2.4, PH, 20);
    h.tapis(x + 35 * U, x + 43 * U, 2, 1); h.pique(x + 45 * U, 0); h.pique(x + 46 * U, 0);
    h.objet(x + 30 * U, 4.4);
    return { l: 49, g: 0 };
  } },
  { nom: "Rideau", f(h, x) {
    h.sol(x, x + 19 * U, 0);
    [4, 9, 14].forEach((c) => { h.pilierHaut(x + c * U, 3.4, 2); h.stalactite(x + (c + 0.5) * U, 3.4, 0); }); // tombent derrière le premier
    return { l: 19, g: 0 };
  } },
  { nom: "Envol", f(h, x) {
    h.sol(x, x + 17 * U, 0);
    h.pilier(x + 2 * U, 0, 2, 2);
    h.bulle(x + 7 * U, 3.4);
    [6, 7, 8, 9, 10].forEach((c) => h.pique(x + c * U, 0));
    h.objet(x + 9 * U, 7); // un peu plus haut : seulement en sautant de la bulle
    return { l: 17, g: 0 };
  } },
  { nom: "Pyramide", f(h, x) {
    h.sol(x, x + 23 * U, 0);
    [[2, 1], [5, 2], [8, 3], [11, 2], [14, 1]].forEach(([c, n]) => h.pilier(x + c * U, 0, n, 2));
    [4, 7, 10, 13, 16].forEach((c) => h.pique(x + c * U, 0));
    return { l: 20, g: 0 };
  } },
  { nom: "Passerelles", f(h, x) {
    h.sol(x, x + 2 * U, 0);
    [[3, 2], [10, 3], [17, 2]].forEach(([c, g]) => { h.dalle(x + c * U, x + (c + 5) * U, g); h.pique(x + (c + 2.5) * U, g); });
    h.sol(x + 24 * U, x + 27 * U, 0);
    return { l: 27, g: 0 };
  } },
  { nom: "Triple bulle", f(h, x) {
    h.sol(x, x + 2 * U, 0);
    [[6, 2.8], [11, 3], [16, 2.8]].forEach(([c, g]) => h.bulle(x + c * U, g));
    h.pilierHaut(x + 3 * U, 4.6, 16); // toit juste au-dessus des bulles : on enchaîne des sauts bas, sous le toit
    h.sol(x + 21 * U, x + 24 * U, 0);
    return { l: 24, g: 0 };
  } },
  { nom: "Descente", f(h, x) {
    h.sol(x, x + 7 * U, 0);
    h.pilier(x + 1 * U, 0, 2, 4); h.pilier(x + 5 * U, 0, 4, 2);
    h.bulle(x + 10 * U, 3.6); h.bulle(x + 15 * U, 2.4);
    h.objet(x + 13 * U, 3.6);
    h.sol(x + 18 * U, x + 22 * U, 0);
    return { l: 22, g: 0 };
  } },
  { nom: "Tunnel", f(h, x) {
    h.sol(x, x + 23 * U, 0);
    h.pilierHaut(x + 2 * U, 3.4, 19);
    [5, 11, 17].forEach((c) => h.pilier(x + c * U, 0, 1));
    h.porteVerte(x + 20.4 * U, 3.4); // sortie du tunnel : tombe derrière le premier
    return { l: 23, g: 0 };
  } },
  { nom: "Catapulte", f(h, x) {
    h.sol(x, x + 16 * U, 0);
    h.tremplin(x + 3 * U, 0);
    h.pilier(x + 6 * U, 0, 2, 3);   // marche collée à la tour
    h.pilier(x + 9 * U, 0, 4, 3);
    h.bulle(x + 7.4 * U, 8.4);  // au sommet du vol : appui → on remonte
    h.objet(x + 10 * U, 10.5); // seulement par la bulle (ni la catapulte seule, ni la tour)
    return { l: 16, g: 0 };
  } },
  { nom: "Métronome", f(h, x) {
    h.sol(x, x + 26 * U, 0);
    [3, 12, 21].forEach((c) => h.pilier(x + c * U, 0, 2, 2));
    [[5, 11], [14, 20]].forEach(([a, b]) => { for (let c = a; c <= b; c++) h.pique(x + c * U, 0); });
    h.bulle(x + 8 * U, 3.6); h.bulle(x + 17 * U, 3.6);
    return { l: 26, g: 0 };
  } },
];
