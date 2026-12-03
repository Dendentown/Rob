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
const PLAF7 = 6.0, OBJ7 = 5.1; // 7 : plafond à plaques rouges (un petit saut passe dessous, un grand le touche), objet collé dessous
const B9 = [9, 3.4, 12.8, 1.3], I9 = [0, 5.9, 0, 3.2], SOL9 = 16.5; // 9 : bulles (x, niveau) et interrupteurs au plafond (x, niveau), sol d'arrivée
const B8 = [3.3, 2.2], H8 = 5.2, BB8 = [12, 7.8]; // 8 : bulle vers la plateforme du haut, hauteur de la plateforme (l'objet est hors d'atteinte d'en bas)
const DUREE10 = 1.88; // 10 : en bas (tapis) ~1,4 s ; en haut parfait ~1,85 s (passe) ; en haut en touchant un pique ~2,03 s (trop tard)
const DUREE3 = 1.5; // porte minutée du 3 : en sautant les 3 piques on arrive à temps ; se cogner à un pique fait arriver trop tard
const BT = (h, x, a, g, p, o) => h.bouton(x + a * U, g, p, o);
module.exports = [
  { nom: "Trois interrupteurs", f(h, x) { // porte violette à 3 verrous : 3 interrupteurs au plafond, à des hauteurs différentes ; sauter au bon moment et à la bonne hauteur
    S(h, x, 0, 23, 0);
    const p = PO(h, x, 19, 0, null, null, null, { verrous: 3, attente: 2 });
    [[4, 2.7], [9, 3.4], [14, 4.1]].forEach(([a, g]) => { h.pilierHaut(x + a * U, g, 2); BT(h, x, a + 0.5, g, p, { dessous: true }); });
    return { l: 23, g: 0 };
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
  { nom: "Haut ou bas", f(h, x) { // le choix : en haut, une porte rouge ; une plaque rouge au sol, un long plafond couvert de plaques rouges avec l'objet au milieu,
    // juste sous le plafond (s'en approcher sans le toucher), une plaque au sol ; en bas, un tapis accélérateur puis un interrupteur au plafond qui soulève la porte du bas
    S(h, x, 0, 27, 0); h.dalle(x + 5 * U, x + 23 * U, 2.6);                                   // plateforme du haut (dessus 2,6, dessous 2,1)
    const r = PO(h, x, 21, 2.6, null, null, null, { inverse: true, attente: 2 });           // porte rouge (en haut)
    BT(h, x, 7.5, 2.6, r);                                                                  // plaque rouge au sol
    h.pilierHaut(x + 11 * U, PLAF7, 5); for (let a = 11; a < 16; a++) BT(h, x, a, PLAF7, r, { dessous: true }); // long plafond couvert de plaques
    h.objet(x + 13.5 * U, OBJ7);                                                             // l'objet, au milieu, collé au plafond
    h.tapis(x + 6 * U, x + 18 * U, 0, 1); PO(h, x, 22, 0, 18.5, 2.1, 2.1, { dessous: true, attente: 1.5 }); // en bas : tapis, interrupteur au plafond, porte
    return { l: 27, g: 0 };
  } },
  { nom: "Deux chemins, deux portes", f(h, x) { // en haut (par la bulle) : une plateforme fissurée qui s'effondre derrière toi ; un trou s'ouvre devant à mesure qu'on avance ;
    // bouton de la porte verte du haut ; dessous, au même endroit, le bouton de la porte verte du bas : il part avec la plateforme ;
    // l'objet est juste sous le trou, hors d'atteinte d'en bas : en tombant dedans on l'attrape, et la bulle à côté permet de remonter (sinon il faut forcer la porte du bas)
    S(h, x, 0, 25, 0); h.bulle(x + B8[0] * U, B8[1]); h.pilier(x + 6 * U, 0, 1.2, 1.5);    // bulle ; marche pour atteindre le bouton vert d'en bas
    h.dalle(x + 6 * U, x + 8 * U, H8); const pl = h.fragile(x + 8 * U, H8, 6, { dt: 0.1 }); // début solide, puis plateforme fissurée (8 → 14)
    h.fragile(x + 14 * U, H8, 3, { dt: 0.001, avance: 6 }); h.fragile(x + 17 * U, H8, 1, { dt: 0.1 }); h.dalle(x + 18 * U, x + 22 * U, H8); // trou qui s'ouvre devant (14 → 17)
    PO(h, x, 20, H8, 8.5, H8, null, { attente: 1.5 });                                       // porte du haut (verte), bouton à 8,5
    const pv = PO(h, x, 20, 0, null, null, H8 - 0.5, { attente: 1.5 }); BT(h, x, 8.5, H8 - 0.5, pv, { dessous: true, sur: pl[0].id }); // porte verte, bouton dessous au même endroit
    h.objet(x + 15.5 * U, H8 - 0.6); h.bulle(x + BB8[0] * U, BB8[1]);                         // l'objet juste sous le trou ; une bulle en hauteur avant le trou : la prendre, garder son double saut, tomber sur l'objet, puis remonter
    return { l: 25, g: 0 };
  } },
  { nom: "Interrupteurs en bulles", f(h, x) { // départ en hauteur, puis le vide : sauter sur une bulle et taper le 1er interrupteur au plafond (double saut),
    // retomber plus bas sur une 2e bulle, re-double saut pour le 2e interrupteur (plus bas), atterrir : la porte violette s'ouvre
    S(h, x, 0, 2, 0); S(h, x, 2, 7, 2.5);                                                    // départ en hauteur
    const p = PO(h, x, 25, 0, null, null, null, { verrous: 2, attente: 2 });
    for (const k of [0, 2]) { const d0 = k ? 0.5 : -0.5; h.bulle(x + B9[k] * U, B9[k + 1]); h.pilierHaut(x + (B9[k] + d0) * U, I9[k + 1], 3); BT(h, x, B9[k] + d0, I9[k + 1], p, { dessous: true, w: 3 * U }); } // un plafond de 3 au-dessus de chaque bulle (le 2e un peu après), interrupteur sur tout le plafond
    S(h, x, SOL9, 29, 0);                                                                     // atterrissage, puis la porte
    return { l: 29, g: 0 };
  } },
  { nom: "Course minutée", f(h, x) { // le bouton ouvre la porte cyan pour peu de temps ; deux chemins : en bas, facile, un tapis accélérateur fait arriver à temps ;
    // en haut, plus dur (bulles, plateformes, piques) avec l'objet au bout, mais sans tapis : on arrive après la fin du minuteur et il faut attendre
    S(h, x, 0, 28, 0); h.pilier(x + 1.5 * U, 0, 1, 2);
    PO(h, x, 23, 0, 2, 1, null, { duree: DUREE10, attente: 1.5 });
    h.tapis(x + 5 * U, x + 19 * U, 0, 1);                                                                   // en bas : tapis accélérateur
    h.bulle(x + 4.5 * U, 2.2); h.dalle(x + 6 * U, x + 10 * U, 3.2); P(h, x, 8, 3.2);                         // en haut : bulle, plateforme et son pique
    h.bulle(x + 11.5 * U, 4.6); h.dalle(x + 13 * U, x + 19 * U, 4.6); P(h, x, 16.5, 4.6);       // bulle, plateforme plus haute et sa scie
    h.objet(x + 20 * U, 6);                                                                                // l'objet au bout
    return { l: 28, g: 0 };
  } },
];
