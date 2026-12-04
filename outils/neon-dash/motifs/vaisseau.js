// SETS VAISSEAU (DANS LE JEU depuis le 04/12/2026 : bloc SETS_VAISSEAU de moteur.js — recopier après chaque changement) — 6 sets de 10 situations pour la zone vaisseau.
// Chaque situation : f(v, x) pose ses obstacles dans le couloir (sol au niveau 0, plafond au niveau 8) à partir de x,
// et renvoie sa longueur en blocs. La 1re (et la 2e pour Lasers et Passage serré) = les passages qui existent déjà.
// Aides (v) : yN(n) hauteur, fixe(x, w, n1, n2) bloc du niveau n1 au niveau n2, pique(x, n, versLeBas),
// scie(x, n, amp, P, ph, r), laser(x, n1, n2, P, ph) porte laser verticale, laserH(x, w, n, P, ph, o),
// courant(x, w, f, n1, n2) (f < 0 : pousse vers le haut), anneau(x, n) anneau de vitesse, a() hasard.
const U = 30;

function aides(m, sol0, a) {
  const yN = (n) => sol0 - n * U;
  return {
    U, a, yN, m,
    fixe: (x, w, n1, n2) => m.rects.push({ id: m.id++, x, y: yN(n2), w, h: (n2 - n1) * U, type: "bloc", fixe: true }),
    pique: (x, n, bas) => m.piques.push({ id: m.id++, x, y: yN(n), bas: !!bas }),
    scie: (x, n, amp, P, ph, r) => m.scies.push({ id: m.id++, x, yc: yN(n), amp: amp * U, P: P || 1.6, ph: ph || 0, r: r || 14 }),
    scieH: (x, n, ax, P, ph, r) => m.scies.push({ id: m.id++, x, yc: yN(n), amp: 0, ax: ax * U, P: P || 2, ph: ph || 0, r: r || 14 }), // va et vient de gauche à droite
    laser: (x, n1, n2, P, ph, o) => m.lasers.push(Object.assign({ id: m.id++, x: x + 12, w: 6, y1: yN(n2), y2: yN(n1), P: P || 1.4, ph: ph || 0 }, o || {})), // o : { toujours }
    laserH: (x, w, n, P, ph, o) => m.lasersH.push(Object.assign({ id: m.id++, x, w: w * U, y: yN(n), P: P || 1.8, ph: ph || 0 }, o || {})),
    courant: (x, w, f, n1, n2) => m.courants.push({ id: m.id++, x, w: w * U, y1: yN(n2 == null ? 8 : n2), y2: yN(n1 || 0), f }),
    anneau: (x, n) => m.anneauxV.push({ id: m.id++, x, y: yN(n), r: 0.9 * U }),
    boite: (x, n) => m.boites.push({ id: m.id++, x, y: yN(n) }), // objet « ? » (centre au niveau n)
    bouge: (x, n1, n2, w, amp, P, ph) => m.mobiles.push({ id: m.id++, x, w: w * U, h: (n2 - n1) * U, yc: yN(n2), amp: amp * U, P: P || 3, ph: ph || 0 }), // bloc (n1 → n2) qui monte et descend
  };
}
// couloir dont le centre suit `chemin` (un point tous les `pas` blocs), de demi-hauteur `demi`
const couloir = (v, x, chemin, demi, pas) => chemin.forEach((c, i) => {
  const d = typeof demi === "function" ? demi(i) : demi;
  v.fixe(x + i * pas * U, pas * U, 0, c - d); v.fixe(x + i * pas * U, pas * U, c + d, 8);
});
const S = (nom, f) => ({ nom, f });
// piques tout le long du sol et du plafond, de a à b : impossible de passer collé au sol ou au plafond
const ras = (v, x, a, b) => { for (let i = a; i < b; i++) { v.pique(x + i * U, 0); v.pique(x + i * U, 8, true); } };

