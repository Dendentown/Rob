/* ============================================================
   NÉON JAM — moteur (règles + physique), partagé par le jeu,
   les bots et les simulations Node (UMD : JamMoteur / require).

   Terrain vu de dessus : x de 0 à L (murs à gauche et à droite),
   y de 0 (fond du joueur 0, en bas de l'écran) à P (fond du
   joueur 1, en haut). Filet en y = FILET. z = hauteur du disque.

   Commandes d'un joueur (une par pas, repère du joueur) :
     { mx, my,              déplacement / visée (-1..1) ; my > 0 = vers le filet
       tir, lob, courbe, glisse, special }   vrais seulement à l'appui
   ============================================================ */
(function (racine, fabrique) {
  const M = fabrique();
  if (typeof module === "object" && module.exports) module.exports = M;
  else racine.JamMoteur = M;
})(typeof self !== "undefined" ? self : this, function () {
  const deg = Math.PI / 180;
  const C = {
    L: 10, P: 20, FILET: 10,
    V_JOUEUR: 9.5,               // déplacement (u/s)
    PORTEE: 0.85,                // distance pour attraper
    Z_ATTRAPE: 1.6,              // le disque doit être assez bas
    GLISSE_V: 16, GLISSE_T: 0.22, GLISSE_REPOS: 0.32, GLISSE_PORTEE: 1.2,
    V0: 13, GAIN: 0.07, V_MAX: 2.4,          // vitesse : V0 × min(V_MAX, 1 + GAIN × n)
    ANGLE_MAX: 40 * deg,
    PARFAIT_AVANT: 0.08, PARFAIT_APRES: 0.14, // fenêtre du lancer parfait autour de la prise
    TENIR_MAX: 1.0,              // on lance tout seul après 1 s
    PERTE_TENIR: 0.3,            // tenir longtemps : jusqu'à −30 % de vitesse
    BONUS_PARFAIT: 1.12, BONUS_JUICED: 1.25, JUICED_N: 3,
    Z_VOL: 0.8,
    COURBE_ANGLE: 22 * deg, COURBE_K: 0.06,   // accélération latérale = K × v²
    LOB_T: 0.85, LOB_H: 4.5, V_PLAFOND: 38,
    ECLAIR_X: 1.6, ECLAIR_RECUL: 1.6, ECLAIR_BLOQUE: 0.35,
    ZIGZAG_ACC: 55, ZIGZAG_T: 0.2,
    ROULE_V: 13,
    POINTS_DEPART: 5, POINTS_GAGNANT: 50,
    SERVICE_MAX: 3, PAUSE_POINT: 1.4, PAS: 1 / 120,
  };
  const borne = (v, a, b) => Math.max(a, Math.min(b, v));
  const signe = (c) => (c === 0 ? 1 : -1);          // sens « vers l'avant » du joueur
  const centre = (c) => (c === 0 ? C.FILET / 2 : C.FILET + C.FILET / 2);

  function joueur(cote) {
    return { cote, x: C.L / 2, y: centre(cote), tient: false, tenuDepuis: 0, prisA: -9,
      appui: null, parfaits: 0, juiced: false, glisse: 0, repos: 0, gx: 0, gy: 0,
      bloque: 0, peutParfait: false, dernierCote: 1,
      stats: { lancers: 0, parfaits: 0, speciaux: 0, glisses: 0, prises: 0 } };
  }

  function creerEtat(opts) {
    opts = opts || {};
    const E = {
      t: 0, phase: "point", attente: 0.8, serveur: opts.serveur != null ? opts.serveur : 0,
      score: [0, 0], valeur: C.POINTS_DEPART, echange: 0, touche: false, gagnant: -1,
      points: opts.points || C.POINTS_GAGNANT, dernierPoint: null, echanges: [],
      joueurs: [joueur(0), joueur(1)],
      disque: { mode: "mort", x: C.L / 2, y: C.FILET, z: C.Z_VOL, vx: 0, vy: 0, acc: 0, lanceur: -1,
        special: null, t: 0, zig: 0, x0: 0, y0: 0, z0: 0, cx: 0, cy: 0, duree: 1 },
      evts: [],
    };
    return E;
  }

  // ---------- Disque seul (sert aussi aux prédictions des bots) ----------
  function avancerDisque(d, dt) {
    if (d.mode === "vol" || d.mode === "roule") {
      d.t += dt;
      if (d.special === "zigzag") {
        d.zig -= dt;
        if (d.zig <= 0) { d.zig = C.ZIGZAG_T; d.acc = -d.acc; }
      }
      d.vx += d.acc * dt;
      d.x += d.vx * dt; d.y += d.vy * dt;
      if (d.x < 0.15) { d.x = 0.3 - d.x; d.vx = Math.abs(d.vx); d.mur = (d.mur || 0) + 1; }
      if (d.x > C.L - 0.15) { d.x = 2 * (C.L - 0.15) - d.x; d.vx = -Math.abs(d.vx); d.mur = (d.mur || 0) + 1; }
      if (d.mode === "roule") d.z = 0;
    } else if (d.mode === "lob") {
      d.t += dt;
      const u = Math.min(1, d.t / d.duree);
      d.x = d.x0 + (d.cx - d.x0) * u;
      d.y = d.y0 + (d.cy - d.y0) * u;
      d.z = d.z0 * (1 - u) + C.LOB_H * 4 * u * (1 - u);
    }
  }
  // le disque est-il sorti / tombé ? → numéro du joueur qui marque, ou -1
  function issue(d) {
    if (d.mode === "vol" || d.mode === "roule") {
      if (d.y < -0.4) return { qui: 1, type: d.mode === "roule" ? "meteore" : "but" };
      if (d.y > C.P + 0.4) return { qui: 0, type: d.mode === "roule" ? "meteore" : "but" };
    }
    if (d.mode === "lob" && d.t >= d.duree && d.special !== "meteore") return { qui: d.lanceur, type: "lob" };
    return null;
  }

  // ---------- Lancer ----------
  function lancer(E, p, type, mx, my) {
    const J = E.joueurs[p], d = E.disque, s = signe(p);
    const service = E.phase === "service";
    const tenu = E.t - J.tenuDepuis;
    if (type === "special" && !J.juiced) type = "tir";
    const parfait = !service && J.peutParfait && J.bloque <= 0 && tenu <= C.PARFAIT_APRES + 1e-9;
    const juicedAvant = J.juiced;
    J.stats.lancers++;
    if (parfait) { J.parfaits++; J.stats.parfaits++; } else J.parfaits = 0;
    J.juiced = J.parfaits >= C.JUICED_N;
    if (type === "special") { J.juiced = false; J.parfaits = 0; J.stats.speciaux++; }

    E.echange++;
    E.valeur = C.POINTS_DEPART + E.echange - 1;
    if (service) { E.phase = "jeu"; E.touche = false; }

    let v = C.V0 * Math.min(C.V_MAX, 1 + C.GAIN * (E.echange - 1));
    if (parfait) v *= C.BONUS_PARFAIT;
    if (juicedAvant) v *= C.BONUS_JUICED;
    v *= 1 - C.PERTE_TENIR * Math.min(1, Math.max(0, tenu) / C.TENIR_MAX);

    const aim = borne(mx || 0, -1, 1);
    if (Math.abs(aim) > 0.25) J.dernierCote = aim > 0 ? 1 : -1;
    Object.assign(d, { lanceur: p, special: null, t: 0, acc: 0, zig: 0, mur: 0, z: C.Z_VOL });
    d.x = J.x; d.y = J.y + s * 0.5;
    J.tient = false;

    let sp = null;
    if (type === "special") {
      sp = (my || 0) < -0.5 ? "meteore" : Math.abs(aim) > 0.3 ? "zigzag" : "eclair";
    }
    if (type === "lob" || sp === "meteore") {
      const prof = 8.6 - 6 * Math.min(1, Math.max(0, tenu) / C.TENIR_MAX); // vite = au fond, tard = près du filet
      Object.assign(d, { mode: "lob", x0: d.x, y0: d.y, z0: C.Z_VOL,
        cx: borne(C.L / 2 + s * aim * 4.2, 0.6, C.L - 0.6), cy: C.FILET + s * prof,
        duree: C.LOB_T / (1 + 0.02 * E.echange) * (juicedAvant ? 0.85 : 1) });
      if (sp === "meteore") { d.special = "meteore"; d.cy = C.FILET + s * 3; d.duree *= 0.8; }
    } else {
      d.mode = "vol";
      let a;
      if (type === "courbe") {
        const cote = Math.abs(aim) > 0.25 ? Math.sign(aim) : J.dernierCote;
        a = -cote * C.COURBE_ANGLE;
        d.acc = s * cote * C.COURBE_K * v * v;
      } else if (sp === "eclair") {
        v *= C.ECLAIR_X; a = aim * 10 * deg;
      } else if (sp === "zigzag") {
        a = aim * 0.4 * C.ANGLE_MAX;
        d.acc = (Math.random() < 0.5 ? -1 : 1) * C.ZIGZAG_ACC * (v / C.V0); d.zig = C.ZIGZAG_T / 2;
      } else {
        a = aim * C.ANGLE_MAX;
      }
      v = Math.min(v, C.V_PLAFOND);
      d.vx = s * v * Math.sin(a);
      d.vy = s * v * Math.cos(a);
      d.special = sp;
    }
    E.evts.push({ type: "lancer", p, genre: sp || type, parfait, juiced: J.juiced, v });
  }

  function attraper(E, p) {
    const J = E.joueurs[p], d = E.disque;
    const eclair = d.special === "eclair";
    J.peutParfait = J.glisse <= 0 && !eclair;
    if (J.glisse > 0) { J.glisse = 0; J.repos = 0; J.parfaits = 0; J.juiced = false; } // la glissade casse la série
    J.tient = true; J.tenuDepuis = E.t; J.prisA = E.t; J.stats.prises++;
    d.mode = "tenu"; d.special = null; d.acc = 0; d.vx = d.vy = 0;
    E.touche = true;
    E.evts.push({ type: "prise", p });
    if (eclair) {
      J.bloque = C.ECLAIR_BLOQUE;
      J.y -= signe(p) * C.ECLAIR_RECUL;
      E.evts.push({ type: "recul", p });
      if ((p === 0 && J.y < -0.3) || (p === 1 && J.y > C.P + 0.3)) { marquer(E, 1 - p, "recul"); return; }
    }
    // appui juste avant la prise : lancer parfait tout de suite
    if (J.appui && E.t - J.appui.t <= C.PARFAIT_AVANT && J.bloque <= 0) {
      const a = J.appui; J.appui = null;
      lancer(E, p, a.type, a.mx, a.my);
    }
  }

  function marquer(E, qui, type) {
    const ace = !E.touche && E.echange === 1;
    const pts = E.valeur * (ace ? 2 : 1);
    E.score[qui] += pts;
    E.dernierPoint = { qui, type: ace ? "ace" : type, pts, echange: E.echange };
    E.echanges.push(E.dernierPoint);
    E.disque.mode = "mort";
    E.joueurs.forEach((J) => { J.tient = false; J.parfaits = 0; J.juiced = false; J.glisse = 0; J.repos = 0; J.bloque = 0; J.appui = null; });
    E.evts.push({ type: "point", qui, genre: E.dernierPoint.type, pts });
    if (E.score[qui] >= E.points) { E.phase = "fin"; E.gagnant = qui; }
    else { E.phase = "point"; E.attente = C.PAUSE_POINT; E.serveur = 1 - qui; }
  }

  function miseEnService(E) {
    const sv = E.serveur, J = E.joueurs[sv], R = E.joueurs[1 - sv];
    J.x = C.L / 2; J.y = sv === 0 ? 1.5 : C.P - 1.5;
    R.x = C.L / 2; R.y = centre(1 - sv);
    J.tient = true; J.tenuDepuis = E.t; J.peutParfait = false;
    Object.assign(E.disque, { mode: "tenu", lanceur: sv, special: null });
    E.phase = "service"; E.attente = C.SERVICE_MAX;
    E.echange = 0; E.valeur = C.POINTS_DEPART; E.touche = false;
  }

  // ---------- Un pas de jeu ----------
  const VIDE = { mx: 0, my: 0 };
  function etape(E, dt, cmds) {
    E.evts.length = 0;
    const n = Math.max(1, Math.ceil(dt / C.PAS - 1e-6));
    const h = dt / n;
    for (let i = 0; i < n; i++) sousPas(E, h, i === 0 ? cmds : [deplacement(cmds[0]), deplacement(cmds[1])]);
    return E;
  }
  const deplacement = (c) => (c ? { mx: c.mx, my: c.my } : VIDE);

  function sousPas(E, h, cmds) {
    E.t += h;
    if (E.phase === "fin") return;
    if (E.phase === "point") {
      E.attente -= h;
      if (E.attente <= 0) miseEnService(E);
      return;
    }
    const d = E.disque;
    for (let p = 0; p < 2; p++) {
      const J = E.joueurs[p], c = cmds[p] || VIDE, s = signe(p);
      let mx = borne(c.mx || 0, -1, 1), my = borne(c.my || 0, -1, 1);
      const l = Math.hypot(mx, my); if (l > 1) { mx /= l; my /= l; }
      if (J.bloque > 0) J.bloque -= h;
      const action = c.tir ? "tir" : c.lob ? "lob" : c.courbe ? "courbe" : c.special ? "special" : null;
      if (action) J.appui = { t: E.t, type: action, mx, my };

      if (J.tient) {
        if (E.phase === "service") {
          J.x = borne(J.x + s * mx * C.V_JOUEUR * h, 0.5, C.L - 0.5);
          d.x = J.x; d.y = J.y + s * 0.4;
          E.attente -= h;
          if (action) { J.appui = null; lancer(E, p, action, mx, my); }
          else if (E.attente <= 0) lancer(E, p, "tir", 0, 0);
        } else {
          d.x = J.x; d.y = J.y + s * 0.4;
          if (action && J.bloque <= 0) { J.appui = null; lancer(E, p, action, mx, my); }
          else if (E.t - J.tenuDepuis >= C.TENIR_MAX && J.bloque <= 0) lancer(E, p, "tir", 0, 0);
        }
        continue;
      }
      if (c.glisse && J.glisse <= 0 && J.repos <= 0) {
        let gx = mx, gy = my;
        if (Math.hypot(gx, gy) < 0.2) { gx = Math.sign(s * (d.x - J.x)) || 1; gy = 0; }
        const g = Math.hypot(gx, gy);
        J.gx = (s * gx) / g; J.gy = (s * gy) / g; J.glisse = C.GLISSE_T; J.stats.glisses++;
        E.evts.push({ type: "glisse", p });
      }
      if (J.glisse > 0) {
        J.x += J.gx * C.GLISSE_V * h; J.y += J.gy * C.GLISSE_V * h;
        J.glisse -= h; if (J.glisse <= 0) J.repos = C.GLISSE_REPOS;
      } else if (J.repos > 0) {
        J.repos -= h;
      } else {
        J.x += s * mx * C.V_JOUEUR * h; J.y += s * my * C.V_JOUEUR * h;
      }
      J.x = borne(J.x, 0.35, C.L - 0.35);
      J.y = p === 0 ? borne(J.y, -0.2, C.FILET - 0.6) : borne(J.y, C.FILET + 0.6, C.P + 0.2);
    }
    if (E.phase !== "jeu") return;

    if (d.mode === "vol" || d.mode === "lob" || d.mode === "roule") {
      avancerDisque(d, h);
      const r = 1 - d.lanceur, R = E.joueurs[r];
      const dansCamp = r === 0 ? d.y < C.FILET : d.y > C.FILET;
      if (dansCamp && R.repos <= 0 && d.z < C.Z_ATTRAPE) {
        const portee = R.glisse > 0 ? C.GLISSE_PORTEE : C.PORTEE;
        if (Math.hypot(d.x - R.x, d.y - R.y) < portee) { attraper(E, r); return; }
      }
      const fin = issue(d);
      if (fin) { marquer(E, fin.qui, fin.type); return; }
      if (d.mode === "lob" && d.special === "meteore" && d.t >= d.duree) {
        // le météore touche le sol et file vers le fond
        d.mode = "roule"; d.z = 0; d.t = 0; d.vx = 0; d.vy = signe(d.lanceur) * C.ROULE_V * (1 + 0.03 * E.echange);
        E.evts.push({ type: "impact" });
      }
    }
  }

  // Prédiction : copie du disque avancée pas à pas (pour les bots)
  function predire(d, duree, pas) {
    const q = Object.assign({}, d), pts = [];
    pas = pas || 1 / 60;
    for (let t = pas; t <= duree; t += pas) {
      avancerDisque(q, pas);
      if (q.mode === "lob" && q.special === "meteore" && q.t >= q.duree) {
        q.mode = "roule"; q.z = 0; q.t = 0; q.vx = 0; q.vy = signe(q.lanceur) * C.ROULE_V;
      }
      pts.push({ t, x: q.x, y: q.y, z: q.z, fin: !!issue(q) });
      if (issue(q)) break;
    }
    return pts;
  }

  return { C, creerEtat, etape, avancerDisque, predire, issue, centre, signe };
});
