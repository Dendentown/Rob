// usage : node outils/neon-dash/schemas/situations.js <dossier>  → <dossier>/<nom>.svg (un schéma par situation hors sets)
const M = require("../../../jeux/dash/moteur.js"), U = M.U, fs = require("fs");
const DIR = process.argv[2] || "schemas-situations"; fs.mkdirSync(DIR, { recursive: true });
const groupes = [
  ["Zones tampon", ["montee", "descente", "multi-trous", "slalom"]],
  ["Situations (1 sur 3)", ["souterrain", "eboulement", "ascenseurs", "effondrement", "mur-rebond", "lasers"]],
  ["Situations (2 sur 3)", ["pendules", "porte", "deux-voies", "tremplin", "anneau"]],
  ["Situations (3 sur 3) : zones sombres", ["sombre", "sombre-couloir", "sombre-secret"]],
];
const u = 13, PW = 660, PH = 215; let NUM = 0;
for (const [titre, noms] of groupes) {
  const col = 1, rows = 1;
  
  noms.forEach((n, i0) => { const i = 0; let out = [];
    const c = M.MORCEAUX.find((c) => c.nom === n);
    const m = M.creerMonde(3, { course: true }); M.LISTES.forEach((k) => (m[k] = []));
    const x0 = 3 * U, g0 = (n === "sombre-secret" || n === "souterrain") ? 3 : 1;
    m.rects.push({ x: 0, y: M.yDe(g0), w: x0, h: 400, type: "sol" });
    const r = c.f(m, x0, g0, m.alea);
    const x1 = x0 + r.l * U; m.rects.push({ x: x1, y: M.yDe(r.g), w: 3 * U, h: 400, type: "sol" });
    const L = x1 + 3 * U, sc = Math.min(u / U, (PW - 20) / L);
    const px = 0, py = -24;
    const X = (x) => px + 10 + x * sc, Y = (y) => py + 30 + (y - (M.yDe(0) - 11 * U)) * sc;
    const yMax = Y(M.yDe(0) + U);
    out.push(`<rect x="${px}" y="${py}" width="${PW}" height="${PH}" fill="#0a0418" stroke="#222" />`);
    
    out.push(`<clipPath id="c${titre.length}${i}"><rect x="${px}" y="${py + 24}" width="${PW}" height="${PH - 24}"/></clipPath><g clip-path="url(#c${titre.length}${i})">`);
    const rect = (x, y, w, h, st, fill) => out.push(`<rect x="${X(x)}" y="${Y(y)}" width="${w * sc}" height="${Math.max(2, h * sc)}" fill="${fill || "#0c0424"}" stroke="${st}" stroke-width="1.5"/>`);
    m.rects.forEach((q) => { const h = Math.min(q.h, 12 * U); const y = q.y < 0 ? M.yDe(0) - 9 * U : q.y; const hh = q.y < 0 ? q.y + q.h - y : h;
      rect(q.x, y, q.w, hh, q.type === "sol" ? "#19f0ff" : q.type === "plafond" ? "#b388ff" : q.type === "rebond" ? "#3dff7a" : q.traverse ? "#3d7bff" : "#3dff7a"); });
    m.piques.forEach((p) => { const b = Y(p.y), t = p.bas ? b + U * sc * 0.8 : b - U * sc * 0.8; out.push(`<polygon points="${X(p.x) + 1},${b} ${X(p.x) + U * sc / 2},${t} ${X(p.x) + U * sc - 1},${b}" fill="#ff2bd6"/>`); });
    m.boites.forEach((b) => out.push(`<rect x="${X(b.x) - 5}" y="${Y(b.y) - 5}" width="10" height="10" rx="2" fill="none" stroke="#ffb020" stroke-width="2"/>`));
    m.bulles.forEach((b) => out.push(`<circle cx="${X(b.x)}" cy="${Y(b.y)}" r="6" fill="none" stroke="#3d7bff" stroke-width="2"/>`));
    m.tremplins.forEach((t) => out.push(`<rect x="${X(t.x)}" y="${Y(t.y) - 3}" width="${U * sc}" height="3" fill="#ffe14d"/>`));
    m.anneaux.forEach((a) => out.push(`<circle cx="${X(a.x)}" cy="${Y(a.y)}" r="9" fill="none" stroke="#ffe14d" stroke-width="2"/>`));
    m.tombants.forEach((t) => { rect(t.x, t.y0, t.w, t.h, "#ff8a1f"); out.push(`<line x1="${X(t.x + t.w / 2)}" y1="${Y(t.y0 + t.h)}" x2="${X(t.x + t.w / 2)}" y2="${Y(t.yFin)}" stroke="#ff8a1f" stroke-dasharray="3 3"/>`); });
    m.mobiles.forEach((o) => { rect(o.x, o.yc, o.w, o.h, "#ffe14d"); out.push(`<line x1="${X(o.x + o.w / 2)}" y1="${Y(o.yc - o.amp)}" x2="${X(o.x + o.w / 2)}" y2="${Y(o.yc + o.amp)}" stroke="#ffe14d" stroke-dasharray="3 3"/>`); });
    m.fragiles.forEach((o) => rect(o.x, o.y, o.w, o.h, "#ff8a1f"));
    m.lasers.forEach((o) => out.push(`<rect x="${X(o.x)}" y="${Y(o.y1)}" width="${Math.max(3, o.w * sc)}" height="${(o.y2 - o.y1) * sc}" fill="rgba(255,43,214,0.35)" stroke="#ff2bd6"/>`));
    m.pendules.forEach((o) => { const bx = o.x + o.L * Math.sin(o.amp * 0.7), by = o.py + o.L * Math.cos(o.amp * 0.7); out.push(`<line x1="${X(o.x)}" y1="${Y(o.py)}" x2="${X(bx)}" y2="${Y(by)}" stroke="#8a7aa8" stroke-dasharray="4 3"/><circle cx="${X(bx)}" cy="${Y(by)}" r="${o.r * sc}" fill="#ff2bd6"/>`); });
    m.portes.forEach((o) => rect(o.x, Math.max(o.y, M.yDe(0) - 9 * U), o.w, o.y + o.h - Math.max(o.y, M.yDe(0) - 9 * U), "#3dff7a", "rgba(61,255,122,0.25)"));
    m.boutons.forEach((o) => out.push(`<rect x="${X(o.x)}" y="${Y(o.y) - 4}" width="${o.w * sc}" height="4" fill="#3dff7a"/>`));
    m.tapis.forEach((o) => out.push(`<rect x="${X(o.x)}" y="${Y(o.y) - 3}" width="${o.w * sc}" height="3" fill="${o.dir > 0 ? "#ff8a1f" : "#3d7bff"}"/>`));
    m.sombres.forEach((o) => out.push(`<rect x="${X(o.x)}" y="${py + 24}" width="${o.w * sc}" height="${PH}" fill="rgba(0,0,0,0.55)" stroke="#555" stroke-dasharray="4 3"/>`));
    m.scies.forEach((o) => out.push(`<circle cx="${X(o.x)}" cy="${Y(o.yc)}" r="${o.r * sc}" fill="#ff2bd6"/>`));
    out.push(`</g>`);
    const Wc = Math.ceil(20 + L * sc), Hc = PH - 24;
    fs.writeFileSync(`${DIR}/${n}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="${Wc}" height="${Hc}" viewBox="0 0 ${Wc} ${Hc}"><rect width="100%" height="100%" fill="#0a0418"/>` + out.join("").replace(/<rect x="0" y="-24" width="660" height="215"[^>]*\/>/, "") + "</svg>");
  });
}
// page de toutes les situations hors sets (artefact « Néon Dash — situations hors sets »)
const NOMS = { montee: "Montée", descente: "Descente", "multi-trous": "Multi-trous", slalom: "Slalom", souterrain: "Souterrain", eboulement: "Éboulement", ascenseurs: "Ascenseurs", effondrement: "Effondrement", "mur-rebond": "Mur-rebond", lasers: "Lasers", pendules: "Pendules", porte: "Porte", "deux-voies": "Deux voies", tremplin: "Tremplin", anneau: "Anneau", sombre: "Sombre", "sombre-couloir": "Couloir sombre", "sombre-secret": "Sombre secret" };
const toutes = groupes.flatMap((g) => g[1]);
require("./page.js")(DIR, "Néon Dash — situations hors sets", toutes.map((n) => [n + ".svg", NOMS[n] || n]), 6, Math.ceil(toutes.length / 6));
