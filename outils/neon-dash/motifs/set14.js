// Set 14 — ASCENSEURS (PROPOSITIONS, pas encore dans le jeu) : plateformes qui montent et descendent (h.mobile).
// 1 : la situation hors set « ascenseurs » ; 2 à 10 : nouvelles.
const U = 30;
const S = (h, x, a, b, g) => h.sol(x + a * U, x + b * U, g);
const P = (h, x, i, g) => h.pique(x + i * U, g);
const A = (h, x, a, g, w, amp, per, ph, o) => h.mobile(x + a * U, g, w, amp, per, ph, o); // ascenseur : centre au niveau g, monte et descend de ±amp
module.exports = [
  { nom: "Ascenseurs", f(h, x) { // (hors set) trois plateformes qui montent et descendent au-dessus du vide
    S(h, x, 0, 2, 0); A(h, x, 3.5, 0.5, 3, 1.5, 2.4, 0); A(h, x, 8, 0.5, 3, 1.5, 2.6, 2); A(h, x, 12.5, 0.5, 3, 1.5, 2.2, 4); S(h, x, 17, 20, 0);
    return { l: 20, g: 0 };
  } },
  { nom: "Descente au souterrain", f(h, x) { // entrée en hauteur : soit on se laisse descendre par l'ascenseur (on attend contre le mur),
    // soit on saute la cage et le tapis accélérateur, après, nous lance plus loin ; en bas, un souterrain (bloc qui tombe, objet) ;
    // au bout : on monte l'escalier, ou on continue tout droit dessous (tapis accélérateur) jusqu'à un ascenseur qui remonte tout en haut
    S(h, x, 0, 3, 0); S(h, x, 3, 9, 2);                                                                // entrée haute
    A(h, x, 9, -0.25, 3, 2.25, 3, 0, { traverse: true }); S(h, x, 9, 12, -2.5);                       // cage : l'ascenseur va de 2 à -2,5
    h.pilier(x + 12 * U, 0.5, 1.5, 10); h.tapis(x + 12 * U, x + 17 * U, 2, 1);                       // toit du souterrain (niveau 2) ; tapis après l'ascenseur
    S(h, x, 12, 35, -2.5); h.tombant(x + 17.5 * U, 0.5, -2.5, 1, 1, { delai: 0.5 }); h.objet(x + 16.5 * U, -1.4);
    [-0.5, 0.5, 1.5, 2.5, 3.5].forEach((g, i) => h.dalle(x + (22 + 2 * i) * U, x + (24 + 2 * i) * U, g)); // escalier (marches suspendues)
    h.tapis(x + 23 * U, x + 31 * U, -2.5, 1);                                                          // dessous : tapis accélérateur
    A(h, x, 32, 0.55, 3, 3.05, 3, 1, { traverse: true });                                             // ascenseur du bout : de -2,5 à 3,6
    S(h, x, 35, 40, 3.5);
    return { l: 40, g: 3.5 };
  } },
  { nom: "Montée en ascenseurs", f(h, x) { // des ascenseurs de plus en plus hauts : on monte jusqu'à un sol plus haut
    S(h, x, 0, 3, 0); A(h, x, 4, 0.8, 3, 1, 2.4, 0); A(h, x, 9, 2, 3, 1, 2.4, 2); A(h, x, 14, 3.2, 3, 1, 2.4, 4); S(h, x, 19, 23, 3);
    h.objet(x + 15.5 * U, 5.4);
    return { l: 23, g: 3 };
  } },
  { nom: "Cage d'ascenseur", f(h, x) { // un mur barre le passage : l'ascenseur part du sol et nous monte dans un couloir ;
    // en haut, une scie à moitié dans le sol à sauter, puis un grand trou : on se laisse tomber sur une petite bulle, l'objet juste au-dessus, et on rebondit jusqu'en face
    S(h, x, 0, 8, 0); A(h, x, 5, 2.55, 3, 2.55, 2.6, 0, { traverse: true });   // l'ascenseur va du sol (0) à 5,1
    h.pilier(x + 8 * U, -4, 9, 8); h.pilierHaut(x + 3 * U, 7.2, 13);             // mur du couloir jusqu'en bas (sol du couloir au niveau 5) et plafond
    h.scie(x + 12 * U, 5, 0, 2); h.m.scies[h.m.scies.length - 1].sous = true;    // scie à moitié enfoncée dans le sol
    h.bulle(x + 19 * U, 1.5); h.objet(x + 20.5 * U, 4.2);                        // grand trou (16 → 24) : bulle en bas, objet un peu plus haut
    S(h, x, 24, 32, 0);
    return { l: 32, g: 0 };
  } },
  { nom: "Contretemps", f(h, x) { // deux ascenseurs côte à côte, l'un monte quand l'autre descend : passer de l'un à l'autre pour atteindre l'objet
    S(h, x, 0, 3, 0); A(h, x, 4, 1.5, 3, 1.5, 2.6, 0); A(h, x, 8, 1.5, 3, 1.5, 2.6, Math.PI); A(h, x, 12, 1.5, 3, 1.5, 2.6, 0); h.objet(x + 13.5 * U, 4.6); S(h, x, 17, 20, 0);
    return { l: 20, g: 0 };
  } },
  { nom: "Bulle en haut", f(h, x) { // en haut de sa course, l'ascenseur amène près d'une bulle : rebond vers l'objet très haut
    S(h, x, 0, 3, 0); A(h, x, 4, 1.2, 3, 1.4, 2.6, 0); h.bulle(x + 9 * U, 3.6); h.objet(x + 11 * U, 6); A(h, x, 11, 0.8, 3, 1, 2.2, 1); S(h, x, 16, 20, 0);
    return { l: 20, g: 0 };
  } },
  { nom: "Ascenseurs rapides", f(h, x) { // petits ascenseurs qui montent et descendent vite, au-dessus du vide
    S(h, x, 0, 2, 0); [3, 6.5, 10, 13.5].forEach((a, k) => A(h, x, a, 0.6, 2, 1.2, 1.3, k * 1.6)); h.objet(x + 11 * U, 3.4); S(h, x, 17, 20, 0);
    return { l: 20, g: 0 };
  } },
  { nom: "Ascenseur et scie", f(h, x) { // une scie va et vient au-dessus de l'ascenseur : monter quand elle est loin
    S(h, x, 0, 3, 0); A(h, x, 4, 1, 4, 1.4, 2.6, 0); h.scieH(x + 6 * U, 3.6, 2, 1.8, 0, 10); A(h, x, 10, 1, 3, 1, 2.2, 2); h.objet(x + 6 * U, 4.6); S(h, x, 15, 19, 0);
    return { l: 19, g: 0 };
  } },
  { nom: "Ascenseur laser", f(h, x) { // un laser horizontal clignote à mi-hauteur : traverser sur l'ascenseur quand il est éteint
    S(h, x, 0, 3, 0); A(h, x, 4, 1, 3, 1.4, 2.4, 0); A(h, x, 9, 1, 3, 1.4, 2.4, 2); h.laserH(x + 3 * U, x + 14 * U, 2.2, 1.6, 0); S(h, x, 14, 18, 0); h.objet(x + 10.5 * U, 3.6);
    return { l: 18, g: 0 };
  } },
  { nom: "Deux étages", f(h, x) { // en bas, le sol avec des piques ; en haut, une file d'ascenseurs qui mène à l'objet
    S(h, x, 0, 26, 0); [8, 13, 18].forEach((i) => P(h, x, i, 0)); A(h, x, 3, 1.6, 3, 1, 2.4, 0); A(h, x, 8, 3, 3, 1, 2.4, 2); A(h, x, 13, 3.4, 3, 1, 2.4, 4); A(h, x, 18, 3, 3, 1, 2.4, 0.5);
    h.objet(x + 21.5 * U, 4.6);
    return { l: 26, g: 0 };
  } },
];