const SCIES = [
  S("Scies", (v, x) => { for (let i = 0; i < 3; i++) v.scie(x + (3 + i * 4.5) * U, 4, 4 - 14 / U, 1.6 + v.a() * 0.8, v.a() * 6.283); return 16; }),
  S("Vague de scies", (v, x) => { [2, 4.5, 7, 12, 14.5, 17].forEach((i, k) => v.scie(x + i * U, 4, 3.4, 3.6, k * 0.7)); return 20; }), // lente ; deux vagues de 3 avec un espace au milieu pour souffler
  S("Scies en quinconce", (v, x) => { for (let i = 0; i < 6; i++) v.scie(x + (2.5 + i * 3.6) * U, i % 2 ? 8 : 0, 0, 1, 0, 70); v.m.scies.slice(-6).forEach((o) => (o.pousse = 0.4)); return 22; }), // grosses scies à moitié dans le sol et le plafond, en alternance ; elles repoussent moins
  S("Scie géante", (v, x) => { v.scie(x + 8 * U, 4, 2.5, 3, 0, 42); ras(v, x, 4, 13); return 16; }),
  S("Scies en duo", (v, x) => { for (let i = 0; i < 3; i++) { v.scie(x + (3 + i * 7.5) * U, 4, 3.2, 6, i * 1.2); v.scie(x + (3 + i * 7.5) * U, 4, 3.2, 6, i * 1.2 + Math.PI); /* lentes et espacées (04/12) */ } return 21; }),
  S("Scies au ras", (v, x) => { for (let i = 0; i < 9; i++) { v.scie(x + (2 + i * 2) * U, 0, 0, 1, 0, 18); v.scie(x + (2 + i * 2) * U, 8, 0, 1, 0, 18); }
    [[5, 2.2], [11, 5.8], [17, 2.2]].forEach(([i, n], k) => v.scieH(x + i * U, n, 1.8, 4.5, k * 1.5)); return 21; }), // slalom : bas, haut, bas (scies lentes qui vont et viennent)
  S("Escalier de scies", (v, x) => { // un escalier de scies du plafond au sol, qui vont et viennent : des trous s'ouvrent tour à tour entre deux scies voisines
    for (let i = 0; i < 8; i++) v.scieH(x + (3 + i * 3) * U, 7.5 - i, 1, 4, i * Math.PI, 16); return 27; }), // très étalé sur la longueur : grands trous (sans piques)
  S("Murs de scies", (v, x) => { // deux murs de grosses scies qui vont et viennent de gauche à droite, avec un seul trou pour passer
    [[5, 5], [14, 1]].forEach(([i, trou], k) => [1, 3, 5, 7].forEach((n) => { if (n !== trou) v.scieH(x + i * U, n, 1.5, 3, k * 1.5, 30); })); return 19; }),
  S("Couloir de scies", (v, x) => { couloir(v, x + U, [4, 4, 4, 4, 4, 4, 4], 2.6, 3); // haut-bas, gauche-droite, haut-bas, bien écartées
    v.scie(x + 4 * U, 4, 1.6, 1.3, 0); v.scieH(x + 11 * U, 4, 1.5, 1.5, 0); v.scie(x + 18 * U, 4, 1.6, 1.3, 1.5); return 23; }),
  S("Grille de scies", (v, x) => { [[3, 2], [3, 6], [8, 4], [13, 2], [13, 6], [18, 4]].forEach(([i, n]) => v.scie(x + i * U, n, 0.6, 1.2, i, 18)); return 21; }),
];

