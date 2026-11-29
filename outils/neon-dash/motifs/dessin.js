// node dessin.js set1 > set1.svg : motifs À L'ÉCHELLE du jeu + trajectoire simulée (route avec objet si possible)
const B = require("./banc.js"), M = B.M, U = B.U;
const nomSet = process.argv[2], set = require("./" + nomSet + ".js");
const res = process.argv[3] ? JSON.parse(require("fs").readFileSync(process.argv[3])) : {};
const u = 11, W = 680, PW = 320, PH = 150, col = 2;
let out = [];
const hp = Math.ceil(set.length / col) * (PH + 10) + 54;
out.push(`<svg width="100%" viewBox="0 0 ${W} ${hp}" role="img"><title>${nomSet} à l'échelle, trajectoires simulées</title><desc>Chaque motif dessiné à l'échelle réelle du jeu avec la trajectoire trouvée par la simulation.</desc>`);
set.forEach((mo, i) => {
  const { m, x0, x1, objets } = B.monde(mo);
  const px = 20 + (i % col) * (PW + 20), py = 10 + Math.floor(i / col) * (PH + 10);
  const xa = x0 - 2 * U, gy = py + PH - 14;
  const X = (x) => px + ((x - xa) / U) * u, Y = (y) => gy - ((M.yDe(0) - y) / U) * u;
  const clipX1 = px, clipX2 = px + PW;
  const dans = (x) => x >= xa - U && X(x) <= clipX2;
  out.push(`<text class="th" x="${px}" y="${py + 14}">${i + 1}. ${mo.nom}</text>`);
  if (res[mo.nom]) out.push(`<text class="ts" x="${px + PW}" y="${py + 14}" text-anchor="end">${res[mo.nom]}</text>`);
  for (const r of m.rects) {
    if (r.x + r.w < xa || X(r.x) > clipX2) continue;
    const x1r = Math.max(X(r.x), clipX1), x2r = Math.min(X(r.x + r.w), clipX2);
    const y1 = Math.max(Y(r.y), py + 22), y2 = Math.min(Y(r.y + r.h), gy + 12);
    if (x2r <= x1r || y2 <= y1) continue;
    const c = r.type === "sol" ? 'fill="var(--bg2)" stroke="#888780"' : r.type === "plafond" ? 'fill="none" stroke="#7F77DD"' : 'fill="none" stroke="#1D9E75"';
    out.push(`<rect x="${x1r.toFixed(1)}" y="${y1.toFixed(1)}" width="${(x2r - x1r).toFixed(1)}" height="${(y2 - y1).toFixed(1)}" ${c} stroke-width="1"/>`);
  }
  for (const p of m.piques) if (dans(p.x)) { const b = Y(p.y), s = p.bas ? 1 : -1; out.push(`<polygon points="${X(p.x).toFixed(1)},${b} ${X(p.x + U / 2).toFixed(1)},${(b + s * u * 0.9).toFixed(1)} ${X(p.x + U).toFixed(1)},${b}" fill="#D4537E"/>`); }
  for (const o of m.bulles) if (dans(o.x)) out.push(`<circle cx="${X(o.x).toFixed(1)}" cy="${Y(o.y).toFixed(1)}" r="${u * 0.6}" fill="none" stroke="#378ADD" stroke-width="1.5"/>`);
  for (const o of m.boites) if (dans(o.x)) out.push(`<rect x="${(X(o.x) - u / 2).toFixed(1)}" y="${(Y(o.y) - u / 2).toFixed(1)}" width="${u}" height="${u}" rx="2" fill="none" stroke="#BA7517" stroke-width="1.5"/>`);
  if (mo.emplacements) for (let k = 0; k < mo.emplacements; k++) for (const o of B.monde(mo, k).objets) out.push(`<rect x="${(X(o.x) - u / 2).toFixed(1)}" y="${(Y(o.y) - u / 2).toFixed(1)}" width="${u}" height="${u}" rx="2" fill="none" stroke="#BA7517" stroke-width="1.5" stroke-dasharray="2 2"/>`);
  for (const r of m.rects) if (r.traverse && r.x + r.w > xa && X(r.x) < clipX2) { const x1r = Math.max(X(r.x), clipX1), x2r = Math.min(X(r.x + r.w), clipX2); out.push(`<rect x="${x1r.toFixed(1)}" y="${Y(r.y).toFixed(1)}" width="${(x2r - x1r).toFixed(1)}" height="${(r.h / U * u).toFixed(1)}" fill="var(--bg)" stroke="#1D9E75" stroke-width="1.2" stroke-dasharray="3 2"/>`); }
  for (const o of m.tremplins) if (dans(o.x)) out.push(`<rect x="${X(o.x).toFixed(1)}" y="${(Y(o.y) - 4).toFixed(1)}" width="${u}" height="4" fill="#EF9F27"/>`);
  for (const o of m.tapis) if (dans(o.x)) out.push(`<rect x="${X(o.x).toFixed(1)}" y="${(Y(o.y) - 4).toFixed(1)}" width="${(o.w / U * u).toFixed(1)}" height="4" fill="${o.dir > 0 ? '#D85A30' : '#7F77DD'}" fill-opacity="0.5"/>`);
  for (const o of m.pendules) if (dans(o.x) && !o.sync) { const b = M.posPendule(o, 0); out.push(`<line x1="${X(o.x)}" y1="${Y(o.py)}" x2="${X(b.x).toFixed(1)}" y2="${Y(b.y).toFixed(1)}" stroke="#888780" stroke-dasharray="3 2"/><circle cx="${X(b.x).toFixed(1)}" cy="${Y(b.y).toFixed(1)}" r="${u * 0.5}" fill="#D4537E"/>`); }
  for (const o of m.scies) if (dans(o.x) && !o.sync) { out.push(`<line x1="${X(o.x)}" y1="${Y(o.yc - o.amp)}" x2="${X(o.x)}" y2="${Y(o.yc + o.amp)}" stroke="#D4537E" stroke-dasharray="2 3"/><circle cx="${X(o.x)}" cy="${Y(o.yc)}" r="${u * 0.5}" fill="#D4537E"/>`); }
  // trajectoire
  const j0 = M.nouveauJoueur(); M.placer(j0, { x: 0, g: 0 });
  const ch = (objets.length && B.chercher(m, j0, x1 + 2 * U, objets)) || B.chercher(m, j0, x1 + 2 * U, null);
  if (ch) {
    const j = M.copier(j0); const pts = []; let prec = false;
    const vus = new Set();
    ch.forEach((a, k) => { M.etape(j, m, 1 / 120, a);
      for (const o of m.pendules) if (o.sync && !vus.has(o.id) && j.x + U / 2 >= o.x - U) { vus.add(o.id);
        const b = M.posPendule(o, j.t - j.trig[o.id]);
        out.push(`<line x1="${X(o.x)}" y1="${Y(o.py)}" x2="${X(b.x).toFixed(1)}" y2="${Y(b.y).toFixed(1)}" stroke="#888780" stroke-dasharray="3 2"/><circle cx="${X(b.x).toFixed(1)}" cy="${Y(b.y).toFixed(1)}" r="${u * 0.5}" fill="#D4537E"/>`); }
      for (const o of m.scies) if (o.sync && !vus.has(o.id) && j.x + U / 2 >= o.x) { vus.add(o.id);
        const yy = M.yScie(o, j.t - j.trig[o.id]);
        out.push(`<line x1="${X(o.x)}" y1="${Y(o.yc - o.amp)}" x2="${X(o.x)}" y2="${Y(o.yc + o.amp)}" stroke="#D4537E" stroke-dasharray="2 3"/><circle cx="${X(o.x)}" cy="${Y(yy).toFixed(1)}" r="${u * 0.5}" fill="#D4537E"/><circle cx="${X(o.x)}" cy="${Y(yy).toFixed(1)}" r="${u * 0.5 + 3}" fill="none" stroke="#D4537E" stroke-dasharray="1 2"/>`); } if (k % 3 === 0 && j.x >= xa) pts.push(`${X(j.x + U / 2).toFixed(1)},${Y(j.y + U / 2).toFixed(1)}`);
      if (a && !prec && j.x >= xa) out.push(`<circle cx="${X(j.x + U / 2).toFixed(1)}" cy="${Y(j.y + U / 2).toFixed(1)}" r="2.5" fill="#EF9F27"/>`); prec = a; });
    out.push(`<polyline points="${pts.filter((p) => +p.split(",")[0] <= clipX2).join(" ")}" fill="none" stroke="#EF9F27" stroke-width="1.5" stroke-dasharray="4 3"/>`);
  }
});
const y = hp - 14;
out.push(`<text class="ts" x="20" y="${y - 14}">Échelle réelle (1 case = 1 bloc). Pointillés orange : trajectoire simulée ; point orange : appui.</text><text class="ts" x="20" y="${y}">Plateforme en pointillés : traversable par le bas ; objet en pointillés : emplacement possible (2 sur 3 au hasard).</text></svg>`);
console.log(out.join("\n"));
