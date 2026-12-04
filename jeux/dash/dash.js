/* ============================================================
   NÉON DASH — course façon « speed runner »
   Le cube accélère tout seul ; on saute (clic, tap, Espace — on peut
   garder appuyé). ON NE MEURT JAMAIS : une erreur fait perdre du temps.
     pique → on trébuche (vitesse × 0,25)   mur / bloc → bloqué contre
     trou → retour au dernier point de reprise
   Parcours généré au hasard (voir moteur.js), obstacles serrés :
   montées, descentes, trous, plafonds à piques, tunnels, plateformes,
   tremplins, anneaux, doubles chemins, parties À L'ENVERS (au plafond),
   passages en VAISSEAU (triangle : appuyer = monter, relâcher = descendre ;
   scies volantes, cubes en lévitation, couloirs serrés, portes laser, zigzags,
   courants d'air, anneaux de vitesse, lasers horizontaux),
   et des pièges animés :
   cubes qui tombent, ascenseurs, dalles qui s'effondrent, portails de
   gravité, tapis roulants, murs à rebond, lasers alternés, pendules,
   portes à interrupteur, bulles de saut, deux voies, zone sombre.

   BOÎTES « ? » : un objet en main + un en réserve (utilisés dans l'ordre
   où on les a ramassés), avec le bouton sous le terrain (ou E / Maj / Entrée).
   Chaque tremplin envoie sur une boîte. Objets :
     T turbo (plus vite et casse les obstacles)
     G grappin : balancier accroché au plafond, de plus en plus vite jusqu'au
       point le plus bas ; garder le bouton appuyé = continuer à se balancer,
       le lâcher = partir avec la vitesse du moment, gardée 1 s
     L laser (rayon en ligne droite jusqu'au bord de l'écran : détruit
       ce qui est rose — piques, scies — à hauteur du cube)
   En COURSE, des objets contre les autres :
     (RALENTIR retiré le 29/11 : plus dans les boîtes)
     F flaque d'eau (qui passe dessus glisse : immobilisé 0,6 s)
     G grappin : on s'accroche au joueur devant le plus proche, sans limite
       de distance ; il recule de n = 5·ln(1 + écart/5) blocs (puis ralenti),
       on avance d'autant (puis petit boost) ; si on est premier : comme en solo
     P rétrécir (jamais le premier ; 10 % au milieu, 5 % pour le dernier) :
       les autres sont plus petits et plus lents (×0,7) pendant 3 s
     V fusée (seulement le dernier : automatique dès qu'il ne voit plus personne à l'écran,
       sinon 5 %) : 5 s en vaisseau orange ×1,5 qui traverse tout, puis on
       redevient normal et on retombe sur le sol
     S slow-mo (quand le premier est à moins de 300 blocs de l'arrivée : 1 chance
       sur 4 pour les autres, jamais le premier) : après un compte à rebours de 3 s,
       le premier joue au ralenti (×0,5) pendant 6 s ; icône chrono au-dessus de son cube
     et le laser immobilise aussi les joueurs devant dans l'écran (1,2 s).

   MENU : SOLO · MULTI (hôte du lobby) · BOTS (3 bots, niveau facile / moyen /
   difficile), puis COURSE ou COUPE (3 courses, points 10-8-6-5-4-3-2-1, podium ;
   en solo : temps total des 3 courses).
   SOLO : contre-la-montre sur 1000 blocs. Score = 166 667 / temps (s)
   (même barème qu'avant à 600 blocs : 100 000 / temps).
   COURSE (lobby) : l'hôte lance, même parcours pour tous (même graine),
   les autres en fantômes, premier arrivé gagne.
   ============================================================ */
