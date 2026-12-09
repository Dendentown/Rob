// Installation de Rob en application (téléphone / ordinateur).
// Le bouton #btn-installer n'apparaît que si le navigateur propose l'installation.
(function () {
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }
  const bouton = document.getElementById("btn-installer");
  if (!bouton) return;
  let invite = null;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    invite = e;
    bouton.hidden = false;
  });
  bouton.addEventListener("click", async () => {
    if (!invite) return;
    const i = invite;
    invite = null;
    bouton.hidden = true;
    try { i.prompt(); await i.userChoice; } catch (err) {}
  });
  window.addEventListener("appinstalled", () => { invite = null; bouton.hidden = true; });
})();