const LASERS = [
  S("Portes laser", (v, x) => { const ph = v.a() * 6.283; [4, 15].forEach((i, q) => { v.laser(x + i * U, 0, 4, 1.4, ph + q * 1.7); v.laser(x + i * U, 4, 8, 1.4, ph + q * 1.7 + Math.PI); }); return 20; }),
  S("Lasers horizontaux", (v, x) => { v.laserH(x, 21, 3.5, 1.8, 0, { suit: true }); v.laserH(x, 21, 0.17, 1.8, 0, { toujours: true }); v.laserH(x, 21, 7.83, 1.8, 0, { toujours: true }); return 22; }),
  S("Portes dans le vent", (v, x) => { // 3 portes (moitiés haute et basse à tour de rôle) dans un courant d'air qui pousse vers le bas
    v.courant(x + U, 19, 1100); [5, 11, 17].forEach((i, q) => { v.laser(x + i * U, 0, 4, 3, q * 1.7); v.laser(x + i * U, 4, 8, 3, q * 1.7 + Math.PI); }); return 21; }), // clignotement lent (3 s)
  S("Anneaux contre le suiveur", (v, x) => { // laser qui suit la hauteur + anneaux en zigzag : aller d'un anneau à l'autre esquive le tir
    v.laserH(x, 21, 4, 1.8, 0, { suit: true }); v.laserH(x, 21, 0.17, 1.8, 0, { toujours: true }); v.laserH(x, 21, 7.83, 1.8, 0, { toujours: true });
    [[4, 6], [9, 2], [14, 6], [19, 2]].forEach(([i, n]) => v.anneau(x + i * U, n)); return 22; }),
  S("Portes et piliers", (v, x) => { [5, 14].forEach((i, q) => { v.fixe(x + (i - 2) * U, U, 0, 2); v.fixe(x + (i + 2) * U, U, 6, 8); v.laser(x + i * U, 0, 4, 1.4, q * 1.7); v.laser(x + i * U, 4, 8, 1.4, q * 1.7 + Math.PI); }); return 19; }),
  S("Deux voies", (v, x) => { // 1re porte : bas toujours allumé, haut jamais ; entre les portes, la ligne du milieu clignote ; 2e porte comme avant
    v.laserH(x, 5.5, 4, 1.8, 0, { toujours: true }); v.laserH(x + 5.5 * U, 7, 4, 1.8, 0); v.laserH(x + 12.5 * U, 7.5, 4, 1.8, 0, { toujours: true });
    v.laser(x + 5 * U, 0, 4, 1.4, 0, { toujours: true }); v.laser(x + 12 * U, 0, 4, 1.4, 1.7); v.laser(x + 12 * U, 4, 8, 1.4, 1.7 + Math.PI); return 21; }),
  S("Double suiveur", (v, x) => { v.laserH(x, 21, 2.5, 1.8, 0, { suit: true }); v.laserH(x, 21, 5.5, 1.8, Math.PI, { suit: true, decal: 1 }); return 22; }), // deux suiveurs en quinconce : le 2e part 1 s après le 1er
  S("Couloir de lasers", (v, x) => { // petit couloir qui rétrécit, des lasers toujours allumés le long des murs
    const demi = (i) => 3 - i * 0.25; couloir(v, x + U, [4, 4, 4, 4, 4, 4, 4], demi, 3);
    for (let i = 0; i < 7; i++) { const d = demi(i); v.laserH(x + (1 + i * 3) * U, 3, 4 - d + 0.17, 1.8, 0, { toujours: true }); v.laserH(x + (1 + i * 3) * U, 3, 4 + d - 0.17, 1.8, 0, { toujours: true }); }
    return 23; }),
  S("Lasers qui bougent", (v, x) => { // lasers verticaux toujours allumés (3 blocs) qui montent et descendent, décalés : passer quand ils s'écartent
    [4, 12, 20].forEach((i, q) => v.laser(x + i * U, 2.5, 5.5, 1, 0, { toujours: true, amp: 2.5 * U, Pm: 3.2, phm: q * 2.2 })); return 23; }), // 3 lasers bien espacés, plus lents
  S("Escalier laser", (v, x) => { [[3, 0, 5], [8, 2, 7], [13, 3, 8], [18, 0, 5]].forEach(([i, n1, n2]) => { v.laser(x + i * U, n2, 8, 1, 0); if (n1 > 0) v.laser(x + i * U, 0, n1, 1, 0); }); [[4.5, 6.5], [14.5, 1.5], [19.5, 6.5]].forEach(([i, n]) => v.anneau(x + i * U, n)); return 21; }), // anneaux juste derrière les grands lasers : tentants, mais touché par un laser, l'anneau ne marche pas
];

