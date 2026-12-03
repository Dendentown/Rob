// Classeur de la zone VAISSEAU : un schéma par type de passage (pour l'instant tout est « hors set »).
// node outils/neon-dash/schemas/vaisseau.js <dossier>   → <dossier>/v_N.svg + index.html
const B = require("../motifs/banc.js"), M = B.M, U = M.U, fs = require("fs"), dessinerSchema = require("./dessin.js");
const dir = process.argv[2] || "classeur-vaisseau"; fs.mkdirSync(dir, { recursive: true });
const VAI = M.MORCEAUX.find((c) => c.nom === "vaisseau");
const TYPES = [["scies", "Scies"], ["cubes", "Cubes en lévitation"], ["serre", "Passage serré"], ["lasers", "Portes laser"],
  ["zigzag", "Zigzag"], ["courant", "Courant d'air"], ["vitesse", "Vitesse"], ["lasersH", "Lasers horizontaux"]];
const cases = [];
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
  cases.push([f, nom]);
});
require("./page.js")(dir, "Néon Dash — classeur vaisseau", cases);
console.log(cases.length, "schémas");
