// Proposition (set 6) : à la place de « Montée en bulles » — 2 fois le même passage :
// saut → bulle sous le plafond → petite marche → petit saut sur la plateforme suivante (+2,2)
({ nom: "Montée sous plafonds", f(h, x) {
  const D = (a, b, g) => h.dalle(x + a * U, x + b * U, g);
  h.sol(x, x + 7 * U, 0);
  let a = 7, g = 0;                       // a : fin de la plateforme de départ, g : son niveau
  for (let k = 0; k < 2; k++) {
    h.pilierHaut(x + (a + 0.5) * U, g + 2.6, 5); // plafond au-dessus de la bulle et de la marche
    h.bulle(x + (a + 2.5) * U, g + 0.4);
    D(a + 4, a + 7.5, g + 0.6);                 // petite marche (longue)
    g += 2.2; D(a + 8.5, a + 12.5, g);              // plateforme suivante, après la fin du plafond
    a += 12.5;
  }
  h.objet(x + (a - 1) * U, g + 0.5);
  h.sol(x + (a + 2) * U, x + (a + 6) * U, 0);
  return { l: a + 6, g: 0 };
} })
