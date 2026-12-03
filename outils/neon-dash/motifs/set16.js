// Set 16 — MURS À REBOND (dans le jeu depuis le 03/12/2026) : murs verts qu'on escalade en rebondissant dessus
// (collé contre en l'air, garder appuyé : on remonte, jusqu'à 4 rebonds avant de retoucher le sol).
// Murs qui montent et descendent : h.mobile(..., { rebond: true, h }) (mur mobile).
// 1 : la situation hors set « mur-rebond » ; 2 à 10 : enchaînements de montées.
const U = 30;
const S = (h, x, a, b, g) => h.sol(x + a * U, x + b * U, g);
const P = (h, x, i, g) => h.pique(x + i * U, g);
const R = (h, x, a, gb, n, w) => h.rebond(x + a * U, gb, n, w || 2); // mur à rebond en a, posé au niveau gb, haut de n
const RA = (h, x, a, gHaut, n, w, vx, course, dist) => { const k = h.k || 1; return h.mobile(x + a * U, gHaut, w || 1.5, 1e-6, 1, 0, { rebond: true, h: n * U, vx: vx * U * k, course: course * U * k, sync: true, dist: dist * U * k }); }; // mur qui avance vers la droite (vx blocs/s sur course blocs), part quand on arrive à dist blocs
const RM = (h, x, a, gHaut, n, w, amp, per, ph) => h.mobile(x + a * U, gHaut, w || 2, amp, per, ph, { rebond: true, h: n * U }); // mur qui monte et descend (sommet autour de gHaut, ±amp)
module.exports = [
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
