// Matchs bot contre bot avec le vrai moteur de Néon Jam.
//   NIV=moyen,fort NB=50 node outils/neon-jam/match_sim.js
// NIV : niveau du joueur 0 (en bas) puis du joueur 1. NB : nombre de matchs. PTS : points pour gagner.
const M = require("../../jeux/jam/moteur.js");
const B = require("../../jeux/jam/bot.js");
const [n0, n1] = (process.env.NIV || "moyen,moyen").split(",");
const NB = +(process.env.NB || 40), PTS = +(process.env.PTS || 50), DT = 1 / 60;
let vic = [0, 0], duree = 0, ech = [], types = {}, lancers = {}, parfaits = [0, 0], nl = [0, 0], glisses = [0, 0], spec = [0, 0], vmax = 0, murs = 0, bloque = 0;
for (let k = 0; k < NB; k++) {
  const E = M.creerEtat({ serveur: k % 2, points: PTS });
  const m = [B.nouveau(n0), B.nouveau(n1)];
  let t = 0;
  while (E.phase !== "fin" && t < 1200) {
    M.etape(E, DT, [B.decider(E, 0, m[0]), B.decider(E, 1, m[1])]);
    for (const e of E.evts) {
      if (e.type === "lancer") { lancers[e.genre] = (lancers[e.genre] || 0) + 1; vmax = Math.max(vmax, e.v); }
    }
    if (E.disque.mur) { murs += 0; }
    t += DT;
  }
  if (E.phase !== "fin") { bloque++; continue; }
  vic[E.gagnant]++; duree += t;
  for (const e of E.echanges) { ech.push(e.echange); types[e.type] = (types[e.type] || 0) + 1; }
  E.joueurs.forEach((J, i) => { parfaits[i] += J.stats.parfaits; nl[i] += J.stats.lancers; glisses[i] += J.stats.glisses; spec[i] += J.stats.speciaux; });
}
const moy = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
const fini = NB - bloque;
console.log(`${NB} matchs ${n0} (bas) contre ${n1} (haut), ${PTS} points`);
console.log(`victoires : ${n0} ${vic[0]} · ${n1} ${vic[1]}   bloqués : ${bloque}`);
console.log(`durée moyenne : ${(duree / Math.max(1, fini)).toFixed(0)} s   échanges/match : ${(ech.length / Math.max(1, fini)).toFixed(1)}`);
console.log(`lancers par échange : moyenne ${moy(ech).toFixed(1)}, max ${Math.max(...ech)}`);
const tot = ech.length;
console.log("points gagnés par :", Object.entries(types).map(([k, v]) => `${k} ${(100 * v / tot).toFixed(0)} %`).join(" · "));
const nt = Object.values(lancers).reduce((a, b) => a + b, 0);
console.log("lancers :", Object.entries(lancers).map(([k, v]) => `${k} ${(100 * v / nt).toFixed(0)} %`).join(" · "));
console.log(`parfaits : ${n0} ${(100 * parfaits[0] / nl[0]).toFixed(0)} % · ${n1} ${(100 * parfaits[1] / nl[1]).toFixed(0)} %   glissades/match : ${(glisses[0] / fini).toFixed(1)} / ${(glisses[1] / fini).toFixed(1)}   spéciaux/match : ${(spec[0] / fini).toFixed(1)} / ${(spec[1] / fini).toFixed(1)}`);
console.log(`vitesse max du disque : ${vmax.toFixed(1)} u/s (terrain 10 × 20)`);
