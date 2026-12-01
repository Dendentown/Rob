// pour chaque motif : passage normal (OK attendu) et sans les dalles fissurées (ÉCHEC attendu = pas contournable)
const B = require("./banc.js");
delete require.cache[require.resolve("./" + (process.argv[3] || "set13") + ".js")];
const set = require("./" + (process.argv[3] || "set13") + ".js");
const seul = process.argv[2];
for (const mo of set) { if (seul && mo.nom !== seul) continue;
  const r = B.analyser(mo, { objet: true });
  const sans = { nom: mo.nom, f(h, x, ...a) { const h2 = Object.assign({}, h, { fragile: (x, g, w) => Array.from({ length: w || 1 }, () => ({ id: -1 })) }); return mo.f(h2, x, ...a); } };
  const r2 = B.analyser(sans, {});
  console.log(mo.nom, "|", r.ok ? "OK " + r.sauts.filter((q) => q.x > 0).map((q) => q.x + "/" + q.marge.toFixed(2)).join(" ") + " obj " + r.objets : "ÉCHEC", "| sans dalles :", r2.ok ? "PASSE (contournable)" : "bloqué");
}
