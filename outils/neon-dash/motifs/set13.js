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
const G7 = (o) => Object.assign({ garde: true }, o); // 7 : les dalles tombées ne reviennent pas après une chute
const HAUT7 = { dt: 0.04, avance: 6 }, TROU10 = 5, AV4 = 1.65, HT10 = 4.4; // 10 : en haut, trop haut pour y monter du sol (on y va par la bulle)
module.exports = [
  { nom: "Plafond qui descend", f(h, x) { // le pont s'effondre derrière toi, le plafond descend : des sauts de plus en plus petits par-dessus les ralentisseurs ;
    // derrière toi, chaque morceau de plafond tombe et se range en escalier ; si on tombe, on recommence en montant l'escalier jusqu'à l'objet du haut
    S(h, x, 0, 3, 0); h.pilierHaut(x + 3 * U, 8, 24); F(h, x, 3, 24, 0, { dt: 0.082, garde: true });
    [4.4, 3.8, 3.2, 2.6, 2.1, 1.6].forEach((g, i) => h.tombant(x + (3 + 4 * i) * U, 8, i - (8 - g), 4, 8 - g, { apres: true, vit: 6, porteur: true, garde: true, zone: x + 3 * U }));
    h.tapis(x + 6 * U, x + 9 * U, 0, -1); h.tapis(x + 13 * U, x + 16 * U, 0, -1); h.tapis(x + 20 * U, x + 22 * U, 0, -1);
    h.objet(x + 25 * U, 6.4); S(h, x, 27, 31, 0);
    return { l: 31, g: 0 };
  } },
  { nom: "Pièges", f(h, x) { // pont fissuré au-dessus du vide : des trous s'ouvrent juste devant toi, à sauter
    S(h, x, 0, 3, 0); F(h, x, 3, 5, 0); T(h, x, 8, 2, 0); F(h, x, 10, 4, 0); T(h, x, 14, 3, 0); F(h, x, 17, 3, 0); T(h, x, 20, 2, 0); F(h, x, 22, 3, 0);
    h.objet(x + 15.5 * U, 2.6); S(h, x, 25, 29, 0);
    return { l: 29, g: 0 };
  } },
  { nom: "Vague rapide", f(h, x) { // au début, le choix : la bulle et l'objet (en l'air, on rate le tapis), ou le tapis accélérateur ;
    // ensuite des petites plateformes qui s'écroulent un peu au hasard : lancé par le tapis, on les passe en deux grands sauts ;
    // si on tombe : la crevasse (piques, rebord), plus lent mais passable
    S(h, x, 0, 9, 0); h.tapis(x + 3 * U, x + 9 * U, 0, 1); h.bulle(x + 4.5 * U, 1.6); h.objet(x + 8.5 * U, 4.2);
    const PL = [10, 14, 18, 22, 26], ALEA = [0.05, -0.2, 0.1, -0.05, -0.25, 0.05, 0, -0.15, 0.1, -0.1];
    let vg = null, i = 0;
    PL.forEach((a) => F(h, x, a, 2, 0, { dt: 0.01 }).forEach((f) => { // une seule vague, partie quand le cube entre dans la situation
      if (vg == null) vg = f.vague; const pa = (f.x - x) / U;
      Object.assign(f, { vague: vg, debut: x, k: Math.max(0, Math.round(100 * (pa / 11 + 0.05 + ALEA[i++ % ALEA.length]))) });
    }));
    S(h, x, 9, 30, -2); [14, 19, 24].forEach((a) => P(h, x, a, -2)); // en bas, une crevasse avec des petits piques ; au bout, un rebord à remonter
    S(h, x, 30, 34, 0);
    return { l: 34, g: 0 };
  } },
  { nom: "Course", f(h, x) { // en bas, un parcours de piliers et de piques ; en haut, une plateforme qui s'effondre à la vitesse du cube :
    // depuis le grand pilier, on peut sauter dessus et filer tout droit jusqu'à l'objet du bout
    S(h, x, 0, 29, 0); h.pilier(x + 5 * U, 0, 1, 1); h.pilier(x + 11 * U, 0, 2.5, 1); P(h, x, 15, 0); P(h, x, 18, 0); h.pilier(x + 21 * U, 0, 1, 1); P(h, x, 24, 0);
    F(h, x, 8, 17, 5, { dt: 0.25, avance: 15 }); h.objet(x + 24 * U, 5.8);
    // une seule vague, un peu plus lente que le cube : elle part devant lui, et il la rattrape en sautant du grand pilier
    return { l: 29, g: 0 };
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
  { nom: "Tremplin", f(h, x) { // un tapis accélérateur lance sur le tremplin ; en haut, la plateforme s'effondre très vite :
    // il faut garder l'élan du tapis pour atteindre l'objet au bout ; en bas, des pièges
    S(h, x, 0, 6, 0); h.tapis(x + 0.5 * U, x + 5 * U, 0, 1); h.tremplin(x + 5 * U, 0); F(h, x, 8, 2, 0, G7(PIEGE)); S(h, x, 10, 13, 0); F(h, x, 13, 3, 0, G7(PIEGE)); S(h, x, 16, 19, 0); F(h, x, 19, 2, 0, G7(PIEGE)); S(h, x, 21, 24, 0); // en bas : les pièges cèdent, les plateformes entre eux restent toujours
    F(h, x, 11, 8, 4, G7(HAUT7)); h.objet(x + 17 * U, 4.8); S(h, x, 24, 28, 0);
    return { l: 28, g: 0 };
  } },
  { nom: "Écrasement", f(h, x) { // le pont s'effondre derrière toi ; le plafond tombe doucement et comble les trous (on remarche dessus après une chute) ;
    // l'objet du bout n'est accessible qu'au premier passage réussi : ensuite il est enfoui sous le plafond tombé
    const GA = { garde: true };
    S(h, x, 0, 3, 0); h.pilierHaut(x + 3 * U, 7, 20); F(h, x, 3, 20, 0, { dt: 0.082, garde: true });
    h.tapis(x + 8 * U, x + 11 * U, 0, -1); h.tapis(x + 15 * U, x + 18 * U, 0, -1);
    for (let a = 3; a < 21; a += 2) h.tombant(x + a * U, 7, -1, 2, 1, { delai: 0.02, vit: 2, porteur: true, garde: true });
    h.tombant(x + 21 * U, 7, -1, 1, 2, { delai: 3.13, vit: 1.2, porteur: true, garde: true }); h.tombant(x + 22 * U, 7, -1, 1, 1, { delai: 0.02, vit: 2, porteur: true, garde: true });
    h.objet(x + 21.5 * U, 0.5); S(h, x, 23, 27, 0);
    return { l: 27, g: 0 };
  } },
  { nom: "Bulles et pièges", f(h, x) { // de grands trous s'ouvrent devant toi : rebondir sur la bulle au-dessus pour les franchir
    S(h, x, 0, 3, 0); F(h, x, 3, 4, 0); T(h, x, 7, 5, 0); h.bulle(x + 8.5 * U, 1.4); F(h, x, 12, 4, 0); T(h, x, 16, 6, 0); h.bulle(x + 17.5 * U, 1.4); F(h, x, 22, 3, 0);
    h.objet(x + 20 * U, 3.4); S(h, x, 25, 29, 0);
    return { l: 29, g: 0 };
  } },
  { nom: "Deux étages", f(h, x) { // en haut : le pont s'effondre en vague ; dès qu'on monte sur le tapis, un grand trou s'ouvre devant :
    // réflexe, sauter sur la plateforme de l'objet ; en bas : le sol, une scie et un pique
    S(h, x, 0, 29, 0); P(h, x, 9, 0); h.scieH(x + 19 * U, 0.5, 2, 1.6, 0, 8); // scie qui va et vient (±2 blocs)
    h.bulle(x + 1.5 * U, 2.2); F(h, x, 4, 10, HT10, { dt: 0.08 }); h.tapis(x + 9 * U, x + 13 * U, HT10, 1); F(h, x, 14, TROU10, HT10, { dt: 0.001, avance: 5 });
    F(h, x, 14 + TROU10, 24 - 14 - TROU10, HT10, { dt: 0.08 }); h.objet(x + 22.5 * U, HT10 + 1);
    return { l: 29, g: 0 };
  } },
];
