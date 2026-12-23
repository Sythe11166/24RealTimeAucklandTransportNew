/* GlanceOS offline layer.
   Only this site's own files are handled; requests to Auckland Transport, Spotify, Finnhub and so on
   go straight to the network and are never stored. Nothing secret is cached: keys live in localStorage, not in requests here.
   - page, scripts, styles, data/*.json (and the same files from the repo's data branch on GitHub): network first; if the network fails or is slow, the last good copy
   - fonts and icons: the stored copy at once, refreshed in the background
   - audio (rain sounds) and anything with a Range header: left alone
   Switch it off with "offline": false in glanceos.json (the page then unregisters it and deletes the cache). */
const C = 'glanceos-v3';
const SLOW = 8000;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('glanceos') && k !== C) await caches.delete(k);
  await self.clients.claim();
})()));

const keyOf = u => { const x = new URL(u); x.search = ''; x.hash = ''; return x.href; };

/* a stored copy of a data file says so, so the page never takes it for a live answer (it shows "as of" times and keeps checking) */
const old = (hit, key) => { if (!hit || !/\.json$/.test(key)) return hit; const h = new Headers(hit.headers); h.set('x-glance-old', '1'); return new Response(hit.body, { status: hit.status, statusText: hit.statusText, headers: h }); };
/* the same file again (most checks): not written to storage a second time */
const TAGS = new Map();
const fresh = (key, r) => { const t = r.headers.get('etag'); if (t && TAGS.get(key) === t) return false; TAGS.set(key, t); return true; };

async function networkFirst(req) {
  const key = keyOf(req.url), cache = await caches.open(C);
  const net = fetch(req).then(r => { if (r.ok && (r.type === 'basic' || r.type === 'cors') && fresh(key, r)) cache.put(key, r.clone()).catch(() => TAGS.delete(key)); return r; });
  const slow = new Promise(res => setTimeout(res, SLOW, null));
  try {
    const r = await Promise.race([net, slow]);
    if (r) return r;
    const hit = await cache.match(key); if (hit) { net.catch(() => {}); return old(hit, key); } return await net;   /* slow network: old copy if we have one, else keep waiting */
  } catch (e) {
    const hit = await cache.match(key);
    if (hit) return old(hit, key);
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
