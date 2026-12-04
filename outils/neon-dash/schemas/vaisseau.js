// Classeur de la zone VAISSEAU : une feuille par set vaisseau (motifs/vaisseau.js), 10 situations chacun.
// node outils/neon-dash/schemas/vaisseau.js <dossier>   → <dossier>/vK_N.svg + index.html
const B = require("../motifs/banc.js"), M = B.M, U = M.U, fs = require("fs"), dessinerSchema = require("./dessin.js");
const { aides, sets } = require("../motifs/vaisseau.js");
const dir = process.argv[2] || "classeur-vaisseau"; fs.mkdirSync(dir, { recursive: true });
const feuilles = sets.map(([set, liste], k) => ({ nom: "V" + (k + 1), cases: liste.map((s, i) => {
  const mo = { nom: s.nom, f(h, x) {
    const m = h.m, sol0 = M.yDe(0), haut = sol0 - 8 * U, r = M.mulberry32(77 + k * 10 + i);
    m.portails.push({ id: m.id++, x: x + 3 * U, haut, bas: sol0, mode: "vaisseau" });
    const l = s.f(aides(m, sol0, r), x + 7 * U);
    const cx = x + (7 + l) * U;
    m.portails.push({ id: m.id++, x: cx + 2 * U, haut, bas: sol0, mode: "cube" });
    const L = Math.ceil((cx - x) / U) + 6;
    m.rects.push({ id: m.id++, x, y: sol0, w: L * U, h: 400, type: "sol" });
    m.rects.push({ id: m.id++, x: x + 3 * U, y: -400, w: cx - x, h: haut + 400, type: "plafond" });
    return { l: L, g: 0 };
  } };
  const f = `v${k + 1}_${i + 1}.svg`;
  fs.writeFileSync(`${dir}/${f}`, dessinerSchema(mo, 0, { top: 9, bot: 0 }));
  return [f, `${i + 1} · ${s.nom}`];
}) }));
require("./classeurPage.js")(dir, "Néon Dash — classeur vaisseau", feuilles);
console.log(feuilles.map((f) => f.nom + "(" + f.cases.length + ")").join(" "));
