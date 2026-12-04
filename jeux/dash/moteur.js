/* ============================================================
   NÉON DASH — MOTEUR (génération des niveaux + physique)
   Utilisé par le jeu (navigateur) ET par la simulation de test
   (Node) qui vérifie que chaque parcours généré est franchissable.

   Le niveau est fabriqué au fur et à mesure à partir d'une GRAINE :
   même graine = même parcours (indispensable pour la course).
   Il enchaîne des « morceaux » choisis au hasard :
     piques, blocs, montée, descente, trou, plusieurs trous, escalier,
     plafond à piques, tunnel, couloir étroit, slalom, plateformes,
     zigzag, trois étages, souterrain, tremplin, anneau, double chemin,
     éboulement, ascenseurs, pont qui s'effondre, gravité inversée,
     tapis roulants, mur à rebond, lasers alternés, pendules, porte à
     interrupteur, bulles de saut, deux voies, zone sombre.
   Parfois, une partie du parcours se fait À L'ENVERS : un portail retourne
   le cube, qui enchaîne des obstacles habituels retournés au plafond.
   Le sol a plusieurs hauteurs (niveaux 0 à 3).
   Des boîtes « ? » sont semées sur le parcours.
   On ne meurt jamais : les erreurs ralentissent ou bloquent (voir etape).
   ============================================================ */
