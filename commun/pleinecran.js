/* Plein écran pour toute la plateforme Rob : un bouton icône ⛶, toujours au même endroit
   (dans la barre du haut des jeux, en haut à droite du menu Rob).
   Le choix est retenu : tant qu'on ne le décoche pas, chaque page repasse en plein écran
   au premier appui (le navigateur quitte le plein écran à chaque changement de page et
   n'autorise à y revenir qu'après un geste du joueur). L'iPhone ne le permet pas pour une page web. */
(function () {
  const doc = document.documentElement, CLE = "rob.pleinEcran";
  const ok = !!(doc.requestFullscreen || doc.webkitRequestFullscreen);
  if (!ok) return;
  const voulu = () => { try { return localStorage.getItem(CLE) === "1"; } catch (e) { return false; } };
  const retenir = (v) => { try { localStorage.setItem(CLE, v ? "1" : "0"); } catch (e) { /* stockage indisponible */ } };
  const en = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  function entrer() {
    if (en()) return;
    const r = (doc.requestFullscreen || doc.webkitRequestFullscreen).call(doc);
    // orientation voulue par la page (<html data-orientation="portrait|landscape">) ; sinon libre
    const o = doc.dataset.orientation;
    if (r && r.then) r.then(() => { try { if (o) screen.orientation.lock(o).catch(() => {}); else screen.orientation.unlock(); } catch (e) { /* pas possible */ } }).catch(() => {});
  }
  function sortir() { if (en()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); }

  const b = document.createElement("button");
  b.type = "button"; b.className = "icone btn-plein-ecran";
  // icône en pixels : quatre coins
  b.innerHTML = '<svg viewBox="0 0 16 16" width="60%" height="60%" fill="currentColor" aria-hidden="true" style="image-rendering:pixelated">' +
    '<path d="M1 1h5v2H3v3H1zM10 1h5v5h-2V3h-3zM1 10h2v3h3v2H1zM13 10h2v5h-5v-2h3z"/></svg>';
  b.setAttribute("aria-label", "Plein écran"); b.title = "Plein écran";
  const maj = () => { b.classList.toggle("actif", voulu()); b.setAttribute("aria-pressed", voulu() ? "true" : "false"); };
  b.addEventListener("click", (e) => {
    e.stopPropagation();
    if (voulu()) { retenir(false); sortir(); } else { retenir(true); entrer(); }
    maj();
  });
  b.addEventListener("pointerdown", (e) => e.stopPropagation());

  function placer() {
    const barre = document.querySelector(".barre-jeu");
    if (barre) barre.append(b);
    else { b.classList.add("flottant"); document.body.append(b); }
    maj();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", placer); else placer();

  // retour automatique en plein écran au premier geste, si le joueur l'a choisi
  // (sauf si on appuie sur le bouton lui-même : sinon le plein écran revenait au moment où on le décochait)
  const geste = (e) => { if (e.target && e.target.closest && e.target.closest(".btn-plein-ecran")) return; if (voulu() && !en()) entrer(); };
  ["pointerdown", "keydown", "touchend"].forEach((ev) => addEventListener(ev, geste, true));
  // si le plein écran arrive alors qu'on vient de le décocher, on en ressort
  ["fullscreenchange", "webkitfullscreenchange"].forEach((ev) => document.addEventListener(ev, () => { if (!voulu() && en()) sortir(); maj(); }));
})();
