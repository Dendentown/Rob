// Vérifie la physique du disque avec le vrai moteur de Néon Jam.
//   node outils/neon-jam/trajectoire.js          (tous les tests)
//   node outils/neon-jam/trajectoire.js courbe   (un seul : tir, courbe, lob, zigzag, eclair, meteore)
// Pour chaque lancer du joueur 0 (aim de -1 à 1) : temps de vol, rebonds sur les murs,
// où le disque finit (x au fond) et si un joueur immobile au centre l'aurait attrapé.
const M = require("../../jeux/jam/moteur.js"), C = M.C;
const seul = process.argv[2];
function essai(type, mx, my, opts) {
  const E = M.creerEtat();
  E.phase = "jeu"; E.echange = (opts && opts.echange) || 0;
  const J = E.joueurs[0]; J.x = C.L / 2; J.y = 3; J.tient = true; J.tenuDepuis = E.t; J.peutParfait = true;
  if (type === "special") { J.juiced = true; J.parfaits = 3; }
  E.disque.mode = "tenu"; E.disque.lanceur = 0;
  E.joueurs[1].repos = 1e9; // adversaire figé et sans prise : on regarde où va le disque
  M.etape(E, 1 / 120, [{ mx, my, [type]: true }, {}]);
  const d = E.disque, v0 = Math.hypot(d.vx, d.vy), genre = d.special || type;
  let t = 0, minV = 1e9, maxV = 0;
  while (E.phase === "jeu" && t < 5) {
    M.etape(E, 1 / 120, [{}, {}]); t += 1 / 120;
    if (d.mode === "vol") { const v = Math.hypot(d.vx, d.vy); minV = Math.min(minV, v); maxV = Math.max(maxV, v); }
  }
  const p = E.dernierPoint || {};
  return `${genre.padEnd(8)} aim ${String(mx).padStart(4)}  v0 ${v0.toFixed(1).padStart(5)}  vol ${t.toFixed(2)} s  murs ${d.mur || 0}  fin x ${d.x.toFixed(1).padStart(4)}  ${p.type || "?"}` +
    (minV < 1e9 ? `  v ${minV.toFixed(1)}–${maxV.toFixed(1)}` : "");
}
const types = [["tir", 0], ["courbe", 0], ["lob", 0], ["special", 0, 0], ["special", 0.8, 0], ["special", 0, -1]];
for (const [type, my0, myS] of types) {
  if (seul && !(type === seul || (type === "special" && ["zigzag", "eclair", "meteore"].includes(seul)))) continue;
  for (const mx of type === "special" ? [my0] : [-1, -0.5, 0, 0.5, 1]) console.log(essai(type, mx, myS != null ? myS : 0));
}
console.log("\nvitesse selon la longueur de l'échange (tir droit) :");
for (const n of [0, 5, 10, 20, 30]) console.log(`  lancer n° ${n + 1} : ` + essai("tir", 0, 0, { echange: n }).match(/v0 +[\d.]+/)[0]);
