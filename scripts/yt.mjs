// New videos for the dashboard's smart stack. Reads the channels in data/yt-channels.json (handles like "@atrioc"),
// finds each channel's ID and picture once, reads its public upload feed, skips Shorts, measures each new thumbnail's
// colour (so the card can take it on) and writes data/yt.json: { at, ch: {handle: {id, av, n}}, v: [{id, t, ch, av, ts, th, c}] }.
// Runs at most every 15 minutes and only rewrites the file when something changed.
import fs from 'node:fs';

const OUT = 'data/yt.json', MARK = process.env.YT_MARK || '/tmp/yt.last';
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';
try { const [at, bad] = fs.readFileSync(MARK, 'utf8').split(' '); if (Date.now() - +at < 15 * 60e3 && !process.argv.includes('--force')) { console.log('videos: checked recently' + (bad ? ', it failed' : '')); process.exit(bad ? 1 : 0); } } catch {}   // a failure stands until a pass works
fs.writeFileSync(MARK, String(Date.now()));
let sharp = null; try { sharp = (await import('sharp')).default; } catch {}

let chans = ['@atrioc'];
try { const j = JSON.parse(fs.readFileSync('data/yt-channels.json', 'utf8')); if (Array.isArray(j) && j.length) chans = j; } catch {}
// an entry is a handle ("@atrioc", the main group) or { h: handle, g: group } (e.g. "transit"); each group gets its own card
// a pasted link works too (owner, 19 Dec 2026: adds channels by hand on GitHub): youtube.com/@name, /channel/UC…, /c/name or /user/name
const norm = h => { h = String(h || '').trim(); const m = h.match(/youtube\.com\/(?:(@[\w.-]+)|channel\/(UC[\w-]{22})|(?:c|user)\/([\w.-]+))/i);
  return m ? (m[1] || m[2] || '@' + m[3]) : h; };
const GRP = {}; chans = chans.map(x => { const h = norm(typeof x === 'string' ? x : x && x.h); if (h) GRP[h] = (x && x.g) || 'main'; return h; });
let old = { ch: {}, v: [] };
try { old = { ...old, ...JSON.parse(fs.readFileSync(OUT, 'utf8')) }; } catch {}

const get = async (u, opt = {}) => {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 15000);
  try { return await fetch(u, { headers: { 'user-agent': UA, 'accept-language': 'en-NZ,en;q=0.9', cookie: 'CONSENT=YES+1' }, signal: c.signal, ...opt }); } finally { clearTimeout(t); }
};
const dec = s => String(s || '').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');

