// Page d'essai jouable de Néon Dash (artefact claude.ai) : même présentation que le jeu, une seule situation.
// node outils/neon-dash/essai/creer.js <sortie> set <n> "<Nom>"        motif d'un set (moteur publié)
// node outils/neon-dash/essai/creer.js <sortie> situation "<nom>"     situation hors set (MORCEAUX)
// node outils/neon-dash/essai/creer.js <sortie> proposition <fichier> proposition pas encore dans le jeu (propositions/*.js)
// node outils/neon-dash/essai/creer.js <sortie> fichier <setN.js> [nom] tout un set de propositions du banc : boutons 1…10 pour choisir
// Puis publier <sortie>/index.html, moteur.js, piste.js sur l'artefact d'essai (même lien à chaque fois).
const fs = require("fs"), path = require("path");
const [sortie, type, a, b] = process.argv.slice(2);
if (!sortie || !type) { console.error("usage : creer.js <sortie> set|situation|proposition …"); process.exit(1); }
const ici = __dirname, racine = path.join(ici, "../../..");
fs.mkdirSync(sortie, { recursive: true });
let mot = fs.readFileSync(path.join(racine, "jeux/dash/moteur.js"), "utf8");
const fin = "porteOuverte };";
if (!mot.includes(fin)) throw new Error("export du moteur introuvable");
mot = mot.replace(fin, "porteOuverte, aides, marquerVolantes, rectsDuMoment };");
fs.writeFileSync(path.join(sortie, "moteur.js"), mot);
let piste;
if (type === "set") piste = `window.PISTE = { type: "set", set: ${+a}, nom: ${JSON.stringify(b)} };`;
else if (type === "situation") piste = `window.PISTE = { type: "situation", nom: ${JSON.stringify(a)} };`;
else if (type === "proposition") piste = `window.PISTE = Object.assign({ type: "motif" }, ${fs.readFileSync(path.resolve(a), "utf8").trim()});`;
else if (type === "fichier") { // tout un fichier de set du banc (ex. motifs/set9.js) : on choisit le motif par des boutons
  const src = fs.readFileSync(path.resolve(a), "utf8");
  piste = `window.PISTE = { type: "liste", nom: ${JSON.stringify(b || path.basename(a, ".js"))}, liste: (function () { const module = { exports: null }; ${src}\n; return module.exports; })() };`;
}
else throw new Error("type inconnu : " + type);
fs.writeFileSync(path.join(sortie, "piste.js"), piste + "\n");
fs.copyFileSync(path.join(ici, "modele.html"), path.join(sortie, "index.html"));
// vérification : la piste se construit dans Node
global.window = global; global.U = 30; eval(piste);
const M = require(path.join(sortie, "moteur.js"));
const m = construire(M, window.PISTE);
if (window.PISTE.liste) window.PISTE.liste.forEach((mo, i) => construire(M, Object.assign({}, window.PISTE, { choix: i })));
console.log("ok :", window.PISTE.nom, "—", m.rects.length, "blocs,", m.bulles.length, "bulles,", m.boites.length, "objets");
function construire(M, P) { const f = new Function("M", "PISTE", fs.readFileSync(path.join(ici, "modele.html"), "utf8").match(/\/\/ CONSTRUIRE[\s\S]*?\/\/ FIN CONSTRUIRE/)[0] + "\nreturn construire(M, PISTE);"); return f(M, P).m; }
