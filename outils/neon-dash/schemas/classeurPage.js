// Page « classeur » : une feuille par set (cases schéma + nom), à faire défiler, avec boutons de feuille en bas.
// ecrireClasseur(dossier, titre, [{ nom, cases: [[fichier.svg, nom], ...] }, ...])
const fs = require("fs"), path = require("path");
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
module.exports = function ecrireClasseur(dir, titre, feuilles) {
const feuille = (f, i) => {
  const n = f.cases.length, cp = Math.ceil(n / 2), lp = 2, cq = 2, lq = Math.ceil(n / 2);
  return `<section class="f" style="--cp:${Math.min(cp, 5)};--lp:${Math.ceil(n / Math.min(cp, 5))};--cq:${n > 10 ? 3 : cq};--lq:${Math.ceil(n / (n > 10 ? 3 : cq))}">` +
    f.cases.map(([s, nom]) => `<figure><img src="${esc(s)}" alt="${esc(nom)}" loading="${i < 2 ? "eager" : "lazy"}"><figcaption>${esc(nom)}</figcaption></figure>`).join("") + `</section>`;
};
fs.writeFileSync(path.join(dir, "index.html"), `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(titre)}</title>
<link href="https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap" rel="stylesheet">
<style>
:root{color-scheme:dark}*{box-sizing:border-box;min-width:0}
html,body{margin:0;height:100%;background:#07020f;overflow:hidden;font-family:"Press Start 2P",monospace}
#p{height:100dvh;display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;padding-bottom:42px}
#p::-webkit-scrollbar{display:none}
.f{flex:0 0 100%;height:100%;scroll-snap-align:start;display:grid;gap:6px;padding:6px;grid-template-columns:repeat(var(--cp),1fr);grid-template-rows:repeat(var(--lp),1fr)}
figure{margin:0;display:flex;flex-direction:column;background:#0a0418;border:1px solid #2a1f45;border-radius:6px;overflow:hidden;min-height:0}
img{flex:1;min-height:0;width:100%;object-fit:contain}
figcaption{font-size:clamp(7px,1vw,11px);line-height:1.6;color:#19f0ff;text-align:center;padding:3px 2px}
nav{position:fixed;left:0;right:0;bottom:0;height:42px;display:flex;align-items:center;justify-content:center;gap:6px;background:#07020f}
nav button{font:inherit;font-size:11px;width:32px;height:30px;border:2px solid #ff2bd6;background:#0a0418;color:#ff2bd6;cursor:pointer;padding:0}
nav button.on{background:#ff2bd6;color:#07020f;box-shadow:0 0 10px #ff2bd6}
nav .fl{border-color:#19f0ff;color:#19f0ff}
@media (orientation:portrait){.f{grid-template-columns:repeat(var(--cq),1fr);grid-template-rows:repeat(var(--lq),1fr)}figcaption{font-size:clamp(7px,2.4vw,10px)}nav button{width:28px}}
</style></head><body>
<div id="p">${feuilles.map(feuille).join("")}</div>
<nav><button class="fl" data-d="-1">◀</button>${feuilles.map((f, i) => `<button data-i="${i}">${esc(f.nom)}</button>`).join("")}<button class="fl" data-d="1">▶</button></nav>
<script>
const p = document.getElementById("p"), bs = [...document.querySelectorAll("nav [data-i]")], n = bs.length;
const cur = () => Math.round(p.scrollLeft / p.clientWidth);
const aller = (i) => p.scrollTo({ left: Math.max(0, Math.min(n - 1, i)) * p.clientWidth, behavior: "smooth" });
const maj = () => bs.forEach((b, i) => b.classList.toggle("on", i === cur()));
p.addEventListener("scroll", maj, { passive: true }); maj();
document.querySelector("nav").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.i != null) aller(+b.dataset.i); else aller(cur() + +b.dataset.d); });
addEventListener("keydown", (e) => { if (e.key === "ArrowRight") aller(cur() + 1); if (e.key === "ArrowLeft") aller(cur() - 1); });
addEventListener("resize", () => p.scrollTo({ left: cur() * p.clientWidth }));
</script></body></html>`);
};
