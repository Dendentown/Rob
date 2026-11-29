/* ============================================================
   NÉON DASH — CERVEAU DES BOTS
   Utilisé par le Web Worker (bots-worker.js, calcul sur un fil à part, sans bloquer l'affichage)
   et, en secours, directement par le jeu si le navigateur ne gère pas les Web Workers.
   Recherche en profondeur d'une suite d'appuis (pas de 1/30 s) sans accident sur ~1 s, qui finit avec
   quelque chose sous les pieds et en ayant avancé. On essaie d'abord de suivre l'ancien plan (indice),
   sinon « ne pas appuyer » d'abord.
   ============================================================ */
(function (racine) {
  function creerCerveau(M, lireMonde) {
    const U = M.U;
    let finCalcul = Infinity; // heure limite de calcul (ms) ; Infinity dans le Web Worker
    const mauvais = (e) => e.includes("choc") || e.includes("chute") || e.includes("bloque") || e.includes("recul");
    // tombé plus bas que le sol le plus bas : la chute est inévitable (même si elle n'a pas encore eu lieu)
    const perdu = (q) => q.mode !== "vaisseau" && !q.fusee && (q.grav > 0 ? q.y > M.SOL - U + 15 : q.y < M.MIROIR - M.SOL - 15);
    const appuiDessous = (q) => lireMonde().rects.some((r) => !r.detruit && r.type !== "plafond" && r.x < q.x + U && r.x + r.w > q.x && (q.grav > 0 ? r.y >= q.y + U - 2 : r.y + r.h <= q.y + 2));
    function planCube(j0, budget, horizon, indice, permissif) {
      const monde = lireMonde();
      const memo = new Set(), pile = [[M.copier(j0), 0, null]]; let n = 0, best = null, bestX = -1;
      const chemin = (l) => { const r = []; for (; l; l = l.p) r.unshift(l.a); return r; };
      while (pile.length && n++ < budget) {
        if ((n & 31) === 0 && performance.now() > finCalcul) break; // plus de temps de calcul
        const [q, t, l] = pile.pop();
        if (t >= horizon) { if ((q.sol || q.mode === "vaisseau" || q.fusee || appuiDessous(q)) && q.x - j0.x > 3 * U) return { p: chemin(l), ok: true }; continue; }
        if (l && q.x > bestX) { bestX = q.x; best = l; }
        const k = Math.round(q.x / 3) + "," + Math.round(q.y / 3) + "," + Math.round(q.vy / 60) + q.sol + !!q.tenu + !!q.charge + !!q.prec + q.grav + q.mode;
        if (memo.has(k)) continue; memo.add(k);
        const pref = indice && t < indice.length ? indice[t] : false;
        for (const a of [!pref, pref]) { // la préférence est empilée en dernier = explorée en premier
          const c = M.copier(q), e = M.etape(c, monde, 1 / 30, a);
          // 1re recherche : on évite aussi de buter contre un mur ; 2e (si rien trouvé) : on l'accepte (mur à rebond…)
          if ((t === 0 || permissif ? mauvais(e.filter((x) => x !== "bloque")) : mauvais(e)) || perdu(c)) continue;
          pile.push([c, t + 1, { a, p: l }]);
        }
      }
      return best ? { p: chemin(best), ok: false } : null;
    }
    // plan complet pour un bot : recherche stricte, puis permissive si rien trouvé
    function planifier(q, budget, indice) {
      let r = planCube(q, indice ? budget : budget * 3, 30, indice);
      if (!r || !r.ok) r = planCube(q, budget, 30, indice, true) || r;
      return r ? r.p : null;
    }
    return { planifier, limite(t) { finCalcul = t; } };
  }
  if (typeof module !== "undefined" && module.exports) module.exports = creerCerveau;
  else racine.DashCerveau = creerCerveau;
})(typeof window !== "undefined" ? window : globalThis);
