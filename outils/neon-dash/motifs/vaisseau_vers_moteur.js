// Recopie les sets vaisseau (motifs/vaisseau.js) dans le bloc SETS_VAISSEAU de jeux/dash/moteur.js.
// node outils/neon-dash/motifs/vaisseau_vers_moteur.js
const fs = require("fs"), path = require("path");
const src = fs.readFileSync(path.join(__dirname, "vaisseau.js"), "utf8").split("\n");
const i0 = src.findIndex((l) => l.startsWith("const U = 30;")), i1 = src.findIndex((l) => l.startsWith("module.exports"));
const corps = src.slice(i0 + 1, i1).map((l) => (l ? "    " + l : "")).join("\n");
const p = path.join(__dirname, "../../../jeux/dash/moteur.js"), s = fs.readFileSync(p, "utf8");
const a = s.indexOf("  const SETS_VAISSEAU = (() => {\n"), b = s.indexOf("    return [[\"SCIES\"", a);
if (a < 0 || b < 0) throw new Error("bloc SETS_VAISSEAU introuvable");
fs.writeFileSync(p, s.slice(0, a) + "  const SETS_VAISSEAU = (() => {\n" + corps + "\n" + s.slice(b));
console.log("SETS_VAISSEAU recopié");