(function () {
  const JEU = "dash";
  const M = window.DashMoteur;
  const { U, H, X_CUBE } = M;
  const W = 800;
  const LONGUEUR_COURSE = 1000; // blocs
  const COULEURS = ["#19f0ff", "#ff2bd6", "#3dff7a", "#ffe14d", "#ff8a1f", "#b388ff", "#ff3b3b", "#ffffff"];
  // Objets : couleurs bien distinctes + icône en pixel art 12×12
  // (o = contour foncé, m = couleur, h = reflet, w = blanc, f = flamme)
  const OBJETS = {
    turbo: { nom: "TURBO", c: "#ff8a1f", pal: ["#7a3300", "#ff8a1f", "#ffd29a"], px: ["............", ".oo...oo....", ".ohm..ohm...", "..ohm..ohm..", "...ohm..ohm.", "....ohm..ohm", "....ohm..ohm", "...ohm..ohm.", "..ohm..ohm..", ".ohm..ohm...", ".oo...oo....", "............"] },
    grappin: { nom: "GRAPPIN", c: "#ffe14d", pal: ["#6b5600", "#ffe14d", "#fff6b8"], px: [".....oo.....", "....ohho....", "....ohmo....", ".....mo.....", ".....mo.....", ".....mo.....", ".o...mo...o.", ".hm..mo..mh.", ".ohm.mo.mho.", "..ohmmmmho..", "...oohhoo...", "............"] },
    laser: { nom: "LASER", c: "#ff2bd6", pal: ["#6b0057", "#ff2bd6", "#ffb3f0"], px: ["............", "............", ".oooo.......", "ohhmmo......", "ommmmmhhhhhh", "ommmmmwwwwww", "ohmmmo......", ".oooom......", "...omo......", "...oo.......", "............", "............"] },
    ralentir: { nom: "RALENTIR", c: "#b388ff", pal: ["#3a1f73", "#b388ff", "#e6d9ff"], px: [".oooooooooo.", ".ohhhhhhhho.", "..ommmmmmo..", "...ommmmo...", "....ommo....", ".....oo.....", ".....oo.....", "....ohmo....", "...ohmmmo...", "..ohmmmmmo..", ".ohhhhhhhho.", ".oooooooooo."] },
    flaque: { nom: "FLAQUE", c: "#ff7ab0", pal: ["#7a1f45", "#ff7ab0", "#ffd3e6"], px: [".....oo.....", "....ohmo....", "....ohmo....", "...ohwmmo...", "...owmmmo...", "..ohmmmmmo..", "..ommmmmmo..", "...ommmmo...", "....oooo....", "............", ".ommmmmmmmo.", "..oooooooo.."] },
    retrecir: { nom: "RÉTRÉCIR", c: "#ffffff", pal: ["#6e6e8a", "#ffffff", "#ffffff"], px: ["ooooooo.....", "ohhhhho.....", "ohmmmmo.....", "ohmmmmo.....", "ohmmmmo.....", "ohmmmmo.....", "ooooooo.....", ".......h....", "........h...", ".........ooo", ".........ohm", ".........omm"] },
    slowmo: { nom: "SLOW-MO", c: "#9dff5c", pal: ["#2f6b00", "#9dff5c", "#e4ffcc"], px: ["....oooo....", ".....oo.....", "...oommoo...", "..ohhhhmmo..", ".ohhwmmmmmo.", ".ohmmwmmmmo.", ".ommmwwwmmo.", ".ommmmmmmmo.", ".ommmmmmmmo.", "..ommmmmmo..", "...oommoo...", ".....oo....."] },
    fusee: { nom: "FUSÉE", c: "#ff3b3b", pal: ["#730b0b", "#ff3b3b", "#ffc0c0"], px: ["............", "............", "....oo......", "....ohoo....", ".ffoohhmmoo.", "ffffhwwmmmmo", "fffohwmmmmmo", ".ffoommmmoo.", "....ommo....", "....oo......", "............", "............"] },
    bouclier: { nom: "BOUCLIER", c: "#3dff7a", pal: ["#0b6b2a", "#3dff7a", "#c8ffd9"], px: ["..oooooooo..", ".ohhhhhhmmo.", ".ohmmmmmmmo.", ".ohmmwwmmmo.", ".ohmmwwmmmo.", ".ommmmmmmmo.", ".ommmmmmmmo.", "..ommmmmmo..", "..ommmmmmo..", "...ommmmo...", "....ommo....", ".....oo....."] },
  };
  const ICONES = {}; // petite toile 12×12 par objet (agrandie sans flou)
  function icone(o) {
    if (ICONES[o]) return ICONES[o];
    const d = OBJETS[o], cv = document.createElement("canvas"); cv.width = cv.height = 12;
    const x = cv.getContext("2d"), col = { o: d.pal[0], m: d.pal[1], h: d.pal[2], w: "#ffffff", f: "#ffb020" };
    d.px.forEach((l, y) => [...l].forEach((ch, i) => { if (col[ch]) { x.fillStyle = col[ch]; x.fillRect(i, y, 1, 1); } }));
    return (ICONES[o] = cv);
  }
  const canvas = document.querySelector("#ecran");
  const ctx = canvas.getContext("2d");
  // APPAREIL LENT (03/12/2026) : si les images arrivent trop lentement pendant la partie, on coupe le flou lumineux des
  // dessins faits à chaque image (le plus coûteux sur téléphone) ; les dessins précalculés (sprites) gardent leur lueur
  let leger = false, lentCumul = 0;
  { const d = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, "shadowBlur");
    Object.defineProperty(ctx, "shadowBlur", { get() { return d.get.call(this); }, set(v) { d.set.call(this, leger ? 0 : v); } }); }
  const $ = (s) => document.querySelector(s);

  // etat : "menu" | "compte" (3,2,1) | "jeu" | "arrive"
  let mode = "menu", etat = "menu";
  let monde = null, j = null, appui = false, demande = false, sac = [], particules = [], rayons = [], compte = 0;
  let slowmoPris = 0, charges = [], monLaser = null, chaines = [], jeuType = "solo", tours = 1, tourCourant = 0, debutTour = 0, tempsTours = [], annonce = null, coupe = null, niveau = "moyen", bots = [], ramasse = null, course = null, depart = 0, temps = 0, autres = {}, maCouleur = 0, liens = [], secousse = 0, slowmo = 0, slowmoCompte = 0;

  const score = () => Math.floor((j ? j.x : 0) / U);
  const COURSE_OBJETS = [].concat(Array(5).fill("turbo"), Array(6).fill("grappin"), Array(5).fill("laser"), Array(4).fill("flaque")); // 29/11 : turbo 25 %, grappin 30 %, laser 25 %, flaque 20 % (RALENTIR retiré)

  // ---------- Solo ----------
  // monde d'une course : 1, 2 ou 3 tours d'un même circuit (≈ 1000 blocs en tout)
  const longueurTour = (n) => Math.round(LONGUEUR_COURSE / n);
  const debutTours = (n) => (n > 1 ? LONGUEUR_COURSE - longueurTour(n) * n : 0); // 3 tours de 333 : 1 bloc de plus au début → 1000
  function nouveauMonde(graine, n, enCourse) {
    return M.creerCircuit(graine, { longueur: longueurTour(n), tours: n, course: enCourse, debut: debutTours(n) });
  }
  function initTours() { tourCourant = 0; debutTour = 0; tempsTours = []; annonce = null; j.tourL = monde.tourL || 0; j.tourD = monde.tourD || 0; }
  function nouvellePartie() {
    mode = "solo"; jeuType = "solo"; bots = []; arreterOuvrier();
    if (coupe && coupe.n == null) coupe = null;
    course = { id: 0, longueur: LONGUEUR_COURSE, tours };
    monde = nouveauMonde((Math.random() * 2 ** 31) | 0, tours, false);
    j = M.nouveauJoueur(); initTours();
    sac = []; particules = []; slowmo = 0; slowmoCompte = 0; slowmoPris = 0; vertesAttente = {}; charges = []; monLaser = null; rayons = []; liens = []; chaines = []; autres = {}; temps = 0;
    etat = "compte"; compte = 3;
    $("#overlay").hidden = true;
    majBoutonObjet();
    Salle.publier(0, "jeu", true);
  }
  const pointsSolo = (t) => Math.round((100000 * LONGUEUR_COURSE / 600) / Math.max(1, t)); // 100 000 / temps ramené à 600 blocs

  // ---------- Commandes ----------
  function presser() { if (etat === "jeu") { appui = true; demande = true; } } // demande : un tap très bref compte quand même
  addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (["e", "shift", "enter", "arrowright"].includes(k)) { e.preventDefault(); if (!e.repeat) utiliserObjet(0); return; }
    if (k === "r") { e.preventDefault(); if (!e.repeat) utiliserObjet(1); return; }
    if (e.repeat) return;
    if (k === " " || k === "arrowup" || k === "z" || k === "w") {
      e.preventDefault();
      if (etat === "menu" || (etat === "arrive" && !$("#overlay").hidden)) { const b = $("#ov-boutons button:not(:disabled)"); if (b) b.click(); } else presser();
    }
  });
  addEventListener("keyup", (e) => {
    const k = e.key.toLowerCase();
    if (k === " " || k === "arrowup" || k === "z" || k === "w") appui = false;
    if (["e", "shift", "enter", "arrowright", "r"].includes(k)) lacherGrappin();
  });
  // on saute en appuyant n'importe où sur l'écran (sauf sur les boutons) ; plus l'appui dure, plus le saut est haut
  addEventListener("pointerdown", (e) => {
    if (etat !== "jeu" || e.target.closest("button, .modal")) return;
    e.preventDefault(); presser();
  });
  addEventListener("pointerup", () => { appui = false; lacherGrappin(); });
  addEventListener("pointercancel", () => { appui = false; lacherGrappin(); });
  // le grappin reste accroché tant qu'on garde le bouton objet (ou la touche) appuyé
  function lacherGrappin() { if (j && j.croc) j.croc.tenu = false; }
  addEventListener("pointercancel", () => { appui = false; });
  [0, 1].forEach((k) => $("#btn-objet" + (k + 1)).addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); utiliserObjet(k); }));

  // ---------- Objets ----------
  // Sac : un objet en main + un en réserve ; on les utilise dans l'ordre où on les a ramassés
  const SAC_MAX = 2;
  function donnerObjet() {
    if (sac[0] && sac[1]) return;
    // positions des coureurs encore en course, moi compris
    let o = tirerObjet(j.x, Object.values(autres).filter((d) => d.e !== "arrive").map((d) => d.d).concat([j.x]));
    if (o === "fusee" && sac.includes("fusee")) o = COURSE_OBJETS[(Math.random() * COURSE_OBJETS.length) | 0]; // jamais 2 fusées dans le sac
    sac[sac[0] ? 1 : 0] = o; // dans la première case vide
    if (o === "slowmo") { slowmoPris++; evenement("slowmoPris", {}); } // compte pour la limite de 2
    ramasse = { o, t: 1 };
    majBoutonObjet();
  }
  // objet tiré pour un coureur en x (positions = tous les coureurs encore en course, lui compris)
  function tirerObjet(x, positions) {
    const liste = mode === "course" ? COURSE_OBJETS : ["turbo", "grappin", "laser"];
    let o = liste[(Math.random() * liste.length) | 0];
    if (mode === "course") {
      const pos = positions.slice().sort((a, b) => b - a);
      const n = pos.length, dernier = n >= 2 && x === pos[n - 1], premier = n < 2 || x === pos[0];
      if (!premier) { // le premier n'a jamais ces objets
        if (dernier && pos[n - 2] - x > W - X_CUBE) o = "fusee";                            // dernier qui ne voit plus personne à l'écran : FUSÉE automatique
        else if (slowmoPris < 2 && monde.fin - pos[0] < 300 * U && Math.random() < 0.25) o = "slowmo"; // 2 SLOW-MO max par course        // le premier est à moins de 300 blocs de l'arrivée : 1 chance sur 4
        else { // sinon : petite chance — dernier : fusée 5 % et rétrécir 5 % ; milieu : rétrécir 10 %
          const r = Math.random();
          if (dernier) { if (r < 0.05) o = "fusee"; else if (r > 0.95) o = "retrecir"; }
          else if (r > 0.9) o = "retrecir";
        }
      }
    }
    return o;
  }
  // deux boutons : case 1 et case 2, chacun avec l'icône de son objet (sans texte)
  function majBoutonObjet() {
    [0, 1].forEach((k) => {
      const b = $("#btn-objet" + (k + 1)), o = sac[k];
      b.replaceChildren();
      if (o) {
        const cv = document.createElement("canvas"); cv.width = cv.height = 48; cv.className = "ico";
        const x = cv.getContext("2d"); x.imageSmoothingEnabled = false; x.drawImage(icone(o), 0, 0, 48, 48);
        b.append(cv); b.setAttribute("aria-label", OBJETS[o].nom);
      } else b.setAttribute("aria-label", "Case vide");
      b.style.setProperty("--c", o ? OBJETS[o].c : "#4a3a66");
      b.disabled = !o;
    });
  }
  function utiliserObjet(k) {
    k = k || 0;
    if (!sac[k] || !j || etat !== "jeu") return;
    const o = sac[k]; sac[k] = null;
    if (o === "grappin") {
      // en course : on s'accroche automatiquement au joueur devant le plus proche, sans limite de distance
      // (rien ne l'empêche, même les murs). Recul et avance de n blocs, n = 5·ln(1 + écart/5) :
      // de près le grab est faible mais suffit à passer devant ; de loin il fait beaucoup reculer, sans passer devant.
      const cible = mode === "course" && Object.entries(autres).filter(([, d]) => d.d > j.x && d.e !== "arrive").sort((a, b) => a[1].d - b[1].d)[0];
      if (cible) {
        const ecart = (cible[1].d - j.x) / U, n = 5 * Math.log(1 + ecart / 5);
        chaines.push({ de: MOI(), cible: cible[0], t: 0 });
        evenement("grappin", { cible: cible[0], d: j.x, n });
        lancerGlissade(j, n * U, "fronde"); // propulsé en avant par la chaîne
      } else M.accrocher(j, monde); // premier (personne devant) : comme en solo, au plafond
    }
    if (o === "retrecir") evenement("retrecir", {});
    if (o === "fusee") { j.fusee = 5; j.croc = null; j.vy = 0; }
    if (o === "slowmo") {
      const premier = Object.entries(autres).filter(([, d]) => d.e !== "arrive").sort((a, b) => b[1].d - a[1].d)[0];
      if (premier && premier[1].d > j.x) evenement("slowmo", { cible: premier[0] });
    }
    majBoutonObjet();
    if (o === "turbo") j.boost = 1.5;
    if (o === "bouclier") j.bouclier = true;
    if (o === "laser") { // charge visible 0,3 s (hauteur figée), puis tir 0,3 s
      const yc = j.y + U / 2;
      charges.push({ de: MOI(), y: yc, t: 0 });
      monLaser = { y: yc, t: 0 };
      evenement("laser", { d: j.x, y: yc });
    }
    if (o === "ralentir") evenement("ralentir", {});
    if (o === "flaque") evenement("flaque", { d: j.x - 3 * U }); // derrière soi
    eclat(X_CUBE + U / 2, j.y, OBJETS[o].c, 14);
  }

  // déplace mon cube de dx : posé sur le sol (ou une plateforme) le plus proche de l'arrivée, en cherchant
  // jusqu'à 10 blocs plus loin dans le sens du déplacement ; sinon au point de reprise
  function appui_sous(x) { // dessus d'un sol / bloc à l'abscisse x (le plus bas, pour ne pas finir coincé en hauteur)
    let best = null;
    for (const r of monde.rects) {
      if (r.detruit || r.type === "plafond" || r.haut || r.x > x + 2 || r.x + r.w < x + U - 2 || r.y < 60) continue;
      const libre = !monde.rects.some((q) => q !== r && !q.detruit && q.x < x + U && q.x + q.w > x && q.y < r.y && q.y + q.h > r.y - U);
      if (libre && (best == null || r.y > best)) best = r.y;
    }
    return best;
  }
  // où se poserait le cube après un déplacement de dx (sans le déplacer) : {x, y} ou null (→ point de reprise)
  function arrivee(q, dx) {
    M.etendre(monde, q.x + dx + 2 * W);
    if (q.mode === "vaisseau") return { x: Math.max(0, q.x + dx), y: q.y };
    const sens = dx >= 0 ? 1 : -1;
    if (q.grav > 0) for (let k = 0; k <= 20; k++) {
      const x = Math.max(0, q.x + dx + sens * k * U / 2), y = appui_sous(x);
      if (y != null) return { x, y: y - U };
    }
    return null;
  }
  // GRAPPIN EN COURSE : le cube glisse au lieu d'être téléporté.
  //   « fronde » (lanceur) : attend le crochet 0,2 s puis part en accélérant (0,5 s), en arc, puis boost ×1,5 · 1,2 s
  //   « tire » (cible) : attend 0,2 s puis est tiré en arrière (0,5 s), puis ralenti ×0,7 · 0,7 s
  const LASER_CHARGE = 0.3;
  const dansRayon = (q, e) => q.x + U > e.x1 && q.x < e.x2 && q.y < e.y + U / 2 && q.y + U > e.y - U / 2; // cube touché par le faisceau ?
  function lancerGlissade(q, dx, type) { q.anim = { type, dx, t: 0, attente: 0.2, d: 0.5, parti: false }; }
  function avancerGlissade(q, dt) { // renvoie vrai tant que la glissade est en cours (le moteur ne bouge pas le cube)
    const g = q.anim;
    if (!g) return false;
    g.t += dt;
    if (g.t < g.attente) return g.type === "tire" ? false : true; // le lanceur s'arrête une fraction le temps que le crochet parte
    if (!g.parti) { // départ : on glisse de dx à la même hauteur (29/11 : plus de recherche d'atterrissage, plus de téléportation)
      M.etendre(monde, q.x + g.dx + 2 * W);
      Object.assign(g, { parti: true, x0: q.x, y0: q.y, x1: Math.max(0, q.x + g.dx), y1: q.y });
      // tiré en arrière (04/12/2026) : on ne repasse jamais un portail à rebours (gravité, vaisseau) — on garde sa propre gravité,
      // celle de l'endroit où l'on est, même si le lanceur est dans une zone à l'envers
      if (g.type === "tire") for (const p of monde.portails) if (p.x - U / 2 < g.x0 && p.x - U / 2 >= g.x1) g.x1 = p.x - U / 2 + 1;
    }
    const f = Math.min(1, (g.t - g.attente) / g.d);
    const e = g.type === "fronde" ? f * f : 1 - (1 - f) * (1 - f); // fronde : accélère ; tiré : arraché d'un coup puis freine
    const xAvant = q.x;
    q.x = g.x0 + (g.x1 - g.x0) * e;
    // lancé en avant : un portail de gravité franchi pendant la glissade agit tout de suite (dès qu'on passe la ligne)
    if (g.type === "fronde") for (const p of monde.portails) if (p.grav && xAvant + U / 2 < p.x && q.x + U / 2 >= p.x && q.grav !== p.grav) q.grav = p.grav;
    q.y = g.y0 + (g.y1 - g.y0) * e - (g.type === "fronde" ? Math.sin(f * Math.PI) * 1.2 * U : Math.sin(f * Math.PI) * 0.4 * U) * (q.grav || 1);
    q.vy = 0; q.croc = null; q.tirage = null;
    if (f >= 1) {
      q.anim = null;
      Object.assign(q, { x: g.x1, y: g.y1, sol: false, vy: 0 }); // lâché là où il est : la physique normale reprend
      // la glissade a pu faire passer un portail (vaisseau, envers) sans que le moteur le voie : on reprend l'état du dernier portail passé
      let mode = null, grav = null;
      if (g.type === "fronde") for (const p of monde.portails) { if (p.x > q.x + U / 2) continue; if (p.mode) mode = p.mode; if (p.grav) grav = p.grav; } // tiré : rien ne change
      if (mode && q.mode !== mode && !(q.fusee > 0)) { q.mode = mode; q.vy = 0; }
      if (grav && q.grav !== grav) q.grav = grav;
      if (g.type === "fronde") { q.fronde = 1.2; q.v = Math.max(q.v, M.vitesseBase(q.x) * 1.5); }
      else { q.v = 0; q.lentG = 0.7; }
      return false;
    }
    return true;
  }
  function deplacer(dx, q) {
    q = q || j;
    M.etendre(monde, q.x + dx + 2 * W);
    if (q.mode === "vaisseau") { q.x = Math.max(0, q.x + dx); return; }
    const sens = dx >= 0 ? 1 : -1;
    if (q.grav > 0) for (let k = 0; k <= 20; k++) {
      const x = Math.max(0, q.x + dx + sens * k * U / 2), y = appui_sous(x);
      if (y != null) { Object.assign(q, { x, y: y - U, vy: 0, sol: true, croc: null, tirage: null }); return; }
    }
    M.reprise(q, monde, q.x + dx);
  }

  // ---------- BOTS : 3 cubes qui jouent le parcours ----------
  // Ils anticipent avec le moteur (« si je ne saute pas, est-ce que je survis ? »), font quelques erreurs
  // selon le niveau, ramassent et utilisent des objets comme les joueurs.
  const NIVEAUX = { facile: { vit: 0.86, err: 0.03, budget: 1500 }, moyen: { vit: 0.94, err: 0.012, budget: 1500 }, difficile: { vit: 1, err: 0.003, budget: 1500 } };
  const NOMS_BOTS = ["VOLT", "PIXEL", "NOVA"];
  function creerBots() {
    const libres = [0, 1, 2, 3, 4, 5, 6, 7].filter((c) => c !== maCouleur);
    bots = NOMS_BOTS.map((nom, i) => {
      const q = M.nouveauJoueur(); q.handi = NIVEAUX[niveau].vit * (0.97 + 0.06 * Math.random()); q.tourL = monde.tourL || 0; q.tourD = monde.tourD || 0;
      return { id: "bot" + (i + 1), nom: "BOT " + nom, c: libres[i * 2], j: q, appui: false, etat: "jeu", tps: null, sac: null, tObjet: 0, slowmo: 0, tCroc: 0, tour: i, tk: 0, tDeb: 0, mt: null, tick: i, horloge: i / 90 }; // décalés : ils ne réfléchissent pas sur la même image
    });
    majAutresBots();
    demarrerOuvrier();
  }
  function majAutresBots() {
    autres = {};
    bots.forEach((b) => { autres[b.id] = { nom: b.nom, c: b.c, d: b.j.x, y: b.j.y, r: b.j.rot, e: b.etat, tps: b.tps, mt: b.mt, sm: b.slowmo > 0 ? b.slowmo : 0, smc: b.smCompte > 0 ? Math.ceil(b.smCompte) : 0, pe: b.j.petit > 0 ? 1 : 0, st: b.j.stun > 0 ? 1 : 0, bot: 1 }; });
  }
  // Le « cerveau » des bots (cerveau.js) tourne dans un Web Worker (bots-worker.js) : un fil de calcul à part,
  // pour que leurs réflexions ne bloquent jamais le jeu ni l'affichage. En secours (pas de worker) : ici même,
  // avec au plus 2 ms de calcul par image.
  const cerveauLocal = window.DashCerveau ? window.DashCerveau(M, () => monde) : null;
  const VERSION = (document.querySelector('script[src*="dash.js"]') || {}).src?.split("?")[1] || "";
  let ouvrier = null, detruitsEnvoyes = 0, fermeesEnvoyees = 0, stalEnvoyees = 0, tSync = 0, vertesAttente = {};
  function demarrerOuvrier() {
    arreterOuvrier();
    try {
      ouvrier = new Worker("bots-worker.js?" + VERSION);
      ouvrier.onmessage = (e) => {
        const d = e.data, b = bots[d.i];
        if (d.type !== "plan" || !b) return;
        b.attente = false;
        if (!d.p || !d.p.length) return;
        // le plan part du pas d.tick (l'état « prévu » envoyé) ; le prochain pas joué sera b.tick + 1
        const avant = d.tick - (b.tick + 1);
        if (avant >= 0) b.plan = (b.plan || []).slice(0, avant).concat(d.p);
        else { const reste = d.p.slice(-avant); if (reste.length) b.plan = reste; } // réponse en retard : on saute les pas déjà joués
      };
      ouvrier.onerror = () => { arreterOuvrier(); bots.forEach((b) => (b.attente = false)); }; // secours : calcul local
      ouvrier.postMessage({ type: "init", graine: course.graine, longueur: longueurTour(tours), tours, debut: debutTours(tours) });
      detruitsEnvoyes = 0; fermeesEnvoyees = 0; stalEnvoyees = 0;
    } catch (e) { ouvrier = null; }
  }
  function arreterOuvrier() { if (ouvrier) { ouvrier.terminate(); ouvrier = null; } }
  // le worker doit savoir ce qui a été détruit (turbo, laser…) dans le vrai parcours
  function synchroniserOuvrier() {
    if (!ouvrier) return;
    const ids = [];
    for (const k of M.LISTES) for (const o of monde[k]) if (o.detruit && o.id != null) ids.push(o.id);
    if (ids.length !== detruitsEnvoyes) { detruitsEnvoyes = ids.length; ouvrier.postMessage({ type: "detruits", ids }); }
    const f = monde.vertes.filter((o) => o.fermee).map((o) => o.id);
    if (f.length !== fermeesEnvoyees) { fermeesEnvoyees = f.length; ouvrier.postMessage({ type: "vertes", ids: f }); }
    const st = monde.piques.filter((p) => p.plante).map((p) => p.id);
    if (st.length !== stalEnvoyees) { stalEnvoyees = st.length; ouvrier.postMessage({ type: "stal", ids: st }); }
  }
  // PORTES VERTES (Tunnel) : le premier qui passe la referme derrière lui ; contre elle, on attend 1 s et elle s'ouvre pour tous
  function etatVerte(id, e) {
    if (e === "stal") { // stalactite du Rideau : elle tombe et se plante (devient le pique au sol)
      const p = monde.piques.find((q) => q.id === id);
      if (!p) { vertesAttente[id] = e; return false; }
      if (p.detruit) return false;
      p.detruit = true; p.tT = performance.now();
      const sol = monde.piques.find((q) => q.id === p.stal);
      if (sol) { sol.cache = false; sol.plante = true; sol.tT = p.tT; sol.yH = p.y; }
      return true;
    }
    const o = monde.vertes.find((v) => v.id === id);
    if (!o) { vertesAttente[id] = e; return false; } // pas encore générée chez moi : on l'appliquera plus tard
    if (e === "fermee" && !o.fermee) { o.fermee = true; o.tF = performance.now(); return true; }
    if (e === "forcee" && !o.detruit) { o.fermee = true; o.detruit = true; o.tO = performance.now(); return true; }
    return false;
  }
  function appliquerVertesAttente() {
    for (const id in vertesAttente) if (monde.vertes.some((v) => v.id === +id) || monde.piques.some((p) => p.id === +id)) { const e = vertesAttente[id]; delete vertesAttente[id]; etatVerte(+id, e); }
  }
  function traiterVerte(q, ev, moi) {
    if (ev.includes("stalactite") && mode === "course" && etatVerte(q.stalV, "stal") && moi) evenement("porteVerte", { id: q.stalV, e: "stal" });
    if (q.porteV == null) return;
    if (ev.includes("porteFermee") && mode === "course" && etatVerte(q.porteV, "fermee") && moi) evenement("porteVerte", { id: q.porteV, e: "fermee" });
    if (ev.includes("porteForcee") && etatVerte(q.porteV, "forcee") && moi) evenement("porteVerte", { id: q.porteV, e: "forcee" });
  }
  // appelé toutes les 1/30 s : suit son plan, et le refait toutes les 0,1 s (en partant de l'ancien plan)
  function piloterBot(b) {
    const q = b.j, nv = NIVEAUX[niveau];
    if (q.fusee) return q.y > 180;                      // fusée : rester vers le milieu
    if (q.croc) return true;
    b.tick = (b.tick || 0) + 1;
    const besoin = !b.plan || b.plan.length < 18 || b.tick % 6 === 0; // nouveau plan toutes les 0,2 s (ou s'il devient court)
    if (!b.plan || !b.plan.length) b.plan = [false];
    if (besoin && ouvrier) {
      if (!b.attente) {
        // on envoie l'état PRÉVU dans 3 pas (0,1 s), en suivant le plan actuel : la réponse arrive à temps pour s'y raccorder
        const f = M.copier(q), pl = (b.plan || []).slice();
        for (let k = 0; k < 3; k++) M.etape(f, monde, 1 / 30, pl.length ? pl.shift() : false);
        b.attente = true;
        ouvrier.postMessage({ type: "plan", i: bots.indexOf(b), tick: b.tick + 3, j: f, budget: nv.budget, indice: pl });
      }
    } else if (besoin && cerveauLocal && performance.now() < finCalcul) {
      cerveauLocal.limite(finCalcul);
      const p = cerveauLocal.planifier(q, nv.budget, b.plan);
      if (p && p.length) b.plan = p;
    }
    if (!b.plan || !b.plan.length) b.plan = [false];
    let a = b.plan.shift();
    if (Math.random() < nv.err) a = !a;                // erreur de jugement
    return a;
  }
  // temps de calcul maximal des bots par image (le reste de l'image est pour le jeu et le dessin)
  let finCalcul = Infinity;
  const BUDGET_BOTS_MS = 2;
  function majBots(dt, rang) {
    if (!bots.length) return;
    finCalcul = performance.now() + BUDGET_BOTS_MS;
    if ((tSync -= dt) <= 0) { tSync = 0.25; synchroniserOuvrier(); }
    const maintenant = (performance.now() - depart) / 1000;
    bots.forEach((b, i) => {
      const q = b.j;
      M.etendre(monde, q.x + 2 * W);
      if (b.etat === "arrive") { M.etape(q, monde, dt, false); return; }
      if ((b.horloge = (b.horloge || 0) + dt) >= 1 / 30) { b.horloge -= 1 / 30; b.appui = piloterBot(b); } // une commande toutes les 1/30 s
      if (b.smCompte > 0 && (b.smCompte -= dt) <= 0) { b.smCompte = 0; b.slowmo = 6; }
      if (b.slowmo > 0) b.slowmo -= dt;
      if (q.croc && (b.tCroc -= dt) <= 0) q.croc.tenu = false;
      const ev = avancerGlissade(q, dt) ? [] : M.etape(q, monde, b.slowmo > 0 ? dt / 2 : dt, b.appui);
      traiterVerte(q, ev, false);
      if (ev.includes("boite") && !b.sac) { b.sac = tirerObjet(q.x, bots.filter((x) => x.etat !== "arrive").map((x) => x.j.x).concat(etat === "jeu" ? [j.x] : [])); b.tObjet = 0.6 + Math.random() * 2; if (b.sac === "slowmo") diffuser({ course: course.id, de: b.id, type: "slowmoPris" }); }
      if (b.sac && (b.tObjet -= dt) <= 0) { utiliserObjetBot(b, b.sac); b.sac = null; }
      if (b.laser && (b.laser.t += dt) >= LASER_CHARGE) { // tir du bot après la charge
        const r = M.laser(q, monde, W - X_CUBE, b.laser.y); b.laser = null;
        diffuser({ course: course.id, de: b.id, type: "laserTir", x1: r.x1, x2: r.x2, y: r.y });
      }
      if (monde.tourL) { const k = Math.min(tours, Math.max(0, Math.floor((q.x - (monde.tourD || 0)) / monde.tourL))); if (k > b.tk) { const d = maintenant - b.tDeb; b.mt = b.mt == null ? d : Math.min(b.mt, d); b.tk = k; b.tDeb = maintenant; } }
      if (ev.includes("fini")) { b.etat = "arrive"; b.tps = maintenant; }
    });
    majAutresBots();
  }
  function utiliserObjetBot(b, o) {
    const q = b.j, devant = [...bots.filter((x) => x !== b && x.etat !== "arrive").map((x) => [x.id, x.j.x]), ...(etat === "jeu" ? [[MOI(), j.x]] : [])]
      .filter(([, x]) => x > q.x).sort((a, c) => a[1] - c[1]);
    const ev = (type, d) => diffuser(Object.assign({ course: course.id, de: b.id, type }, d));
    if (o === "turbo") q.boost = 1.5;
    if (o === "fusee") { q.fusee = 5; q.croc = null; q.vy = 0; }
    if (o === "grappin") {
      if (devant.length) { const [id, x] = devant[0], n = 5 * Math.log(1 + (x - q.x) / U / 5); ev("grappin", { cible: id, d: q.x, n }); lancerGlissade(q, n * U, "fronde"); }
      else { M.accrocher(q, monde); b.tCroc = 0.7; }
    }
    if (o === "laser") { b.laser = { y: q.y + U / 2, t: 0 }; ev("laser", { d: q.x, y: q.y + U / 2 }); }
    if (o === "ralentir") ev("ralentir", {});
    if (o === "flaque") ev("flaque", { d: q.x - 3 * U });
    if (o === "retrecir") ev("retrecir", {});
    if (o === "slowmo") { const prem = [...bots.filter((x) => x.etat !== "arrive").map((x) => [x.id, x.j.x]), ...(etat === "jeu" ? [[MOI(), j.x]] : [])].sort((a, c) => c[1] - a[1])[0]; if (prem && prem[0] !== b.id) ev("slowmo", { cible: prem[0] }); }
  }
  // contre les bots, les événements restent sur cet appareil : on les applique au joueur et à chaque bot
  function diffuser(e) {
    recevoirEvenement(e);
    bots.forEach((b) => { if (b.id !== e.de) recevoirBot(b, e); });
  }
  function recevoirBot(b, e) {
    const q = b.j;
    if (b.etat === "arrive") return;
    if (e.type === "ralentir") q.lent = 3;
    if (e.type === "laserTir" && dansRayon(q, e)) { q.stun = 1.2; q.v = 0; }
    if (e.type === "grappin" && e.cible === b.id) lancerGlissade(q, -(e.n || 0) * U, "tire");
    if (e.type === "retrecir") q.petit = 3;
    if (e.type === "slowmo" && e.cible === b.id && b.slowmo <= 0 && !(b.smCompte > 0)) b.smCompte = 3;
  }

  // ---------- Boucle de jeu ----------
  function eclat(x, y, c, n) {
    for (let i = 0; i < n; i++) particules.push({ x, y, vx: (Math.random() - 0.5) * 400, vy: (Math.random() - 0.8) * 400, t: 0.6, c, monde: false });
  }

  function mettreAJour(dt) {
    M.etendre(monde, j.x + 2 * W);
    for (const k in vertesAttente) { appliquerVertesAttente(); break; }
    if (mode === "solo" && Math.random() < 0.6 * dt) M.nettoyer(monde, j.x - 2000);
    if (slowmoCompte > 0) { // compte à rebours avant le SLOW-MO
      const avant = Math.ceil(slowmoCompte); slowmoCompte -= dt;
      if (Math.ceil(slowmoCompte) !== avant && slowmoCompte > 0) eclat(X_CUBE + U / 2, j.y - 20, "#9dff5c", 6);
      if (slowmoCompte <= 0) {
        slowmoCompte = 0;
        if (j.bouclier) { j.bouclier = false; eclat(X_CUBE + U / 2, j.y + U / 2, "#3dff7a", 16); } // le bouclier protège au moment où ça commence
        else { slowmo = 6; eclat(X_CUBE + U / 2, j.y + U / 2, "#9dff5c", 20); secousse = 0.2; }
      }
    }
    if (slowmo > 0) slowmo -= dt; // SLOW-MO : tout mon jeu tourne à vitesse ×0,5
    if (monLaser && (monLaser.t += dt) >= LASER_CHARGE) { // fin de la charge : le rayon part de là où je suis
      const r = M.laser(j, monde, W - X_CUBE, monLaser.y);
      rayons.push({ x1: r.x1, x2: r.x2, y: r.y, t: 0.3 });
      evenement("laserTir", { x1: r.x1, x2: r.x2, y: r.y });
      monLaser = null;
    }
    const glisse = avancerGlissade(j, dt);
    const ev = glisse ? [] : M.etape(j, monde, slowmo > 0 ? dt / 2 : dt, appui || demande); demande = false;
    traiterVerte(j, ev, true);
    if (glisse && j.anim && j.anim.t > j.anim.attente && Math.random() < 48 * dt) // traînée de la fronde / étincelles du tiré
      particules.push({ x: X_CUBE + (j.anim.type === "fronde" ? 0 : U), y: j.y + Math.random() * U, vx: j.anim.type === "fronde" ? -260 : 200, vy: (Math.random() - 0.5) * 120, t: 0.35, c: "#ffe14d" });
    if (ev.includes("boite")) { donnerObjet(); eclat(X_CUBE + U / 2, j.y, "#ffe14d", 10); }
    if (ev.includes("bouclier")) eclat(X_CUBE + U / 2, j.y + U / 2, "#3dff7a", 16);
    if (ev.includes("casse")) eclat(X_CUBE + U, j.y + U / 2, "#ff8a1f", 10);
    if (ev.includes("glisse")) eclat(X_CUBE + U / 2, j.y + U, "#19f0ff", 12);
    if (ev.includes("choc")) { eclat(X_CUBE + U / 2, j.y + U / 2, "#ff2bd6", 12); secousse = 0.15; }
    if (ev.includes("bloque") && Math.random() < 9 * dt) eclat(X_CUBE + U, j.y + U / 2, "#19f0ff", 2);
    if (ev.includes("vitesse")) { eclat(X_CUBE + U / 2, j.y + U / 2, "#3dff7a", 14); secousse = 0.08; }
    if (ev.includes("recul")) { eclat(X_CUBE + U / 2, j.y + U / 2, "#ff2bd6", 16); secousse = 0.25; }
    if (ev.includes("lache")) eclat(X_CUBE + U / 2, j.y + U / 2, "#ffe14d", 12);
    if (ev.includes("rebond")) eclat(X_CUBE + U, j.y + U / 2, "#3dff7a", 8);
    if (ev.includes("bulle-prise")) eclat(X_CUBE + U / 2, j.y + U / 2, "#19f0ff", 10);
    if (ev.includes("bulle")) eclat(X_CUBE + U / 2, j.y + U, "#19f0ff", 8);
    if (ev.includes("portail")) { eclat(X_CUBE + U / 2, j.y + U / 2, "#ffe14d", 14); secousse = 0.1; }
    if (ev.includes("porte")) eclat(X_CUBE + U, j.y, "#3dff7a", 12);
    if (ev.includes("chute")) { eclat(X_CUBE + U / 2, j.y + U / 2, COULEURS[maCouleur], 20); secousse = 0.25; }
    // vaisseau : petits jets de carrés derrière (plus nombreux quand on monte), comme le cube qui glisse au sol
    if (ev.includes("atterrit")) eclat(X_CUBE + U / 2, j.y + U / 2, "#ff8a1f", 18);
    if ((j.mode === "vaisseau" || j.fusee !== 0) && Math.random() < (j.fusee !== 0 ? 1 : appui ? 0.9 : 0.35) * 60 * dt) particules.push({ x: X_CUBE - 2, y: j.y + U / 2 - 2 + (Math.random() - 0.5) * 8, vx: -170 - Math.random() * 60, vy: (Math.random() - 0.5) * 50 + (appui ? 40 : -20) * j.grav, t: 0.3, c: j.boost > 0 || j.fusee !== 0 ? "#ff8a1f" : j.mini > 0 ? "#ffe14d" : COULEURS[maCouleur] });
    if (j.sol && Math.random() < 36 * dt) particules.push({ x: X_CUBE, y: j.grav < 0 ? j.y : j.y + U - 2, vx: -150, vy: -Math.random() * 60, t: 0.3, c: j.boost > 0 ? "#ff8a1f" : j.mini > 0 ? "#ffe14d" : COULEURS[maCouleur] });
    temps = (performance.now() - depart) / 1000;
    if (monde.tourL) { // passage de la ligne d'un tour
      const k = Math.min(tours, Math.max(0, Math.floor((j.x - (monde.tourD || 0)) / monde.tourL)));
      if (k > tourCourant) {
        tempsTours.push(temps - debutTour); debutTour = temps; tourCourant = k;
        const mt = Math.min(...tempsTours);
        annonce = { txt: "TOUR " + k + " : " + tempsTours[k - 1].toFixed(1) + " s" + (k > 1 && tempsTours[k - 1] === mt ? " · RECORD" : ""), t: 2.2 };
        eclat(X_CUBE + U / 2, j.y + U / 2, "#ffffff", 14);
      }
    }
    if (mode === "course") {
      if (ev.includes("fini")) arriver();
      publierPosition();
    } else {
      Salle.publier(score(), "jeu");
      if (ev.includes("fini")) finSolo();
    }
  }

  function finSolo() {
    etat = "arrive";
    if (coupe) { // COUPE en solo : 3 contre-la-montre, on additionne les temps
      coupe.temps = (coupe.temps || 0) + temps;
      if (coupe.n < 3) menu("COURSE " + coupe.n + " / 3", temps.toFixed(1) + " s\nTotal : " + coupe.temps.toFixed(1) + " s",
        [["COURSE SUIVANTE", () => { coupe.n++; nouvellePartie(); }], ["MENU", accueil]]);
      else menu("COUPE TERMINÉE", "Temps total : " + coupe.temps.toFixed(1) + " s",
        [["REJOUER LA COUPE", () => demarrer("solo", true)], ["MENU", accueil]]);
      return;
    }
    const pts = pointsSolo(temps);
    Salle.publier(pts, "fini");
    Scores.enregistrer(JEU, pts, Salle.pseudo()).catch(() => {});
    menu("ARRIVÉE", temps.toFixed(1) + " s · " + pts + (tours > 1 ? "\n" + tempsTours.map((t, i) => "Tour " + (i + 1) + " : " + t.toFixed(1) + " s").join("\n") : ""), [["REJOUER", () => demarrer("solo", false)], ["MENU", accueil]]);
  }

  // ---------- Course (réseau) ----------
  const session = Reseau.session.lire();
  const MOI = () => (session ? session.id : "moi"); // mon identifiant (aussi hors lobby, contre les bots)
  let base = null, presents = [], courseVue = 0, premiereLecture = true, dernierePos = 0;

  function demarrerReseau() {
    if (!session) return;
    base = Reseau.base().ref("games/" + session.code + "X/dash");
    const moi = base.child("ici/" + session.id);
    moi.set({ nom: Salle.pseudo() }).then(() => moi.onDisconnect().remove()).catch(() => {});
    base.child("ici").on("value", (s) => {
      presents = Object.entries(s.val() || {}).map(([id, v]) => ({ id, nom: v.nom })).sort((a, b) => (a.id < b.id ? -1 : 1));
      maCouleur = Math.max(0, presents.findIndex((p) => p.id === session.id)) % COULEURS.length;
      if (etat === "menu" && ecranMenu === "accueil") accueil();
    });
    base.child("course").on("value", (s) => {
      const c = Reseau.dec(s.val());
      if (premiereLecture) { premiereLecture = false; courseVue = c ? c.id : 0; return; } // on ne rejoint pas une course déjà finie
      if (c && c.id !== courseVue) { courseVue = c.id; jeuType = "multi"; if (c.podium) afficherPodium(c.coupe.total); else commencerCourse(c); }
    });
    base.child("joueurs").on("value", (s) => {
      if (jeuType === "bots") return; // contre les bots : les « autres » sont les bots
      autres = {};
      Object.entries(s.val() || {}).forEach(([id, v]) => { const d = Reseau.dec(v); if (d && course && d.course === course.id && id !== session.id) autres[id] = d; });
      if (etat === "arrive") afficherResultats();
    });
    base.child("evts").on("child_added", (s) => { const e = Reseau.dec(s.val()); if (e) recevoirEvenement(e); });
  }

  function lancerCourse(cp) {
    if (!base) return;
    const c = { id: Date.now(), graine: (Math.random() * 2 ** 31) | 0, longueur: LONGUEUR_COURSE, tours, coupe: cp || null };
    base.child("joueurs").remove().catch(() => {});
    base.child("evts").remove().catch(() => {});
    base.child("course").set(Reseau.enc(c)).catch(() => {});
  }

  function commencerCourse(c) {
    course = c; mode = "course"; coupe = c.coupe || null; tours = c.tours || 1;
    if (jeuType !== "bots") { bots = []; arreterOuvrier(); }
    monde = nouveauMonde(c.graine, tours, true);
    j = M.nouveauJoueur(); initTours();
    sac = []; particules = []; slowmo = 0; slowmoCompte = 0; slowmoPris = 0; vertesAttente = {}; charges = []; monLaser = null; rayons = []; liens = []; chaines = []; autres = {}; temps = 0;
    majBoutonObjet();
    if (jeuType === "bots") creerBots();
    etat = "compte"; compte = 3;
    $("#overlay").hidden = true;
  }

  function publierPosition(force) {
    if (!base || !course || jeuType !== "multi") return;
    const t = performance.now();
    if (!force && t - dernierePos < 100) return;
    dernierePos = t;
    base.child("joueurs/" + session.id).set(Reseau.enc({
      course: course.id, nom: Salle.pseudo(), c: maCouleur, d: Math.round(j.x), y: Math.round(j.y), r: +j.rot.toFixed(2),
      e: etat, tps: etat === "arrive" ? +temps.toFixed(2) : null, mt: tempsTours.length ? +Math.min(...tempsTours).toFixed(2) : null, st: j.stun > 0 ? 1 : 0, b: j.bouclier ? 1 : 0, bo: j.boost > 0 ? 1 : 0, pe: j.petit > 0 ? 1 : 0, sm: slowmo > 0 ? +slowmo.toFixed(1) : 0, smc: slowmoCompte > 0 ? Math.ceil(slowmoCompte) : 0,
    })).catch(() => {});
    Salle.publier(Math.floor(j.x / U), etat === "arrive" ? "fini" : "jeu");
  }

  function evenement(type, donnees) {
    if (mode === "course" && jeuType === "bots") { diffuser(Object.assign({ course: course.id, de: MOI(), type }, donnees)); return; }
    if (mode !== "course" || !base) {
      // en solo, seul le laser sert (il a déjà détruit les obstacles)
      return;
    }
    base.child("evts").push(Reseau.enc(Object.assign({ course: course.id, de: session.id, type }, donnees))).catch(() => {});
  }

  function recevoirEvenement(e) {
    if (!course || e.course !== course.id || !j) return;
    if (e.type === "flaque") {
      const y = M.solSous(monde, e.d + U);
      const id = "f" + e.d + e.de;
      if (y != null) monde.flaques.push({ id, x: e.d, y });
      // le poseur ne glisse jamais sur sa propre flaque
      if (e.de === MOI()) j.flaques.push(id);
      if (ouvrier && y != null) ouvrier.postMessage({ type: "flaque", f: { id, x: e.d, y } });
      bots.forEach((b) => { if (b.id === e.de) b.j.flaques.push(id); });
      return;
    }
    if (e.de === MOI()) return;
    if (e.type === "ralentir") { if (j.bouclier) j.bouclier = false; else j.lent = 3; eclat(X_CUBE + U / 2, j.y, "#b388ff", 12); }
    if (e.type === "slowmoPris") slowmoPris++;
    if (e.type === "porteVerte") etatVerte(e.id, e.e);
    if (e.type === "laser") charges.push({ de: e.de, y: e.y, t: 0 }); // tout le monde voit le laser se charger
    if (e.type === "laserTir") {
      rayons.push({ x1: e.x1, x2: e.x2, y: e.y, t: 0.3 });
      charges = charges.filter((c) => c.de !== e.de);
      if (etat === "jeu" && dansRayon(j, e)) { // seulement si je suis dans le faisceau
        if (j.bouclier) j.bouclier = false; else { j.stun = 1.2; j.v = 0; secousse = 0.2; }
        eclat(X_CUBE + U / 2, j.y + U / 2, "#ff2bd6", 16);
      }
    }
    if (e.type === "grappin") chaines.push({ de: e.de, cible: e.cible, t: 0, casse: e.cible === MOI() && j.bouclier }); // tout le monde voit la chaîne
    if (e.type === "grappin" && e.cible === MOI() && etat === "jeu") {
      if (j.bouclier) { j.bouclier = false; eclat(X_CUBE + U / 2, j.y + U / 2, "#3dff7a", 16); return; }
      // ramené en arrière de n blocs (le même nombre que le lanceur avance), puis ralenti
      lancerGlissade(j, -(e.n || 0) * U, "tire"); secousse = 0.35;
    }
    if (e.type === "retrecir" && etat === "jeu") {
      if (j.bouclier) { j.bouclier = false; eclat(X_CUBE + U / 2, j.y + U / 2, "#3dff7a", 16); }
      else { j.petit = 3; eclat(X_CUBE + U / 2, j.y + U / 2, "#7dfcff", 16); }
    }
    if (e.type === "slowmo" && e.cible === MOI() && etat === "jeu" && slowmo <= 0 && slowmoCompte <= 0) slowmoCompte = 3; // 3… 2… 1… puis 6 s
  }

  function arriver() {
    etat = "arrive";
    publierPosition(true);
    afficherResultats();
  }

  function classement() {
    const tous = Object.entries(autres).map(([id, d]) => ({ id, nom: d.nom, c: d.c, d: d.d, tps: d.tps, mt: d.mt }));
    if (j && course) tous.push({ id: MOI(), nom: Salle.pseudo(), c: maCouleur, d: j.x, tps: etat === "arrive" ? temps : null, mt: tempsTours.length ? Math.min(...tempsTours) : null });
    return tous.sort((a, b) => (a.tps != null && b.tps != null ? a.tps - b.tps : a.tps != null ? -1 : b.tps != null ? 1 : b.d - a.d));
  }

  const BAREME = [10, 8, 6, 5, 4, 3, 2, 1];
  // ajoute au total de la coupe les points de la course qui vient de se jouer
  function cumuler(total, cl) {
    const t = JSON.parse(JSON.stringify(total || {}));
    const tpsMax = Math.max(0, ...cl.filter((p) => p.tps != null).map((p) => p.tps));
    cl.forEach((p, i) => {
      const e = t[p.id] || (t[p.id] = { nom: p.nom, c: p.c, pts: 0, tps: 0 });
      e.pts += BAREME[i] || 0; e.nom = p.nom; e.c = p.c;
      e.tps += p.tps != null ? p.tps : tpsMax + 30; // pas arrivé : pénalité
    });
    return t;
  }
  const rangCoupe = (t) => Object.entries(t).map(([id, e]) => Object.assign({ id }, e)).sort((a, b) => b.pts - a.pts || a.tps - b.tps);

  function afficherResultats() {
    const cl = classement();
    const lignes = cl.map((p, i) => `${i + 1}. ${p.nom}  ${p.tps != null ? p.tps.toFixed(1) + " s" : Math.floor((p.d / (course.longueur * U)) * 100) + " %"}` + (tours > 1 && p.mt != null ? `  (tour ${p.mt.toFixed(1)})` : "") + (coupe ? `  +${BAREME[i] || 0}` : ""));
    const premier = cl[0];
    const chef = jeuType === "bots" || (Coop.role === "hote" && base); // qui décide de la suite
    let titre = premier && premier.id === MOI() ? "VICTOIRE !" : "ARRIVÉE", boutons;
    if (coupe) {
      titre = "COURSE " + coupe.n + " / 3 · " + titre;
      const tot = rangCoupe(cumuler(coupe.total, cl));
      lignes.push("", "COUPE :", ...tot.map((e, i) => `${i + 1}. ${e.nom}  ${e.pts} pts`));
      boutons = chef ? [[coupe.n < 3 ? "COURSE SUIVANTE" : "PODIUM", suiteCoupe], ["MENU", accueil]] : [["MENU", accueil]];
      if (!chef) lignes.push("", "En attente de l'hôte…");
    } else boutons = chef ? [["REJOUER", () => demarrer(jeuType, false)], ["MENU", accueil]] : [["MENU", accueil]];
    menu(titre, lignes.join("\n"), boutons);
  }

  // course suivante de la coupe, ou podium après la 3e
  function suiteCoupe() {
    const total = cumuler(coupe.total, classement());
    const fin = coupe.n >= 3;
    if (jeuType === "bots") {
      if (fin) afficherPodium(total);
      else commencerCourse({ id: Date.now(), graine: (Math.random() * 2 ** 31) | 0, longueur: LONGUEUR_COURSE, tours, coupe: { n: coupe.n + 1, total } });
    } else if (base) {
      if (fin) base.child("course").set(Reseau.enc({ id: Date.now(), podium: true, coupe: { total } })).catch(() => {});
      else lancerCourse({ n: coupe.n + 1, total });
    }
  }

  // podium de fin de coupe : marches 2 · 1 · 3, puis le reste du classement
  function afficherPodium(total) {
    etat = "menu"; bots = []; autres = {};
    const r = rangCoupe(total);
    const pod = document.createElement("div"); pod.className = "podium";
    [[1, 70], [0, 100], [2, 45]].forEach(([i, h]) => {
      const e = r[i], col = document.createElement("div"); col.className = "marche";
      if (e) {
        const cube = document.createElement("div"); cube.className = "cube"; cube.style.setProperty("--c", COULEURS[(e.c || 0) % COULEURS.length]);
        const nom = document.createElement("div"); nom.className = "nom"; nom.textContent = e.nom;
        const pts = document.createElement("div"); pts.className = "pts"; pts.textContent = e.pts + " pts";
        col.append(nom, cube);
        const bloc = document.createElement("div"); bloc.className = "bloc"; bloc.style.height = h + "px"; bloc.textContent = i + 1; bloc.append(pts);
        col.append(bloc);
      }
      pod.append(col);
    });
    const reste = r.slice(3).map((e, i) => `${i + 4}. ${e.nom}  ${e.pts} pts`).join("\n");
    const chef = jeuType === "bots" || (Coop.role === "hote" && base);
    const moi = r.findIndex((e) => e.id === MOI());
    menu(moi === 0 ? "TU GAGNES LA COUPE !" : "PODIUM", reste,
      chef ? [["REJOUER LA COUPE", () => demarrer(jeuType, true)], ["MENU", accueil]] : [["MENU", accueil]], pod);
  }

  // ---------- Menus ----------
  // accueil : SOLO · MULTI · BOTS ; puis (bots) le niveau ; puis COURSE ou COUPE
  let menuCle = "", boutonsCle = "", ecranMenu = "accueil";
  const nav = (f) => { if (window.Navigation) Navigation.precedent(f); }; // ◀ en haut à gauche : écran précédent
  function menu(titre, texte, boutons, noeud) {
    const cle = titre + texte + JSON.stringify((boutons || []).map((b) => [b[0], !!b[2]])) + !!noeud;
    if (cle === menuCle && !$("#overlay").hidden) return;
    menuCle = cle;
    $("#ov-titre").textContent = titre;
    $("#ov-texte").textContent = texte || "";
    const anc = $("#ov-podium"); if (anc) anc.remove();
    if (noeud) { noeud.id = "ov-podium"; $("#ov-texte").before(noeud); }
    // les boutons ne sont recréés que s'ils changent (sinon un clic pendant la mise à jour des résultats serait perdu)
    const cleB = titre + JSON.stringify((boutons || []).map((b) => [b[0], !!b[2]]));
    if (cleB !== boutonsCle) {
      boutonsCle = cleB;
      $("#ov-boutons").replaceChildren(...(boutons || []).map(([l, f, off]) => {
        const b = document.createElement("button");
        b.className = "bouton"; b.textContent = l; b.disabled = !!off;
        b.addEventListener("click", f);
        return b;
      }));
    }
    $("#overlay").hidden = false;
  }
  function accueil() {
    etat = "menu"; ecranMenu = "accueil"; bots = []; arreterOuvrier(); nav(null); // ◀ : sortir du jeu
    const hote = Coop.role === "hote" && base, n = presents.length;
    const boutons = [["SOLO", () => choixFormat("solo")]];
    if (hote) boutons.push(["MULTI · " + n, () => choixFormat("multi"), n < 2]);
    boutons.push(["BOTS", choixNiveau]);
    menu("NÉON DASH", base && !hote ? "Multi : l'hôte lance la partie" : "", boutons);
  }
  function choixNiveau() {
    ecranMenu = "niveau"; nav(accueil);
    menu("NIVEAU DES BOTS", "", [["FACILE", () => { niveau = "facile"; choixFormat("bots"); }], ["MOYEN", () => { niveau = "moyen"; choixFormat("bots"); }],
      ["DIFFICILE", () => { niveau = "difficile"; choixFormat("bots"); }]]);
  }
  function choixFormat(t) {
    ecranMenu = "format"; nav(t === "bots" ? choixNiveau : accueil);
    menu(t === "solo" ? "SOLO" : t === "multi" ? "MULTI" : "BOTS · " + niveau.toUpperCase(), "",
      [["COURSE", () => choixTours(t, false)], ["COUPE", () => choixTours(t, true)]]);
  }
  function choixTours(t, estCoupe) {
    ecranMenu = "tours"; nav(() => choixFormat(t));
    menu(estCoupe ? "COUPE" : "COURSE", "",
      [["1 TOUR", () => demarrer(t, estCoupe, 1)], ["2 TOURS", () => demarrer(t, estCoupe, 2)], ["3 TOURS", () => demarrer(t, estCoupe, 3)]]);
  }
  function demarrer(t, estCoupe, n) {
    jeuType = t; ecranMenu = ""; if (n) tours = n;
    nav(t === "multi" ? null : accueil); // en course : ◀ ramène au menu du jeu (en multi : comme avant, au lobby)
    if (t === "solo") { coupe = estCoupe ? { n: 1, temps: 0 } : null; nouvellePartie(); return; }
    const cp = estCoupe ? { n: 1, total: {} } : null;
    if (t === "multi") { lancerCourse(cp); return; }
    commencerCourse({ id: Date.now(), graine: (Math.random() * 2 ** 31) | 0, longueur: LONGUEUR_COURSE, tours, coupe: cp });
  }

  // ---------- Dessin ----------
  function teinte() { return `hsl(${(280 + (j ? j.x : 0) / 40) % 360}, 80%, 8%)`; }
  const versEcran = (x) => x - (j ? j.x : 0) + X_CUBE;

  // HALOS PRÉCALCULÉS : chaque élément lumineux est dessiné UNE fois (avec son halo) dans une petite image,
  // puis simplement recopié à chaque image : même rendu, beaucoup moins de calcul (surtout sur téléphone)
  const SPRITES = new Map();
  // barre lumineuse (bord néon) : lueur précalculée une fois, puis étirée — au lieu d'un flou recalculé à chaque image
  function barre(x, y, w, h, c) {
    if (w <= 0 || h <= 0) return;
    if (w >= h) { const e = Math.max(1, Math.round(h)), sp = sprite("barreH" + c + e, 64, e, 8, (k) => { k.fillStyle = c; k.shadowColor = c; k.shadowBlur = 8; k.fillRect(-40, 0, 144, e); });
      ctx.drawImage(sp, sp.p, 0, 64, sp.height, x, y - sp.p, w, sp.height); }
    else { const e = Math.max(1, Math.round(w)), sp = sprite("barreV" + c + e, e, 64, 8, (k) => { k.fillStyle = c; k.shadowColor = c; k.shadowBlur = 8; k.fillRect(0, -40, e, 144); });
      ctx.drawImage(sp, 0, sp.p, sp.width, 64, x - sp.p, y, sp.width, h); }
  }
  // bords verticaux d'un sol : seulement s'il y a une marche ou un trou (calculé une fois par sol)
  function bordsSol(r) {
    if (!r._bords) { const meme = (o) => o !== r && o.type === "sol" && !!o.haut === !!r.haut && (r.haut ? o.y + o.h === r.y + r.h : o.y === r.y);
      r._bords = [!monde.rects.some((o) => meme(o) && Math.abs(o.x + o.w - r.x) < 1), !monde.rects.some((o) => meme(o) && Math.abs(o.x - (r.x + r.w)) < 1)]; }
    return r._bords;
  }
  function sprite(cle, w, h, flou, dessin) {
    let c = SPRITES.get(cle);
    if (!c) {
      if (SPRITES.size > 600) SPRITES.clear();
      const p = Math.ceil(flou * 1.6) + 2;
      c = document.createElement("canvas"); c.width = Math.ceil(w + 2 * p); c.height = Math.ceil(h + 2 * p); c.p = p;
      const x = c.getContext("2d"); x.translate(p, p); dessin(x);
      SPRITES.set(cle, c);
    }
    return c;
  }
  function dessinerCube(x, y, rot, couleur, alpha, echelle) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x + U / 2, y + U / 2 + (echelle ? (U / 2) * (1 - echelle) : 0)); ctx.rotate(rot); if (echelle) ctx.scale(echelle, echelle);
    const sp = sprite("cube" + couleur, U, U, 16, (c) => {
      c.fillStyle = couleur; c.shadowColor = couleur; c.shadowBlur = 16;
      c.fillRect(0, 0, U, U); c.shadowBlur = 0;
      c.fillStyle = "#05010f"; c.fillRect(4, 4, U - 8, U - 8);
      c.fillStyle = couleur; c.fillRect(8, 8, U - 16, U - 16);
      c.fillStyle = "#ffe14d"; c.fillRect(U / 2 - 3, U / 2 - 3, 6, 6);
    });
    ctx.drawImage(sp, -U / 2 - sp.p, -U / 2 - sp.p);
    ctx.restore();
  }

  // le vaisseau : un triangle néon pointé vers l'avant, avec une flamme quand on monte
  function dessinerVaisseau(x, y, rot, couleur, alpha, monte, echelle) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x + U / 2, y + U / 2); ctx.rotate(rot); if (echelle) ctx.scale(echelle, echelle);
    const sp = sprite("vaisseau" + couleur, U + 4, U, 16, (c) => {
      c.translate(U / 2, U / 2);
      c.fillStyle = couleur; c.shadowColor = couleur; c.shadowBlur = 16;
      c.beginPath(); c.moveTo(U / 2 + 4, 0); c.lineTo(-U / 2, -U / 2 + 2); c.lineTo(-U / 2, U / 2 - 2); c.closePath(); c.fill(); c.shadowBlur = 0;
      c.fillStyle = "#05010f"; c.beginPath(); c.moveTo(U / 2 - 6, 0); c.lineTo(-U / 2 + 4, -U / 2 + 9); c.lineTo(-U / 2 + 4, U / 2 - 9); c.closePath(); c.fill();
      c.fillStyle = "#ffe14d"; c.fillRect(-4, -3, 6, 6);
    });
    ctx.drawImage(sp, -U / 2 - sp.p, -U / 2 - sp.p);
    ctx.restore();
  }

  function dessinerScie(x, y, r, angle) {
    const sp = sprite("scie" + r, 2 * r + 12, 2 * r + 12, 14, (c) => {
      const m = r + 6;
      c.fillStyle = "#ff2bd6"; c.shadowColor = "#ff2bd6"; c.shadowBlur = 14;
      c.beginPath();
      for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2, rr = k % 2 ? r : r + 6; c.lineTo(m + Math.cos(a) * rr, m + Math.sin(a) * rr); }
      c.closePath(); c.fill(); c.shadowBlur = 0;
      c.fillStyle = "#05010f"; c.beginPath(); c.arc(m, m, r - 6, 0, Math.PI * 2); c.fill();
    });
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.drawImage(sp, -sp.width / 2, -sp.height / 2); ctx.restore();
  }
  // indication SLOW-MO au-dessus d'un cube : icône chrono + chiffre du compte à rebours, puis barre qui se vide
  function indicSlowmo(X, y, compte, reste) {
    if (!compte && !(reste > 0)) return;
    if (compte && ((performance.now() / 150) | 0) % 2 === 0) return; // clignote pendant le compte à rebours
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(icone("slowmo"), X + U / 2 - 10, y - 30, 20, 20);
    if (compte) texte(String(compte), X + U / 2 + 18, y - 20, 10, "#9dff5c", "left");
    else { ctx.fillStyle = "#2f6b00"; ctx.fillRect(X - 2, y - 7, U + 4, 4); ctx.fillStyle = "#9dff5c"; ctx.fillRect(X - 2, y - 7, (U + 4) * Math.min(1, reste / 6), 4); }
  }
  // texte néon : dessiné lettre par lettre avec une image précalculée par lettre (police à chasse fixe) ; un texte qui change
  // à chaque image (chrono, distance) ne crée plus de nouvelle image à chaque fois (c'était une cause de saccades)
  const chasse = {};
  const ecrits = {}; function ecrire(sel, t) { if (ecrits[sel] !== t) { ecrits[sel] = t; $(sel).textContent = t; } }
  function texte(t, x, y, taille, c, align) {
    t = String(t);
    const police = taille + "px 'Press Start 2P', monospace";
    const cw = chasse[taille] || (ctx.font = police, (chasse[taille] = ctx.measureText("0").width));
    const w = t.length * cw + 2;
    let x0 = align === "left" ? x : align === "right" ? x - w : x - w / 2;
    for (const ch of t) {
      if (ch !== " ") { const sp = sprite("l" + ch + "|" + taille + c, Math.ceil(cw) + 2, taille + 4, 8, (k) => {
          k.font = police; k.textAlign = "left"; k.textBaseline = "middle";
          k.fillStyle = c; k.shadowColor = c; k.shadowBlur = 8; k.fillText(ch, 1, (taille + 4) / 2);
        });
        ctx.drawImage(sp, x0 - sp.p, y - (taille + 4) / 2 - sp.p); }
      x0 += cw;
    }
  }

  function dessiner(t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (secousse > 0) ctx.translate((Math.random() - 0.5) * 8 * secousse / 0.3, (Math.random() - 0.5) * 8 * secousse / 0.3);
    ctx.fillStyle = teinte(); ctx.fillRect(-10, -10, W + 20, H + 20);
    ctx.fillStyle = "rgba(255, 43, 214, 0.12)";
    const gx = ((j ? j.x : 0) * 0.3) % 60;
    for (let x = -gx; x < W; x += 60) ctx.fillRect(x, 0, 1, H);
    for (let y = 0; y < H; y += 60) ctx.fillRect(0, y, W, 1);
    if (!monde) return;
    const vx1 = j.x - X_CUBE - 60, vx2 = j.x - X_CUBE + W + 60;
    const visible = (o) => o.x + (o.w || U) > vx1 && o.x < vx2;

    // scies à moitié dans le sol (set 9) : dessinées AVANT le sol, qui cache la partie enfoncée
    monde.scies.forEach((o) => {
      if (!o.sous || o.detruit || !visible(o)) return;
      dessinerScie(versEcran(M.xScie(o, M.tPiege(o, j))), M.yScie(o, M.tPiege(o, j)), o.r, j.t * 6);
    });
    // sols, blocs, plafonds
    monde.rects.forEach((r) => {
      if (r.detruit || !visible(r)) return;
      const X = versEcran(r.x);
      if (r.type === "sol" && r.haut) { // sol retourné (partie à l'envers)
        const b = r.y + r.h, h0 = r.borne ? r.y : 0; // borne : morceau de sol qui ne va pas jusqu'au bord de l'écran
        ctx.fillStyle = "#05010f"; ctx.fillRect(X, h0, r.w, b - h0);
        ctx.fillStyle = "rgba(255, 225, 77, 0.12)";
        for (let x = Math.ceil(r.x / U) * U; x < r.x + r.w; x += U) ctx.fillRect(versEcran(x), 0, 1, b - 3);
        barre(X, b - 3, r.w, 3, "#ffe14d"); if (r.borne) barre(X, h0, r.w, 3, "#ffe14d");
        const [bg, bd] = bordsSol(r);
        if (bg) barre(X, h0, 2, b - h0, "#ffe14d");
        if (bd) barre(X + r.w - 2, h0, 2, b - h0, "#ffe14d");
      } else if (r.type === "sol") {
        const hb = r.borne ? r.h : H - r.y; // borne : escalier posé au-dessus d'un tunnel (set 16)
        ctx.fillStyle = "#05010f"; ctx.fillRect(X, r.y, r.w, hb);
        ctx.fillStyle = "rgba(25, 240, 255, 0.12)";
        for (let x = Math.ceil(r.x / U) * U; x < r.x + r.w; x += U) ctx.fillRect(versEcran(x), r.y + 3, 1, hb - 3);
        barre(X, r.y, r.w, 3, "#19f0ff"); if (r.borne) barre(X, r.y + hb - 3, r.w, 3, "#19f0ff");
        // bords verticaux seulement s'il y a une marche ou un trou (pas entre deux sols au même niveau)
        const [bg, bd] = bordsSol(r);
        if (bg) barre(X, r.y, 2, hb, "#19f0ff");
        if (bd) barre(X + r.w - 2, r.y, 2, hb, "#19f0ff");
      } else if (r.type === "plafond") {
        ctx.fillStyle = "#0c0424"; ctx.fillRect(X, 0, r.w, r.y + r.h);
        const cs = r.suspendu ? "#19f0ff" : "#ff2bd6"; // piliers suspendus des sets : bleu
        barre(X, r.y + r.h - 3, r.w, 3, cs);
      } else if (r.type === "rebond") {
        ctx.fillStyle = "#0c0424"; ctx.fillRect(X, r.y, r.w, r.h);
        barre(X, r.y, r.w, 2, "#3dff7a"); barre(X, r.y + r.h - 2, r.w, 2, "#3dff7a"); barre(X, r.y, 2, r.h, "#3dff7a"); barre(X + r.w - 2, r.y, 2, r.h, "#3dff7a");
        ctx.fillStyle = "#3dff7a";
        for (let y = r.y + r.h - 22; y > r.y; y -= 24) { ctx.beginPath(); ctx.moveTo(X + 4, y + 10); ctx.lineTo(X + 10, y); ctx.lineTo(X + 16, y + 10); ctx.lineTo(X + 13, y + 10); ctx.lineTo(X + 10, y + 5); ctx.lineTo(X + 7, y + 10); ctx.fill(); }
      } else if (r.traverse) { // plateforme traversable par le bas : dessus lumineux, dessous en pointillés
        if (r.inv) { ctx.save(); ctx.translate(0, 2 * r.y + r.h); ctx.scale(1, -1); } // retournée (à l'envers)
        ctx.fillStyle = "rgba(61,123,255,0.08)"; ctx.fillRect(X, r.y, r.w, r.h);
        barre(X, r.y, r.w, 3, "#3d7bff");
        ctx.strokeStyle = "rgba(61,123,255,0.6)"; ctx.lineWidth = 1; ctx.setLineDash([4, 5]);
        ctx.beginPath(); ctx.moveTo(X, r.y + r.h); ctx.lineTo(X + r.w, r.y + r.h); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = "rgba(61,123,255,0.5)";
        for (let x = X + 10; x < X + r.w - 6; x += 24) { ctx.beginPath(); ctx.moveTo(x - 4, r.y + r.h - 2); ctx.lineTo(x, r.y + 6); ctx.lineTo(x + 4, r.y + r.h - 2); ctx.fill(); }
        if (r.inv) ctx.restore();
      } else {
        const w = Math.round(r.w), h = Math.round(r.h);
        if (w * h > 60000) { // grand (sol) : fond + 4 bords lumineux précalculés, étirés
          ctx.fillStyle = "#0c0424"; ctx.fillRect(X, r.y, r.w, r.h);
          const hz = sprite("bordH", 64, 2, 8, (c) => { c.fillStyle = "#19f0ff"; c.shadowColor = "#19f0ff"; c.shadowBlur = 8; c.fillRect(-40, 0, 144, 2); });
          const vt = sprite("bordV", 2, 64, 8, (c) => { c.fillStyle = "#19f0ff"; c.shadowColor = "#19f0ff"; c.shadowBlur = 8; c.fillRect(0, -40, 2, 144); });
          ctx.drawImage(hz, hz.p, 0, 64, hz.height, X + 1, r.y + 1 - hz.p, r.w - 2, hz.height);
          ctx.drawImage(hz, hz.p, 0, 64, hz.height, X + 1, r.y + r.h - 3 - hz.p, r.w - 2, hz.height);
          ctx.drawImage(vt, 0, vt.p, vt.width, 64, X + 1 - vt.p, r.y + 1, vt.width, r.h - 2);
          ctx.drawImage(vt, 0, vt.p, vt.width, 64, X + r.w - 3 - vt.p, r.y + 1, vt.width, r.h - 2);
          ctx.fillStyle = "rgba(25,240,255,0.25)";
          for (let x = 0; x < r.w; x += U) ctx.fillRect(X + x + 8, r.y + 8, U - 16, r.h - 16);
        } else {
          const sp = sprite("bloc" + w + "x" + h, w, h, 8, (c) => {
            c.fillStyle = "#0c0424"; c.fillRect(0, 0, w, h);
            c.strokeStyle = "#19f0ff"; c.lineWidth = 2; c.shadowColor = "#19f0ff"; c.shadowBlur = 8;
            c.strokeRect(1, 1, w - 2, h - 2); c.shadowBlur = 0;
            c.fillStyle = "rgba(25,240,255,0.25)";
            for (let x = 0; x < w; x += U) c.fillRect(x + 8, 8, U - 16, h - 16);
          });
          ctx.drawImage(sp, X - sp.p, r.y - sp.p);
        }
      }
    });
    // piques
    monde.piques.forEach((p) => {
      if (p.detruit || p.cache || !visible(p)) return;
      let dy = 0; // stalactite qui vient de tomber : elle descend du plafond en 0,3 s puis reste plantée
      if (p.plante) { const k = Math.min(1, (performance.now() - p.tT) / 300); if (k < 1) dy = (1 - k) * (p.y - p.yH - U); }
      const X = versEcran(p.x), s = p.bas ? 1 : -1, b = p.bas ? 0 : U; // b : hauteur de la base dans la petite image
      const sp = sprite("pique" + s, U, U, 10, (c) => {
        c.fillStyle = "#ff2bd6"; c.shadowColor = "#ff2bd6"; c.shadowBlur = 10;
        c.beginPath(); c.moveTo(0, b); c.lineTo(U / 2, b + s * U); c.lineTo(U, b); c.closePath(); c.fill();
        c.shadowBlur = 0; c.fillStyle = "#05010f";
        c.beginPath(); c.moveTo(8, b); c.lineTo(U / 2, b + s * (U - 14)); c.lineTo(U - 8, b); c.closePath(); c.fill();
      });
      ctx.drawImage(sp, X - sp.p, p.y - dy - b - sp.p);
    });
    monde.tremplins.forEach((tr) => { const dess = () => {
      if (!visible(tr)) return;
      const sp = sprite("tremplin", U - 6, 6, 14, (c) => { c.fillStyle = "#ffe14d"; c.shadowColor = "#ffe14d"; c.shadowBlur = 14; c.fillRect(0, 0, U - 6, 6); });
      ctx.drawImage(sp, versEcran(tr.x) + 3 - sp.p, tr.y - 6 - sp.p);
    }; if (tr.inv) { ctx.save(); ctx.translate(0, 2 * tr.y); ctx.scale(1, -1); dess(); ctx.restore(); } else dess(); });
    monde.anneaux.forEach((a) => {
      if (!visible(a)) return;
      const pris = j.anneaux.includes(a.id);
      ctx.strokeStyle = pris ? "rgba(255,225,77,0.3)" : "#ffe14d"; ctx.lineWidth = 3; ctx.shadowColor = "#ffe14d"; ctx.shadowBlur = pris ? 0 : 14;
      ctx.beginPath(); ctx.arc(versEcran(a.x), a.y, 11 + Math.sin(t / 120) * 2, 0, Math.PI * 2); ctx.stroke(); ctx.shadowBlur = 0;
    });
    monde.boites.forEach((b) => {
      if (!visible(b) || j.boites.includes(b.id)) return;
      const X = versEcran(b.x), Y = b.y + Math.sin(t / 200 + b.x) * 3;
      ctx.fillStyle = "#05010f"; ctx.fillRect(X - 11, Y - 11, 22, 22);
      ctx.strokeStyle = "#ffe14d"; ctx.lineWidth = 2; ctx.shadowColor = "#ffe14d"; ctx.shadowBlur = (t / 150) % 2 < 1 ? 14 : 5;
      ctx.strokeRect(X - 11, Y - 11, 22, 22); ctx.shadowBlur = 0;
      texte("?", X + 1, Y + 1, 12, "#ffe14d");
    });
    monde.flaques.forEach((f) => {
      if (!visible(f)) return;
      const X = versEcran(f.x);
      ctx.fillStyle = "rgba(255, 122, 176, 0.6)"; ctx.shadowColor = "#ff7ab0"; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.ellipse(X + U, f.y - 2, U, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    });
    // ---- pièges animés ----
    const tj = j.t;
    monde.tombants.forEach((o) => {
      if (o.detruit || !visible(o)) return;
      const y = M.yTombant(o, j), pret = j.trig[o.id] == null && o.x - j.x < 9 * U;
      const X = versEcran(o.x) + (pret ? Math.sin(t / 25) * 2 : 0);
      const w = Math.round(o.w || U), h = Math.round(o.h || U); // même dessin que les blocs (contour bleu), à sa vraie taille
      const sp = sprite("bloc" + w + "x" + h, w, h, 8, (c) => {
        c.fillStyle = "#0c0424"; c.fillRect(0, 0, w, h);
        c.strokeStyle = "#19f0ff"; c.lineWidth = 2; c.shadowColor = "#19f0ff"; c.shadowBlur = 8;
        c.strokeRect(1, 1, w - 2, h - 2); c.shadowBlur = 0;
        c.fillStyle = "rgba(25,240,255,0.25)";
        for (let x = 0; x < w; x += U) c.fillRect(x + 8, 8, U - 16, h - 16);
      });
      ctx.drawImage(sp, X - sp.p, y - sp.p);
    });
    monde.mobiles.forEach((o) => {
      if (!visible(o)) return;
      if (o.rebond) { // mur à rebond qui monte et descend ou qui avance (set 16)
        const t = M.tPiege(o, j), X = versEcran(o.x + (o.vx ? Math.min(o.course, o.vx * t) : 0)), y = M.yMobile(o, t);
        ctx.fillStyle = "#0c0424"; ctx.fillRect(X, y, o.w, o.h);
        barre(X, y, o.w, 2, "#3dff7a"); barre(X, y + o.h - 2, o.w, 2, "#3dff7a"); barre(X, y, 2, o.h, "#3dff7a"); barre(X + o.w - 2, y, 2, o.h, "#3dff7a");
        ctx.fillStyle = "#3dff7a";
        for (let yy = y + o.h - 22; yy > y; yy -= 24) { ctx.beginPath(); ctx.moveTo(X + 4, yy + 10); ctx.lineTo(X + 10, yy); ctx.lineTo(X + 16, yy + 10); ctx.lineTo(X + 13, yy + 10); ctx.lineTo(X + 10, yy + 5); ctx.lineTo(X + 7, yy + 10); ctx.fill(); }
        return;
      }
      const X = versEcran(o.x), y = M.yMobile(o, M.tPiege(o, j));
      ctx.strokeStyle = "rgba(179,136,255,0.25)"; ctx.setLineDash([4, 6]); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(X + o.w / 2, o.yc - o.amp); ctx.lineTo(X + o.w / 2, o.yc + o.amp + o.h); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = "#b388ff"; ctx.shadowColor = "#b388ff"; ctx.shadowBlur = 12; ctx.fillRect(X, y, o.w, o.h); ctx.shadowBlur = 0;
      ctx.fillStyle = "#05010f"; for (let x = 6; x < o.w - 6; x += 12) ctx.fillRect(X + x, y + 4, 6, o.h - 8);
    });
    monde.fragiles.forEach((o) => { const dess = () => {
      if (!visible(o) || !M.creee(o, j)) return; // dalle qui se crée (set 16) : pas encore là
      const t0 = j.trig[o.id], tau = t0 == null ? 0 : tj - t0;
      let X = versEcran(o.x), y = o.y;
      if (t0 != null && tau <= 0.3) X += Math.sin(t / 15) * 1.5;
      if (t0 != null && tau > 0.3) { y += 0.5 * 2600 * (tau - 0.3) ** 2; if (y > H) return; ctx.globalAlpha = 0.6; }
      ctx.fillStyle = "#1a0f33"; ctx.fillRect(X + 1, y, o.w - 2, o.h);
      ctx.fillStyle = "#d8f9ff"; ctx.fillRect(X + 1, y, o.w - 2, 2);
      ctx.strokeStyle = "rgba(216,249,255,0.6)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(X + 8, y); ctx.lineTo(X + 14, y + o.h / 2); ctx.lineTo(X + 10, y + o.h); ctx.moveTo(X + 14, y + o.h / 2); ctx.lineTo(X + 22, y + 3); ctx.stroke();
      ctx.globalAlpha = 1;
    }; if (o.inv) { ctx.save(); ctx.translate(0, 2 * o.y + o.h); ctx.scale(1, -1); dess(); ctx.restore(); } else dess(); });
    monde.tapis.forEach((o) => { const dess = () => {
      if (!visible(o)) return;
      const X = versEcran(o.x), c = o.dir > 0 ? "#3dff7a" : "#ff3b3b", dec = ((t / 1000) * 60 * o.dir) % 20;
      ctx.fillStyle = c; ctx.shadowColor = c; ctx.shadowBlur = 8; ctx.fillRect(X, o.y, o.w, 3); ctx.shadowBlur = 0;
      ctx.save(); ctx.beginPath(); ctx.rect(X, o.y + 4, o.w, 10); ctx.clip();
      ctx.fillStyle = c;
      for (let x = -20 + dec; x < o.w + 20; x += 20) {
        const a = X + x;
        ctx.beginPath();
        if (o.dir > 0) { ctx.moveTo(a, o.y + 5); ctx.lineTo(a + 6, o.y + 9); ctx.lineTo(a, o.y + 13); }
        else { ctx.moveTo(a + 6, o.y + 5); ctx.lineTo(a, o.y + 9); ctx.lineTo(a + 6, o.y + 13); }
        ctx.fill();
      }
      ctx.restore();
    }; if (o.inv) { ctx.save(); ctx.translate(0, 2 * o.y); ctx.scale(1, -1); dess(); ctx.restore(); } else dess(); });
    monde.portails.forEach((o) => {
      if (!visible(o)) return;
      const X = versEcran(o.x), c = o.mode === "vaisseau" ? "#3dff7a" : o.mode === "cube" ? "#ff2bd6" : o.grav < 0 ? "#ffe14d" : "#19f0ff";
      ctx.fillStyle = c; ctx.shadowColor = c; ctx.shadowBlur = 18; ctx.globalAlpha = 0.35 + 0.25 * Math.sin(t / 100);
      ctx.fillRect(X - 6, o.haut, 12, o.bas - o.haut); ctx.globalAlpha = 1;
      ctx.fillRect(X - 1, o.haut, 2, o.bas - o.haut); ctx.shadowBlur = 0;
      texte(o.mode === "vaisseau" ? "▶" : o.mode === "cube" ? "■" : o.grav < 0 ? "▲" : "▼", X, (o.haut + o.bas) / 2, 12, c);
    });
    monde.lasers.forEach((o) => {
      if (o.detruit || !visible(o)) return;
      const X = versEcran(o.x), on = M.laserActif(o, tj), d = M.dyLaser(o, tj);
      if (d) o = Object.assign({}, o, { y1: o.y1 + d, y2: o.y2 + d }); // laser qui monte et descend
      // une porte = plusieurs segments sur le MÊME trait : pas d'embout entre deux segments collés
      const colle = (y) => !o.amp && monde.lasers.some((q) => q !== o && q.x === o.x && (Math.abs(q.y1 - y) < 1 || Math.abs(q.y2 - y) < 1));
      ctx.fillStyle = "#ff3b3b";
      if (!colle(o.y1)) ctx.fillRect(X - 3, o.y1 - 4, o.w + 6, 4);
      if (!colle(o.y2)) ctx.fillRect(X - 3, o.y2 - 2, o.w + 6, 4);
      if (!on && !o.toujours && (colle(o.y1) || colle(o.y2))) { // ouverture d'une porte : petits crochets aux bords
        ctx.fillStyle = "#ffe14d"; ctx.fillRect(X - 6, o.y1, o.w + 12, 2); ctx.fillRect(X - 6, o.y2 - 2, o.w + 12, 2);
      }
      if (on) {
        ctx.fillStyle = "#ff3b3b"; ctx.shadowColor = "#ff3b3b"; ctx.shadowBlur = 18; ctx.fillRect(X, o.y1, o.w, o.y2 - o.y1);
        ctx.fillStyle = "#fff"; ctx.fillRect(X + o.w / 2 - 1, o.y1, 2, o.y2 - o.y1); ctx.shadowBlur = 0;
      } else {
        ctx.fillStyle = "rgba(255,59,59,0.25)";
        for (let y = o.y1; y < o.y2; y += 8) ctx.fillRect(X + o.w / 2 - 1, y, 2, 4);
      }
    });
    // courants d'air (vaisseau) : flèches qui défilent vers le haut ou vers le bas
    monde.courants.forEach((o) => {
      if (!visible(o)) return;
      const X = versEcran(o.x), monte = o.f < 0, dec = ((t / 1000) * 90) % 40;
      ctx.fillStyle = monte ? "rgba(25,240,255,0.07)" : "rgba(255,138,31,0.07)"; ctx.fillRect(X, o.y1, o.w, o.y2 - o.y1);
      ctx.strokeStyle = monte ? "rgba(25,240,255,0.45)" : "rgba(255,138,31,0.45)"; ctx.lineWidth = 2;
      ctx.save(); ctx.beginPath(); ctx.rect(X, o.y1, o.w, o.y2 - o.y1); ctx.clip();
      for (let x = 15; x < o.w; x += 45) for (let y = -40; y < o.y2 - o.y1 + 40; y += 40) {
        const yy = o.y1 + (monte ? y - dec : y + dec), px = X + x + ((y / 40) % 2) * 20;
        ctx.beginPath();
        if (monte) { ctx.moveTo(px - 6, yy + 6); ctx.lineTo(px, yy); ctx.lineTo(px + 6, yy + 6); }
        else { ctx.moveTo(px - 6, yy - 6); ctx.lineTo(px, yy); ctx.lineTo(px + 6, yy - 6); }
        ctx.stroke();
      }
      ctx.restore();
    });
    // anneaux de vitesse (vaisseau)
    monde.anneauxV.forEach((o) => {
      if (!visible(o) || j.vites.includes(o.id)) return;
      const X = versEcran(o.x), p = 1 + Math.sin(t / 120 + o.x) * 0.06;
      ctx.strokeStyle = "#3dff7a"; ctx.lineWidth = 4; ctx.shadowColor = "#3dff7a"; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.ellipse(X, o.y, o.r * 0.35 * p, o.r * p, 0, 0, Math.PI * 2); ctx.stroke(); ctx.shadowBlur = 0;
      ctx.fillStyle = "#3dff7a"; ctx.beginPath(); ctx.moveTo(X + 16, o.y); ctx.lineTo(X + 8, o.y - 6); ctx.lineTo(X + 8, o.y + 6); ctx.fill();
    });
    // lasers poursuivants (set 11) : deux traits verticaux qui avancent derrière le cube
    monde.chasses.forEach((o) => {
      const xl = M.posChasse(o, j); if (xl == null) return;
      for (const dx of [0, -14]) { const X = versEcran(xl + dx); ctx.fillStyle = "#ff3b3b"; ctx.shadowColor = "#ff3b3b"; ctx.shadowBlur = 18; ctx.fillRect(X - 3, o.y1, 6, o.y2 - o.y1); ctx.fillStyle = "#fff"; ctx.fillRect(X - 1, o.y1, 2, o.y2 - o.y1); ctx.shadowBlur = 0; }
    });
    // lasers horizontaux (vaisseau)
    monde.lasersH.forEach((o) => {
      if (o.detruit || !visible(o)) return;
      if (o.suit) { // laser qui suit : se charge en suivant le joueur, clignote, puis tire
        const e = M.etatSuiveur(o, j), X = versEcran(o.x), y = e.y;
        ctx.fillStyle = "#ff3b3b"; ctx.fillRect(X - 6, y - 8, 6, 16); ctx.fillRect(X + o.w, y - 8, 6, 16);
        if (e.etat === "charge") {
          const k = Math.min(1, e.f / 1.0);
          ctx.fillStyle = `rgba(255,59,59,${0.12 + 0.35 * k})`; ctx.fillRect(X, y - 1, o.w, 2);
          ctx.fillStyle = "#ffb3b3"; ctx.beginPath(); ctx.arc(X - 3, y, 3 + 5 * k, 0, Math.PI * 2); ctx.fill();
        } else if (e.etat === "verrou") {
          if (((e.f * 12) | 0) % 2 === 0) { ctx.fillStyle = "rgba(255,59,59,0.85)"; for (let x = 0; x < o.w; x += 14) ctx.fillRect(X + x, y - 2, 8, 4); }
        } else if (e.etat === "feu") {
          ctx.fillStyle = "#ff3b3b"; ctx.shadowColor = "#ff3b3b"; ctx.shadowBlur = 20; ctx.fillRect(X, y - 4, o.w, 8);
          ctx.fillStyle = "#fff"; ctx.fillRect(X, y - 1, o.w, 2); ctx.shadowBlur = 0;
        }
        return;
      }
      const X = versEcran(o.x), on = M.laserHActif(o, tj);
      ctx.fillStyle = "#ff3b3b"; ctx.fillRect(X - 4, o.y - 6, 4, 12); ctx.fillRect(X + o.w, o.y - 6, 4, 12);
      if (on) {
        ctx.shadowColor = "#ff3b3b"; ctx.shadowBlur = 16; ctx.fillRect(X, o.y - 3, o.w, 6);
        ctx.fillStyle = "#fff"; ctx.fillRect(X, o.y - 1, o.w, 2); ctx.shadowBlur = 0;
      } else {
        ctx.fillStyle = "rgba(255,59,59,0.25)"; for (let x = 0; x < o.w; x += 10) ctx.fillRect(X + x, o.y - 1, 5, 2);
      }
    });
    monde.scies.forEach((o) => {
      if (o.detruit || o.sous || !visible(o)) return;
      const X = versEcran(M.xScie(o, M.tPiege(o, j))), y = M.yScie(o, M.tPiege(o, j)), X0 = versEcran(o.x);
      ctx.strokeStyle = "rgba(255,43,214,0.2)"; ctx.setLineDash([3, 6]); ctx.lineWidth = 1;
      ctx.beginPath();
      if (o.ax) { ctx.moveTo(X0 - o.ax, o.yc); ctx.lineTo(X0 + o.ax, o.yc); } else { ctx.moveTo(X0, o.yc - o.amp); ctx.lineTo(X0, o.yc + o.amp); }
      ctx.stroke(); ctx.setLineDash([]);
      dessinerScie(X, y, o.r, tj * 6);
    });
    monde.pendules.forEach((o) => {
      if (o.detruit || Math.abs(o.x - j.x) > W + o.L) return;
      const b = M.posPendule(o, M.tPiege(o, j)), X = versEcran(o.x), BX = versEcran(b.x);
      ctx.strokeStyle = "#8a7aa8"; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(X, o.py); ctx.lineTo(BX, b.y); ctx.stroke(); ctx.setLineDash([]);
      dessinerScie(BX, b.y, o.r, tj * 3);
    });
    monde.vertes.forEach((o) => { // porte verte : fente au plafond, tombe quand le premier passe, remonte quand on l'a forcée
      if (!visible(o)) return;
      const X = versEcran(o.x), maint = performance.now();
      let k = !o.fermee ? 0 : Math.min(1, (maint - (o.tF || 0)) / 200);
      if (o.detruit) k = Math.max(0, 1 - (maint - (o.tO || 0)) / 250);
      ctx.fillStyle = "#3dff7a"; ctx.shadowColor = "#3dff7a"; ctx.shadowBlur = 10;
      ctx.fillRect(X - 2, o.y - 3, o.w + 4, 3);
      if (k > 0) {
        const bas = o.y + o.h * k;
        ctx.fillStyle = "rgba(61,255,122,0.25)"; ctx.fillRect(X, o.y, o.w, bas - o.y);
        ctx.fillStyle = "#3dff7a"; ctx.fillRect(X, o.y, 2, bas - o.y); ctx.fillRect(X + o.w - 2, o.y, 2, bas - o.y); ctx.fillRect(X, bas - 3, o.w, 3);
        for (let y = o.y + 12; y < bas - 4; y += 12) ctx.fillRect(X, y, o.w, 2);
      }
      ctx.shadowBlur = 0;
      const att = o.fermee && !o.detruit ? (j.attente[o.id] || 0) : 0;
      if (att > 0) { ctx.fillStyle = "#3dff7a"; ctx.fillRect(X - 7, o.y + o.h - att * o.h, 3, att * o.h); } // jauge d'attente (1 s)
    });
    const retourne = (o, f) => { if (!o.inv) return f(o); ctx.save(); ctx.translate(0, M.MIROIR); ctx.scale(1, -1); const c = Object.assign({}, o, { y: o.h != null ? M.MIROIR - o.y - o.h : M.MIROIR - o.y }); f(c); o._k = c._k; ctx.restore(); }; // porte, bouton à l'envers : dessinés retournés
    monde.portes.forEach((o0) => retourne(o0, (o) => { // portes à bouton (set 15) : verte normale, cyan minutée, violette à verrous, rouge piège ; elles remontent quand elles s'ouvrent
      if (o.detruit || !visible(o)) return;
      const X = versEcran(o.x), ouv = M.porteOuverte(o, j) ? 1 : 0;
      o._k = o._k == null ? ouv : o._k + (ouv - o._k) * 0.25;
      const c = o.inverse ? "#ff3355" : o.duree ? "#19f0ff" : o.verrous ? "#b06bff" : "#3dff7a";
      const haut = Math.max(0, o.y), bas = o.y + o.h - o._k * (o.y + o.h - haut);
      if (bas - haut > 1) {
        ctx.fillStyle = "#0c0424"; ctx.fillRect(X, haut, o.w, bas - haut);
        ctx.fillStyle = c; ctx.shadowColor = c; ctx.shadowBlur = 10;
        ctx.fillRect(X, haut, 2, bas - haut); ctx.fillRect(X + o.w - 2, haut, 2, bas - haut); ctx.fillRect(X, bas - 3, o.w, 3);
        for (let y = bas - 20; y > haut; y -= 20) ctx.fillRect(X, y, o.w, 2);
        ctx.shadowBlur = 0;
      }
      if (o.duree && ouv && j.trig["a" + o.id] == null && j.trig[o.id] != null) { const r = Math.max(0, 1 - (j.t - j.trig[o.id]) / o.duree); ctx.fillStyle = c; ctx.fillRect(X - 7, o.y + o.h - r * 90, 3, r * 90); } // temps restant
      const att = j.attente[o.id] || 0, lim = o.attente != null ? o.attente : 0.25;
      if (!ouv && att > 0) { ctx.fillStyle = "#ffe14d"; ctx.fillRect(X - 6, o.y + o.h - 30 - (att / lim) * 120, 3, (att / lim) * 120); } // jauge d'attente
    }));
    monde.boutons.forEach((o0) => retourne(o0, (o) => {
      if (!visible(o) || (o.sur != null && j.trig[o.sur] != null && j.t - j.trig[o.sur] > 0.3)) return; // parti avec sa dalle
      const p = monde.portes.find((q) => q.id === o.porte) || {}, X = versEcran(o.x);
      const c = p.inverse ? "#ff3355" : p.duree ? "#19f0ff" : p.verrous ? "#b06bff" : "#3dff7a";
      const on = p.inverse ? j.trig["f" + p.id] != null : p.verrous ? j.trig["b" + o.id] != null : M.porteOuverte(p, j);
      ctx.fillStyle = on ? "#1a2a3a" : c; ctx.shadowColor = c; ctx.shadowBlur = on ? 0 : 12;
      const e = on ? 3 : 7; ctx.fillRect(X + 4, o.dessous ? o.y : o.y - e, o.w - 8, e); ctx.shadowBlur = 0;
    }));
    monde.bulles.forEach((o) => {
      if (!visible(o) || j.bulles.includes(o.id)) return;
      const X = versEcran(o.x), r = 12 + Math.sin(t / 150 + o.x) * 1.5;
      ctx.fillStyle = "rgba(25,240,255,0.15)"; ctx.strokeStyle = "#19f0ff"; ctx.lineWidth = 2; ctx.shadowColor = "#19f0ff"; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(X, o.y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.shadowBlur = 0;
      ctx.fillStyle = "#d8f9ff"; ctx.fillRect(X - 5, o.y - 6, 3, 3);
    });
    // lignes de passage des tours (damier plus fin)
    if (monde.tourL) for (let k = 1; k < tours; k++) {
      const X = versEcran((monde.tourD || 0) + k * monde.tourL);
      if (X > -20 && X < W + 20) for (let y = 0; y < H; y += 8) { ctx.fillStyle = (y / 8) % 2 ? "#ffe14d" : "#05010f"; ctx.fillRect(X, y, 4, 8); ctx.fillStyle = (y / 8) % 2 ? "#05010f" : "#ffe14d"; ctx.fillRect(X + 4, y, 4, 8); }
    }
    // ligne d'arrivée
    if (isFinite(monde.fin)) {
      const X = versEcran(monde.fin);
      if (X > -20 && X < W + 20) for (let y = 0; y < H; y += 12) { ctx.fillStyle = (y / 12) % 2 ? "#ffffff" : "#05010f"; ctx.fillRect(X, y, 6, 12); ctx.fillStyle = (y / 12) % 2 ? "#05010f" : "#ffffff"; ctx.fillRect(X + 6, y, 6, 12); }
    }
    // laser en charge : ligne pointillée qui clignote sur le trajet + boule d'énergie devant le tireur
    charges.forEach((c) => {
      const pos = c.de === MOI() ? j.x : autres[c.de] ? autres[c.de].d : null;
      if (pos == null) return;
      const x1 = pos + U, x2 = M.finRayon(monde, x1, c.y, W - X_CUBE - U), f = Math.min(1, c.t / LASER_CHARGE);
      if (((c.t * 20) | 0) % 2 === 0) { ctx.fillStyle = "rgba(255,43,214,0.7)"; for (let x = x1; x < x2; x += 14) ctx.fillRect(versEcran(x), c.y - 1, 8, 2); }
      ctx.fillStyle = "#ffb3f0"; ctx.beginPath(); ctx.arc(versEcran(x1), c.y, 3 + 7 * f, 0, Math.PI * 2); ctx.fill();
    });
    // laser
    rayons.forEach((r) => {
      ctx.globalAlpha = Math.min(1, r.t * 4);
      ctx.fillStyle = "#ff2bd6"; ctx.shadowColor = "#ff2bd6"; ctx.shadowBlur = 20;
      ctx.fillRect(versEcran(r.x1), r.y - U / 2 + 4, r.x2 - r.x1, U - 8); ctx.fillStyle = "#fff"; ctx.fillRect(versEcran(r.x1), r.y - 3, r.x2 - r.x1, 6);
      ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    });
    // grappin
    liens.forEach((l) => {
      const x2 = versEcran(l.vers) + U / 2;
      ctx.strokeStyle = "#ffe14d"; ctx.lineWidth = 3; ctx.shadowColor = "#ffe14d"; ctx.shadowBlur = 12; ctx.globalAlpha = Math.min(1, l.t * 4);
      ctx.beginPath(); ctx.moveTo(l.de, l.dy); ctx.lineTo(x2, l.vy); ctx.stroke(); ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    });
    // chaînes du grappin en course : le crochet part (0,2 s), la chaîne se tend et vibre (0,5 s), puis casse
    chaines.forEach((c) => {
      const pos = (id) => (id === MOI() ? { x: j.x, y: j.y } : autres[id] ? { x: autres[id].d, y: autres[id].y } : null);
      const a = pos(c.de), b = pos(c.cible);
      if (!a || !b) return;
      let x1 = versEcran(a.x) + U / 2, y1 = a.y + U / 2, x2 = versEcran(b.x) + U / 2, y2 = b.y + U / 2;
      const lancer = Math.min(1, c.t / 0.2);
      x2 = x1 + (x2 - x1) * lancer; y2 = y1 + (y2 - y1) * lancer;
      // hors de l'écran : la chaîne s'arrête au bord, avec une flèche qui clignote
      const bord = (x) => Math.max(6, Math.min(W - 6, x));
      const coupe2 = x2 !== bord(x2), coupe1 = x1 !== bord(x1);
      if (coupe2) { y2 = y1 + (y2 - y1) * ((bord(x2) - x1) / (x2 - x1 || 1)); x2 = bord(x2); }
      if (coupe1) { y1 = y2 + (y1 - y2) * ((bord(x1) - x2) / (x1 - x2 || 1)); x1 = bord(x1); }
      const casse = c.casse && c.t > 0.2, fin = c.t > 0.7;
      const L = Math.hypot(x2 - x1, y2 - y1), n = Math.max(2, Math.floor(L / 9));
      ctx.globalAlpha = fin ? Math.max(0, 1 - (c.t - 0.7) * 5) : 1;
      for (let k = 0; k <= n; k++) {
        const f = k / n, vib = c.t > 0.2 && !fin ? Math.sin(f * Math.PI) * Math.sin(c.t * 60 + f * 9) * 4 : 0;
        const ex = fin || casse ? (Math.sin(k * 7.3) * (c.t - 0.2) * 60) : 0;
        ctx.fillStyle = k % 2 ? "#ffe14d" : "#b89a1a";
        ctx.fillRect(x1 + (x2 - x1) * f - 2 + ex, y1 + (y2 - y1) * f - 2 + vib + (fin || casse ? (c.t - 0.2) * 80 * Math.abs(Math.cos(k)) : 0), 5, 5);
      }
      if (!fin && !casse) { // le crochet
        ctx.drawImage(icone("grappin"), x2 - 9, y2 - 9, 18, 18);
        if (coupe2 || coupe1) { const bx = coupe2 ? x2 : x1, by = coupe2 ? y2 : y1; if (((c.t * 8) | 0) % 2) { ctx.fillStyle = "#ffe14d"; ctx.beginPath(); ctx.moveTo(bx + (coupe2 ? 6 : -6), by); ctx.lineTo(bx - (coupe2 ? 6 : -6), by - 8); ctx.lineTo(bx - (coupe2 ? 6 : -6), by + 8); ctx.fill(); } }
      }
      ctx.globalAlpha = 1;
    });
    // les autres coureurs : leur cube qui tourne, comme avant (dessin précalculé, donc léger) ; sans nom ni particules
    Object.values(autres).forEach((o) => {
      const X = versEcran(o.d);
      if (X < -U || X > W + U) return;
      dessinerCube(X, o.y, o.r || 0, COULEURS[o.c % COULEURS.length], o.st ? 0.25 : o.bot ? 0.7 : 0.45, o.pe ? 0.6 : 0);
      indicSlowmo(X, o.y, o.smc, o.sm);
    });
    // particules
    particules.forEach((p) => { ctx.globalAlpha = Math.max(0, p.t * 2); ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, 4, 4); });
    ctx.globalAlpha = 1;
    // corde du grappin
    if (j.croc) {
      const ax = versEcran(j.croc.ax), ay = j.croc.ay;
      ctx.strokeStyle = "#ffe14d"; ctx.lineWidth = 3; ctx.shadowColor = "#ffe14d"; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.moveTo(X_CUBE + U / 2, j.y + U / 2); ctx.lineTo(ax, ay); ctx.stroke(); ctx.shadowBlur = 0;
      ctx.fillStyle = "#ffe14d"; ctx.fillRect(ax - 5, ay - 3, 10, 6);
      if (j.croc.air) { // pas de plafond proche : le câble remonte jusqu'en haut (ou en bas à l'envers)
        ctx.globalAlpha = 0.5; ctx.fillRect(ax - 1, j.croc.s > 0 ? 0 : ay, 2, j.croc.s > 0 ? ay : H - ay); ctx.globalAlpha = 1;
      }
    }
    // mon cube
    {
      const clignote = (j.stun > 0 || j.inv > 0) && (t / 80) % 2 < 1;
      const ech = j.petit > 0 ? 0.6 : 0; // RÉTRÉCIR : plus petit (la zone de collision ne change pas)
      if (j.fusee !== 0) dessinerVaisseau(X_CUBE, j.y, j.rot, "#ff8a1f", 1, appui, ech);
      else if (j.mode === "vaisseau") dessinerVaisseau(X_CUBE, j.y, j.rot, j.boost > 0 ? "#ff8a1f" : COULEURS[maCouleur], clignote ? 0.4 : 1, appui, ech);
      else dessinerCube(X_CUBE, j.y, j.stun > 0 ? j.rot + t / 60 : j.rot, j.boost > 0 ? "#ff8a1f" : COULEURS[maCouleur], clignote ? 0.4 : 1, ech);
      indicSlowmo(X_CUBE, j.y, slowmoCompte > 0 ? Math.ceil(slowmoCompte) : 0, slowmo);
      if (slowmoCompte > 0) { // gros 3… 2… 1… au centre
        const f = slowmoCompte % 1;
        ctx.globalAlpha = Math.min(1, f * 2.5); texte(String(Math.ceil(slowmoCompte)), W / 2, H / 2 - 40, 28 + Math.round(f * 14), "#9dff5c"); ctx.globalAlpha = 1;
      }
      if (slowmo > 0) { ctx.fillStyle = "rgba(157,255,92,0.07)"; ctx.fillRect(0, 0, W, H); } // écran légèrement vert
      if (ramasse && ramasse.t > 0) { // l'objet ramassé s'affiche un instant au-dessus du cube
        ctx.globalAlpha = Math.min(1, ramasse.t * 2); ctx.imageSmoothingEnabled = false;
        ctx.shadowColor = OBJETS[ramasse.o].c; ctx.shadowBlur = 12;
        ctx.drawImage(icone(ramasse.o), X_CUBE + U / 2 - 12, j.y - 34 - (1 - ramasse.t) * 14, 24, 24);
        ctx.shadowBlur = 0; ctx.globalAlpha = 1;
      }
      if (j.bouclier) { ctx.strokeStyle = "#3dff7a"; ctx.lineWidth = 2; ctx.shadowColor = "#3dff7a"; ctx.shadowBlur = 12; ctx.beginPath(); ctx.arc(X_CUBE + U / 2, j.y + U / 2, 26, 0, Math.PI * 2); ctx.stroke(); ctx.shadowBlur = 0; }
      if (j.lent > 0) texte("~", X_CUBE + U / 2, j.y - 12, 14, "#b388ff");
    }
    // zone sombre : seul un halo autour du cube éclaire
    {
      const cx = j.x + U / 2, AV = 18 * U, PLEIN = 10 * U; // le contour s'assombrit bien avant la zone (dès 18 blocs, noir complet 10 blocs avant)
      const z = monde.sombres.find((o) => cx > o.x - AV && cx < o.x + o.w + 2 * U);
      if (z) {
        const a = Math.max(0, Math.min(1, (cx - (z.x - AV)) / (AV - PLEIN), (z.x + z.w + 2 * U - cx) / (2 * U)));
        const gr = ctx.createRadialGradient(X_CUBE + U / 2, j.y + U / 2, 0, X_CUBE + U / 2, j.y + U / 2, 170);
        gr.addColorStop(0, "rgba(2,0,8,0)"); gr.addColorStop(0.45, "rgba(2,0,8,0)"); gr.addColorStop(1, `rgba(2,0,8,${0.97 * a})`);
        ctx.fillStyle = gr; ctx.fillRect(-10, -10, W + 20, H + 20);
      }
    }
    // haut de l'écran : distance (solo) ou progression de la course
    if (course) {
      const L = course.longueur * U, x1 = 60, x2 = W - 60;
      ctx.fillStyle = "rgba(216,249,255,0.3)"; ctx.fillRect(x1, 18, x2 - x1, 2);
      ctx.fillStyle = "#ffffff"; ctx.fillRect(x2, 10, 3, 18);
      if (monde.tourL) { ctx.fillStyle = "#ffe14d"; for (let k = 1; k < tours; k++) ctx.fillRect(x1 + (x2 - x1) * ((monde.tourD || 0) + k * monde.tourL) / L - 1, 12, 2, 14); }
      Object.values(autres).forEach((o) => { ctx.fillStyle = COULEURS[o.c % COULEURS.length]; ctx.fillRect(x1 + (x2 - x1) * Math.min(1, o.d / L) - 4, 14, 8, 10); });
      ctx.fillStyle = COULEURS[maCouleur]; ctx.shadowColor = COULEURS[maCouleur]; ctx.shadowBlur = 10;
      ctx.fillRect(x1 + (x2 - x1) * Math.min(1, j.x / L) - 5, 12, 10, 14); ctx.shadowBlur = 0;
      texte(temps.toFixed(1), 16, 20, 10, "#ffffff", "left");
      if (tours > 1) texte("TOUR " + Math.min(tours, tourCourant + 1) + "/" + tours, W - 16, 42, 10, "#ffe14d", "right");
      if (annonce && annonce.t > 0) { ctx.globalAlpha = Math.min(1, annonce.t); texte(annonce.txt, W / 2, 84, 12, "#ffe14d"); ctx.globalAlpha = 1; }
    }
    if (etat === "compte") texte(compte > 0.5 ? String(Math.ceil(compte - 0.5)) : "GO", W / 2, H / 2 - 40, 40, "#ffe14d");
    const lg = course ? course.longueur : LONGUEUR_COURSE;
    ecrire("#score", Math.min(lg, Math.floor(j.x / U)) + " / " + lg); // seulement quand ça change (écrire dans la page à chaque image la fait recalculer)
    ecrire("#vitesse", "×" + (M.vitesseJoueur(j) / 330).toFixed(2));
  }

  // ---------- Boucle ----------
  let avant = performance.now();
  let rangImage = 0, rafraich = 0;
  // PAS FIXE (04/12/2026) : le jeu avance toujours par pas de 1/120 s (calcul régulier) ; le temps de jeu par image reste
  // celui d'avant et des essais (au plus 25 ms par image), pour garder exactement la même vitesse.
  const PAS = 1 / 120; let reste = 0;
  const garder = (l, ok) => { let n = 0; for (let i = 0; i < l.length; i++) if (ok(l[i])) l[n++] = l[i]; l.length = n; return l; }; // filtre sur place (pas de nouveau tableau)
  function simuler(dt) {
    if (etat === "compte") {
      compte -= dt;
      if (compte <= 0) { etat = "jeu"; depart = performance.now(); }
    } else if (etat === "jeu") mettreAJour(dt);
    else if (etat === "arrive") {
      // on continue à rouler doucement après la ligne
      M.etendre(monde, j.x + 2 * W);
      M.etape(j, monde, dt, false);
    }
  }
  function boucle(t) {
    const brut = Math.max(0, (t - avant) / 1000); avant = t;
    if (!leger && etat === "jeu" && brut < 0.5) { lentCumul = Math.max(0, lentCumul + (brut > 1 / 45 ? brut : -brut / 2)); if (lentCumul > 1.5) leger = true; } // ~1,5 s d'images lentes (moins de 45 par seconde) : mode léger
    const dt = Math.min(0.025, brut); // comme avant (et comme dans les essais) : au plus 25 ms de jeu par image — c'est la vitesse sur laquelle les sets sont réglés
    reste += dt;
    while (reste >= PAS) { reste -= PAS; simuler(PAS); }
    if (mode === "course" && jeuType === "bots" && (etat === "jeu" || etat === "arrive")) {
      majBots(dt, (rangImage = (rangImage + 1) % 2));
      if (etat === "arrive" && (rafraich -= dt) <= 0) { rafraich = 0.5; afficherResultats(); }
    }
    particules.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 900 * dt; p.t -= dt; });
    garder(particules, (p) => p.t > 0);
    rayons.forEach((r) => (r.t -= dt)); garder(rayons, (r) => r.t > 0);
    charges.forEach((c) => (c.t += dt)); garder(charges, (c) => c.t < LASER_CHARGE + 0.2);
    liens.forEach((l) => (l.t -= dt)); garder(liens, (l) => l.t > 0);
    chaines.forEach((c) => (c.t += dt)); garder(chaines, (c) => c.t < 0.9);
    if (ramasse) ramasse.t -= dt;
    if (annonce) annonce.t -= dt;
    if (secousse > 0) secousse -= dt;
    if (monde) dessiner(t); else { ctx.fillStyle = teinte(); ctx.fillRect(0, 0, W, H); }
    requestAnimationFrame(boucle);
  }

  window.__dash = {
    get etat() { return etat; }, get mode() { return mode; }, get distance() { return j ? j.x : 0; }, get joueur() { return j; }, get monde() { return monde; },
    get objet() { return sac[0] || null; }, set objet(o) { sac = o ? [o] : []; majBoutonObjet(); }, set objet2(o) { sac[1] = o || null; majBoutonObjet(); }, get sac() { return sac; }, get autres() { return autres; }, get temps() { return temps; },
    set appui(v) { appui = v; }, nouvellePartie, utiliserObjet, lancerCourse, classement, demarrer, accueil, suiteCoupe, get bots() { return bots; }, set niveau(n) { niveau = n; }, get coupe() { return coupe; }, get jeuType() { return jeuType; }, get ouvrier() { return !!ouvrier; },
    allerA(x) { M.etendre(monde, x + 2 * W); j.x = x; M.reprise(j, monde); },
  };

  Scores.ecouter((data) => Scores.tableau($("#classement"), data, JEU, Scores.cle(Salle.pseudo())));
  Coop.demarrer(JEU, { surRoles: () => { if (etat === "menu" && ecranMenu === "accueil") accueil(); } })
    .then(demarrerReseau).catch(() => {});
  majBoutonObjet();
  accueil();
  requestAnimationFrame(boucle);
})();
