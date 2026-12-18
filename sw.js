/* Java-Werkbank – Service Worker: die Werkbank läuft auch ohne (oder bei wackligem) Netz.
   Strategie: aus dem Zwischenspeicher antworten und im Hintergrund aktualisieren
   (die neue Version gilt beim nächsten Öffnen). CACHE nur ändern, wenn sich die Dateiliste ändert:
   jede Datei wird bei jedem Abruf im Hintergrund erneuert. */
const CACHE = 'werkbank-v7';
const FILES = ['./', 'index.html', 'app.js', 'interp.js', 'aplu.js', 'swing.js', 'junit.js', 'gfx.js', 'examples.js', 'edtools.js', 'doctools.js', 'completion.js', 'diagtools.js', 'touch.js', 'share.js', 'qr.js', 'verlauf.js', 'schutz.js', 'lib/jszip.min.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const own = url.origin === self.location.origin;
  const fonts = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!own && !fonts) return;
  e.respondWith(caches.open(CACHE).then(async (c) => {
    // Seitenaufrufe mit Parametern (z. B. ?bedienung=touch) nutzen dieselbe gespeicherte Seite
    const key = own && req.mode === 'navigate' ? new Request(new URL('index.html', self.registration.scope)) : req;
    const hit = await c.match(key, { ignoreSearch: own && req.mode === 'navigate' });
    const net = fetch(req).then((r) => { if (r && (r.ok || r.type === 'opaque')) c.put(key, r.clone()); return r; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    const r = await net;
    return r || new Response('Offline – diese Datei ist noch nicht gespeichert.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }));
});
