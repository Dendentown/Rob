// Banc d'essai des motifs de Néon Dash (hors jeu) :
// un monde ne contenant QUE le motif, puis on cherche par simulation un passage
// sans choc, sans blocage contre un mur et sans chute, et on mesure pour chaque saut
// la fenêtre de temps pendant laquelle l'appui réussit encore.
const M = require(process.env.MOTEUR || require("path").join(__dirname, "../../../jeux/dash/moteur.js"));
const U = M.U, yDe = M.yDe, DT = 1 / 120;

// ---------- aides de construction (mêmes conventions que le moteur) ----------
function aides(m) {
  const id = () => m.id++;
  return {
    m,
    sol: (x1, x2, g) => m.rects.push({ id: id(), x: x1, y: yDe(g), w: x2 - x1, h: M.H + 300 - yDe(g), type: "sol" }),
    // pilier posé au sol g0, de hauteur n (dessus au niveau g0 + n)
    pilier: (x, g0, n, w) => m.rects.push({ id: id(), x, y: yDe(g0 + n), w: (w || 1) * U, h: n * U, type: "bloc" }),
    // pilier qui descend du haut de l'écran jusqu'au niveau gBas (son dessous)
    rebond: (x, gb, n, w) => m.rects.push({ id: id(), x, y: yDe(gb + n), w: (w || 1) * U, h: n * U, type: "rebond" }),
    pilierHaut: (x, gBas, w) => m.rects.push({ id: id(), x, y: -400, w: (w || 1) * U, h: yDe(gBas) + 400, type: "plafond" }),
    traverse: (x1, x2, g) => m.rects.push({ id: id(), x: x1, y: yDe(g), w: x2 - x1, h: 0.5 * U, type: "bloc", fixe: true, traverse: true }),
    dalle: (x1, x2, g) => m.rects.push({ id: id(), x: x1, y: yDe(g), w: x2 - x1, h: 0.5 * U, type: "bloc", fixe: true }),
    pique: (x, g) => m.piques.push({ id: id(), x, y: yDe(g), bas: false }),
    piqueHaut: (x, gBas) => m.piques.push({ id: id(), x, y: yDe(gBas), bas: true }),
    bulle: (x, g) => m.bulles.push({ id: id(), x, y: yDe(g) }),
    objet: (x, g) => { const o = { id: id(), x, y: yDe(g) }; m.boites.push(o); return o; },
    scie: (x, g, amp, P, ph) => m.scies.push({ id: id(), x, yc: yDe(g), amp: (amp || 0) * U, P: P || 2, ph: ph || 0, r: 14 }),
    // scie synchronisée : démarre quand le joueur est à « dist » blocs
    scieH: (x, g, ax, P, ph, dist) => m.scies.push({ id: id(), x, yc: yDe(g), amp: 0, ax: ax * U, P: P || 2, ph: ph || 0, r: 14, sync: true, dist: (dist || 8) * U }),
    scieSync: (x, g, amp, P, ph, dist) => m.scies.push({ id: id(), x, yc: yDe(g), amp: (amp || 0) * U, P: P || 2, ph: ph || 0, r: 14, sync: true, dist: (dist || 8) * U }),
    pendule: (x, gPivot, L, amp, P, ph) => m.pendules.push({ id: id(), x, py: yDe(gPivot), L: L * U, amp, P, ph: ph || 0, r: 13 }),
    penduleSync: (x, gPivot, L, amp, P, ph, dist) => m.pendules.push({ id: id(), x, py: yDe(gPivot), L: L * U, amp, P, ph: ph || 0, r: 13, sync: true, dist: (dist || 8) * U }),
    tapis: (x1, x2, g, dir) => m.tapis.push({ id: id(), x: x1, w: x2 - x1, y: yDe(g), dir }),
    tremplin: (x, g) => m.tremplins.push({ id: id(), x, y: yDe(g) }),
    stalactite: (x, gHaut, g) => m.piques.push({ id: id(), x, y: yDe(g), bas: false }), // (banc : vue des suivants, pique planté)
    // porte laser (verticale) entre les niveaux g1 et g2, qui s'allume et s'éteint (période P, phase ph)
    laser: (x, g1, g2, P, ph, o) => m.lasers.push(Object.assign({ id: id(), x: x + 12, w: 6, y1: yDe(g2), y2: yDe(g1), P: P || 1.4, ph: ph || 0 }, o || {})),
    // laser horizontal au niveau g de x1 à x2 : clignote (P, ph), ou toujours allumé (o.toujours), ou suit la hauteur du joueur (o.suit)
    laserH: (x1, x2, g, P, ph, o) => m.lasersH.push(Object.assign({ id: id(), x: x1, w: x2 - x1, y: yDe(g), P: P || 1.8, ph: ph || 0 }, o || {})),
    chasse: (x1, x2, g1, g2, k, recul) => m.chasses.push({ id: id(), x: x1, x2, y1: yDe(g2), y2: yDe(g1), k: k || 1.1, recul: (recul || 3.5) * U }), // lasers poursuivants
    // bloc qui se détache du plafond (dessous au niveau gHaut) juste avant le joueur et tombe jusqu'au niveau gFin (w × h blocs)
    tombant: (x, gHaut, gFin, w, h, o) => m.tombants.push(Object.assign({ id: id(), x, y0: yDe(gHaut), yFin: yDe(gFin) - (h || 1) * U, w: (w || 1) * U, h: (h || 1) * U }, o || {})),
    // dalle fragile (s'effondre quand on marche dessus) au niveau g, w blocs
    fragile: (x, g, w, o) => { const l = [], vg = o && o.dt ? id() : null, cg = o && o.cree != null ? id() : null; for (let i = 0; i < (w || 1); i++) { const f = Object.assign({ id: id(), x: x + i * U, y: yDe(g), w: U, h: 0.4 * U }, o || {}); if (vg != null) Object.assign(f, { vague: vg, k: o.inverse ? (w || 1) - 1 - i : i, debut: x - (o.avance || 0) * U }); if (cg != null) Object.assign(f, { cg, ck: o.creeInverse ? (w || 1) - 1 - i : i, cx: x - o.cree * U, cdt: o.cdt || 0.08 }); m.fragiles.push(f); l.push(f); } return l; },
    // plateforme mobile (monte et descend) centrée au niveau g, amplitude amp blocs
    mobile: (x, g, w, amp, P, ph, o) => m.mobiles.push(Object.assign({ id: id(), x, w: (w || 3) * U, h: 0.5 * U, yc: yDe(g), amp: (amp || 1.5) * U, P: P || 2.2, ph: ph || 0 }, o || {})),
    sombre: (x1, x2) => m.sombres.push({ id: id(), x: x1, w: x2 - x1 }), // zone sombre (seul un halo autour du cube éclaire)
    porteVerte: (x, gHaut) => m.vertes.push({ id: id(), x, y: yDe(gHaut), w: 0.6 * U, h: yDe(0) - yDe(gHaut), fermee: false }),
    porte: (x, g, xb, gb, gHaut, o) => { const y0 = gHaut != null ? yDe(gHaut) : -400, p = Object.assign({ id: id(), x, y: y0, w: 0.6 * U, h: yDe(g) - y0 }, o || {}); m.portes.push(p); if (xb != null) m.boutons.push({ id: id(), x: xb, y: yDe(gb), w: U, porte: p.id, dessous: !!(o && o.dessous) }); return p; },
    bouton: (xb, gb, p, o) => m.boutons.push(Object.assign({ id: id(), x: xb, y: yDe(gb), w: U, porte: p.id }, o || {})),
  };
}

