// Page « planche » : toutes les cases sur un seul écran (schéma + nom), comme les artefacts des sets.
// ecrirePage(dossier, titre, [[fichier.svg, nom], ...], colonnesPaysage, lignesPaysage)
const fs = require("fs");
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
module.exports = function ecrirePage(dir, titre, cases, cp, lp) {
  const n = cases.length, colP = Math.ceil(n / Math.ceil(n / Math.min(3, n))) <= 3 ? Math.min(3, n) : 3;
  const tiles = cases.map(([f, nom]) => `<figure><img src="${esc(f)}" alt="${esc(nom)}"><figcaption>${esc(nom)}</figcaption></figure>`).join("");
  const portC = n <= 10 ? 2 : 3, portL = Math.ceil(n / portC);
  fs.writeFileSync(`${dir}/index.html`, `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(titre)}</title>
<style>
:root{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
html,body{margin:0;height:100%;background:#07020f;overflow:hidden;font-family:"Press Start 2P",monospace}
.g{height:100dvh;display:grid;gap:6px;padding:6px;grid-template-columns:repeat(${cp},1fr);grid-template-rows:repeat(${lp},1fr)}
figure{margin:0;display:flex;flex-direction:column;background:#0a0418;border:1px solid #2a1f45;border-radius:6px;overflow:hidden;min-height:0}
img{flex:1;min-height:0;width:100%;object-fit:contain}
figcaption{font-size:clamp(7px,1vw,11px);line-height:1.6;color:#19f0ff;text-align:center;padding:3px 2px}
@media (orientation:portrait){.g{grid-template-columns:repeat(${portC},1fr);grid-template-rows:repeat(${portL},1fr)}figcaption{font-size:clamp(7px,2.4vw,10px)}}
</style>
<link href="https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap" rel="stylesheet">
</head><body><div class="g">${tiles}</div></body></html>`);
};
