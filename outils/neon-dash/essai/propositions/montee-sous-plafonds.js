// Proposition (set 6) : à la place de « Montée en bulles »
({ nom: "Montée sous plafonds", f(h, x) {
  const D = (a, b, g) => h.dalle(x + a * U, x + b * U, g);
  h.sol(x, x + 2 * U, 0); D(3, 7, 1.2);
  h.pilierHaut(x + 7.5 * U, 3.8, 5);   // plafond au-dessus de la bulle et de la marche
  h.bulle(x + 9.5 * U, 1.6);
  D(11, 13, 1.8);                       // petite marche
  D(14, 18, 3.4);                       // plateforme haute, après la fin du plafond
  h.sol(x + 20 * U, x + 24 * U, 0);
  return { l: 24, g: 0 };
} })
