// Set 11 — LASERS (PROPOSITIONS, pas encore dans le jeu) : portes laser (verticales) et lasers horizontaux,
// qui clignotent ou qui SUIVENT la hauteur du joueur (comme dans le vaisseau : il se charge, se bloque, puis tire).
// 1 et 2 : les situations hors sets « lasers » et « tremplin » ; 3 à 10 : nouvelles.
const U = 30;
const S = (h, x, a, b, g) => h.sol(x + a * U, x + b * U, g);
const D = (h, x, a, b, g) => h.dalle(x + a * U, x + b * U, g);
const P = (h, x, i, g) => h.pique(x + i * U, g);
const L = (h, x, i, g1, g2, per, ph, o) => h.laser(x + i * U, g1, g2, per, ph, o);            // porte laser
const LH = (h, x, a, b, g, per, ph, o) => h.laserH(x + a * U, x + b * U, g, per, ph, o);     // laser horizontal
module.exports = [
  { nom: "Lasers", f(h, x) { // (hors set) trois portes : rayon du bas (sauter) ou du haut (rester bas), en alternance
    S(h, x, 0, 30, 0);
    [5, 14, 23].forEach((i, k) => { L(h, x, i, 0, 1.6, 1.4, k * 1.7); L(h, x, i, 2.2, 5, 1.4, k * 1.7 + Math.PI); }); // 3 portes
    return { l: 30, g: 0 };
  } },
  { nom: "Tremplin", f(h, x) { // (hors set) le tremplin mène à une plateforme haute gardée par une porte laser, objet au bout
    S(h, x, 0, 20, 0); h.tremplin(x + 1.5 * U, 0); D(h, x, 6, 18, 5);
    P(h, x, 9, 0); P(h, x, 13, 0);
    L(h, x, 12, 5, 6.6, 1.4, 0, { repousse: true }); L(h, x, 12, 7.2, 10, 1.4, Math.PI, { repousse: true });
    h.objet(x + 16 * U, 6.2);
    return { l: 20, g: 0 };
  } },
  { nom: "Laser qui suit", f(h, x) { // un laser horizontal suit ta hauteur, se bloque puis tire : changer de hauteur au bon moment
    S(h, x, 0, 26, 0); D(h, x, 7, 11, 2.2); D(h, x, 14, 18, 2.2);
    LH(h, x, 4, 22, 1, 1.8, 0, { suit: true }); h.objet(x + 16 * U, 2.8);
    return { l: 26, g: 0 };
  } },
  { nom: "Sol clignotant", f(h, x) { // tout le sol est un laser qui clignote (éteint 0,9 s, allumé 0,1 s) : sauter au bon moment,
    // dans un long tunnel ; l'objet est dans une petite cavité du plafond (petit saut en cloche)
    const R = { seuil: 0.951 }, sol = (a, b, g) => LH(h, x, a, b, g + 0.15, 1.0, 0, R);
    S(h, x, 0, 38, 0);
    sol(3, 34, 0);
    h.pilierHaut(x + 3 * U, 3.2, 10.5); h.pilierHaut(x + 13.5 * U, 4.6, 5); h.pilierHaut(x + 18.5 * U, 3.2, 15.5); // tunnel, grande cavité (13,5 → 18,5)
    h.objet(x + 16 * U, 3.9);
    return { l: 38, g: 0 };
  } },
  { nom: "Cascade", f(h, x) { // trois portes laser décalées dans le temps : trouver le rythme
    S(h, x, 0, 24, 0);
    [5, 11, 17].forEach((i, k) => L(h, x, i, 0, 3, 1.6, k * 2.1));
    h.objet(x + 14 * U, 0.6);
    return { l: 24, g: 0 };
  } },
  { nom: "Balayage", f(h, x) { // escalier sous un laser horizontal qui clignote à mi-hauteur
    S(h, x, 0, 4, 0); S(h, x, 4, 8, 1); S(h, x, 8, 12, 2); S(h, x, 12, 16, 3); S(h, x, 16, 20, 2); S(h, x, 20, 24, 1); S(h, x, 24, 27, 0);
    LH(h, x, 11, 17, 4.4, 1.6, 0); h.bulle(x + 14 * U, 5.8); h.objet(x + 15 * U, 8.4); // laser au-dessus de la marche du haut ; bulle au-dessus du laser, alignée sur le sommet ; objet encore plus haut
    return { l: 27, g: 0 };
  } },
  { nom: "Tunnel poursuite", f(h, x) { // dès qu'on entre dans le tunnel, deux lasers s'allument derrière et avancent un peu plus vite que le cube :
    // slalom entre les piques du sol et du plafond sans se cogner, sinon ils rattrapent ; l'objet à la fin du tunnel ; les lasers s'arrêtent à la sortie
    S(h, x, 0, 30, 0); h.pilierHaut(x + 4 * U, 3.0, 22);
    h.chasse(x + 5 * U, x + 26 * U, 0, 3, 1.1, 3.5);
    [8, 12, 16, 20].forEach((i) => P(h, x, i, 0));                          // piques du sol
    [10, 14, 18, 22].forEach((i) => h.piqueHaut(x + i * U, 3.0));           // piques du plafond, en quinconce
    h.objet(x + 24.5 * U, 0.6);
    return { l: 30, g: 0 };
  } },
  { nom: "Montée laser", f(h, x) { // deux chemins : en haut, on monte de bulle en bulle entre des lasers fixes jusqu'à l'objet ;
    // en bas, le sol continue avec deux scies horizontales qui font des va-et-vient
    const T = { toujours: true };
    S(h, x, 0, 30, 0);
    LH(h, x, 4.5, 7.5, 1.3, 1, 0, T);                                       // laser sous la première bulle
    h.bulle(x + 6 * U, 1.8); h.bulle(x + 10 * U, 3.2); h.bulle(x + 14 * U, 4.6);
    LH(h, x, 8, 12, 2.6, 1, 0, T); LH(h, x, 12, 16, 4, 1, 0, T);            // lasers fixes
    D(h, x, 16, 24, 4.6); h.objet(x + 23 * U, 5.2);                        // plateforme plus longue, objet au bout
    h.scieH(x + 19 * U, 0.45, 1.5, 2, 0, 9); h.scieH(x + 25 * U, 0.45, 1.5, 2, 1, 9);   // en bas : deux scies qui vont et viennent
    return { l: 30, g: 0 };
  } },
  { nom: "Tapis laser", f(h, x) { // un tapis rapide fonce vers une porte laser : le rythme change avec la vitesse
    S(h, x, 0, 24, 0); h.tapis(x + 3 * U, x + 12 * U, 0, 1);
    L(h, x, 13, 0, 1.6, 1.2, 0); L(h, x, 13, 2.2, 5, 1.2, Math.PI); L(h, x, 19, 0, 3, 1.2, 2);
    h.objet(x + 16 * U, 0.6);
    return { l: 24, g: 0 };
  } },
  { nom: "Deux suiveurs", f(h, x) { // deux lasers qui suivent, l'un après l'autre, avec une plateforme pour changer de hauteur
    S(h, x, 0, 30, 0); D(h, x, 9, 13, 2.4); D(h, x, 19, 23, 2.4);
    LH(h, x, 4, 14, 1, 1.8, 0, { suit: true }); LH(h, x, 16, 26, 1, 1.8, 0, { suit: true });
    h.objet(x + 21 * U, 3);
    return { l: 30, g: 0 };
  } },
];
