// Darana offline service worker v2
// Pages: try network for max 3s (to get updates), otherwise serve the saved copy.
// Other files: saved copy first.
const C = "darana-v2";
const BASE = self.registration.scope; // e.g. https://abdozgheib.github.io/darana-st7k9/
const FILES = ["", "index.html", "manifest.json", "icon-180.png", "icon-512.png"].map(f => BASE + f);

self.addEventListener("install", e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
function timeout(ms){ return new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms)); }
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  if (req.mode === "navigate") {
    e.respondWith((async () => {
      const cache = await caches.open(C);
      try {
        const r = await Promise.race([fetch(BASE + "index.html", {cache: "no-store"}), timeout(3000)]);
        if (r && r.ok) { cache.put(BASE + "index.html", r.clone()); cache.put(BASE, r.clone()); return r; }
        throw new Error("bad");
      } catch (err) {
        return (await cache.match(BASE + "index.html")) || (await cache.match(BASE)) || Response.error();
      }
    })());
    return;
  }
  e.respondWith(caches.match(req, {ignoreSearch: true}).then(r => r || fetch(req).then(res => {
    if (res.ok && req.url.startsWith(BASE)) { const cp = res.clone(); caches.open(C).then(c => c.put(req, cp)); }
    return res;
  })));
});