(function (racine) {
  const U = 30, SOL = 360, H = 450, X_CUBE = 180;
  const G = 2600, SAUT = -820, SAUT_TREMPLIN = -1120;
  // Saut variable, progressif : tant qu'on garde appuyé en montant, la gravité est réduite de moitié.
  // Appui bref ≈ 2,1 blocs, appui long = 3,1 blocs (réglé pour les sets de motifs) ; la hauteur grandit doucement avec la durée.
  const SAUT_V = -580, G_TENU = 0.674, SAUT_COUPE = -580;
  const vitesseBase = (d) => 330 * (1 + 0.15 * Math.log(1 + d / 3000));

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const yDe = (g) => SOL - g * U; // hauteur (en px) de la surface d'un sol de niveau g

  // ---------- Construction du monde ----------
  function creerMonde(graine, options) {
    options = options || {};
    const m = {
      rects: [], piques: [], tremplins: [], anneaux: [], boites: [], flaques: [], reperes: [],
      tombants: [], mobiles: [], fragiles: [], portails: [], tapis: [], lasers: [], pendules: [], portes: [], vertes: [], boutons: [], bulles: [], sombres: [], scies: [], courants: [], anneauxV: [], lasersH: [], chasses: [],
      fin: options.longueur ? options.longueur * U : Infinity, circuit: !!options.circuit,
      alea: mulberry32(graine >>> 0), xGen: 0, g: 0, id: 0, course: !!options.course,
    };
    sol(m, 0, 12 * U, 0);
    m.reperes.push({ x: 0, g: 0 });
    m.xGen = 12 * U;
    // Parties spéciales (À L'ENVERS ou VAISSEAU) tirées au hasard, séparées par du parcours normal :
    // jamais deux fois la même à la suite, et le normal est en moyenne plus long que chacune d'elles.
    m.speciales = true;
    m.prochaineSpeciale = 60 + m.alea() * 90; // (en blocs)
    m.prochainTampon = 333; // zone tampon juste avant chaque 333e bloc (dans le tour, pour un circuit)
    m.derniereSpeciale = null;
    return m;
  }

  // Partie à l'envers : tout est retourné autour de y = MIROIR / 2 (le sol du niveau g devient un plafond en haut de l'écran)
  const MIROIR = H;
  function solHaut(m, x1, x2, g) { const yb = MIROIR - yDe(g); m.rects.push({ id: m.id++, x: x1, y: -300, w: x2 - x1, h: yb + 300, type: "sol", haut: true }); }
  const ENVERS_OK = ["piques", "blocs", "montee", "descente", "trou", "multi-trous", "escalier", "plafond-piques", "tunnel", "etroit", "slalom", "plateformes", "zigzag", "double", "trois-niveaux", "souterrain"];
  function mondeTemp(m) { const t = { id: m.id }; LISTES.forEach((k) => (t[k] = [])); return t; }
  function retourner(m, tm) {
    m.id = tm.id;
    tm.rects.forEach((r) => {
      const y = MIROIR - (r.y + r.h);
      if (r.type === "sol") m.rects.push(Object.assign({}, r, { y, haut: true }));
      else if (r.type === "plafond") m.rects.push(Object.assign({}, r, { y, h: H + 300 - y, type: "sol" }));
      else m.rects.push(Object.assign({}, r, { y }, r.traverse ? { inv: true } : {})); // plateforme traversable : retournée aussi (on la traverse par le haut, on se pose dessous)
    });
    tm.piques.forEach((p) => m.piques.push(Object.assign({}, p, { y: MIROIR - p.y, bas: !p.bas })));
    tm.boites.forEach((b) => m.boites.push(Object.assign({}, b, { y: MIROIR - b.y })));
    tm.bulles.forEach((b) => m.bulles.push(Object.assign({}, b, { y: MIROIR - b.y })));
    // éléments animés : retournés en miroir, et « inv » inverse leur sens (ce qui tombe tombe vers le haut, etc.)
    const R = (k, f) => (tm[k] || []).forEach((o) => m[k].push(Object.assign({}, o, f(o), { inv: true })));
    R("tombants", (o) => ({ y0: MIROIR - o.y0 - o.h, yFin: MIROIR - o.yFin - o.h }));
    R("fragiles", (o) => ({ y: MIROIR - o.y - o.h }));
    R("tapis", (o) => ({ y: MIROIR - o.y }));
    R("tremplins", (o) => ({ y: MIROIR - o.y }));
    R("scies", (o) => ({ yc: MIROIR - o.yc, ph: (o.ph || 0) + Math.PI }));
    R("mobiles", (o) => ({ yc: MIROIR - o.yc - o.h, ph: (o.ph || 0) + Math.PI }));
    R("pendules", (o) => ({ py: MIROIR - o.py }));
    R("lasers", (o) => ({ y1: MIROIR - o.y2, y2: MIROIR - o.y1, phm: (o.phm || 0) + Math.PI }));
    R("chasses", (o) => ({ y1: MIROIR - o.y2, y2: MIROIR - o.y1 }));
    R("lasersH", (o) => ({ y: MIROIR - o.y }));
    R("sombres", () => ({}));
    R("portes", (o) => ({ y: MIROIR - o.y - o.h })); // porte : du bas de l'écran jusqu'au plafond
    R("boutons", (o) => ({ y: MIROIR - o.y }));     // plaque au plafond ; « dessous » : sous le sol, on la tape en sautant vers le bas
  }

  function sol(m, x1, x2, g) { m.rects.push({ id: m.id++, x: x1, y: yDe(g), w: x2 - x1, h: H + 300 - yDe(g), type: "sol" }); }
  function bloc(m, x, niveauHaut, w, epaisseur) { // bloc dont la face du dessus est au niveau donné
    m.rects.push({ id: m.id++, x, y: yDe(niveauHaut), w: w || U, h: (epaisseur || 1) * U, type: "bloc" });
  }
  function plafond(m, x1, x2, yBas) { m.rects.push({ id: m.id++, x: x1, y: -400, w: x2 - x1, h: yBas + 400, type: "plafond" }); }
  function pique(m, x, yBase, bas) { m.piques.push({ id: m.id++, x, y: yBase, bas: !!bas }); }
  function tremplin(m, x, g) {
    m.tremplins.push({ id: m.id++, x, y: yDe(g) });
  }
  function anneau(m, x, niveau) { m.anneaux.push({ id: m.id++, x, y: yDe(niveau) }); }
  function boite(m, x, niveau) { m.boites.push({ id: m.id++, x, y: yDe(niveau) }); }
  // dalle fine (plateforme) dont le dessus est au niveau donné
  function dalle(m, x1, x2, niveau) { m.rects.push({ id: m.id++, x: x1, y: yDe(niveau), w: x2 - x1, h: 0.5 * U, type: "bloc" }); }

  // Sommet du PLUS GRAND saut possible depuis le bord d'une marche : on simule le cube qui court
  // sur la marche à la vitesse de croisière, saute au tout dernier moment et garde appuyé.
  function sommetSautMax(marche) {
    const tw = { rects: [marche], fin: Infinity, reperes: [] };
    LISTES.forEach((k) => { if (!tw[k]) tw[k] = []; });
    let j = nouveauJoueur();
    Object.assign(j, { x: marche.x, y: marche.y - U, v: vitesseBase(marche.x), sol: true });
    let dernier = copier(j);
    for (let i = 0; i < 600; i++) { // court sans sauter : on garde le dernier instant encore sur la marche
      const c = copier(j); etape(c, tw, 1 / 120, false);
      if (!c.sol) break;
      dernier = copier(j); j = c;
    }
    j = dernier;
    let best = { x: j.x, y: j.y };
    for (let i = 0; i < 240; i++) {
      etape(j, tw, 1 / 120, true);
      if (j.y < best.y) best = { x: j.x, y: j.y };
      if (j.vy > 0) break;
    }
    return best; // coin haut-gauche du cube au sommet
  }

  // Chaque morceau commence par du sol au niveau courant g (point de reprise sûr)
  // boîte du double saut : juste au-dessus de la bulle (un peu en avant, là où le double saut monte)
  let DX_DOUBLE = 2, H_DOUBLE = 6.8;
  const MORCEAUX = [
    { nom: "piques", min: 0, poids: 4, f(m, x, g, a) {
      const n = 1 + ((a() * 3) | 0); const l = 4 + n;
      sol(m, x, x + l * U, g);
      for (let i = 0; i < n; i++) pique(m, x + (2 + i) * U, yDe(g));
      a(); // (plus de « ? » au-dessus de piques seuls)
      return { l, g };
    } },
    { nom: "blocs", min: 0, poids: 6, f(m, x, g, a) {
      // bloc · piques · bloc OU piques · bloc · piques (échangés), 3 ou 5 éléments,
      // espaces de 2 à 3 cases, 1 à 3 piques, blocs simples, doubles ou larges.
      // BULLES (double saut) au-dessus de certains piques, sans jamais punir celui qui les utilise :
      //  - après une bulle, les piques suivants ont aussi leur bulle (2 séries à la suite au plus),
      //    puis un espace de sol libre pour se réceptionner ;
      //  - une bulle qui n'est pas entre deux blocs a toujours un objet très haut au-dessus ;
      //    entre deux blocs, l'objet est seulement parfois là.
      const espace = () => 2 + ((a() * 3) | 0) * 0.5;
      const n = a() < 0.4 ? 5 : 3;
      let typeBloc = a() < 0.5;
      const elems = [];
      for (let e = 0; e < n; e++) {
        if (typeBloc) { const r = a(); elems.push({ bloc: true, larg: r < 0.25 ? 2 : 1, haut: r > 0.7 ? 2 : 1 }); }
        else elems.push({ bloc: false, np: 1 + ((a() * 3) | 0), entre: e > 0 && e < n - 1 });
        typeBloc = !typeBloc;
      }
      // à côté d'un bloc double, un objet haut s'attraperait d'un simple saut : pas de bulles alors
      const double = elems.some((o) => o.bloc && o.haut === 2);
      let cx = 2, chaine = 0; // chaine = nombre de séries piques + bulle à la suite (2 au plus)
      elems.forEach((o, e) => {
        if (e > 0) cx += espace();
        if (chaine >= 2) { cx += 8; chaine = 0; } // après 2 bulles : un espace pour se réceptionner
        if (o.bloc) {
          for (let k = 1; k <= o.haut; k++) bloc(m, x + cx * U, g + k, o.larg * U);
          cx += o.larg;
          return;
        }
        for (let i = 0; i < o.np; i++) pique(m, x + (cx + i) * U, yDe(g));
        const bx = x + (cx + o.np / 2) * U;
        if (!double && (chaine > 0 || a() < 0.45)) {
          chaine++;
          m.bulles.push({ id: m.id++, x: bx, y: yDe(g + 2.5) });
          if (!o.entre || a() < 1 / 3) boite(m, bx + DX_DOUBLE * U, g + H_DOUBLE);
        }
        cx += o.np;
      });
      // après une bulle, de la place pour retomber du double saut (pas de piques juste après)
      const l = Math.ceil(cx + (chaine > 0 ? 10 : 2));
      sol(m, x, x + l * U, g);
      return { l, g };
    } },
    { nom: "montee", min: 0, poids: 2, possible: (g) => g < 3, f(m, x, g, a) {
      const dg = g < 2 && a() < 0.4 ? 2 : 1;
      sol(m, x, x + 3 * U, g); sol(m, x + 3 * U, x + 6 * U, g + dg);
      return { l: 6, g: g + dg };
    } },
    { nom: "descente", min: 0, poids: 2, possible: (g) => g > 0, f(m, x, g, a) {
      const dg = 1 + ((a() * g) | 0);
      sol(m, x, x + 3 * U, g); sol(m, x + 3 * U, x + 8 * U, g - dg);
      a(); // (03/12/2026 : plus de petit pique dans la descente)
      return { l: 8, g: g - dg };
    } },
    { nom: "trou", min: 60, poids: 3, f(m, x, g, a) {
      const w = 2 + ((a() * 2) | 0);
      let g2 = g;
      if (w === 2 && g < 3 && a() < 0.4) g2 = g + 1; else if (g > 0 && a() < 0.4) g2 = g - 1;
      sol(m, x, x + 2 * U, g); sol(m, x + (2 + w) * U, x + (5 + w) * U, g2);
      if (a() < 0.3) boite(m, x + (2 + w / 2) * U, Math.max(g, g2) + 2.5);
      return { l: 5 + w, g: g2 };
    } },
    { nom: "multi-trous", min: 120, poids: 3, f(m, x, g, a) {
      // plusieurs petites îles au-dessus du vide, à des hauteurs qui changent
      sol(m, x, x + 2 * U, g);
      let cx = x + 2 * U, gi = g;
      const n = 3 + ((a() * 2) | 0);
      for (let i = 0; i < n; i++) {
        cx += (1.5 + a() * 0.7) * U;
        const r = a();
        if (r < 0.3 && gi < 3) gi++; else if (r < 0.55 && gi > 0) gi--;
        const w = i === n - 1 ? 3 : 2;
        sol(m, cx, cx + w * U, gi);
        if (i === 1 && a() < 0.4) boite(m, cx + U, gi + 2.5);
        cx += w * U;
      }
      return { l: (cx - x) / U, g: gi };
    } },
    { nom: "escalier", min: 80, poids: 3, f(m, x, g, a) {
      bloc(m, x + 2 * U, g + 1, 2 * U, 1); bloc(m, x + 4 * U, g + 2, 2 * U, 2);
      const haut = { id: m.id++, x: x + 6 * U, y: yDe(g + 3), w: 2 * U, h: 3 * U, type: "bloc" };
      m.rects.push(haut);
      if (g <= 2 && a() < 0.45) {
        // plateforme haute séparée de l'escalier par un peu de vide : on ne l'atteint qu'en sautant
        // du haut des marches (une boîte flotte dans le vide, sur la trajectoire du saut).
        // Parfois DEUX plateformes en escalier (pique ou scie sur la première, un objet dans le vide à la fin).
        // On peut aussi tout ignorer et passer en bas.
        if (g <= 1 && a() < 0.5) {
          // DEUX plateformes en escalier : un pique ou une scie sur la première,
          // et un seul objet, dans le vide après la seconde : il faut sauter du bout pour l'attraper
          const l = 36;
          sol(m, x, x + l * U, g);
          dalle(m, x + 12 * U, x + 19 * U, g + 4.6);
          const p2 = { id: m.id++, x: x + 21.5 * U, y: yDe(g + 7), w: 5.5 * U, h: 0.5 * U, type: "bloc" };
          m.rects.push(p2);
          if (a() < 0.5) pique(m, x + 15.5 * U, yDe(g + 4.6));
          else m.pendules.push({ id: m.id++, x: x + 15.5 * U, py: yDe(g + 4.6) - 6.9 * U, L: 6 * U, amp: 0.7, P: 2.4, ph: a() * 6.283, r: 13 });
          pique(m, x + 13 * U, yDe(g)); pique(m, x + 22 * U, yDe(g)); pique(m, x + 30 * U, yDe(g));
          const s2 = sommetSautMax(p2);
          m.boites.push({ id: m.id++, x: s2.x + U / 2 - 0.5 * U, y: s2.y + U / 2 + 0.8 * U });
          return { l, g };
        }
        // trois plateformes : basse, HAUTE (avec l'objet), basse
        const l = 34;
        sol(m, x, x + l * U, g);
        dalle(m, x + 12 * U, x + 17 * U, g + 4.6);
        dalle(m, x + 19 * U, x + 24 * U, g + 6.6);
        dalle(m, x + 26 * U, x + 31 * U, g + 4.6);
        boite(m, x + 21.5 * U, g + 7.8);
        pique(m, x + 13 * U, yDe(g)); pique(m, x + 20 * U, yDe(g)); pique(m, x + 27 * U, yDe(g));
        return { l, g };
      }
      // long tapis de piques après l'escalier : il FAUT le plus grand saut, depuis le haut des marches.
      // Une boîte n'est atteignable qu'avec le saut parfait (au tout dernier moment, appui maximal).
      const l = 19;
      sol(m, x, x + l * U, g);
      for (let i = 9; i < 16; i++) pique(m, x + i * U, yDe(g));
      const s0 = sommetSautMax(haut);
      m.boites.push({ id: m.id++, x: s0.x + U / 2 + 6, y: s0.y + U / 2 + 6 }); // réglé par simulation : facile avec un bon grand saut
      return { l, g };
    } },
    { nom: "plafond-piques", min: 150, poids: 2, f(m, x, g, a) {
      const len = 5 + ((a() * 4) | 0), l = len + 4, yb = yDe(g + 3);
      sol(m, x, x + l * U, g);
      plafond(m, x + 2 * U, x + (2 + len) * U, yb);
      for (let i = 0; i < len; i++) pique(m, x + (2 + i) * U, yb, true);
      return { l, g };
    } },
    { nom: "tunnel", min: 250, poids: 2, f(m, x, g, a) {
      const len = 8 + ((a() * 3) | 0), l = len + 4;
      sol(m, x, x + l * U, g);
      plafond(m, x + 2 * U, x + (2 + len) * U, yDe(g) - 3.0 * U);
      for (let i = 5; i < 2 + len - 2; i += 3) pique(m, x + i * U, yDe(g));
      return { l, g };
    } },
    { nom: "etroit", min: 200, poids: 2, f(m, x, g, a) {
      // couloir très bas : il faut de tout petits sauts (appui bref) pour passer les piques
      const len = 8 + ((a() * 4) | 0), l = len + 4;
      sol(m, x, x + l * U, g);
      plafond(m, x + 2 * U, x + (2 + len) * U, yDe(g) - 2.4 * U);
      for (let i = 5; i < 2 + len - 1; i += 4) pique(m, x + i * U, yDe(g));
      return { l, g };
    } },
    { nom: "slalom", min: 300, poids: 2, f(m, x, g, a) {
      // piques au sol et au plafond en alternance
      const len = 12 + ((a() * 2) | 0) * 3, l = len + 4, yb = yDe(g) - 4.2 * U;
      sol(m, x, x + l * U, g);
      plafond(m, x + 2 * U, x + (2 + len) * U, yb);
      for (let i = 4, k = 0; i < 2 + len - 1; i += 3, k++) {
        if (k % 2 === 0) pique(m, x + i * U, yDe(g)); else pique(m, x + i * U, yb, true);
      }
      return { l, g };
    } },
    { nom: "plateformes", min: 350, poids: 2, f(m, x, g, a) {
      sol(m, x, x + 2 * U, g);
      const h1 = g + 1, h2 = g + 2;
      bloc(m, x + 3 * U, h1, 2 * U); bloc(m, x + 7 * U, h2, 2 * U); bloc(m, x + 11 * U, h1, 2 * U);
      if (a() < 0.6) boite(m, x + 8 * U, h2 + 1.5);
      sol(m, x + 15 * U, x + 18 * U, g);
      return { l: 18, g };
    } },
    { nom: "zigzag", min: 250, poids: 2, f(m, x, g, a) {
      // fines plateformes en zigzag au-dessus du vide
      sol(m, x, x + 2 * U, g);
      const hs = [g + 1, g + 2.5, g + 1, g + 2.5];
      let cx = x + 3.5 * U;
      hs.forEach((h, i) => {
        m.rects.push({ id: m.id++, x: cx, y: yDe(h), w: 2 * U, h: 0.5 * U, type: "bloc" });
        if (i === 1 && a() < 0.5) boite(m, cx + U, h + 2);
        cx += 3.5 * U;
      });
      sol(m, cx, cx + 3 * U, g);
      return { l: (cx - x) / U + 3, g };
    } },
    { nom: "trois-niveaux", min: 300, poids: 3, possible: (g) => g <= 1, f(m, x, g, a) {
      // trois étages : en bas (piques), au milieu, en haut (boîtes) — plateformes bien espacées, peu de piques en haut
      const l = 30;
      sol(m, x, x + l * U, g);
      const dalle = (x1, x2, h) => m.rects.push({ id: m.id++, x: x1, y: yDe(h), w: x2 - x1, h: 0.5 * U, type: "bloc" });
      dalle(x + 3 * U, x + 9 * U, g + 2.5); dalle(x + 16 * U, x + 22 * U, g + 2.5);
      dalle(x + 10 * U, x + 15 * U, g + 5); dalle(x + 23 * U, x + 28 * U, g + 5);
      pique(m, x + 12 * U, yDe(g)); pique(m, x + 25 * U, yDe(g));
      if (a() < 0.5) pique(m, x + 19 * U, yDe(g + 2.5));
      boite(m, x + 12.5 * U, g + 6.3);
      if (a() < 0.5) boite(m, x + 25.5 * U, g + 6.3);
      return { l, g };
    } },
    { nom: "souterrain", min: 400, poids: 2, possible: (g) => g >= 1, f(m, x, g, a) {
      // le sol s'enfonce : on passe dessous (petits sauts) ou dessus (sur le toit)
      const dg = Math.min(2, g), bas = g - dg;
      sol(m, x, x + 3 * U, g);
      sol(m, x + 3 * U, x + 19 * U, bas);
      m.rects.push({ id: m.id++, x: x + 5 * U, y: yDe(bas) - (dg + 0.5) * U - U, w: 11 * U, h: U, type: "bloc" });
      const toit = bas + dg + 1.5;
      if (dg === 2) { pique(m, x + 8 * U, yDe(bas)); pique(m, x + 12 * U, yDe(bas)); }
      // 30/11 : en haut, une rangée de piques et un pilier sur le toit → on est obligé de passer dessous ; l'objet est dessous
      for (let i = 6; i <= 14; i++) if (i < 10 || i > 11) pique(m, x + i * U, yDe(toit));
      m.rects.push({ id: m.id++, x: x + 10 * U, y: yDe(toit + 2), w: 2 * U, h: 2 * U, type: "bloc" });
      boite(m, x + 10 * U, bas + 1.2);
      let cx = x + 19 * U;
      for (let k = bas + 1; k <= g; k++) { sol(m, cx, cx + 2 * U, k); cx += 2 * U; }
      sol(m, cx, cx + U, g);
      return { l: (cx - x) / U + 1, g };
    } },
    { nom: "eboulement", min: 150, poids: 2, f(m, x, g, a) {
      // des cubes se détachent du plafond juste avant qu'on arrive : on saute par-dessus une fois tombés
      const l = 18, yb = yDe(g) - 5 * U;
      sol(m, x, x + l * U, g);
      plafond(m, x + 2 * U, x + 16 * U, yb);
      [5, 10, 14].forEach((i) => m.tombants.push({ id: m.id++, x: x + i * U, y0: yb, yFin: yDe(g) - U, w: U, h: U }));
      return { l, g };
    } },
    { nom: "ascenseurs", min: 200, poids: 2, f(m, x, g, a) {
      // plateformes qui montent et descendent au-dessus du vide
      sol(m, x, x + 2 * U, g);
      let cx = x + 3.5 * U;
      for (let i = 0; i < 3; i++) {
        m.mobiles.push({ id: m.id++, x: cx, w: 3 * U, h: 0.5 * U, yc: yDe(g + 0.5), amp: 1.5 * U, P: 2.2 + a() * 0.6, ph: a() * 6.283 });
        cx += 4.5 * U;
      }
      sol(m, cx, cx + 3 * U, g);
      return { l: (cx - x) / U + 3, g };
    } },
    { nom: "effondrement", min: 120, poids: 2, f(m, x, g, a) {
      // pont de dalles fissurées : elles tombent juste après notre passage
      sol(m, x, x + 2 * U, g);
      let cx = x + 2 * U;
      for (let i = 0; i < 12; i++) {
        if (i === 6) { cx += 2 * U; continue; }
        m.fragiles.push({ id: m.id++, x: cx, y: yDe(g), w: U, h: 0.4 * U });
        cx += U;
      }
      sol(m, cx, cx + 3 * U, g);
      return { l: (cx - x) / U + 3, g };
    } },
    { nom: "gravite", min: 300, poids: 0, possible: (g) => g <= 1, f(m, x, g, a) { // (désactivé : une seule partie à l'envers par course)
      // un portail retourne le cube : il court au plafond (trous et piques), un second portail le remet à l'endroit
      const l = 34, yb = yDe(g) - 4.5 * U;
      sol(m, x, x + l * U, g);
      plafond(m, x + 3 * U, x + 10 * U, yb); plafond(m, x + 12 * U, x + 20 * U, yb); plafond(m, x + 22.5 * U, x + 31 * U, yb);
      m.portails.push({ id: m.id++, x: x + 3.5 * U, haut: yb, bas: yDe(g), grav: -1 });
      pique(m, x + 15 * U, yb, true); pique(m, x + 16 * U, yb, true); pique(m, x + 26 * U, yb, true);
      if (a() < 0.5) boite(m, x + 7 * U, g + 2.5);
      m.portails.push({ id: m.id++, x: x + 30 * U, haut: yb, bas: yDe(g), grav: 1 });
      return { l, g };
    } },
    { nom: "envers", min: 250, poids: 2, f(m, x, g, a) {
      // entrée d'une partie du parcours À L'ENVERS : les obstacles habituels, retournés, au plafond
      const l = 9;
      sol(m, x, x + l * U, g);
      solHaut(m, x + U, x + l * U, g);
      m.portails.push({ id: m.id++, x: x + 2 * U, haut: MIROIR - yDe(g), bas: yDe(g), grav: -1 });
      m.envers = 1;
      m.enversFin = x + (m.longEnvers || 120) * U - 12 * U; // fin de la partie à l'envers (avant la sortie)
      return { l, g };
    } },
    { nom: "tapis", min: 100, poids: 2, f(m, x, g, a) {
      // tapis roulants : vers l'avant (on file) puis vers l'arrière (on rame)
      const l = 17;
      sol(m, x, x + l * U, g);
      m.tapis.push({ id: m.id++, x: x + U, w: 6 * U, y: yDe(g), dir: 1 });
      pique(m, x + 9 * U, yDe(g)); pique(m, x + 10 * U, yDe(g));
      m.tapis.push({ id: m.id++, x: x + 12 * U, w: 5 * U, y: yDe(g), dir: -1 });
      pique(m, x + 14 * U, yDe(g));
      return { l, g };
    } },
    { nom: "mur-rebond", min: 250, poids: 2, possible: (g) => g <= 1, f(m, x, g, a) {
      // mur trop haut pour un seul saut : on rebondit contre lui (garder appuyé)
      const l = 13;
      sol(m, x, x + l * U, g);
      m.rects.push({ id: m.id++, x: x + 5 * U, y: yDe(g + 6), w: 2 * U, h: 6 * U, type: "rebond" });
      if (a() < 0.5) boite(m, x + 6 * U, g + 7.5);
      return { l, g };
    } },
    { nom: "lasers", min: 200, poids: 2, f(m, x, g, a) {
      // rayons qui s'allument en alternance : celui du bas (sauter) ou celui du haut (rester bas)
      const l = 22, P = 1.4, ph = a() * 6.283;
      sol(m, x, x + l * U, g);
      [5, 16].forEach((i, k) => { // deux portes bien éloignées : le temps de se replacer entre les deux
        const f = ph + k * 1.7;
        m.lasers.push({ id: m.id++, x: x + i * U + 12, w: 6, y1: yDe(g) - 1.6 * U, y2: yDe(g), P, ph: f });
        m.lasers.push({ id: m.id++, x: x + i * U + 12, w: 6, y1: yDe(g) - 5 * U, y2: yDe(g) - 2.2 * U, P, ph: f + Math.PI });
      });
      return { l, g };
    } },
    { nom: "pendules", min: 300, poids: 2, f(m, x, g, a) {
      // boules à piques qui se balancent juste au-dessus du sol : rester bas passe toujours,
      // mais la boîte « ? » entre les deux demande de sauter au bon moment
      const l = 16, yb = yDe(g) - 7.3 * U;
      sol(m, x, x + l * U, g);
      plafond(m, x + 3 * U, x + 13 * U, yb);
      [5.5, 10.5].forEach((i) => m.pendules.push({ id: m.id++, x: x + i * U, py: yb, L: 6 * U, amp: 0.7, P: 2.4, ph: a() * 6.283, r: 13 }));
      boite(m, x + 8 * U, g + 2.3);
      return { l, g };
    } },
    { nom: "porte", min: 150, poids: 2, f(m, x, g, a) {
      // un interrupteur sur un socle ouvre la porte ; sinon elle finit par s'ouvrir… après une attente
      const l = 13;
      sol(m, x, x + l * U, g);
      bloc(m, x + 3 * U, g + 2, 2 * U, 2);
      const porte = { id: m.id++, x: x + 9 * U, y: -400, w: 0.6 * U, h: yDe(g) + 400 };
      m.portes.push(porte);
      m.boutons.push({ id: m.id++, x: x + 3.5 * U, y: yDe(g + 2), w: U, porte: porte.id });
      return { l, g };
    } },
    { nom: "bulles", min: 250, poids: 2, f(m, x, g, a) {
      // grand vide : chaque bulle touchée donne un saut de plus (rappuyer en l'air)
      sol(m, x, x + 2 * U, g);
      const b = [[7, 2.5], [12.5, 3], [18, 2.5]];
      b.forEach(([i, h]) => m.bulles.push({ id: m.id++, x: x + i * U, y: yDe(g + h) }));
      sol(m, x + 21 * U, x + 24 * U, g);
      return { l: 24, g };
    } },
    { nom: "deux-voies", min: 200, poids: 2, possible: (g) => g <= 2, f(m, x, g, a) {
      // en haut (plateforme abaissée le 30/11) : piques espacés et objet ; en bas : tapis qui accélère
      const l = 20;
      sol(m, x, x + l * U, g);
      m.rects.push({ id: m.id++, x: x + 3 * U, y: yDe(g + 2.8), w: 14 * U, h: 0.5 * U, type: "bloc" });
      [7, 13].forEach((i) => pique(m, x + i * U, yDe(g + 2.8)));
      m.tapis.push({ id: m.id++, x: x + 3 * U, w: 14 * U, y: yDe(g), dir: 1 });
      if (a() < 0.6) boite(m, x + 12.5 * U, g + 4.8);
      return { l, g };
    } },
    { nom: "sombre", min: 200, poids: 0.7, f(m, x, g, a) { // (poids partagé avec sombre-couloir et sombre-secret depuis le 30/11)
      // zone sombre : seul un halo autour du cube éclaire
      const l = 21;
      sol(m, x, x + l * U, g);
      m.sombres.push({ id: m.id++, x: x + 2 * U, w: 18 * U });
      pique(m, x + 5 * U, yDe(g)); pique(m, x + 9 * U, yDe(g)); pique(m, x + 10 * U, yDe(g));
      bloc(m, x + 13 * U, g + 1); pique(m, x + 17 * U, yDe(g));
      // 30/11 : depuis le cube, une bulle mène à une plateforme haute avec un objet
      m.bulles.push({ id: m.id++, x: x + 15.2 * U, y: yDe(g + 2.8) });
      m.rects.push({ id: m.id++, x: x + 16.5 * U, y: yDe(g + 4.2), w: 4 * U, h: 0.5 * U, type: "bloc", fixe: true });
      boite(m, x + 18.5 * U, g + 5);
      return { l, g };
    } },
    { nom: "sombre-couloir", min: 200, poids: 0.7, f(m, x, g, a) {
      // 30/11 : couloir sombre sous un plafond : pique en bas, pique pendu au plafond, pique en bas ; à la sortie une bulle vers l'objet
      const l = 22;
      sol(m, x, x + l * U, g);
      m.sombres.push({ id: m.id++, x: x + 2 * U, w: 18 * U });
      plafond(m, x + 4 * U, x + 18 * U, yDe(g + 3.4));
      pique(m, x + 7 * U, yDe(g)); pique(m, x + 11 * U, yDe(g + 3.4), true); pique(m, x + 14 * U, yDe(g));
      m.bulles.push({ id: m.id++, x: x + 18.5 * U, y: yDe(g + 1.8) });
      boite(m, x + 18.5 * U, g + 3.2);
      return { l, g };
    } },
    { nom: "sombre-secret", min: 200, poids: 0.7, possible: (g) => g >= 3, f(m, x, g, a) {
      // 30/11 : zone sombre, cubes et piques en haut ; entrée cachée : un puits d'un bloc entre deux piliers mène à un petit
      // souterrain secret (objet dessous) qui remonte plus loin. Par le haut, on saute les deux piliers d'un coup.
      const l = 28, fond = g - 2.4;
      m.sombres.push({ id: m.id++, x: x + 1 * U, w: 26 * U });
      sol(m, x, x + 11 * U, g);
      bloc(m, x + 4 * U, g + 1); pique(m, x + 7 * U, yDe(g));
      bloc(m, x + 10 * U, g + 1.5, U, 1.5);                    // pilier 1
      sol(m, x + 11 * U, x + 20 * U, fond);                    // sol du souterrain (puits de 11 à 12)
      bloc(m, x + 12.3 * U, g + 1.5, U, 2.5);                    // pilier 2 (descend jusqu'au plafond du souterrain)
      bloc(m, x + 13.3 * U, g, 5.7 * U, 1);                        // dalle au-dessus du souterrain
      bloc(m, x + 16 * U, g + 1);
      boite(m, x + 17 * U, fond + 0.8);                        // objet dans le souterrain
      sol(m, x + 20 * U, x + 22 * U, g - 1.2);                 // marche pour remonter
      sol(m, x + 22 * U, x + l * U, g);
      pique(m, x + 25.5 * U, yDe(g));
      return { l, g };
    } },
    { nom: "vaisseau", min: 350, poids: 4, f(m, x, g, a) {
      // le cube devient un VAISSEAU (triangle) : appuyer = monter, relâcher = descendre.
      // Couloir entre sol et plafond : scies qui flottent, cubes en lévitation, passages serrés,
      // portes laser, zigzags.
      const sol0 = yDe(g), haut = sol0 - 8 * U, milieu = sol0 - 4 * U - U / 2;
      const yN = (n) => sol0 - n * U; // hauteur n (en blocs) au-dessus du sol du couloir
      const fixe = (x1, w, n1, n2) => m.rects.push({ id: m.id++, x: x1, y: yN(n2), w, h: (n2 - n1) * U, type: "bloc", fixe: true });
      m.portails.push({ id: m.id++, x: x + 3 * U, haut, bas: sol0, mode: "vaisseau" });
      let cx = x + 7 * U;
      // longueur voulue (en blocs) : un quart de la course quand c'est LA partie vaisseau
      const longueur = m.longVaisseau || 100;
      // situations tirées dans les SETS VAISSEAU : jamais deux situations du même set à la suite
      let precedent = -1;
      while (cx - x < (longueur - 30) * U) {
        let s = (a() * (SETS_VAISSEAU.length - (precedent < 0 ? 0 : 1))) | 0;
        if (precedent >= 0 && s >= precedent) s++;
        precedent = s;
        const set = SETS_VAISSEAU[s], situ = set.liste[(a() * set.liste.length) | 0];
        m.reperes.push({ x: cx, g, nom: "vaisseau-" + set.nom + "-" + situ.nom, mode: "vaisseau", yv: milieu });
        cx += (situ.f(set.aides(m, sol0, a), cx) + 2) * U;
      }
      m.portails.push({ id: m.id++, x: cx + 2 * U, haut, bas: sol0, mode: "cube" });
      const l = Math.ceil((cx - x) / U) + 6;
      sol(m, x, x + l * U, g);
      plafond(m, x + 3 * U, cx + 3 * U, haut);
      return { l, g };
    } },
    { nom: "tremplin", min: 450, poids: 3, f(m, x, g, a) {
      const r = a();
      if (g === 0 && r < 0.25) {
        // le tremplin fait monter sur un sol 3 niveaux plus haut
        sol(m, x, x + 4 * U, 0); tremplin(m, x + 1.5 * U, 0);
        sol(m, x + 4 * U, x + 8 * U, 3);
        return { l: 8, g: 3 };
      }
      if (r < 0.7) {
        // le tremplin donne accès à une plateforme haute : un petit passage gardé
        // (scie, porte laser ou piques) protège une boîte « ? » au bout
        const l = 20, h = g + 5;
        sol(m, x, x + l * U, g); tremplin(m, x + 1.5 * U, g);
        dalle(m, x + 6 * U, x + 18 * U, h);
        pique(m, x + 9 * U, yDe(g)); pique(m, x + 13 * U, yDe(g));
        const garde = a();
        // les gardiens repoussent en arrière : sans bien jouer, on retombe de la plateforme
        if (garde < 0.34) { pique(m, x + 11 * U, yDe(h)); pique(m, x + 12 * U, yDe(h)); m.piques.slice(-2).forEach((p) => (p.repousse = true)); }
        else if (garde < 0.67) {
          const ph = a() * 6.283;
          m.lasers.push({ id: m.id++, x: x + 12 * U + 12, w: 6, y1: yDe(h) - 1.6 * U, y2: yDe(h), P: 1.4, ph, repousse: true });
          m.lasers.push({ id: m.id++, x: x + 12 * U + 12, w: 6, y1: yDe(h) - 5 * U, y2: yDe(h) - 2.2 * U, P: 1.4, ph: ph + Math.PI, repousse: true });
        } else m.pendules.push({ id: m.id++, x: x + 12 * U, py: yDe(h) - 6.9 * U, L: 6 * U, amp: 0.7, P: 2.4, ph: a() * 6.283, r: 13 });
        boite(m, x + 16 * U, h + 1.2);
        return { l, g };
      }
      sol(m, x, x + 10 * U, g); tremplin(m, x + 1.5 * U, g);
      for (let i = 3; i < 8; i++) pique(m, x + i * U, yDe(g));
      return { l: 10, g };
    } },
    { nom: "anneau", min: 600, poids: 1, f(m, x, g, a) {
      sol(m, x, x + 2 * U, g); anneau(m, x + 5.5 * U, g + 3); sol(m, x + 10 * U, x + 13 * U, g);
      return { l: 13, g };
    } },
    { nom: "double", min: 200, poids: 2, possible: (g) => g <= 2, f(m, x, g, a) {
      // en bas : des piques à sauter sous un plafond ; en haut : une plateforme (avec une boîte)
      sol(m, x, x + 15 * U, g);
      m.rects.push({ id: m.id++, x: x + 3 * U, y: yDe(g) - 3.9 * U, w: 10 * U, h: 0.9 * U, type: "bloc" });
      pique(m, x + 5 * U, yDe(g)); pique(m, x + 9 * U, yDe(g));
      boite(m, x + 8 * U, g + 4.6);
      return { l: 15, g };
    } },
  ];

  // ============================================================
  //  SETS DE MOTIFS (8 sets × 10 motifs, réglés en simulation avec Denis)
  //  Chaque motif est écrit en blocs depuis son début, sol au niveau 0.
  //  Les positions horizontales sont mises à l'échelle de la vitesse du moment (k),
  //  pour que les temps (fenêtres de saut) restent ceux réglés en simulation.
  // ============================================================
  function aides(m, x0, g0, k) {
    const X = (x) => x0 + (x - x0) * k, W = (w) => w * k, id = () => m.id++, Y = (g) => yDe(g0 + g);
    const h = {
      m, k, // k : échelle de vitesse (les sets qui font bouger des choses à une vitesse donnée s'en servent)
      sol: (x1, x2, g) => m.rects.push({ id: id(), x: X(x1), y: Y(g), w: W(x2 - x1), h: H + 300 - Y(g), type: "sol" }),
      pilier: (x, gb, n, w) => m.rects.push({ id: id(), x: X(x), y: Y(gb + n), w: W((w || 1) * U), h: n * U, type: "bloc" }),
      rebond: (x, gb, n, w) => m.rects.push({ id: id(), x: X(x), y: Y(gb + n), w: W((w || 1) * U), h: n * U, type: "rebond" }), // mur à rebond (set 16) : posé au niveau gb, haut de n ; collé contre en l'air, appui = on remonte (4 fois)
      pilierHaut: (x, gBas, w) => m.rects.push({ id: id(), x: X(x), y: -400, w: W((w || 1) * U), h: Y(gBas) + 400, type: "plafond", suspendu: true }),
      dalle: (x1, x2, g) => m.rects.push({ id: id(), x: X(x1), y: Y(g), w: W(x2 - x1), h: 0.5 * U, type: "bloc", fixe: true }),
      traverse: (x1, x2, g) => m.rects.push({ id: id(), x: X(x1), y: Y(g), w: W(x2 - x1), h: 0.5 * U, type: "bloc", fixe: true, traverse: true }),
      pique: (x, g) => m.piques.push({ id: id(), x: X(x), y: Y(g), bas: false }),
      piqueHaut: (x, gBas) => m.piques.push({ id: id(), x: X(x), y: Y(gBas), bas: true }),
      // stalactite (course) : pend sous le plafond (gHaut) ; le jeu la fait tomber quand le premier est passé, elle devient
      // alors le pique au sol (caché jusque-là). En solo : simple pique au sol.
      stalactite: (x, gHaut, g) => {
        if (!m.course) return m.piques.push({ id: id(), x: X(x), y: Y(g), bas: false });
        const sol = { id: id(), x: X(x), y: Y(g), bas: false, cache: true };
        m.piques.push(sol, { id: id(), x: X(x), y: Y(gHaut), bas: true, stal: sol.id });
      },
      bulle: (x, g) => m.bulles.push({ id: id(), x: X(x), y: Y(g) }),
      sombre: (x1, x2) => m.sombres.push({ id: id(), x: X(x1), w: W(x2 - x1) }), // zone sombre (set 10)
      // éboulement (set 12) : bloc qui tombe du plafond (dessous au niveau gHaut) jusqu'au niveau gFin ; dalles fragiles ; plateforme mobile
      tombant: (x, gHaut, gFin, w, h, o) => m.tombants.push(Object.assign({ id: id(), x: X(x), y0: Y(gHaut), yFin: Y(gFin) - (h || 1) * U, w: (w || 1) * U, h: (h || 1) * U }, o || {})),
      // o.cree (set 16) : la dalle se crée case par case (toutes les cdt s) quand on arrive à cree blocs avant ; o.solide : ne cède pas
      fragile: (x, g, w, o) => { const l = [], vg = o && o.dt ? id() : null, cg = o && o.cree != null ? id() : null; for (let i = 0; i < (w || 1); i++) { const f = Object.assign({ id: id(), x: X(x) + i * U, y: Y(g), w: U, h: 0.4 * U }, o || {}); if (vg != null) Object.assign(f, { vague: vg, k: o.inverse ? (w || 1) - 1 - i : i, debut: X(x) - (o.avance || 0) * U }); if (cg != null) Object.assign(f, { cg, ck: o.creeInverse ? (w || 1) - 1 - i : i, cx: X(x) - o.cree * U * k, cdt: o.cdt || 0.08 }); m.fragiles.push(f); l.push(f); } return l; }, // o.dt : s'effondre en vague (une case toutes les dt s)
      mobile: (x, g, w, amp, P, ph, o) => m.mobiles.push(Object.assign({ id: id(), x: X(x), w: W((w || 3) * U), h: 0.5 * U, yc: Y(g), amp: (amp || 1.5) * U, P: P || 2.2, ph: ph || 0 }, o || {})), // o.traverse : on la traverse par le bas (ascenseur qui redescend sans écraser)
      // porte laser verticale (niveaux g1 → g2) et laser horizontal (niveau g) : clignotent (P, ph), options o (toujours, suit, seuil, repousse)
      laser: (x, g1, g2, P, ph, o) => m.lasers.push(Object.assign({ id: id(), x: X(x) + 12, w: 6, y1: Y(g2), y2: Y(g1), P: P || 1.4, ph: ph || 0 }, o || {})),
      laserH: (x1, x2, g, P, ph, o) => m.lasersH.push(Object.assign({ id: id(), x: X(x1), w: W(x2 - x1), y: Y(g), P: P || 1.8, ph: ph || 0 }, o || {})),
      // lasers poursuivants (set 11) : quand le cube passe x1, deux lasers verticaux (niveaux g1 → g2) s'allument « recul » blocs
      // derrière lui et avancent k fois plus vite que la vitesse normale ; ils s'arrêtent en x2
      chasse: (x1, x2, g1, g2, k, recul) => m.chasses.push({ id: id(), x: X(x1), x2: X(x2), y1: Y(g2), y2: Y(g1), k: k || 1.1, recul: (recul || 3.5) * U }),
      objet: (x, g) => m.boites.push({ id: id(), x: X(x), y: Y(g) }),
      scie: (x, g, amp, P, ph) => m.scies.push({ id: id(), x: X(x), yc: Y(g), amp: (amp || 0) * U, P: P || 2, ph: ph || 0, r: 14 }),
      // scie qui va et vient horizontalement (amplitude ax blocs), synchronisée : démarre quand on arrive à dist blocs
      scieH: (x, g, ax, P, ph, dist) => m.scies.push({ id: id(), x: X(x), yc: Y(g), amp: 0, ax: ax * U * k, P: P || 2, ph: ph || 0, r: 14, sync: true, dist: (dist || 8) * U * k }),
      scieSync: (x, g, amp, P, ph, dist) => m.scies.push({ id: id(), x: X(x), yc: Y(g), amp: (amp || 0) * U, P: P || 2, ph: ph || 0, r: 14, sync: true, dist: (dist || 8) * U * k }),
      pendule: (x, gPivot, L, amp, P, ph) => m.pendules.push({ id: id(), x: X(x), py: Y(gPivot), L: L * U, amp, P, ph: ph || 0, r: 13 }),
      penduleSync: (x, gPivot, L, amp, P, ph, dist) => m.pendules.push({ id: id(), x: X(x), py: Y(gPivot), L: L * U, amp, P, ph: ph || 0, r: 13, sync: true, dist: (dist || 8) * U * k }),
      tapis: (x1, x2, g, dir) => m.tapis.push({ id: id(), x: X(x1), w: W(x2 - x1), y: Y(g), dir }),
      tremplin: (x, g) => m.tremplins.push({ id: id(), x: X(x), y: Y(g) }),
      // porte verte : tombe du plafond (niveau gHaut) jusqu'au sol derrière le premier qui passe ; les suivants attendent 1 s contre elle
      porteVerte: (x, gHaut) => m.vertes.push({ id: id(), x: X(x), y: Y(gHaut), w: 0.6 * U, h: Y(0) - Y(gHaut), fermee: false }),
      // porte à interrupteur (set 15) : fermée du haut de l'écran jusqu'au sol g ; le bouton (posé au niveau gb) l'ouvre, sinon elle s'ouvre après une attente
      porte: (x, g, xb, gb, gHaut, o) => { const y0 = gHaut != null ? Y(gHaut) : -400, p = Object.assign({ id: id(), x: X(x), y: y0, w: 0.6 * U, h: Y(g) - y0 }, o || {}); m.portes.push(p); if (xb != null) m.boutons.push({ id: id(), x: X(xb), y: Y(gb), w: U, porte: p.id, dessous: !!(o && o.dessous) }); return p; },
      bouton: (xb, gb, p, o) => m.boutons.push(Object.assign({ id: id(), x: X(xb), y: Y(gb), w: U, porte: p.id }, o || {})), // bouton de plus (o.dessous : sous une plateforme, on l'appuie de la tête)
      // motif « à choix » : on ne place que les emplacements tirés (v = liste d'indices)
      place: (x, v, slots) => (v || []).forEach((i) => { const [c, g] = slots[i]; h.objet(x + c * U, g + 0.5); }),
    };
    return h;
  }
  // SETS VAISSEAU (04/12/2026) : 6 sets de 10 situations (source : outils/neon-dash/motifs/vaisseau.js).
  // Chaque situation f(v, x) pose ses obstacles dans le couloir (sol au niveau 0, plafond au niveau 8) et renvoie sa longueur.
  const SETS_VAISSEAU = (() => {

    function aides(m, sol0, a) {
      const yN = (n) => sol0 - n * U;
      return {
        U, a, yN, m,
        fixe: (x, w, n1, n2) => m.rects.push({ id: m.id++, x, y: yN(n2), w, h: (n2 - n1) * U, type: "bloc", fixe: true }),
        pique: (x, n, bas) => m.piques.push({ id: m.id++, x, y: yN(n), bas: !!bas }),
        scie: (x, n, amp, P, ph, r) => m.scies.push({ id: m.id++, x, yc: yN(n), amp: amp * U, P: P || 1.6, ph: ph || 0, r: r || 14 }),
        scieH: (x, n, ax, P, ph, r) => m.scies.push({ id: m.id++, x, yc: yN(n), amp: 0, ax: ax * U, P: P || 2, ph: ph || 0, r: r || 14 }), // va et vient de gauche à droite
        laser: (x, n1, n2, P, ph, o) => m.lasers.push(Object.assign({ id: m.id++, x: x + 12, w: 6, y1: yN(n2), y2: yN(n1), P: P || 1.4, ph: ph || 0 }, o || {})), // o : { toujours }
        laserH: (x, w, n, P, ph, o) => m.lasersH.push(Object.assign({ id: m.id++, x, w: w * U, y: yN(n), P: P || 1.8, ph: ph || 0 }, o || {})),
        courant: (x, w, f, n1, n2) => m.courants.push({ id: m.id++, x, w: w * U, y1: yN(n2 == null ? 8 : n2), y2: yN(n1 || 0), f }),
        anneau: (x, n) => m.anneauxV.push({ id: m.id++, x, y: yN(n), r: 0.9 * U }),
        boite: (x, n) => m.boites.push({ id: m.id++, x, y: yN(n) }), // objet « ? » (centre au niveau n)
        bouge: (x, n1, n2, w, amp, P, ph) => m.mobiles.push({ id: m.id++, x, w: w * U, h: (n2 - n1) * U, yc: yN(n2), amp: amp * U, P: P || 3, ph: ph || 0 }), // bloc (n1 → n2) qui monte et descend
      };
    }
    // couloir dont le centre suit `chemin` (un point tous les `pas` blocs), de demi-hauteur `demi`
    const couloir = (v, x, chemin, demi, pas) => chemin.forEach((c, i) => {
      const d = typeof demi === "function" ? demi(i) : demi;
      v.fixe(x + i * pas * U, pas * U, 0, c - d); v.fixe(x + i * pas * U, pas * U, c + d, 8);
    });
    const S = (nom, f) => ({ nom, f });
    // piques tout le long du sol et du plafond, de a à b : impossible de passer collé au sol ou au plafond
    const ras = (v, x, a, b) => { for (let i = a; i < b; i++) { v.pique(x + i * U, 0); v.pique(x + i * U, 8, true); } };

    const SCIES = [
      S("Scies", (v, x) => { for (let i = 0; i < 3; i++) v.scie(x + (3 + i * 4.5) * U, 4, 4 - 14 / U, 1.6 + v.a() * 0.8, v.a() * 6.283); return 16; }),
      S("Vague de scies", (v, x) => { [2, 4.5, 7, 12, 14.5, 17].forEach((i, k) => v.scie(x + i * U, 4, 3.4, 3.6, k * 0.7)); return 20; }), // lente ; deux vagues de 3 avec un espace au milieu pour souffler
      S("Scies en quinconce", (v, x) => { for (let i = 0; i < 6; i++) v.scie(x + (2.5 + i * 3.6) * U, i % 2 ? 8 : 0, 0, 1, 0, 70); v.m.scies.slice(-6).forEach((o) => (o.pousse = 0.4)); return 22; }), // grosses scies à moitié dans le sol et le plafond, en alternance ; elles repoussent moins
      S("Scie géante", (v, x) => { v.scie(x + 8 * U, 4, 2.5, 3, 0, 42); ras(v, x, 4, 13); return 16; }),
      S("Scies en duo", (v, x) => { for (let i = 0; i < 3; i++) { v.scie(x + (3 + i * 7.5) * U, 4, 3.2, 6, i * 1.2); v.scie(x + (3 + i * 7.5) * U, 4, 3.2, 6, i * 1.2 + Math.PI); /* lentes et espacées (04/12) */ } return 21; }),
      S("Scies au ras", (v, x) => { for (let i = 0; i < 9; i++) { v.scie(x + (2 + i * 2) * U, 0, 0, 1, 0, 18); v.scie(x + (2 + i * 2) * U, 8, 0, 1, 0, 18); }
        [[5, 2.2], [11, 5.8], [17, 2.2]].forEach(([i, n], k) => v.scieH(x + i * U, n, 1.8, 4.5, k * 1.5)); return 21; }), // slalom : bas, haut, bas (scies lentes qui vont et viennent)
      S("Escalier de scies", (v, x) => { // un escalier de scies du plafond au sol, qui vont et viennent : des trous s'ouvrent tour à tour entre deux scies voisines
        for (let i = 0; i < 8; i++) v.scieH(x + (3 + i * 3) * U, 7.5 - i, 1, 4, i * Math.PI, 16); return 27; }), // très étalé sur la longueur : grands trous (sans piques)
      S("Murs de scies", (v, x) => { // deux murs de grosses scies qui vont et viennent de gauche à droite, avec un seul trou pour passer
        [[5, 5], [14, 1]].forEach(([i, trou], k) => [1, 3, 5, 7].forEach((n) => { if (n !== trou) v.scieH(x + i * U, n, 1.5, 3, k * 1.5, 30); })); return 19; }),
      S("Couloir de scies", (v, x) => { couloir(v, x + U, [4, 4, 4, 4, 4, 4, 4], 2.6, 3); // haut-bas, gauche-droite, haut-bas, bien écartées
        v.scie(x + 4 * U, 4, 1.6, 1.3, 0); v.scieH(x + 11 * U, 4, 1.5, 1.5, 0); v.scie(x + 18 * U, 4, 1.6, 1.3, 1.5); return 23; }),
      S("Grille de scies", (v, x) => { [[3, 2], [3, 6], [8, 4], [13, 2], [13, 6], [18, 4]].forEach(([i, n]) => v.scie(x + i * U, n, 0.6, 1.2, i, 18)); return 21; }),
    ];

    const LASERS = [
      S("Portes laser", (v, x) => { const ph = v.a() * 6.283; [4, 15].forEach((i, q) => { v.laser(x + i * U, 0, 4, 1.4, ph + q * 1.7); v.laser(x + i * U, 4, 8, 1.4, ph + q * 1.7 + Math.PI); }); return 20; }),
      S("Lasers horizontaux", (v, x) => { v.laserH(x, 21, 3.5, 1.8, 0, { suit: true }); v.laserH(x, 21, 0.17, 1.8, 0, { toujours: true }); v.laserH(x, 21, 7.83, 1.8, 0, { toujours: true }); return 22; }),
      S("Portes dans le vent", (v, x) => { // 3 portes (moitiés haute et basse à tour de rôle) dans un courant d'air qui pousse vers le bas
        v.courant(x + U, 19, 1100); [5, 11, 17].forEach((i, q) => { v.laser(x + i * U, 0, 4, 3, q * 1.7); v.laser(x + i * U, 4, 8, 3, q * 1.7 + Math.PI); }); return 21; }), // clignotement lent (3 s)
      S("Anneaux contre le suiveur", (v, x) => { // laser qui suit la hauteur + anneaux en zigzag : aller d'un anneau à l'autre esquive le tir
        v.laserH(x, 21, 4, 1.8, 0, { suit: true }); v.laserH(x, 21, 0.17, 1.8, 0, { toujours: true }); v.laserH(x, 21, 7.83, 1.8, 0, { toujours: true });
        [[4, 6], [9, 2], [14, 6], [19, 2]].forEach(([i, n]) => v.anneau(x + i * U, n)); return 22; }),
      S("Portes et piliers", (v, x) => { [5, 14].forEach((i, q) => { v.fixe(x + (i - 2) * U, U, 0, 2); v.fixe(x + (i + 2) * U, U, 6, 8); v.laser(x + i * U, 0, 4, 1.4, q * 1.7); v.laser(x + i * U, 4, 8, 1.4, q * 1.7 + Math.PI); }); return 19; }),
      S("Deux voies", (v, x) => { // 1re porte : bas toujours allumé, haut jamais ; entre les portes, la ligne du milieu clignote ; 2e porte comme avant
        v.laserH(x, 5.5, 4, 1.8, 0, { toujours: true }); v.laserH(x + 5.5 * U, 7, 4, 1.8, 0); v.laserH(x + 12.5 * U, 7.5, 4, 1.8, 0, { toujours: true });
        v.laser(x + 5 * U, 0, 4, 1.4, 0, { toujours: true }); v.laser(x + 12 * U, 0, 4, 1.4, 1.7); v.laser(x + 12 * U, 4, 8, 1.4, 1.7 + Math.PI); return 21; }),
      S("Double suiveur", (v, x) => { v.laserH(x, 21, 2.5, 1.8, 0, { suit: true }); v.laserH(x, 21, 5.5, 1.8, Math.PI, { suit: true, decal: 1 }); return 22; }), // deux suiveurs en quinconce : le 2e part 1 s après le 1er
      S("Couloir de lasers", (v, x) => { // petit couloir qui rétrécit, des lasers toujours allumés le long des murs
        const demi = (i) => 3 - i * 0.25; couloir(v, x + U, [4, 4, 4, 4, 4, 4, 4], demi, 3);
        for (let i = 0; i < 7; i++) { const d = demi(i); v.laserH(x + (1 + i * 3) * U, 3, 4 - d + 0.17, 1.8, 0, { toujours: true }); v.laserH(x + (1 + i * 3) * U, 3, 4 + d - 0.17, 1.8, 0, { toujours: true }); }
        return 23; }),
      S("Lasers qui bougent", (v, x) => { // lasers verticaux toujours allumés (3 blocs) qui montent et descendent, décalés : passer quand ils s'écartent
        [4, 12, 20].forEach((i, q) => v.laser(x + i * U, 2.5, 5.5, 1, 0, { toujours: true, amp: 2.5 * U, Pm: 3.2, phm: q * 2.2 })); return 23; }), // 3 lasers bien espacés, plus lents
      S("Escalier laser", (v, x) => { [[3, 0, 5], [8, 2, 7], [13, 3, 8], [18, 0, 5]].forEach(([i, n1, n2]) => { v.laser(x + i * U, n2, 8, 1, 0); if (n1 > 0) v.laser(x + i * U, 0, n1, 1, 0); }); [[4.5, 6.5], [14.5, 1.5], [19.5, 6.5]].forEach(([i, n]) => v.anneau(x + i * U, n)); return 21; }), // anneaux juste derrière les grands lasers : tentants, mais touché par un laser, l'anneau ne marche pas
    ];

    const SERRE = [
      S("Passage serré", (v, x) => { const ch = []; let c = 4; for (let i = 0; i < 7; i++) { c = Math.max(3, Math.min(5, c + (v.a() < 0.5 ? -0.5 : 0.5))); ch.push(c); } couloir(v, x + U, ch, (i) => 2.25 - (1.05 * i) / (ch.length - 1), 3); return 2 + ch.length * 3; }), // se resserre jusqu'à 2,4 blocs à la fin
      S("Zigzag", (v, x) => { // monte puis descend en se resserrant jusqu'à 2,2 blocs ; dans la descente, le bas n'est pas un escalier : blocs qui alternent
        const ch = [3, 3.5, 4, 4.5, 5, 5, 4.5, 4, 3.5, 3], alterne = [0, 0, 0, 0, 0, 0, 0.7, -0.3, 0.3, -0.2];
        ch.forEach((c, i) => { const d = 2.25 - (1.15 * i) / (ch.length - 1); v.fixe(x + (1 + i * 3) * U, 3 * U, 0, c - d + alterne[i]); v.fixe(x + (1 + i * 3) * U, 3 * U, c + d, 8); });
        return 2 + ch.length * 3; }),
      S("Vague", (v, x) => { const ch = []; for (let i = 0; i < 12; i++) ch.push(4 + 1.6 * Math.sin(i * 0.7)); couloir(v, x + U, ch, 1.8, 2); return 26; }),
      S("Montée", (v, x) => { // le bas monte en escalier régulier ; le haut n'est pas un escalier : certains blocs descendent plus bas ; se resserre jusqu'à 2,2 blocs
        const creux = [0, 0.9, 0, 0.8, 0, 0, 0.5, 0, 0, 0];
        for (let i = 0; i < 10; i++) { const c = 2.2 + i * 0.4, d = 1.8 - (0.7 * i) / 9; v.fixe(x + (1 + i * 2) * U, 2 * U, 0, c - d); v.fixe(x + (1 + i * 2) * U, 2 * U, c + d - creux[i], 8); }
        return 22; }),
      S("Descente", (v, x) => { // le haut descend en escalier régulier ; le bas n'est pas un escalier : certains blocs montent plus haut
        const bosses = [0, 0, 0.9, 0, 0.8, 0, 0, 0.6, 0, 0];
        for (let i = 0; i < 10; i++) { const c = 5.8 - i * 0.4; v.fixe(x + (1 + i * 2) * U, 2 * U, 0, c - 1.8 + bosses[i]); v.fixe(x + (1 + i * 2) * U, 2 * U, c + 1.8, 8); }
        return 22; }),
      S("Fente", (v, x) => { couloir(v, x + U, [4, 4, 4, 4], 2.4, 2); couloir(v, x + 9 * U, [4, 4, 4, 4], 1.6, 2); couloir(v, x + 17 * U, [4, 4, 4, 4], 1.1, 2); return 26; }), // trois rétrécissements
      S("Créneaux", (v, x) => { for (let i = 0; i < 6; i++) { v.fixe(x + (2 + i * 3) * U, 1.5 * U, 0, i % 2 ? 1 : 3.5); v.fixe(x + (2 + i * 3) * U, 1.5 * U, i % 2 ? 4.5 : 7, 8); } return 21; }),
      S("Escalier", (v, x) => { // en U : descend puis remonte ; dans la descente, le bas n'est pas un escalier : blocs qui alternent
        const ch = [5.5, 5.5, 4, 4, 2.5, 2.5, 4, 4, 5.5, 5.5], alterne = [0, 0, 0.8, -0.4, 0.7, -0.3, 0, 0, 0, 0];
        ch.forEach((c, i) => { v.fixe(x + (1 + i * 2) * U, 2 * U, 0, c - 1.7 + alterne[i]); v.fixe(x + (1 + i * 2) * U, 2 * U, c + 1.7, 8); });
        return 22; }),
      S("Bifurcation", (v, x) => { couloir(v, x + U, [4, 4], 3.5, 2); v.fixe(x + 5 * U, 12 * U, 3, 5); v.fixe(x + 5 * U, 12 * U, 0, 0.6); v.fixe(x + 5 * U, 12 * U, 7.4, 8);
        v.anneau(x + 8 * U, 1.8); v.anneau(x + 13 * U, 1.8); v.boite(x + 11 * U, 6.2); return 19; }), // en bas 2 anneaux, en haut un objet
      S("Serré et piques", (v, x) => { couloir(v, x + U, [4, 4, 4, 4, 4, 4], 2.4, 3); for (let i = 2; i < 18; i += 2) { v.pique(x + i * U, 1.6); v.pique(x + i * U, 6.4, true); } return 20; }),
    ];

    const CUBES = [
      S("Cubes en lévitation", (v, x) => { // zigzag entre obstacles variés et espacés : pilier à pique, bloc hérissé, scies, petits piliers
        v.fixe(x + 3 * U, U, 0, 2.5); v.pique(x + 3 * U, 2.5); v.fixe(x + 3 * U, U, 5, 6);                       // pilier à pique + cube en lévitation
        v.fixe(x + 8 * U, U, 2, 3); v.pique(x + 8 * U, 3); v.pique(x + 8 * U, 2, true); v.fixe(x + 8 * U, U, 6.5, 8); // bloc hérissé + pilier du plafond
        v.fixe(x + 13 * U, U, 0, 1.5); v.scie(x + 13.5 * U, 5.8, 0.6, 3, 0, 18);                                  // petit pilier + scie lente
        v.fixe(x + 18 * U, U, 4, 5); v.pique(x + 18 * U, 5); v.pique(x + 18 * U, 4, true);                        // bloc hérissé au milieu
        v.fixe(x + 23 * U, U, 6, 8); v.pique(x + 23 * U, 6, true); v.scieH(x + 23.5 * U, 1.2, 1.2, 3, 0, 36);     // pilier à pique du plafond + scie qui va et vient
        return 27; }),
      S("Murs troués", (v, x) => { [[3, 5], [10, 1.5], [17, 4]].forEach(([i, t]) => { v.fixe(x + i * U, U, 0, t); v.fixe(x + i * U, U, t + 2.6, 8); v.scie(x + (i + 0.5) * U, t > 2.7 ? t : t + 2.6, 0, 1, 0, 12); }); return 20; }), // petite scie au bout de chaque grand pilier
      S("Parcours d'obstacles", (v, x) => { // comme la 1, autre parcours : piliers à pique, blocs hérissés, scies, cubes en lévitation
        v.fixe(x + 3 * U, U, 4.5, 8); v.pique(x + 3 * U, 4.5, true); v.fixe(x + 3 * U, U, 0, 1);                  // pilier du plafond à pique + petit pilier
        v.fixe(x + 8 * U, U, 1.5, 2.5); v.pique(x + 8 * U, 2.5); v.pique(x + 8 * U, 1.5, true); v.scie(x + 8.5 * U, 6.5, 0.5, 3, 0, 18); // bloc hérissé + scie lente
        v.fixe(x + 13 * U, U, 0, 3); v.pique(x + 13 * U, 3); v.fixe(x + 13 * U, U, 6.5, 7.5);                       // pilier à pique + cube en lévitation
        v.fixe(x + 18 * U, U, 0, 1); v.scieH(x + 18.5 * U, 5.6, 1.2, 3, 0, 24);                                      // petit pilier + grosse scie qui va et vient
        v.fixe(x + 23 * U, U, 3, 4); v.pique(x + 23 * U, 4); v.pique(x + 23 * U, 3, true); v.fixe(x + 23 * U, U, 6.5, 8); v.boite(x + 23.5 * U, 5.75); // bloc hérissé + pilier du plafond, objet coincé entre les deux
        return 27; }),
      S("Obstacles et anneau", (v, x) => { // comme la 1 : zigzag entre piliers à pique, bloc hérissé, scies, cube en lévitation ; un anneau accélérateur à la fin
        v.fixe(x + 3 * U, U, 0, 3.5); v.pique(x + 3 * U, 3.5); v.fixe(x + 3 * U, U, 7, 8);                          // pilier à pique + petit pilier du plafond
        v.fixe(x + 8 * U, U, 5, 6); v.pique(x + 8 * U, 6); v.pique(x + 8 * U, 5, true); v.fixe(x + 8 * U, U, 0, 1);   // bloc hérissé en haut + petit pilier
        v.scie(x + 13.5 * U, 1.5, 0.5, 3, 0, 18); v.fixe(x + 13 * U, U, 6, 8); v.pique(x + 13 * U, 6, true);         // scie lente en bas + pilier du plafond à pique
        v.fixe(x + 18 * U, U, 0, 2); v.scie(x + 18.5 * U, 2, 0, 1, 0, 12); v.fixe(x + 18 * U, U, 5.5, 6.5);          // pilier à scie + cube en lévitation
        v.fixe(x + 23 * U, U, 3.5, 8); v.pique(x + 23 * U, 3.5, true);                                                 // grand pilier du plafond à pique : passer en bas
        v.anneau(x + 25.5 * U, 1.6);                                                                                   // anneau accélérateur à la fin
        return 27; }),
      S("Nuage de cubes", (v, x) => { const c = [[2, 2], [4, 5.5], [5, 0], [6, 3.5], [7, 7], [8, 1], [9, 6.5], [11, 4], [10, 0.6], [11.5, 1.7], [12, 0], [13, 2], [15, 6], [15, 7], [16, 3.5], [17, 1.6], [18, 5.5]]; c.forEach(([i, n]) => v.fixe(x + i * U, U, n, n + 1));
        // un objet au hasard, collé dans un coin à côté d'un cube (dessus ou dessous, à gauche ou à droite), là où c'est libre
        const libre = (bx, by) => by > 0.7 && by < 7.3 && c.every(([i, n]) => bx + 0.5 <= i || bx - 0.5 >= i + 1 || by + 0.5 <= n || by - 0.5 >= n + 1);
        const coins = []; c.forEach(([i, n]) => [[i - 0.5, n - 0.5], [i + 1.5, n - 0.5], [i - 0.5, n + 1.5], [i + 1.5, n + 1.5]].forEach(([bx, by]) => { if (bx > 1 && bx < 20 && libre(bx, by)) coins.push([bx, by]); }));
        const [bx, by] = coins[(v.a() * coins.length) | 0]; v.boite(x + bx * U, by); return 21; }), // cubes aussi au ras du sol et du plafond ; objet au hasard dans un coin
      S("Stalactites", (v, x) => { // stalactites à pique (petit pilier au sol dessous) ; entre deux, un petit bloc à pique flotte au milieu du tunnel
        [[3, 5], [9, 4.5], [15, 5.5], [21, 4.5]].forEach(([i, b]) => { v.fixe(x + i * U, U, b, 8); v.pique(x + i * U, b, true); v.fixe(x + i * U, U, 0, 1.5); v.fixe(x + (i + 3) * U, U, 1.5, 2.5); v.pique(x + (i + 3) * U, 2.5); }); v.boite(x + 12.5 * U, 6.8); return 26; }), // espacés de 6 blocs ; objet en haut entre la 2e et la 3e stalactite
      S("Grands blocs", (v, x) => { [[3, 2.5, 5.5], [10, 0, 3], [10, 5.6, 8], [17, 3.5, 8]].forEach(([i, n1, n2]) => v.fixe(x + i * U, 3 * U, n1, n2)); // le dernier descend du plafond
        for (let i = 3; i < 21; i++) { if (i < 10 || i > 12) v.pique(x + i * U, 0); if ((i < 10 || i > 12) && (i < 17 || i > 19)) v.pique(x + i * U, 8, true); } return 22; }), // piques au sol et au plafond (pas sous les blocs)
      S("Slalom", (v, x) => { [6.5, 4, 1.5, 4, 6.5, 4].forEach((n, i) => v.fixe(x + (2 + i * 3) * U, 2 * U, n - 1.2, n + 1.2)); v.boite(x + 9 * U, 6.5); v.anneau(x + 18 * U, 6.6); return 21; }), // objet en haut au milieu du V ; anneau juste au-dessus du dernier bloc
      S("Cubes qui bougent", (v, x) => { // cubes qui montent et descendent, porte laser, courant d'air, laser qui bouge
        v.bouge(x + 3 * U, 3.2, 4.8, 1, 2.6, 3.2, 0);                                                                  // un cube qui monte et descend sur toute la hauteur
        v.laser(x + 8 * U, 0, 4, 2.4, 0); v.laser(x + 8 * U, 4, 8, 2.4, Math.PI);                                     // porte laser (moitiés à tour de rôle)
        v.bouge(x + 12 * U, 5.5, 7, 1, 1.2, 2.6, 0); v.bouge(x + 14 * U, 1, 2.5, 1, 1.2, 2.6, Math.PI);               // deux cubes qui bougent à l'opposé
        v.courant(x + 17 * U, 5, -1100); v.fixe(x + 19 * U, U, 5.5, 8);                                               // courant vers le haut + bloc au plafond : rester en bas
        v.laser(x + 24 * U, 2.5, 5.5, 1, 0, { toujours: true, amp: 2.5 * U, Pm: 3, phm: 0 });                          // laser qui monte et descend
        return 27; }),
      S("Ascenseurs et lasers", (v, x) => { // passage bas, fil laser (anneau dessous, objet dessus), grand bloc qui bouge, courant vers le bas, laser fixe
        couloir(v, x + 2 * U, [2.5, 2.5], 1.9, 2);                                                                       // passage bas
        v.laserH(x + 8 * U, 5, 4, 1.8, 0, { toujours: true }); v.anneau(x + 10.5 * U, 2); v.boite(x + 10.5 * U, 6.3);   // fil laser : en bas l'anneau, en haut l'objet
        v.bouge(x + 15 * U, 3, 6, 1, 2.2, 3.4, 0);                                                                       // grand bloc qui monte et descend
        v.courant(x + 18 * U, 5, 1100); v.fixe(x + 20 * U, U, 0, 2.5);                                                  // courant vers le bas + pilier au sol : rester en haut
        v.laser(x + 25 * U, 0, 4.5, 1, 0, { toujours: true });                                                           // laser fixe en bas : finir en haut
        return 27; }),
    ];

    const COURANT = [
      S("Courant d'air", (v, x) => { const f = v.a() < 0.5 ? -1100 : 1100; v.courant(x + U, 17, f); for (let i = 1; i < 18; i++) { v.pique(x + i * U, 0); v.pique(x + i * U, 8, true); }
        v.fixe(x + 6 * U, U, 3 + v.a(), 4 + v.a()); v.fixe(x + 12 * U, U, f < 0 ? 5.5 : 2, f < 0 ? 6.5 : 3); return 19; }),
      S("Vent vers le bas", (v, x) => { v.courant(x + U, 18, 1200); for (let i = 1; i < 19; i++) v.pique(x + i * U, 0); v.fixe(x + 8 * U, U, 5, 8); v.fixe(x + 14 * U, U, 5.5, 8); return 20; }),
      S("Haut puis bas", (v, x) => { v.courant(x + U, 9, -1100); v.courant(x + 10 * U, 9, 1100); for (let i = 1; i < 19; i++) { v.pique(x + i * U, 0); v.pique(x + i * U, 8, true); } return 20; }),
      S("Courant et blocs", (v, x) => { v.courant(x + U, 18, -900); [[5, 5, 6], [10, 2, 3], [15, 5.5, 6.5]].forEach(([i, a, b]) => v.fixe(x + i * U, U, a, b)); for (let i = 1; i < 19; i++) v.pique(x + i * U, 8, true); return 20; }),
      S("Moitié haute", (v, x) => { v.courant(x + U, 18, -1300, 4, 8); for (let i = 1; i < 19; i++) v.pique(x + i * U, 8, true); v.fixe(x + 9 * U, U, 0, 2.5); return 20; }),
      S("Rafale", (v, x) => { v.courant(x + 5 * U, 6, 1800); for (let i = 4; i < 12; i++) v.pique(x + i * U, 0); return 15; }),
      S("Courant serré", (v, x) => { couloir(v, x + U, [4, 4, 4, 4, 4, 4], 2.4, 3); v.courant(x + U, 18, -1000); return 20; }),
      S("Trois rafales", (v, x) => { [[2, -1300], [8, 1300], [14, -1300]].forEach(([i, f]) => v.courant(x + i * U, 4, f)); for (let i = 1; i < 19; i++) { v.pique(x + i * U, 0); v.pique(x + i * U, 8, true); } return 20; }),
      S("Ascenseur à air", (v, x) => { v.courant(x + U, 16, -1400); v.fixe(x + U, 16 * U, 6.2, 8); v.fixe(x + 9 * U, 2 * U, 4.5, 6.2); for (let i = 2; i < 17; i++) v.pique(x + i * U, 6.2, true); return 18; }),
      S("Brise", (v, x) => { v.courant(x + U, 20, 600); [[4, 0, 2], [8, 6, 8], [12, 0, 2.5], [16, 5.5, 8]].forEach(([i, a, b]) => v.fixe(x + i * U, U, a, b)); return 22; }),
    ];

    const VITESSE = [
      S("Vitesse", (v, x) => { for (let i = 0; i < 3; i++) v.anneau(x + (4 + i * 5) * U, 4); return 19; }),
      S("Vague d'anneaux", (v, x) => { for (let i = 0; i < 6; i++) v.anneau(x + (3 + i * 3) * U, 4 + 2 * Math.sin(i * 1.1)); return 21; }),
      S("Haut et bas", (v, x) => { [2, 6, 2, 6].forEach((n, i) => v.anneau(x + (3 + i * 4.5) * U, n)); return 19; }),
      S("Anneaux gardés", (v, x) => { [5, 12].forEach((i) => { v.fixe(x + i * U, U, 0, 3); v.fixe(x + i * U, U, 5, 8); v.anneau(x + (i + 0.5) * U, 4); }); return 17; }),
      S("Anneaux et piques", (v, x) => { for (let i = 1; i < 19; i++) { v.pique(x + i * U, 0); v.pique(x + i * U, 8, true); } [1.5, 6.5, 1.5].forEach((n, i) => v.anneau(x + (4 + i * 6) * U, n)); return 20; }),
      S("Montée d'anneaux", (v, x) => { for (let i = 0; i < 6; i++) v.anneau(x + (3 + i * 3) * U, 1.5 + i); return 21; }),
      S("Anneau caché", (v, x) => { v.fixe(x + 5 * U, U, 0, 5); v.fixe(x + 5 * U, U, 6.8, 8); v.anneau(x + 7 * U, 5.9); v.fixe(x + 12 * U, U, 3, 8); v.anneau(x + 14 * U, 1.5); return 17; }),
      S("Anneaux et scies", (v, x) => { [4, 10, 16].forEach((i, k) => { v.anneau(x + i * U, 4); v.scie(x + (i + 3) * U, 4, 3, 1.6, k); }); return 21; }),
      S("Couloir d'anneaux", (v, x) => { couloir(v, x + U, [4, 4.5, 5, 4.5, 4, 3.5, 3], 1.8, 3); [3, 9, 15, 20].forEach((i, k) => v.anneau(x + i * U, [4, 5, 4, 3][k])); return 23; }),
      S("Diagonale", (v, x) => { for (let i = 0; i < 6; i++) v.anneau(x + (3 + i * 3) * U, 6.5 - i * 1); return 21; }),
    ];

    return [["SCIES", SCIES], ["LASERS", LASERS], ["PASSAGE SERRÉ", SERRE], ["CUBES", CUBES], ["COURANT D'AIR", COURANT], ["VITESSE", VITESSE]].map(([nom, liste]) => ({ nom, liste, aides }));
  })();
  const SETS = [];
  SETS.push((function () { // set 1
    return [
      { nom: "Tour", f(h, x) {
        h.sol(x, x + 15 * U, 0);
        h.bulle(x + 3.5 * U, 3);
        h.pilier(x + 8 * U, 0, 1.5, 1); // petite marche de secours collée au pilier : on s'y bloque puis un saut max atteint le sommet
        h.pilier(x + 9 * U, 0, 4);
        return { l: 15, g: 0 };
      } },
      { nom: "Colonnade", f(h, x) {
        h.sol(x, x + 16 * U, 0);
        [[3, 1], [6, 2], [9, 1], [12, 2]].forEach(([c, n]) => h.pilier(x + c * U, 0, n));
        [4, 5, 7, 8, 10, 11].forEach((c) => h.pique(x + c * U, 0));
        return { l: 16, g: 0 };
      } },
      { nom: "Bulle relais", f(h, x) {
        h.sol(x, x + 2 * U, 0);
        h.bulle(x + 7 * U, 2.8);
        h.sol(x + 12 * U, x + 15 * U, 0);
        return { l: 15, g: 0 };
      } },
      { nom: "Pendules", f(h, x) { // (hors set « pendules », dans le set 1 depuis le 03/12/2026, à la place de « Pas japonais ») boules à piques qui se balancent
        // juste au-dessus du sol : rester bas passe toujours, mais l'objet entre les deux demande de sauter au bon moment
        h.sol(x, x + 16 * U, 0); h.pilierHaut(x + 3 * U, 7.3, 10);
        h.pendule(x + 5.5 * U, 7.3, 6, 0.7, 2.4, 0); h.pendule(x + 10.5 * U, 7.3, 6, 0.7, 2.4, Math.PI);
        h.objet(x + 8 * U, 2.3);
        return { l: 16, g: 0 };
      } },
      { nom: "Ascenseur", f(h, x) {
        h.sol(x, x + 16 * U, 0);
        h.bulle(x + 3 * U, 2.8); h.bulle(x + 6 * U, 5);
        h.pilier(x + 9 * U, 0, 2.5, 1); // petite marche de secours collée au pilier (saut max depuis elle → sommet)
        h.pilier(x + 10 * U, 0, 5, 2);
        h.objet(x + 6.5 * U, 7.5); // en l'air : seulement en passant par les 2 bulles
        return { l: 16, g: 0 };
      } },
      { nom: "Portique", f(h, x) {
        h.sol(x, x + 12 * U, 0);
        h.pilier(x + 5 * U, 0, 1, 2); h.pilierHaut(x + 5 * U, 3.4, 2);
        [3, 4, 7, 8].forEach((c) => h.pique(x + c * U, 0));
        return { l: 12, g: 0 };
      } },
      { nom: "Toboggan", f(h, x) {
        h.sol(x, x + 18 * U, 0);
        h.pilier(x + 1 * U, 0, 2, 2); h.pilier(x + 3 * U, 0, 3, 2); h.pilier(x + 7 * U, 0, 2, 2); h.pilier(x + 11 * U, 0, 1, 2);
        [5, 6, 9, 10, 13, 14].forEach((c) => h.pique(x + c * U, 0));
        return { l: 18, g: 0 };
      } },
      { nom: "Choix", f(h, x) {
        h.sol(x, x + 14 * U, 0);
        h.pilier(x + 3 * U, 0, 1, 2); h.pilier(x + 9 * U, 0, 1, 2);
        [5, 6, 7, 8].forEach((c) => h.pique(x + c * U, 0));
        h.bulle(x + 6.5 * U, 3.4);
        h.objet(x + 9.5 * U, 5.2);
        return { l: 14, g: 0 };
      } },
      { nom: "Slalom", f(h, x) {
        h.sol(x, x + 22 * U, 0);
        h.scie(x + 3.5 * U, 0.7, 0, 2); h.pilierHaut(x + 8 * U, 3.2); h.scie(x + 8.5 * U, 2.7, 0, 2); h.scie(x + 12.5 * U, 0.7, 0, 2); h.pilierHaut(x + 17 * U, 3.2); h.scie(x + 17.5 * U, 2.7, 0, 2);   // scies au sol à sauter, piliers du plafond à passer dessous
        return { l: 22, g: 0 };
      } },
      { nom: "Saut de l'ange", f(h, x) {
        h.sol(x, x + 2 * U, 0);
        h.pilier(x, 0, 2, 2); h.pilier(x + 2 * U, 0, 3, 2);
        h.bulle(x + 7 * U, 4); h.bulle(x + 13 * U, 4);
        h.objet(x + 10.5 * U, 5);
        h.sol(x + 18 * U, x + 22 * U, 0);
        return { l: 22, g: 0 };
      } },
    ];
  })());
  SETS.push((function () { // set 2
    return [
      { nom: "Toits", f(h, x) { // 02/12/2026 : les 3 toits, deux scies horizontales qui parcourent tout leur toit (au bout quand on arrive), un tapis accélérateur sur le 3e
        const PH = Math.PI / 2 - (2 * Math.PI * (14 / 11)) / 2.4; // les scies partent quand le cube est à 20 blocs ; ≈ 1,27 s plus tard elles sont au bout du toit
        h.sol(x, x + 49 * U, 0);
        for (let k = 0; k < 3; k++) { const c = 3 + k * 14; h.pilier(x + c * U, 0, 2, 12); if (k < 2) { h.pique(x + (c + 12) * U, 0); h.pique(x + (c + 13) * U, 0); } }
        h.scieH(x + 9 * U, 2.5, 5.5, 2.4, PH, 20); h.scieH(x + 23 * U, 2.5, 5.5, 2.4, PH, 20);
        h.tapis(x + 35 * U, x + 43 * U, 2, 1); h.pique(x + 45 * U, 0); h.pique(x + 46 * U, 0);
        h.objet(x + 30 * U, 4.4);
        return { l: 49, g: 0 };
      } },
      { nom: "Rideau", f(h, x) {
        h.sol(x, x + 19 * U, 0);
        [4, 9, 14].forEach((c) => { h.pilierHaut(x + c * U, 3.4, 2); h.stalactite(x + (c + 0.5) * U, 3.4, 0); }); // tombent derrière le premier
        return { l: 19, g: 0 };
      } },
      { nom: "Envol", f(h, x) {
        h.sol(x, x + 17 * U, 0);
        h.pilier(x + 2 * U, 0, 2, 2);
        h.bulle(x + 7 * U, 3.4);
        [6, 7, 8, 9, 10].forEach((c) => h.pique(x + c * U, 0));
        h.objet(x + 9 * U, 7); // un peu plus haut : seulement en sautant de la bulle
        return { l: 17, g: 0 };
      } },
      { nom: "Pyramide", f(h, x) {
        h.sol(x, x + 23 * U, 0);
        [[2, 1], [5, 2], [8, 3], [11, 2], [14, 1]].forEach(([c, n]) => h.pilier(x + c * U, 0, n, 2));
        [4, 7, 10, 13, 16].forEach((c) => h.pique(x + c * U, 0));
        return { l: 20, g: 0 };
      } },
      { nom: "Passerelles", f(h, x) {
        h.sol(x, x + 2 * U, 0);
        [[3, 2], [10, 3], [17, 2]].forEach(([c, g]) => { h.dalle(x + c * U, x + (c + 5) * U, g); h.pique(x + (c + 2.5) * U, g); });
        h.sol(x + 24 * U, x + 27 * U, 0);
        return { l: 27, g: 0 };
      } },
      { nom: "Triple bulle", f(h, x) {
        h.sol(x, x + 2 * U, 0);
        [[6, 2.8], [11, 3], [16, 2.8]].forEach(([c, g]) => h.bulle(x + c * U, g));
        h.pilierHaut(x + 3 * U, 4.6, 16); // toit juste au-dessus des bulles : on enchaîne des sauts bas, sous le toit
        h.sol(x + 21 * U, x + 24 * U, 0);
        return { l: 24, g: 0 };
      } },
      { nom: "Descente", f(h, x) {
        h.sol(x, x + 7 * U, 0);
        h.pilier(x + 1 * U, 0, 2, 4); h.pilier(x + 5 * U, 0, 4, 2);
        h.bulle(x + 10 * U, 3.6); h.bulle(x + 15 * U, 2.4);
        h.objet(x + 13 * U, 3.6);
        h.sol(x + 18 * U, x + 22 * U, 0);
        return { l: 22, g: 0 };
      } },
      { nom: "Tunnel", f(h, x) {
        h.sol(x, x + 23 * U, 0);
        h.pilierHaut(x + 2 * U, 3.4, 19);
        [5, 11, 17].forEach((c) => h.pilier(x + c * U, 0, 1));
        h.porteVerte(x + 20.4 * U, 3.4); // sortie du tunnel : tombe derrière le premier, les autres attendent 1 s
        return { l: 23, g: 0 };
      } },
      { nom: "Catapulte", f(h, x) {
        h.sol(x, x + 16 * U, 0);
        h.tremplin(x + 3 * U, 0);
        h.pilier(x + 6 * U, 0, 2, 3);   // marche collée à la tour
        h.pilier(x + 9 * U, 0, 4, 3);
        h.bulle(x + 7.4 * U, 8.4);  // au sommet du vol : appui → on remonte
        h.objet(x + 10 * U, 10.5); // seulement par la bulle (ni la catapulte seule, ni la tour)
        return { l: 16, g: 0 };
      } },
      { nom: "Métronome", f(h, x) {
        h.sol(x, x + 26 * U, 0);
        [3, 12, 21].forEach((c) => h.pilier(x + c * U, 0, 2, 2));
        [[5, 11], [14, 20]].forEach(([a, b]) => { for (let c = a; c <= b; c++) h.pique(x + c * U, 0); });
        h.bulle(x + 8 * U, 3.6); h.bulle(x + 17 * U, 3.6);
        return { l: 26, g: 0 };
      } },
    ];
  })());
  SETS.push((function () { // set 3
    const esc = (h, x, c0, hauts, w) => hauts.forEach((n, i) => h.pilier(x + (c0 + i * (w || 2)) * U, 0, n, w || 2));
    return [
      { nom: "Escalier", f(h, x) {
        h.sol(x, x + 22 * U, 0);
        esc(h, x, 2, [1, 2, 3], 3);
        [12, 13, 14, 15, 16].forEach((c) => h.pique(x + c * U, 0));
        return { l: 22, g: 0 };
      } },
      { nom: "Escalier à trous", f(h, x) {
        h.sol(x, x + 2 * U, 0);
        [[4, 1], [8, 2], [12, 3], [16, 2]].forEach(([c, n]) => h.pilier(x + c * U, 0, n, 2));
        h.sol(x + 20 * U, x + 23 * U, 0);
        return { l: 23, g: 0 };
      } },
      { nom: "Descente", f(h, x) {
        h.sol(x, x + 20 * U, 0);
        esc(h, x, 1, [2, 3, 2, 1]);
        [9, 10, 11].forEach((c) => h.pique(x + c * U, 0));
        return { l: 20, g: 0 };
      } },
      { nom: "Belvédère", f(h, x) { // 29/11 : remplace la Mezzanine. Escalier 1·2·3 (marches de 4), plateforme à 3 sous un plafond,
        // stalactite au-dessus de la plateforme (tombe derrière le premier en course), objet puis bulle au-dessus des piques
        h.sol(x, x + 35.5 * U, 0);
        [1, 2, 3].forEach((n, i) => h.pilier(x + (2 + 4 * i) * U, 0, n, 4));
        h.dalle(x + 16 * U, x + 24 * U, 3);
        for (let c = 14; c < 31.5; c++) h.pique(x + c * U, 0);
        h.pilierHaut(x + 14 * U, 6.2, 11);
        h.stalactite(x + 19.5 * U, 6.2, 3);
        h.objet(x + 25.8 * U, 4);
        h.bulle(x + 27.5 * U, 1.8);
        return { l: 35.5, g: 0 };
      } },
      { nom: "Zigzag", f(h, x) {
        h.sol(x, x + 2 * U, 0);
        [[3.5, 2], [9, 1], [14.5, 2]].forEach(([c, g]) => h.dalle(x + c * U, x + (c + 3) * U, g));
        h.sol(x + 20 * U, x + 23 * U, 0);
        return { l: 23, g: 0 };
      } },
      { nom: "Échelle", f(h, x) {
        h.sol(x, x + 2 * U, 0);
        h.dalle(x + 3.5 * U, x + 7 * U, 1);
        h.dalle(x + 9 * U, x + 14 * U, 2.2); h.pique(x + 11 * U, 2.2);
        h.bulle(x + 15.5 * U, 3.8);
        h.dalle(x + 18 * U, x + 22 * U, 4.6); h.objet(x + 24 * U, 6.4); // dans le vide après la plateforme : il faut sauter pour l'attraper
        h.sol(x + 22 * U, x + 30 * U, 0);
        [23, 24, 25, 26].forEach((c) => h.pique(x + c * U, 0));
        return { l: 30, g: 0 };
      } },
      { nom: "Balcon", f(h, x) {
        h.sol(x, x + 10 * U, 0);
        esc(h, x, 1, [1, 2, 3], 3);
        h.objet(x + 13 * U, 5);
        h.dalle(x + 15 * U, x + 19 * U, 1);
        h.sol(x + 20 * U, x + 23 * U, 0);
        return { l: 23, g: 0 };
      } },
      { nom: "Deux étages", f(h, x) {
        h.sol(x, x + 26 * U, 0);
        h.pilier(x + 2 * U, 0, 1, 2);
        h.dalle(x + 5 * U, x + 10 * U, 3); h.dalle(x + 12.5 * U, x + 16 * U, 2); // 29/11 : plateforme haute, espace, plateforme basse
        h.bulle(x + 17 * U, 4.2); h.bulle(x + 20 * U, 4.8);
        h.objet(x + 22.5 * U, 5.4);
        // voie basse : piques en rythme court · court · long
        [7, 10, 15].forEach((c) => h.pique(x + c * U, 0));
        return { l: 26, g: 0 };
      } },
      { nom: "Escalier-pont", f(h, x) {
        h.sol(x, x + 26 * U, 0);
        esc(h, x, 1, [1, 2, 3]);
        h.bulle(x + 10 * U, 4.6);
        h.objet(x + 12.5 * U, 5.6);
        h.dalle(x + 14 * U, x + 21 * U, 3.6);
        [10, 13, 16, 19].forEach((c) => h.pique(x + c * U, 0));
        return { l: 26, g: 0 };
      } },
      { nom: "Remparts", f(h, x) {
        h.sol(x, x + 26 * U, 0);
        h.pilier(x + 2 * U, 0, 2, 2);
        [[6, 9], [12, 15], [18, 21]].forEach(([a, b]) => h.dalle(x + a * U, x + b * U, 2.6));
        for (let c = 5; c <= 21; c++) h.pique(x + c * U, 0);
        return { l: 26, g: 0 };
      } },
    ];
  })());
  SETS.push((function () { // set 4
    const esc = (h, x, c0, hauts, w) => hauts.forEach((n, i) => h.pilier(x + (c0 + i * (w || 3)) * U, 0, n, w || 3));
    return [
      { nom: "Escalier gardé", f(h, x) {
        h.sol(x, x + 22 * U, 0);
        esc(h, x, 1, [1, 2, 3]);
        h.scieSync(x + 5.5 * U, 3.6, 1.2, 1.6, 4.8, 8);   // synchronisée : en plein sur le chemin           // monte et descend au-dessus de la 2e marche
        [11, 12, 13].forEach((c) => h.pique(x + c * U, 0));
        return { l: 22, g: 0 };
      } },
      { nom: "Balancier", f(h, x) {
        h.sol(x, x + 10 * U, 0);
        esc(h, x, 1, [1, 2, 3]);
        h.bulle(x + 13 * U, 4);
        h.pendule(x + 19.5 * U, 7.4, 2.8, 0.6, 2.4);
        h.dalle(x + 18 * U, x + 22 * U, 2);
        h.sol(x + 23 * U, x + 27 * U, 0);
        return { l: 27, g: 0 };
      } },
      { nom: "Sous la scie", f(h, x) {
        h.sol(x, x + 10 * U, 0);
        esc(h, x, 1, [1, 2, 3]);
        h.bulle(x + 12 * U, 4.2);
        h.pilierHaut(x + 15 * U, 6.2, 3); // 29/11 : plafond un peu bas à la place de la scie (trop difficile)
        h.dalle(x + 16 * U, x + 21 * U, 4);
        h.sol(x + 21 * U, x + 26 * U, 0);
        return { l: 26, g: 0 };
      } },
      { nom: "Ascension", f(h, x) {
        h.sol(x, x + 2 * U, 0);
        [[3, 1.5], [9, 3], [15, 4.5]].forEach(([c, g]) => h.dalle(x + c * U, x + (c + 3) * U, g));
        h.scie(x + 7.5 * U, 2, 0.5, 2.2); h.scie(x + 13.5 * U, 3.5, 0.5, 2.2, 1.6); // scies qui bougent (remises le 29/11)
        h.objet(x + 19.5 * U, 6.2); // 29/11 : dans le vide à la fin, il faut sauter de la dernière plateforme
        h.sol(x + 21 * U, x + 25 * U, 0);
        return { l: 25, g: 0 };
      } },
      { nom: "Rampe de bulles", f(h, x) {
        h.sol(x, x + 8 * U, 0);
        esc(h, x, 1, [1, 2]);
        h.bulle(x + 9.5 * U, 3.2); h.bulle(x + 12.5 * U, 4.2);
        h.dalle(x + 15 * U, x + 23 * U, 3.8);
        h.scie(x + 19 * U, 6.2, 0.4, 2);
        h.objet(x + 22 * U, 5);
        h.sol(x + 23 * U, x + 28 * U, 0);
        return { l: 28, g: 0 };
      } },
      { nom: "Double tranchant", f(h, x) {
        h.sol(x, x + 23 * U, 0);
        [[1, 1], [5, 2], [9, 3], [13, 2]].forEach(([c, n]) => h.pilier(x + c * U, 0, n, 3));
        h.scie(x + 2.5 * U, 1.6, 0.15, 2);   // basse : grand saut par-dessus
        h.scie(x + 6.5 * U, 4.6, 0.15, 2);   // haute : petit saut en dessous
        h.scie(x + 10.5 * U, 3.6, 0.15, 2);  // basse
        return { l: 23, g: 0 };
      } },
      { nom: "Scie-ascenseur", f(h, x) {
        h.sol(x, x + 2 * U, 0);
        h.dalle(x + 3 * U, x + 8 * U, 2); h.dalle(x + 12 * U, x + 17 * U, 2);
        h.scieSync(x + 10 * U, 3.5, 1.6, 1.6, 5.4, 8);
        h.sol(x + 19 * U, x + 22 * U, 0);
        return { l: 22, g: 0 };
      } },
      { nom: "Couloir de scies", f(h, x) { // 29/11 (v2) : couloir au sol sous un plafond bas, 2 scies au ras du sol, bulle au-dessus d'un trou entre les deux
        h.sol(x, x + 14 * U, 0); h.sol(x + 20 * U, x + 32 * U, 0);
        h.pilierHaut(x + 4 * U, 4.8, 22);
        h.scieH(x + 8 * U, 0.5, 2, 1.6, 0, 8); // scie horizontale : un saut bien placé la passe
        h.bulle(x + 17 * U, 2.2);
        h.scieH(x + 24 * U, 0.5, 2, 1.6, 3.14, 8);
        return { l: 32, g: 0 };
      } },
      { nom: "La cage", f(h, x) {
        h.sol(x, x + 26 * U, 0);
        h.pilier(x + 2 * U, 0, 1, 3);
        h.dalle(x + 7 * U, x + 16 * U, 2.6);
        h.scie(x + 9.5 * U, 4.7, 0.2, 2);          // scie d'entrée, au-dessus de la plateforme
        h.scie(x + 16.5 * U, 1.6, 0.3, 2, 3.14);   // scie de sortie, sous le bout de la plateforme
        h.bulle(x + 15 * U, 4.6); h.objet(x + 18 * U, 5.6);
        [9, 11, 13, 15].forEach((c) => h.pique(x + c * U, 0));
        return { l: 26, g: 0 };
      } },
      { nom: "Grand final", f(h, x) {
        h.sol(x, x + 8 * U, 0);
        esc(h, x, 1, [1, 2]);
        h.bulle(x + 9.5 * U, 3.8);
        h.dalle(x + 11 * U, x + 16 * U, 3.5);
        h.bulle(x + 18 * U, 5);
        h.scie(x + 20.5 * U, 7.2, 0.5, 2);
        h.objet(x + 20.5 * U, 5.8);
        h.sol(x + 11 * U, x + 30 * U, 0);
        [12, 13, 14, 15].forEach((c) => h.pique(x + c * U, 0));
        return { l: 30, g: 0 };
      } },
    ];
  })());
  SETS.push((function () { // set 5
    const D = (h, x, a, b, g) => h.dalle(x + a * U, x + b * U, g);
    return [
      { nom: "Archipel", f(h, x) {
        h.sol(x, x + 2 * U, 0);
        [5, 11, 17].forEach((c) => D(h, x, c, c + 3, 1));
        h.sol(x + 23 * U, x + 26 * U, 0);
        return { l: 26, g: 0 };
      } },
      { nom: "Vague", f(h, x) {
        h.sol(x, x + 2 * U, 0);
        [[4, 1], [9.5, 2.6], [15, 1], [20.5, 2.6]].forEach(([c, g]) => D(h, x, c, c + 3, g));
        h.sol(x + 26 * U, x + 29 * U, 0);
        return { l: 29, g: 0 };
      } },
      { nom: "Dalle piégée", f(h, x) { // 29/11 (v2) : dalle sous un plafond, pique en bas · en haut · en bas (2 petits sauts), objet à la sortie
        h.sol(x, x + 2 * U, 0);
        D(h, x, 3, 19, 1.5);
        h.pilierHaut(x + 5 * U, 5.1, 12);
        h.pique(x + 8 * U, 1.5); h.piqueHaut(x + 11 * U, 5.1); h.pique(x + 14 * U, 1.5);
        h.objet(x + 20 * U, 3.8);
        h.sol(x + 21 * U, x + 24 * U, 0);
        return { l: 24, g: 0 };
      } },
      { nom: "Relais", f(h, x) {
        h.sol(x, x + 2 * U, 0);
        D(h, x, 4, 8, 1.5);
        h.bulle(x + 11 * U, 3.4);
        D(h, x, 14, 18, 2);
        h.bulle(x + 21 * U, 3.8);
        h.objet(x + 24 * U, 4.6);
        h.sol(x + 27 * U, x + 30 * U, 0);
        return { l: 30, g: 0 };
      } },
      { nom: "Yo-yo", f(h, x) {
        h.sol(x, x + 2 * U, 0);
        D(h, x, 3, 7, 2);
        h.bulle(x + 10 * U, 1.6);          // basse : on s'y laisse tomber, puis on rappuie
        h.bulle(x + 13.5 * U, 4);          // plus haute, au-dessus du niveau de la plateforme
        h.objet(x + 16.5 * U, 4.8);
        D(h, x, 19, 23, 1);                // atterrissage un peu plus bas que la première bulle
        h.sol(x + 25 * U, x + 28 * U, 0);
        return { l: 28, g: 0 };
      } },
      { nom: "Saut de puce", f(h, x) {
        h.sol(x, x + 2 * U, 0);
        [4.5, 8, 11.5, 15].forEach((c) => D(h, x, c, c + 1.5, 1));
        h.sol(x + 18.5 * U, x + 22 * U, 0);
        return { l: 22, g: 0 };
      } },
      { nom: "Navette", f(h, x) {
        h.sol(x, x + 2 * U, 0);
        D(h, x, 3, 28, 1);
        D(h, x, 10, 16, 3.6); h.pilierHaut(x + 19 * U, 4.6, 9); // 29/11 : plafond à la place de la 2e plateforme haute
        [12, 13, 14, 15, 16].forEach((c) => h.pique(x + c * U, 1));   // en bas : il faut monter
        h.pique(x + 20 * U, 1); h.piqueHaut(x + 23 * U, 4.6); h.pique(x + 26 * U, 1); // sous le plafond : pique en bas, en haut, en bas → 2 petits sauts
        h.objet(x + 17.5 * U, 4.4);
        h.sol(x + 29 * U, x + 32 * U, 0);
        return { l: 32, g: 0 };
      } },
      { nom: "Rebond", f(h, x) {
        h.sol(x, x + 8 * U, 0);
        h.tremplin(x + 4 * U, 0);
        D(h, x, 9, 19, 4);
        h.tapis(x + 9 * U, x + 19 * U, 4, 1); // 29/11 : en haut, tapis rapide (plus de pique)
        h.objet(x + 13 * U, 0.8); // 29/11 : objet en bas, entre les 2 piques (voie basse : sauter le tremplin)
        h.sol(x + 8 * U, x + 24 * U, 0);
        [10, 16].forEach((c) => h.pique(x + c * U, 0)); // 29/11 : 2 piques au lieu de 5
        return { l: 24, g: 0 };
      } },
      { nom: "Pont suspendu", f(h, x) {
        h.sol(x, x + 2 * U, 0);
        D(h, x, 4, 9, 1.5); D(h, x, 13, 18, 1.5);
        h.penduleSync(x + 11 * U, 6.5, 3, 0.6, 2.2, 0.8, 8);
        h.sol(x + 20 * U, x + 23 * U, 0);
        return { l: 23, g: 0 };
      } },
      { nom: "Plongeon", f(h, x) { // 29/11 (v2) : tremplin, plateforme haute, 6 petites marches qui descendent sous des plafonds bas ; tout est monté de 2 pour finir haut ;
        // à la sortie : trou, objet en bas du trou (au-dessus du sol), bulle dessous pour se rattraper, puis une 2e bulle
        h.sol(x, x + 24 * U, 0); h.sol(x + 31 * U, x + 35 * U, 0);
        h.tremplin(x + 3 * U, 0);
        h.pilier(x + 8 * U, 0, 6.4, 4);
        for (let i = 1; i <= 6; i++) { const g = 6.4 - i * 0.6; h.pilier(x + (10 + i * 2) * U, 0, g, 2); h.pilierHaut(x + (10 + i * 2) * U, g + 2.4, 2); }
        h.objet(x + 25.4 * U, 1.4);
        h.bulle(x + 26.2 * U, 0.6); h.bulle(x + 29.2 * U, 2.4);
        return { l: 35, g: 0 };
      } },
    ];
  })());
  SETS.push((function () { // set 6
    // Motifs à choix : plateformes traversables par le bas, 2 objets au hasard parmi 3 emplacements
    // (variante k = on ne place que l'emplacement k, pour vérifier qu'il est atteignable ; -1 = aucun)
    const A = 1, B = 3.7, C = 6.5;
    const a = 1.2, b = 2.6, c = 4.0; // niveaux des motifs SANS choix (plateformes pleines)
    const T = (h, x, a, b, g) => h.traverse(x + a * U, x + b * U, g);
    const D = (h, x, a, b, g) => h.dalle(x + a * U, x + b * U, g);
    let PH = 0; // phase du pendule de « Trois couloirs » (réglée par balayage)
    return [
      { nom: "Étagère", emplacements: 3, f(h, x, g, v) {
        h.sol(x, x + 3 * U, 0);
        T(h, x, 4, 20, A); T(h, x, 6, 20, B); T(h, x, 8, 20, C);
        h.pique(x + 11 * U, A); h.pique(x + 12 * U, A); h.pique(x + 15 * U, B);
        h.place(x, v, [[17.5, A], [11, B], [14, C]]);
        h.sol(x + 22 * U, x + 26 * U, 0);
        return { l: 26, g: 0 };
      } },
      { nom: "Cascade", f(h, x) {
        h.sol(x, x + 2 * U, 0);
        h.bulle(x + 4 * U, 3);
        D(h, x, 6, 14, c); D(h, x, 13, 20, b); D(h, x, 19, 26, a);
        h.pique(x + 11 * U, c); h.pique(x + 17 * U, b); h.pique(x + 23 * U, a);
        h.sol(x + 28 * U, x + 31 * U, 0);
        return { l: 31, g: 0 };
      } },
      { nom: "Aiguillage", emplacements: 3, f(h, x, g, v) {
        h.sol(x, x + 2 * U, 0);
        T(h, x, 2, 7, A); T(h, x, 9, 14, B);   // au bout : sauter vers le haut ou se laisser tomber
        T(h, x, 14.5, 22, C); T(h, x, 14.5, 25, A);
        h.pique(x + 18 * U, A);
        h.place(x, v, [[11, B], [20, C], [22.5, A]]);
        h.sol(x + 27 * U, x + 31 * U, 0);
        return { l: 31, g: 0 };
      } },
      { nom: "Mille-feuille", emplacements: 3, f(h, x, g, v) {
        h.sol(x, x + 2 * U, 0);
        T(h, x, 3, 24, A); T(h, x, 3, 24, C);
        T(h, x, 7, 9, B); T(h, x, 12.5, 14.5, B);
        [10, 11, 17].forEach((c) => h.pique(x + c * U, A));
        h.pique(x + 21 * U, C);
        h.place(x, v, [[15, A], [13.5, B], [18.5, C]]);
        h.sol(x + 26 * U, x + 30 * U, 0);
        return { l: 30, g: 0 };
      } },
      { nom: "Montée sous plafonds", f(h, x) { // 2 fois : saut → bulle sous le plafond → longue marche → petit saut sur le pilier suivant (+2,2)
        const P = (a, b, g) => h.sol(x + a * U, x + b * U, g); // piliers comme le sol (jusqu'en bas)
        h.sol(x, x + 7 * U, 0);
        let a = 7, g = 0;
        for (let k = 0; k < 2; k++) {
          h.pilierHaut(x + (a + 0.5) * U, g + 2.7, 5); // plafond au-dessus de la bulle et de la marche
          h.bulle(x + (a + 2.5) * U, g + 0.4);
          P(a + 3.5, a + 7.5, g + 0.6);               // marche (obligatoire)
          g += 2.2; P(a + 8.5, a + 12.5, g);          // pilier suivant, après la fin du plafond
          a += 12.5;
        }
        h.objet(x + (a - 1) * U, g + 0.5);
        h.sol(x + (a + 2) * U, x + (a + 6) * U, 0);
        return { l: a + 6, g: 0 };
      } },
      { nom: "Trois couloirs", emplacements: 3, f(h, x, g, v) {
        h.sol(x, x + 33 * U, 0);
        T(h, x, 2, 16, A); T(h, x, 4.5, 16, B); T(h, x, 7.5, 16, C);
        T(h, x, 19, 27, A); T(h, x, 19, 27, B); T(h, x, 19, 27, C);
        [17, 18].forEach((c) => h.pique(x + c * U, 0));
        h.pique(x + 23 * U, A);
        h.penduleSync(x + 17.5 * U, 9.8, 4.8, 0.6, 2.2, PH, 8);
        h.place(x, v, [[20.5, A], [22.5, B], [22, C]]);
        return { l: 33, g: 0 };
      } },
      { nom: "Tisserand", emplacements: 3, f(h, x, g, v) {
        h.sol(x, x + 2 * U, 0);
        T(h, x, 3, 8, A); T(h, x, 10, 17, B); T(h, x, 12, 17, C);
        [13, 14, 15].forEach((c) => h.pique(x + c * U, B));
        T(h, x, 16, 24, A); T(h, x, 23, 28, B);
        h.place(x, v, [[15, C], [20, A], [26.5, B]]);
        h.sol(x + 30 * U, x + 33 * U, 0);
        return { l: 33, g: 0 };
      } },
      { nom: "Catapulte", emplacements: 3, f(h, x, g, v) {
        h.sol(x, x + 12 * U, 0);
        h.tremplin(x + 3 * U, 0);
        T(h, x, 6, 21, C); T(h, x, 13, 24, A);
        h.pique(x + 16 * U, A); h.pique(x + 19 * U, A);
        T(h, x, 26, 29, B);
        h.place(x, v, [[15, C], [21.5, A], [27.5, B]]);
        h.sol(x + 31 * U, x + 35 * U, 0);
        return { l: 35, g: 0 };
      } },
      { nom: "Arche", f(h, x) {
        h.sol(x, x + 2 * U, 0);
        [[3, a], [8, b], [13, c], [18, b], [23, a]].forEach(([c, g]) => D(h, x, c, c + 3, g));
        h.objet(x + 14.5 * U, c + 1.5);
        h.sol(x + 28 * U, x + 31 * U, 0);
        return { l: 31, g: 0 };
      } },
      { nom: "Perchoir", f(h, x) {
        h.sol(x, x + 2 * U, 0);
        D(h, x, 3, 7, a); D(h, x, 10, 11.5, b); D(h, x, 15, 19, c);
        h.objet(x + 13 * U, c);
        h.sol(x + 21 * U, x + 25 * U, 0);
        return { l: 25, g: 0 };
      } },
    ];
  })());
  SETS.push((function () { // set 7
    const A = 1, B = 3.7;
    const D = (h, x, a, b, g) => h.dalle(x + a * U, x + b * U, g);
    const Tr = (h, x, a, b, g) => h.traverse(x + a * U, x + b * U, g);
    const tap = (h, x, a, b, g, d) => h.tapis(x + a * U, x + b * U, g, d);
    return [
      { nom: "Lance-pierre", f(h, x) {
        h.sol(x, x + 10 * U, 0); tap(h, x, 2, 10, 0, 1);
        h.objet(x + 14.5 * U, 3.2);
        h.sol(x + 19 * U, x + 23 * U, 0);   // trou de 9 blocs : impossible sans l'élan du tapis
        return { l: 23, g: 0 };
      } },
      { nom: "Deux voies", f(h, x) { // (hors set « deux-voies », dans le set 7 depuis le 03/12/2026, à la place de « Ralenti ») en haut : piques et objet ; en bas : tapis qui accélère
        h.sol(x, x + 20 * U, 0); h.dalle(x + 3 * U, x + 17 * U, 2.8); h.pique(x + 7 * U, 2.8); h.pique(x + 13 * U, 2.8);
        tap(h, x, 3, 17, 0, 1); h.objet(x + 12.5 * U, 4.8);
        return { l: 20, g: 0 };
      } },
      { nom: "Coup de frein", f(h, x) {
        h.sol(x, x + 26 * U, 0); tap(h, x, 2, 11, 0, 1); tap(h, x, 11, 24, 0, -1);
        h.pique(x + 8 * U, 0); h.objet(x + 8.5 * U, 2.4);
        h.pique(x + 20 * U, 0);
        return { l: 26, g: 0 };
      } },
      { nom: "Plateformes roulantes", f(h, x) {
        h.sol(x, x + 2 * U, 0);
        D(h, x, 3, 8, 1.5); tap(h, x, 3, 8, 1.5, 1);
        h.objet(x + 11.5 * U, 3.2);
        D(h, x, 15, 19, 2); tap(h, x, 15, 19, 2, 1);
        h.sol(x + 27 * U, x + 31 * U, 0);
        return { l: 31, g: 0 };
      } },
      { nom: "Attente", f(h, x) {
        h.sol(x, x + 20 * U, 0); tap(h, x, 4, 13, 0, -1);
        h.scieSync(x + 15 * U, 1.6, 1.3, 1.8, 0, 9);
        return { l: 20, g: 0 };
      } },
      { nom: "Contre-courant", emplacements: 3, f(h, x, g, v) {
        const H = 4.2; // voie haute : hors de portée depuis le sol
        h.sol(x, x + 28 * U, 0); tap(h, x, 6, 26, 0, -1);
        Tr(h, x, 2, 6, 1.5);
        Tr(h, x, 6, 13, H); tap(h, x, 6, 13, H, 1);
        Tr(h, x, 18, 26, H); tap(h, x, 18, 26, H, 1);
        h.penduleSync(x + 15.5 * U, 4.5, 3.6, 0.7, 2, 0, 9);
        h.place(x, v, [[22, 0], [15.5, 6], [23, H]]);
        return { l: 28, g: 0 };
      } },
      { nom: "Escalier roulant", f(h, x) {
        h.sol(x, x + 2 * U, 0);
        [[2, 1], [8, 2.2], [14, 3.4]].forEach(([c, g]) => { D(h, x, c, c + 3, g); tap(h, x, c, c + 3, g, 1); });
        h.objet(x + 20 * U, 5);
        h.sol(x + 24 * U, x + 28 * U, 0);
        return { l: 28, g: 0 };
      } },
      { nom: "Accordéon", f(h, x) {
        h.sol(x, x + 32 * U, 0);
        tap(h, x, 1, 8, 0, 1); tap(h, x, 8, 13, 0, -1); tap(h, x, 13, 20, 0, 1); tap(h, x, 20, 30, 0, -1);
        h.pique(x + 5.5 * U, 0); h.pique(x + 17 * U, 0); h.pique(x + 27 * U, 0);
        h.objet(x + 17.5 * U, 2.4);
        return { l: 32, g: 0 };
      } },
      { nom: "Recul", f(h, x) {
        h.sol(x, x + 2 * U, 0);
        D(h, x, 3, 10, 1.5); tap(h, x, 3, 10, 1.5, -1); h.pique(x + 6.5 * U, 1.5);
        D(h, x, 12, 15, 1.5); tap(h, x, 12, 15, 1.5, 1); h.objet(x + 14 * U, 2.5);
        h.sol(x + 21 * U, x + 25 * U, 0);
        return { l: 25, g: 0 };
      } },
      { nom: "Envol final", f(h, x) {
        h.sol(x, x + 9 * U, 0);
        h.pilier(x, 0, 1.5, 4); h.pilier(x + 4 * U, 0, 3, 5); tap(h, x, 4, 9, 3, 1);
        h.bulle(x + 14 * U, 4.5); h.objet(x + 17 * U, 5.2);
        h.sol(x + 26 * U, x + 30 * U, 0);
        return { l: 30, g: 0 };
      } },
    ];
  })());
  SETS.push((function () { // set 8
    const bulles = (h, x, l) => l.forEach(([c, g]) => h.bulle(x + c * U, g));
    return [
      { nom: "Pont de bulles", f(h, x) {
        h.sol(x, x + 2 * U, 0);
        bulles(h, x, [[5, 2.6], [9.5, 2.6], [14, 2.6]]);
        h.objet(x + 9.5 * U, 3.8);
        h.sol(x + 18.5 * U, x + 22.5 * U, 0);
        return { l: 22.5, g: 0 };
      } },
      { nom: "Montée", f(h, x) {
        h.sol(x, x + 2 * U, 0);
        bulles(h, x, [[5, 2.2], [9, 3.2], [13, 4.2], [17, 5.2]]);
        h.objet(x + 19.5 * U, 6.4);
        h.sol(x + 25 * U, x + 29 * U, 0);
        return { l: 29, g: 0 };
      } },
      { nom: "Plafond de scies", f(h, x) {
        h.sol(x, x + 2 * U, 0);
        bulles(h, x, [[6, 2.4], [11, 2.4], [16, 2.4]]);
        h.scie(x + 8.5 * U, 5.2, 0.15, 2); h.scie(x + 13.5 * U, 5.2, 0.15, 2, 3.14);
        h.objet(x + 13.5 * U, 3.6);
        h.sol(x + 21 * U, x + 25 * U, 0);
        return { l: 25, g: 0 };
      } },
      { nom: "Zigzag", f(h, x) {
        h.sol(x, x + 2 * U, 0);
        bulles(h, x, [[5, 1.8], [9, 3.8], [13, 1.8]]);
        h.objet(x + 7 * U, 3.4);
        h.sol(x + 17 * U, x + 21 * U, 0);
        return { l: 21, g: 0 };
      } },
      { nom: "Scies battantes", f(h, x) {
        h.sol(x, x + 2 * U, 0);
        bulles(h, x, [[5, 2.6], [10, 2.6], [15, 2.6]]);
        h.scieSync(x + 7.5 * U, 2.6, 1.4, 1.6, 0, 7); h.scieSync(x + 12.5 * U, 2.6, 1.4, 1.6, 0, 7);
        h.objet(x + 10 * U, 4);
        h.sol(x + 20 * U, x + 24 * U, 0);
        return { l: 24, g: 0 };
      } },
      { nom: "Deux chemins", emplacements: 3, f(h, x, g, v) {
        h.sol(x, x + 23 * U, 0);
        [6, 9.5, 13, 16.5].forEach((c) => h.pique(x + c * U, 0));
        bulles(h, x, [[5, 3.6], [9.5, 4.6], [14, 4.6]]);
        h.place(x, v, [[11.2, 0], [11.8, 5.6], [20, 0]]);
        return { l: 23, g: 0 };
      } },
      { nom: "Yo-yo", f(h, x) {
        h.sol(x, x + 2 * U, 0);
        bulles(h, x, [[5, 3], [10, 0.8], [15, 3.4]]);
        h.objet(x + 12.5 * U, 3.4);
        h.sol(x + 20 * U, x + 24 * U, 0);
        return { l: 24, g: 0 };
      } },
      { nom: "Saut de foi", f(h, x) {
        h.sol(x, x + 2 * U, 0);
        bulles(h, x, [[5, 2.4], [13, 2.4]]);
        h.scie(x + 9 * U, 1.2, 0.2, 2);
        h.objet(x + 9 * U, 4.4);
        h.sol(x + 18 * U, x + 22 * U, 0);
        return { l: 22, g: 0 };
      } },
      { nom: "Tapis de piques", f(h, x) {
        h.sol(x, x + 22 * U, 0);
        for (let c = 5; c <= 17; c++) h.pique(x + c * U, 0);
        bulles(h, x, [[6.5, 2.4], [10.5, 3], [14.5, 2.4]]);
        h.objet(x + 12.5 * U, 4.2);
        return { l: 22, g: 0 };
      } },
      { nom: "Grand huit", f(h, x) {
        h.sol(x, x + 2 * U, 0);
        bulles(h, x, [[4.5, 2], [8, 3.4], [11.5, 4.6], [17, 3.4], [20.5, 2]]);
        h.scieSync(x + 14.25 * U, 6.6, 0.6, 1.6, 0, 8);
        h.objet(x + 14.25 * U, 5);
        h.sol(x + 25 * U, x + 29 * U, 0);
        return { l: 29, g: 0 };
      } },
    ];
  })());
  SETS.push((function () { // set 9 — SOUTERRAIN (01/12/2026, réglé avec Denis dans l'essai) : passages sous le sol (jusqu'au niveau -2,5),
    // deux chemins : dessous, boyaux étroits avec l'objet ; dessus, plus simple
    const S = (h, x, a, b, g) => h.sol(x + a * U, x + b * U, g);
    // boyau : liste de tronçons [a, b, fond, plafond] ; plafond null = trou ouvert (entrée / sortie)
    function boyau(h, x, tr) {
      for (const [a, b, fd, pl] of tr) {
        S(h, x, a, b, fd);
        if (pl != null) h.pilier(x + a * U, pl, -pl, b - a); // croûte : du plafond du boyau jusqu'au niveau 0 (dessus = chemin du haut)
      }
    }
    const P = (h, x, i, g) => h.pique(x + i * U, g), PH = (h, x, i, g) => h.piqueHaut(x + i * U, g);
    const enterree = (h) => { const l = h.m.scies; l[l.length - 1].sous = true; }; // scie à moitié dans le sol : dessinée sous le sol
    // Règles : trous d'entrée larges (3,5 blocs, sinon on se cogne dans la paroi en tombant) ; boyau bas = 1,4 de haut ;
    // là où il y a un pique au fond, plafond relevé (2,2 de haut) pour pouvoir sauter.
    const BAS = -1.0, HAUT = -0.2; // plafonds : boyau bas / passage d'un pique (fond à -2,4)
    return [
      { nom: "Souterrain", f(h, x) {
        S(h, x, 0, 4, 0);
        boyau(h, x, [[4, 7.5, -2.4, null], [7.5, 10, -2.4, BAS], [10, 14, -2.4, HAUT], [14, 18, -2.4, BAS], [18, 20.5, -2.4, null], [20.5, 22, -1.2, null]]);
        P(h, x, 11.5, -2.4); h.objet(x + 16 * U, -1.9);
        P(h, x, 9, 0); P(h, x, 16, 0); h.tremplin(x + 3 * U, 0); h.pilier(x + 11 * U, 0, 1, 2); h.bulle(x + 15 * U, 2.2); // dessus : tremplin → on atterrit sur le bloc → bulle au-dessus du pique
        S(h, x, 22, 26, 0);
        return { l: 26, g: 0 };
      } },
      { nom: "Lacets", f(h, x) { // le boyau monte et descend sans arrêt
        S(h, x, 0, 4, 0);
        boyau(h, x, [[4, 7.5, -2.4, null], [7.5, 10, -2.4, HAUT], [10, 13, -1.6, HAUT], [13, 16, -2.4, HAUT], [16, 19, -1.6, HAUT], [19, 21.5, -2.4, HAUT], [21.5, 24, -2.4, null], [24, 25.5, -1.2, null]]);
        h.objet(x + 17.5 * U, -1.1);
        h.pique(x + 11 * U, 0); h.pique(x + 17 * U, 0);
        S(h, x, 25.5, 30, 0);
        return { l: 30, g: 0 };
      } },
      { nom: "Chambre haute", f(h, x) { // dessous : on remonte dans une petite chambre (objet), on redescend, 2 piques ; dessus : piques + bulle
        S(h, x, 0, 4, 0);
        boyau(h, x, [[4, 6.5, -2.4, null], [6.5, 12, -2.4, BAS], [12, 14.5, -2.4, HAUT], [14.5, 19, -1.4, HAUT], [19, 24, -2.4, HAUT], [24, 25.5, -2.4, null], [25.5, 26.7, -1.2, null]]);
        h.objet(x + 17 * U, -0.9); P(h, x, 22, -2.4); // après l'objet : un pique en bas
        h.bulle(x + 12.5 * U, 2.6); for (let i = 14; i <= 20; i++) P(h, x, i, 0);
        S(h, x, 26.7, 32, 0);
        return { l: 32, g: 0 };
      } },
      { nom: "Dents", f(h, x) { // piques en bas et en haut du boyau, en alternance
        S(h, x, 0, 4, 0);
        boyau(h, x, [[4, 7.5, -2.4, null], [7.5, 21, -2.4, HAUT], [21, 23.5, -2.4, null], [23.5, 25, -1.2, null]]);
        for (const i of [10, 16]) P(h, x, i, -2.4);
        for (const i of [13, 19]) PH(h, x, i, HAUT);
        h.objet(x + 14.5 * U, -1.9);
        h.pilier(x + 10 * U, 0, 1, 1); h.pilier(x + 16 * U, 0, 1, 1);
        S(h, x, 25, 29, 0);
        return { l: 29, g: 0 };
      } },
      { nom: "Escalier enterré", f(h, x) { // marches qui descendent puis remontent sous terre
        S(h, x, 0, 4, 0);
        boyau(h, x, [[4, 6.5, -0.8, null], [6.5, 9, -1.4, HAUT], [9, 11, -2.0, -0.6], [11, 15, -2.5, -0.6], [15, 17, -1.9, HAUT], [17, 19.5, -1.3, null], [19.5, 21.5, -0.7, null]]);
        h.objet(x + 13 * U, -2);
        h.tapis(x + 7 * U, x + 14.5 * U, 0, 1); h.scie(x + 12 * U, 1.5, 0.8, 1.6); // dessus : tapis rapide + scie
        S(h, x, 21.5, 25, 0);
        return { l: 25, g: 0 };
      } },
      { nom: "Deux terriers", f(h, x) { // dessous : deux chambres, l'objet dans la 2e ; dessus plus court : bulle → par-dessus les piques → petit pilier
        S(h, x, 0, 4, 0);
        boyau(h, x, [[4, 7.5, -2.4, null], [7.5, 12, -2.4, BAS], [12, 14, -2.4, null], [14, 15.4, -1.2, null]]);
        S(h, x, 15.4, 16, 0);
        boyau(h, x, [[16, 19.5, -2.4, null], [19.5, 24, -2.4, BAS], [24, 26, -2.4, null], [26, 27.4, -1.2, null]]);
        h.objet(x + 22 * U, -1.9);
        h.bulle(x + 5.5 * U, 1.6); P(h, x, 8, 0); P(h, x, 9, 0); P(h, x, 10, 0); h.pilier(x + 11 * U, 0, 1.5, 1);
        h.bulle(x + 17.5 * U, 1.6); P(h, x, 20, 0); P(h, x, 21, 0); P(h, x, 22, 0); h.pilier(x + 23 * U, 0, 1.5, 1);
        S(h, x, 27.4, 31, 0);
        return { l: 31, g: 0 };
      } },
      { nom: "Tapis du dessous", f(h, x) { // dessous, un tapis rapide ; dessus, un tapis lent et des piques
        S(h, x, 0, 4, 0);
        boyau(h, x, [[4, 7.5, -2.4, null], [7.5, 21, -2.4, BAS], [21, 23.5, -2.4, null], [23.5, 25, -1.2, null]]);
        h.tapis(x + 8 * U, x + 20 * U, -2.4, 1);
        h.scieH(x + 11 * U, -0.2, 1, 2, 0, 9); enterree(h); h.scie(x + 16.5 * U, 1.2, 0.9, 1.6); h.objet(x + 14 * U, 0.5); // dessus : scie à moitié dans le sol (gauche-droite), objet, scie qui monte et descend
        S(h, x, 25, 29, 0);
        return { l: 29, g: 0 };
      } },
      { nom: "Fente", f(h, x) { // escalier : au bout de la 2e marche, une fente (juste la taille du cube) mène au petit souterrain ;
        // en bas de l'escalier, à droite, un tapis rapide : il faut sauter de la dernière marche pour le prendre
        S(h, x, 0, 4, 0); S(h, x, 4, 6, 1); S(h, x, 6, 8, 2);            // marches 1 et 2
        S(h, x, 8, 13, -1.6); h.pilier(x + 9.3 * U, -0.4, 3.4, 2); h.pilier(x + 11.3 * U, -0.4, 0.4, 1.7); // fente (8 → 9,3), dernière marche courte, croûte
        boyau(h, x, [[13, 16, -2.4, BAS], [16, 18.5, -2.4, null], [18.5, 20, -1.2, null]]);
        h.tapis(x + 11.3 * U, x + 16 * U, 0, 1);                          // tapis rapide en bas de l'escalier (plus long)
        h.objet(x + 14.5 * U, -1.9);
        S(h, x, 20, 24, 0);
        return { l: 24, g: 0 };
      } },
      { nom: "Grotte", f(h, x) { // dessous : grande chambre, stalactites et piques, objet ; dessus : plafond très bas, 2 tapis rapides
        // et un trou juste après l'objet : un bon petit saut fait passer d'un tapis à l'autre, sinon on tombe dans la grotte (après l'objet)
        S(h, x, 0, 4, 0);
        boyau(h, x, [[4, 7.5, -2.5, null], [7.5, 15.5, -2.5, -0.3], [15.5, 19, -2.5, null], [19, 21, -2.5, -0.3], [21, 22.5, -2.5, null], [22.5, 24, -1.2, null]]);
        PH(h, x, 10, -0.3); PH(h, x, 13.5, -0.3); P(h, x, 12, -2.5); P(h, x, 20, -2.5);
        h.objet(x + 14.5 * U, -2);
        h.pilierHaut(x + 15 * U, 1.9, 4.5);                                 // plafond bas juste au-dessus du trou : petit saut en longueur
        h.tapis(x + 9 * U, x + 15.5 * U, 0, 1); h.tapis(x + 19 * U, x + 21 * U, 0, 1);
        S(h, x, 24, 28, 0);
        return { l: 28, g: 0 };
      } },
      { nom: "Égout", f(h, x) { // boyau étroit, une scie va et vient : passer au bon moment
        S(h, x, 0, 4, 0);
        boyau(h, x, [[4, 7.5, -2.4, null], [7.5, 22, -2.4, -0.6], [22, 24.5, -2.4, null], [24.5, 26, -1.2, null]]);
        h.scieH(x + 14 * U, -2.6, 2, 2.4, 0, 9); enterree(h); h.objet(x + 17.5 * U, -1.9); // scie à moitié dans le sol (on la saute), objet juste après
        P(h, x, 11, 0); P(h, x, 17, 0);
        S(h, x, 26, 30, 0);
        return { l: 30, g: 0 };
      } },
    ];
  })());
  SETS.push((function () { // set 10 — ZONES SOMBRES (01/12/2026, réglé avec Denis dans l'essai) : seul un halo autour du cube éclaire
    const S = (h, x, a, b, g) => h.sol(x + a * U, x + b * U, g);
    const P = (h, x, i, g) => h.pique(x + i * U, g), PH = (h, x, i, g) => h.piqueHaut(x + i * U, g);
    const B = (h, x, i, n, w, g0) => h.pilier(x + i * U, g0 || 0, n, w || 1); // bloc posé (dessus à g0 + n)
    const N = (h, x, a, b) => h.sombre(x + a * U, x + b * U);
    return [
      { nom: "Sombre", f(h, x) {
        S(h, x, 0, 21, 0); N(h, x, 2, 20);
        P(h, x, 5, 0); P(h, x, 9, 0); P(h, x, 10, 0); B(h, x, 13, 1); P(h, x, 17, 0);
        h.bulle(x + 15.2 * U, 2.8); h.dalle(x + 16.5 * U, x + 20.5 * U, 4.2); h.objet(x + 18.5 * U, 5);
        return { l: 21, g: 0 };
      } },
      { nom: "Couloir sombre", f(h, x) {
        S(h, x, 0, 22, 0); N(h, x, 2, 20); h.pilierHaut(x + 4 * U, 3.4, 14);
        P(h, x, 7, 0); PH(h, x, 11, 3.4); P(h, x, 14, 0);
        h.bulle(x + 18.5 * U, 1.8); h.objet(x + 20.5 * U, 5.2); // objet haut à droite : saut + bulle
        return { l: 22, g: 0 };
      } },
      { nom: "Sombre secret", f(h, x) { // un escalier descend au souterrain (objet) ; dessus, sur la dalle, un tapis rapide pour ceux qui passent par le haut
        N(h, x, 1, 31); S(h, x, 0, 8, 0);
        B(h, x, 3, 1); P(h, x, 6, 0);
        S(h, x, 8, 9.5, -0.8); S(h, x, 9.5, 11, -1.6); S(h, x, 11, 25, -2.4);   // escalier qui descend, puis le fond du souterrain
        B(h, x, 12.5, 1, 10.5, -1);                                              // dalle au-dessus du souterrain (dessus au niveau 0)
        h.tapis(x + 15 * U, x + 22.5 * U, 0, 1);                                 // tapis rapide en haut, un peu plus loin
        h.objet(x + 19 * U, -1.9);
        S(h, x, 25, 27, -1.2); S(h, x, 27, 32, 0); P(h, x, 29.5, 0);
        return { l: 32, g: 0 };
      } },
      { nom: "Escalier noir", f(h, x) { // marches dans le noir, puis un trou vide : l'objet est dedans contre la paroi de droite, juste au-dessus
        // d'une bulle qui fait ressauter jusqu'au bord ; à la sortie, un tapis rapide
        S(h, x, 0, 4, 0); N(h, x, 3, 27);
        S(h, x, 4, 7, 1); S(h, x, 7, 10, 2); S(h, x, 10, 13, 3); S(h, x, 13, 16, 2);   // escalier
        S(h, x, 19.5, 29, 2); h.tapis(x + 19.5 * U, x + 27 * U, 2, 1);                   // trou vide (16 → 19,5), sortie avec tapis rapide
        P(h, x, 11.5, 3); h.objet(x + 19 * U, 0.6); h.bulle(x + 19 * U, -0.3);
        return { l: 29, g: 2 };
      } },
      { nom: "Bulles dans le noir", f(h, x) { // un grand trou dans le noir : il faut les 3 bulles pour en sortir (la 3e plus loin)
        S(h, x, 0, 4, 0); N(h, x, 3, 24);
        h.bulle(x + 7 * U, 1.8); h.bulle(x + 11 * U, 2.6); h.bulle(x + 16.5 * U, 2.2); h.objet(x + 11 * U, 4);
        S(h, x, 21, 25, 0);
        return { l: 25, g: 0 };
      } },
      { nom: "Tapis noir", f(h, x) { // un tapis rapide plonge dans le noir, piques espacés
        S(h, x, 0, 24, 0); N(h, x, 4, 22);
        h.tapis(x + 3 * U, x + 21 * U, 0, 1); P(h, x, 8, 0); P(h, x, 13, 0); P(h, x, 18, 0);
        h.objet(x + 15.5 * U, 2.4);
        return { l: 24, g: 0 };
      } },
      { nom: "Plafond noir", f(h, x) { // plafond bas dans le noir, avec des trous vers le haut : l'objet est caché dans l'un d'eux
        S(h, x, 0, 24, 0); N(h, x, 2, 22);
        h.pilierHaut(x + 4 * U, 2.4, 3); h.pilierHaut(x + 12 * U, 2.4, 2); h.pilierHaut(x + 18.5 * U, 2.4, 2.5);
        P(h, x, 9.5, 0); P(h, x, 16, 0); h.objet(x + 9.5 * U, 2.5); // piques sous les trous du plafond ; l'objet dans un trou
        return { l: 24, g: 0 };
      } },
      { nom: "Scies noires", f(h, x) { // trois scies espacées qui montent et descendent ; près de la 3e, une marche haute → bulle → objet en haut
        S(h, x, 0, 32, 0); N(h, x, 2, 30);
        h.scie(x + 7 * U, 1.6, 1, 1.6, 0); h.scie(x + 14 * U, 1.6, 1, 1.6, 1.5); h.scie(x + 22 * U, 1.6, 1, 1.6, 3);
        h.dalle(x + 18 * U, x + 19.5 * U, 2.2); h.bulle(x + 22 * U, 4.2); h.objet(x + 25 * U, 5.6);
        return { l: 32, g: 0 };
      } },
      { nom: "Trous noirs", f(h, x) { // petits trous dans le noir : on ne les voit qu'au dernier moment
        S(h, x, 0, 6, 0); N(h, x, 3, 23);
        S(h, x, 8, 11, 0); S(h, x, 13, 15, 0); S(h, x, 17.5, 20, 0); S(h, x, 22, 26, 0);
        h.objet(x + 16.2 * U, 1.8);
        return { l: 26, g: 0 };
      } },
      { nom: "Piliers noirs", f(h, x) { // piliers en bas et en haut en alternance ; sous ceux du haut, une stalactite qui tombe après le premier
        S(h, x, 0, 30, 0); N(h, x, 2, 28);
        B(h, x, 5, 1.2); B(h, x, 14, 1.2); B(h, x, 23, 1.2);
        h.pilierHaut(x + 9.5 * U, 3.8, 1); h.pilierHaut(x + 18.5 * U, 3.8, 1);
        h.stalactite(x + 9.5 * U, 3.8, 0); h.stalactite(x + 18.5 * U, 3.8, 0);
        h.objet(x + 16.5 * U, 1.2);
        return { l: 30, g: 0 };
      } },
    ];
  })());
  SETS.push((function () { // set 11 — LASERS (02/12/2026, réglé avec Denis dans l'essai) : portes laser, lasers horizontaux, suiveurs, poursuivants
    const S = (h, x, a, b, g) => h.sol(x + a * U, x + b * U, g);
    const D = (h, x, a, b, g) => h.dalle(x + a * U, x + b * U, g);
    const P = (h, x, i, g) => h.pique(x + i * U, g);
    const L = (h, x, i, g1, g2, per, ph, o) => h.laser(x + i * U, g1, g2, per, ph, o);            // porte laser
    const LH = (h, x, a, b, g, per, ph, o) => h.laserH(x + a * U, x + b * U, g, per, ph, o);     // laser horizontal
    return [
      { nom: "Lasers", f(h, x) { // (hors set) trois portes : rayon du bas (sauter) ou du haut (rester bas), en alternance
        S(h, x, 0, 30, 0);
        [5, 14, 23].forEach((i, k) => { L(h, x, i, 0, 1.6, 1.4, k * 1.7); L(h, x, i, 2.2, 5, 1.4, k * 1.7 + Math.PI); }); // 3 portes
        return { l: 30, g: 0 };
      } },
      { nom: "Tremplin", f(h, x) { // (hors set) le tremplin mène à une plateforme haute gardée par une porte laser, objet au bout
        S(h, x, 0, 20, 0); h.tremplin(x + 1.5 * U, 0); D(h, x, 6, 18, 5);
        P(h, x, 9, 0); P(h, x, 13, 0);
        L(h, x, 12, 5, 6.6, 1.4, 0, { repousse: true }); L(h, x, 12, 7.2, 10, 1.4, Math.PI, { repousse: true });
        h.objet(x + 16 * U, 6.2);
        return { l: 20, g: 0 };
      } },
      { nom: "Laser qui suit", f(h, x) { // un laser horizontal suit ta hauteur, se bloque puis tire : changer de hauteur au bon moment
        S(h, x, 0, 26, 0); D(h, x, 7, 11, 2.2); D(h, x, 14, 18, 2.2);
        LH(h, x, 4, 22, 1, 1.8, 0, { suit: true }); h.objet(x + 16 * U, 2.8);
        return { l: 26, g: 0 };
      } },
      { nom: "Sol clignotant", f(h, x) { // tout le sol est un laser qui clignote (éteint 0,9 s, allumé 0,1 s) : sauter au bon moment,
        // dans un long tunnel ; l'objet est dans une petite cavité du plafond (petit saut en cloche)
        const R = { seuil: 0.951 }, sol = (a, b, g) => LH(h, x, a, b, g + 0.15, 1.0, 0, R);
        S(h, x, 0, 38, 0);
        sol(3, 34, 0);
        h.pilierHaut(x + 3 * U, 3.2, 10.5); h.pilierHaut(x + 13.5 * U, 4.6, 5); h.pilierHaut(x + 18.5 * U, 3.2, 15.5); // tunnel, grande cavité (13,5 → 18,5)
        h.objet(x + 16 * U, 3.9);
        return { l: 38, g: 0 };
      } },
      { nom: "Cascade", f(h, x) { // trois portes laser décalées dans le temps : trouver le rythme
        S(h, x, 0, 24, 0);
        [5, 11, 17].forEach((i, k) => L(h, x, i, 0, 3, 1.6, k * 2.1));
        h.objet(x + 14 * U, 0.6);
        return { l: 24, g: 0 };
      } },
      { nom: "Balayage", f(h, x) { // escalier sous un laser horizontal qui clignote à mi-hauteur
        S(h, x, 0, 4, 0); S(h, x, 4, 8, 1); S(h, x, 8, 12, 2); S(h, x, 12, 16, 3); S(h, x, 16, 20, 2); S(h, x, 20, 24, 1); S(h, x, 24, 27, 0);
        LH(h, x, 11, 17, 4.4, 1.6, 0); h.bulle(x + 14 * U, 5.8); h.objet(x + 15 * U, 8.4); // laser au-dessus de la marche du haut ; bulle au-dessus du laser, alignée sur le sommet ; objet encore plus haut
        return { l: 27, g: 0 };
      } },
      { nom: "Tunnel poursuite", f(h, x) { // dès qu'on entre dans le tunnel, deux lasers s'allument derrière et avancent un peu plus vite que le cube :
        // slalom entre les piques du sol et du plafond sans se cogner, sinon ils rattrapent ; l'objet à la fin du tunnel ; les lasers s'arrêtent à la sortie
        S(h, x, 0, 30, 0); h.pilierHaut(x + 4 * U, 3.0, 22);
        h.chasse(x + 5 * U, x + 26 * U, 0, 3, 1.1, 3.5);
        [8, 12, 16, 20].forEach((i) => P(h, x, i, 0));                          // piques du sol
        [10, 14, 18, 22].forEach((i) => h.piqueHaut(x + i * U, 3.0));           // piques du plafond, en quinconce
        h.objet(x + 24.5 * U, 0.6);
        return { l: 30, g: 0 };
      } },
      { nom: "Montée laser", f(h, x) { // deux chemins : en haut, on monte de bulle en bulle entre des lasers fixes jusqu'à l'objet ;
        // en bas, le sol continue avec deux scies horizontales qui font des va-et-vient
        const T = { toujours: true };
        S(h, x, 0, 30, 0);
        LH(h, x, 4.5, 7.5, 1.3, 1, 0, T);                                       // laser sous la première bulle
        h.bulle(x + 6 * U, 1.8); h.bulle(x + 10 * U, 3.2); h.bulle(x + 14 * U, 4.6);
        LH(h, x, 8, 12, 2.6, 1, 0, T); LH(h, x, 12, 16, 4, 1, 0, T);            // lasers fixes
        D(h, x, 16, 24, 4.6); h.objet(x + 23 * U, 5.2);                        // plateforme plus longue, objet au bout
        h.scieH(x + 19 * U, 0.45, 1.5, 2, 0, 9); h.scieH(x + 25 * U, 0.45, 1.5, 2, 1, 9);   // en bas : deux scies qui vont et viennent
        return { l: 30, g: 0 };
      } },
      { nom: "Tapis laser", f(h, x) { // un tapis rapide fonce vers une porte laser : le rythme change avec la vitesse
        S(h, x, 0, 24, 0); h.tapis(x + 3 * U, x + 12 * U, 0, 1);
        L(h, x, 13, 0, 1.6, 1.2, 0); L(h, x, 13, 2.2, 5, 1.2, Math.PI); L(h, x, 19, 0, 3, 1.2, 2);
        h.objet(x + 16 * U, 0.6);
        return { l: 24, g: 0 };
      } },
      { nom: "Deux suiveurs", f(h, x) { // deux lasers qui suivent, l'un après l'autre, avec une plateforme pour changer de hauteur
        S(h, x, 0, 30, 0); D(h, x, 9, 13, 2.4); D(h, x, 19, 23, 2.4);
        LH(h, x, 4, 14, 1, 1.8, 0, { suit: true }); LH(h, x, 16, 26, 1, 1.8, 0, { suit: true });
        h.objet(x + 21 * U, 3);
        return { l: 30, g: 0 };
      } },
    ];
  })());
  SETS.push((function () { // set 12 — ÉBOULEMENT (02/12/2026, réglé avec Denis dans l'essai) : blocs qui tombent, pont qui s'effondre
    const S = (h, x, a, b, g) => h.sol(x + a * U, x + b * U, g);
    const D = (h, x, a, b, g) => h.dalle(x + a * U, x + b * U, g);
    const P = (h, x, i, g) => h.pique(x + i * U, g);
    const T = (h, x, i, gHaut, gFin, w, ht, o) => h.tombant(x + i * U, gHaut, gFin, w, ht, o);          // bloc qui tombe
    const PL = (h, x, a, b, gBas) => h.pilierHaut(x + a * U, gBas, b - a);                    // plafond
    const FENTES = (h, x, a, b, fentes) => { let c = a; for (const [f1, f2] of fentes) { if (f1 > c) S(h, x, c, f1, 0); c = f2; } S(h, x, c, b, 0); }; // sol percé de fentes
    const DT_PONT = 0.11; // pont : une case tombe toutes les 0,11 s (le cube fait une case en ≈ 0,09 s)
    const VIDE = -9; // les blocs tombent jusque-là : hors de l'écran
    const PB = 3.2;
    let PYR = { delai: 1.25, vit: 4, porteur: true }, HPYR = 3.6; // pyramides : réglage + hauteur de la plateforme // pyramides : bas des colonnes au niveau PB
    let GB = { delai: 0.85, vit: 4, porteur: true }, HGB = 3.6;   // gros bloc : réglage + hauteur de la plateforme
    let ESC = { delai: 1.3, vit: 4, porteur: true }, HESC = 3.6; // escalier qui tombe
    const LENT = { delai: 0.9, vit: 3, porteur: true }; // descend à vitesse constante (3 blocs/s) ; on peut monter dessus pendant la chute
    return [
      { nom: "Éboulement", f(h, x) { // (hors set) des cubes se détachent du plafond juste avant qu'on arrive : on saute par-dessus
        S(h, x, 0, 18, 0); PL(h, x, 2, 16, 5);
        [5, 10, 14].forEach((i) => T(h, x, i, 5, 0));
        return { l: 18, g: 0 };
      } },
      { nom: "Pyramides qui tombent", f(h, x) { // deux pyramides de boîtes se décrochent du plafond et tombent dans le vide par des fentes du sol :
        // sauter dessus pendant leur chute pour atteindre la plateforme du haut et l'objet ; sinon on continue en bas
        const col = [[7, 2], [8, 3], [9, 2], [13, 2], [14, 3], [15, 4], [16, 3]];
        FENTES(h, x, 0, 30, [[7, 10], [13, 17]]); PL(h, x, 1, 18, 7.4);
        col.forEach(([i, n]) => T(h, x, i, PB + n, VIDE, 1, n, PYR));   // colonnes alignées par le bas (forme de pyramide)
        D(h, x, 18, 25, HPYR); h.objet(x + 23.5 * U, HPYR + 0.6);
        return { l: 30, g: 0 };
      } },
      { nom: "Pont qui s'effondre", f(h, x) { // un long pont au-dessus du vide qui s'effondre case par case à son propre rythme dès qu'on y monte (à toi d'aller vite) ;
        // tombent du plafond sur le pont : un bloc, un pilier (2 de haut), une stalactite, puis un autre pilier ; si on reste bloqué, on tombe
        S(h, x, 0, 4, 0); const pont = h.fragile(x + 4 * U, 0, 20, { dt: DT_PONT }); S(h, x, 24, 30, 0); PL(h, x, 3, 22, 5);
        T(h, x, 7, 5, 0, 1, 1, { sur: pont[3].id }); T(h, x, 12, 5, 0, 1, 2, { sur: pont[8].id });
        h.stalactite(x + 16 * U, 5, 0); T(h, x, 20, 5, 0, 1, 2, { sur: pont[16].id });
        h.objet(x + 10 * U, 1.8);
        return { l: 30, g: 0 };
      } },
      { nom: "Avalanche", f(h, x) { // on descend un escalier pendant que des rochers dégringolent sur les marches
        S(h, x, 0, 4, 3); S(h, x, 4, 8, 2); S(h, x, 8, 12, 1); S(h, x, 12, 20, 0); PL(h, x, 3, 18, 6.5);
        T(h, x, 6, 6.5, 2); T(h, x, 10, 6.5, 1); T(h, x, 15, 6.5, 0);
        return { l: 20, g: 0 };
      } },
      { nom: "Grotte instable", f(h, x) { // tunnel bas : des blocs tombent devant toi, il faut sauter dessus pour continuer
        S(h, x, 0, 24, 0); PL(h, x, 3, 21, 3.2);
        T(h, x, 7, 3.2, 0); T(h, x, 12, 3.2, 0, 2, 1); T(h, x, 17, 3.2, 0);
        h.objet(x + 13 * U, 1.6);
        return { l: 24, g: 0 };
      } },
      { nom: "Gros bloc", f(h, x) { // un gros bloc (2 × 2) tombe dans le vide par une fente : sauter dessus au bon moment pour atteindre
        // la plateforme haute avec l'objet ; sinon on saute la fente et on continue en bas
        FENTES(h, x, 0, 28, [[10, 12]]); PL(h, x, 1, 12, 5.2);
        T(h, x, 10, 5.2, VIDE, 2, 2, GB); D(h, x, 13, 20, HGB); h.objet(x + 18.5 * U, HGB + 0.6);
        return { l: 28, g: 0 };
      } },
      { nom: "Pont de rochers", f(h, x) { // un trou : les rochers tombent dedans et forment un pont pour traverser
        S(h, x, 0, 6, 0); S(h, x, 6, 16, -1); S(h, x, 16, 22, 0); PL(h, x, 4, 18, 5);
        [7, 10, 13].forEach((i) => T(h, x, i, 5, -1));
        P(h, x, 8.5, -1); P(h, x, 11.5, -1); P(h, x, 14.5, -1);
        return { l: 22, g: 0 };
      } },
      { nom: "Escalier qui tombe", f(h, x) { // des blocs de plus en plus hauts tombent dans le vide par des fentes : monter dessus pendant leur
        // chute pour atteindre la plateforme et l'objet ; sinon on continue en bas (piques)
        FENTES(h, x, 0, 28, [[7, 8], [9, 10], [11, 12]]); PL(h, x, 1, 18, 6.5);
        T(h, x, 7, 6.5, VIDE, 1, 1, ESC); T(h, x, 9, 6.5, VIDE, 1, 2, ESC); T(h, x, 11, 6.5, VIDE, 1, 3, ESC);
        D(h, x, 12, 18, HESC); h.objet(x + 17 * U, HESC + 0.6);
        return { l: 28, g: 0 };
      } },
      { nom: "Corniche", f(h, x) { // en haut, des dalles fragiles avec l'objet ; en bas, des rochers tombent
        S(h, x, 0, 26, 0); PL(h, x, 3, 22, 6);
        D(h, x, 4, 6, 1.4); h.fragile(x + 6 * U, 2.8, 10); h.objet(x + 13 * U, 3.4);
        [9, 14, 19].forEach((i) => T(h, x, i, 6, 0));
        return { l: 26, g: 0 };
      } },
      { nom: "Fuite", f(h, x) { // un tapis rapide : les rochers tombent pile devant toi, il faut sauter au dernier moment
        S(h, x, 0, 26, 0); PL(h, x, 3, 23, 5); h.tapis(x + 3 * U, x + 22 * U, 0, 1);
        [8, 13, 18].forEach((i) => T(h, x, i, 5, 0));
        h.objet(x + 15.5 * U, 2);
        return { l: 26, g: 0 };
      } },
    ];
  })());
  SETS.push((function () { // set 13 — EFFONDREMENT (02/12/2026, réglé avec Denis dans l'essai) : dalles qui cèdent (vagues, pièges), plafonds qui tombent
    const S = (h, x, a, b, g) => h.sol(x + a * U, x + b * U, g);
    const D = (h, x, a, b, g) => h.dalle(x + a * U, x + b * U, g);
    const P = (h, x, i, g) => h.pique(x + i * U, g);
    const F = (h, x, a, n, g, o) => h.fragile(x + a * U, g, n, o);   // n dalles fissurées à partir de a, au niveau g
    // Principe : le cube avance à vitesse fixe ; tout est au-dessus du vide (pas de chemin de secours),
    // et les dalles tombent à leur rythme (vagues, pièges qui cèdent juste devant, rochers) : il faut sauter au bon moment.
    const PIEGE = { dt: 0.001, avance: 6 }; // piège : la case cède quand le cube est à 6 blocs, le trou s'ouvre ~3 blocs devant lui
    const T = (h, x, a, n, g) => F(h, x, a, n, g, PIEGE);
    const G7 = (o) => Object.assign({ garde: true }, o); // 7 : les dalles tombées ne reviennent pas après une chute
    const HAUT7 = { dt: 0.04, avance: 6 }, TROU10 = 5, AV4 = 1.65, HT10 = 4.4; // 10 : en haut, trop haut pour y monter du sol (on y va par la bulle)
    return [
      { nom: "Plafond qui descend", f(h, x) { // le pont s'effondre derrière toi, le plafond descend : des sauts de plus en plus petits par-dessus les ralentisseurs ;
        // derrière toi, chaque morceau de plafond tombe et se range en escalier ; si on tombe, on recommence en montant l'escalier jusqu'à l'objet du haut
        S(h, x, 0, 3, 0); h.pilierHaut(x + 3 * U, 8, 24); F(h, x, 3, 24, 0, { dt: 0.082, garde: true });
        [4.4, 3.8, 3.2, 2.6, 2.1, 1.6].forEach((g, i) => h.tombant(x + (3 + 4 * i) * U, 8, i - (8 - g), 4, 8 - g, { apres: true, vit: 6, porteur: true, garde: true, zone: x + 3 * U }));
        h.tapis(x + 6 * U, x + 9 * U, 0, -1); h.tapis(x + 13 * U, x + 16 * U, 0, -1); h.tapis(x + 20 * U, x + 22 * U, 0, -1);
        h.objet(x + 25 * U, 6.4); S(h, x, 27, 31, 0);
        return { l: 31, g: 0 };
      } },
      { nom: "Pièges", f(h, x) { // pont fissuré au-dessus du vide : des trous s'ouvrent juste devant toi, à sauter
        S(h, x, 0, 3, 0); F(h, x, 3, 5, 0); T(h, x, 8, 2, 0); F(h, x, 10, 4, 0); T(h, x, 14, 3, 0); F(h, x, 17, 3, 0); T(h, x, 20, 2, 0); F(h, x, 22, 3, 0);
        h.objet(x + 15.5 * U, 2.6); S(h, x, 25, 29, 0);
        return { l: 29, g: 0 };
      } },
      { nom: "Vague rapide", f(h, x) { // au début, le choix : la bulle et l'objet (en l'air, on rate le tapis), ou le tapis accélérateur ;
        // ensuite des petites plateformes qui s'écroulent un peu au hasard : lancé par le tapis, on les passe en deux grands sauts ;
        // si on tombe : la crevasse (piques, rebord), plus lent mais passable
        S(h, x, 0, 9, 0); h.tapis(x + 3 * U, x + 9 * U, 0, 1); h.bulle(x + 4.5 * U, 1.6); h.objet(x + 8.5 * U, 4.2);
        const PL = [10, 14, 18, 22, 26], ALEA = [0.05, -0.2, 0.1, -0.05, -0.25, 0.05, 0, -0.15, 0.1, -0.1];
        let vg = null, i = 0;
        PL.forEach((a) => F(h, x, a, 2, 0, { dt: 0.01 }).forEach((f) => { // une seule vague, partie quand le cube entre dans la situation
          if (vg == null) vg = f.vague; const pa = (f.x - x) / U;
          Object.assign(f, { vague: vg, debut: x, k: Math.max(0, Math.round(100 * (pa / 11 + 0.05 + ALEA[i++ % ALEA.length]))) });
        }));
        S(h, x, 9, 30, -2); [14, 19, 24].forEach((a) => P(h, x, a, -2)); // en bas, une crevasse avec des petits piques ; au bout, un rebord à remonter
        S(h, x, 30, 34, 0);
        return { l: 34, g: 0 };
      } },
      { nom: "Course", f(h, x) { // en bas, un parcours de piliers et de piques ; en haut, une plateforme qui s'effondre à la vitesse du cube :
        // depuis le grand pilier, on peut sauter dessus et filer tout droit jusqu'à l'objet du bout
        S(h, x, 0, 29, 0); h.pilier(x + 5 * U, 0, 1, 1); h.pilier(x + 11 * U, 0, 2.5, 1); P(h, x, 15, 0); P(h, x, 18, 0); h.pilier(x + 21 * U, 0, 1, 1); P(h, x, 24, 0);
        F(h, x, 8, 17, 5, { dt: 0.25, avance: 15 }); h.objet(x + 24 * U, 5.8);
        // une seule vague, un peu plus lente que le cube : elle part devant lui, et il la rattrape en sautant du grand pilier
        return { l: 29, g: 0 };
      } },
      { nom: "Éboulis", f(h, x) { // des rochers tombent sur le pont devant toi ; le pont s'effondre tout seul derrière, rochers compris (dans le vide)
        S(h, x, 0, 3, 0); const pont = F(h, x, 3, 18, 0, { dt: 0.09 }); h.pilierHaut(x + 2 * U, 5, 19);
        [7, 12, 17].forEach((a) => h.tombant(x + a * U, 5, 0, 1, 1, { sur: pont[a - 3].id })); h.objet(x + 9.5 * U, 2.2); S(h, x, 21, 25, 0);
        return { l: 25, g: 0 };
      } },
      { nom: "Pique et trou", f(h, x) { // un pique, et juste derrière un piège : sauter tard pour passer les deux d'un coup
        S(h, x, 0, 3, 0); F(h, x, 3, 4, 0); P(h, x, 7, 0); T(h, x, 8, 2, 0); F(h, x, 10, 4, 0);
        P(h, x, 14, 0); T(h, x, 15, 3, 0); F(h, x, 18, 3, 0); h.objet(x + 16 * U, 3); S(h, x, 21, 25, 0);
        return { l: 25, g: 0 };
      } },
      { nom: "Tremplin", f(h, x) { // un tapis accélérateur lance sur le tremplin ; en haut, la plateforme s'effondre très vite :
        // il faut garder l'élan du tapis pour atteindre l'objet au bout ; en bas, des pièges
        S(h, x, 0, 6, 0); h.tapis(x + 0.5 * U, x + 5 * U, 0, 1); h.tremplin(x + 5 * U, 0); F(h, x, 8, 2, 0, G7(PIEGE)); S(h, x, 10, 13, 0); F(h, x, 13, 3, 0, G7(PIEGE)); S(h, x, 16, 19, 0); F(h, x, 19, 2, 0, G7(PIEGE)); S(h, x, 21, 24, 0); // en bas : les pièges cèdent, les plateformes entre eux restent toujours
        F(h, x, 11, 8, 4, G7(HAUT7)); h.objet(x + 17 * U, 4.8); S(h, x, 24, 28, 0);
        return { l: 28, g: 0 };
      } },
      { nom: "Écrasement", f(h, x) { // le pont s'effondre derrière toi ; le plafond tombe doucement et comble les trous (on remarche dessus après une chute) ;
        // l'objet du bout n'est accessible qu'au premier passage réussi : ensuite il est enfoui sous le plafond tombé
        const GA = { garde: true };
        S(h, x, 0, 3, 0); h.pilierHaut(x + 3 * U, 7, 20); F(h, x, 3, 20, 0, { dt: 0.082, garde: true });
        h.tapis(x + 8 * U, x + 11 * U, 0, -1); h.tapis(x + 15 * U, x + 18 * U, 0, -1);
        for (let a = 3; a < 21; a += 2) h.tombant(x + a * U, 7, -1, 2, 1, { delai: 0.02, vit: 2, porteur: true, garde: true });
        h.tombant(x + 21 * U, 7, -1, 1, 2, { delai: 3.13, vit: 1.2, porteur: true, garde: true }); h.tombant(x + 22 * U, 7, -1, 1, 1, { delai: 0.02, vit: 2, porteur: true, garde: true });
        h.objet(x + 21.5 * U, 0.5); S(h, x, 23, 27, 0);
        return { l: 27, g: 0 };
      } },
      { nom: "Bulles et pièges", f(h, x) { // de grands trous s'ouvrent devant toi : rebondir sur la bulle au-dessus pour les franchir
        S(h, x, 0, 3, 0); F(h, x, 3, 4, 0); T(h, x, 7, 5, 0); h.bulle(x + 8.5 * U, 1.4); F(h, x, 12, 4, 0); T(h, x, 16, 6, 0); h.bulle(x + 17.5 * U, 1.4); F(h, x, 22, 3, 0);
        h.objet(x + 20 * U, 3.4); S(h, x, 25, 29, 0);
        return { l: 29, g: 0 };
      } },
      { nom: "Deux étages", f(h, x) { // en haut : le pont s'effondre en vague ; dès qu'on monte sur le tapis, un grand trou s'ouvre devant :
        // réflexe, sauter sur la plateforme de l'objet ; en bas : le sol, une scie et un pique
        S(h, x, 0, 29, 0); P(h, x, 9, 0); h.scieH(x + 19 * U, 0.5, 2, 1.6, 0, 8); // scie qui va et vient (±2 blocs)
        h.bulle(x + 1.5 * U, 2.2); F(h, x, 4, 10, HT10, { dt: 0.08 }); h.tapis(x + 9 * U, x + 13 * U, HT10, 1); F(h, x, 14, TROU10, HT10, { dt: 0.001, avance: 5 });
        F(h, x, 14 + TROU10, 24 - 14 - TROU10, HT10, { dt: 0.08 }); h.objet(x + 22.5 * U, HT10 + 1);
        return { l: 29, g: 0 };
      } },
    ];
  })());
  SETS.push((function () { // set 14 — ASCENSEURS (02/12/2026, réglé avec Denis dans l'essai) : plateformes qui montent et descendent, cages et tunnels
    const S = (h, x, a, b, g) => h.sol(x + a * U, x + b * U, g);
    const P = (h, x, i, g) => h.pique(x + i * U, g);
    const A = (h, x, a, g, w, amp, per, ph, o) => h.mobile(x + a * U, g, w, amp, per, ph, o); // ascenseur : centre au niveau g, monte et descend de ±amp
    return [
      { nom: "Ascenseurs", f(h, x) { // (hors set) trois plateformes qui montent et descendent au-dessus du vide
        S(h, x, 0, 2, 0); A(h, x, 3.5, 0.5, 3, 1.5, 2.4, 0); A(h, x, 8, 0.5, 3, 1.5, 2.6, 2); A(h, x, 12.5, 0.5, 3, 1.5, 2.2, 4); S(h, x, 17, 20, 0);
        return { l: 20, g: 0 };
      } },
      { nom: "Descente au souterrain", f(h, x) { // entrée en hauteur : soit on se laisse descendre par l'ascenseur (on attend contre le mur),
        // soit on saute la cage, le tapis accélérateur nous lance vers deux grandes marches jusqu'en haut ;
        // en bas, un souterrain (objet) qui continue sous les marches (tapis accélérateur) jusqu'à un ascenseur qui remonte tout en haut
        S(h, x, 0, 3, 0); S(h, x, 3, 9, 2);                                                                // entrée haute
        A(h, x, 9, -0.25, 3, 2.25, 3, 0, { traverse: true }); S(h, x, 9, 12, -2.5);                       // cage : l'ascenseur va de 2 à -2,5
        h.pilier(x + 12 * U, 0.5, 1.5, 7); h.tapis(x + 12 * U, x + 17 * U, 2, 1);                        // toit du souterrain (niveau 2, sans trou) et son tapis
        h.pilier(x + 19 * U, 0.5, 3, 7); h.pilier(x + 26 * U, 0.5, 4.5, 6);                               // deux grandes marches (3,5 puis 5)
        S(h, x, 12, 35, -2.5); h.objet(x + 17.5 * U, -1.4);
        h.tapis(x + 21 * U, x + 31 * U, -2.5, 1);                                                          // sous les marches : tapis accélérateur
        A(h, x, 32, 1.3, 3, 3.8, 3, Math.PI / 2, { traverse: true, sync: true, dist: -1.5 * U });     // ascenseur du bout : attend en bas (-2,5), monte à 5,1 dès qu'on est dessus
        S(h, x, 35, 40, 5);
        return { l: 40, g: 5 };
      } },
      { nom: "Montée en ascenseurs", f(h, x) { // des ascenseurs de plus en plus hauts : on monte jusqu'à un sol plus haut
        S(h, x, 0, 3, 0); A(h, x, 4, 0.8, 3, 1, 2.4, 0); A(h, x, 9, 2, 3, 1, 2.4, 2); A(h, x, 14, 3.2, 3, 1, 2.4, 4); S(h, x, 19, 23, 3);
        h.objet(x + 15.5 * U, 5.4);
        return { l: 23, g: 3 };
      } },
      { nom: "Cage d'ascenseur", f(h, x) { // un mur barre le passage : l'ascenseur part du sol et nous monte dans un couloir ;
        // en haut, une scie à moitié dans le sol à sauter, puis un grand trou : on se laisse tomber sur une petite bulle, l'objet juste au-dessus, et on rebondit jusqu'en face
        S(h, x, 0, 8, 0); A(h, x, 5, 2.55, 3, 2.55, 2.6, Math.PI / 2, { traverse: true, sync: true, dist: -1.5 * U });   // l'ascenseur attend en bas (sol) et monte quand on est dessus, jusqu'à 5,1
        h.pilier(x + 8 * U, -4, 9, 8); h.pilierHaut(x + 3 * U, 7.8, 13);             // mur du couloir jusqu'en bas (sol du couloir au niveau 5) et plafond
        h.scie(x + 12 * U, 5, 0, 2); h.m.scies[h.m.scies.length - 1].sous = true;    // scie à moitié enfoncée dans le sol
        h.bulle(x + 19.5 * U, 0.5); h.objet(x + 21 * U, 3.2);                        // grand trou (16 → 24) : bulle en bas, objet un peu plus haut
        S(h, x, 24, 32, 0);
        return { l: 32, g: 0 };
      } },
      { nom: "Contretemps", f(h, x) { // deux ascenseurs côte à côte, l'un monte quand l'autre descend : passer de l'un à l'autre pour atteindre l'objet
        S(h, x, 0, 3, 0); A(h, x, 4, 1.5, 3, 1.5, 2.6, 0); A(h, x, 8, 1.5, 3, 1.5, 2.6, Math.PI); A(h, x, 12, 1.5, 3, 1.5, 2.6, 0); h.objet(x + 13.5 * U, 4.6); S(h, x, 17, 20, 0);
        return { l: 20, g: 0 };
      } },
      { nom: "Bulle en haut", f(h, x) { // en haut de sa course, l'ascenseur amène près d'une bulle : rebond vers l'objet très haut
        S(h, x, 0, 3, 0); A(h, x, 4, 1.2, 3, 1.4, 2.6, 0); h.bulle(x + 9 * U, 3.6); h.objet(x + 11 * U, 6); A(h, x, 11, 0.8, 3, 1, 2.2, 1); S(h, x, 16, 20, 0);
        return { l: 20, g: 0 };
      } },
      { nom: "Ascenseurs rapides", f(h, x) { // petits ascenseurs qui montent et descendent vite, au-dessus du vide
        S(h, x, 0, 2, 0); [3, 6.5, 10, 13.5].forEach((a, k) => A(h, x, a, 0.6, 2, 1.2, 1.3, k * 1.6)); h.objet(x + 11 * U, 3.4); S(h, x, 17, 20, 0);
        return { l: 20, g: 0 };
      } },
      { nom: "Ascenseur et scie", f(h, x) { // une scie va et vient au-dessus de l'ascenseur : monter quand elle est loin
        S(h, x, 0, 3, 0); A(h, x, 4, 1, 4, 1.4, 2.6, 0); h.scieH(x + 6 * U, 3.6, 2, 1.8, 0, 10); A(h, x, 10, 1, 3, 1, 2.2, 2); h.objet(x + 6 * U, 4.6); S(h, x, 15, 19, 0);
        return { l: 19, g: 0 };
      } },
      { nom: "Deux tunnels", f(h, x) { // le choix : tout droit en bas, une scie qui va et vient ; ou sauter sur un petit ascenseur qui monte dans un tunnel
        // jusqu'à l'objet du haut, puis un autre ascenseur redescend par un second tunnel : on a évité la scie
        S(h, x, 0, 30, 0); h.scieH(x + 14 * U, 0.5, 4, 2, 0, 60);                                              // en bas : la scie
        A(h, x, 5, 4.75, 3, 1.75, 2.4, Math.PI / 2, { traverse: true, sync: true, dist: -1.5 * U });            // 1er ascenseur : attend à 3, monte à 6,5
        h.pilier(x + 8 * U, 3, 3.5, 12); h.objet(x + 14 * U, 7.4);                                               // le haut (niveau 6,5) et l'objet
        A(h, x, 20, 4.25, 3, 2.25, 2.4, -Math.PI / 2, { traverse: true, sync: true, dist: -1.5 * U });          // 2e ascenseur : attend en haut, redescend à 2
        h.pilierHaut(x + 23 * U, 3.2, 2);                                                                         // paroi droite du 2e tunnel, jusqu'en haut
        return { l: 30, g: 0 };
      } },
      { nom: "Deux étages", f(h, x) { // en bas, le sol avec des piques ; en haut, une file d'ascenseurs qui mène à l'objet
        S(h, x, 0, 26, 0); [8, 13, 18].forEach((i) => P(h, x, i, 0)); A(h, x, 3, 1.6, 3, 1, 2.4, 0); A(h, x, 8, 3, 3, 1, 2.4, 2); A(h, x, 13, 3.4, 3, 1, 2.4, 4); A(h, x, 18, 3, 3, 1, 2.4, 0.5);
        h.objet(x + 21.5 * U, 4.6);
        return { l: 26, g: 0 };
      } },
    ];
  })());
  SETS.push((function () { // set 15 — PORTES (03/12/2026, réglé avec Denis dans l'essai) : portes à boutons (vertes, minutées, à verrous, rouges), coups de tête, forcer = 1 s
    const S = (h, x, a, b, g) => h.sol(x + a * U, x + b * U, g);
    const P = (h, x, i, g) => h.pique(x + i * U, g);
    const PO = (h, x, a, g, xb, gb, gHaut, o) => h.porte(x + a * U, g, xb == null ? null : x + xb * U, gb, gHaut, o); // porte en a (de gHaut, sinon du haut, jusqu'au sol g) ; bouton en xb (niveau gb)
    const PLAF7 = 6.2, OBJ7 = 5.3; // 7 : plafond à plaques rouges (un petit saut passe dessous, un grand le touche), objet collé dessous
    const B9 = [9, 3.4, 12.8, 1.3], I9 = [0, 6.3, 0, 3.6], SOL9 = 16.5; // 9 : bulles (x, niveau) et interrupteurs au plafond (x, niveau), sol d'arrivée
    const B8 = [3.3, 2.2], H8 = 5.2, BB8 = [12, 7.8]; // 8 : bulle vers la plateforme du haut, hauteur de la plateforme (l'objet est hors d'atteinte d'en bas)
    const DUREE10 = 1.88; // 10 : en bas (tapis) ~1,4 s ; en haut parfait ~1,85 s (passe) ; en haut en touchant un pique ~2,03 s (trop tard)
    const DUREE3 = 1.5; // porte minutée du 3 : en sautant les 3 piques on arrive à temps ; se cogner à un pique fait arriver trop tard
    const BT = (h, x, a, g, p, o) => h.bouton(x + a * U, g, p, o);
    return [

    { nom: "Trois interrupteurs", f(h, x) { // porte violette à 3 verrous : 3 interrupteurs au plafond, à des hauteurs différentes ; sauter au bon moment et à la bonne hauteur
      S(h, x, 0, 23, 0);
      const p = PO(h, x, 19, 0, null, null, null, { verrous: 3, attente: 1 });
      [[4, 2.7], [9, 3.4], [14, 4.1]].forEach(([a, g]) => { h.pilierHaut(x + a * U, g, 2); BT(h, x, a + 0.5, g, p, { dessous: true }); });
      return { l: 23, g: 0 };
    } },
    { nom: "Coup de tête", f(h, x) { // le bouton est sous une plateforme : sauter dessous pour l'appuyer de la tête ; l'objet est sur la plateforme
      S(h, x, 0, 18, 0); h.dalle(x + 4 * U, x + 9 * U, 2.6); PO(h, x, 14, 0, 6, 2.1, null, { dessous: true, attente: 1 }); P(h, x, 11, 0); h.objet(x + 7.5 * U, 3.4);
      return { l: 18, g: 0 };
    } },
    { nom: "Porte minutée", f(h, x) { // le bouton ouvre la porte 1,3 s : sauter les trois piques sans se faire ralentir pour arriver à temps
      S(h, x, 0, 23, 0); h.pilier(x + 2 * U, 0, 1, 2); PO(h, x, 19, 0, 2.5, 1, null, { duree: DUREE3, attente: 1 }); [6, 11, 16].forEach((a) => P(h, x, a, 0));
      return { l: 23, g: 0 };
    } },
    { nom: "Deux verrous", f(h, x) { // la porte a deux verrous : un bouton en haut (par la bulle), un au fond d'un petit creux ; il faut les deux
      S(h, x, 0, 8, 0); S(h, x, 8, 12, -1); S(h, x, 12, 20, 0); h.bulle(x + 3 * U, 2.2); h.dalle(x + 5 * U, x + 7 * U, 4);
      const p = PO(h, x, 16, 0, 5.5, 4, null, { verrous: 2, attente: 1 }); BT(h, x, 10, -1, p); h.objet(x + 6 * U, 5.4);
      return { l: 20, g: 0 };
    } },
    { nom: "Dalle piège", f(h, x) { // la porte est ouverte, mais les dalles rouges la ferment : 3 zones à sauter, un petit espace pour se reposer entre elles (l'objet au-dessus de celle du milieu)
      S(h, x, 0, 24, 0); const p = PO(h, x, 20, 0, null, null, null, { inverse: true, attente: 1 });
      [4, 5, 9, 10, 14, 15].forEach((a) => BT(h, x, a, 0, p)); h.objet(x + 10 * U, 1.6);   // 3 zones rouges de 2, un petit espace sûr entre elles
      return { l: 24, g: 0 };
    } },
    { nom: "Tremplin et coup de tête", f(h, x) { // le bouton est très haut sous une plateforme : seul le tremplin y envoie d'un coup de tête
      S(h, x, 0, 20, 0); h.tremplin(x + 4 * U, 0); h.dalle(x + 4.5 * U, x + 8.5 * U, 6.7); PO(h, x, 15, 0, 5, 6.2, null, { dessous: true, attente: 1 }); h.objet(x + 10 * U, 4.2);
      return { l: 20, g: 0 };
    } },
    { nom: "Haut ou bas", f(h, x) { // le choix : en haut, une porte rouge ; une plaque rouge au sol, un long plafond couvert de plaques rouges avec l'objet au milieu,
      // juste sous le plafond (s'en approcher sans le toucher), une plaque au sol ; en bas, un tapis accélérateur puis un interrupteur au plafond qui soulève la porte du bas
      S(h, x, 0, 27, 0); h.dalle(x + 5 * U, x + 23 * U, 2.6);                                   // plateforme du haut (dessus 2,6, dessous 2,1)
      const r = PO(h, x, 21, 2.6, null, null, null, { inverse: true, attente: 1 });           // porte rouge (en haut)
      BT(h, x, 7.5, 2.6, r);                                                                  // plaque rouge au sol
      h.pilierHaut(x + 11 * U, PLAF7, 5); for (let a = 11; a < 16; a++) BT(h, x, a, PLAF7, r, { dessous: true }); // long plafond couvert de plaques
      h.objet(x + 13.5 * U, OBJ7);                                                             // l'objet, au milieu, collé au plafond
      h.tapis(x + 6 * U, x + 18 * U, 0, 1); PO(h, x, 22, 0, 11.5, 2.1, 2.1, { dessous: true, attente: 1 }); // en bas : tapis, interrupteur au plafond, porte
      return { l: 27, g: 0 };
    } },
    { nom: "Deux chemins, deux portes", f(h, x) { // en haut (par la bulle) : une plateforme fissurée qui s'effondre derrière toi ; un trou s'ouvre devant à mesure qu'on avance ;
      // bouton de la porte verte du haut ; dessous, au même endroit, le bouton de la porte verte du bas : il part avec la plateforme ;
      // l'objet est juste sous le trou, hors d'atteinte d'en bas : en tombant dedans on l'attrape, et la bulle à côté permet de remonter (sinon il faut forcer la porte du bas)
      S(h, x, 0, 25, 0); h.bulle(x + B8[0] * U, B8[1]); h.pilier(x + 6 * U, 0, 1.2, 1.5);    // bulle ; marche pour atteindre le bouton vert d'en bas
      h.dalle(x + 6 * U, x + 8 * U, H8); const pl = h.fragile(x + 8 * U, H8, 6, { dt: 0.1 }); // début solide, puis plateforme fissurée (8 → 14)
      h.fragile(x + 14 * U, H8, 3, { dt: 0.001, avance: 6 }); h.fragile(x + 17 * U, H8, 1, { dt: 0.1 }); h.dalle(x + 18 * U, x + 22 * U, H8); // trou qui s'ouvre devant (14 → 17)
      PO(h, x, 20, H8, 8.5, H8, null, { attente: 1 });                                       // porte du haut (verte), bouton à 8,5
      const pv = PO(h, x, 20, 0, null, null, H8 - 0.5, { attente: 1 }); BT(h, x, 8.5, H8 - 0.5, pv, { dessous: true, sur: pl[0].id }); // porte verte, bouton dessous au même endroit
      h.objet(x + 15.5 * U, H8 - 0.6); h.bulle(x + BB8[0] * U, BB8[1]);                         // l'objet juste sous le trou ; une bulle en hauteur avant le trou : la prendre, garder son double saut, tomber sur l'objet, puis remonter
      return { l: 25, g: 0 };
    } },
    { nom: "Interrupteurs en bulles", f(h, x) { // départ en hauteur, puis le vide : sauter sur une bulle et taper le 1er interrupteur au plafond (double saut),
      // retomber plus bas sur une 2e bulle, re-double saut pour le 2e interrupteur (plus bas), atterrir : la porte violette s'ouvre
      S(h, x, 0, 2, 0); S(h, x, 2, 7, 2.5);                                                    // départ en hauteur
      const p = PO(h, x, 25, 0, null, null, null, { verrous: 2, attente: 1 });
      for (const k of [0, 2]) { const d0 = k ? 0.5 : -0.5; h.bulle(x + B9[k] * U, B9[k + 1]); h.pilierHaut(x + (B9[k] + d0) * U, I9[k + 1], 3); BT(h, x, B9[k] + d0, I9[k + 1], p, { dessous: true, w: 3 * U }); } // un plafond de 3 au-dessus de chaque bulle (le 2e un peu après), interrupteur sur tout le plafond
      S(h, x, SOL9, 29, 0);                                                                     // atterrissage, puis la porte
      return { l: 29, g: 0 };
    } },
    { nom: "Course minutée", f(h, x) { // le bouton ouvre la porte cyan pour peu de temps ; deux chemins : en bas, facile, un tapis accélérateur fait arriver à temps ;
      // en haut, plus dur (bulles, plateformes, piques) avec l'objet au bout, mais sans tapis : on arrive après la fin du minuteur et il faut attendre
      S(h, x, 0, 28, 0); h.pilier(x + 1.5 * U, 0, 1, 2);
      PO(h, x, 23, 0, 2, 1, null, { duree: DUREE10, attente: 1 });
      h.tapis(x + 5 * U, x + 19 * U, 0, 1);                                                                   // en bas : tapis accélérateur
      h.bulle(x + 4.5 * U, 2.2); h.dalle(x + 6 * U, x + 10 * U, 3.2); P(h, x, 8, 3.2);                         // en haut : bulle, plateforme et son pique
      h.bulle(x + 11.5 * U, 4.6); h.dalle(x + 13 * U, x + 19 * U, 4.6); P(h, x, 16.5, 4.6);       // bulle, plateforme plus haute et sa scie
      h.objet(x + 20 * U, 6);                                                                                // l'objet au bout
      return { l: 28, g: 0 };
    } },
    ];
  })());
  SETS.push((function () { // set 16 — MURS À REBOND (03/12/2026, réglé avec Denis dans l'essai) : murs à escalader, murs qui bougent ou avancent, dalles qui se créent
    const S = (h, x, a, b, g) => h.sol(x + a * U, x + b * U, g);
    const P = (h, x, i, g) => h.pique(x + i * U, g);
    const R = (h, x, a, gb, n, w) => h.rebond(x + a * U, gb, n, w || 2); // mur à rebond en a, posé au niveau gb, haut de n
    const RA = (h, x, a, gHaut, n, w, vx, course, dist) => { const k = h.k || 1; return h.mobile(x + a * U, gHaut, w || 1.5, 1e-6, 1, 0, { rebond: true, h: n * U, vx: vx * U * k, course: course * U * k, sync: true, dist: dist * U * k }); }; // mur qui avance vers la droite (vx blocs/s sur course blocs), part quand on arrive à dist blocs
    const RM = (h, x, a, gHaut, n, w, amp, per, ph) => h.mobile(x + a * U, gHaut, w || 2, amp, per, ph, { rebond: true, h: n * U }); // mur qui monte et descend (sommet autour de gHaut, ±amp)
    return [

    { nom: "Tapis, scie et mur", f(h, x) { // en bas, un tapis accélérateur et une scie à moitié dans le sol qui va et vient ; au milieu du tapis,
      // un mur suspendu (on passe dessous) : sauter dessus, grimper, prendre l'objet au sommet et redescendre au-delà de la scie
      S(h, x, 0, 22, 0); h.tapis(x + 3 * U, x + 19 * U, 0, 1); R(h, x, 10, 1.5, 5, 2); h.objet(x + 11 * U, 7.2); h.scieH(x + 15 * U, 0, 2, 2, 0, 9);
      return { l: 22, g: 0 };
    } },
    { nom: "Mur dans le vide", f(h, x) { // sauter au-dessus du vide, se coller au mur et le monter
      S(h, x, 0, 3, 0); R(h, x, 10, -3, 9, 1.5); S(h, x, 14, 20, 3); h.objet(x + 10.7 * U, 7);
      return { l: 20, g: 3 };
    } },
    { nom: "Escalier de murs", f(h, x) { // trois murs espacés dans le vide, chacun plus haut : trop loin et trop haut pour arriver sur le sommet d'un saut,
      // il faut se coller à la paroi et monter, puis sauter vers le suivant ; l'objet sur le dernier
      S(h, x, 0, 3, 0); R(h, x, 9, -3, 5.5, 1.5); R(h, x, 16.5, -3, 8, 1.5); R(h, x, 24, -3, 10.5, 1.5); h.objet(x + 24.75 * U, 8.3); S(h, x, 30.5, 35, 3);
      return { l: 35, g: 3 };
    } },
    { nom: "Mur qui bouge", f(h, x) { // dans le vide, un mur monte et descend : s'y coller, grimper, sauter de son sommet vers la plateforme
      S(h, x, 0, 3, 0); RM(h, x, 8.5, 3, 10, 2, 1.8, 2.6, 0); S(h, x, 14, 19, 3); // bord loin : on arrive sur la paroi
      return { l: 19, g: 3 };
    } },
    { nom: "Deux murs qui bougent", f(h, x) { // deux murs mobiles en décalé au-dessus du vide : de l'un à l'autre
      S(h, x, 0, 3, 0); RM(h, x, 8, 2, 9, 1.5, 1.5, 2.4, 0); RM(h, x, 16, 4, 9, 1.5, 1.5, 2.4, Math.PI); S(h, x, 21, 26, 3); h.objet(x + 12.5 * U, 5); // bord loin : on arrive sur la paroi du 1er mur ; objet entre les deux murs
      return { l: 26, g: 3 };
    } },
    { nom: "Petit mur, grand mur", f(h, x) { // monter un petit mur, sauter jusqu'au grand mur d'en face et le monter ; l'objet est collé en bas du grand mur :
      // se laisser glisser jusqu'à lui avant de grimper
      S(h, x, 0, 3, 0); R(h, x, 8, -3, 6, 1.5); R(h, x, 15, -3, 8, 1.5); S(h, x, 18, 24, 3); h.objet(x + 14.5 * U, -1.8); // bord loin : on se colle au petit mur ; objet tout en bas du grand
      return { l: 24, g: 3 };
    } },
    { nom: "Grand saut", f(h, x) { // on grimpe un haut mur (bord loin : il faut se coller à sa paroi) ; du sommet, se laisser tomber sans sauter
      // pour attraper l'objet juste en dessous, puis s'accrocher au mur suivant et le monter
      S(h, x, 0, 3, 0); R(h, x, 8, -3, 10, 1.5); h.objet(x + 11.5 * U, 5.8); R(h, x, 14, -3, 7, 1.5); S(h, x, 16, 22, 2);
      return { l: 22, g: 2 };
    } },
    { nom: "Mur qui avance", f(h, x) { // sauter sur la paroi d'un mur qui avance au-dessus du vide ; il nous emporte vers une plateforme haute :
      // rebondir pour rester dessus sans passer par-dessus trop tôt (sinon on tombe), et au bout, monter sur la plateforme
      S(h, x, 0, 3, 0); RA(h, x, 8, 6, 9, 1.5, 3.5, 9, 1.2); S(h, x, 18.5, 25, 6);
      return { l: 25, g: 6 };
    } },
    { nom: "Plateforme qui se crée", f(h, x) { // un mur suspendu avance sous un plafond (on ne passe pas par-dessus) jusqu'au milieu du chemin ;
      // en dessous, une plateforme se crée de la droite vers la gauche et le rejoint : on lâche dessus, puis elle s'écroule case par case
      // dans le désordre ; l'objet est sur une case qui tient ; sauter de case en case jusqu'au sol du bout
      S(h, x, 0, 3, 0); h.pilierHaut(x + 6 * U, 7.5, 13); RA(h, x, 8, 7.5, 6, 1.5, 3.5, 9, 1.2);
      const pl = h.fragile(x + 16 * U, 0, 15, { cree: 9, cdt: 0.17, creeInverse: true, dt: 0.12, avance: -1.5, retard: 0.15 });
      const ordre = [3, 9, 1, 12, 6, 0, 14, 4, 10, 2, 13, 7, 11, 5]; let n = 0;
      pl.forEach((o, i) => { if (i === 8) o.solide = true; else o.k = ordre[n++]; }); // ordre d'écroulement mélangé ; la case 8 (x 24) tient
      h.objet(x + 24.5 * U, 1.1); S(h, x, 31, 36, 0);
      return { l: 36, g: 0 };
    } },
    { nom: "Deux chemins", f(h, x) { // un mur qui avance jusqu'à une plateforme au niveau de son sommet (traversable par le bas, pas par le haut) ;
      // en haut : rester dessus jusqu'à la butée, passer sur la plateforme, monter sur le bloc, puis redescendre l'escalier (pique) jusqu'à la sortie du tunnel ;
      // en bas : avant la butée, passer par-dessus et tomber dans l'ouverture jusqu'à l'objet, puis un long tunnel bas avec un tapis accélérateur
      S(h, x, 0, 3, 0); RA(h, x, 8, 6, 9, 1.5, 3.5, 4.5, 1.2);
      h.traverse(x + 14 * U, x + 16.5 * U, 6);                                                 // plateforme traversable
      S(h, x, 14.5, 31, -2.5); h.objet(x + 16 * U, -1.8); h.tapis(x + 17 * U, x + 29 * U, -2.5, 1); // tunnel : sol, objet à l'entrée, tapis
      [[16.5, 20, 7.5], [20, 21.5, 6.5], [21.5, 23, 5.5], [23, 24.5, 4.5], [24.5, 26, 3.5], [26, 27.5, 2.5], [27.5, 29, 1.5]].forEach(([a, b, g]) => { // en haut : escalier continu (comme le sol), posé sur le plafond du tunnel
        h.pilier(x + a * U, -1, g + 1, b - a); Object.assign(h.m.rects[h.m.rects.length - 1], { type: "sol", borne: true }); });
      P(h, x, 22, 5.5);
      S(h, x, 31, 37, 0);
      return { l: 37, g: 0 };
    } },
    ];
  })());
  // SET TAMPON (03/12/2026, sans numéro) : passages sobres (sol, trous, petites marches), placés juste avant chaque 333e bloc
  const SET_TAMPON = (function () {
    const S = (h, x, a, b, g) => h.sol(x + a * U, x + b * U, g);
    return [

    { nom: "Montée", f(h, x) { // une marche d'un bloc, un long palier, puis on redescend
      S(h, x, 0, 3, 0); S(h, x, 3, 10, 1); S(h, x, 10, 13, 0);
      return { l: 13, g: 0 };
    } },
    { nom: "Descente", f(h, x) { // on descend d'un bloc, un long palier, puis une petite marche pour remonter
      S(h, x, 0, 3, 0); S(h, x, 3, 10, -1); S(h, x, 10, 13, 0);
      return { l: 13, g: 0 };
    } },
    { nom: "Multi-trous", f(h, x) { // petites îles au-dessus du vide, à des hauteurs qui changent un peu
      S(h, x, 0, 2, 0); S(h, x, 4, 6, 0); S(h, x, 7.8, 9.8, 1); S(h, x, 11.5, 13.5, 0); S(h, x, 15.3, 18.5, 0);
      return { l: 18.5, g: 0 };
    } },
    { nom: "Trou", f(h, x) { // un seul trou
      S(h, x, 0, 4, 0); S(h, x, 7, 12, 0);
      return { l: 12, g: 0 };
    } },
    { nom: "Deux trous", f(h, x) { // deux trous d'affilée
      S(h, x, 0, 3, 0); S(h, x, 5.5, 9, 0); S(h, x, 11.5, 15, 0);
      return { l: 15, g: 0 };
    } },
    { nom: "Grand trou", f(h, x) { // un trou large : sauter tôt
      S(h, x, 0, 4, 0); S(h, x, 8, 13, 0);
      return { l: 13, g: 0 };
    } },
    { nom: "Vallons", f(h, x) { // le sol monte et descend d'un bloc, deux fois
      S(h, x, 0, 4, 0); S(h, x, 4, 8, 1); S(h, x, 8, 12, 0); S(h, x, 12, 16, 1); S(h, x, 16, 19, 0);
      return { l: 19, g: 0 };
    } },
    { nom: "Marche et trou", f(h, x) { // une marche, puis un trou en redescendant
      S(h, x, 0, 3, 0); S(h, x, 3, 7, 1); S(h, x, 9.5, 14, 0);
      return { l: 14, g: 0 };
    } },
    { nom: "Trou et marche", f(h, x) { // un trou, de l'autre côté un peu plus haut, puis on redescend
      S(h, x, 0, 4, 0); S(h, x, 6.5, 10, 1); S(h, x, 10, 13, 0);
      return { l: 13, g: 0 };
    } },
    { nom: "Creux", f(h, x) { // un creux d'un bloc avec un petit trou au fond
      S(h, x, 0, 3, 0); S(h, x, 3, 6.5, -1); S(h, x, 8.5, 13, -1); S(h, x, 13, 16, 0);
      return { l: 16, g: 0 };
    } },
    ];
  })();
  // zones tampon (passages simples qui temporisent entre les motifs) et situations spéciales gardées
  const TAMPONS = []; // (03/12/2026 : les zones tampon viennent du SET_TAMPON, placées tous les 333 blocs ; slalom retiré)
  const ENVERS_MILIEU = 4, ENVERS_SORTIE = 1; // sortie de l'envers : sol d'arrivée au milieu de l'écran (niveau 4) ; plafond juste avant au moins au niveau 8
  const TAMPON_TOUS = 333, TAMPON_AVANCE = 40; // un passage du set tampon juste avant chaque 333e bloc (dès qu'on est à moins de 40 blocs)
  const SITUATIONS = []; // (mur-rebond → set 16, anneau retiré le 03/12/2026, portes → set 15, souterrain → set 9, zones sombres → set 10, lasers et tremplin → set 11, éboulement → set 12, effondrement → set 13, ascenseurs → set 14, deux-voies → set 7, pendules → set 1)
  let infosFaites = false;
  function infosMotifs() { // hauteur de chaque motif, et s'il peut servir dans une partie à l'envers
    if (infosFaites) return; infosFaites = true;
    SETS.forEach((set, s) => set.forEach((mo) => {
      const t = mondeTemp({ id: 0 }); t.course = true; // (stalactites comprises)
      const fin = mo.f(aides(t, 0, 0, 1), 0, 0, mo.emplacements ? [...Array(mo.emplacements).keys()] : []);
      let haut = Math.max(0, (fin && fin.g) || 0); const niv = (y) => (SOL - y) / U; // (le niveau d'arrivée compte aussi : on ne finit pas tout en haut de l'écran)
      t.rects.forEach((r) => { if (r.type !== "sol" && r.type !== "plafond") haut = Math.max(haut, niv(r.y)); });
      t.bulles.concat(t.boites).forEach((b) => (haut = Math.max(haut, niv(b.y))));
      t.scies.forEach((o) => (haut = Math.max(haut, niv(o.yc - o.amp))));
      if (t.tremplins.length) haut = Math.max(haut, 8);
      mo.haut = haut; mo.set = s;
      mo.enversOk = !["vertes", "courants", "anneaux", "anneauxV", "flaques"].some((k) => t[k] && t[k].length) && !t.piques.some((p) => p.cache);
    }));
  }
  const deuxParmi = (n, a) => { const i = (a() * n) | 0, j = (i + 1 + ((a() * (n - 1)) | 0)) % n; return [i, j]; };
  // Choix du prochain passage : surtout des motifs, en changeant de set à chaque fois (jamais deux fois
  // le même passage d'affilée), avec de temps en temps une zone tampon ou une situation spéciale.
  function choisirPassage(m, d, envers, tampon) {
    infosMotifs();
    const a = m.alea, der = m.dernierPassage || {};
    const ok = (c) => c.min <= d && (!c.possible || c.possible(m.g)) && c.nom !== der.nom;
    const motifsDe = (s) => SETS[s].filter((mo) => mo.nom !== der.nom && m.g + mo.haut <= 7.6 && (!envers || mo.enversOk));
    const sets = SETS.map((_, s) => s).filter((s) => s !== der.set && motifsDe(s).length);
    const tampons = MORCEAUX.filter((c) => TAMPONS.includes(c.nom) && ok(c));
    const situations = envers ? [] : MORCEAUX.filter((c) => SITUATIONS.includes(c.nom) && ok(c));
    const r = a();
    let type = tampon ? "tampon" : "motif";
    if (type === "tampon" || (!sets.length && !situations.length)) type = "tampon";
    else if (der.type !== "situation" && situations.length && (r < 0.4 || !sets.length)) type = "situation";
    else if (!sets.length) type = tampons.length ? "tampon" : "situation";
    let choix = null, motif = null, set = der.set;
    if (type === "tampon" && (m.g > 3 || (!tampon && m.g > 0))) { // trop haut (ou plus aucun motif ne rentre) : une simple descente
      choix = MORCEAUX.find((c) => c.nom === "descente");
    } else if (type === "tampon") { // un passage du set tampon (jamais le même deux fois de suite)
      const l = SET_TAMPON.filter((mo) => mo.nom !== der.nom);
      motif = l[(a() * l.length) | 0]; set = -1;
    } else if (type === "motif") {
      set = sets[(a() * sets.length) | 0];
      const l = motifsDe(set); motif = l[(a() * l.length) | 0];
    } else {
      let l = type === "tampon" ? tampons : situations;
      if (!l.length) l = MORCEAUX.filter((c) => TAMPONS.includes(c.nom) && (!c.possible || c.possible(m.g)));
      let t = a() * l.reduce((s, c) => s + c.poids, 0); choix = l[0];
      for (const c of l) { t -= c.poids; if (t <= 0) { choix = c; break; } }
    }
    m.dernierPassage = { type, nom: motif ? motif.nom : choix.nom, set };
    return { choix, motif };
  }

  // Étend le monde jusqu'à l'abscisse xMax
  // Plateformes volantes (qui ne reposent ni sur le sol ni sur un autre bloc) : indestructibles,
  // sinon on ne pourrait plus passer certains obstacles (vide en dessous, étage du haut…)
  function marquerVolantes(rects, debut) {
    for (let i = debut; i < rects.length; i++) {
      const r = rects[i];
      if (r.type === "sol" || r.type === "plafond") continue;
      const base = r.y + r.h;
      const pose = rects.some((o) => o !== r && Math.abs(o.y - base) < 1 && o.x < r.x + r.w - 1 && o.x + o.w > r.x + 1);
      if (!pose) r.fixe = true;
    }
  }

  function etendre(m, xMax) {
    while (m.xGen < Math.min(xMax, m.fin + 20 * U)) {
      const d = m.xGen / U;
      if (m.xGen >= m.fin) { // après l'arrivée : sol plat (et on remet à l'endroit si besoin)
        if (m.envers) { solHaut(m, m.xGen, m.xGen + 6 * U, m.g); m.portails.push({ id: m.id++, x: m.xGen + 2 * U, haut: MIROIR - yDe(m.g), bas: yDe(m.g), grav: 1 }); m.envers = 0; }
        sol(m, m.xGen, m.xGen + 40 * U, m.g); m.xGen += 40 * U; break;
      }
      const envers = m.envers > 0;
      let choix = null, motif = null;
      // partie spéciale ? (pas trop près de l'arrivée ; jamais la même que la précédente)
      // circuit : exactement UNE zone spéciale par tour ; sur un tour court (3 tours de 333 blocs) elle est plus courte (60 à 90 blocs)
      const court = m.circuit && m.fin / U <= 400;
      const tamponDu = !envers && d >= m.prochainTampon - TAMPON_AVANCE; // juste avant le 333e bloc : zone tampon
      // une zone spéciale doit finir avant l'approche de la zone tampon : sinon on la raccourcit, ou on la reporte juste après
      const placeSpeciale = m.prochainTampon - TAMPON_AVANCE - 50 - d; // blocs disponibles (marge pour la sortie)
      if (!tamponDu && !envers && m.speciales && d >= m.prochaineSpeciale && placeSpeciale < 60) m.prochaineSpeciale = m.prochainTampon + 5;
      if (tamponDu) { ({ choix, motif } = choisirPassage(m, d, envers, true)); m.prochainTampon += TAMPON_TOUS; (m.tampons = m.tampons || []).push(Math.round(d)); }
      else if (!envers && m.speciales && d >= m.prochaineSpeciale && m.g > 2 && placeSpeciale >= 60) choix = MORCEAUX.find((c) => c.nom === "descente"); // trop haut pour une zone spéciale (le plafond à l'envers passerait sous le sol) : on redescend d'abord
      else if (!envers && m.speciales && d >= m.prochaineSpeciale && m.g <= 2 && m.fin / U - d > (court ? 130 : m.circuit ? 250 : 90) && !(m.circuit && m.nbSpeciales >= 1)) { // circuit (2 ou 3 tours) : une seule zone spéciale par tour
        const nom = m.derniereSpeciale === "vaisseau" ? "envers" : m.derniereSpeciale === "envers" ? "vaisseau" : m.alea() < 0.5 ? "envers" : "vaisseau";
        const long = Math.min(placeSpeciale, court ? 60 + m.alea() * 30 : 60 + m.alea() * 90); // spéciale : 60 à 150 blocs (≈ 105 en moyenne), sans empiéter sur la zone tampon
        m.nbSpeciales = (m.nbSpeciales || 0) + 1;
        m.derniereSpeciale = nom;
        choix = MORCEAUX.find((c) => c.nom === nom);
        if (nom === "vaisseau") m.longVaisseau = Math.round(long); else m.longEnvers = Math.round(long);
        m.prochaineSpeciale = d + long + 90 + m.alea() * 120; // puis du normal : 90 à 210 blocs (≈ 150 en moyenne)
      }
      if (!choix) ({ choix, motif } = choisirPassage(m, d, envers));
      const derRep = m.reperes[m.reperes.length - 1];
      if (motif) {
        // un motif demande de l'élan : 3 blocs de plat de plus avant lui, et le point de reprise est AVANT ce plat
        // (on ne repart jamais à l'arrêt au pied du motif)
        if (derRep && derRep.nom === "plat" && derRep.inv === envers && derRep.g === m.g) derRep.nom = motif.nom;
        else m.reperes.push({ x: m.xGen, g: m.g, nom: motif.nom, inv: envers });
        if (envers) solHaut(m, m.xGen, m.xGen + 3 * U, m.g); else sol(m, m.xGen, m.xGen + 3 * U, m.g);
        m.xGen += 3 * U;
      } else m.reperes.push({ x: m.xGen, g: m.g, nom: choix.nom, inv: envers });
      const tm = envers ? mondeTemp(m) : m;
      const debut = tm.rects.length;
      let res;
      if (motif) {
        const k = vitesseBase(m.xGen) / 330;   // à la vitesse du moment, tout s'allonge d'autant : les temps restent les mêmes
        const r = motif.f(aides(tm, m.xGen, m.g, k), m.xGen, 0, motif.emplacements ? deuxParmi(motif.emplacements, m.alea) : []);
        res = { l: r.l * k, g: m.g + (r.g || 0) };
      } else res = choix.f(tm, m.xGen, m.g, m.alea);
      marquerVolantes(tm.rects, debut);
      if (envers) retourner(m, tm);
      m.xGen += res.l * U; m.g = res.g;
      // sol plat entre deux morceaux, court : on ne meurt pas, les obstacles peuvent être serrés
      const v = vitesseBase(m.xGen);
      const ecart = Math.max(0.12 * v, (2.5 - d / 1000) * U) + m.alea() * 1.2 * U;
      if (envers) {
        if (m.xGen >= m.enversFin && m.g > ENVERS_SORTIE) {
          // avant la sortie : si le plafond est bas, on le remonte un peu (marches d'un bloc), pour qu'un saut à l'envers
          // ne puisse pas passer sous le sol d'arrivée
          const ng = m.g - 1;
          m.reperes.push({ x: m.xGen, g: ng, nom: "avant la sortie", inv: true });
          solHaut(m, m.xGen, m.xGen + 4 * U, ng); m.g = ng; m.xGen += 4 * U;
        } else if (m.xGen >= m.enversFin) {
          m.envers = 0;
          // sortie (04/12/2026) : le portail remet simplement la gravité à l'endroit (dès qu'on franchit la ligne) ; le cube
          // retombe sur un sol au milieu de l'écran (niveau 4), 10 blocs de plat à l'endroit, puis les situations reprennent
          m.reperes.push({ x: m.xGen, g: m.g, nom: "sortie", inv: true });
          solHaut(m, m.xGen, m.xGen + 2 * U, m.g);
          m.portails.push({ id: m.id++, x: m.xGen + 2 * U, haut: MIROIR - yDe(m.g), bas: yDe(ENVERS_MILIEU), grav: 1 });
          m.g = ENVERS_MILIEU;
          sol(m, m.xGen + 2 * U, m.xGen + 12 * U, m.g);
          m.xGen += 12 * U;
          m.reperes.push({ x: m.xGen, g: m.g, nom: "plat" });
          sol(m, m.xGen, m.xGen + ecart, m.g);
        } else {
          m.reperes.push({ x: m.xGen, g: m.g, nom: "plat", inv: true });
          solHaut(m, m.xGen, m.xGen + ecart, m.g);
        }
      } else {
        m.reperes.push({ x: m.xGen, g: m.g, nom: "plat", inv: !!m.envers });
        if (m.envers) solHaut(m, m.xGen, m.xGen + ecart, m.g); else sol(m, m.xGen, m.xGen + ecart, m.g);
      }
      m.xGen += ecart;
    }
  }

  const LISTES = ["rects", "piques", "tremplins", "anneaux", "boites", "flaques", "tombants", "mobiles", "fragiles", "portails", "tapis", "lasers", "pendules", "portes", "vertes", "boutons", "bulles", "sombres", "scies", "courants", "anneauxV", "lasersH", "chasses"];

  // Oublie ce qui est loin derrière (le mode infini ne grossit pas sans fin)
  function nettoyer(m, xMin) {
    const garde = (o) => o.x + (o.w || U) > xMin;
    LISTES.forEach((k) => { m[k] = m[k].filter(garde); });
    m.reperes = m.reperes.filter((r) => r.x > xMin - 2000);
  }

  // ---------- Joueur ----------
  // On ne meurt jamais : une erreur fait perdre de la vitesse ou du temps.
  //   pique         → on trébuche : vitesse × 0,25, petit rebond, 0,7 s sans nouveau choc
  //   mur / bloc    → on est bloqué contre (vitesse 0) jusqu'à ce qu'on saute par-dessus
  //   trou          → on repart du dernier point de reprise (temps perdu)
  // La vitesse remonte toute seule (accélération), jusqu'à la vitesse de croisière.
  const ACCEL = 520;
  const VAISSEAU_MONTE = 1900, VAISSEAU_DESCEND = 1500, VAISSEAU_VMAX = 380;
  function nouveauJoueur() {
    return { x: 0, y: yDe(0) - U, vy: 0, v: 0, sol: true, rot: 0, bouclier: false, boost: 0, mini: 0, fronde: 0, lentG: 0, petit: 0, fusee: 0, lent: 0, stun: 0, inv: 0,
      anneaux: [], flaques: [], boites: [], vites: [], t: 0, recul: 0, elanT: 0, elanV: 0, tirage: null, mode: "cube", grav: 1, tenu: false, prec: false, charge: false, rebonds: 0, tapis: 0, trig: {}, attente: {}, bulles: [], lazY: {} };
  }
  // copie indépendante (pour les simulations)
  function copier(j) {
    return Object.assign({}, j, { anneaux: j.anneaux.slice(), vites: (j.vites || []).slice(), flaques: j.flaques.slice(), boites: j.boites.slice(), bulles: j.bulles.slice(),
      trig: Object.assign({}, j.trig), lazY: Object.assign({}, j.lazY), attente: Object.assign({}, j.attente), croc: j.croc ? Object.assign({}, j.croc) : null, tirage: j.tirage ? Object.assign({}, j.tirage) : null });
  }

  // point de reprise : le dernier repère derrière le joueur (les pièges déclenchés sont remis en place)
  function reprise(j, m, x) {
    const ref = x == null ? j.x - U : x;
    const r = m.reperes.filter((p) => p.x <= ref).pop() || m.reperes[0] || { x: 0, g: 0 };
    const garde = [...m.fragiles, ...m.tombants].filter((o) => o.garde && (j.trig[o.id] != null || (o.zone != null && j.x > o.zone))).map((o) => o.id); // zone : si on tombe après ce point, le bloc est déjà en place // garde : une dalle ou un bloc déjà tombé ne revient pas
    placer(j, r);
    for (const id of garde) j.trig[id] = -1e9;
  }
  function placer(j, r) { // à l'arrêt sur un point de reprise (au plafond si on est dans une partie à l'envers)
    Object.assign(j, { x: r.x + 2, y: r.mode === "vaisseau" ? r.yv : r.inv ? MIROIR - yDe(r.g) : yDe(r.g) - U, mode: r.mode || "cube",
      vy: 0, v: 0, sol: r.mode !== "vaisseau", rot: 0, tenu: false, croc: null, recul: 0, elanT: 0, tirage: null, grav: r.inv ? -1 : 1,
      charge: false, rebonds: 0, tapis: 0, trig: {}, attente: {}, bulles: [], vites: [], lazY: {} });
    for (const k in j) if (/^(vg|cr)\d/.test(k)) delete j[k]; // les vagues d'effondrement repartent de zéro : les dalles se reconstruisent après une chute
  }

  // circuit en plusieurs tours : la vitesse dépend de la position DANS le tour (chaque tour se joue pareil)
  const vitesseLieu = (j) => vitesseBase(j.tourL ? Math.max(0, j.x - (j.tourD || 0)) % j.tourL : j.x);
  const vitesseCroisiere = (j) => vitesseLieu(j) * (j.boost > 0 || j.fronde > 0 ? 1.5 : j.mini > 0 ? 1.3 : 1) * (j.lent > 0 ? 0.6 : j.lentG > 0 ? 0.7 : 1) * (j.petit > 0 ? 0.7 : 1) * (j.handi || 1) * (j.tapis > 0 ? 1.6 : j.tapis < 0 ? 0.5 : 1);
  const vitesseJoueur = (j) => j.v;

  // ---------- Pièges animés (leur état dépend du temps du joueur et de ce qu'il a déclenché) ----------
  const CHUTE_DELAI = 0.55, FRAGILE_DELAI = 0.3, PORTE_ATTENTE = 0.25, PORTE_VERTE = 1;
  function yTombant(o, j) { // haut du cube qui tombe
    const t0 = j.trig[o.id];
    if (t0 == null) return o.y0;
    const tau = j.t - t0, sg = o.inv ? -1 : 1, borne = (y) => (o.inv ? Math.max(o.yFin, y) : Math.min(o.yFin, y)); // inv : tombe vers le haut (partie à l'envers)
    if (o.sur != null) { // posé sur une dalle fragile : quand elle s'effondre, le bloc tombe avec elle (set 12)
      const tf = j.trig[o.sur];
      if (tf != null && j.t > tf + FRAGILE_DELAI) { const d = j.t - tf - FRAGILE_DELAI; return o.yFin + sg * 0.5 * G * d * d; }
    }
    if (o.vit) return borne(o.y0 + sg * o.vit * U * tau); // vit : descend à vitesse constante (blocs par seconde, set 12)
    return borne(o.y0 + sg * 0.5 * G * (o.grav || 1) * tau * tau); // grav : chute plus lente (set 12)
  }
  const yMobile = (o, t) => o.yc + o.amp * Math.sin((2 * Math.PI * t) / o.P + o.ph);
  const yScie = (o, t) => o.yc + o.amp * Math.sin((2 * Math.PI * t) / o.P + o.ph);
  const xScie = (o, t) => (o.ax ? o.x + o.ax * Math.sin((2 * Math.PI * t) / o.P + o.ph) : o.x); // scie horizontale (ax ≠ 0)
  const posChasse = (o, j) => { const t0 = j["chT" + o.id]; if (t0 == null) return null; const x = j["chX" + o.id] + (j.t - t0) * vitesseLieu(j) * o.k; return x >= o.x2 ? null : x; };
  const laserHActif = (o, t) => o.toujours || Math.sin((2 * Math.PI * t) / o.P + o.ph) > (o.seuil != null ? o.seuil : -0.2); // seuil : part du temps allumé (0 = moitié)
  // laser qui suit (vaisseau) : charge 1,2 s (suit la hauteur du joueur) · bloqué 0,35 s · tir 0,6 s · pause 0,05 s
  const SUIT = { charge: 1.0, verrou: 1.35, feu: 1.95, P: 2.0 };
  function etatSuiveur(o, j) {
    const t0 = j.trig[o.id];
    if (t0 == null) return { etat: null, y: o.y };
    const y = j.lazY && j.lazY[o.id] != null ? j.lazY[o.id] : o.y, tau = j.t - t0 - (o.decal || 0); // decal : démarre plus tard (lasers en quinconce)
    if (tau < 0) return { etat: null, y };
    const f = tau % SUIT.P;
    return { etat: f < SUIT.charge ? "charge" : f < SUIT.verrou ? "verrou" : f < SUIT.feu ? "feu" : null, y, f };
  }
  const laserActif = (o, t) => o.toujours || Math.sin((2 * Math.PI * t) / o.P + o.ph) > 0.15;
  const dyLaser = (o, t) => (o.amp ? o.amp * Math.sin((2 * Math.PI * t) / o.Pm + (o.phm || 0)) : 0); // laser vertical qui monte et descend (amp, Pm, phm)
  // temps propre d'un piège : celui du joueur, ou (piège synchronisé) le temps depuis son déclenchement
  function tPiege(o, j) { return o.sync ? (j.trig[o.id] == null ? 0 : j.t - j.trig[o.id]) : j.t; }
  function posPendule(o, t) {
    const th = o.amp * Math.sin((2 * Math.PI * t) / o.P + o.ph);
    return { x: o.x + o.L * Math.sin(th), y: o.py + (o.inv ? -1 : 1) * o.L * Math.cos(th) };
  }
  const creee = (o, j) => o.cg == null || (j["cr" + o.cg] != null && j.t >= j["cr" + o.cg] + o.ck * o.cdt); // dalle qui se crée (set 16)
  const fragileTombe = (o, j) => j.trig[o.id] != null && j.t - j.trig[o.id] > FRAGILE_DELAI;
  // porte ouverte ? (set 15) « a » : ouverte pour de bon après l'attente ; inverse : ouverte tant que sa dalle rouge n'a pas été pressée ;
  // duree : minutée (ouverte duree s après le bouton) ; sinon : ouverte dès le bouton
  const porteOuverte = (o, j) => {
    if (j.trig["a" + o.id] != null) return true;
    if (o.inverse) return j.trig["f" + o.id] == null;
    if (j.trig[o.id] == null) return false;
    return !o.duree || j.t - j.trig[o.id] < o.duree || (j.x + U / 2 > o.x && j.x < o.x + o.w); // minutée : ne se referme pas sur le cube qui passe
  };

  // rectangles solides du moment pour ce joueur (pièges animés compris)
  function rectsDuMoment(m, j) {
    const l = m.rects.slice();
    m.tombants.forEach((o) => { if (!o.detruit) l.push({ x: o.x, y: yTombant(o, j), w: o.w, h: o.h, type: "tombant", src: o }); });
    m.mobiles.forEach((o) => l.push({ x: o.x + (o.vx ? Math.min(o.course, o.vx * tPiege(o, j)) : 0), y: yMobile(o, tPiege(o, j)), w: o.w, h: o.h, type: o.rebond ? "rebond" : "mobile", src: o, traverse: o.traverse, inv: o.inv }));
    m.fragiles.forEach((o) => { if (!fragileTombe(o, j) && creee(o, j)) l.push({ x: o.x, y: o.y, w: o.w, h: o.h, type: "fragile", src: o }); });
    m.portes.forEach((o) => { if (!o.detruit && !porteOuverte(o, j)) l.push({ x: o.x, y: o.y, w: o.w, h: o.h, type: "porte", src: o }); });
    m.vertes.forEach((o) => { if (o.fermee && !o.detruit && j.x + U <= o.x + 6) l.push({ x: o.x, y: o.y, w: o.w, h: o.h, type: "porte", src: o }); });
    return l;
  }

  // Un pas de physique. Renvoie la liste des événements : "choc", "bloque", "chute", "bouclier", "boite", "glisse", "fini"…
  // VUE LOCALE : pour chaque tranche de 10 blocs, on garde seulement les objets proches (de 25 blocs derrière
  // à 45 blocs devant). Le moteur ne parcourt plus tout le parcours à chaque pas : environ 5 fois plus rapide
  // (important pour les bots et sur téléphone). La vue est refaite si des objets sont ajoutés ou retirés.
  function vueLocale(m, x) {
    if (m.__base) return m;
    let sig = 0; for (const k of LISTES) sig += m[k].length;
    if (!m.__vues || m.__sig !== sig) { m.__vues = new Map(); m.__sig = sig; }
    const b = Math.floor(x / (10 * U));
    let v = m.__vues.get(b);
    if (!v) {
      const x0 = b * 10 * U - 25 * U, x1 = b * 10 * U + 55 * U;
      v = Object.create(m); v.__base = m;
      for (const k of LISTES) v[k] = m[k].filter((o) => o.x + (o.w || 0) + (o.L || 0) >= x0 && o.x - (o.L || 0) <= x1);
      if (m.__vues.size > 300) m.__vues.clear();
      m.__vues.set(b, v);
    }
    return v;
  }

  function etape(j, m, dt, appui) {
    m = vueLocale(m, j.x);
    const ev = [];
    j.t += dt;
    const s = j.grav; // 1 = normal, -1 = la tête en bas
    const presse = appui && !j.prec; j.prec = appui;
    ["boost", "mini", "fronde", "lentG", "petit", "lent", "stun", "inv", "elanT", "sansObjet"].forEach((k) => { if (j[k] > 0) j[k] = Math.max(0, j[k] - dt); });
    if (j.croc) { balancer(j, m, dt, ev); if (j.croc) { if (j.x >= m.fin) ev.push("fini"); return ev; } }
    if (j.fusee > 0 || j.fusee < 0) { // FUSÉE : vaisseau orange qui fonce (×1,5) et traverse tout
      j.fusee -= dt; j.tirage = null; j.stun = 0; j.recul = 0;
      j.v = Math.max(j.v, vitesseLieu(j) * 1.5);
      j.vy = Math.max(-VAISSEAU_VMAX, Math.min(VAISSEAU_VMAX, j.vy + (appui ? -VAISSEAU_MONTE : VAISSEAU_DESCEND) * dt));
      j.y += j.vy * dt;
      if (j.y < 10) { j.y = 10; j.vy = 0; } if (j.y > H - U - 10) { j.y = H - U - 10; j.vy = 0; }
      const xf = j.x; j.x += j.v * dt; j.rot = j.vy / 1200; j.sol = false;
      // 30/11 : les portails comptent aussi en fusée (gravité tout de suite, mode vaisseau/cube retenu pour la fin)
      for (const o of m.portails) {
        if (!(xf + U / 2 < o.x && j.x + U / 2 >= o.x)) continue;
        if (o.mode) j.modeApres = o.mode; else if (j.grav !== o.grav) { j.grav = o.grav; ev.push("portail"); }
      }
      if (j.fusee <= 0) { // fin : on redevient cube (ou vaisseau si on a passé un portail vaisseau) sur place et on tombe, où que ce soit
        if (j.modeApres) { j.mode = j.modeApres; j.modeApres = null; }
        if (j.mode !== "vaisseau") j.mode = "cube";
        j.vy = 0;
        j.fusee = 0; j.inv = 1; ev.push("atterrit");
      }
      if (j.x >= m.fin) ev.push("fini");
      return ev;
    }
    // scies et pendules synchronisés : ils démarrent quand le joueur arrive à o.dist pixels
    for (const o of m.scies) if (o.sync && j.trig[o.id] == null && o.x - j.x < o.dist) j.trig[o.id] = j.t;
    for (const o of m.pendules) if (o.sync && j.trig[o.id] == null && o.x - j.x < o.dist) j.trig[o.id] = j.t;
    for (const o of m.mobiles) if (o.sync && j.trig[o.id] == null && o.x - j.x < o.dist) j.trig[o.id] = j.t; // ascenseur synchronisé : part quand on arrive dessus
    // déclencheurs : cubes qui tombent quand on arrive
    for (const o of m.tombants) {
      if (j.trig[o.id] == null && (o.apres ? j.x > o.x + o.w : o.x > j.x && (o.x - j.x) / Math.max(j.v, 60) < (o.delai != null ? o.delai : CHUTE_DELAI))) j.trig[o.id] = j.t; // apres : tombe une fois le joueur passé dessous // delai : se décroche plus tard (set 12)
    }
    // vitesse horizontale : remonte vers la vitesse de croisière
    const cible = j.stun > 0 ? 0 : Math.max(vitesseCroisiere(j), j.elanT > 0 ? j.elanV : 0);
    if (j.v < cible) j.v = Math.min(cible, j.v + ACCEL * (j.boost > 0 ? 2.5 : 1) * (j.tapis > 0 ? 2 : 1) * dt);
    else if (j.sol || j.mode === "vaisseau" || j.stun > 0) j.v = Math.max(cible, j.v - ACCEL * 2 * dt); // en l'air (cube), on garde l'élan d'un tapis rapide
    if (j.tirage) { // tiré par le grappin vers un adversaire : accélération croissante
      const q = j.tirage; q.t += dt; const f = Math.min(1, q.t / q.d);
      j.v = q.v0 + (q.vmax - q.v0) * f * f;
      if (f >= 1) { j.elanV = q.vmax; j.elanT = ELAN_DUREE; j.mini = PETIT_BOOST; j.tirage = null; ev.push("lache"); }
    }
    const vaisseau = j.mode === "vaisseau";
    if (vaisseau) { /* le vaisseau ne saute pas : appuyer = monter, relâcher = descendre */ }
    else if (appui && j.sol && j.stun <= 0) { j.vy = SAUT_V * s; j.sol = false; j.tenu = true; }
    else if (presse && !j.sol && j.charge && j.stun <= 0) { j.vy = SAUT_V * s; j.charge = false; j.tenu = true; ev.push("bulle"); }
    if (j.tenu && !appui) j.tenu = false;
    if (j.vy * s >= 0) j.tenu = false;
    const xa = j.x, ya = j.y;
    if (j.recul > 0) { j.recul = Math.max(0, j.recul - dt); j.v = 0; j.x -= 480 * dt; } // repoussé en arrière par une scie
    else j.x += j.v * dt;
    if (vaisseau) {
      let pousse = 0;
      for (const o of m.courants) if (j.x + U / 2 > o.x && j.x + U / 2 < o.x + o.w) pousse += o.f; // courant d'air
      j.vy = Math.max(-VAISSEAU_VMAX, Math.min(VAISSEAU_VMAX, j.vy + ((appui && j.stun <= 0 ? -VAISSEAU_MONTE : VAISSEAU_DESCEND) + pousse) * dt));
      j.tenu = false;
    }
    else j.vy += G * (j.tenu ? G_TENU : 1) * s * dt;
    j.y += j.vy * dt;
    j.sol = false;

    let contreMur = false;
    for (const r of rectsDuMoment(m, j)) {
      if (r.detruit) continue;
      const gx = j.x + 2, dx = j.x + U - 2;
      if (r.x > dx || r.x + r.w < gx) continue;
      if (j.y + U <= r.y || j.y >= r.y + r.h) continue;
      if (r.type === "tombant" && (r.src.inv ? r.y > r.src.yFin : r.y < r.src.yFin) && !r.src.porteur) { // cube en train de tomber : il nous assomme (porteur : on peut s'y poser, set 12)
        if (j.inv <= 0 && !j.bouclier) { j.v *= 0.25; j.inv = 0.7; ev.push("choc"); }
        else if (j.bouclier && j.inv <= 0) { j.bouclier = false; r.src.detruit = true; ev.push("bouclier"); }
        continue;
      }
      const dessus = ya + U <= r.y + 12 && j.vy >= (r.type === "mobile" || r.type === "tombant" ? -200 : 0);
      const dessous = ya >= r.y + r.h - 12 && j.vy <= (r.type === "mobile" || r.type === "tombant" ? 200 : 0);
      if (r.traverse && !(r.inv ? dessous : dessus)) continue; // plateforme traversable par le bas : on ne s'y pose que par le dessus
      if (dessus && !(s < 0 && j.vy < 0)) { j.y = r.y - U; j.vy = 0; if (s > 0) j.sol = true; else ev.push("cogne"); }
      else if (dessous) { j.y = r.y + r.h; j.vy = 0; if (s < 0) j.sol = true; }
      else if (r.type !== "sol" && r.type !== "plafond" && r.type !== "mobile" && r.type !== "fragile" && !r.fixe && j.boost > 0) {
        if (r.src) r.src.detruit = true; else r.detruit = true;
        ev.push("casse");
      } else {
        // de côté : on est bloqué contre (ou, repoussé en arrière, contre ce qui est derrière)
        if (j.recul > 0 && xa >= r.x + r.w - 3) { j.x = r.x + r.w - 1; j.recul = 0; continue; }
        j.x = Math.min(j.x, r.x - U + 1); j.v = r.src && r.src.vx && r.src.vx * tPiege(r.src, j) < r.src.course ? r.src.vx + 60 : 0; contreMur = true; // mur qui avance (set 16) : il nous emporte
        if (r.type === "rebond" && !vaisseau && appui && !j.sol && (j.rebonds < 4 || (r.src && r.src.vx)) && j.vy * s > -250) { // mur qui avance : rebonds sans limite (on reste dessus)
          j.vy = SAUT_V * s; j.tenu = true; if (!(r.src && r.src.vx)) j.rebonds++; ev.push("rebond"); // un mur qui avance ne compte pas dans les 4 rebonds
        }
        if (!ev.includes("bloque")) ev.push("bloque");
      }
    }
    // porte fermée : le temps passé collé contre elle compte, et elle s'ouvre vite (on repart aussitôt à pleine vitesse)
    for (const o of m.portes) {
      if (o.detruit || porteOuverte(o, j)) continue;
      if (j.x + U >= o.x - 4 && j.x < o.x && j.y + U > o.y && j.y < o.y + o.h) {
        j.attente[o.id] = (j.attente[o.id] || 0) + dt;
        if (j.attente[o.id] > (o.attente != null ? o.attente : PORTE_ATTENTE)) { j.trig["a" + o.id] = j.t; if (j.trig[o.id] == null) j.trig[o.id] = j.t; j.v = vitesseCroisiere(j); ev.push("porte"); }
      }
    }
    // portes vertes : le moteur ne les modifie pas (les simulations des bots non plus) ; il signale au jeu
    // « porteFermee » quand on vient de la passer (le jeu la ferme derrière le premier) et « porteForcee » après 1 s collé contre elle
    for (const o of m.vertes) {
      if (o.detruit) continue;
      if (!o.fermee && j.x > o.x + o.w + 2 && j.x < o.x + 8 * U && !j.attente["p" + o.id]) { j.attente["p" + o.id] = 1; j.porteV = o.id; ev.push("porteFermee"); }
      else if (o.fermee && j.x + U >= o.x - 4 && j.x < o.x && j.y + U > o.y && j.y < o.y + o.h) {
        j.attente[o.id] = (j.attente[o.id] || 0) + dt;
        if (j.attente[o.id] > PORTE_VERTE) { j.porteV = o.id; ev.push("porteForcee"); }
      }
    }
    if (j.sol) { j.rebonds = 0; j.charge = false; }
    // dalles fragiles : elles cèdent peu après qu'on a marché dessus
    for (const o of m.fragiles) {
      if (o.cg != null && j["cr" + o.cg] == null && j.x + U > o.cx) j["cr" + o.cg] = j.t; // dalle qui se crée
      if (o.solide || !creee(o, j)) continue;
      if (o.vague != null && j.trig[o.id] == null) { // vague (set 12) : le pont s'effondre case par case à son rythme, dès que le joueur y arrive
        const kv = "vg" + o.vague;
        if (j[kv] == null && j.x + U > o.debut) j[kv] = j.t;
        if (j[kv] != null && j.t >= j[kv] + (o.retard || 0) + o.k * o.dt) j.trig[o.id] = j[kv] + (o.retard || 0) + o.k * o.dt; // retard : la vague ne part qu'après ce délai
      }
      if (j.trig[o.id] == null && ((j.sol && Math.abs(o.inv ? j.y - o.y - o.h : j.y + U - o.y) < 2 && j.x + U - 2 > o.x && j.x + 2 < o.x + o.w) || (o.derriere && j.x > o.x + o.w))) j.trig[o.id] = j.t; // derriere : s'effondre dès que le joueur l'a dépassée
    }
    // tapis roulants
    j.tapis = 0;
    if (j.sol) for (const o of m.tapis) if (Math.abs(o.inv ? j.y - o.y : j.y + U - o.y) < 3 && j.x + U / 2 > o.x && j.x + U / 2 < o.x + o.w) j.tapis = o.dir;

    const touche = (hx1, hx2, hy1, hy2) => j.x + U - 6 > hx1 && j.x + 6 < hx2 && j.y + U - 4 > hy1 && j.y + 4 < hy2;
    function aie(src, bas, laser) {
      if (j.boost > 0 && src) { src.detruit = true; ev.push("casse"); return; }
      if (j.inv > 0) return;
      if (j.bouclier) { j.bouclier = false; if (src) src.detruit = true; ev.push("bouclier"); return; }
      j.v *= 0.25; j.inv = 0.7;
      if (laser) { j.v *= 0.4; j.lent = Math.max(j.lent || 0, 1); j.sansObjet = 1.2; } // laser (01/12) : ralentit plus, et pas d'objet pendant 1,2 s
      j.vy = bas ? Math.max(j.vy, 250) : Math.min(j.vy, -380); // vers le bas (plafond) ou petit rebond
      ev.push("choc");
      if (src && src.repousse && j.recul <= 0) { j.recul = 0.35; j.v = 0; ev.push("recul"); } // gardien : repousse en arrière
    }
    for (const p of m.piques) {
      if (p.stal != null && !p.detruit && j.x > p.x + U && j.x < p.x + 8 * U && !j.attente["s" + p.id]) { j.attente["s" + p.id] = 1; j.stalV = p.id; ev.push("stalactite"); }
      if (p.detruit || p.cache || p.x > j.x + U || p.x + U < j.x) continue;
      // zone dangereuse plus petite que le dessin
      const hx1 = p.x + 9, hx2 = p.x + U - 9;
      const hy1 = p.bas ? p.y : p.y - U + 12, hy2 = p.bas ? p.y + U - 12 : p.y;
      if (j.x + U - 6 > hx1 && j.x + 6 < hx2 && j.y + U > hy1 && j.y < hy2) aie(p, p.bas);
    }
    for (const o of m.lasers) {
      if (o.detruit || o.x > j.x + U || o.x + o.w < j.x || !laserActif(o, j.t)) continue;
      const d = dyLaser(o, j.t);
      if (touche(o.x, o.x + o.w, o.y1 + d, o.y2 + d)) aie(o, s < 0, true);
    }
    for (const o of m.pendules) {
      if (o.detruit || Math.abs(o.x - j.x) > o.L + U) continue;
      const b = posPendule(o, tPiege(o, j));
      const cx = Math.max(j.x + 3, Math.min(b.x, j.x + U - 3)), cy = Math.max(j.y + 3, Math.min(b.y, j.y + U - 3));
      if ((cx - b.x) ** 2 + (cy - b.y) ** 2 < (o.r - 3) ** 2) {
        // une scie touchée repousse TOUJOURS en arrière (sauf avec le turbo, qui la casse)
        if (j.boost > 0) { o.detruit = true; ev.push("casse"); }
        else if (j.recul <= 0) {
          j.recul = 0.35; j.v = 0; j.inv = 0.7; j.vy = b.y < j.y + U / 2 ? Math.max(j.vy, 200) : -420;
          ev.push("choc", "recul");
        }
      }
    }
    for (const o of m.anneauxV) { // anneau de vitesse : élan (vitesse × 1,5 pendant 1,2 s)
      if (j.vites.includes(o.id) || j.sansObjet > 0) continue; // juste après un laser (1,2 s) : l'anneau ne marche pas (04/12/2026)
      if (Math.abs(j.x + U / 2 - o.x) < U * 0.6 && Math.abs(j.y + U / 2 - o.y) < o.r) {
        j.vites.push(o.id); j.elanV = Math.max(j.elanV || 0, 1.5 * vitesseCroisiere(j)); j.elanT = 1.2; j.v = Math.max(j.v, j.elanV); ev.push("vitesse");
      }
    }
    for (const o of m.chasses) { // lasers poursuivants : position propre à chaque joueur (départ quand il entre)
      const k0 = "chT" + o.id;
      if (j[k0] == null) { if (j.x > o.x && j.x < o.x2) { j[k0] = j.t; j["chX" + o.id] = j.x - o.recul; } else continue; }
      const xl = Math.min(o.x2, j["chX" + o.id] + (j.t - j[k0]) * vitesseLieu(j) * o.k);
      if (xl < o.x2 && xl > j.x && xl < j.x + U && j.y + U > o.y1 && j.y < o.y2) aie(o, false, true);
    }
    for (const o of m.lasersH) { // laser horizontal allumé : choc
      if (o.suit) {
        // il démarre 0,6 s AVANT d'entrer dans la zone (quelle que soit la vitesse), il tire donc vers le milieu ; pendant la charge, il suit la hauteur du joueur
        if (j.trig[o.id] == null && j.x + Math.max(3 * U, j.v * 0.6) > o.x && j.x < o.x + o.w) j.trig[o.id] = j.t;
        if (j.trig[o.id] == null || j.x > o.x + o.w) continue;
        const e = etatSuiveur(o, j);
        if (e.etat === "charge" || (e.etat === null && j.lazY[o.id] == null)) { j.lazY = Object.assign({}, j.lazY, { [o.id]: j.y + U / 2 }); continue; }
        if (e.etat === "feu" && j.x + U > o.x && j.y + 4 < e.y + 3 && j.y + U - 4 > e.y - 3) aie(o, false, true);
        continue;
      }
      if (o.detruit || o.x > j.x + U || o.x + o.w < j.x || !laserHActif(o, j.t)) continue;
      if (j.y + 4 < o.y + 3 && j.y + U - 4 > o.y - 3) aie(o, false, true);
    }
    for (const o of m.scies) {
      if (o.detruit || Math.abs(o.x - j.x) > 3 * U + (o.ax || 0)) continue;
      const y = yScie(o, tPiege(o, j)), sx = xScie(o, tPiege(o, j));
      const cx = Math.max(j.x + 3, Math.min(sx, j.x + U - 3)), cy = Math.max(j.y + 3, Math.min(y, j.y + U - 3));
      if ((cx - sx) ** 2 + (cy - y) ** 2 < (o.r - 3) ** 2) {
        if (j.boost > 0) { o.detruit = true; ev.push("casse"); }
        else if (j.recul <= 0) { const k = o.pousse != null ? o.pousse : 1; j.recul = 0.3 * k; j.v = 0; j.inv = 0.7; j.vy = (y < j.y + U / 2 ? 200 : -200) * k; ev.push("choc", "recul"); } // o.pousse : la scie repousse moins (< 1)
      }
    }
    if (j.y > H || j.y < -2 * U) {
      if (j.bouclier && s > 0) { j.bouclier = false; j.vy = SAUT_TREMPLIN * 1.1; j.y = H - 1; ev.push("bouclier"); }
      else { reprise(j, m, xa - U); j.stun = 0.35; ev.push("chute"); return ev; }
    }
    for (const o of m.portails) {
      if (!(xa + U / 2 < o.x && j.x + U / 2 >= o.x)) continue;
      if (o.mode) { if (j.mode !== o.mode) { j.mode = o.mode; j.vy *= 0.3; j.tenu = false; ev.push("portail"); } }
      else if (j.grav !== o.grav) { j.grav = o.grav; j.sol = false; j.tenu = false; ev.push("portail"); }
    }
    for (const t of m.tremplins) {
      if (t.x > j.x + U || t.x + U < j.x || !!t.inv !== s < 0) continue;
      const bord = t.inv ? t.y - j.y : j.y + U - t.y; // distance au tremplin (à l'envers : on est dessous)
      if (bord >= -8 && bord <= 2 && j.vy * s >= 0) { j.vy = SAUT_TREMPLIN * s; j.sol = false; j.tenu = false; ev.push("tremplin"); }
    }
    for (const a of m.anneaux) {
      if (!appui || j.anneaux.includes(a.id)) continue;
      if (Math.abs(j.x + U / 2 - a.x) < U && Math.abs(j.y + U / 2 - a.y) < U) { j.vy = SAUT * s; j.tenu = false; j.anneaux.push(a.id); ev.push("anneau"); }
    }
    for (const o of m.bulles) { // zone de prise élargie : 1,4 bloc autour de la bulle
      if (j.bulles.includes(o.id)) continue;
      if (Math.abs(j.x + U / 2 - o.x) < U * 1.4 && Math.abs(j.y + U / 2 - o.y) < U * 1.4) { j.bulles.push(o.id); j.charge = true; ev.push("bulle-prise"); }
    }
    for (const o of m.boutons) {
      if (o.sur != null && j.trig[o.sur] != null && j.t - j.trig[o.sur] > FRAGILE_DELAI) continue; // bouton posé sur une dalle fissurée : il part avec elle
      const touche = j.x + U > o.x && j.x < o.x + o.w && (o.inv ? (o.dessous ? j.vy >= 0 && Math.abs(j.y + U - o.y) < 6 : j.y < o.y + 10 && j.y + U > o.y) : (o.dessous ? j.vy <= 0 && Math.abs(j.y - o.y) < 6 : j.y + U > o.y - 10 && j.y < o.y)); // dessous : coup de tête (à l'envers : retourné)
      if (!touche) continue;
      const p = m.portes.find((q) => q.id === o.porte); if (!p) continue;
      if (p.inverse) { if (j.trig["f" + p.id] == null) { j.trig["f" + p.id] = j.t; ev.push("porteRouge"); } continue; } // dalle rouge : ferme la porte
      if (p.verrous) { // il faut tous les boutons de la porte
        if (j.trig["b" + o.id] == null) { j.trig["b" + o.id] = j.t; ev.push("porte"); }
        if (j.trig[p.id] == null && m.boutons.every((b) => b.porte !== p.id || j.trig["b" + b.id] != null)) j.trig[p.id] = j.t;
        continue;
      }
      if (!porteOuverte(p, j) || (p.duree && j.t - j.trig[p.id] > 0.2)) { if (!porteOuverte(p, j)) ev.push("porte"); j.trig[p.id] = j.t; } // minutée : rappuyer relance
    }
    for (const b of m.boites) {
      if (j.boites.includes(b.id) || j.sansObjet > 0) continue; // juste après un laser : pas d'objet
      if (Math.abs(j.x + U / 2 - b.x) < U * 0.9 && Math.abs(j.y + U / 2 - b.y) < U * 0.9) { j.boites.push(b.id); ev.push("boite"); }
    }
    for (const f of m.flaques) {
      if (j.flaques.includes(f.id) || !j.sol) continue;
      if (j.x + U > f.x && j.x < f.x + 2 * U && Math.abs(j.y + U - f.y) < 4) {
        j.flaques.push(f.id);
        if (j.bouclier) { j.bouclier = false; ev.push("bouclier"); } else { j.stun = 0.6; j.v = 0; ev.push("glisse"); }
      }
    }
    if (j.mode === "vaisseau") j.rot = Math.atan2(j.vy, Math.max(j.v, 80)) * 0.8;
    else if (j.sol) j.rot = Math.round(j.rot / (Math.PI / 2)) * (Math.PI / 2);
    else j.rot += dt * 7.5 * s;
    if (j.x >= m.fin) ev.push("fini");
    return ev;
  }

  // Laser : détruit les obstacles (pas le sol) devant le joueur
  // Laser : rayon en LIGNE DROITE devant le cube, jusqu'au bord de l'écran (portee en px).
  // Il ne détruit que ce qui est rose (piques, scies) et croise la bande à hauteur du cube.
  // fin du rayon : premier mur ou bloc rencontré sur une bande d'un bloc de haut centrée en yc
  function finRayon(m, x1, yc, portee) {
    let x2 = x1 + portee;
    const y1 = yc - U / 2, y2 = yc + U / 2;
    for (const r of m.rects) if (!r.detruit && !r.traverse && r.x + r.w > x1 && r.x < x2 && r.y < y2 && r.y + r.h > y1) x2 = Math.max(x1, r.x);
    return x2;
  }
  // LASER : rayon horizontal d'un bloc d'épaisseur à la hauteur yc (centre), arrêté par le premier mur ;
  // il ne détruit que ce qu'il traverse vraiment
  function laser(j, m, portee, yc) {
    if (yc == null) yc = j.y + U / 2;
    const x1 = j.x + U, x2 = finRayon(m, x1, yc, (portee || 620) - U);
    const y1 = yc - U / 2, y2 = yc + U / 2;
    const dansX = (x, w) => x < x2 && x + (w || U) > x1;
    const dansY = (a, b) => a < y2 && b > y1;
    let n = 0;
    const casser = (o) => { o.detruit = true; n++; };
    // le laser ne détruit que ce qui est ROSE : piques, scies (pendules et scies volantes)
    m.piques.forEach((p) => { if (!p.detruit && !p.cache && dansX(p.x) && (p.bas ? dansY(p.y, p.y + U) : dansY(p.y - U, p.y))) casser(p); });
    m.pendules.forEach((o) => { const b = posPendule(o, tPiege(o, j)); if (!o.detruit && dansX(b.x - o.r, 2 * o.r) && dansY(b.y - o.r, b.y + o.r)) casser(o); });
    m.scies.forEach((o) => { const y = yScie(o, tPiege(o, j)); if (!o.detruit && dansX(xScie(o, tPiege(o, j)) - o.r, 2 * o.r) && dansY(y - o.r, y + o.r)) casser(o); });
    return { x1, x2, y: yc, n };
  }

  // Grappin : un vrai BALANCIER. Le câble s'accroche au plafond devant et au-dessus du cube ;
  // le cube part en arrière du point d'accroche et accélère en descendant : vitesse MAXIMALE au point
  // le plus bas. Tant qu'on garde le bouton appuyé, on continue de se balancer ; en le lâchant, le cube
  // part avec sa vitesse du moment, qu'il GARDE pendant 1 s.
  const BALANCE_DEPART = -0.75, BALANCE_LEVAGE = 0.12, BALANCE_MAX = 3, ELAN_DUREE = 1, PETIT_BOOST = 1;
  function accrocher(j, m) {
    const s = j.grav, cx = j.x + U / 2, cy = j.y + U / 2;
    const k = Math.sin(-BALANCE_DEPART);                // décalage horizontal relatif du point d'accroche
    // le câble s'accroche TOUJOURS au plafond : le plus proche au-dessus du cube (ou au-dessous à l'envers),
    // sinon le haut de l'écran (le bas à l'envers)
    let lim = s > 0 ? 0 : H;
    for (const r of m.rects) {
      if (r.detruit || r.traverse || r.x > cx + 10 * U || r.x + r.w < cx) continue; // tout ce qui est au-dessus sur le trajet compte comme plafond
      if (s > 0 && r.y + r.h <= j.y + 1) lim = Math.max(lim, r.y + r.h);
      if (s < 0 && r.y >= j.y + U - 1) lim = Math.min(lim, r.y);
    }
    // le point le plus bas du balancier est 1,5 bloc au-dessus du cube : on passe au-dessus des petits obstacles
    const L = Math.max(3 * U, Math.abs(cy - lim) - 1.5 * U);
    const ay = lim, ax = cx + L * k; // point d'accroche : sur le plafond
    j.croc = { ax, ay, L, th: BALANCE_DEPART, w: Math.max(j.v, 150) / L, t: 0, tenu: true, air: false, s,
      x0: j.x, y0: j.y };
    j.sol = false; j.tenu = false; j.tirage = null;
  }
  function lacher(j, ev, bloque) {
    const c = j.croc, s = j.grav;
    const vx = bloque ? 0 : c.L * c.w * Math.cos(c.th);
    j.vy = bloque ? 0 : -s * c.L * c.w * Math.sin(c.th);
    j.v = Math.max(0, vx);
    if (j.v > vitesseCroisiere(j)) { j.elanV = j.v; j.elanT = ELAN_DUREE; } // l'élan reste 1 s
    if (!bloque) j.mini = PETIT_BOOST; // à la fin du balancement : petit boost (×1,3 pendant 1 s, moins que le turbo)
    j.croc = null; ev.push("lache");
  }
  function balancer(j, m, dt, ev) {
    const c = j.croc, s = j.grav;
    c.t += dt;
    const posA = (th) => ({ x: c.ax + c.L * Math.sin(th) - U / 2, y: c.ay + s * c.L * Math.cos(th) - U / 2 });
    if (c.t < BALANCE_LEVAGE) { // le câble se tend et soulève le cube jusqu'au départ du balancier
      const p = posA(c.th), f = c.t / BALANCE_LEVAGE;
      j.x = c.x0 + (p.x - c.x0) * f; j.y = c.y0 + (p.y - c.y0) * f;
      return;
    }
    if (!c.tenu || c.t > BALANCE_MAX) { lacher(j, ev, false); return; }
    c.w += -(G / c.L) * Math.sin(c.th) * dt; // pendule : accélère en descendant, ralentit en remontant
    c.th += c.w * dt;
    const p = posA(c.th);
    // le grappin ne casse rien : tout obstacle touché arrête le balancement
    const heurte = rectsDuMoment(m, j).some((r) => !r.detruit && !(r.src && r.src.detruit) && p.x + U - 3 > r.x && p.x + 3 < r.x + r.w && p.y + U - 3 > r.y && p.y + 3 < r.y + r.h);
    if (heurte) { lacher(j, ev, true); return; }
    const xa = j.x;
    j.x = p.x; j.y = p.y;
    j.rot = c.th * s;
    // un portail franchi en se balançant (04/12/2026) : on lâche le câble et le portail agit tout de suite (gravité, vaisseau)
    for (const o of m.portails) {
      if (!(xa + U / 2 < o.x && j.x + U / 2 >= o.x)) continue;
      if (o.mode ? j.mode !== o.mode : j.grav !== o.grav) {
        lacher(j, ev, false);
        if (o.mode) { j.mode = o.mode; j.vy *= 0.3; } else { j.grav = o.grav; j.sol = false; }
        j.tenu = false; ev.push("portail"); return;
      }
    }
  }
  // Grappin sur un adversaire (course) : on est tiré de plus en plus vite, vitesse MAXIMALE à la fin
  function tirer(j, duree) {
    j.croc = null;
    j.tirage = { t: 0, d: duree || 0.5, v0: j.v, vmax: 1.9 * vitesseCroisiere(j) };
  }

  // CIRCUIT : un tour de `longueur` blocs, recopié `tours` fois bout à bout (mêmes obstacles à chaque tour)
  function creerCircuit(graine, options) {
    const tours = options.tours || 1;
    if (tours <= 1) return creerMonde(graine, options);
    const t = creerMonde(graine, Object.assign({}, options, { circuit: true }));
    const L = t.fin; etendre(t, t.fin + 60 * U);
    const D = (options.debut || 0) * U; // quelques blocs de plus au tout début (3 tours de 333 → 1000 blocs)
    const m = creerMonde(graine, Object.assign({}, options, { longueur: (L / U) * tours + (options.debut || 0) }));
    LISTES.forEach((k) => (m[k] = [])); m.reperes = [];
    let id = 1;
    for (let k = 0; k < tours; k++) {
      const dx = D + k * L, dernier = k === tours - 1, ids = {}, groupes = {}, copies = [];
      const garde = (o) => dernier || o.x < L;
      const groupe = (g) => (groupes[g] != null ? groupes[g] : (groupes[g] = id++)); // vagues, dalles qui se créent : un groupe neuf par tour
      LISTES.forEach((nom) => t[nom].forEach((o) => {
        if (!garde(o)) return;
        const c = JSON.parse(JSON.stringify(o)); c.x += dx;
        ["debut", "cx", "x2", "zone"].forEach((q) => { if (typeof c[q] === "number") c[q] += dx; }); // autres abscisses (vague, création, chasse, zone)
        if (c.id != null) { ids[o.id] = id; c.id = id++; }
        if (c.vague != null) c.vague = groupe("v" + o.vague);
        if (c.cg != null) c.cg = groupe("c" + o.cg);
        if (!dernier && nom === "rects" && o.x + o.w > L) c.w = L - o.x; // on coupe ce qui déborde sur le tour suivant
        m[nom].push(c); copies.push([nom, o, c]);
      }));
      // liens entre objets, une fois tout recopié (chaque tour a ses propres objets : un effondrement repart à neuf au tour suivant)
      copies.forEach(([nom, o, c]) => {
        if (nom === "boutons" && o.porte != null) c.porte = ids[o.porte];
        if (nom === "piques" && o.stal != null) c.stal = ids[o.stal]; // stalactite → son pique au sol
        if (o.sur != null && ids[o.sur] != null) c.sur = ids[o.sur]; // bloc ou bouton posé sur une dalle fissurée
      });
      t.reperes.forEach((r) => { if (garde(r)) m.reperes.push(Object.assign({}, r, { x: r.x + dx })); });
    }
    m.id = id; m.xGen = t.xGen + D + (tours - 1) * L; m.tourL = L; m.tourD = D; m.tours = tours;
    if (D) { sol(m, 0, D, 0); m.reperes.unshift({ x: 0, g: 0 }); } // le bloc ajouté au début
    return m;
  }

  // sol sous une abscisse (pour poser une flaque)
  function solSous(m, x) {
    const r = m.rects.filter((r) => r.type === "sol" && !r.haut && r.x <= x && r.x + r.w >= x).sort((a, b) => a.y - b.y)[0];
    return r ? r.y : null;
  }

  const API = { U, SOL, H, X_CUBE, G, SAUT, SAUT_V, SAUT_TREMPLIN, SAUT_COUPE, vitesseBase, creerCircuit, vitesseJoueur, vitesseCroisiere, yDe, mulberry32, creerMonde, etendre, nettoyer, nouveauJoueur, copier, reprise, placer, MIROIR, accrocher, tirer, etape, laser, finRayon, solSous, MORCEAUX, LISTES, reglerDouble: (dx, h) => { DX_DOUBLE = dx; H_DOUBLE = h; },
    retourner, mondeTemp, creee, yTombant, yMobile, yScie, xScie, tPiege, SETS, TAMPONS, laserActif, dyLaser, laserHActif, etatSuiveur, posPendule, posChasse, fragileTombe, porteOuverte };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else racine.DashMoteur = API;
})(typeof window !== "undefined" ? window : globalThis);
