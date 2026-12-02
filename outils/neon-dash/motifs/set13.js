// Set 13 — EFFONDREMENT (PROPOSITIONS, pas encore dans le jeu) : dalles fissurées qui tombent juste après le passage, ou en vague.
// 1 : la situation hors set « effondrement » ; 2 à 10 : nouvelles.
const U = 30;
const S = (h, x, a, b, g) => h.sol(x + a * U, x + b * U, g);
const D = (h, x, a, b, g) => h.dalle(x + a * U, x + b * U, g);
const P = (h, x, i, g) => h.pique(x + i * U, g);
const F = (h, x, a, n, g, o) => h.fragile(x + a * U, g, n, o);   // n dalles fissurées à partir de a, au niveau g
// Principe : le cube avance à vitesse fixe ; tout est au-dessus du vide (pas de chemin de secours),
// et les dalles tombent à leur rythme (vagues, pièges qui cèdent juste devant, rochers) : il faut sauter au bon moment.
const PIEGE = { dt: 0.001, avance: 6 }; // piège : la case cède quand le cube est à 6 blocs, le trou s'ouvre ~3 blocs devant lui
const T = (h, x, a, n, g) => F(h, x, a, n, g, PIEGE);
module.exports = [
  { nom: "Effondrement", f(h, x) { // (hors set) pont de dalles fissurées qui tombent juste après le passage, avec un trou au milieu
    S(h, x, 0, 2, 0); F(h, x, 2, 6, 0); F(h, x, 10, 6, 0); S(h, x, 16, 19, 0);
    return { l: 19, g: 0 };
  } },
  { nom: "Pièges", f(h, x) { // pont fissuré au-dessus du vide : des trous s'ouvrent juste devant toi, à sauter
    S(h, x, 0, 3, 0); F(h, x, 3, 5, 0); T(h, x, 8, 2, 0); F(h, x, 10, 4, 0); T(h, x, 14, 3, 0); F(h, x, 17, 3, 0); T(h, x, 20, 2, 0); F(h, x, 22, 3, 0);
    h.objet(x + 15.5 * U, 2.6); S(h, x, 25, 29, 0);
    return { l: 29, g: 0 };
  } },
  { nom: "Vague rapide", f(h, x) { // au début, le choix : la bulle et l'objet (en l'air, on rate le tapis), ou le tapis accélérateur ;
    // ensuite des petites plateformes qui s'écroulent un peu au hasard : lancé par le tapis, on les passe en deux grands sauts
    S(h, x, 0, 9, 0); h.tapis(x + 3 * U, x + 9 * U, 0, 1); h.bulle(x + 4.5 * U, 1.6); h.objet(x + 8.5 * U, 4.2);
    const PL = [10, 14, 18, 22, 26], ALEA = [0.05, -0.2, 0.1, -0.05, -0.25, 0.05, 0, -0.15, 0.1, -0.1];
    let vg = null, i = 0;
    PL.forEach((a) => F(h, x, a, 2, 0, { dt: 0.01 }).forEach((f) => { // une seule vague, partie quand le cube entre dans la situation
      if (vg == null) vg = f.vague; const pa = (f.x - x) / U;
      Object.assign(f, { vague: vg, debut: x, k: Math.max(0, Math.round(100 * (pa / 11 + 0.05 + ALEA[i++ % ALEA.length]))) });
    }));
    S(h, x, 30, 34, 0);
    return { l: 34, g: 0 };
  } },
  { nom: "Effondrement en face", f(h, x) { // le pont s'effondre depuis l'autre bout, vers toi : sauter les ralentisseurs pour arriver à temps
    S(h, x, 0, 3, 0); F(h, x, 3, 20, 0, { dt: 0.1, inverse: true, retard: 1.95 }); h.tapis(x + 8 * U, x + 9.5 * U, 0, -1); h.tapis(x + 15 * U, x + 16.5 * U, 0, -1);
    h.objet(x + 12.5 * U, 1.8); S(h, x, 23, 27, 0);
    return { l: 27, g: 0 };
  } },
  { nom: "Éboulis", f(h, x) { // des rochers tombent sur le pont devant toi ; le pont s'effondre tout seul derrière, rochers compris (dans le vide)
    S(h, x, 0, 3, 0); const pont = F(h, x, 3, 18, 0, { dt: 0.09 }); h.pilierHaut(x + 2 * U, 5, 19);
    [7, 12, 17].forEach((a) => h.tombant(x + a * U, 5, 0, 1, 1, { sur: pont[a - 3].id })); h.objet(x + 9.5 * U, 2.2); S(h, x, 21, 25, 0);
    return { l: 25, g: 0 };
  } },
  { nom: "Pique et trou", f(h, x) { // un pique, et juste derrière un piège : sauter tard pour passer les deux d'un coup
    S(h, x, 0, 3, 0); F(h, x, 3, 4, 0); P(h, x, 7, 0); T(h, x, 8, 2, 0); F(h, x, 10, 4, 0);
    P(h, x, 14, 0); T(h, x, 15, 3, 0); F(h, x, 18, 3, 0); h.objet(x + 16 * U, 3); S(h, x, 21, 25, 0);
    return { l: 25, g: 0 };
  } },
  { nom: "Tremplin", f(h, x) { // en bas, des pièges ; un tremplin mène en haut, à l'objet
    S(h, x, 0, 3, 0); F(h, x, 3, 3, 0); h.tremplin(x + 5 * U, 0); F(h, x, 6, 2, 0); T(h, x, 8, 2, 0); F(h, x, 10, 3, 0); T(h, x, 13, 3, 0); F(h, x, 16, 3, 0); T(h, x, 19, 2, 0); F(h, x, 21, 3, 0);
    F(h, x, 11, 8, 4, { dt: 0.06 }); h.objet(x + 17 * U, 4.8); S(h, x, 24, 28, 0);
    return { l: 28, g: 0 };
  } },
  { nom: "Plafond bas", f(h, x) { // plafond bas : petits sauts seulement ; le pont s'effondre derrière toi, des ralentisseurs à sauter
    S(h, x, 0, 3, 0); h.pilierHaut(x + 3 * U, 2.6, 21); F(h, x, 3, 21, 0, { dt: 0.08 }); h.tapis(x + 8 * U, x + 10 * U, 0, -1); h.tapis(x + 14 * U, x + 16 * U, 0, -1); h.tapis(x + 19 * U, x + 21 * U, 0, -1);
    h.objet(x + 12 * U, 1.4); S(h, x, 24, 28, 0);
    return { l: 28, g: 0 };
  } },
  { nom: "Bulles et pièges", f(h, x) { // de grands trous s'ouvrent devant toi : rebondir sur la bulle au-dessus pour les franchir
    S(h, x, 0, 3, 0); F(h, x, 3, 4, 0); T(h, x, 7, 5, 0); h.bulle(x + 8.5 * U, 1.4); F(h, x, 12, 4, 0); T(h, x, 16, 6, 0); h.bulle(x + 17.5 * U, 1.4); F(h, x, 22, 3, 0);
    h.objet(x + 20 * U, 3.4); S(h, x, 25, 29, 0);
    return { l: 29, g: 0 };
  } },
  { nom: "Deux étages", f(h, x) { // en haut, le pont s'effondre en vague rapide (objet au bout) ; en bas, des pièges
    S(h, x, 0, 3, 0); F(h, x, 3, 3, 0); T(h, x, 6, 2, 0); F(h, x, 8, 4, 0); T(h, x, 12, 3, 0); F(h, x, 15, 4, 0); T(h, x, 19, 2, 0); F(h, x, 21, 4, 0);
    D(h, x, 4, 6, 1.6); F(h, x, 6, 18, 3, { dt: 0.08 }); h.tapis(x + 9 * U, x + 13 * U, 3, 1); h.objet(x + 22.5 * U, 3.6);
    S(h, x, 25, 29, 0);
    return { l: 29, g: 0 };
  } },
];
