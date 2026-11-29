// pilote automatique : simule l'avenir avec le moteur et saute seulement si nécessaire
window.__pilote = function () {
  const M = DashMoteur, D = __dash;
  const clone = (j) => M.copier(j);
  function survit(j0, m, horizon) {
    const memo = new Set(), pile = [[clone(j0), 0]];
    let n = 0;
    while (pile.length && n++ < 6000) {
      const [j, t] = pile.pop();
      if (t >= horizon) return true;
      const k = Math.round(j.x) + "," + Math.round(j.y / 2) + "," + Math.round(j.vy / 40) + j.sol + !!j.tenu + !!j.prec + !!j.charge + j.grav + Object.keys(j.trig).length + "," + Math.round(j.t * 30);
      if (memo.has(k)) continue; memo.add(k);
      const pres = m.anneaux.some((a) => Math.abs(a.x - j.x) < 60);
      for (const appui of [false, true]) {
        const c = clone(j);
        { const e = M.etape(c, m, 1 / 60, appui); if (e.includes("choc") || e.includes("chute") || e.includes("bloque")) continue; }
        pile.push([c, t + 1]);
      }
    }
    return false;
  }
  // vaisseau : recherche par couches (pas de 0,05 s) sur 0,8 s, on applique la 1re commande du meilleur chemin
  function planVaisseau(j0, m) {
    let couche = [[clone(j0), null]];
    let meilleur = null;
    for (let pas = 0; pas < 16 && couche.length; pas++) {
      const vus = new Map();
      for (const [j, premier] of couche) for (const appui of [false, true]) {
        const c = clone(j); let ok = true;
        for (let q = 0; q < 3 && ok; q++) { const e = M.etape(c, m, 1 / 60, appui); if (e.includes("choc") || e.includes("chute") || e.includes("bloque")) ok = false; }
        if (!ok) continue;
        const k = Math.round(c.y / 4) + "," + Math.round(c.vy / 50);
        const v = vus.get(k); if (!v || c.x > v[0].x) vus.set(k, [c, premier == null ? appui : premier]);
      }
      couche = [...vus.values()].sort((a, b) => b[0].x - a[0].x).slice(0, 300);
      if (couche.length) meilleur = couche[0][1];
    }
    return meilleur == null ? j0.y > 200 : meilleur;
  }
  function tour() {
    const j = D.joueur, m = D.monde;
    if (j && m && D.etat === "jeu" && j.mode === "vaisseau") { D.appui = planVaisseau(j, m); requestAnimationFrame(tour); return; }
    if (j && m && D.etat === "jeu") {
      const sans = clone(j);
      const e0 = M.etape(sans, m, 1 / 60, false); const ok = !e0.includes("choc") && !e0.includes("chute") && !e0.includes("bloque") && survit(sans, m, 50);
      D.appui = !ok;
    }
    requestAnimationFrame(tour);
  }
  tour();
};
