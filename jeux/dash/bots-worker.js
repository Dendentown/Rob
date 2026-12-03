/* ============================================================
   NÉON DASH — WEB WORKER DES BOTS
   Les bots réfléchissent ici, sur un fil à part : le jeu et l'affichage ne sont jamais bloqués.
   Le worker a sa propre copie du parcours (même graine), tenue à jour avec ce qui est détruit
   et les flaques posées. Le jeu lui envoie l'état d'un bot, il renvoie son plan (une commande par 1/30 s).
   ============================================================ */
const VERSION = self.location.search; // même version que le jeu (anti-cache)
importScripts("moteur.js" + VERSION, "cerveau.js" + VERSION);
const M = self.DashMoteur;
let monde = null, detruits = new Set(), fermees = new Set(), plantes = new Set();
const cerveau = self.DashCerveau(M, () => monde);

function appliquerDetruits() {
  if (fermees.size) for (const o of monde.vertes) if (fermees.has(o.id)) o.fermee = true; // portes vertes refermées
  if (plantes.size) for (const p of monde.piques) if (plantes.has(p.id)) p.cache = false; // stalactites tombées
  if (!detruits.size) return;
  for (const k of M.LISTES) for (const o of monde[k]) if (o.id != null && detruits.has(o.id)) o.detruit = true;
}
function etendre(x) {
  const avant = monde.xGen;
  M.etendre(monde, x);
  if (monde.xGen !== avant) appliquerDetruits();
}

self.onmessage = (e) => {
  const d = e.data;
  if (d.type === "init") {
    monde = M.creerCircuit(d.graine, { longueur: d.longueur, tours: d.tours, course: true, debut: d.debut || 0 });
    detruits = new Set(); fermees = new Set(); plantes = new Set();
    etendre(3000);
  } else if (!monde) return;
  else if (d.type === "detruits") { d.ids.forEach((id) => detruits.add(id)); appliquerDetruits(); }
  else if (d.type === "stal") { d.ids.forEach((id) => plantes.add(id)); appliquerDetruits(); }
  else if (d.type === "vertes") { d.ids.forEach((id) => fermees.add(id)); appliquerDetruits(); }
  else if (d.type === "flaque") { if (!monde.flaques.some((f) => f.id === d.f.id)) monde.flaques.push(d.f); }
  else if (d.type === "plan") {
    etendre(d.j.x + 2000);
    const p = cerveau.planifier(d.j, d.budget, d.indice);
    self.postMessage({ type: "plan", i: d.i, tick: d.tick, p });
  }
};