const ch = {};
for (const h of chans) {
  const key = h.trim(); if (!key) continue;
  let info = old.ch[key];
  if (!info || !info.id) {
    try {
      const page = await (await get(/^UC[\w-]{22}$/.test(key) ? 'https://www.youtube.com/channel/' + key : 'https://www.youtube.com/' + (key.startsWith('@') ? key : '@' + key))).text();
      const id = (page.match(/"(?:channelId|externalId)":"(UC[\w-]{22})"/) || page.match(/channel\/(UC[\w-]{22})/) || [])[1];
      const av = dec((page.match(/<meta property="og:image" content="([^"]+)"/) || [])[1] || '');
      const n = dec((page.match(/<meta property="og:title" content="([^"]+)"/) || [])[1] || key);
      if (id) info = { id, av, n }; else console.log('videos: no channel id for', key);
    } catch (e) { console.log('videos: channel page failed', key, e.message); }
  }
  if (info) ch[key] = info;
}

const known = new Map(old.v.map(v => [v.id, v])), out = []; let answered = 0;   // channels whose feed answered at all (an empty feed is an answer)
for (const [key, info] of Object.entries(ch)) {
  try {
    // the long-form uploads playlist (UULF…) leaves Shorts out; the plain channel feed is the fallback. Both are sometimes
    // refused for a while, so each is tried and the reason is logged
    let x = '', heard = 0;
    for (const u of ['https://www.youtube.com/feeds/videos.xml?playlist_id=UULF' + info.id.slice(2), 'https://www.youtube.com/feeds/videos.xml?channel_id=' + info.id]) {
      const r = await get(u); const t = r.ok ? await r.text() : ''; if (r.ok) heard = 1;
      if (t.includes('<entry>')) { x = t; break; }
      console.log('videos: feed', r.status, u.includes('playlist') ? '(long-form)' : '(channel)', t ? 'had no entries' : '');
    }
    answered += heard;
    // YouTube sometimes refuses a feed for a while (503). Keep the videos already known for this channel instead of
    // dropping them (14 Dec 2026: the list drained to none and the iPad fell back to a days-old copy)
    if (!x) { const k = old.v.filter(v => v.ch === info.n && Date.now() - v.ts <= 7 * 864e5); out.push(...k); console.log('videos: kept', k.length, 'known from', info.n); continue; }
    for (const m of [...x.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].slice(0, 5)) {
      const e = m[1], id = (e.match(/<yt:videoId>([^<]+)/) || [])[1]; if (!id) continue;
      const ts = Date.parse((e.match(/<published>([^<]+)/) || [])[1] || ''); if (!ts || Date.now() - ts > 7 * 864e5) continue;
      if (known.has(id)) { out.push({ ...known.get(id), ch: info.n, av: info.av, g: GRP[key] || 'main' }); continue; }
      // Shorts answer on /shorts/<id>; normal videos redirect away from it
      try { const r = await get('https://www.youtube.com/shorts/' + id, { redirect: 'manual' }); if (r.status === 200) { console.log('videos: skipping short', id); continue; } } catch {}
      let th = 'https://i.ytimg.com/vi/' + id + '/maxresdefault.jpg', c = null;
      try {
        let r = await get(th); if (!r.ok) { th = 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg'; r = await get(th); }
        if (sharp && r.ok) { const { data } = await sharp(Buffer.from(await r.arrayBuffer())).resize(8, 5, { fit: 'cover' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
          // the most colourful of the 40 cells, blended with the average, so the card has a clear but not garish colour
          let best = null, bs = -1, S = [0, 0, 0];
          for (let i = 0; i < data.length; i += 3) { const p = [data[i], data[i + 1], data[i + 2]], mx = Math.max(...p), mn = Math.min(...p), sat = mx ? (mx - mn) / mx : 0, sc = sat * (mx > 50 ? 1 : .2); S[0] += p[0]; S[1] += p[1]; S[2] += p[2]; if (sc > bs) { bs = sc; best = p; } }
          const n = data.length / 3, avg = S.map(v => v / n); c = (bs > .25 ? best.map((v, i) => v * .6 + avg[i] * .4) : avg).map(Math.round); }
      } catch (er) { console.log('videos: thumbnail failed', id, er.message); }
      out.push({ id, t: dec((e.match(/<title>([^<]*)/) || [])[1]), ch: info.n, av: info.av, ts, th, g: GRP[key] || 'main', ...(c ? { c } : {}) });
      console.log('videos: new', info.n, '·', id);
    }
  } catch (e) { const k = old.v.filter(v => v.ch === info.n && Date.now() - v.ts <= 7 * 864e5 && !out.some(o => o.id === v.id)); out.push(...k); console.log('videos: feed failed', key, e.message, '· kept', k.length); }
}
out.sort((a, b) => b.ts - a.ts);
// the newest 8 of each group, so the daily clips never push the weekly transit videos out
const per = {}, kept = out.filter(v => (per[v.g] = (per[v.g] || 0) + 1) <= 8);
const res = { at: Date.now(), ch, v: kept };
const same = JSON.stringify({ ch: old.ch, v: old.v }) === JSON.stringify({ ch: res.ch, v: res.v });
if (!same || Date.now() - (old.at || 0) > 6 * 36e5) fs.writeFileSync(OUT, JSON.stringify(res));
console.log('videos:', res.v.length, 'recent from', Object.keys(ch).length, 'channel(s)');
// "ok" has to mean there was an answer, not that this file ran to its end: with every channel refused the list would drain to nothing in a week
// and nobody would be told (the same fault hid three days without news). A single refused channel is normal and stays quiet
if (Object.keys(ch).length && !answered) { console.log('videos: no channel answered'); fs.writeFileSync(MARK, Date.now() + ' failed'); process.exit(1); }
