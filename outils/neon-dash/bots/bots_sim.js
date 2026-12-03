// Harnais des bots de Néon Dash (hors navigateur) : un bot joue des parcours complets avec le vrai
// moteur et le vrai cerveau (cerveau.js), et on note son temps, ses tours et ses chutes.
//   node bots_sim.js                      → graines 7,11,23 en 1 tour, niveau difficile
//   NIV=moyen TOURS=3 GS=5,9,12 node bots_sim.js
//   MS=0.5 node bots_sim.js               → limite de calcul par décision (simule un téléphone lent)
const path = require("path");
const M = require(path.join(__dirname, "../../../jeux/dash/moteur.js"));
const creerCerveau = require(path.join(__dirname, "../../../jeux/dash/cerveau.js"));
const NIVEAUX = { facile: { vit: 0.86, err: 0.03, budget: 1500 }, moyen: { vit: 0.94, err: 0.012, budget: 1500 }, difficile: { vit: 1, err: 0.003, budget: 1500 } }; // = dash.js
const nv = NIVEAUX[process.env.NIV || "difficile"], tours = +(process.env.TOURS || 1), MS = +(process.env.MS || 0);
const graines = (process.env.GS || "7,11,23").split(",").map(Number);
for (const g of graines) {
  const monde = M.creerCircuit(g, { longueur: Math.round(1000 / tours), tours, course: true, debut: tours > 1 ? 1000 - Math.round(1000 / tours) * tours : 0 });
  M.etendre(monde, monde.fin + 3000);
  const cerveau = creerCerveau(M, () => monde);
  const q = M.nouveauJoueur(); q.handi = nv.vit; q.tourL = monde.tourL || 0; q.tourD = monde.tourD || 0;
  let plan = [], tick = 0, a = false, t = 0, chutes = 0, fini = false, tk = 0; const passages = [];
  for (let i = 0; i < 60 * 240; i++) {
    if (i % 2 === 0) { // une commande toutes les 1/30 s, comme dans le jeu
      tick++;
      if (!plan.length || plan.length < 18 || tick % 6 === 0) {
        if (MS) cerveau.limite(performance.now() + MS);
        const p = cerveau.planifier(q, nv.budget, plan);
        if (p && p.length) plan = p;
      }
      if (!plan.length) plan = [false];
      a = plan.shift(); if (Math.random() < nv.err) a = !a;
    }
    const ev = M.etape(q, monde, 1 / 60, a); t += 1 / 60;
    if (ev.includes("chute")) chutes++;
    if (monde.tourL) { const k = Math.floor((q.x - (monde.tourD || 0)) / monde.tourL); if (k > tk) { passages.push(t.toFixed(1)); tk = k; } }
    if (ev.includes("fini")) { fini = true; break; }
  }
  console.log(`graine ${g}, ${tours} tour(s) : ${fini ? "fini en " + t.toFixed(1) + " s" : "bloqué au bloc " + Math.round(q.x / M.U)}, chutes ${chutes}` + (passages.length ? ", tours à " + passages.join(" / ") + " s" : ""));
}