const SERRE = [
  S("Passage serré", (v, x) => { const ch = []; let c = 4; for (let i = 0; i < 7; i++) { c = Math.max(3, Math.min(5, c + (v.a() < 0.5 ? -0.5 : 0.5))); ch.push(c); } couloir(v, x + U, ch, (i) => 2.25 - (1.05 * i) / (ch.length - 1), 3); return 2 + ch.length * 3; }), // se resserre jusqu'à 2,4 blocs à la fin
  S("Zigzag", (v, x) => { // monte puis descend en se resserrant jusqu'à 2,2 blocs ; dans la descente, le bas n'est pas un escalier : blocs qui alternent
    const ch = [3, 3.5, 4, 4.5, 5, 5, 4.5, 4, 3.5, 3], alterne = [0, 0, 0, 0, 0, 0, 0.7, -0.3, 0.3, -0.2];
    ch.forEach((c, i) => { const d = 2.25 - (1.15 * i) / (ch.length - 1); v.fixe(x + (1 + i * 3) * U, 3 * U, 0, c - d + alterne[i]); v.fixe(x + (1 + i * 3) * U, 3 * U, c + d, 8); });
    return 2 + ch.length * 3; }),
  S("Vague", (v, x) => { const ch = []; for (let i = 0; i < 12; i++) ch.push(4 + 1.6 * Math.sin(i * 0.7)); couloir(v, x + U, ch, 1.8, 2); return 26; }),
  S("Montée", (v, x) => { // le bas monte en escalier régulier ; le haut n'est pas un escalier : certains blocs descendent plus bas ; se resserre jusqu'à 2,2 blocs
    const creux = [0, 0.9, 0, 0.8, 0, 0, 0.5, 0, 0, 0];
    for (let i = 0; i < 10; i++) { const c = 2.2 + i * 0.4, d = 1.8 - (0.7 * i) / 9; v.fixe(x + (1 + i * 2) * U, 2 * U, 0, c - d); v.fixe(x + (1 + i * 2) * U, 2 * U, c + d - creux[i], 8); }
    return 22; }),
  S("Descente", (v, x) => { // le haut descend en escalier régulier ; le bas n'est pas un escalier : certains blocs montent plus haut
    const bosses = [0, 0, 0.9, 0, 0.8, 0, 0, 0.6, 0, 0];
    for (let i = 0; i < 10; i++) { const c = 5.8 - i * 0.4; v.fixe(x + (1 + i * 2) * U, 2 * U, 0, c - 1.8 + bosses[i]); v.fixe(x + (1 + i * 2) * U, 2 * U, c + 1.8, 8); }
    return 22; }),
  S("Fente", (v, x) => { couloir(v, x + U, [4, 4, 4, 4], 2.4, 2); couloir(v, x + 9 * U, [4, 4, 4, 4], 1.6, 2); couloir(v, x + 17 * U, [4, 4, 4, 4], 1.1, 2); return 26; }), // trois rétrécissements
  S("Créneaux", (v, x) => { for (let i = 0; i < 6; i++) { v.fixe(x + (2 + i * 3) * U, 1.5 * U, 0, i % 2 ? 1 : 3.5); v.fixe(x + (2 + i * 3) * U, 1.5 * U, i % 2 ? 4.5 : 7, 8); } return 21; }),
  S("Escalier", (v, x) => { // en U : descend puis remonte ; dans la descente, le bas n'est pas un escalier : blocs qui alternent
    const ch = [5.5, 5.5, 4, 4, 2.5, 2.5, 4, 4, 5.5, 5.5], alterne = [0, 0, 0.8, -0.4, 0.7, -0.3, 0, 0, 0, 0];
    ch.forEach((c, i) => { v.fixe(x + (1 + i * 2) * U, 2 * U, 0, c - 1.7 + alterne[i]); v.fixe(x + (1 + i * 2) * U, 2 * U, c + 1.7, 8); });
    return 22; }),
  S("Bifurcation", (v, x) => { couloir(v, x + U, [4, 4], 3.5, 2); v.fixe(x + 5 * U, 12 * U, 3, 5); v.fixe(x + 5 * U, 12 * U, 0, 0.6); v.fixe(x + 5 * U, 12 * U, 7.4, 8);
    v.anneau(x + 8 * U, 1.8); v.anneau(x + 13 * U, 1.8); v.boite(x + 11 * U, 6.2); return 19; }), // en bas 2 anneaux, en haut un objet
  S("Serré et piques", (v, x) => { couloir(v, x + U, [4, 4, 4, 4, 4, 4], 2.4, 3); for (let i = 2; i < 18; i += 2) { v.pique(x + i * U, 1.6); v.pique(x + i * U, 6.4, true); } return 20; }),
];

