// N of One's offline worker. Network first, so a reload always shows the newest app;
// the cache is only for running experiments offline.
const VERSION = 'nofone-2026-12-20e';
const FILES = [
  './', './index.html', './manifest.webmanifest', './app/styles.css', './app/main.js', './app/catalog.js', './app/kit.js', './app/store.js', './app/stats.js', './app/charts.js', './app/concepts.js', './app/library.js',
  './app/experiments/afterimage.js', './app/experiments/anchoring.js', './app/experiments/attentional-blink.js', './app/experiments/base-rates.js', './app/experiments/brown-peterson.js', './app/experiments/cafe-wall.js', './app/experiments/change-blindness.js', './app/experiments/corsi.js', './app/experiments/crt.js', './app/experiments/decoy.js', './app/experiments/delay-discounting.js', './app/experiments/digit-span.js', './app/experiments/drm.js', './app/experiments/ebbinghaus.js', './app/experiments/ego-depletion.js', './app/experiments/ellsberg.js', './app/experiments/facial-feedback.js', './app/experiments/flanker.js', './app/experiments/framing.js', './app/experiments/generation-effect.js', './app/experiments/hick.js', './app/experiments/hindsight.js', './app/experiments/inattentional-blindness.js', './app/experiments/kanizsa.js', './app/experiments/levels.js', './app/experiments/linda.js', './app/experiments/mental-rotation.js', './app/experiments/mere-exposure.js', './app/experiments/motion-aftereffect.js', './app/experiments/muller-lyer.js', './app/experiments/numerosity.js', './app/experiments/overconfidence.js', './app/experiments/poggendorff.js', './app/experiments/ponzo.js', './app/experiments/posner.js', './app/experiments/power-posing.js', './app/experiments/randomness.js', './app/experiments/reaction-time.js', './app/experiments/serial-position.js', './app/experiments/serial-reaction.js', './app/experiments/simon.js', './app/experiments/simultaneous-contrast.js', './app/experiments/sternberg.js', './app/experiments/stroop.js', './app/experiments/task-switching.js', './app/experiments/time-reproduction.js', './app/experiments/troxler.js', './app/experiments/vertical-horizontal.js', './app/experiments/visual-search.js', './app/experiments/wason.js',
  './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './icons/favicon-64.png',
  './fonts/outfit-latin-wght-normal.woff2', './fonts/outfit-latin-ext-wght-normal.woff2',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key !== VERSION) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Wikipedia is cached by the page itself
  event.respondWith((async () => {
    try {
      const res = await fetch(req, { cache: 'no-cache' });
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)).catch(() => {}); }
      return res;
    } catch (err) {
      const cache = await caches.open(VERSION);
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      if (req.mode === 'navigate') { const page = await cache.match('./index.html'); if (page) return page; }
      throw err;
    }
  })());
});
