// node trace.js set1 "Choix" [objet]
const B = require("./banc.js"), M = B.M, U = B.U;
const mo = require("./" + process.argv[2] + ".js").find((o) => o.nom.startsWith(process.argv[3]));
const { m, x0, x1, objets } = B.monde(mo);
const j0 = M.nouveauJoueur(); M.placer(j0, { x: 0, g: 0 });
const ch = B.chercher(m, j0, x1 + 2 * U, process.argv[4] ? objets : null);
if (!ch) { console.log("impassable"); process.exit(); }
const j = M.copier(j0); let sol = true, prec = false;
ch.forEach((a, i) => {
  const ev = M.etape(j, m, 1 / 120, a);
  const X = ((j.x - x0) / U).toFixed(2), Y = ((M.yDe(0) - U - j.y) / U).toFixed(2);
  if (a && !prec) console.log("appui    x", X, "h", Y, j.sol ? "(sol)" : "(air)");
  if (!a && prec) console.log("relâche  x", X, "h", Y);
  if (ev.length) console.log("  ", ev.join(","), "x", X, "h", Y);
  if (j.sol !== sol && j.sol) console.log("  pose   x", X, "h", Y);
  sol = j.sol; prec = a;
});