const CUBES = [
  S("Cubes en lévitation", (v, x) => { // zigzag entre obstacles variés et espacés : pilier à pique, bloc hérissé, scies, petits piliers
    v.fixe(x + 3 * U, U, 0, 2.5); v.pique(x + 3 * U, 2.5); v.fixe(x + 3 * U, U, 5, 6);                       // pilier à pique + cube en lévitation
    v.fixe(x + 8 * U, U, 2, 3); v.pique(x + 8 * U, 3); v.pique(x + 8 * U, 2, true); v.fixe(x + 8 * U, U, 6.5, 8); // bloc hérissé + pilier du plafond
    v.fixe(x + 13 * U, U, 0, 1.5); v.scie(x + 13.5 * U, 5.8, 0.6, 3, 0, 18);                                  // petit pilier + scie lente
    v.fixe(x + 18 * U, U, 4, 5); v.pique(x + 18 * U, 5); v.pique(x + 18 * U, 4, true);                        // bloc hérissé au milieu
    v.fixe(x + 23 * U, U, 6, 8); v.pique(x + 23 * U, 6, true); v.scieH(x + 23.5 * U, 1.2, 1.2, 3, 0, 36);     // pilier à pique du plafond + scie qui va et vient
    return 27; }),
  S("Murs troués", (v, x) => { [[3, 5], [10, 1.5], [17, 4]].forEach(([i, t]) => { v.fixe(x + i * U, U, 0, t); v.fixe(x + i * U, U, t + 2.6, 8); v.scie(x + (i + 0.5) * U, t > 2.7 ? t : t + 2.6, 0, 1, 0, 12); }); return 20; }), // petite scie au bout de chaque grand pilier
  S("Parcours d'obstacles", (v, x) => { // comme la 1, autre parcours : piliers à pique, blocs hérissés, scies, cubes en lévitation
    v.fixe(x + 3 * U, U, 4.5, 8); v.pique(x + 3 * U, 4.5, true); v.fixe(x + 3 * U, U, 0, 1);                  // pilier du plafond à pique + petit pilier
    v.fixe(x + 8 * U, U, 1.5, 2.5); v.pique(x + 8 * U, 2.5); v.pique(x + 8 * U, 1.5, true); v.scie(x + 8.5 * U, 6.5, 0.5, 3, 0, 18); // bloc hérissé + scie lente
    v.fixe(x + 13 * U, U, 0, 3); v.pique(x + 13 * U, 3); v.fixe(x + 13 * U, U, 6.5, 7.5);                       // pilier à pique + cube en lévitation
    v.fixe(x + 18 * U, U, 0, 1); v.scieH(x + 18.5 * U, 5.6, 1.2, 3, 0, 24);                                      // petit pilier + grosse scie qui va et vient
    v.fixe(x + 23 * U, U, 3, 4); v.pique(x + 23 * U, 4); v.pique(x + 23 * U, 3, true); v.fixe(x + 23 * U, U, 6.5, 8); v.boite(x + 23.5 * U, 5.75); // bloc hérissé + pilier du plafond, objet coincé entre les deux
    return 27; }),
  S("Obstacles et anneau", (v, x) => { // comme la 1 : zigzag entre piliers à pique, bloc hérissé, scies, cube en lévitation ; un anneau accélérateur à la fin
    v.fixe(x + 3 * U, U, 0, 3.5); v.pique(x + 3 * U, 3.5); v.fixe(x + 3 * U, U, 7, 8);                          // pilier à pique + petit pilier du plafond
    v.fixe(x + 8 * U, U, 5, 6); v.pique(x + 8 * U, 6); v.pique(x + 8 * U, 5, true); v.fixe(x + 8 * U, U, 0, 1);   // bloc hérissé en haut + petit pilier
    v.scie(x + 13.5 * U, 1.5, 0.5, 3, 0, 18); v.fixe(x + 13 * U, U, 6, 8); v.pique(x + 13 * U, 6, true);         // scie lente en bas + pilier du plafond à pique
    v.fixe(x + 18 * U, U, 0, 2); v.scie(x + 18.5 * U, 2, 0, 1, 0, 12); v.fixe(x + 18 * U, U, 5.5, 6.5);          // pilier à scie + cube en lévitation
    v.fixe(x + 23 * U, U, 3.5, 8); v.pique(x + 23 * U, 3.5, true);                                                 // grand pilier du plafond à pique : passer en bas
    v.anneau(x + 25.5 * U, 1.6);                                                                                   // anneau accélérateur à la fin
    return 27; }),
  S("Nuage de cubes", (v, x) => { const c = [[2, 2], [4, 5.5], [5, 0], [6, 3.5], [7, 7], [8, 1], [9, 6.5], [11, 4], [10, 0.6], [11.5, 1.7], [12, 0], [13, 2], [15, 6], [15, 7], [16, 3.5], [17, 1.6], [18, 5.5]]; c.forEach(([i, n]) => v.fixe(x + i * U, U, n, n + 1));
    // un objet au hasard, collé dans un coin à côté d'un cube (dessus ou dessous, à gauche ou à droite), là où c'est libre
    const libre = (bx, by) => by > 0.7 && by < 7.3 && c.every(([i, n]) => bx + 0.5 <= i || bx - 0.5 >= i + 1 || by + 0.5 <= n || by - 0.5 >= n + 1);
    const coins = []; c.forEach(([i, n]) => [[i - 0.5, n - 0.5], [i + 1.5, n - 0.5], [i - 0.5, n + 1.5], [i + 1.5, n + 1.5]].forEach(([bx, by]) => { if (bx > 1 && bx < 20 && libre(bx, by)) coins.push([bx, by]); }));
    const [bx, by] = coins[(v.a() * coins.length) | 0]; v.boite(x + bx * U, by); return 21; }), // cubes aussi au ras du sol et du plafond ; objet au hasard dans un coin
  S("Stalactites", (v, x) => { // stalactites à pique (petit pilier au sol dessous) ; entre deux, un petit bloc à pique flotte au milieu du tunnel
    [[3, 5], [9, 4.5], [15, 5.5], [21, 4.5]].forEach(([i, b]) => { v.fixe(x + i * U, U, b, 8); v.pique(x + i * U, b, true); v.fixe(x + i * U, U, 0, 1.5); v.fixe(x + (i + 3) * U, U, 1.5, 2.5); v.pique(x + (i + 3) * U, 2.5); }); v.boite(x + 12.5 * U, 6.8); return 26; }), // espacés de 6 blocs ; objet en haut entre la 2e et la 3e stalactite
  S("Grands blocs", (v, x) => { [[3, 2.5, 5.5], [10, 0, 3], [10, 5.6, 8], [17, 3.5, 8]].forEach(([i, n1, n2]) => v.fixe(x + i * U, 3 * U, n1, n2)); // le dernier descend du plafond
    for (let i = 3; i < 21; i++) { if (i < 10 || i > 12) v.pique(x + i * U, 0); if ((i < 10 || i > 12) && (i < 17 || i > 19)) v.pique(x + i * U, 8, true); } return 22; }), // piques au sol et au plafond (pas sous les blocs)
  S("Slalom", (v, x) => { [6.5, 4, 1.5, 4, 6.5, 4].forEach((n, i) => v.fixe(x + (2 + i * 3) * U, 2 * U, n - 1.2, n + 1.2)); v.boite(x + 9 * U, 6.5); v.anneau(x + 18 * U, 6.6); return 21; }), // objet en haut au milieu du V ; anneau juste au-dessus du dernier bloc
  S("Cubes qui bougent", (v, x) => { // cubes qui montent et descendent, porte laser, courant d'air, laser qui bouge
    v.bouge(x + 3 * U, 3.2, 4.8, 1, 2.6, 3.2, 0);                                                                  // un cube qui monte et descend sur toute la hauteur
    v.laser(x + 8 * U, 0, 4, 2.4, 0); v.laser(x + 8 * U, 4, 8, 2.4, Math.PI);                                     // porte laser (moitiés à tour de rôle)
    v.bouge(x + 12 * U, 5.5, 7, 1, 1.2, 2.6, 0); v.bouge(x + 14 * U, 1, 2.5, 1, 1.2, 2.6, Math.PI);               // deux cubes qui bougent à l'opposé
    v.courant(x + 17 * U, 5, -1100); v.fixe(x + 19 * U, U, 5.5, 8);                                               // courant vers le haut + bloc au plafond : rester en bas
    v.laser(x + 24 * U, 2.5, 5.5, 1, 0, { toujours: true, amp: 2.5 * U, Pm: 3, phm: 0 });                          // laser qui monte et descend
    return 27; }),
  S("Ascenseurs et lasers", (v, x) => { // passage bas, fil laser (anneau dessous, objet dessus), grand bloc qui bouge, courant vers le bas, laser fixe
    couloir(v, x + 2 * U, [2.5, 2.5], 1.9, 2);                                                                       // passage bas
    v.laserH(x + 8 * U, 5, 4, 1.8, 0, { toujours: true }); v.anneau(x + 10.5 * U, 2); v.boite(x + 10.5 * U, 6.3);   // fil laser : en bas l'anneau, en haut l'objet
    v.bouge(x + 15 * U, 3, 6, 1, 2.2, 3.4, 0);                                                                       // grand bloc qui monte et descend
    v.courant(x + 18 * U, 5, 1100); v.fixe(x + 20 * U, U, 0, 2.5);                                                  // courant vers le bas + pilier au sol : rester en haut
    v.laser(x + 25 * U, 0, 4.5, 1, 0, { toujours: true });                                                           // laser fixe en bas : finir en haut
    return 27; }),
];

