// Set 15 — PORTES (PROPOSITIONS, pas encore dans le jeu) : portes fermées du haut jusqu'au sol, qu'un bouton ouvre ;
// sans bouton, on attend contre la porte (elle finit par s'ouvrir, mais on perd du temps).
// Sortes de portes (options) : duree = minutée (ouverte n secondes après le bouton, puis se referme ; on peut rappuyer) ;
// verrous = il faut appuyer sur tous ses boutons ; inverse = ouverte, mais son bouton (rouge) la ferme ; attente = secondes d'attente si fermée.
// Bouton « dessous » : sous une plateforme, on l'appuie d'un coup de tête.
// 1 : la situation hors set « porte » ; 2 à 10 : nouvelles.
const U = 30;
const S = (h, x, a, b, g) => h.sol(x + a * U, x + b * U, g);
const P = (h, x, i, g) => h.pique(x + i * U, g);
const PO = (h, x, a, g, xb, gb, gHaut, o) => h.porte(x + a * U, g, xb == null ? null : x + xb * U, gb, gHaut, o); // porte en a (de gHaut, sinon du haut, jusqu'au sol g) ; bouton en xb (niveau gb)
const DUREE3 = 1.5; // porte minutée du 3 : en sautant les 3 piques on arrive à temps ; se cogner à un pique fait arriver trop tard
const BT = (h, x, a, g, p, o) => h.bouton(x + a * U, g, p, o);
module.exports = [
  { nom: "Porte", f(h, x) { // (hors set) un interrupteur sur un socle ouvre la porte ; sinon elle s'ouvre après une attente
    S(h, x, 0, 13, 0); h.pilier(x + 3 * U, 0, 2, 2); PO(h, x, 9, 0, 3.5, 2);
    return { l: 13, g: 0 };
  } },
  { nom: "Coup de tête", f(h, x) { // le bouton est sous une plateforme : sauter dessous pour l'appuyer de la tête ; l'objet est sur la plateforme
    S(h, x, 0, 18, 0); h.dalle(x + 4 * U, x + 9 * U, 2.6); PO(h, x, 14, 0, 6, 2.1, null, { dessous: true, attente: 1.5 }); P(h, x, 11, 0); h.objet(x + 7.5 * U, 3.4);
    return { l: 18, g: 0 };
  } },
  { nom: "Porte minutée", f(h, x) { // le bouton ouvre la porte 1,3 s : sauter les trois piques sans se faire ralentir pour arriver à temps
    S(h, x, 0, 23, 0); h.pilier(x + 2 * U, 0, 1, 2); PO(h, x, 19, 0, 2.5, 1, null, { duree: DUREE3, attente: 1.5 }); [6, 11, 16].forEach((a) => P(h, x, a, 0));
    return { l: 23, g: 0 };
  } },
  { nom: "Deux verrous", f(h, x) { // la porte a deux verrous : un bouton en haut (par la bulle), un au fond d'un petit creux ; il faut les deux
    S(h, x, 0, 8, 0); S(h, x, 8, 12, -1); S(h, x, 12, 20, 0); h.bulle(x + 3 * U, 2.2); h.dalle(x + 5 * U, x + 7 * U, 4);
    const p = PO(h, x, 16, 0, 5.5, 4, null, { verrous: 2, attente: 2 }); BT(h, x, 10, -1, p); h.objet(x + 6 * U, 5.4);
    return { l: 20, g: 0 };
  } },
  { nom: "Dalle piège", f(h, x) { // la porte est ouverte, mais les dalles rouges la ferment : 3 zones à sauter, un petit espace pour se reposer entre elles (l'objet au-dessus de celle du milieu)
    S(h, x, 0, 24, 0); const p = PO(h, x, 20, 0, null, null, null, { inverse: true, attente: 2 });
    [4, 5, 9, 10, 14, 15].forEach((a) => BT(h, x, a, 0, p)); h.objet(x + 10 * U, 1.6);   // 3 zones rouges de 2, un petit espace sûr entre elles
    return { l: 24, g: 0 };
  } },
  { nom: "Tremplin et coup de tête", f(h, x) { // le bouton est très haut sous une plateforme : seul le tremplin y envoie d'un coup de tête
    S(h, x, 0, 20, 0); h.tremplin(x + 4 * U, 0); h.dalle(x + 4.5 * U, x + 8.5 * U, 6.7); PO(h, x, 15, 0, 5, 6.2, null, { dessous: true, attente: 1.5 }); h.objet(x + 10 * U, 4.2);
    return { l: 20, g: 0 };
  } },
  { nom: "Portes minutées en série", f(h, x) { // un seul bouton ouvre trois portes pour 1,6 s ; des piques entre elles, à sauter sans traîner
    S(h, x, 0, 24, 0); h.pilier(x + 2 * U, 0, 1, 2); const ps = [8, 13, 18].map((a) => PO(h, x, a, 0, null, null, null, { duree: 1.6, attente: 1.2 }));
    ps.forEach((p) => BT(h, x, 2.5, 1, p)); P(h, x, 10, 0); P(h, x, 15, 0); P(h, x, 20, 0);
    return { l: 24, g: 0 };
  } },
  { nom: "Deux chemins, deux portes", f(h, x) { // en haut : porte minutée, bouton au début ; en bas : bouton sous la plateforme du haut, d'un coup de tête
    S(h, x, 0, 22, 0); h.dalle(x + 3 * U, x + 19 * U, 3); PO(h, x, 16, 3, 4, 3, null, { duree: 1.4, attente: 1.5 }); PO(h, x, 16, 0, 9, 2.5, 2.5, { dessous: true, attente: 1.5 });
    h.objet(x + 12 * U, 4.6);
    return { l: 22, g: 0 };
  } },
  { nom: "Objet ou porte", f(h, x) { // porte minutée ; l'objet est au-dessus d'un tapis ralentisseur : le prendre fait arriver trop tard
    S(h, x, 0, 20, 0); h.pilier(x + 2 * U, 0, 1, 2); PO(h, x, 15, 0, 2.5, 1, null, { duree: 1.2, attente: 1.5 }); h.tapis(x + 7 * U, x + 11 * U, 0, -1); h.objet(x + 9 * U, 1.4);
    return { l: 20, g: 0 };
  } },
  { nom: "Coup de tête au-dessus des piques", f(h, x) { // le bouton est au plafond, juste au-dessus d'une rangée de piques : l'appuyer au sommet du saut
    S(h, x, 0, 18, 0); h.dalle(x + 5 * U, x + 10 * U, 3.4); [6, 7, 8].forEach((i) => P(h, x, i, 0)); PO(h, x, 14, 0, 7, 2.9, null, { dessous: true, attente: 1.5 }); h.objet(x + 11.5 * U, 2.2);
    return { l: 18, g: 0 };
  } },
];
