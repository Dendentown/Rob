// Faisabilité des passages en VAISSEAU : recherche en largeur par pas de 0,05 s (commande continue)
const M = require(require("path").join(__dirname, "../../../jeux/dash/moteur.js"));
const NB = +(process.env.NB || 15), OFFS = (process.env.OFFS || "0").split(",").map(Number), PROPRE = process.argv[2] === "propre";
const dt = 1 / 120, PAS = 6;
function local(m, x1, x2) {
  const loc = { reperes: m.reperes, fin: Infinity };
  M.LISTES.forEach((k) => { loc[k] = m[k].filter((o) => o.x + (o.w || 30) > x1 && o.x < x2).map((o) => Object.assign({}, o)); });
  return loc;
}
function faisable(m, r, cible, t0) {
  const loc = local(m, r.x - 200, cible + 400);
  const j0 = M.nouveauJoueur(); M.placer(j0, r); j0.t = t0;
  let couche = [j0];
  for (let pas = 0; pas < 400 && couche.length; pas++) {
    const vus = new Map();
    for (const j of couche) for (const appui of [false, true]) {
      const c = M.copier(j); let ok = true;
      for (let q = 0; q < PAS && ok; q++) { const ev = M.etape(c, loc, dt, appui); if (ev.includes("chute") || (PROPRE && ev.includes("choc"))) ok = false; }
      if (!ok) continue;
      if (c.x >= cible) return "ok";
      const k = Math.round(c.x / 6) + "," + Math.round(c.y / 3) + "," + Math.round(c.vy / 40) + c.mode;
      const v = vus.get(k); if (!v || c.x > v.x) vus.set(k, c);
    }
    couche = [...vus.values()].sort((a, b) => b.x - a.x).slice(0, 4000);
  }
  return "bloqué";
}
let total = 0, echecs = 0; const par = {};
for (let s = 1; s <= NB; s++) {
  const m = M.creerMonde(s * 104729, { longueur: 1000 }); M.etendre(m, 1000 * 30 + 3000);
  const reps = m.reperes;
  for (let i = 0; i < reps.length - 1; i++) {
    const r = reps[i]; if (!(r.nom || "").startsWith("vaisseau")) continue;
    const cible = reps[i + 1].x + 2 * M.U;
    for (const t0 of OFFS) { total++; const res = faisable(m, r, cible, t0); if (res !== "ok") { echecs++; par[r.nom] = (par[r.nom] || 0) + 1; console.log("graine", s * 104729, r.nom, Math.round(r.x / 30), "t0", t0, res); } }
  }
}
console.log("passages vaisseau testés :", total, "· échecs :", echecs, par);
