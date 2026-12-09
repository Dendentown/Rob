// Rob — service worker minimal : sert seulement à rendre le site installable.
// Aucun cache : tout passe par le réseau, les mises à jour arrivent tout de suite.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {});
