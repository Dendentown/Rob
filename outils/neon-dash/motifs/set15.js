// Set 15 — PORTES (PROPOSITIONS, pas encore dans le jeu) : portes fermées du haut jusqu'au sol, qu'un bouton ouvre ;
// sans bouton, on attend contre la porte (elle finit par s'ouvrir, mais on perd du temps).
// 1 : la situation hors set « porte » ; 2 à 10 : nouvelles.
const U = 30;
const S = (h, x, a, b, g) => h.sol(x + a * U, x + b * U, g);
const P = (h, x, i, g) => h.pique(x + i * U, g);
const PO = (h, x, a, g, xb, gb, gHaut) => h.porte(x + a * U, g, xb == null ? null : x + xb * U, gb, gHaut); // porte en a (de gHaut, sinon du haut, jusqu'au sol g) ; bouton en xb (niveau gb)
module.exports = [
  { nom: "Porte", f(h, x) { // (hors set) un interrupteur sur un socle ouvre la porte ; sinon elle s'ouvre après une attente
    S(h, x, 0, 13, 0); h.pilier(x + 3 * U, 0, 2, 2); PO(h, x, 9, 0, 3.5, 2);
    return { l: 13, g: 0 };
  } },
  { nom: "Bouton perché", f(h, x) { // le bouton est sur une corniche haute : une bulle pour l'atteindre
    S(h, x, 0, 16, 0); h.bulle(x + 4 * U, 2); h.dalle(x + 6 * U, x + 9 * U, 4); PO(h, x, 13, 0, 7, 4); h.objet(x + 8 * U, 5.6);
    return { l: 16, g: 0 };
  } },
  { nom: "Deux portes", f(h, x) { // deux portes de suite, chacune avec son bouton ; le second bouton est au-dessus d'un pique
    S(h, x, 0, 22, 0); h.pilier(x + 3 * U, 0, 1.5, 2); PO(h, x, 8, 0, 3.5, 1.5); h.pilier(x + 12 * U, 0, 2, 2); P(h, x, 11, 0); PO(h, x, 18, 0, 12.5, 2);
    return { l: 22, g: 0 };
  } },
  { nom: "Bouton au fond", f(h, x) { // le bouton est au fond d'un trou : on descend l'appuyer et on remonte par des marches
    S(h, x, 0, 4, 0); S(h, x, 4, 8, -2); S(h, x, 8, 10, -1); S(h, x, 10, 20, 0); PO(h, x, 15, 0, 6, -2); h.objet(x + 6.5 * U, -0.8);
    return { l: 20, g: 0 };
  } },
  { nom: "Porte et pique", f(h, x) { // juste derrière la porte, des piques : sauter dès qu'elle s'ouvre
    S(h, x, 0, 18, 0); h.pilier(x + 3 * U, 0, 2, 2); PO(h, x, 9, 0, 3.5, 2); P(h, x, 10, 0); P(h, x, 11, 0); h.objet(x + 10.5 * U, 2.6);
    return { l: 18, g: 0 };
  } },
  { nom: "Bouton sur l'ascenseur", f(h, x) { // le bouton est posé sur un socle qu'on atteint par un ascenseur
    S(h, x, 0, 20, 0); h.mobile(x + 3 * U, 1.8, 3, 1.4, 2.4, 0); h.dalle(x + 7 * U, x + 10 * U, 3.5); PO(h, x, 15, 0, 8, 3.5); h.objet(x + 9 * U, 5);
    return { l: 20, g: 0 };
  } },
  { nom: "Scie gardienne", f(h, x) { // une scie va et vient devant le bouton : l'appuyer quand elle est loin
    S(h, x, 0, 18, 0); h.pilier(x + 5 * U, 0, 1.5, 3); h.scieH(x + 6.5 * U, 2.4, 2, 1.8, 0, 12); PO(h, x, 13, 0, 6, 1.5);
    return { l: 18, g: 0 };
  } },
  { nom: "Portes en série", f(h, x) { // trois portes rapprochées, trois boutons sur des piliers de plus en plus hauts
    S(h, x, 0, 30, 0); [[3, 1], [10, 2], [17, 3]].forEach(([a, n]) => { h.pilier(x + a * U, 0, n, 2); PO(h, x, a + 5, 0, a + 0.5, n); });
    h.objet(x + 18 * U, 4.6);
    return { l: 30, g: 0 };
  } },
  { nom: "Choix de la porte", f(h, x) { // en haut, une porte sans bouton (il faut attendre) ; en bas, un bouton caché derrière un pique
    S(h, x, 0, 20, 0); h.dalle(x + 3 * U, x + 17 * U, 3); PO(h, x, 14, 3); P(h, x, 6, 0); h.pilier(x + 8 * U, 0, 1, 1); PO(h, x, 14, 0, 8, 1, 2.5); h.objet(x + 10 * U, 4.6);
    return { l: 20, g: 0 };
  } },
  { nom: "Porte et tapis", f(h, x) { // derrière la porte, un tapis accélérateur : ouvrir la porte à temps pour profiter de l'élan et sauter loin vers l'objet
    S(h, x, 0, 14, 0); h.pilier(x + 3 * U, 0, 2, 2); PO(h, x, 8, 0, 3.5, 2); h.tapis(x + 9 * U, x + 14 * U, 0, 1); S(h, x, 20, 24, 0); h.objet(x + 17 * U, 3);
    return { l: 24, g: 0 };
  } },
];
