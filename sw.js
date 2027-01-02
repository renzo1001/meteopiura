/* MeteoPiura sin señal: guarda la última versión de la web en el dispositivo.
   Con conexión SIEMPRE se usa la versión de internet; la copia solo sirve si la red falla.
   Los datos (data/*.json) no pasan por aquí: js/data.js ya los guarda en localStorage. */
const CACHE = "meteopiura-v1";
const BASE = ["./", "css/styles.css", "js/data.js", "js/charts.js", "js/map.js", "js/share-card.js", "js/app.js",
  "manifest.json", "assets/icon-192.png", "assets/renzophd-badge.png", "assets/renzophd-pill.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET") return;
  const fuente = u.hostname === "fonts.googleapis.com" || u.hostname === "fonts.gstatic.com";
  if (u.origin !== location.origin && !fuente) return;
  if (u.pathname.includes("/data/")) return;
  e.respondWith(
    fetch(r).then(resp => {
      if (resp && (resp.ok || resp.type === "opaque")) {
        const copia = resp.clone();
        caches.open(CACHE).then(c => c.put(r, copia)).catch(() => {});
      }
      return resp;
    }).catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || (r.mode === "navigate" ? caches.match("./") : Response.error())))
  );
});
