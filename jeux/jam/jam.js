/* ============================================================
   NÉON JAM — page du jeu (menus, commandes, dessin pixel art simili-3D)
   Règles et physique : moteur.js · bots : bot.js
   Toi = joueur 0 (en bas, vu de dos) · bot = joueur 1 (en haut).
   ============================================================ */
(function () {
  const JEU = "jam";
  const M = JamMoteur, C = M.C;
  const $ = (s) => document.querySelector(s);
  const canvas = $("#ecran"), ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;
  ctx.imageSmoothingEnabled = false;
  const COEF = { facile: 1, moyen: 2, fort: 3 };

  // ---------- Projection simili-3D (caméra derrière toi, en hauteur) ----------
  const F = 322, CAM = 14, HAUT = 19.95, HZ = -129, CX = W / 2;
  const ech = (y) => F / (y + CAM);                     // pixels par unité à la profondeur y
  const syDe = (y) => HZ + (F * HAUT) / (y + CAM);
  const yDe = (sy) => (F * HAUT) / (sy - HZ) - CAM;
  const proj = (x, y, z) => { const k = ech(y); return [CX + (x - C.L / 2) * k, syDe(y) - (z || 0) * k * 0.8, k]; };

  // ---------- Pixel art ----------
  const PAL = {
    moi:  { o: "#06303f", m: "#19f0ff", h: "#b8fbff", w: "#ffffff", b: "#06303f" },
    bot:  { o: "#3d0634", m: "#ff2bd6", h: "#ffb8f1", w: "#ffffff", b: "#3d0634" },
    disque: { o: "#5a4300", m: "#ffe14d", h: "#fff3a8", w: "#ffffff" },
    juiced: { o: "#5a1a00", m: "#ff8a1f", h: "#ffd28a", w: "#ffffff" },
    eclair: { o: "#0a2a5a", m: "#8ad8ff", h: "#e8f8ff", w: "#ffffff" },
    zigzag: { o: "#063a12", m: "#3dff7a", h: "#c8ffd8", w: "#ffffff" },
    meteore: { o: "#5a0a00", m: "#ff4a1f", h: "#ffb08a", w: "#ffffff" },
  };
  const miroir = (rangs) => rangs.map((r) => r + r.split("").reverse().join(""));
  // Personnage : une goutte (pointe en haut), face pour le bot, dos pour toi ; b = bouche
  const GOUTTE = [".......o", "......oh", "......oh", ".....ohm", "....ohmm", "...ohmmm", "..ohmmmm", "..ohmmmm",
    ".ohmwwmm", ".ohmwwmm", ".ohmmmmm", ".ohmbmmm", ".ohmmmbb", "..ommmmm", "...ooooo", "........"];
  const FACE = miroir(GOUTTE), DOS = FACE.map((r) => r.replace(/[wb]/g, "m"));
  const DISQUE = ["..oooooo..", ".ohhwwhho.", "ommmmmmmmo", ".ommmmmmo.", "..oooooo.."];
  const DISQUE2 = ["..oooooo..", ".ommhhwwo.", "ohhmmmmmmo", ".ommmmmmo.", "..oooooo.."];
  const OMBRE = ["..ssssss..", ".ssssssss.", "..ssssss.."];
  const CIBLE = ["..mmmmmm..", ".m......m.", "m...mm...m", ".m......m.", "..mmmmmm.."];

  const cache = {};
  function sprite(cle, rangs, pal) {
    if (cache[cle]) return cache[cle];
    const w = Math.max(...rangs.map((r) => r.length)), h = rangs.length;
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const x = c.getContext("2d");
    rangs.forEach((r, j) => r.split("").forEach((ch, i) => {
      if (ch === ".") return;
      x.fillStyle = ch === "s" ? "rgba(0,0,0,0.55)" : pal[ch] || "#f0f";
      x.fillRect(i, j, 1, 1);
    }));
    return (cache[cle] = c);
  }
  function dessinerSprite(img, sx, sy, k, ancrage) {
    const w = Math.max(1, Math.round(img.width * k)), h = Math.max(1, Math.round(img.height * k));
    ctx.drawImage(img, Math.round(sx - w / 2), Math.round(ancrage === "bas" ? sy - h : sy - h / 2), w, h);
  }

  // ---------- Décor précalculé : sol, lignes, murs (et filet à part) ----------
  const Y_LOIN = C.P + 0.9, Y_PRES = -0.6;
  function fabriquerFond() {
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const x = c.getContext("2d");
    x.fillStyle = "#05010f"; x.fillRect(0, 0, W, H);
    // étoiles fixes
    let g = 7;
    const alea = () => ((g = (g * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 40; i++) { x.fillStyle = alea() < 0.3 ? "#ff2bd6" : "#3a2a6a"; x.fillRect(Math.floor(alea() * W), Math.floor(alea() * 52), 1, 1); }
    const sLoin = Math.round(syDe(Y_LOIN)), sPres = Math.round(syDe(Y_PRES));
    let yAvant = yDe(sLoin);
    for (let sy = sLoin; sy <= sPres; sy++) {
      const y = yDe(sy + 0.5), k = ech(y);
      const x0 = Math.round(CX - (C.L / 2) * k), x1 = Math.round(CX + (C.L / 2) * k);
      let fond = "#12052e";
      if (y < 0) fond = "#04232e"; else if (y > C.P) fond = "#2a0628";
      x.fillStyle = fond; x.fillRect(x0, sy, x1 - x0, 1);
      // lignes de la grille (toutes les 2 unités) et lignes de fond
      const ligne = Math.floor(y / 2) !== Math.floor(yAvant / 2);
      if (ligne && y > 0.2 && y < C.P - 0.2) { x.fillStyle = "#3a0d4a"; x.fillRect(x0, sy, x1 - x0, 1); }
      if ((yAvant > 0 && y <= 0) || (yAvant >= C.P && y < C.P)) {
        x.fillStyle = y <= 0 ? "#19f0ff" : "#ff2bd6"; x.fillRect(x0, sy, x1 - x0, k > 15 ? 2 : 1);
      }
      if (y >= 0 && y <= C.P) {
        x.fillStyle = "#3a0d4a";
        for (const gx of [2, 4, 6, 8]) x.fillRect(Math.round(CX + (gx - C.L / 2) * k), sy, 1, 1);
      }
      // murs de côté (face intérieure + arête lumineuse)
      const hm = Math.max(2, Math.round(0.7 * k * 0.8));
      const kSuiv = ech(yDe(sy + 1.5));
      const pas = Math.max(1, Math.round(Math.abs(kSuiv - k) * (C.L / 2)) + 1);
      for (const [bord, dir] of [[x0, -1], [x1, 1]]) {
        const bx = dir < 0 ? bord - pas : bord;
        x.fillStyle = y < C.FILET ? "#0b4f63" : "#5a0f52"; x.fillRect(bx, sy - hm, pas, hm);
        x.fillStyle = y < C.FILET ? "#19f0ff" : "#ff2bd6"; x.fillRect(bx, sy - hm, pas, 1);
      }
      yAvant = y;
    }
    // points du centre de chaque camp
    for (const yc of [M.centre(0), M.centre(1)]) {
      const [sx, sy, k] = proj(C.L / 2, yc, 0);
      x.fillStyle = "#6a2a8a"; x.fillRect(Math.round(sx - k * 0.2), Math.round(sy), Math.max(2, Math.round(k * 0.4)), 1);
    }
    return c;
  }
  function fabriquerFilet() {
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const x = c.getContext("2d");
    const [sx0, sy, k] = proj(0, C.FILET, 0), [sx1] = proj(C.L, C.FILET, 0);
    const h = Math.round(0.6 * k * 0.8);
    for (let i = Math.round(sx0); i <= Math.round(sx1); i++) {
      for (let j = 0; j < h; j++) if ((i + j) % 2 === 0) { x.fillStyle = "rgba(216,249,255,0.35)"; x.fillRect(i, Math.round(sy) - h + j, 1, 1); }
    }
    x.fillStyle = "#ffffff"; x.fillRect(Math.round(sx0), Math.round(sy) - h, Math.round(sx1 - sx0) + 1, 1);
    x.fillStyle = "#ffe14d"; x.fillRect(Math.round(sx0) - 1, Math.round(sy) - h - 2, 2, h + 2); x.fillRect(Math.round(sx1), Math.round(sy) - h - 2, 2, h + 2);
    return c;
  }
  const FOND = fabriquerFond(), FILET = fabriquerFilet();

  // ---------- Commandes ----------
  const touches = new Set();
  const appuis = {};            // actions appuyées depuis le dernier pas
  const pad = { x: 0, y: 0 };   // (clavier / tests)
  let cible = null;             // point du terrain visé par le doigt { x, y, posé }
  function pointTerrain(cx, cy) {
    const r = canvas.getBoundingClientRect();
    const sx = ((cx - r.left) / r.width) * W, sy = ((cy - r.top) / r.height) * H;
    const y = yDe(Math.max(syDe(C.P + 3), Math.min(H + 40, sy)));
    return { x: (sx - CX) / ech(y) + C.L / 2, y };
  }
  const TOUCHES = { j: "tir", " ": "tir", k: "lob", l: "courbe", shift: "glisse", h: "glisse", u: "special", i: "special" };
  addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
    if (e.repeat) return;
    touches.add(k);
    if (TOUCHES[k]) appuis[TOUCHES[k]] = true;
  });
  addEventListener("keyup", (e) => touches.delete(e.key.toLowerCase()));
  addEventListener("blur", () => touches.clear());

  /* Tactile, sans bouton :
     - 1er doigt : la goutte va là où on appuie (le point du terrain sous le doigt, qu'on peut faire glisser) ;
       elle continue jusqu'à ce point après qu'on a levé le doigt. Quand elle tient le disque, ce doigt sert à viser
       (direction goutte → doigt ; derrière elle = vers l'arrière) ;
     - 2e doigt, au moment où on le lève :
         tape brève            → tir (avec le disque) · glissade (sans le disque, sauf disque tout proche = tir anticipé)
         petit glissé haut     → lob ; glissé gauche / droite → courbe de ce côté ; glissé bas → tir
         appui maintenu 0,3 s  → spécial (si juiced, sinon tir)
     - avec le disque en main, une tape très brève du 1er doigt seul = comme une tape du 2e doigt (pratique pour servir). */
  const doigts = new Map();     // pointerId → { x0, y0, x, y, t0, role }
  let mouvement = null;         // pointerId du doigt joystick
  const rayon = () => Math.max(30, 0.09 * Math.min(innerWidth, innerHeight));
  const CHARGE = 0.3;
  const ignorer = (e) => e.target.closest("button, a, .modal, .overlay:not([hidden])");
  document.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" || ignorer(e)) return;
    e.preventDefault();
    const d = { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t0: performance.now() / 1000 };
    if (mouvement == null) { mouvement = e.pointerId; d.role = "bouge"; cible = Object.assign(pointTerrain(e.clientX, e.clientY), { pose: true }); } else d.role = "action";
    doigts.set(e.pointerId, d);
  }, { passive: false });
  document.addEventListener("pointermove", (e) => {
    const d = doigts.get(e.pointerId); if (!d) return;
    d.x = e.clientX; d.y = e.clientY;
    if (d.role === "bouge") cible = Object.assign(pointTerrain(d.x, d.y), { pose: true });
  }, { passive: false });
  function geste(d, maintenant) {
    const dx = d.x - d.x0, dy = d.y - d.y0, dist = Math.hypot(dx, dy), duree = maintenant - d.t0;
    const seuil = Math.max(18, rayon() * 0.45);
    if (dist >= seuil) {
      if (Math.abs(dy) > Math.abs(dx)) return dy < 0 ? { a: "lob" } : { a: "tir" };
      return { a: "courbe", cote: dx > 0 ? 1 : -1 };
    }
    if (duree >= CHARGE) return { a: "special" };
    if (!E) return { a: "tir" };
    const J = E.joueurs[0], dq = E.disque;
    if (J.tient) return { a: "tir" };
    const proche = (dq.mode === "vol" || dq.mode === "lob" || dq.mode === "roule") && dq.lanceur === 1 && Math.hypot(dq.x - J.x, dq.y - J.y) < 2.2;
    return { a: proche ? "tir" : "glisse" };
  }
  function lever(e) {
    const d = doigts.get(e.pointerId); if (!d) return;
    doigts.delete(e.pointerId);
    const maintenant = performance.now() / 1000;
    if (d.role === "bouge") {
      mouvement = null;
      if (cible) cible.pose = false;   // elle finit son trajet jusqu'au point
      // disque en main : tape très brève du doigt seul = lancer
      if (e.type === "pointerup" && E && E.joueurs[0].tient && maintenant - d.t0 < 0.18 && Math.hypot(d.x - d.x0, d.y - d.y0) < 10) { const g = geste(d, maintenant); appuis[g.a] = true; }
      // un autre doigt encore posé devient le doigt qui déplace
      for (const [id, o] of doigts) { o.role = "bouge"; o.x0 = o.x; o.y0 = o.y; mouvement = id; cible = Object.assign(pointTerrain(o.x, o.y), { pose: true }); break; }
      return;
    }
    if (e.type !== "pointerup") return;
    const g = geste(d, maintenant);
    appuis[g.a] = true;
    if (g.cote) coteCourbe = g.cote;
  }
  document.addEventListener("pointerup", lever);
  document.addEventListener("pointercancel", lever);
  let coteCourbe = 0;
  // charge en cours (2e doigt tenu) : 0..1, pour la petite jauge au-dessus du personnage
  function charge() {
    const maintenant = performance.now() / 1000;
    for (const d of doigts.values()) if (d.role === "action" && Math.hypot(d.x - d.x0, d.y - d.y0) < Math.max(18, rayon() * 0.45)) {
      const u = (maintenant - d.t0 - 0.08) / (CHARGE - 0.08);
      if (u > 0) return Math.min(1, u);
    }
    return 0;
  }
  function maCommande() {
    let mx = pad.x, my = pad.y;
    const t = (k) => touches.has(k);
    if (t("arrowleft") || t("q") || t("a")) mx -= 1;
    if (t("arrowright") || t("d")) mx += 1;
    if (t("arrowup") || t("z") || t("w")) my += 1;
    if (t("arrowdown") || t("s")) my -= 1;
    if (mx || my) cible = null;          // le clavier reprend la main
    else if (cible && E) {
      const J = E.joueurs[0], dx = cible.x - J.x, dy = cible.y - J.y, l = Math.hypot(dx, dy);
      if (J.tient) {                     // viser : direction goutte → doigt
        if (l > 0.6) { mx = dx / l; my = dy / l; }
      } else if (l < 0.06) {
        if (!cible.pose) cible = null;
      } else {
        const f = Math.min(1, l / 0.5);  // ralentit en arrivant, sans à-coup
        mx = (dx / l) * f; my = (dy / l) * f;
      }
    }
    const c = { mx, my };
    for (const a of ["tir", "lob", "courbe", "glisse", "special"]) if (appuis[a]) { c[a] = true; appuis[a] = false; }
    if (c.courbe && coteCourbe) { c.mx = coteCourbe; coteCourbe = 0; }   // glissé du 2e doigt : il donne le côté
    return c;
  }

  // ---------- Partie ----------
  let E = null, niveau = "moyen", memBot = null, etat = "menu", enregistre = false;
  const effets = [];   // textes qui montent
  const etincelles = [];
  const gouttes = [];   // gouttelettes laissées par les personnages
  const traine = [];
  let tremble = 0, ancienMur = 0;

  function nouvellePartie(niv) {
    niveau = niv;
    E = M.creerEtat({ serveur: 0 });
    memBot = JamBot.nouveau(niveau);
    etat = "jeu"; enregistre = false;
    effets.length = etincelles.length = traine.length = gouttes.length = 0;
    $("#overlay").hidden = true;
    Salle.publier(0, "jeu", true);
  }
  const monScore = () => (E ? (E.score[0] + (E.gagnant === 0 ? 50 : 0)) * COEF[niveau] : 0);

  function texteEffet(t, x, y, couleur, taille) { effets.push({ t, x, y, c: couleur, taille: taille || 8, vie: 1 }); }
  function evenements() {
    for (const e of E.evts) {
      if (e.type === "lancer" && e.p === 0) {
        if (e.genre === "eclair" || e.genre === "zigzag" || e.genre === "meteore") texteEffet(e.genre.toUpperCase() + " !", CX, 250, "#ff2bd6", 8);
        else if (e.parfait) texteEffet(e.juiced ? "JUICED !" : "PARFAIT", CX, 250, e.juiced ? "#ff8a1f" : "#ffe14d");
      }
      if (e.type === "lancer" && e.p === 1 && ["eclair", "zigzag", "meteore"].includes(e.genre)) texteEffet(e.genre.toUpperCase() + " !", CX, 90, "#ff2bd6");
      if (e.type === "prise") E.joueurs[e.p].ecrase = 0.15;
      if (e.type === "recul") tremble = 0.25;
      if (e.type === "impact") { tremble = 0.2; const [sx, sy] = proj(E.disque.x, E.disque.y, 0); gerbe(sx, sy, "#ff4a1f", 10); }
      if (e.type === "point") {
        const nom = { but: "BUT", lob: "LOB", ace: "ACE ×2", meteore: "MÉTÉORE", recul: "KO" }[e.genre] || "";
        texteEffet(nom, CX, 150, e.qui === 0 ? "#19f0ff" : "#ff2bd6", 16);
        texteEffet("+" + e.pts, CX, 172, "#ffe14d", 8);
        tremble = 0.18;
        Salle.publier(monScore(), "jeu");
      }
    }
    const d = E.disque;
    if ((d.mur || 0) > ancienMur && (d.mode === "vol" || d.mode === "roule")) {
      const [sx, sy] = proj(d.x, d.y, d.z); gerbe(sx, sy, "#ffe14d", 6);
    }
    ancienMur = d.mur || 0;
  }
  function gerbe(x, y, c, n) {
    for (let i = 0; i < n && etincelles.length < 60; i++) {
      const a = Math.random() * Math.PI * 2, v = 30 + Math.random() * 60;
      etincelles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, vie: 0.4 + Math.random() * 0.3, c });
    }
  }

  function finPartie() {
    etat = "fin";
    if (!enregistre) {
      enregistre = true;
      Salle.publier(monScore(), "fini");
      Scores.enregistrer(JEU, monScore(), Salle.pseudo()).catch(() => {});
    }
    menu(E.gagnant === 0 ? "VICTOIRE !" : "PERDU", `${E.score[0]} – ${E.score[1]} · ${monScore()}`);
  }
  function menu(titre, texte) {
    $("#ov-titre").textContent = titre;
    $("#ov-texte").textContent = texte || "";
    $("#ov-boutons").replaceChildren(...["facile", "moyen", "fort"].map((n) => {
      const b = document.createElement("button");
      b.className = "bouton" + (n === niveau ? "" : " secondaire");
      b.textContent = n.toUpperCase();
      b.addEventListener("click", () => nouvellePartie(n));
      return b;
    }));
    $("#overlay").hidden = false;
  }

  // ---------- Dessin ----------
  /* La goutte : elle tourne sur elle-même quand elle bouge (largeur = |cos θ|, face ou dos selon le côté
     visible), laisse des gouttelettes derrière elle, s'écrase un peu à la prise, s'aplatit en glissade ;
     quand elle tient le disque, il tourne autour de sa pointe, en équilibre. */
  function dessinerJoueur(J, p, t, dt) {
    const [sx, sy, k] = proj(J.x, J.y, 0);
    dessinerSprite(sprite("ombre", OMBRE, {}), sx, sy, k * 0.12, "milieu");
    const vit = dt > 0 ? Math.hypot(J.x - (J.ax ?? J.x), J.y - (J.ay ?? J.y)) / dt : 0;
    J.ax = J.x; J.ay = J.y;
    const bouge = vit > 0.5 && !J.tient;
    J.theta = J.theta || 0;
    if (bouge) J.theta += dt * (6 + vit * 1.3);
    else { const cible = Math.round(J.theta / (2 * Math.PI)) * 2 * Math.PI; J.theta += (cible - J.theta) * Math.min(1, dt * 10); }
    const c = Math.cos(J.theta);
    const face = (c > 0) !== (p === 0);          // toi : dos par défaut ; le bot : face par défaut
    const pal = p === 0 ? "moi" : "bot";
    const img = sprite(pal + (face ? "f" : "d"), face ? FACE : DOS, PAL[pal]);
    const kk = k * 1.9 / 16;
    J.ecrase = Math.max(0, (J.ecrase || 0) - dt);
    let w = img.width * kk * Math.max(0.18, Math.abs(c)), h = img.height * kk;
    if (J.glisse > 0 || J.repos > 0) { w = img.width * kk * 1.25; h *= 0.5; }
    else if (J.ecrase > 0) { w *= 1.2; h *= 0.82; }
    else if (bouge) h *= 1 + 0.06 * Math.sin(t * 22);
    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
    const haut = Math.round(sy - h + kk);         // pointe de la goutte (la dernière ligne du sprite est vide)

    // gouttelettes quand elle avance (comme les particules du cube de Néon Dash)
    if (bouge && gouttes.length < 90 && Math.random() < Math.min(1, vit / 7)) {
      gouttes.push({ x: sx + (Math.random() - 0.5) * w * 0.6, y: sy - Math.random() * 2, vx: (Math.random() - 0.5) * 30, vy: -25 - Math.random() * 35,
        vie: 0.35 + Math.random() * 0.2, c: Math.random() < 0.6 ? PAL[pal].m : PAL[pal].h, sol: sy + 1, k });
    }

    // disque tenu : il tourne autour de la pointe
    const tenu = J.tient && E.disque.mode === "tenu";
    const phi = t * 9;
    const dImg = tenu ? sprite("d" + "disque" + (Math.floor(t * 12) % 2), Math.floor(t * 12) % 2 ? DISQUE : DISQUE2, PAL.disque) : null;
    const dx = Math.cos(phi) * k * 0.45, dy = Math.sin(phi) * k * 0.12 - k * 0.15;
    const derriere = tenu && Math.sin(phi) < 0;
    if (derriere) dessinerSprite(dImg, sx + dx, haut + dy, (k * 0.9) / 10, "milieu");
    ctx.drawImage(img, Math.round(sx - w / 2), Math.round(sy - h), w, h);
    if (J.glisse > 0) { ctx.fillStyle = "#ff8a1f"; for (let i = 0; i < 3; i++) ctx.fillRect(Math.round(sx - w / 2 - 4 - i * 3), Math.round(sy - h / 2 + i * 2 - 2), 3, 1); }
    if (tenu && !derriere) dessinerSprite(dImg, sx + dx, haut + dy, (k * 0.9) / 10, "milieu");

    // série de lancers parfaits : flammes
    if (J.juiced && Math.random() < 0.7) {
      const fx = sx + (Math.random() - 0.5) * k * 1.2, fy = sy - Math.random() * k * 1.4;
      ctx.fillStyle = Math.random() < 0.5 ? "#ff8a1f" : "#ffe14d"; ctx.fillRect(Math.round(fx), Math.round(fy), Math.max(1, Math.round(k / 10)), Math.max(1, Math.round(k / 10)));
    }
  }
  function dessinerDisque(d, t) {
    if (d.mode === "mort" || d.mode === "tenu") return;
    const [sx, sy, k] = proj(d.x, d.y, d.z);
    const pal = d.special ? d.special : (E.joueurs[d.lanceur] && E.joueurs[d.lanceur].juiced && d.mode !== "tenu" ? "juiced" : "disque");
    const img = sprite("d" + pal + (Math.floor(t * 12) % 2), Math.floor(t * 12) % 2 ? DISQUE : DISQUE2, PAL[pal]);
    dessinerSprite(img, sx, sy, (k * 1.1) / 10, "milieu");
  }
  function ombreDisque(d) {
    if (d.mode === "mort" || d.mode === "tenu") return;
    const [sx, sy, k] = proj(d.x, d.y, 0);
    dessinerSprite(sprite("ombre", OMBRE, {}), sx, sy, (k * 0.7) / 10, "milieu");
    if (d.mode === "lob" && Math.floor(performance.now() / 120) % 2) {
      const [cx, cy, ck] = proj(d.cx, d.cy, 0);
      const pal = d.lanceur === 0 ? PAL.moi : PAL.bot;
      dessinerSprite(sprite("cible" + d.lanceur, CIBLE, pal), cx, cy, (ck * 1.3) / 10, "milieu");
    }
  }
  function texte(t, x, y, taille, couleur, align) {
    ctx.font = taille + "px 'Press Start 2P', monospace";
    ctx.textAlign = align || "center"; ctx.textBaseline = "top";
    ctx.fillStyle = "#000"; ctx.fillText(t, Math.round(x) + 1, Math.round(y) + 1);
    ctx.fillStyle = couleur; ctx.fillText(t, Math.round(x), Math.round(y));
  }

  function dessiner(t, dt) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (tremble > 0) { tremble -= dt; ctx.setTransform(1, 0, 0, 1, Math.round((Math.random() - 0.5) * 4), Math.round((Math.random() - 0.5) * 4)); }
    ctx.drawImage(FOND, 0, 0);
    if (!E) { ctx.drawImage(FILET, 0, 0); return; }
    const d = E.disque;
    // traînée du disque
    if (d.mode === "vol" || d.mode === "lob" || d.mode === "roule") { traine.push(proj(d.x, d.y, d.z)); if (traine.length > 7) traine.shift(); } else traine.length = 0;
    ombreDisque(d);
    traine.forEach(([x, y, k], i) => { ctx.fillStyle = i % 2 ? "#ffe14d" : "#ff8a1f"; const s = Math.max(1, Math.round((k / 12) * (i / traine.length))); ctx.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), s, s); });
    // de loin vers près : ce qui est derrière le filet, le filet, puis devant
    const objets = [{ y: E.joueurs[1].y, f: () => dessinerJoueur(E.joueurs[1], 1, t, dt) }, { y: E.joueurs[0].y, f: () => dessinerJoueur(E.joueurs[0], 0, t, dt) },
      { y: d.y - 0.01, f: () => dessinerDisque(d, t) }];
    objets.sort((a, b) => b.y - a.y);
    let filet = false;
    for (const o of objets) { if (!filet && o.y < C.FILET) { ctx.drawImage(FILET, 0, 0); filet = true; } o.f(); }
    if (!filet) ctx.drawImage(FILET, 0, 0);

    // gouttelettes : petits bonds, puis elles s'écrasent au sol
    for (let i = gouttes.length - 1; i >= 0; i--) {
      const g = gouttes[i]; g.vie -= dt; if (g.vie <= 0) { gouttes.splice(i, 1); continue; }
      g.x += g.vx * dt; g.y += g.vy * dt; g.vy += 260 * dt;
      if (g.y > g.sol) { g.y = g.sol; g.vy *= -0.3; g.vx *= 0.5; }
      const s2 = g.k > 16 && g.vie > 0.15 ? 2 : 1;
      ctx.fillStyle = g.c; ctx.fillRect(Math.round(g.x), Math.round(g.y), s2, s2);
    }
    // étincelles
    for (let i = etincelles.length - 1; i >= 0; i--) {
      const e = etincelles[i]; e.vie -= dt; if (e.vie <= 0) { etincelles.splice(i, 1); continue; }
      e.x += e.vx * dt; e.y += e.vy * dt; e.vy += 200 * dt;
      ctx.fillStyle = e.c; ctx.fillRect(Math.round(e.x), Math.round(e.y), 1, 1);
    }

    // bandeau du haut
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    texte(Salle.pseudo().slice(0, 8).toUpperCase(), 6, 5, 8, "#19f0ff", "left");
    texte(String(E.score[0]), 6, 17, 16, "#19f0ff", "left");
    texte("BOT " + niveau.toUpperCase(), W - 6, 5, 8, "#ff2bd6", "right");
    texte(String(E.score[1]), W - 6, 17, 16, "#ff2bd6", "right");
    texte("+" + E.valeur, CX, 8, 8, "#ffe14d");
    texte(E.points + "", CX, 22, 8, "#5a4a8a");
    // série de parfaits (3 cases) en bas à gauche
    const J = E.joueurs[0];
    for (let i = 0; i < C.JUICED_N; i++) {
      ctx.fillStyle = J.juiced ? (Math.floor(t * 8) % 2 ? "#ff8a1f" : "#ffe14d") : i < J.parfaits ? "#ffe14d" : "#2a2150";
      ctx.fillRect(6 + i * 9, H - 10, 7, 5);
    }
    if (E.phase === "service" && E.serveur === 0) texte("SERVICE", CX, H - 14, 8, "#ffe14d");
    // textes qui montent
    for (let i = effets.length - 1; i >= 0; i--) {
      const e = effets[i]; e.vie -= dt * 0.9; if (e.vie <= 0) { effets.splice(i, 1); continue; }
      if (e.vie > 0.25 || Math.floor(t * 16) % 2) texte(e.t, e.x, e.y - (1 - e.vie) * 14, e.taille, e.c);
    }
    // jauge de charge (2e doigt maintenu)
    const ch = charge();
    if (ch > 0) {
      const [sx, sy, k] = proj(J.x, J.y, 0), hh = Math.round(k * 1.9) + 6;
      ctx.fillStyle = "#2a2150"; ctx.fillRect(Math.round(sx) - 8, Math.round(sy) - hh, 16, 3);
      ctx.fillStyle = ch >= 1 ? (J.juiced ? "#ff2bd6" : "#ffe14d") : "#19f0ff"; ctx.fillRect(Math.round(sx) - 8, Math.round(sy) - hh, Math.round(16 * ch), 3);
    }
  }

  // ---------- Boucle ----------
  let avant = performance.now();
  function boucle(maintenant) {
    const dt = Math.min(0.1, (maintenant - avant) / 1000);
    avant = maintenant;
    const t = maintenant / 1000;
    if (etat === "jeu" && E) {
      M.etape(E, Math.min(dt, 0.05), [auto ? JamBot.decider(E, 0, auto) : maCommande(), JamBot.decider(E, 1, memBot)]);
      evenements();
      if (E.phase === "fin") finPartie();
    }
    dessiner(t, dt);
    requestAnimationFrame(boucle);
  }

  // pour les tests (console du navigateur / Playwright) : __jam.autoJouer("fort") fait jouer un bot à ta place
  let auto = null;
  window.__jam = { autoJouer: (n) => { auto = n ? JamBot.nouveau(n) : null; }, get E() { return E; }, nouvellePartie, appuis, pad, get cible() { return cible; }, get memBot() { return memBot; } };

  Scores.ecouter((data) => Scores.tableau($("#classement"), data, JEU, Scores.cle(Salle.pseudo())));
  Salle.demarrer(JEU);
  menu("NÉON JAM", "");
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => requestAnimationFrame(boucle));
})();
