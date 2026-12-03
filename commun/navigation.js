/* ============================================================
   NAVIGATION DANS LES JEUX (04/12/2026)
   - ◀ (#btn-quitter) : revient à l'écran précédent. Un jeu le règle avec
       Navigation.precedent(fonction)   // ex. : depuis le choix des tours → choix du format
       Navigation.precedent(null)       // premier écran du jeu : ◀ sort du jeu (menu ou lobby)
   - bouton MENU (ajouté juste à côté) : revient toujours au menu des jeux
     (ou au lobby en multi : il fait ce que faisait ◀ avant).
   À charger dans chaque page de jeu, après la barre .barre-jeu.
   ============================================================ */
(function () {
  let precedent = null;
  window.Navigation = { precedent(f) { precedent = typeof f === "function" ? f : null; } };

  function placer() {
    const q = document.querySelector("#btn-quitter");
    if (!q || document.querySelector(".btn-menu")) return;
    q.setAttribute("aria-label", "Retour");
    const m = document.createElement("button");
    m.type = "button"; m.className = "icone btn-menu"; m.setAttribute("aria-label", "Menu"); m.title = "Menu des jeux";
    // icône en pixels : quatre carrés (le menu des jeux)
    m.innerHTML = '<svg viewBox="0 0 16 16" width="55%" height="55%" fill="currentColor" aria-hidden="true" style="image-rendering:pixelated">' +
      '<path d="M1 1h6v6H1zM9 1h6v6H9zM1 9h6v6H1zM9 9h6v6H9z"/></svg>';
    q.after(m);
    // MENU : ce que fait le jeu pour sortir (menu des jeux, ou lobby en multi)
    m.addEventListener("click", (e) => {
      e.stopPropagation();
      if (typeof q.onclick === "function") q.onclick.call(q, e);
      else location.href = (window.Reseau && Reseau.racine) || "../../";
    });
    // ◀ : écran précédent du jeu s'il y en a un (sinon : on sort du jeu, comme avant)
    q.addEventListener("click", (e) => {
      if (!precedent) return;
      e.stopImmediatePropagation(); e.preventDefault();
      precedent();
    }, true);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", placer); else placer();
})();
