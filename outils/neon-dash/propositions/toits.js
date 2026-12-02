// Proposition : « Toits » (set 2) plus dynamique — les 3 toits d'avant ; 1er toit : scie qui va et vient ; 2e toit : idem en sens inverse (les deux scies parcourent tout leur toit) ;
// 3e toit : tapis accélérateur au bout, pour sauter par-dessus les piques de la sortie ; objet au-dessus du 2e écart
const U = 30;
module.exports = [
  { nom: "Toits", f(h, x) {
    h.sol(x, x + 49 * U, 0);
    for (let k = 0; k < 3; k++) { const c = 3 + k * 14; h.pilier(x + c * U, 0, 2, 12); if (k < 2) { h.pique(x + (c + 12) * U, 0); h.pique(x + (c + 13) * U, 0); } }
    h.scieH(x + 9 * U, 2.5, 5.5, 2.4, 0, 60); // bouge tout le temps (dès qu'elle est à l'écran)
    h.scieH(x + 23 * U, 2.5, 5.5, 2.4, Math.PI, 60);
    h.tapis(x + 35 * U, x + 43 * U, 2, 1); h.pique(x + 45 * U, 0); h.pique(x + 46 * U, 0);
    h.objet(x + 30 * U, 4.4);
    return { l: 49, g: 0 };
  } },
];
