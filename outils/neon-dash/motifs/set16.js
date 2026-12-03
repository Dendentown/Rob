// Set 16 — MURS À REBOND (PROPOSITIONS, pas encore dans le jeu) : murs verts qu'on escalade en rebondissant dessus
// (collé contre en l'air, garder appuyé : on remonte, jusqu'à 4 rebonds avant de retoucher le sol).
// Murs qui montent et descendent : h.mobile(..., { rebond: true, h }) (mur mobile).
// 1 : la situation hors set « mur-rebond » ; 2 à 10 : enchaînements de montées.
const U = 30;
const S = (h, x, a, b, g) => h.sol(x + a * U, x + b * U, g);
const P = (h, x, i, g) => h.pique(x + i * U, g);
const R = (h, x, a, gb, n, w) => h.rebond(x + a * U, gb, n, w || 2); // mur à rebond en a, posé au niveau gb, haut de n
const RA = (h, x, a, gHaut, n, w, vx, course, dist) => h.mobile(x + a * U, gHaut, w || 1.5, 1e-6, 1, 0, { rebond: true, h: n * U, vx: vx * U, course: course * U, sync: true, dist: dist * U }); // mur qui avance vers la droite (vx blocs/s sur course blocs), part quand on arrive à dist blocs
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
    S(h, x, 0, 3, 0); R(h, x, 8, -3, 5.5, 1.5); R(h, x, 14.5, -3, 8, 1.5); R(h, x, 21, -3, 10.5, 1.5); h.objet(x + 21.75 * U, 8.3); S(h, x, 27, 32, 3);
    return { l: 32, g: 3 };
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
  { nom: "Plateforme qui se crée", f(h, x) { // un mur suspendu avance au-dessus du vide ; sous nous, une plateforme se crée : lâcher pour descendre dessus,
    // un bout fissuré cède (petit saut), puis un saut pour l'objet
    S(h, x, 0, 3, 0); RA(h, x, 8, 8, 6.5, 1.5, 3.5, 6, 1.2);
    h.fragile(x + 6 * U, 0, 10, { cree: -3, cdt: 0.12, solide: true }); h.fragile(x + 16 * U, 0, 2, { cree: 7, cdt: 0.12 }); h.fragile(x + 18 * U, 0, 6, { cree: 9, cdt: 0.12, solide: true }); // la plateforme se crée quand le mur nous a amenés en 9
    h.objet(x + 21 * U, 2.6); S(h, x, 24, 28, 0);
    return { l: 28, g: 0 };
  } },
  { nom: "Deux chemins", f(h, x) { // un mur suspendu qui avance ; en haut, grimper dessus et rejoindre un chemin fixe (deux piques) ;
    // en bas, lâcher sur des dalles qui s'écroulent, l'objet au bout, et un mur pour remonter sur le chemin du haut
    S(h, x, 0, 3, 0); RA(h, x, 8, 6, 4.5, 1.5, 3.5, 8, 1.2);
    h.dalle(x + 17.5 * U, x + 21 * U, 6); h.fragile(x + 11 * U, 0, 5); h.fragile(x + 17 * U, 0, 5); h.objet(x + 19.5 * U, 0.6); // en bas : loin du bord, on n'y arrive qu'en lâchant le mur
    R(h, x, 22, 0, 6.5, 1.5); S(h, x, 23.5, 32, 6.5); P(h, x, 26, 6.5); P(h, x, 29, 6.5);
    return { l: 32, g: 6.5 };
  } },
];
