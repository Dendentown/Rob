// Set 9 — SOUTERRAIN (PROPOSITIONS, pas encore dans le jeu)
// Deux chemins : DESSOUS, des boyaux étroits et fermés qui montent et descendent dans le sol (piques, bulles…) avec l'objet ;
// DESSUS, un chemin plus simple, sans objet. Le sol du dessus est une « croûte » posée au-dessus du boyau.
const U = 30;
const S = (h, x, a, b, g) => h.sol(x + a * U, x + b * U, g);
// boyau : liste de tronçons [a, b, fond, plafond] ; plafond null = trou ouvert (entrée / sortie)
function boyau(h, x, tr) {
  for (const [a, b, fd, pl] of tr) {
    S(h, x, a, b, fd);
    if (pl != null) h.pilier(x + a * U, pl, -pl, b - a); // croûte : du plafond du boyau jusqu'au niveau 0 (dessus = chemin du haut)
  }
}
const P = (h, x, i, g) => h.pique(x + i * U, g), PH = (h, x, i, g) => h.piqueHaut(x + i * U, g);
module.exports = [
  { nom: "Souterrain", f(h, x) {
    S(h, x, 0, 4, 0);
    boyau(h, x, [[4, 6, -2.4, null], [6, 10, -2.4, -1.2], [10, 13, -1.6, -0.4], [13, 18, -2.4, -1.2], [18, 20, -2.4, null], [20, 21.5, -1.2, null]]);
    P(h, x, 8, -2.4); P(h, x, 15, -2.4); h.objet(x + 11.5 * U, -1.1);
    P(h, x, 8, 0); P(h, x, 9, 0); P(h, x, 15, 0); h.pilier(x + 12 * U, 0, 2, 1);
    S(h, x, 21.5, 26, 0);
    return { l: 26, g: 0 };
  } },
  { nom: "Lacets", f(h, x) { // le boyau monte et descend sans arrêt
    S(h, x, 0, 4, 0);
    boyau(h, x, [[4, 5.5, -2.4, null], [5.5, 8.5, -2.4, -1.2], [8.5, 11.5, -1.4, -0.2], [11.5, 14.5, -2.4, -1.2], [14.5, 17.5, -1.4, -0.2], [17.5, 20.5, -2.4, -1.2], [20.5, 22, -2.4, null], [22, 23.5, -1.2, null]]);
    h.objet(x + 16 * U, -0.9);
    h.pique(x + 10 * U, 0); h.pique(x + 16 * U, 0);
    S(h, x, 23.5, 28, 0);
    return { l: 28, g: 0 };
  } },
  { nom: "Bulle du fond", f(h, x) { // on descend tout au fond, une bulle fait remonter dans la chambre du haut (objet)
    S(h, x, 0, 4, 0);
    boyau(h, x, [[4, 6, -2.4, null], [6, 12, -2.4, -1.3], [12, 14, -2.4, -0.2], [14, 19, -1.0, -0.1], [19, 21, -2.4, -1.2], [21, 23, -2.4, null], [23, 24.5, -1.2, null]]);
    h.bulle(x + 12.8 * U, -1.6); P(h, x, 9, -2.4); h.objet(x + 17 * U, -0.6); P(h, x, 20, -2.4);
    h.bulle(x + 13 * U, 1.2); P(h, x, 15, 0); P(h, x, 16, 0);
    S(h, x, 24.5, 29, 0);
    return { l: 29, g: 0 };
  } },
  { nom: "Dents", f(h, x) { // piques en bas et en haut du boyau, en alternance
    S(h, x, 0, 4, 0);
    boyau(h, x, [[4, 6, -2.4, null], [6, 20, -2.4, -0.6], [20, 22, -2.4, null], [22, 23.5, -1.2, null]]);
    for (const i of [8, 12, 16]) P(h, x, i, -2.4);
    for (const i of [10, 14, 18]) PH(h, x, i, -0.6);
    h.objet(x + 14 * U, -1.9);
    h.pilier(x + 9 * U, 0, 1, 1); h.pilier(x + 15 * U, 0, 1, 1);
    S(h, x, 23.5, 28, 0);
    return { l: 28, g: 0 };
  } },
  { nom: "Escalier enterré", f(h, x) { // marches qui descendent puis remontent sous terre
    S(h, x, 0, 4, 0);
    boyau(h, x, [[4, 6, -1.0, null], [6, 8, -1.6, -0.2], [8, 10, -2.2, -0.8], [10, 14, -2.5, -1.2], [14, 16, -2.2, -0.8], [16, 18, -1.6, -0.2], [18, 20, -1.0, null]]);
    P(h, x, 12, -2.5); h.objet(x + 13 * U, -1.9);
    P(h, x, 9, 0); P(h, x, 15, 0); h.scie(x + 12 * U, 1.5, 0.8, 1.6);
    S(h, x, 20, 24, 0);
    return { l: 24, g: 0 };
  } },
  { nom: "Deux terriers", f(h, x) { // deux petites chambres : on ressort entre les deux puis on replonge
    S(h, x, 0, 4, 0);
    boyau(h, x, [[4, 6, -2.4, null], [6, 11, -2.4, -1.1], [11, 12.5, -2.4, null], [12.5, 14, -1.2, null]]);
    S(h, x, 14, 16, 0);
    boyau(h, x, [[16, 18, -2.4, null], [18, 23, -2.4, -1.1], [23, 25, -2.4, null], [25, 26.5, -1.2, null]]);
    P(h, x, 8.5, -2.4); P(h, x, 20.5, -2.4); h.objet(x + 21 * U, -1.6);
    P(h, x, 8, 0); P(h, x, 9, 0); P(h, x, 20, 0); P(h, x, 21, 0);
    S(h, x, 26.5, 30, 0);
    return { l: 30, g: 0 };
  } },
  { nom: "Tapis du dessous", f(h, x) { // dessous, un tapis rapide entre les piques ; dessus, un tapis lent
    S(h, x, 0, 4, 0);
    boyau(h, x, [[4, 6, -2.4, null], [6, 21, -2.4, -1.1], [21, 23, -2.4, null], [23, 24.5, -1.2, null]]);
    h.tapis(x + 7 * U, x + 20 * U, -2.4, 1); P(h, x, 11, -2.4); P(h, x, 16, -2.4); h.objet(x + 18 * U, -1.9);
    h.tapis(x + 7 * U, x + 20 * U, 0, -1); P(h, x, 13, 0);
    S(h, x, 24.5, 29, 0);
    return { l: 29, g: 0 };
  } },
  { nom: "Fente", f(h, x) { // entrée cachée : une fente d'un bloc entre deux piliers mène à une petite chambre fermée
    S(h, x, 0, 8, 0); h.pilier(x + 7 * U, 0, 2, 1);
    boyau(h, x, [[8, 9.3, -2.4, null], [9.3, 16, -2.4, -1.1], [16, 17.3, -2.4, null], [17.3, 18.5, -1.2, null]]);
    h.pilier(x + 9.3 * U, 0, 2, 1); P(h, x, 12, -2.4); h.objet(x + 14 * U, -1.9);
    P(h, x, 12, 0);
    S(h, x, 18.5, 23, 0);
    return { l: 23, g: 0 };
  } },
  { nom: "Grotte", f(h, x) { // chambre un peu plus grande, stalactites au plafond, sortie par une bulle
    S(h, x, 0, 4, 0);
    boyau(h, x, [[4, 6, -2.5, null], [6, 20, -2.5, -0.3], [20, 22, -2.5, null]]);
    PH(h, x, 9, -0.3); PH(h, x, 13, -0.3); PH(h, x, 17, -0.3); P(h, x, 11, -2.5); P(h, x, 15, -2.5);
    h.objet(x + 13 * U, -2); h.bulle(x + 21 * U, -1.8);
    h.pilier(x + 12 * U, 0, 2, 2);
    S(h, x, 22, 27, 0);
    return { l: 27, g: 0 };
  } },
  { nom: "Égout", f(h, x) { // boyau étroit, une scie va et vient : passer au bon moment
    S(h, x, 0, 4, 0);
    boyau(h, x, [[4, 6, -2.4, null], [6, 22, -2.4, -0.9], [22, 24, -2.4, null], [24, 25.5, -1.2, null]]);
    h.scieH(x + 14 * U, -1.7, 2, 1.8, 0, 9); h.objet(x + 18 * U, -1.9);
    P(h, x, 11, 0); P(h, x, 17, 0);
    S(h, x, 25.5, 30, 0);
    return { l: 30, g: 0 };
  } },
];