// monde : 12 blocs de sol d'élan, le motif, puis 20 blocs de sol
function monde(motif, variante) {
  const m = M.creerMonde(1);
  m.speciales = false; m.fin = Infinity;
  const x0 = 12 * U, h = aides(m);
  const res = motif.f(h, x0, 0, variante == null ? -1 : variante);
  const x1 = x0 + res.l * U;
  h.sol(x1, x1 + 20 * U, res.g || 0);
  return { m, x0, x1, objets: m.boites.slice() };
}

const MAUVAIS = ["chute", "choc", "bloque"];
// on ne plonge pas dans un trou sous le niveau du sol de départ (sinon ce n'est pas un passage naturel)
const SOUS = process.env.SOUS_LIBRE ? M.H : M.yDe(0) - U + 0.5 * U; // SOUS_LIBRE=1 : passages sous le sol permis (set 9)
const mauvais = (ev, j) => ev.some((e) => MAUVAIS.includes(e)) || j.y > SOUS;
function cle(j, anime) {
  // pièges synchronisés seulement : le temps ne compte qu'à partir du premier déclenchement
  if (anime === "sync") { const ts = Object.values(j.trig); anime = false; if (ts.length) return cle(j, false) + "," + Math.round((j.t - Math.min(...ts)) * 30); }
  return Math.round(j.x) + "," + Math.round(j.y / 2) + "," + Math.round(j.vy / 40) + "," + Math.round(j.v / 2) + (j.sol ? 1 : 0) + (j.tenu ? 1 : 0) + (j.prec ? 1 : 0) + (j.charge ? 1 : 0)
    + "," + j.bulles.length + "," + j.boites.length + "," + Object.keys(j.trig).length + (anime ? "," + Math.round(j.t * 30) : "");
}
function anime(m) { const l = m.scies.concat(m.pendules, m.mobiles); if (!l.length) return false; return l.every((o) => o.sync) ? "sync" : true; }

