// Finds a picture for each news story the dashboard shows. RSS feeds (RNZ in particular) carry no images, and a browser
// can't read other sites' pages, so this runs in the GitHub Action: it reads each new article's share image (og:image)
// once, remembers it, and writes data/newsimg.json ({ at, img: { articleUrl: imageUrl } }). Runs at most every 8 minutes.
import fs from 'node:fs';

const OUT = 'data/newsimg.json';
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';
const FEEDS = ['national', 'world', 'business', 'political', 'ldr'].map(f => `https://www.rnz.co.nz/rss/${f}.xml`)
  .concat(['https://www.greaterauckland.org.nz/feed/']);

let old = { at: 0, img: {}, seen: {} };
try { old = { ...old, ...JSON.parse(fs.readFileSync(OUT, 'utf8')) }; } catch {}
// throttle within a run with a scratch marker, so the file itself is only rewritten when a picture changes (fewer commits)
const MARK = '/tmp/newsimg.last';
try { if (Date.now() - +fs.readFileSync(MARK, 'utf8') < 8 * 60e3 && !process.argv.includes('--force')) { console.log('news images: checked recently'); process.exit(0); } } catch {}
fs.writeFileSync(MARK, String(Date.now()));

const get = async (u, ms = 12000) => {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(u, { headers: { 'user-agent': UA, accept: 'text/html,application/xml;q=0.9,*/*;q=0.8' }, signal: c.signal, redirect: 'follow' });
    if (!r.ok) throw new Error('HTTP ' + r.status); return await r.text(); } finally { clearTimeout(t); }
};
const dec = s => s.replace(/&amp;/g, '&').replace(/&#0?38;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").trim();

// article links: newest items of each feed, plus the Valorant news the other script already collected
const links = new Set();
for (const f of FEEDS) {
  try {
    const x = await get(f);
    [...x.matchAll(/<item>[\s\S]*?<link>([\s\S]*?)<\/link>/g)].slice(0, 12).forEach(m => links.add(dec(m[1].replace(/<!\[CDATA\[|\]\]>/g, ''))));
  } catch (e) { console.log('feed failed', f, e.message); }
}
try { (JSON.parse(fs.readFileSync('data/valorant.json', 'utf8')).news || []).slice(0, 8).forEach(n => n.url && links.add(n.url)); } catch {}

const img = {}, seen = {}, now = Date.now(), todo = [];
for (const l of links) {
  if (old.img[l] !== undefined) { img[l] = old.img[l]; seen[l] = old.seen[l] || now; } else todo.push(l);
}
// new articles: read their share image (a few at a time, at most 30 a run)
const og = h => {
  const m = h.match(/<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)(?::src)?["'][^>]*>/i);
  const c = m && m[0].match(/content=["']([^"']+)["']/i);
  return c ? dec(c[1]) : '';
};
const batch = todo.slice(0, 30);
for (let i = 0; i < batch.length; i += 5) {
  await Promise.all(batch.slice(i, i + 5).map(async l => {
    try { let u = og(await get(l)); if (u && u.startsWith('//')) u = 'https:' + u; img[l] = /^https:\/\//.test(u) ? u : ''; seen[l] = now; }
    catch (e) { console.log('article failed', l, e.message); }
  }));
}
// keep what's been seen in the last 3 days (stories drop out of the feeds, their pictures stay remembered a while)
for (const [l, u] of Object.entries(old.img)) if (!(l in img) && now - (old.seen[l] || 0) < 3 * 864e5) { img[l] = u; seen[l] = old.seen[l]; }

const same = JSON.stringify(Object.keys(img).sort().map(k => [k, img[k]])) === JSON.stringify(Object.keys(old.img).sort().map(k => [k, old.img[k]]));
if (!same || now - old.at > 6 * 36e5) fs.writeFileSync(OUT, JSON.stringify({ at: now, img, seen }));
console.log('news images:', Object.values(img).filter(Boolean).length, 'with a picture of', Object.keys(img).length, '·', batch.length, 'new articles read');
