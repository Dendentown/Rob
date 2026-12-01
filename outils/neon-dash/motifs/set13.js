// Set 13 — EFFONDREMENT (PROPOSITIONS, pas encore dans le jeu) : dalles fissurées qui tombent juste après le passage, ou en vague.
// 1 : la situation hors set « effondrement » ; 2 à 10 : nouvelles.
const U = 30;
const S = (h, x, a, b, g) => h.sol(x + a * U, x + b * U, g);
const D = (h, x, a, b, g) => h.dalle(x + a * U, x + b * U, g);
const P = (h, x, i, g) => h.pique(x + i * U, g);
const F = (h, x, a, n, g, o) => h.fragile(x + a * U, g, n, o);   // n dalles fissurées à partir de a, au niveau g
module.exports = [
  { nom: "Effondrement", f(h, x) { // (hors set) pont de dalles fissurées qui tombent juste après le passage, avec un trou au milieu
    S(h, x, 0, 2, 0); F(h, x, 2, 6, 0); F(h, x, 10, 6, 0); S(h, x, 16, 19, 0);
    return { l: 19, g: 0 };
  } },
  { nom: "Escalier fissuré", f(h, x) { // un escalier de dalles fissurées qui monte vers l'objet : ne pas s'arrêter
    S(h, x, 0, 3, 0); F(h, x, 4, 3, 1.2); F(h, x, 8, 3, 2.4); F(h, x, 12, 3, 3.6); h.objet(x + 14 * U, 4.2);
    F(h, x, 16, 3, 2.4); F(h, x, 20, 3, 1.2); S(h, x, 24, 28, 0);
    return { l: 28, g: 0 };
  } },
  { nom: "Deux ponts", f(h, x) { // deux ponts fissurés l'un au-dessus de l'autre : en haut l'objet, en bas plus sûr
    S(h, x, 0, 4, 0); F(h, x, 4, 16, 0); F(h, x, 6, 12, 2.6); h.objet(x + 12 * U, 3.2); S(h, x, 20, 24, 0);
    return { l: 24, g: 0 };
  } },
  { nom: "Îlots", f(h, x) { // petits îlots de deux dalles fissurées au-dessus du vide
    S(h, x, 0, 3, 0); [5, 9, 13, 17].forEach((a, k) => F(h, x, a, 2, k % 2 ? 0.8 : 0)); h.objet(x + 14 * U, 1.8); S(h, x, 21, 25, 0);
    return { l: 25, g: 0 };
  } },
  { nom: "Vague", f(h, x) { // un long pont qui s'effondre en vague derrière toi dès que tu montes dessus : ne pas ralentir (piques)
    S(h, x, 0, 3, 0); F(h, x, 3, 22, 0, { dt: 0.11 }); P(h, x, 9, 0.4); P(h, x, 16, 0.4); S(h, x, 25, 29, 0);
    return { l: 29, g: 0 };
  } },
  { nom: "Bulles et ruines", f(h, x) { // de grands trous entre des morceaux de pont fissurés : des bulles pour traverser
    S(h, x, 0, 3, 0); F(h, x, 3, 3, 0); h.bulle(x + 8 * U, 1.6); F(h, x, 10, 3, 0.6); h.bulle(x + 15 * U, 2.2); F(h, x, 17, 3, 1.2);
    h.objet(x + 15 * U, 3.6); S(h, x, 22, 26, 0);
    return { l: 26, g: 0 };
  } },
  { nom: "Éboulis", f(h, x) { // un pont fissuré sous un plafond : des rochers tombent dessus et cassent les dalles
    S(h, x, 0, 3, 0); const pont = F(h, x, 3, 16, 0); h.pilierHaut(x + 2 * U, 5, 18);
    h.tombant(x + 8 * U, 5, 0, 1, 1, { sur: pont[5].id }); h.tombant(x + 14 * U, 5, 0, 1, 1, { sur: pont[11].id }); S(h, x, 19, 23, 0);
    return { l: 23, g: 0 };
  } },
  { nom: "Tremplin fragile", f(h, x) { // un tremplin posé sur une dalle fissurée : il faut le prendre du premier coup
    S(h, x, 0, 4, 0); F(h, x, 4, 3, 0); h.tremplin(x + 5.5 * U, 0); D(h, x, 11, 16, 4); h.objet(x + 14 * U, 4.6);
    F(h, x, 8, 10, 0); S(h, x, 18, 22, 0);
    return { l: 22, g: 0 };
  } },
  { nom: "Zigzag", f(h, x) { // dalles fissurées en haut, en bas, en haut… au-dessus du vide
    S(h, x, 0, 3, 0); [[4, 1.2], [7.5, 0], [11, 1.6], [14.5, 0.4], [18, 2]].forEach(([a, g]) => F(h, x, a, 2.5, g));
    h.objet(x + 19 * U, 2.6); S(h, x, 22, 26, 0);
    return { l: 26, g: 0 };
  } },
  { nom: "Effondrement en face", f(h, x) { // le pont s'effondre depuis l'autre bout, vers toi : traverser avant que la vague te rejoigne
    S(h, x, 0, 3, 0); F(h, x, 3, 20, 0, { dt: 0.09, inverse: true }); h.objet(x + 13 * U, 0.6); S(h, x, 23, 27, 0);
    return { l: 27, g: 0 };
  } },
];
