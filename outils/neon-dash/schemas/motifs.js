const B = require("../motifs/banc.js"), M = B.M, U = M.U, fs = require("fs"), dessinerSchema = require("./dessin.js");
// usage : node outils/neon-dash/schemas/motifs.js <dossier> [set]  → <dossier>/sK_N.svg (un schéma par motif) + liste.json
const dir = process.argv[2] || "schemas-sets", seul = +process.argv[3] || 0; fs.mkdirSync(dir, { recursive: true });
const liste = [];
for (let k = 1; k <= 20; k++) { if (!fs.existsSync(`${__dirname}/../motifs/set${k}.js`)) continue; if (seul && k !== seul) continue;
  const set = require(`../motifs/set${k}.js`);
  set.forEach((mo, i) => {
    const svg = dessinerSchema(mo, k);
    const f = `s${k}_${i + 1}.svg`;
    fs.writeFileSync(`${dir}/${f}`, svg);
    liste.push([k, f, mo.nom]);
  });
}
fs.writeFileSync(`${dir}/liste.json`, JSON.stringify(liste));
// une page par set (artefact « Néon Dash — set K »)
const ecrirePage = require("./page.js");
for (let k = 1; k <= 20; k++) { const c = liste.filter((l) => l[0] === k); if (!c.length) continue; const d = `${dir}/set${k}`; fs.mkdirSync(d, { recursive: true }); c.forEach(([, f]) => fs.copyFileSync(`${dir}/${f}`, `${d}/${f}`)); ecrirePage(d, `Néon Dash — set ${k}`, c.map(([, f, n]) => [f, n]), 5, 2); }
console.log(liste.length);
