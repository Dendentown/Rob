// Essai jouable d'un SET VAISSEAU (propositions motifs/vaisseau.js) : écrit un fichier de set autonome puis appelle creer.js.
// node outils/neon-dash/essai/vaisseau.js <k 1..6> <sortie>
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const [k, sortie] = [+process.argv[2], process.argv[3]];
const V = require("../motifs/vaisseau.js"), [nomSet, liste] = V.sets[k - 1];
const src = fs.readFileSync(path.join(__dirname, "../motifs/vaisseau.js"), "utf8");
const bout = (debut, fin) => src.slice(src.indexOf(debut), src.indexOf(fin, src.indexOf(debut)) + fin.length);
const fichier = `const U = 30;
${bout("function aides(", "\n}\n")}
${bout("const couloir = ", "});\n")}
${bout("const ras = ", "} };\n")}
const r0 = (s) => () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const SITU = [${liste.map((s) => `[${JSON.stringify(s.nom)}, ${s.f.toString()}]`).join(",\n")}];
module.exports = SITU.map(([nom, sf], i) => ({ nom, f(h, x) {
  const m = h.m; h.sol(x, x + 3 * U, 0); const sol0 = m.rects[m.rects.length - 1].y, haut = sol0 - 8 * U;
  m.portails.push({ id: m.id++, x: x + 3 * U, haut, bas: sol0, mode: "vaisseau" });
  const l = sf(aides(m, sol0, r0(77 + i)), x + 7 * U);
  const cx = x + (7 + l) * U;
  m.portails.push({ id: m.id++, x: cx + 2 * U, haut, bas: sol0, mode: "cube" });
  const L = Math.ceil((cx - x) / U) + 6;
  h.sol(x + 3 * U, x + L * U, 0);
  m.rects.push({ id: m.id++, x: x + 3 * U, y: -400, w: cx - x, h: haut + 400, type: "plafond" });
  return { l: L, g: 0 };
} }));
`;
const f = path.join("/tmp", `vset${k}.js`); fs.writeFileSync(f, fichier);
execFileSync("node", [path.join(__dirname, "creer.js"), sortie, "fichier", f, "Vaisseau " + nomSet.toLowerCase()], { stdio: "inherit" });
