// Finds a picture for each news story the dashboard shows. RSS feeds (RNZ in particular) carry no images, and a browser
// can't read other sites' pages, so this runs in the GitHub Action. For each new article it reads the picture once:
//  - VLR.gg: the first picture inside the article itself (VLR's share image is the same generic card for every story);
//  - everything else (RNZ, Greater Auckland, Riot's patch notes): the article's share image (og:image).
// It also measures how bright the top and bottom of each picture are, so the dashboard can darken the frosted area
// just enough to keep white text readable on bright photos. Writes data/newsimg.json:
//   { at, img: { articleUrl: { u: imageUrl, b: bottomBrightness 0-1, t: topBrightness 0-1 } }, seen }
// Runs at most every 8 minutes, and only rewrites the file when something changed (fewer commits).
import fs from 'node:fs';

const OUT = 'data/newsimg.json';
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';
const FEEDS = ['national', 'world', 'business', 'political', 'ldr'].map(f => `https://www.rnz.co.nz/rss/${f}.xml`)
  .concat(['https://www.greaterauckland.org.nz/feed/']);
const MARK = '/tmp/newsimg.last';
try { if (Date.now() - +fs.readFileSync(MARK, 'utf8') < 8 * 60e3 && !process.argv.includes('--force')) { console.log('news images: checked recently'); process.exit(0); } } catch {}
fs.writeFileSync(MARK, String(Date.now()));

let sharp = null;
try { sharp = (await import('sharp')).default; } catch { console.log('sharp not available: no brightness measuring'); }

let old = { at: 0, img: {}, seen: {} };
try { old = { ...old, ...JSON.parse(fs.readFileSync(OUT, 'utf8')) }; } catch {}

const fetchT = async (u, ms = 12000, bin = false) => {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(u, { headers: { 'user-agent': UA, accept: bin ? 'image/*' : 'text/html,application/xml;q=0.9,*/*;q=0.8' }, signal: c.signal, redirect: 'follow' });
    if (!r.ok) throw new Error('HTTP ' + r.status); return bin ? Buffer.from(await r.arrayBuffer()) : await r.text(); } finally { clearTimeout(t); }
};
const dec = s => s.replace(/&amp;/g, '&').replace(/&#0?38;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").trim();
const abs = (u, base) => { if (!u) return ''; u = dec(u); if (u.startsWith('//')) u = 'https:' + u; try { u = new URL(u, base).href; } catch { return ''; } return /^https:\/\//.test(u) ? u : ''; };

// article links: newest items of each feed, the Valorant news the other script collected, and the current patch notes
const links = new Set();
for (const f of FEEDS) {
  try {
    const x = await fetchT(f);
    [...x.matchAll(/<item>[\s\S]*?<link>([\s\S]*?)<\/link>/g)].slice(0, 12).forEach(m => links.add(dec(m[1].replace(/<!\[CDATA\[|\]\]>/g, ''))));
  } catch (e) { console.log('feed failed', f, e.message); }
}
try {
  const v = JSON.parse(fs.readFileSync('data/valorant.json', 'utf8'));
  (v.news || []).slice(0, 10).forEach(n => n.url && links.add(n.url));
  if (v.patch && v.patch.url) links.add(v.patch.url);
} catch {}

const pick = (h, url) => {
  if (/vlr\.gg/.test(url)) {   // first real picture inside the article body (not VLR's logo, flags or avatars)
    const i = h.search(/class="[^"]*article-body/);
    if (i < 0) return '';
    for (const m of h.slice(i, i + 120000).matchAll(/<img[^>]+src=["']([^"']+)["']/gi)) {
      const u = abs(m[1], url);
      if (u && !/\/img\/(vlr|base|icons?)\/|flags?\/|avatar|emoji|\.svg(\?|$)/i.test(u)) return u;
    }
    return '';
  }
  const m = h.match(/<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)(?::src)?["'][^>]*>/i);
  const c = m && m[0].match(/content=["']([^"']+)["']/i);
  return c ? abs(c[1], url) : '';
};
// brightness of the top quarter and bottom 45% (where the source/time and the headline sit), 0 = black, 1 = white
const measure = async u => {
  if (!sharp || !u) return {};
  try {
    const { data } = await sharp(await fetchT(u, 15000, true)).resize(40, 24, { fit: 'cover' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const lum = (y0, y1) => { let s = 0, n = 0; for (let y = y0; y < y1; y++) for (let x = 0; x < 40; x++) { const k = (y * 40 + x) * 3; s += .2126 * data[k] + .7152 * data[k + 1] + .0722 * data[k + 2]; n++; } return +(s / n / 255).toFixed(2); };
    return { t: lum(0, 6), b: lum(13, 24) };
  } catch (e) { console.log('measure failed', u, e.message); return {}; }
};

const norm = v => typeof v === 'string' ? { u: v } : (v || { u: '' });
const img = {}, seen = {}, now = Date.now(), todo = [];
for (const l of links) {
  const o = old.img[l] !== undefined ? norm(old.img[l]) : null;
  // re-read: never seen, VLR's generic card from the old version, or a picture that was never measured
  if (!o || /vlr\.gg\/img\/vlr\/card/.test(o.u) || (o.u && o.b === undefined && sharp)) todo.push(l);
  else { img[l] = o; seen[l] = old.seen[l] || now; }
}
const batch = todo.slice(0, 30);
for (let i = 0; i < batch.length; i += 5) {
  await Promise.all(batch.slice(i, i + 5).map(async l => {
    try { const u = pick(await fetchT(l), l); img[l] = { u, ...(await measure(u)) }; seen[l] = now; }
    catch (e) { console.log('article failed', l, e.message); const o = old.img[l]; if (o !== undefined) { img[l] = norm(o); seen[l] = old.seen[l] || now; } }
  }));
}
// keep what's been seen in the last 3 days
for (const [l, u] of Object.entries(old.img)) if (!(l in img) && now - (old.seen[l] || 0) < 3 * 864e5) { img[l] = norm(u); seen[l] = old.seen[l]; }

const key = o => JSON.stringify(Object.keys(o).sort().map(k => [k, norm(o[k])]));
if (key(img) !== key(old.img) || now - old.at > 6 * 36e5) fs.writeFileSync(OUT, JSON.stringify({ at: now, img, seen }));
console.log('news images:', Object.values(img).filter(v => v.u).length, 'with a picture of', Object.keys(img).length, '·', batch.length, 'articles read');
