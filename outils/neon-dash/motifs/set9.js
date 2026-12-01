// Set 9 — SOUTERRAIN (PROPOSITIONS, pas encore dans le jeu) : passages en dessous, toits, galeries basses
const U = 30;
const S = (h, x, a, b, g) => h.sol(x + a * U, x + b * U, g);           // sol (jusqu'en bas)
const T = (h, x, a, b, gBas) => h.pilierHaut(x + a * U, gBas, b - a);  // plafond / toit qui descend du haut
const R = (h, x, a, b, g, ep) => h.pilier(x + a * U, g - (ep || 1), ep || 1, b - a); // dalle épaisse (dessus au niveau g)
module.exports = [
  { nom: "Souterrain", f(h, x) { // la situation hors set actuelle : toit à piques + pilier, objet dessous
    S(h, x, 0, 3, 2); S(h, x, 3, 19, 0);
    R(h, x, 5, 16, 3.5); h.pique(x + 8 * U, 0); h.pique(x + 12 * U, 0);
    for (let i = 6; i <= 14; i++) if (i < 10 || i > 11) h.pique(x + i * U, 3.5);
    h.pilier(x + 10 * U, 3.5, 2, 2); h.objet(x + 10 * U, 1.2);
    S(h, x, 19, 21, 1); S(h, x, 21, 24, 2);
    return { l: 24, g: 2 };
  } },
  { nom: "Galerie basse", f(h, x) { // plafond bas : que des petits sauts par-dessus les piques
    S(h, x, 0, 26, 0); T(h, x, 4, 22, 1.9);
    h.pique(x + 8 * U, 0); h.pique(x + 13 * U, 0); h.pique(x + 14 * U, 0); h.pique(x + 19 * U, 0);
    h.objet(x + 16.5 * U, 0.6);
    return { l: 26, g: 0 };
  } },
  { nom: "Terrier", f(h, x) { // sous le toit, un trou dans le toit : on remonte chercher l'objet dessus puis on redescend
    S(h, x, 0, 28, 0); R(h, x, 4, 11, 2.6); R(h, x, 13, 24, 2.6);
    h.bulle(x + 12 * U, 1.4); h.objet(x + 17 * U, 3.1);
    h.pique(x + 7 * U, 0); h.pique(x + 18 * U, 0);
    for (let i = 20; i <= 23; i++) h.pique(x + i * U, 2.6);
    return { l: 28, g: 0 };
  } },
  { nom: "Double fond", f(h, x) { // dessus : piques ; dessous : tapis rapide
    S(h, x, 0, 26, 0); R(h, x, 4, 22, 2.6);
    h.tapis(x + 5 * U, x + 21 * U, 0, 1);
    for (let i = 7; i <= 19; i += 4) h.pique(x + i * U, 2.6);
    h.objet(x + 13 * U, 0.6);
    return { l: 26, g: 0 };
  } },
  { nom: "Galerie à trous", f(h, x) { // plafond bas et trous dans le sol : sauts courts et précis
    S(h, x, 0, 6, 1); S(h, x, 8, 12, 1); S(h, x, 14, 18, 1); S(h, x, 20, 26, 1);
    T(h, x, 4, 22, 2.9); h.objet(x + 16 * U, 1.6);
    return { l: 26, g: 1 };
  } },
  { nom: "Cheminée", f(h, x) { // on passe sous un toit puis on remonte par un puits avec deux bulles
    S(h, x, 0, 26, 0); R(h, x, 3, 14, 2.4); h.pilier(x + 16 * U, 0, 5, 1);
    T(h, x, 14, 15.3, 7); h.bulle(x + 14.6 * U, 1.2); h.bulle(x + 14.6 * U, 3.4);
    R(h, x, 16, 20, 5); h.objet(x + 19 * U, 5.5);
    return { l: 26, g: 0 };
  } },
  { nom: "Plongée", f(h, x) { // depuis le haut on plonge dans la galerie, on ressort par des marches
    S(h, x, 0, 5, 3); S(h, x, 5, 20, 0); R(h, x, 7, 17, 3.2);
    h.pique(x + 10 * U, 0); h.pique(x + 14 * U, 0); h.objet(x + 12 * U, 1.2);
    S(h, x, 20, 22, 1); S(h, x, 22, 24, 2); S(h, x, 24, 27, 3);
    return { l: 27, g: 3 };
  } },
  { nom: "Tunnel à scie", f(h, x) { // une scie descend du plafond du tunnel : passer au bon moment
    S(h, x, 0, 24, 0); T(h, x, 5, 19, 2.6);
    h.scieSync(x + 12 * U, 1.6, 1.1, 1.6, 0, 9); h.objet(x + 16 * U, 0.6);
    return { l: 24, g: 0 };
  } },
  { nom: "Stalactites", f(h, x) { // galerie dont les stalactites tombent derrière le premier
    S(h, x, 0, 24, 0); T(h, x, 4, 20, 3);
    h.stalactite(x + 8 * U, 3, 0); h.stalactite(x + 12 * U, 3, 0); h.stalactite(x + 16 * U, 3, 0);
    h.objet(x + 14 * U, 0.6);
    return { l: 24, g: 0 };
  } },
  { nom: "Deux galeries", f(h, x) { // deux étages de tunnels : en bas l'objet, en haut plus rapide
    S(h, x, 0, 28, 0); R(h, x, 5, 23, 2.4); T(h, x, 5, 23, 4.6);
    h.pique(x + 10 * U, 0); h.pique(x + 11 * U, 0); h.pique(x + 17 * U, 0);
    h.pique(x + 14 * U, 2.4); h.objet(x + 14 * U, 0.6);
    return { l: 28, g: 0 };
  } },
];