// recherche « par sauts » (secours) : attendre w images, appuyer d images, puis laisser filer
// jusqu'à se reposer (ou ~0,6 s) ; on enchaîne au plus 12 sauts
function chercherSauts(m, j0, cibleX, besoin, limite) {
  const fin = limite ? Date.now() + limite : Infinity;
  const ok = (j) => j.x >= cibleX && (!besoin || besoin.every((o) => j.boites.includes(o.id)));
  const memo = new Set();
  function rec(j, prof) {
    if (ok(j)) return [];
    if (prof > 12 || j.x >= cibleX || Date.now() > fin) return null;
    const k = Math.round(j.x / 3) + "," + Math.round(j.y / 3) + "," + Math.round(j.v / 20) + "," + (j.sol ? 1 : 0) + (j.charge ? 1 : 0) + j.boites.length + "," + Object.keys(j.trig).length;
    if (memo.has(k)) return null; memo.add(k);
    for (const w of [0, 3, 6, 10, 14, 19, 25, 32, 40, 50]) for (const d of [3, 10, 20, 35, 55]) {
      const c = M.copier(j); const seq = []; let bad = false;
      for (let i = 0; i < w + d && !bad; i++) { const a = i >= w; seq.push(a); bad = mauvais(M.etape(c, m, DT, a), c); if (ok(c)) return seq; }
      if (bad) continue;
      for (let i = 0; i < 90 && !bad; i++) { seq.push(false); bad = mauvais(M.etape(c, m, DT, false), c); if (ok(c)) return seq; if (c.sol || c.charge) break; }
      if (bad) continue;
      const suite = rec(c, prof + 1); if (suite) return seq.concat(suite);
    }
    return null;
  }
  return rec(M.copier(j0), 0);
}

// recherche en profondeur : renvoie la suite d'appuis (une valeur par image) jusqu'à cibleX, ou null
function chercher(m, j0, cibleX, besoin, maxN) {
  const r = chercherDFS(m, j0, cibleX, besoin, maxN);
  // dans les mesures de fenêtre (maxN donné), la recherche de secours est limitée à 1,5 s
  return r || chercherSauts(m, j0, cibleX, besoin, maxN ? 500 : 0);
}
function chercherDFS(m, j0, cibleX, besoin, maxN) {
  const an = anime(m), memo = new Set();
  const pile = [{ j: j0, p: null, a: null }];
  let n = 0;
  while (pile.length) {
    if (++n > (maxN || +(process.env.MAXN || 6e5))) return null;
    const nd = pile.pop(), j = nd.j;
    if (j.x >= cibleX && (!besoin || besoin.every((o) => j.boites.includes(o.id)))) {
      const ch = []; for (let q = nd; q.p; q = q.p) ch.push(q.a); return ch.reverse();
    }
    if (j.x >= cibleX) continue;
    const k = cle(j, an); if (memo.has(k)) continue; memo.add(k);
    for (const a of [true, false]) { // empilé en dernier = exploré d'abord : on essaie de NE PAS appuyer d'abord
      const c = M.copier(j); const ev = M.etape(c, m, DT, a);
      if (!mauvais(ev, c)) pile.push({ j: c, p: nd, a });
    }
  }
  return null;
}

