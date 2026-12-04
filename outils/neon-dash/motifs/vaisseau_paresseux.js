// node outils/neon-dash/motifs/vaisseau_paresseux.js <k> (après essai/vaisseau.js <k> …, qui écrit /tmp/vset<k>.js) : liste les stratégies paresseuses (jamais / toujours appuyer, hauteur fixe hN) qui passent sans choc. « - » = aucune, c’est ce qu’on veut.
// pour chaque situation : quelles stratégies « paresseuses » passent sans choc ? (jamais appuyer, toujours appuyer, hauteur fixe)
const B = require("/home/claude/rob/outils/neon-dash/motifs/banc.js"), M = B.M, U = M.U;
const k = +process.argv[2]; const set = require(`/tmp/vset${k}.js`);
set.forEach((mo, i) => {
  const ok = [];
  const strat = [["bas", () => false], ["haut", () => true]];
  for (let n = 0.5; n <= 7.5; n += 0.5) strat.push(["h" + n, n]);
  for (const [nom, s] of strat) {
    const { m, x1 } = B.monde(mo); const j = M.nouveauJoueur(); M.placer(j, { x: 0, g: 0 });
    let sol0 = null, chocs = 0, fin = false;
    for (let f = 0; f < 120 * 10; f++) {
      if (sol0 == null) sol0 = j.y;
      let ap;
      if (typeof s === "function") ap = j.mode === "vaisseau" ? s() : false;
      else { const cible = sol0 + U - s * U - U / 2; ap = j.mode === "vaisseau" ? (j.y > cible || j.vy > 120) && !(j.vy < -120) : false; }
      const ev = M.etape(j, m, 1 / 120, ap); if (ev.some((e) => ["choc", "chute", "touche", "laser", "scie"].includes(e))) chocs++;
      if (j.x > x1) { fin = true; break; } }
    if (fin && chocs === 0) ok.push(nom);
  }
  console.log(`V${k}.${i + 1}`, mo.nom.padEnd(22), ok.join(" ") || "-");
});
