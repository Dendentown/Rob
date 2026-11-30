/* ============================================================
   NÉON JAM — cerveau des bots (UMD : JamBot / require)
   decider(E, p, memoire) → commandes du joueur p pour ce pas.
   memoire = JamBot.nouveau(niveau) ; une par bot.
   ============================================================ */
(function (racine, fabrique) {
  const B = fabrique(typeof module === "object" && module.exports ? require("./moteur.js") : racine.JamMoteur);
  if (typeof module === "object" && module.exports) module.exports = B;
  else racine.JamBot = B;
})(typeof self !== "undefined" ? self : this, function (M) {
  const C = M.C;
  // reaction : temps avant de réagir à un nouveau lancer ; vit : part de la vitesse max ;
  // erreur : écart de placement (u) ; parfait : chance de lancer parfait ; glisse : ose glisser ;
  // courbe / lob / special : goûts quand il lance
  const NIVEAUX = {
    facile: { reaction: 0.32, vit: 0.72, erreur: 0.9, parfait: 0.2, glisse: 0.35, courbe: 0.15, lob: 0.15, special: 0.5, vise: 0.5 },
    moyen:  { reaction: 0.2,  vit: 0.86, erreur: 0.45, parfait: 0.5, glisse: 0.7, courbe: 0.25, lob: 0.2, special: 0.8, vise: 0.75 },
    fort:   { reaction: 0.11, vit: 1.0,  erreur: 0.18, parfait: 0.82, glisse: 0.95, courbe: 0.3, lob: 0.2, special: 1, vise: 0.95 },
  };
  const hasard = Math.random;

  function nouveau(niveau, alea) {
    return { N: NIVEAUX[niveau] || NIVEAUX.moyen, niveau, alea: alea || hasard,
      lancerVu: -1, voitDepuis: 0, cible: null, err: 0, delaiLancer: 0, prisA: -9, decision: null, serviceA: 0 };
  }

  // où intercepter le disque qui arrive ?
  function interception(E, p, m) {
    const J = E.joueurs[p], d = E.disque, s = M.signe(p);
    const pts = M.predire(d, 3, 1 / 60);
    const v = C.V_JOUEUR * m.N.vit;
    let dernier = null;
    for (const q of pts) {
      if (q.fin) break;
      const dansCamp = p === 0 ? q.y < C.FILET - 0.3 : q.y > C.FILET + 0.3;
      if (!dansCamp || q.z >= C.Z_ATTRAPE) continue;
      dernier = q;
      const dist = Math.max(0, Math.hypot(q.x - J.x, q.y - J.y) - C.PORTEE * 0.6);
      if (dist / v <= q.t) return { x: q.x, y: q.y, t: q.t, large: false };
    }
    if (!dernier) return null;
    // trop loin : viser le dernier point attrapable (et glisser au besoin)
    return { x: dernier.x, y: dernier.y, t: dernier.t, large: true };
  }

  function choisirLancer(E, p, m) {
    const N = m.N, a = m.alea, J = E.joueurs[p], A = E.joueurs[1 - p], s = M.signe(p);
    // viser loin de l'adversaire (dans le repère du bot : droite = s·x)
    const advDroite = s * (A.x - C.L / 2);          // > 0 : l'adversaire est à ma droite
    let mx = a() < N.vise ? (advDroite > 0 ? -1 : 1) * (0.5 + 0.5 * a()) : a() * 2 - 1;
    let my = 0, type = "tir";
    const r = a();
    if (J.juiced && a() < N.special) {
      type = "special";
      const u = a();
      if (u < 0.33) { mx = 0; my = -1; } else if (u < 0.66) mx = 0; else mx = mx >= 0 ? 0.8 : -0.8;
    } else if (r < N.lob) {
      type = "lob";
      // lob : à l'opposé de l'adversaire, au fond s'il est près du filet
      mx = (advDroite > 0 ? -1 : 1) * (0.4 + 0.6 * a());
    } else if (r < N.lob + N.courbe) type = "courbe";
    return { type, mx, my };
  }

  function decider(E, p, m) {
    const J = E.joueurs[p], d = E.disque, N = m.N, s = M.signe(p), a = m.alea;
    const cmd = { mx: 0, my: 0 };
    if (E.phase === "service") {
      if (J.tient) {
        if (!m.serviceA) { m.serviceA = E.t + 0.5 + a() * 1.2; m.decision = choisirLancer(E, p, m); m.cible = J.x + (a() * 2 - 1) * 3; }
        const dx = s * (m.cible - J.x);
        if (Math.abs(dx) > 0.2) cmd.mx = Math.sign(dx) * N.vit;
        if (E.t >= m.serviceA) { const dc = m.decision; cmd[dc.type] = true; cmd.mx = dc.mx; cmd.my = dc.my; m.serviceA = 0; }
      }
      return cmd;
    }
    m.serviceA = 0;
    if (E.phase !== "jeu") return cmd;

    if (J.tient) {
      if (J.prisA !== m.prisA) {
        m.prisA = J.prisA;
        m.delaiLancer = a() < N.parfait ? 0.02 + a() * 0.08 : 0.18 + a() * 0.45;
        m.decision = choisirLancer(E, p, m);
      }
      if (E.t - J.tenuDepuis >= m.delaiLancer) { const dc = m.decision; cmd[dc.type] = true; cmd.mx = dc.mx; cmd.my = dc.my; }
      return cmd;
    }

    let cx = C.L / 2, cy = M.centre(p);
    const arrive = (d.mode === "vol" || d.mode === "lob" || d.mode === "roule") && d.lanceur === 1 - p;
    if (arrive) {
      const id = E.joueurs[1 - p].stats.lancers + ":" + d.mode;
      if (id !== m.lancerVu) { m.lancerVu = id; m.voitDepuis = E.t; m.err = (a() * 2 - 1) * N.erreur; m.cible = null; m.prochain = 0; }
      if (E.t - m.voitDepuis < N.reaction) return cmd; // il n'a pas encore réagi
      if (!m.cible || E.t >= m.prochain) { m.cible = interception(E, p, m); m.cibleA = E.t; m.prochain = E.t + 0.12; }
      const c = m.cible;
      if (c) {
        cx = c.x + m.err * Math.min(1, c.t); cy = c.y;
        const dist = Math.hypot(cx - J.x, cy - J.y);
        const reste = c.t - (E.t - m.cibleA);
        if (c.large && dist > C.PORTEE && dist < C.GLISSE_V * C.GLISSE_T + C.GLISSE_PORTEE && reste < 0.4 && a() < N.glisse) {
          cmd.glisse = true;
        }
      }
    }
    const dx = cx - J.x, dy = cy - J.y, l = Math.hypot(dx, dy);
    if (l > 0.12) {
      const f = N.vit * Math.min(1, l / 0.5);
      cmd.mx = (s * dx / l) * f; cmd.my = (s * dy / l) * f;
    }
    return cmd;
  }

  return { NIVEAUX, nouveau, decider };
});
