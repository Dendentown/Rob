// Dessin d'un schéma de motif (SVG) — partagé par motifs.js (sets) et vaisseau.js (zone vaisseau).
const B = require("../motifs/banc.js"), M = B.M, U = M.U;
// opts : top / bot (niveaux du haut et du bas du cadre) ; k (numéro de set, pour les cadres par défaut)
module.exports = function dessinerSchema(mo, k, opts) {
  opts = opts || {};
    const { m, x0, x1 } = B.monde(mo);
    const L0 = x0 - U, L1 = x1 + U, sc = 0.45, top = opts.top != null ? M.yDe(opts.top) : M.yDe(0) - (k === 9 ? 5 : k === 10 ? 7 : k === 11 ? 10 : k === 12 || k === 13 ? 8 : 11) * U, bot = opts.bot != null ? M.yDe(opts.bot) + U : M.yDe(k === 9 || k === 10 || k === 14 || k === 15 || k === 16 || k === 17 ? -3 : 0) + U;
    const W = Math.ceil((L1 - L0) * sc), H = Math.ceil((bot - top) * sc);
    const X = (x) => (x - L0) * sc, Y = (y) => (y - top) * sc, out = [];
    const rect = (x, y, w, h, st, fill) => { const y0 = Math.max(y, top - 10), y1 = Math.min(y + h, bot + 10); if (y1 <= y0) return; out.push(`<rect x="${X(x)}" y="${Y(y0)}" width="${w * sc}" height="${Math.max(2, (y1 - y0) * sc)}" fill="${fill || "#0c0424"}" stroke="${st}" stroke-width="1.5"/>`); };
    (m.portes || []).forEach((o) => { const c = o.inverse ? "#ff3355" : o.duree ? "#19f0ff" : o.verrous ? "#b06bff" : "#ff8a1f"; // orange : normale ; cyan : minutée ; violet : à verrous ; rouge : se ferme
      out.push(`<rect x="${X(o.x)}" y="${Y(Math.max(o.y, top))}" width="${Math.max(3, o.w * sc)}" height="${(o.y + o.h - Math.max(o.y, top)) * sc}" fill="${c}" fill-opacity="${o.inverse ? 0.35 : 0.7}" ${o.inverse ? 'stroke="#ff3355" stroke-dasharray="3 2"' : ""}/>`);
      if (o.duree) out.push(`<text x="${X(o.x) + 4}" y="${Y(o.y + o.h) - 4}" fill="#19f0ff" font-size="10" font-family="monospace">${o.duree}s</text>`); });
    (m.boutons || []).forEach((o) => { const p = (m.portes || []).find((q) => q.id === o.porte) || {}; const c = p.inverse ? "#ff3355" : "#ffe14d";
      out.push(o.dessous ? `<rect x="${X(o.x)}" y="${Y(o.y)}" width="${o.w * sc}" height="${6 * sc}" fill="${c}"/>` : `<rect x="${X(o.x)}" y="${Y(o.y - 6)}" width="${o.w * sc}" height="${6 * sc}" fill="${c}"/>`); });
    (m.sombres || []).forEach((z) => out.push(`<rect x="${X(z.x)}" y="0" width="${z.w * sc}" height="${H}" fill="#000" fill-opacity="0.55" stroke="#6b4fa8" stroke-dasharray="4 3"/>`));
    m.rects.forEach((q) => rect(q.x, q.y, q.w, q.h, q.type === "sol" ? "#19f0ff" : q.type === "plafond" ? "#19f0ff" : q.traverse ? "#3d7bff" : "#3dff7a", q.type === "rebond" ? "#0f4a25" : undefined)); // mur à rebond : rempli de vert
    m.piques.forEach((p) => { const b = Y(p.y), t = p.bas ? b + U * sc * 0.8 : b - U * sc * 0.8; out.push(`<polygon points="${X(p.x) + 1},${b} ${X(p.x) + U * sc / 2},${t} ${X(p.x) + U * sc - 1},${b}" fill="#ff2bd6"/>`); });
    m.boites.forEach((b) => out.push(`<rect x="${X(b.x) - 5}" y="${Y(b.y) - 5}" width="10" height="10" rx="2" fill="none" stroke="#ffb020" stroke-width="2"/>`));
    m.bulles.forEach((b) => out.push(`<circle cx="${X(b.x)}" cy="${Y(b.y)}" r="6" fill="none" stroke="#3d7bff" stroke-width="2"/>`));
    m.tremplins.forEach((t) => out.push(`<rect x="${X(t.x)}" y="${Y(t.y) - 3}" width="${U * sc}" height="3" fill="#ffe14d"/>`));
    m.tapis.forEach((o) => out.push(`<rect x="${X(o.x)}" y="${Y(o.y) - 3}" width="${o.w * sc}" height="3" fill="${o.dir > 0 ? "#ff8a1f" : "#3d7bff"}"/>`));
    m.pendules.forEach((o) => { const bx = o.x + o.L * Math.sin(o.amp * 0.7), by = o.py + o.L * Math.cos(o.amp * 0.7); out.push(`<line x1="${X(o.x)}" y1="${Y(o.py)}" x2="${X(bx)}" y2="${Y(by)}" stroke="#8a7aa8" stroke-dasharray="4 3"/><circle cx="${X(bx)}" cy="${Y(by)}" r="${o.r * sc}" fill="#ff2bd6"/>`); });
    m.scies.forEach((o) => { if (o.amp) out.push(`<line x1="${X(o.x)}" y1="${Y(o.yc - o.amp)}" x2="${X(o.x)}" y2="${Y(o.yc + o.amp)}" stroke="#ff2bd6" stroke-opacity="0.4" stroke-dasharray="3 3"/>`); if (o.ax) out.push(`<line x1="${X(o.x - o.ax)}" y1="${Y(o.yc)}" x2="${X(o.x + o.ax)}" y2="${Y(o.yc)}" stroke="#ff2bd6" stroke-opacity="0.4" stroke-dasharray="3 3"/>`); out.push(`<circle cx="${X(o.x)}" cy="${Y(o.yc)}" r="${o.r * sc}" fill="#ff2bd6"/>`); });
    (m.tombants || []).forEach((o) => { out.push(`<rect x="${X(o.x)}" y="${Y(o.y0)}" width="${o.w * sc}" height="${o.h * sc}" fill="none" stroke="#ff8a1f" stroke-width="1.5" stroke-dasharray="3 2"/>`); out.push(`<rect x="${X(o.x)}" y="${Y(o.yFin)}" width="${o.w * sc}" height="${o.h * sc}" fill="#ff8a1f" fill-opacity="0.35" stroke="#ff8a1f" stroke-width="1"/>`); out.push(`<line x1="${X(o.x + o.w / 2)}" y1="${Y(o.y0 + o.h)}" x2="${X(o.x + o.w / 2)}" y2="${Y(o.yFin)}" stroke="#ff8a1f" stroke-width="1" stroke-dasharray="2 3"/>`); });
    (m.fragiles || []).forEach((o) => out.push(`<rect x="${X(o.x)}" y="${Y(o.y)}" width="${o.w * sc}" height="${o.h * sc}" fill="#b388ff" fill-opacity="0.4" stroke="#b388ff" stroke-width="1" stroke-dasharray="3 2"/>`));
    (m.mobiles || []).forEach((o) => { out.push(`<rect x="${X(o.x)}" y="${Y(o.yc)}" width="${o.w * sc}" height="${o.h * sc}" fill="#3dff7a" fill-opacity="0.35" stroke="#3dff7a" stroke-width="1"/>`); out.push(`<line x1="${X(o.x + o.w / 2)}" y1="${Y(o.yc - o.amp)}" x2="${X(o.x + o.w / 2)}" y2="${Y(o.yc + o.amp)}" stroke="#3dff7a" stroke-width="1" stroke-dasharray="2 3"/>`); });
    (m.chasses || []).forEach((o) => { for (const dx of [-o.recul, -o.recul - 14]) out.push(`<line x1="${X(o.x + dx)}" y1="${Y(o.y1)}" x2="${X(o.x + dx)}" y2="${Y(o.y2)}" stroke="#ff3b3b" stroke-width="2.5" stroke-dasharray="5 3"/>`); out.push(`<line x1="${X(o.x2)}" y1="${Y(o.y1)}" x2="${X(o.x2)}" y2="${Y(o.y2)}" stroke="#ff3b3b" stroke-width="1" stroke-dasharray="2 4"/>`); });
    (m.lasers || []).forEach((o) => out.push(`<line x1="${X(o.x + 3)}" y1="${Y(o.y1)}" x2="${X(o.x + 3)}" y2="${Y(o.y2)}" stroke="#ff3b3b" stroke-width="2.5"/>`));
    (m.lasersH || []).forEach((o) => out.push(`<line x1="${X(o.x)}" y1="${Y(o.y)}" x2="${X(o.x + o.w)}" y2="${Y(o.y)}" stroke="${o.suit ? "#ffb020" : "#ff3b3b"}" stroke-width="2" ${o.toujours ? "" : 'stroke-dasharray="6 4"'}/>`));
    (m.vertes || []).forEach((o) => out.push(`<rect x="${X(o.x)}" y="${Y(o.y)}" width="${o.w * sc}" height="3" fill="#3dff7a"/>`));
    (m.courants || []).forEach((o) => { out.push(`<rect x="${X(o.x)}" y="${Y(o.y1)}" width="${o.w * sc}" height="${(o.y2 - o.y1) * sc}" fill="${o.f < 0 ? "#3dff7a" : "#ff8a1f"}" fill-opacity="0.12" stroke="${o.f < 0 ? "#3dff7a" : "#ff8a1f"}" stroke-dasharray="4 4"/>`);
      for (let x = o.x + U; x < o.x + o.w - U; x += 3 * U) { const yA = (o.y1 + o.y2) / 2, d = o.f < 0 ? -1 : 1; out.push(`<polygon points="${X(x - 8)},${Y(yA) - d * 4} ${X(x)},${Y(yA) + d * 8} ${X(x + 8)},${Y(yA) - d * 4}" fill="${o.f < 0 ? "#3dff7a" : "#ff8a1f"}" fill-opacity="0.7"/>`); } });
    (m.anneauxV || []).forEach((o) => out.push(`<circle cx="${X(o.x)}" cy="${Y(o.y)}" r="${(o.r || 0.9 * U) * sc}" fill="none" stroke="#ffe14d" stroke-width="2"/>`));
    (m.portails || []).forEach((o) => out.push(`<line x1="${X(o.x)}" y1="${Y(o.haut != null ? o.haut : top)}" x2="${X(o.x)}" y2="${Y(o.bas != null ? o.bas : bot)}" stroke="${o.mode === "vaisseau" ? "#ff8a1f" : o.mode === "cube" ? "#19f0ff" : "#b388ff"}" stroke-width="3" stroke-dasharray="6 3"/>`));
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="100%" height="100%" fill="#0a0418"/>${out.join("")}</svg>`;
};
