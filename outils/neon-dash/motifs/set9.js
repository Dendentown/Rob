// Set 9 — SOUTERRAIN (PROPOSITIONS, pas encore dans le jeu) : on passe VRAIMENT sous le sol (niveaux négatifs, jusqu'à -2,5),
// par des trous, dans des boyaux étroits (plafond = le sol du dessus)
const U = 30;
const S = (h, x, a, b, g) => h.sol(x + a * U, x + b * U, g);                 // sol (jusqu'en bas)
const C = (h, x, a, b, gBas) => h.pilier(x + a * U, gBas, -gBas, b - a);      // croûte : le sol du dessus (de gBas jusqu'au niveau 0)
module.exports = [
  { nom: "Souterrain", f(h, x) { // trou d'entrée, boyau sous un sol couvert de piques, objet dans le boyau, sortie par une marche
    S(h, x, 0, 4, 0); S(h, x, 4, 20, -2); C(h, x, 6, 18, -0.7);
    for (let i = 7; i <= 16; i++) if (i !== 11 && i !== 12) h.pique(x + i * U, 0);
    h.pilier(x + 11 * U, 0, 2, 2); h.objet(x + 12 * U, -1.5);
    S(h, x, 20, 22, -1); S(h, x, 22, 26, 0);
    return { l: 26, g: 0 };
  } },
  { nom: "Terrier", f(h, x) { // on tombe dans un trou, boyau étroit, on ressort par un puits avec une bulle
    S(h, x, 0, 5, 0); S(h, x, 5, 21, -2.2); C(h, x, 7, 19, -1);
    h.pilier(x + 7 * U, 0, 3, 1); h.bulle(x + 20 * U, -1.2); h.objet(x + 13 * U, -1.7);
    S(h, x, 21, 26, 0);
    return { l: 26, g: 0 };
  } },
  { nom: "Boyau", f(h, x) { // boyau très bas avec un tapis rapide : on file sous le sol
    S(h, x, 0, 4, 0); S(h, x, 4, 24, -2.3); C(h, x, 6, 22, -1.1);
    h.tapis(x + 7 * U, x + 21 * U, -2.3, 1); h.pique(x + 10 * U, 0); h.pique(x + 15 * U, 0); h.pique(x + 18 * U, 0);
    h.objet(x + 14 * U, -1.8); S(h, x, 24, 25.5, -1); S(h, x, 25.5, 30, 0);
    return { l: 30, g: 0 };
  } },
  { nom: "Puits", f(h, x) { // une rangée de petits trous : au fond de l'un d'eux, l'objet ; on ressort par une marche
    S(h, x, 0, 5, 0); S(h, x, 5, 6.5, -2.4); S(h, x, 6.5, 9, 0); S(h, x, 9, 10.5, -2.4); S(h, x, 10.5, 13, 0);
    S(h, x, 13, 15.5, -2.4); h.objet(x + 14 * U, -1.9); S(h, x, 15.5, 16.5, -1.2); S(h, x, 16.5, 19, 0);
    S(h, x, 19, 20.5, -2.4); S(h, x, 20.5, 25, 0);
    return { l: 25, g: 0 };
  } },
  { nom: "Taupe", f(h, x) { // dessus, des piliers bloquent : on doit passer dans deux petits tunnels l'un après l'autre
    S(h, x, 0, 4, 0); S(h, x, 4, 12, -2); C(h, x, 6, 10, -0.8); h.pilier(x + 6 * U, 0, 4, 1);
    S(h, x, 12, 15, 0); S(h, x, 15, 23, -2); C(h, x, 17, 21, -0.8); h.pilier(x + 17 * U, 0, 4, 1);
    h.objet(x + 19 * U, -1.5); S(h, x, 23, 27, 0);
    return { l: 27, g: 0 };
  } },
  { nom: "Galerie à piques", f(h, x) { // galerie basse sous le sol, piques au fond : tout petits sauts
    S(h, x, 0, 4, 0); S(h, x, 4, 24, -2.4); C(h, x, 6, 22, -0.4); h.pilier(x + 6 * U, 0, 4, 1);
    h.pique(x + 9 * U, -2.4); h.pique(x + 13 * U, -2.4); h.pique(x + 17 * U, -2.4); h.objet(x + 15 * U, -1.9);
    S(h, x, 24, 25.5, -1.2); S(h, x, 25.5, 30, 0);
    return { l: 30, g: 0 };
  } },
  { nom: "Cachette", f(h, x) { // dessus c'est facile ; un trou caché sous une avancée mène à l'objet
    S(h, x, 0, 9, 0); S(h, x, 9, 10.3, -2.4); S(h, x, 10.3, 14, -2.4); C(h, x, 10.3, 16, -1.1);
    h.objet(x + 13 * U, -1.9); h.bulle(x + 15 * U, -1.6); S(h, x, 14, 16, -2.4);
    S(h, x, 16, 26, 0); h.pique(x + 12 * U, 0); h.pique(x + 20 * U, 0);
    return { l: 26, g: 0 };
  } },
  { nom: "Siphon", f(h, x) { // on descend, on remonte, on redescend : deux cuvettes sous le sol
    S(h, x, 0, 4, 0); S(h, x, 4, 10, -2); C(h, x, 5, 9, -0.9);
    S(h, x, 10, 13, -0.8); S(h, x, 13, 19, -2.2); C(h, x, 13, 18, -1); h.objet(x + 16 * U, -1.7);
    S(h, x, 19, 21, -1); S(h, x, 21, 25, 0); h.pique(x + 11 * U, -0.8);
    return { l: 25, g: 0 };
  } },
  { nom: "Grotte", f(h, x) { // grande cavité sous le sol, stalactites au plafond, sortie par une bulle
    S(h, x, 0, 4, 0); S(h, x, 4, 22, -2.5); C(h, x, 6, 21, -0.3);
    h.piqueHaut(x + 9 * U, -0.3); h.piqueHaut(x + 13 * U, -0.3); h.piqueHaut(x + 17 * U, -0.3);
    h.pique(x + 11 * U, -2.5); h.pique(x + 15 * U, -2.5); h.objet(x + 13 * U, -2);
    h.bulle(x + 21.5 * U, -1.8); S(h, x, 22, 27, 0);
    return { l: 27, g: 0 };
  } },
  { nom: "Égout", f(h, x) { // tunnel étroit sous le sol, une scie va et vient : passer au bon moment
    S(h, x, 0, 4, 0); S(h, x, 4, 24, -2.2); C(h, x, 6, 22, -0.8);
    h.scieH(x + 14 * U, -1.6, 2, 1.8, 0, 9); h.objet(x + 18 * U, -1.7);
    S(h, x, 24, 25.5, -1); S(h, x, 25.5, 30, 0);
    return { l: 30, g: 0 };
  } },
];
