// usage : MOTEUR=<moteur exporté par essai/creer.js> node outils/neon-dash/motifs/envers.js [sets…] — chaque motif retourné comme à l'envers : passe-t-il ?
// chaque motif des sets 9-13, retourné comme à l'envers : passe-t-il ? (recherche de sauts du banc)
const B = require("./banc.js"), M = B.M, U = M.U;
const seuls = process.argv.slice(2).map(Number);
const solHaut = (m, x1, x2, g) => { const yb = M.MIROIR - M.yDe(g); m.rects.push({ id: m.id++, x: x1, y: -300, w: x2 - x1, h: yb + 300, type: "sol", haut: true }); };
for (let s = 0; s < M.SETS.length; s++) { if (seuls.length && !seuls.includes(s + 1)) continue;
  for (const mo of M.SETS[s]) {
    const m = M.creerMonde(1); m.speciales = false; m.fin = Infinity; LISTES = M.LISTES; LISTES.forEach((k) => (m[k] = [])); m.reperes = [{ x: 0, g: 0, inv: true }]; m.course = false;
    const x0 = 12 * U, tm = M.mondeTemp(m); const h = M.aides(tm, x0, 0, 1);
    const r = mo.f(h, x0, 0, mo.emplacements ? [...Array(mo.emplacements).keys()] : []);
    solHaut(m, -10 * U, x0, 0); M.retourner(m, tm); const x1 = x0 + r.l * U; solHaut(m, x1, x1 + 20 * U, r.g || 0);
    const j0 = M.nouveauJoueur(); M.placer(j0, { x: 0, g: 0, inv: true });
    const t = Date.now(); const ap = B.chercher(m, j0, x1 + 2 * U, null, 3e5);
    const n = ap ? B.segments(ap).length : -1; let nn = -1; try { const w = B.monde(mo); const jj = M.nouveauJoueur(); M.placer(jj, { x: 0, g: 0 }); const a2 = B.chercher(w.m, jj, w.x1 + 2 * U, null, 3e5); nn = a2 ? B.segments(a2).length : -1; } catch (e) {}
    console.log("set", s + 1, mo.nom.padEnd(24), ap ? "passe" : "ÉCHEC", "sauts envers", n, "normal", nn, ((Date.now() - t) / 1000).toFixed(0) + "s");
  }
}
