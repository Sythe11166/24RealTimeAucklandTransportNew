/* GlanceOS offline layer.
   Only this site's own files are handled; requests to Auckland Transport, Spotify, Finnhub, ntfy and so on
   go straight to the network and are never stored. Nothing secret is cached: keys live in localStorage, not in requests here.
   - page, scripts, styles, data/*.json (and the same files from the repo's data branch on GitHub): network first; if the network fails or is slow, the last good copy
   - fonts and icons: the stored copy at once, refreshed in the background
   - audio (rain sounds) and anything with a Range header: left alone
   Switch it off with "offline": false in glanceos.json (the page then unregisters it and deletes the cache). */
const C = 'glanceos-v2';
const SLOW = 8000;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('glanceos') && k !== C) await caches.delete(k);
  await self.clients.claim();
})()));

const keyOf = u => { const x = new URL(u); x.search = ''; x.hash = ''; return x.href; };

async function networkFirst(req) {
  const key = keyOf(req.url), cache = await caches.open(C);
  const net = fetch(req).then(r => { if (r.ok && (r.type === 'basic' || r.type === 'cors')) cache.put(key, r.clone()); return r; });
  const slow = new Promise(res => setTimeout(res, SLOW, null));
  try {
    const r = await Promise.race([net, slow]);
    if (r) return r;
    return (await cache.match(key)) || await net;   /* slow network: old copy if we have one, else keep waiting */
  } catch (e) {
    const hit = await cache.match(key);
    if (hit) return hit;
    throw e;
  }
}

async function cacheFirst(req, ev) {
  const key = keyOf(req.url), cache = await caches.open(C), hit = await cache.match(key);
  const net = fetch(req).then(r => { if (r.ok && r.type === 'basic') cache.put(key, r.clone()); return r; });
  if (hit) { ev.waitUntil(net.catch(() => {})); return hit; }
  return net;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const u = new URL(req.url);
  /* the data loop's files on GitHub (the repo's data branch): network first with the last good copy, like data/*.json here */
  if (u.origin === 'https://raw.githubusercontent.com' && /\/data\/data\/[^/]+\.json$/.test(u.pathname)) { e.respondWith(networkFirst(req)); return; }
  if (u.origin !== location.origin) return;
  if (/\.(m4a|mp3|mp4|webm|wav)$/i.test(u.pathname)) return;
  if (/\/(fonts|icons)\//.test(u.pathname)) { e.respondWith(cacheFirst(req, e)); return; }
  if (req.mode === 'navigate' || /\.(html|js|css|json)$/i.test(u.pathname) || u.pathname.endsWith('/')) e.respondWith(networkFirst(req));
});