const COURANT = [
  S("Courant d'air", (v, x) => { const f = v.a() < 0.5 ? -1100 : 1100; v.courant(x + U, 17, f); for (let i = 1; i < 18; i++) { v.pique(x + i * U, 0); v.pique(x + i * U, 8, true); }
    v.fixe(x + 6 * U, U, 3 + v.a(), 4 + v.a()); v.fixe(x + 12 * U, U, f < 0 ? 5.5 : 2, f < 0 ? 6.5 : 3); return 19; }),
  S("Vent vers le bas", (v, x) => { v.courant(x + U, 18, 1200); for (let i = 1; i < 19; i++) v.pique(x + i * U, 0); v.fixe(x + 8 * U, U, 5, 8); v.fixe(x + 14 * U, U, 5.5, 8); return 20; }),
  S("Haut puis bas", (v, x) => { v.courant(x + U, 9, -1100); v.courant(x + 10 * U, 9, 1100); for (let i = 1; i < 19; i++) { v.pique(x + i * U, 0); v.pique(x + i * U, 8, true); } return 20; }),
  S("Courant et blocs", (v, x) => { v.courant(x + U, 18, -900); [[5, 5, 6], [10, 2, 3], [15, 5.5, 6.5]].forEach(([i, a, b]) => v.fixe(x + i * U, U, a, b)); for (let i = 1; i < 19; i++) v.pique(x + i * U, 8, true); return 20; }),
  S("Moitié haute", (v, x) => { v.courant(x + U, 18, -1300, 4, 8); for (let i = 1; i < 19; i++) v.pique(x + i * U, 8, true); v.fixe(x + 9 * U, U, 0, 2.5); return 20; }),
  S("Rafale", (v, x) => { v.courant(x + 5 * U, 6, 1800); for (let i = 4; i < 12; i++) v.pique(x + i * U, 0); return 15; }),
  S("Courant serré", (v, x) => { couloir(v, x + U, [4, 4, 4, 4, 4, 4], 2.4, 3); v.courant(x + U, 18, -1000); return 20; }),
  S("Trois rafales", (v, x) => { [[2, -1300], [8, 1300], [14, -1300]].forEach(([i, f]) => v.courant(x + i * U, 4, f)); for (let i = 1; i < 19; i++) { v.pique(x + i * U, 0); v.pique(x + i * U, 8, true); } return 20; }),
  S("Ascenseur à air", (v, x) => { v.courant(x + U, 16, -1400); v.fixe(x + U, 16 * U, 6.2, 8); v.fixe(x + 9 * U, 2 * U, 4.5, 6.2); for (let i = 2; i < 17; i++) v.pique(x + i * U, 6.2, true); return 18; }),
  S("Brise", (v, x) => { v.courant(x + U, 20, 600); [[4, 0, 2], [8, 6, 8], [12, 0, 2.5], [16, 5.5, 8]].forEach(([i, a, b]) => v.fixe(x + i * U, U, a, b)); return 22; }),
];

