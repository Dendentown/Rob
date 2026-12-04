// Classeur de tous les sets (une feuille par set + les situations hors sets), à faire défiler comme des images.
// node outils/neon-dash/schemas/classeur.js <dossier>   (génère les schémas puis <dossier>/index.html)
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const dir = path.resolve(process.argv[2] || "classeur"), ici = __dirname;
fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
execFileSync("node", [path.join(ici, "motifs.js"), dir], { stdio: "ignore" });
execFileSync("node", [path.join(ici, "situations.js"), path.join(dir, "hors")], { stdio: "ignore" });
for (let k = 1; k <= 20; k++) fs.rmSync(path.join(dir, "set" + k), { recursive: true, force: true });
const horsHtml = fs.readFileSync(path.join(dir, "hors", "index.html"), "utf8");
fs.rmSync(path.join(dir, "hors", "index.html"), { force: true });
const unesc = (t) => t.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const liste = JSON.parse(fs.readFileSync(path.join(dir, "liste.json"), "utf8"));
const feuilles = [];
for (let k = 1; k <= 20; k++) { const cases = liste.filter((c) => c[0] === k).map((c) => [c[1], c[2]]); if (cases.length) feuilles.push({ nom: String(k), cases }); }
const hors = [...horsHtml.matchAll(/<img src="([^"]*)" alt="([^"]*)"/g)].map((m) => [unesc(m[1]), unesc(m[2])]);
feuilles.push({ nom: "+", cases: hors.map(([f, n]) => ["hors/" + f, n]) });
require("./classeurPage.js")(dir, "Néon Dash — tous les sets", feuilles);
console.log("ok :", feuilles.map((f) => f.nom + "(" + f.cases.length + ")").join(" "));
