// Depuis CHAQUE point de reprise, à l'arrêt (et à divers instants pour les pièges animés) :
// peut-on atteindre le point suivant sans chute (et sans choc en mode "propre") ?
const M = require(require("path").join(__dirname, "../../../jeux/dash/moteur.js"));
const LONG = +(process.env.LONG || 700), NB = +(process.env.NB || 10), OFFS = (process.env.OFFS || "0").split(",").map(Number);
const dt = 1 / 120, PROPRE = process.argv[2] === "propre", DETAIL = process.argv[3];
const ANIMES = ["mobiles", "lasers", "pendules", "scies"];
function local(m, x1, x2) {
  const loc = { reperes: m.reperes, fin: Infinity };
  M.LISTES.forEach((k) => { loc[k] = m[k].filter((o) => o.x + (o.w || 30) > x1 && o.x < x2).map((o) => Object.assign({}, o)); });
  loc.anime = ANIMES.some((k) => loc[k].length);
  return loc;
}
function depuis(m, r, cibleX, t0) {
  const loc = local(m, r.x - 200, cibleX + 400);
  const j0 = M.nouveauJoueur(); M.placer(j0, r); j0.t = t0;
  const memo = new Set(), pile = [j0];
  let n = 0;
  while (pile.length) {
    if (++n > +(process.env.BUDGET || 1500000)) return "trop long";
    const j = pile.pop();
    if (j.x >= cibleX) return "ok";
    const k = j.mode === "vaisseau" ? "V" + Math.round(j.x / 4) + "," + Math.round(j.y / 4) + "," + Math.round(j.vy / 60) + "," + Math.round(j.t * 10) + "," + Math.round(j.v / 10) :
      Math.round(j.x) + "," + Math.round(j.y / 2) + "," + Math.round(j.vy / 40) + "," + Math.round(j.v) + (j.sol ? 1 : 0) + (j.tenu ? 1 : 0) + (j.prec ? 1 : 0) + (j.charge ? 1 : 0)
      + j.grav + j.mode + j.anneaux.length + "," + j.bulles.length + "," + Object.keys(j.trig).length + (loc.anime ? "," + Math.round(j.t * 30) : "") + "," + Math.round(j.inv * 10);
    if (memo.has(k)) continue; memo.add(k);
    // en vaisseau, la commande est continue : on décide toutes les 6 images (0,05 s)
    const pas = j.mode === "vaisseau" ? 6 : 1;
    for (const appui of [false, true]) {
      const c = M.copier(j);
      let mauvais = false;
      for (let q = 0; q < pas && !mauvais; q++) {
        const ev = M.etape(c, loc, dt, appui);
        if (ev.includes("chute") || (PROPRE && ev.includes("choc"))) mauvais = true;
      }
      if (!mauvais) pile.push(c);
    }
  }
  return "bloqué";
}
let total = 0, echecs = 0; const parType = {};
for (let s = +(process.env.START || 1); s < +(process.env.START || 1) + NB; s++) {
  const m = M.creerMonde(s * 104729, { longueur: LONG });
  M.etendre(m, LONG * M.U + 2000);
  const reps = m.reperes.filter((r, i, a) => i === 0 || r.x !== a[i - 1].x);
  for (let i = 0; i < reps.length - 1; i++) {
    const cible = reps[i + 1].x + 2 * M.U;
    if (cible > LONG * M.U) break;
    if ((reps[i].nom || "").startsWith("vaisseau")) continue; // vérifiés à part (vais_sim.js)
    for (const t0 of OFFS) {
      total++;
      const res = depuis(m, reps[i], cible, t0);
      if (res !== "ok") { echecs++; const c = reps[i].nom; parType[c] = (parType[c] || 0) + 1; if (DETAIL) console.log("graine", s * 104729, reps[i].nom, Math.round(reps[i].x / 30), "t0", t0, res); }
    }
  }
}
console.log("passages testés :", total, "· échecs :", echecs, parType);
