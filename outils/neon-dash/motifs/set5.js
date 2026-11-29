// Set 5 — plateformes sans escalier (blocs depuis le début du motif, sol au niveau 0)
const U = 30;
const D = (h, x, a, b, g) => h.dalle(x + a * U, x + b * U, g);
module.exports = [
  { nom: "Archipel", f(h, x) {
    h.sol(x, x + 2 * U, 0);
    [5, 11, 17].forEach((c) => D(h, x, c, c + 3, 1));
    h.sol(x + 23 * U, x + 26 * U, 0);
    return { l: 26, g: 0 };
  } },
  { nom: "Vague", f(h, x) {
    h.sol(x, x + 2 * U, 0);
    [[4, 1], [9.5, 2.6], [15, 1], [20.5, 2.6]].forEach(([c, g]) => D(h, x, c, c + 3, g));
    h.sol(x + 26 * U, x + 29 * U, 0);
    return { l: 29, g: 0 };
  } },
  { nom: "Dalle piégée", f(h, x) { // 29/11 (v2) : dalle sous un plafond, pique en bas · en haut · en bas (2 petits sauts), objet à la sortie
    h.sol(x, x + 2 * U, 0);
    D(h, x, 3, 19, 1.5);
    h.pilierHaut(x + 5 * U, 5.1, 12);
    h.pique(x + 8 * U, 1.5); h.piqueHaut(x + 11 * U, 5.1); h.pique(x + 14 * U, 1.5);
    h.objet(x + 20 * U, 3.8);
    h.sol(x + 21 * U, x + 24 * U, 0);
    return { l: 24, g: 0 };
  } },
  { nom: "Relais", f(h, x) {
    h.sol(x, x + 2 * U, 0);
    D(h, x, 4, 8, 1.5);
    h.bulle(x + 11 * U, 3.4);
    D(h, x, 14, 18, 2);
    h.bulle(x + 21 * U, 3.8);
    h.objet(x + 24 * U, 4.6);
    h.sol(x + 27 * U, x + 30 * U, 0);
    return { l: 30, g: 0 };
  } },
  { nom: "Yo-yo", f(h, x) {
    h.sol(x, x + 2 * U, 0);
    D(h, x, 3, 7, 2);
    h.bulle(x + 10 * U, 1.6);          // basse : on s'y laisse tomber, puis on rappuie
    h.bulle(x + 13.5 * U, 4);          // plus haute, au-dessus du niveau de la plateforme
    h.objet(x + 16.5 * U, 4.8);
    D(h, x, 19, 23, 1);                // atterrissage un peu plus bas que la première bulle
    h.sol(x + 25 * U, x + 28 * U, 0);
    return { l: 28, g: 0 };
  } },
  { nom: "Saut de puce", f(h, x) {
    h.sol(x, x + 2 * U, 0);
    [4.5, 8, 11.5, 15].forEach((c) => D(h, x, c, c + 1.5, 1));
    h.sol(x + 18.5 * U, x + 22 * U, 0);
    return { l: 22, g: 0 };
  } },
  { nom: "Navette", f(h, x) {
    h.sol(x, x + 2 * U, 0);
    D(h, x, 3, 28, 1);
    D(h, x, 10, 16, 3.6); h.pilierHaut(x + 19 * U, 4.6, 9); // 29/11 : plafond à la place de la 2e plateforme haute
    [12, 13, 14, 15, 16].forEach((c) => h.pique(x + c * U, 1));   // en bas : il faut monter
    h.pique(x + 20 * U, 1); h.piqueHaut(x + 23 * U, 4.6); h.pique(x + 26 * U, 1); // sous le plafond : pique en bas, en haut, en bas → 2 petits sauts
    h.objet(x + 17.5 * U, 4.4);
    h.sol(x + 29 * U, x + 32 * U, 0);
    return { l: 32, g: 0 };
  } },
  { nom: "Rebond", f(h, x) {
    h.sol(x, x + 8 * U, 0);
    h.tremplin(x + 4 * U, 0);
    D(h, x, 9, 19, 4);
    h.tapis(x + 9 * U, x + 19 * U, 4, 1); // 29/11 : en haut, tapis rapide (plus de pique)
    h.objet(x + 13 * U, 0.8); // 29/11 : objet en bas, entre les 2 piques (voie basse : sauter le tremplin)
    h.sol(x + 8 * U, x + 24 * U, 0);
    [10, 16].forEach((c) => h.pique(x + c * U, 0)); // 29/11 : 2 piques au lieu de 5
    return { l: 24, g: 0 };
  } },
  { nom: "Pont suspendu", f(h, x) {
    h.sol(x, x + 2 * U, 0);
    D(h, x, 4, 9, 1.5); D(h, x, 13, 18, 1.5);
    h.penduleSync(x + 11 * U, 6.5, 3, 0.6, 2.2, 0.8, 8);
    h.sol(x + 20 * U, x + 23 * U, 0);
    return { l: 23, g: 0 };
  } },
  { nom: "Plongeon", f(h, x) { // 29/11 (v2) : tremplin vers une plateforme haute, puis plein de petites marches qui descendent sous des plafonds bas (on se laisse glisser)
    h.sol(x, x + 24 * U, 0); h.sol(x + 31 * U, x + 35 * U, 0); // trou de 7 à la fin
    h.tremplin(x + 3 * U, 0);
    h.pilier(x + 8 * U, 0, 4.4, 4);
    for (let i = 1; i <= 6; i++) { const g = 4.4 - i * 0.6; h.pilier(x + (10 + i * 2) * U, 0, g, 2); h.pilierHaut(x + (10 + i * 2) * U, g + 2.4, 2); }
    h.objet(x + 25.4 * U, -0.8); // 29/11 : à la sortie, tout en bas dans le trou (sous le niveau du sol)
    h.bulle(x + 26.2 * U, -1.6); h.bulle(x + 29.2 * U, 1.2); // bulle sous l'objet pour se rattraper, puis l'autre bulle
    return { l: 35, g: 0 };
  } },
];
