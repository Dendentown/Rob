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
const enterree = (h) => { const l = h.m.scies; l[l.length - 1].sous = true; }; // scie à moitié dans le sol : dessinée sous le sol
// Règles : trous d'entrée larges (3,5 blocs, sinon on se cogne dans la paroi en tombant) ; boyau bas = 1,4 de haut ;
// là où il y a un pique au fond, plafond relevé (2,2 de haut) pour pouvoir sauter.
const BAS = -1.0, HAUT = -0.2; // plafonds : boyau bas / passage d'un pique (fond à -2,4)
module.exports = [
  { nom: "Souterrain", f(h, x) {
    S(h, x, 0, 4, 0);
    boyau(h, x, [[4, 7.5, -2.4, null], [7.5, 10, -2.4, BAS], [10, 14, -2.4, HAUT], [14, 18, -2.4, BAS], [18, 20.5, -2.4, null], [20.5, 22, -1.2, null]]);
    P(h, x, 11.5, -2.4); h.objet(x + 16 * U, -1.9);
    P(h, x, 9, 0); P(h, x, 16, 0); h.tremplin(x + 3 * U, 0); h.pilier(x + 11 * U, 0, 1, 2); h.bulle(x + 15 * U, 2.2); // dessus : tremplin → on atterrit sur le bloc → bulle au-dessus du pique
    S(h, x, 22, 26, 0);
    return { l: 26, g: 0 };
  } },
  { nom: "Lacets", f(h, x) { // le boyau monte et descend sans arrêt
    S(h, x, 0, 4, 0);
    boyau(h, x, [[4, 7.5, -2.4, null], [7.5, 10, -2.4, HAUT], [10, 13, -1.6, HAUT], [13, 16, -2.4, HAUT], [16, 19, -1.6, HAUT], [19, 21.5, -2.4, HAUT], [21.5, 24, -2.4, null], [24, 25.5, -1.2, null]]);
    h.objet(x + 17.5 * U, -1.1);
    h.pique(x + 11 * U, 0); h.pique(x + 17 * U, 0);
    S(h, x, 25.5, 30, 0);
    return { l: 30, g: 0 };
  } },
  { nom: "Chambre haute", f(h, x) { // dessous : on remonte dans une petite chambre (objet), on redescend, 2 piques ; dessus : piques + bulle
    S(h, x, 0, 4, 0);
    boyau(h, x, [[4, 6.5, -2.4, null], [6.5, 12, -2.4, BAS], [12, 14.5, -2.4, HAUT], [14.5, 19, -1.4, HAUT], [19, 24, -2.4, HAUT], [24, 25.5, -2.4, null], [25.5, 26.7, -1.2, null]]);
    h.objet(x + 17 * U, -0.9); P(h, x, 22, -2.4); // après l'objet : un pique en bas
    h.bulle(x + 12.5 * U, 2.6); for (let i = 14; i <= 20; i++) P(h, x, i, 0);
    S(h, x, 26.7, 32, 0);
    return { l: 32, g: 0 };
  } },
  { nom: "Dents", f(h, x) { // piques en bas et en haut du boyau, en alternance
    S(h, x, 0, 4, 0);
    boyau(h, x, [[4, 7.5, -2.4, null], [7.5, 21, -2.4, HAUT], [21, 23.5, -2.4, null], [23.5, 25, -1.2, null]]);
    for (const i of [10, 16]) P(h, x, i, -2.4);
    for (const i of [13, 19]) PH(h, x, i, HAUT);
    h.objet(x + 14.5 * U, -1.9);
    h.pilier(x + 10 * U, 0, 1, 1); h.pilier(x + 16 * U, 0, 1, 1);
    S(h, x, 25, 29, 0);
    return { l: 29, g: 0 };
  } },
  { nom: "Escalier enterré", f(h, x) { // marches qui descendent puis remontent sous terre
    S(h, x, 0, 4, 0);
    boyau(h, x, [[4, 6.5, -0.8, null], [6.5, 9, -1.4, HAUT], [9, 11, -2.0, -0.6], [11, 15, -2.5, -0.6], [15, 17, -1.9, HAUT], [17, 19.5, -1.3, null], [19.5, 21.5, -0.7, null]]);
    h.objet(x + 13 * U, -2);
    h.tapis(x + 7 * U, x + 14.5 * U, 0, 1); h.scie(x + 12 * U, 1.5, 0.8, 1.6); // dessus : tapis rapide + scie
    S(h, x, 21.5, 25, 0);
    return { l: 25, g: 0 };
  } },
  { nom: "Deux terriers", f(h, x) { // dessous : deux chambres, l'objet dans la 2e ; dessus plus court : bulle → par-dessus les piques → petit pilier
    S(h, x, 0, 4, 0);
    boyau(h, x, [[4, 7.5, -2.4, null], [7.5, 12, -2.4, BAS], [12, 14, -2.4, null], [14, 15.4, -1.2, null]]);
    S(h, x, 15.4, 16, 0);
    boyau(h, x, [[16, 19.5, -2.4, null], [19.5, 24, -2.4, BAS], [24, 26, -2.4, null], [26, 27.4, -1.2, null]]);
    h.objet(x + 22 * U, -1.9);
    h.bulle(x + 5.5 * U, 1.6); P(h, x, 8, 0); P(h, x, 9, 0); P(h, x, 10, 0); h.pilier(x + 11 * U, 0, 1.5, 1);
    h.bulle(x + 17.5 * U, 1.6); P(h, x, 20, 0); P(h, x, 21, 0); P(h, x, 22, 0); h.pilier(x + 23 * U, 0, 1.5, 1);
    S(h, x, 27.4, 31, 0);
    return { l: 31, g: 0 };
  } },
  { nom: "Tapis du dessous", f(h, x) { // dessous, un tapis rapide ; dessus, un tapis lent et des piques
    S(h, x, 0, 4, 0);
    boyau(h, x, [[4, 7.5, -2.4, null], [7.5, 21, -2.4, BAS], [21, 23.5, -2.4, null], [23.5, 25, -1.2, null]]);
    h.tapis(x + 8 * U, x + 20 * U, -2.4, 1);
    h.scieH(x + 11 * U, -0.2, 1, 2, 0, 9); enterree(h); h.scie(x + 16.5 * U, 1.2, 0.9, 1.6); h.objet(x + 14 * U, 0.5); // dessus : scie à moitié dans le sol (gauche-droite), objet, scie qui monte et descend
    S(h, x, 25, 29, 0);
    return { l: 29, g: 0 };
  } },
  { nom: "Fente", f(h, x) { // escalier : au bout de la 2e marche, une fente (juste la taille du cube) mène au petit souterrain ;
    // en bas de l'escalier, à droite, un tapis rapide : il faut sauter de la dernière marche pour le prendre
    S(h, x, 0, 4, 0); S(h, x, 4, 6, 1); S(h, x, 6, 8, 2);            // marches 1 et 2
    S(h, x, 8, 13, -1.6); h.pilier(x + 9.3 * U, -0.4, 3.4, 2); h.pilier(x + 11.3 * U, -0.4, 0.4, 1.7); // fente (8 → 9,3), dernière marche courte, croûte
    boyau(h, x, [[13, 16, -2.4, BAS], [16, 18.5, -2.4, null], [18.5, 20, -1.2, null]]);
    h.tapis(x + 11.3 * U, x + 16 * U, 0, 1);                          // tapis rapide en bas de l'escalier (plus long)
    h.objet(x + 14.5 * U, -1.9);
    S(h, x, 20, 24, 0);
    return { l: 24, g: 0 };
  } },
  { nom: "Grotte", f(h, x) { // dessous : grande chambre, stalactites et piques, objet ; dessus : plafond très bas, 2 tapis rapides
    // et un trou juste après l'objet : un bon petit saut fait passer d'un tapis à l'autre, sinon on tombe dans la grotte (après l'objet)
    S(h, x, 0, 4, 0);
    boyau(h, x, [[4, 7.5, -2.5, null], [7.5, 15.5, -2.5, -0.3], [15.5, 19, -2.5, null], [19, 21, -2.5, -0.3], [21, 22.5, -2.5, null], [22.5, 24, -1.2, null]]);
    PH(h, x, 10, -0.3); PH(h, x, 13.5, -0.3); P(h, x, 12, -2.5); P(h, x, 20, -2.5);
    h.objet(x + 14.5 * U, -2);
    h.pilierHaut(x + 15 * U, 1.9, 4.5);                                 // plafond bas juste au-dessus du trou : petit saut en longueur
    h.tapis(x + 9 * U, x + 15.5 * U, 0, 1); h.tapis(x + 19 * U, x + 21 * U, 0, 1);
    S(h, x, 24, 28, 0);
    return { l: 28, g: 0 };
  } },
  { nom: "Égout", f(h, x) { // boyau étroit, une scie va et vient : passer au bon moment
    S(h, x, 0, 4, 0);
    boyau(h, x, [[4, 7.5, -2.4, null], [7.5, 22, -2.4, -0.6], [22, 24.5, -2.4, null], [24.5, 26, -1.2, null]]);
    h.scieH(x + 14 * U, -2.6, 2, 2.4, 0, 9); enterree(h); h.objet(x + 17.5 * U, -1.9); // scie à moitié dans le sol (on la saute), objet juste après
    P(h, x, 11, 0); P(h, x, 17, 0);
    S(h, x, 26, 30, 0);
    return { l: 30, g: 0 };
  } },
];
