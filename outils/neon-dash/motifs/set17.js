// Set TAMPON (sans numéro) — SOBRE (dans le jeu depuis le 03/12/2026 : un passage juste avant chaque 333e bloc) : passages simples pour respirer entre les motifs, sans objet,
// sans tapis ni plateforme : du sol, des trous, de petites montées et descentes d'un bloc. Chaque passage revient au niveau de départ.
// 1 à 3 : les zones tampon du hors set (montée, descente, multi-trous) ; 4 à 10 : nouvelles.
const U = 30;
const S = (h, x, a, b, g) => h.sol(x + a * U, x + b * U, g);
module.exports = [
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
