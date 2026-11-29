// node tester.js set1 [nom]
const B = require("./banc.js");
const set = require("./" + process.argv[2] + ".js");
const filtre = process.argv[3];
for (const mo of set) {
  if (filtre && !mo.nom.startsWith(filtre)) continue;
  const t = Date.now();
  // pièges animés : on arrive à plusieurs moments différents et on garde le pire cas
  const anime = (() => { const w = B.monde(mo).m; return w.scies.length + w.pendules.length > 0; })();
  const T0 = anime ? (process.env.T0 || "0,0.5,1,1.5").split(",").map(Number) : [0];
  const pire = (objet) => { let p = null; for (const t0 of T0) { const r = B.analyser(mo, { objet, t0 }); r.t0 = t0;
    const sc = !r.ok ? -1 : Math.min(1, ...r.sauts.filter((s) => !s.facultatif).map((s) => s.largeur));
    if (!p || sc < p.sc) { p = r; p.sc = sc; } } return p; };
  const r = pire(false);
  const ro = B.monde(mo).objets.length === 0 ? null : pire(true);
  // motif « à choix » : chaque emplacement d'objet doit être atteignable
  if (mo.emplacements) for (let k = 0; k < mo.emplacements; k++) {
    const rk = B.analyser(mo, { objet: true, variante: k });
    console.log("".padEnd(16), `objet ${k + 1} :`, !rk.ok ? "IMPASSABLE" : rk.sauts.map((s) => `${s.x}:${s.marge >= 0.05 ? "ok" : s.facultatif ? "fac" : "SERRÉ"}(±${s.marge.toFixed(2)}s)`).join(" "));
  }
  const ligne = (r) => !r ? "—" : !r.ok ? "IMPASSABLE" :
    r.sauts.map((s) => `${s.x}:${s.marge >= 0.05 ? "ok" : s.facultatif ? "fac" : "SERRÉ"}(±${s.marge.toFixed(2)}s,l=${s.largeur.toFixed(2)},d=${s.duree})`).join(" ") + ` | ${r.temps}s, objets ${r.objets}` + (r.t0 ? ` (pire départ t0=${r.t0})` : "");
  console.log(mo.nom.padEnd(16), "sûr :", ligne(r));
  if (ro) console.log("".padEnd(16), "objet :", ligne(ro));
  console.log("".padEnd(16), ((Date.now() - t) / 1000).toFixed(1) + "s");
}
