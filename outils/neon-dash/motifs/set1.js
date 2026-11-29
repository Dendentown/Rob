// Set 1 — positions en blocs depuis le début du motif (x), sol au niveau 0
const U = 30;
module.exports = [
  { nom: "Tour", f(h, x) {
    h.sol(x, x + 15 * U, 0);
    h.bulle(x + 3.5 * U, 3);
    h.pilier(x + 8 * U, 0, 1.5, 1); // petite marche de secours collée au pilier : on s'y bloque puis un saut max atteint le sommet
    h.pilier(x + 9 * U, 0, 4);
    return { l: 15, g: 0 };
  } },
  { nom: "Colonnade", f(h, x) {
    h.sol(x, x + 16 * U, 0);
    [[3, 1], [6, 2], [9, 1], [12, 2]].forEach(([c, n]) => h.pilier(x + c * U, 0, n));
    [4, 5, 7, 8, 10, 11].forEach((c) => h.pique(x + c * U, 0));
    return { l: 16, g: 0 };
  } },
  { nom: "Bulle relais", f(h, x) {
    h.sol(x, x + 2 * U, 0);
    h.bulle(x + 7 * U, 2.8);
    h.sol(x + 12 * U, x + 15 * U, 0);
    return { l: 15, g: 0 };
  } },
  { nom: "Pas japonais", f(h, x) { // remplace le Peigne (29/11) : écarts court · long · court · long · court, bulle au-dessus des grands écarts
    const ps = [3]; [3, 6, 3, 6, 3].forEach((g) => ps.push(ps[ps.length - 1] + 2 + g)); // piliers de 2, larges de 2
    h.sol(x, x + 41 * U, 0);
    ps.forEach((p) => h.pilier(x + p * U, 0, 2, 2));
    for (let i = 0; i + 1 < ps.length; i++) {
      const a = ps[i] + 2, b = ps[i + 1];
      for (let c = a; c < b; c++) h.pique(x + c * U, 0);
      if (b - a > 3) h.bulle(x + ((a + b) / 2) * U, 3.8);
    }
    for (let c = 36; c < 38; c++) h.pique(x + c * U, 0);
    h.objet(x + 26 * U, 4.6); // au-dessus de la 2e bulle
    return { l: 41, g: 0 };
  } },
  { nom: "Ascenseur", f(h, x) {
    h.sol(x, x + 16 * U, 0);
    h.bulle(x + 3 * U, 2.8); h.bulle(x + 6 * U, 5);
    h.pilier(x + 9 * U, 0, 2.5, 1); // petite marche de secours collée au pilier (saut max depuis elle → sommet)
    h.pilier(x + 10 * U, 0, 5, 2);
    h.objet(x + 6.5 * U, 7.5); // en l'air : seulement en passant par les 2 bulles
    return { l: 16, g: 0 };
  } },
  { nom: "Portique", f(h, x) {
    h.sol(x, x + 12 * U, 0);
    h.pilier(x + 5 * U, 0, 1, 2); h.pilierHaut(x + 5 * U, 3.4, 2);
    [3, 4, 7, 8].forEach((c) => h.pique(x + c * U, 0));
    return { l: 12, g: 0 };
  } },
  { nom: "Toboggan", f(h, x) {
    h.sol(x, x + 18 * U, 0);
    h.pilier(x + 1 * U, 0, 2, 2); h.pilier(x + 3 * U, 0, 3, 2); h.pilier(x + 7 * U, 0, 2, 2); h.pilier(x + 11 * U, 0, 1, 2);
    [5, 6, 9, 10, 13, 14].forEach((c) => h.pique(x + c * U, 0));
    return { l: 18, g: 0 };
  } },
  { nom: "Choix", f(h, x) {
    h.sol(x, x + 14 * U, 0);
    h.pilier(x + 3 * U, 0, 1, 2); h.pilier(x + 9 * U, 0, 1, 2);
    [5, 6, 7, 8].forEach((c) => h.pique(x + c * U, 0));
    h.bulle(x + 6.5 * U, 3.4);
    h.objet(x + 9.5 * U, 5.2);
    return { l: 14, g: 0 };
  } },
  { nom: "Slalom", f(h, x) {
    h.sol(x, x + 22 * U, 0);
    h.scie(x + 3.5 * U, 0.7, 0, 2); h.pilierHaut(x + 8 * U, 3.2); h.scie(x + 8.5 * U, 2.7, 0, 2); h.scie(x + 12.5 * U, 0.7, 0, 2); h.pilierHaut(x + 17 * U, 3.2); h.scie(x + 17.5 * U, 2.7, 0, 2);   // scies au sol à sauter, piliers du plafond à passer dessous
    return { l: 22, g: 0 };
  } },
  { nom: "Saut de l'ange", f(h, x) {
    h.sol(x, x + 2 * U, 0);
    h.pilier(x, 0, 2, 2); h.pilier(x + 2 * U, 0, 3, 2);
    h.bulle(x + 7 * U, 4); h.bulle(x + 13 * U, 4);
    h.objet(x + 10.5 * U, 5);
    h.sol(x + 18 * U, x + 22 * U, 0);
    return { l: 22, g: 0 };
  } },
  { nom: "Toits", f(h, x) { // 29/11 : 3 toits de 12 à hauteur 2, un pique au milieu de chaque toit, écarts de 2 avec piques au sol
    h.sol(x, x + 47 * U, 0);
    for (let k = 0; k < 3; k++) {
      const c = 3 + k * 14;
      h.pilier(x + c * U, 0, 2, 12); h.pique(x + (c + 6) * U, 2);
      if (k < 2) { h.pique(x + (c + 12) * U, 0); h.pique(x + (c + 13) * U, 0); }
    }
    h.objet(x + 16 * U, 4); // au-dessus du 1er écart
    return { l: 47, g: 0 };
  } },
];