const VITESSE = [
  S("Vitesse", (v, x) => { for (let i = 0; i < 3; i++) v.anneau(x + (4 + i * 5) * U, 4); return 19; }),
  S("Vague d'anneaux", (v, x) => { for (let i = 0; i < 6; i++) v.anneau(x + (3 + i * 3) * U, 4 + 2 * Math.sin(i * 1.1)); return 21; }),
  S("Haut et bas", (v, x) => { [2, 6, 2, 6].forEach((n, i) => v.anneau(x + (3 + i * 4.5) * U, n)); return 19; }),
  S("Anneaux gardés", (v, x) => { [5, 12].forEach((i) => { v.fixe(x + i * U, U, 0, 3); v.fixe(x + i * U, U, 5, 8); v.anneau(x + (i + 0.5) * U, 4); }); return 17; }),
  S("Anneaux et piques", (v, x) => { for (let i = 1; i < 19; i++) { v.pique(x + i * U, 0); v.pique(x + i * U, 8, true); } [1.5, 6.5, 1.5].forEach((n, i) => v.anneau(x + (4 + i * 6) * U, n)); return 20; }),
  S("Montée d'anneaux", (v, x) => { for (let i = 0; i < 6; i++) v.anneau(x + (3 + i * 3) * U, 1.5 + i); return 21; }),
  S("Anneau caché", (v, x) => { v.fixe(x + 5 * U, U, 0, 5); v.fixe(x + 5 * U, U, 6.8, 8); v.anneau(x + 7 * U, 5.9); v.fixe(x + 12 * U, U, 3, 8); v.anneau(x + 14 * U, 1.5); return 17; }),
  S("Anneaux et scies", (v, x) => { [4, 10, 16].forEach((i, k) => { v.anneau(x + i * U, 4); v.scie(x + (i + 3) * U, 4, 3, 1.6, k); }); return 21; }),
  S("Couloir d'anneaux", (v, x) => { couloir(v, x + U, [4, 4.5, 5, 4.5, 4, 3.5, 3], 1.8, 3); [3, 9, 15, 20].forEach((i, k) => v.anneau(x + i * U, [4, 5, 4, 3][k])); return 23; }),
  S("Diagonale", (v, x) => { for (let i = 0; i < 6; i++) v.anneau(x + (3 + i * 3) * U, 6.5 - i * 1); return 21; }),
];

module.exports = { aides, sets: [["SCIES", SCIES], ["LASERS", LASERS], ["PASSAGE SERRÉ", SERRE], ["CUBES", CUBES], ["COURANT D'AIR", COURANT], ["VITESSE", VITESSE]] };
