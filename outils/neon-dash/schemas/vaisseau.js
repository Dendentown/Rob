// Classeur de la zone VAISSEAU : un schéma par type de passage (pour l'instant tout est « hors set »).
// node outils/neon-dash/schemas/vaisseau.js <dossier>   → <dossier>/v_N.svg + index.html
const B = require("../motifs/banc.js"), M = B.M, U = M.U, fs = require("fs"), dessinerSchema = require("./dessin.js");
const dir = process.argv[2] || "classeur-vaisseau"; fs.mkdirSync(dir, { recursive: true });
const VAI = M.MORCEAUX.find((c) => c.nom === "vaisseau");
// ordre du tirage dans le moteur (le 1er tirage choisit le type)
const TYPES = [["scies", "Scies"], ["cubes", "Cubes en lévitation"], ["serre", "Passage serré"], ["lasers", "Portes laser"],
  ["zigzag", "Zigzag"], ["courant", "Courant d'air"], ["vitesse", "Vitesse"], ["lasersH", "Lasers horizontaux"]];
// les 6 sets vaisseau (04/12/2026) : chaque passage existant rangé dans son set
const SETS_V = [["SCIES", ["scies"]], ["LASERS", ["lasers", "lasersH"]], ["PASSAGE SERRÉ", ["serre", "zigzag"]],
  ["CUBES", ["cubes"]], ["COURANT D'AIR", ["courant"]], ["VITESSE", ["vitesse"]]];
const cases = {};
TYPES.forEach(([t, nom], i) => {
  const mo = { nom, f(h, x) {
    h.m.longVaisseau = 38; // un seul passage
    const r = M.mulberry32(1000 + i); let premier = true;
    const a = () => { if (premier) { premier = false; return (i + 0.5) / TYPES.length; } return r(); }; // le 1er tirage choisit le type
    const res = VAI.f(h.m, x, 0, a);
    return { l: res.l, g: 0 };
  } };
  const f = `v_${i + 1}.svg`;
  fs.writeFileSync(`${dir}/${f}`, dessinerSchema(mo, 0, { top: 9, bot: 0 }));
  cases[t] = [f, nom];
});
// une feuille par set vaisseau (comme le classeur des sets normaux), avec les situations déjà présentes
const feuilles = SETS_V.map(([set, l], k) => ({ nom: "V" + (k + 1), cases: l.map((t, i) => [cases[t][0], `${set} ${i + 1} · ${cases[t][1]}`]) }));
require("./classeurPage.js")(dir, "Néon Dash — classeur vaisseau", feuilles);
const rangees = feuilles.flatMap((f) => f.cases);
console.log(rangees.length, "schémas");
