// Set 13 — EFFONDREMENT (PROPOSITIONS, pas encore dans le jeu) : dalles fissurées qui tombent juste après le passage, ou en vague.
// 1 : la situation hors set « effondrement » ; 2 à 10 : nouvelles.
const U = 30;
const S = (h, x, a, b, g) => h.sol(x + a * U, x + b * U, g);
const D = (h, x, a, b, g) => h.dalle(x + a * U, x + b * U, g);
const P = (h, x, i, g) => h.pique(x + i * U, g);
const F = (h, x, a, n, g, o) => h.fragile(x + a * U, g, n, o);   // n dalles fissurées à partir de a, au niveau g
// Principe : le cube avance tout seul ; les dalles fissurées comptent quand quelque chose ralentit, bloque, ou oblige à repartir vite.
module.exports = [
  { nom: "Effondrement", f(h, x) { // (hors set) pont de dalles fissurées qui tombent juste après le passage, avec un trou au milieu
    S(h, x, 0, 2, 0); F(h, x, 2, 6, 0); F(h, x, 10, 6, 0); S(h, x, 16, 19, 0);
    return { l: 19, g: 0 };
  } },
  { nom: "Murets", f(h, x) { // pont fissuré avec trois petits murets : se cogner = s'arrêter = la dalle tombe sous soi
    S(h, x, 0, 3, 0); F(h, x, 3, 20, 0); [7, 12, 17].forEach((a) => h.pilier(x + a * U, 0, 1, 1)); h.objet(x + 14.5 * U, 2.2);
    S(h, x, 23, 27, 0);
    return { l: 27, g: 0 };
  } },
  { nom: "Perchoirs", f(h, x) { // en haut, des perchoirs d'une seule dalle fissurée : se poser et ressauter aussitôt, l'objet au bout ;
    // en bas, le sol avec deux piques
    S(h, x, 0, 30, 0); [[6, 1.6], [10, 2.6], [14, 3.4], [18, 3.4]].forEach(([a, g]) => F(h, x, a, 1, g));
    h.objet(x + 21 * U, 4.2); P(h, x, 11, 0); P(h, x, 19, 0);
    return { l: 30, g: 0 };
  } },
  { nom: "Vague et tapis", f(h, x) { // le pont s'effondre en vague derrière toi ; des tapis ralentisseurs dessus : les sauter pour ne pas être rattrapé
    S(h, x, 0, 3, 0); F(h, x, 3, 24, 0, { dt: 0.092 }); h.tapis(x + 8 * U, x + 11 * U, 0, -1); h.tapis(x + 16 * U, x + 19 * U, 0, -1);
    S(h, x, 27, 31, 0);
    return { l: 31, g: 0 };
  } },
  { nom: "Effondrement en face", f(h, x) { // le pont s'effondre depuis l'autre bout, vers toi ; des tapis ralentisseurs à sauter pour arriver à temps
    S(h, x, 0, 3, 0); F(h, x, 3, 20, 0, { dt: 0.1, inverse: true, retard: 1.95 }); h.tapis(x + 8 * U, x + 9.5 * U, 0, -1); h.tapis(x + 15 * U, x + 16.5 * U, 0, -1);
    h.objet(x + 12.5 * U, 1.8); S(h, x, 23, 27, 0);
    return { l: 27, g: 0 };
  } },
  { nom: "Bulles fissurées", f(h, x) { // bulle → petite dalle fissurée → bulle… au-dessus du vide : enchaîner sans s'arrêter
    S(h, x, 0, 3, 0); h.bulle(x + 5 * U, 1.4); F(h, x, 7, 1, 1.4); h.bulle(x + 10 * U, 2.6); F(h, x, 12, 1, 2.4);
    h.bulle(x + 15 * U, 3.4); F(h, x, 17, 2, 2.8); h.objet(x + 18 * U, 3.4); S(h, x, 21, 25, 0);
    return { l: 25, g: 0 };
  } },
  { nom: "Éboulis", f(h, x) { // des rochers tombent du plafond sur le pont fissuré devant toi : les sauter, sinon on s'arrête et on tombe
    S(h, x, 0, 3, 0); const pont = F(h, x, 3, 18, 0); h.pilierHaut(x + 2 * U, 5, 19);
    [7, 12, 17].forEach((a) => h.tombant(x + a * U, 5, 0, 1, 1, { sur: pont[a - 3].id })); h.objet(x + 9.5 * U, 2.2); S(h, x, 21, 25, 0);
    return { l: 25, g: 0 };
  } },
  { nom: "Tremplin fragile", f(h, x) { // un tremplin posé sur des dalles fissurées, juste après un tapis ralentisseur : le prendre du premier coup
    S(h, x, 0, 4, 0); F(h, x, 4, 4, 0); h.tapis(x + 4 * U, x + 6 * U, 0, -1); h.tremplin(x + 6.5 * U, 0); D(h, x, 11, 16, 4); h.objet(x + 14 * U, 4.6);
    F(h, x, 8, 10, 0); S(h, x, 18, 22, 0);
    return { l: 22, g: 0 };
  } },
  { nom: "Zigzag", f(h, x) { // une seule dalle fissurée à chaque marche, en haut, en bas, en haut… : pas le temps de s'arrêter
    S(h, x, 0, 3, 0); [[5, 1.2], [8.5, 0.2], [12, 1.6], [15.5, 0.6], [19, 2]].forEach(([a, g]) => F(h, x, a, 1, g));
    h.objet(x + 19.5 * U, 2.6); S(h, x, 22, 26, 0);
    return { l: 26, g: 0 };
  } },
  { nom: "Deux ponts", f(h, x) { // deux ponts : en haut, il s'effondre en vague derrière toi avec un muret, l'objet au bout ; en bas, sol normal avec piques
    S(h, x, 0, 30, 0); D(h, x, 4, 6, 1.2); F(h, x, 6, 18, 2.6, { dt: 0.105 }); h.pilier(x + 15 * U, 2.6, 1, 1);
    h.objet(x + 22.5 * U, 3.2); P(h, x, 10, 0); P(h, x, 17, 0); P(h, x, 21, 0);
    return { l: 30, g: 0 };
  } },
];
