// Finds a picture for each news story the dashboard shows. RSS feeds (RNZ in particular) carry no images, and a browser
// can't read other sites' pages, so this runs in the GitHub Action. For each new article it reads the picture once:
//  - VLR.gg: the first picture inside the article itself (VLR's share image is the same generic card for every story);
//  - everything else (RNZ, Greater Auckland, Riot's patch notes): the article's share image (og:image).
// It also measures how bright the top and bottom of each picture are, so the dashboard can darken the frosted area
// just enough to keep white text readable on bright photos. Writes data/newsimg.json:
//   { at, img: { articleUrl: { u: imageUrl, b: bottomBrightness 0-1, t: topBrightness 0-1 } }, seen, tr: transport stories,
//     rnz: [{ t, d, l, p: ms, c: feed }] RNZ's stories for the news card }
// Runs at most every 8 minutes, and only rewrites the file when something changed (fewer commits).
import fs from 'node:fs';

const OUT = 'data/newsimg.json';
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';
const FEEDS = ['national', 'world', 'business', 'political', 'ldr'].map(f => `https://www.rnz.co.nz/rss/${f}.xml`)
  .concat(['https://www.greaterauckland.org.nz/feed/']);
// transport news from several places (all of these give a picture, in the feed or on the article page). Stories only
// count if they're about transport; the two transport sites count whole. Only stories with a picture reach the dashboard.
const TFEEDS = [
  ['https://www.greaterauckland.org.nz/feed/', 'Greater Auckland', 1],
  ['https://www.bikeauckland.org.nz/feed/', 'Bike Auckland', 1],
  ['https://www.nzherald.co.nz/arc/outboundfeeds/rss/section/nz/?outputType=xml&_website=nzh', 'NZ Herald'],
  ['https://www.1news.co.nz/arc/outboundfeeds/rss/?outputType=xml', '1News'],
  ['https://www.stuff.co.nz/rss', 'Stuff'],
  ['https://www.rnz.co.nz/rss/national.xml', 'RNZ'], ['https://www.rnz.co.nz/rss/ldr.xml', 'RNZ'], ['https://www.rnz.co.nz/rss/business.xml', 'RNZ'],
];
const TRX = /\b(Auckland Transport|NZTA|Waka Kotahi|KiwiRail|City Rail Link|CRL|light rail|busway|bus lanes?|bus stops?|bus drivers?|bus services?|bus routes?|buses|public transport|commuters?|AT HOP|Motu Move|railway|rail (line|network|link|service)s?|passenger rail|trains\b|train (station|line|service)s?|ferr(y|ies)|cycleways?|cycle lanes?|bike lanes?|motorways?|road tolls?|congestion charg\w*|Interislander|transport minister|transport agency|transport plan)\b/i;
const tItems = [];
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
const dec = s => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&amp;/g, '&').replace(/&#0?38;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").trim();
const abs = (u, base) => { if (!u) return ''; u = dec(u); if (u.startsWith('//')) u = 'https:' + u; try { u = new URL(u, base).href; } catch { return ''; } return /^https:\/\//.test(u) ? u : ''; };

// article links: newest items of each feed, the Valorant news the other script collected, and the current patch notes
const links = new Set(), fromFeed = {}, rnz = [], wd = [];
// RNZ's World feed carries only one or two stories (14 Dec 2026), so Pocket's World section also gets the NZ Herald's world
// stories (`wd`, Pocket only: the iPad's RNZ card never sees them). Photos come from the article's own share image, like the rest.
const WFEEDS = [['https://www.nzherald.co.nz/arc/outboundfeeds/rss/section/world/?outputType=xml&_website=nzh', 'NZ Herald', /^https:\/\/www\.nzherald\.co\.nz\//]];
for (const [f, src, ok] of WFEEDS) {
  try {
    const x = await fetchT(f), its = [...x.matchAll(/<item[^>]*>([\s\S]*?)<\/item>/g)], n0 = wd.length;
    its.slice(0, 15).forEach(m => {
      const g = re => { const r = m[1].match(re); return r ? dec(r[1].replace(/<!\[CDATA\[|\]\]>/g, '')).trim() : ''; };
      const l = g(/<link>([\s\S]*?)<\/link>/), t = g(/<title[^>]*>([\s\S]*?)<\/title>/), d = g(/<description>([\s\S]*?)<\/description>/), p = Date.parse(g(/<pubDate>([\s\S]*?)<\/pubDate>/)) || 0;
      if (!t || !ok.test(l)) return;
      links.add(l); wd.push({ t: t.slice(0, 300), d: d.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').replace(/ ([.,;:!?])/g, '$1').trim().slice(0, 600), l, p, s: src });
    });
    console.log('world feed', src, its.length, 'items,', wd.length - n0, 'stories');
  } catch (e) { console.log('world feed failed', src, e.message); }
}
for (const f of FEEDS) {
  try {
    const x = await fetchT(f), cat = (/rnz\.co\.nz\/rss\/(\w+)\.xml/.exec(f) || [])[1];
    const its = [...x.matchAll(/<item[^>]*>([\s\S]*?)<\/item>/g)], n0 = rnz.length;
    its.slice(0, 15).forEach(m => {
      const lm = m[1].match(/<link>([\s\S]*?)<\/link>/); if (!lm) return;
      const l = dec(lm[1].replace(/<!\[CDATA\[|\]\]>/g, '')); links.add(l);
      // RNZ's own stories for the news card (the iPad used to read these through a third-party service; now they come from here)
      if (cat) { const g = re => { const r = m[1].match(re); return r ? dec(r[1].replace(/<!\[CDATA\[|\]\]>/g, '')).trim() : ''; };
        const t = g(/<title[^>]*>([\s\S]*?)<\/title>/), d = g(/<description>([\s\S]*?)<\/description>/), p = Date.parse(g(/<pubDate>([\s\S]*?)<\/pubDate>/)) || 0;
        if (t && /^https:\/\/(www\.)?rnz\.co\.nz\//.test(l)) rnz.push({ t: t.slice(0, 300), d: d.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').replace(/ ([.,;:!?])/g, '$1').trim().slice(0, 600), l, p, c: cat }); }
      // Greater Auckland's site blocks GitHub's servers (403), but its feed carries the post's pictures:
      // use the feed's own image (media/enclosure, else the first <img> in the post) so the article page is never needed
      const md = m[1].match(/<(?:media:content|media:thumbnail|enclosure)[^>]+url=["']([^"']+)["']/i);
      const im = md ? md[1] : (m[1].match(/<img[^>]+src=["']([^"']+)["']/i) || m[1].match(/&lt;img[^&]+?src=(?:&quot;|["'])([^"&]+)/i) || [])[1];
      const u = im && abs(im, l);
      if (u && !/gravatar|emoji|\/smilies\/|feeds\.feedburner|\.svg(\?|$)/i.test(u)) fromFeed[l] = u;
    });
    if (cat) console.log('rnz feed', cat, its.length, 'items,', rnz.length - n0, 'stories');
  } catch (e) { console.log('feed failed', f, e.message); }
}
for (const [f, src, all] of TFEEDS) {
  try {
    const x = await fetchT(f);
    let n = 0;
    // RSS <item> and Atom <entry> (Stuff publishes Atom)
    for (const m of [...x.matchAll(/<(item|entry)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/g)].slice(0, 40).map(a => [a[0], a[2]])) {
      const g = re => { const r = m[1].match(re); return r ? dec(r[1].replace(/<!\[CDATA\[|\]\]>/g, '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim() : ''; };
      const l = g(/<link>([\s\S]*?)<\/link>/) || ((m[1].match(/<link[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)["']/) || m[1].match(/<link[^>]*href=["']([^"']+)["']/) || [])[1] ? dec((m[1].match(/<link[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)["']/) || m[1].match(/<link[^>]*href=["']([^"']+)["']/))[1]) : '');
      const t = g(/<title[^>]*>([\s\S]*?)<\/title>/), d = g(/<description>([\s\S]*?)<\/description>/) || g(/<summary[^>]*>([\s\S]*?)<\/summary>/) || g(/<content[^>]*>([\s\S]*?)<\/content>/);
      const p = Date.parse(g(/<pubDate>([\s\S]*?)<\/pubDate>/) || g(/<published>([\s\S]*?)<\/published>/) || g(/<updated>([\s\S]*?)<\/updated>/)) || 0;
      if (!l || !t || (p && Date.now() - p > 7 * 864e5)) continue;
      if (!all && !TRX.test(t + ' ' + d)) continue;
      const md = m[1].match(/<(?:media:content|media:thumbnail|enclosure)[^>]+url=["']([^"']+)["']/i);
      const im = md ? md[1] : (m[1].match(/<img[^>]+src=["']([^"']+)["']/i) || m[1].match(/&lt;img[^&]+?src=(?:&quot;|["'])([^"&]+)/i) || [])[1];
      const u = im && abs(im, l);
      if (u && !/gravatar|emoji|\/smilies\/|feeds\.feedburner|\.svg(\?|$)/i.test(u)) fromFeed[l] = u;
      links.add(l); tItems.push({ t, d: d.slice(0, 300), l, src, ts: p }); n++;
    }
    const cnt = (x.match(/<(?:item|entry)[\s>]/g) || []).length;
    console.log('transport:', src, n, 'stories of', cnt, 'in the feed', cnt ? '' : '(no items: ' + x.slice(0, 80).replace(/\s+/g, ' ') + ')');
  } catch (e) { console.log('transport feed failed', src, e.message); }
}
// (after both feed loops, so it wins over the feed's picture)
// Greater Auckland: each post's header picture (WordPress's featured image), not the first picture in the post, which is often
// a diagram or a map (owner, 19 Dec 2026). Its pages refuse GitHub's servers, so this asks the site's own post list; if that is
// refused too, the feed's picture stays.
try {
  const ga = JSON.parse(await fetchT('https://www.greaterauckland.org.nz/wp-json/wp/v2/posts?per_page=30&_fields=link,jetpack_featured_media_url,yoast_head_json.og_image'));
  let n = 0;
  for (const x of Array.isArray(ga) ? ga : []) {
    const l = typeof x.link === 'string' ? x.link : '', og = x.yoast_head_json && Array.isArray(x.yoast_head_json.og_image) && x.yoast_head_json.og_image[0] && x.yoast_head_json.og_image[0].url;
    const u = abs(x.jetpack_featured_media_url || og || '', l);
    if (l && u && !/\.svg(\?|$)/i.test(u)) { fromFeed[l] = u; fromFeed[l.replace(/\/$/, '')] = u; n++; }
  }
  console.log('greater auckland header images', n);
} catch (e) { console.log('greater auckland header images failed', e.message, '(feed pictures kept)'); }
try {
  const v = JSON.parse(fs.readFileSync('data/valorant.json', 'utf8'));
  (v.news || []).slice(0, 10).forEach(n => n.url && links.add(n.url));
  if (v.patch && v.patch.url) links.add(v.patch.url);
} catch {}

const pick = (h, url) => {
  if (/vlr\.gg/.test(url)) {   // first real picture inside the article body (not VLR's logo, flags or avatars)
    const i = h.search(/class="[^"]*article-body/);
    if (i < 0) return '';
    const out = [];
    for (const m of h.slice(i, i + 120000).matchAll(/<img[^>]+?(?:data-src|src)=["']([^"']+)["'][^>]*>/gi)) {
      const u = abs(m[1], url), w = +(m[0].match(/width=["']?(\d+)/i) || [])[1] || 0;
      if (u && !/\/img\/(vlr|base|icons?)\/|flags?\/|avatar|emoji|\.svg(\?|$)/i.test(u) && !(w && w < 300) && !out.includes(u)) out.push(u);
    }
    return out;   // candidates, checked for real size below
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
// VLR articles often open with team logos: take the first candidate that is a real picture (at least 500px wide, not square-ish small)
const bigEnough = async u => { if (!sharp) return true; try { const m = await sharp(await fetchT(u, 15000, true)).metadata(); console.log('  candidate', u, (m.width || 0) + 'x' + (m.height || 0)); return (m.width || 0) >= 500 && (m.width || 0) / (m.height || 1) > 1.1; } catch (e) { console.log('  candidate failed', u, e.message); return false; } };
const choose = async c => { if (!Array.isArray(c)) return c; for (const u of c.slice(0, 5)) if (await bigEnough(u)) return u; return ''; };
const img = {}, seen = {}, now = Date.now(), todo = [];
for (const l of links) {
  const o = old.img[l] !== undefined ? norm(old.img[l]) : null;
  // re-read: never seen, VLR's generic card from the old version, or a picture that was never measured
  if (fromFeed[l] && (!o || o.u !== fromFeed[l])) { img[l] = { u: fromFeed[l], ...(await measure(fromFeed[l])), f: 1 }; seen[l] = now; continue; }
  if (!o || (/vlr\.gg/.test(l) && o.v !== 3) || (o.u && o.b === undefined && sharp && !o.f)) todo.push(l);
  else { img[l] = o; seen[l] = old.seen[l] || now; }
}
const batch = todo.slice(0, 40);
for (let i = 0; i < batch.length; i += 5) {
  await Promise.all(batch.slice(i, i + 5).map(async l => {
    try { const u = await choose(pick(await fetchT(l), l)); img[l] = { u, ...(await measure(u)), ...(/vlr\.gg/.test(l) ? { v: 3 } : {}) }; seen[l] = now; if (/vlr\.gg/.test(l)) console.log('vlr picture', l.split('/')[3], u || '(none)'); }
    catch (e) { console.log('article failed', l, e.message); const o = old.img[l]; if (o !== undefined) { img[l] = norm(o); seen[l] = old.seen[l] || now; } }
  }));
}
// keep what's been seen in the last 3 days
for (const [l, u] of Object.entries(old.img)) if (!(l in img) && now - (old.seen[l] || 0) < 3 * 864e5) { img[l] = norm(u); seen[l] = old.seen[l]; }

// transport stories that have a picture, newest first, one per headline
const tSeen = new Set(), tr = tItems.filter(x => img[x.l] && img[x.l].u).sort((a, b) => b.ts - a.ts)
  .filter(x => { const k = x.t.toLowerCase().slice(0, 60); if (tSeen.has(k)) return false; tSeen.add(k); return true; }).slice(0, 10);
console.log('transport with pictures:', tr.length, 'of', tItems.length, tr.map(x => x.src).join(', '));
const key = o => JSON.stringify(Object.keys(o).sort().map(k => [k, norm(o[k])]));
// RNZ stories: if every feed failed this time, keep the last good list rather than emptying the news card
const rnzOut = rnz.length ? rnz : (old.rnz || []);
const wdOut = wd.length ? wd : (old.wd || []);
console.log('rnz stories:', rnz.length);
if (key(img) !== key(old.img) || JSON.stringify(tr) !== JSON.stringify(old.tr || []) || JSON.stringify(rnzOut) !== JSON.stringify(old.rnz || []) || JSON.stringify(wdOut) !== JSON.stringify(old.wd || []) || now - old.at > 6 * 36e5) fs.writeFileSync(OUT, JSON.stringify({ at: now, img, seen, tr, rnz: rnzOut, wd: wdOut }));
console.log('news images:', Object.values(img).filter(v => v.u).length, 'with a picture of', Object.keys(img).length, '·', batch.length, 'articles read');