function rejouer(m, j0, appuis) {
  const j = M.copier(j0);
  for (const a of appuis) { const ev = M.etape(j, m, DT, a); if (mauvais(ev, j)) return null; }
  return j;
}
function segments(appuis) {
  const s = []; let d = -1;
  appuis.forEach((a, i) => { if (a && d < 0) d = i; if (!a && d >= 0) { s.push([d, i]); d = -1; } });
  if (d >= 0) s.push([d, appuis.length]);
  return s;
}

// fenêtre d'un saut : de combien d'images peut-on avancer (−) ou retarder (+) l'appui (même durée)
// en gardant un passage possible ensuite ?
function fenetre(m, j0, cibleX, besoin, appuis, k, MAX) {
  const seg = segments(appuis), [s, e] = seg[k], prev = k > 0 ? seg[k - 1][1] : 0;
  // le joueur peut aussi changer la durée de l'appui (appui bref, moyen ou long)
  const durees = [e - s, 6, 18, 36, 60];
  const essai = (d) => {
    if (s + d <= prev) return false;
    return durees.some((du) => {
      const pre = appuis.slice(0, Math.min(s, s + d));
      for (let i = Math.min(s, s + d); i < s + d; i++) pre.push(false);
      for (let i = 0; i < du; i++) pre.push(true);
      const j = rejouer(m, j0, pre); if (!j) return false;
      if (j.x >= cibleX && (!besoin || besoin.every((o) => j.boites.includes(o.id)))) return true;
      return !!chercher(m, j, cibleX, besoin, 1.5e5);
    });
  };
  let av = 0, ap = 0;
  while (av < MAX && essai(-(av + 1))) av++;
  while (ap < MAX && essai(ap + 1)) ap++;
  return { av, ap };
}

// analyse complète : on centre chaque saut dans sa fenêtre, l'un après l'autre
function analyser(motif, opts) {
  opts = opts || {};
  const { m, x0, x1, objets } = monde(motif, opts.variante);
  const besoin = opts.objet ? objets : null;
  const j0 = M.nouveauJoueur(); M.placer(j0, { x: 0, g: 0 }); j0.t = opts.t0 || 0;
  const cibleX = x1 + 2 * U;
  let appuis = chercher(m, j0, cibleX, besoin);
  if (!appuis) return { ok: false };
  const MAX = +(process.env.MAXF || 24); // 0,2 s de chaque côté au plus (MAXF=48 pour mesurer jusqu'à 0,4 s)
  // fenêtre de chaque saut (les sauts suivants peuvent s'adapter) : fluide si elle fait au moins 0,1 s
  const res = [];
  segments(appuis).forEach(([s, e], k) => {
    const sansK = appuis.slice(0, e).map((a, i) => (i >= s ? false : a));
    const js = rejouer(m, j0, sansK);
    const facultatif = !!js && (js.x >= cibleX || !!chercher(m, js, cibleX, besoin, 4e5));
    const f = fenetre(m, j0, cibleX, besoin, appuis, k, MAX);
    const xs = rejouerX(m, j0, appuis.slice(0, s));
    res.push({ x: +((xs - x0) / U).toFixed(1), largeur: +((f.av + f.ap + 1) / 120).toFixed(3), marge: +((f.av + f.ap) / 240).toFixed(3), duree: +((e - s) / 120).toFixed(2), facultatif });
  });
  const jf = rejouer(m, j0, appuis);
  return { appuis, ok: true, sauts: res, temps: +(appuis.length / 120).toFixed(2), ideal: +(cibleX / M.vitesseBase(0) / 1).toFixed(2), objets: jf ? jf.boites.length : 0 };
}
function rejouerX(m, j0, appuis) { const j = M.copier(j0); for (const a of appuis) M.etape(j, m, DT, a); return j.x; }

module.exports = { M, U, yDe, aides, monde, chercher, analyser, segments };
