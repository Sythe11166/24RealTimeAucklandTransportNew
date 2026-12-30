// Fetches VCT live + upcoming matches from vlr.gg and writes data/valorant.json.
// Runs inside a GitHub Action every 5 minutes (and repeats every ~100s while a match is live). No keys, no proxies.
import { vlrTs, fromNY, agrees } from './vlrtime.mjs';
import fs from 'node:fs';
import * as cheerio from 'cheerio';

const BASE = 'https://www.vlr.gg';
const UA = 'Mozilla/5.0 (compatible; PersonalDashboard/1.0)';
const VCT = /vct|champions tour|kickoff|valorant champions|masters/i;
const FILE = 'data/valorant.json';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const get = async p => {
  const r = await fetch(BASE + p, { headers: { 'user-agent': UA, 'accept-language': 'en' } });
  if (!r.ok) throw new Error(p + ' -> HTTP ' + r.status);
  return r.text();
};
const txt = el => el.text().replace(/\s+/g, ' ').trim();
const isTbd = n => !n || /^tbd$/i.test(n);

// "1w 2d", "1d 4h", "5h 46m", "35m", "2mo" -> milliseconds (vlr shows weeks once a match is 7+ days away)
function dur(s) {
  const w = /(\d+)\s*w/.exec(s), mo = /(\d+)\s*mo/.exec(s), d = /(\d+)\s*d/.exec(s), h = /(\d+)\s*h/.exec(s), m = /(\d+)\s*m(?!o)/.exec(s);
  if (!w && !mo && !d && !h && !m) return null;
  return ((mo ? +mo[1] * 30 : 0) * 1440 + (w ? +w[1] : 0) * 10080 + (d ? +d[1] : 0) * 1440 + (h ? +h[1] : 0) * 60 + (m ? +m[1] : 0)) * 60000;
}
const agoMs = s => dur(s || '');
function etaMs(s) { return !s || /ago/i.test(s) ? null : dur(s); }

let old = {};
try { old = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch {}
// teams you follow (glanceos.json "valorant.follow": { name: VLR team path }): their logo, rank and last results are kept even
// when they have no match in the lists (owner, 16 Dec 2026: the Sentinels page vanished in the off-season)
const FOLLOW = (() => { try { const f = JSON.parse(fs.readFileSync(new URL('../glanceos.json', import.meta.url), 'utf8')).valorant?.follow || {};
  return Object.fromEntries(Object.entries(f).filter(([n, p]) => typeof n === 'string' && /^\/team\/\d+\/[\w-]+$/.test(p))); } catch { return {}; } })();
const oldTs = Object.fromEntries([...(old.live || []), ...(old.upcoming || []), ...(old.results || [])].map(m => [m.id, m.ts]));

function parse(html, past) {
  const $ = cheerio.load(html);
  if (!$('a.match-item').length) throw new Error('No matches found on vlr.gg (page layout changed or request blocked)');
  const out = [];
  $('a.match-item').each((_, a) => {
    const el = $(a), href = el.attr('href') || '';
    const names = el.find('.match-item-vs-team-name').map((_, n) => txt($(n))).get();
    const scores = el.find('.match-item-vs-team-score').map((_, n) => txt($(n))).get();
    const series = txt(el.find('.match-item-event-series').first());
    const evEl = el.find('.match-item-event').first().clone();
    evEl.find('.match-item-event-series').remove();
    const ev = txt(evEl);
    const etaTxt = txt(el.find('.match-item-eta').first());
    const live = !past && /live/i.test(etaTxt);
    const id = (href.match(/^\/(\d+)/) || [])[1] || href;
    const utc = el.find('[data-utc-ts]').first().attr('data-utc-ts');
    let ts = utc ? vlrTs(utc) : NaN, cz = 0;
    if (isNaN(ts)) {
      if (past) { const e = agoMs(etaTxt); ts = e != null ? Math.round((Date.now() - e) / 3e5) * 3e5 : (oldTs[id] || null); }
      else { const e = etaMs(etaTxt); ts = e != null ? Math.round((Date.now() + e) / 3e5) * 3e5 : (oldTs[id] || null); cz = 1; }
    }
    if (names.length < 2) return;
    // every match is kept; v marks VCT ones (the dashboard shows only those unless Settings → Valorant → Matches is set to All)
    out.push({ id, a: names[0], b: names[1], sa: scores[0] || '0', sb: scores[1] || '0', ev, ph: series, ts, live, url: BASE + href, v: VCT.test(ev + ' ' + href) ? 1 : 0, ...(cz && !live ? { cz, et: etaTxt } : {}) });
  });
  return out;
}
const listAll = parse(await get('/matches'), false);
let pastAll = [];
try { await sleep(1200); pastAll = parse(await get('/matches/results'), true); }
catch (e) { console.log('results skipped:', e.message); pastAll = [...(old.results || []), ...(old.xr || [])].map(m => ({ ...m, v: (old.xr || []).includes(m) ? 0 : 1 })); }
// vlr's list only counts down ("1w 0d", "2d 4h"), which can be an hour or most of a day out. So the exact start time is read from the match
// page, a few per run, then remembered in the JSON (tp: 2) and used until the match starts. If the list's countdown stops agreeing, the match
// was moved and its page is read again, at most once an hour (tr = when it was last read). Times saved before 30 Dec 2026 (tp: 1) were New
// York's clock read as UTC: they are put right here instead of being fetched again.
const oldTp = {};
for (const m of [...(old.fu || []), ...(old.xu || []), ...(old.upcoming || [])]) if (m.tp && m.ts) oldTp[m.id] = { ts: m.tp === 2 ? m.ts : fromNY(m.ts), tr: m.tr || 0 };
{ let n = 0; const now = Date.now(), known = m => !isTbd(m.a) && !isTbd(m.b), by = (x, y) => x.ts - y.ts;
  const want = listAll.filter(m => m.cz && known(m)).sort(by), other = new Set(want.filter(m => !m.v).slice(0, 10));   // every VCT match, and the ten others the page can show
  for (const m of want.filter(m => m.v || other.has(m))) {
    const o = oldTp[m.id], eta = etaMs(m.et), fits = o && agrees(o.ts, eta, m.et, now);
    if (o && (fits || now - o.tr < 36e5)) { m.ts = o.ts; m.tp = 2; if (o.tr) m.tr = o.tr; continue; }
    if (n >= 3) continue;
    n++;
    try {
      await sleep(1000);
      const $m = cheerio.load(await get(m.url.replace(BASE, '')));
      const u = $m('.match-header-date [data-utc-ts]').first().attr('data-utc-ts') || $m('[data-utc-ts]').first().attr('data-utc-ts');
      const t = vlrTs(u);
      if (!isNaN(t)) { m.ts = t; m.tp = 2; m.tr = now; if (!agrees(t, eta, m.et, now)) console.log('start time and countdown disagree:', m.a, 'vs', m.b, new Date(t).toISOString(), m.et); }
      console.log('start time from match page:', m.a, 'vs', m.b, u || 'none', isNaN(t) ? '' : '= ' + new Date(t).toISOString());
    } catch (e) { console.log('start time skipped:', m.url, e.message); }
  }
  listAll.forEach(m => { delete m.cz; delete m.et; });
}
const strip = ({ live, v, ...m }) => m;
const list = listAll.filter(m => m.v), pastList = pastAll.filter(m => m.v);
// other (non-VCT) matches: shown when the dashboard asks for All; live ones get full detail, upcoming and results stay light
const xl = listAll.filter(m => !m.v && m.live).slice(0, 4).map(strip);
const xu = listAll.filter(m => !m.v && !m.live && m.ts && m.ts > Date.now() - 2 * 6e4 && !isTbd(m.a) && !isTbd(m.b)).sort((x, y) => x.ts - y.ts).slice(0, 10).map(strip);
const xr = pastAll.filter(m => !m.v && !isTbd(m.a) && !isTbd(m.b) && m.sa !== '' && m.sb !== '').slice(0, 8).map(strip);
// a non-VCT result keeps the map, Bo and veto it had while live (or in the last run's results), so a finished Bo1 still says "Summit · Bo1" and its rounds
{ const was = Object.fromEntries([...(old.xl || []), ...(old.xr || [])].map(m => [m.id, m]));
  for (const m of xr) { const o = was[m.id]; if (!o) continue; for (const k of ['bo', 'vt']) if (o[k] !== undefined && m[k] === undefined) m[k] = o[k];
    // only maps that really finished (13 with the loser on 11 or less, or overtime won by 2), and only when they add up to
    // the series score: the last live snapshot is often a few rounds short of the end (15 Dec 2026: "Bind 13-12", "Abyss 12-12")
    if (o.mp && o.mp.length) { const fin = x => x.a != null && x.n && x.n !== 'TBD' && (Math.max(x.a, x.b) === 13 && Math.min(x.a, x.b) <= 11 || Math.max(x.a, x.b) > 13 && Math.abs(x.a - x.b) === 2);
      const mp = o.mp.filter(fin).map(x => ({ n: x.n, a: x.a, b: x.b, st: 'd' })), wa = mp.filter(x => x.a > x.b).length, wb = mp.length - wa, sa = +m.sa, sb = +m.sb;
      if (mp.length && (wa === sa && wb === sb || mp.length === 1 && sa >= 13 && sa === mp[0].a && sb === mp[0].b)) m.mp = mp;
      else if (Math.max(sa, sb) >= 13 && o.mp.length === 1 && o.mp[0].n && o.mp[0].n !== 'TBD') m.mp = [{ n: o.mp[0].n, a: sa, b: sb, st: 'd' }]; // a Bo1: its header score is the map's final rounds
      else delete m.mp; } } }
console.log('other matches:', xl.length, 'live,', xu.length, 'upcoming,', xr.length, 'results');

const live = list.filter(m => m.live).slice(0, 8).map(({ live, v, ...m }) => ({ ...m, ts: m.ts || oldTs[m.id] || null }));
const upcoming = list.filter(m => !m.live && m.ts && m.ts > Date.now() - 2 * 6e4 && !isTbd(m.a) && !isTbd(m.b))
  .sort((x, y) => x.ts - y.ts).slice(0, 12).map(({ live, v, ...m }) => m);

const results = pastList.filter(m => !isTbd(m.a) && !isTbd(m.b) && m.sa !== '' && m.sb !== '').slice(0, 9).map(({ live, v, ...m }) => m);


// ---- per-map scores + live player K/D from a match page (all defensive: any miss just means "no detail") ----
const num = s => { const n = parseInt(String(s).replace(/[^\d]/g, ''), 10); return isNaN(n) ? null : n; };
const mapDone = m => m.a != null && m.b != null && Math.max(m.a, m.b) >= 13 && Math.abs(m.a - m.b) >= 2;
const abs = x => !x ? '' : x.startsWith('//') ? 'https:' + x : x.startsWith('/') ? BASE + x : x;
async function fetchMatch(path, live, sa, sb) {
  const $ = cheerio.load(await get(path));
  const evl = abs($('.match-header-event img').first().attr('src') || '');
  const evu = $('.match-header-event').first().attr('href') || $('a.match-header-event').first().attr('href') || '';
  const bo = (/\bbo\s?(\d)\b/i.exec(txt($('.match-header-vs-note'))) || [])[1] || '';
  // map veto, e.g. "Fnatic ban Lotus; NAVI ban Haven; Fnatic pick Ascent; ...; Bind remains"  ->  [['x','Fnatic','Lotus'],['p',..],['d','','Bind']]
  const notes = $('.match-header-note').map((_, e) => txt($(e))).get().join('; ');
  const vt = [];
  for (const part of notes.split(/;|\|/).map(x => x.trim()).filter(Boolean)) {
    let r = /^(.+?)\s+(ban|pick)\s+(.+)$/i.exec(part);
    if (r) { vt.push([r[2].toLowerCase() === 'ban' ? 'x' : 'p', r[1], r[3]]); continue; }
    r = /^(.+?)\s+remains?$/i.exec(part);
    if (r) vt.push(['d', '', r[1]]);
  }
  // head to head, from the first team's point of view
  let hw = 0, hl = 0;
  $('.match-h2h-matches a').each((_, a) => {
    const rf = num(txt($(a).find('.rf').first())), ra = num(txt($(a).find('.ra').first()));
    if (rf != null && ra != null && rf !== ra) rf > ra ? hw++ : hl++;
  });
  const fsm = /(\d+)\s*:\s*(\d+)/.exec(txt($('.match-header-vs-score').first()));
  const tid = $('.match-header-link').map((_, l) => (/^\/team\/\d+\/[^/?#]+/.exec($(l).attr('href') || '') || [''])[0]).get();
  const common = { evl, evu, bo, ...(tid.length === 2 && tid[0] && tid[1] ? { tid } : {}), ...(fsm ? { fsc: [fsm[1], fsm[2]] } : {}), ...(vt.length ? { vt } : {}), ...(hw + hl ? { h2h: { a: hw, b: hl } } : {}) };
  const games = [];
  $('.vm-stats-gamesnav-item').each((_, e) => {
    const id = $(e).attr('data-game-id');
    if (!id || id === 'all') return;
    const g = $('.vm-stats-game[data-game-id="' + id + '"]').first();
    const sc = g.find('.vm-stats-game-header .score').map((_, x) => num(txt($(x)))).get();
    let n = txt($(e)).replace(/^\d+\s*/, '');
    n = (/[A-Za-z][A-Za-z ]*[A-Za-z]/.exec(n) || [''])[0].trim();
    if (!n) n = (/[A-Za-z][A-Za-z ]*[A-Za-z]/.exec(txt(g.find('.vm-stats-game-header .map span').first())) || [''])[0].trim();
    games.push({ g, n, a: sc.length > 1 ? sc[0] : null, b: sc.length > 1 ? sc[1] : null });
  });
  // Bo1: vlr draws no map tabs when there is only one map, so take the map's own stats block (never the "all" one)
  if (!games.length) $('.vm-stats-game').each((_, el) => {
    const g = $(el), id = g.attr('data-game-id');
    if (!id || id === 'all') return;
    const sc = g.find('.vm-stats-game-header .score').map((_, x) => num(txt($(x)))).get();
    const dz = vt.find(v => v[0] === 'd');
    const n = (/[A-Za-z][A-Za-z ]*[A-Za-z]/.exec(txt(g.find('.vm-stats-game-header .map span').first())) || [''])[0].trim() || (dz ? dz[2] : '');
    games.push({ g, n, a: sc.length > 1 ? sc[0] : null, b: sc.length > 1 ? sc[1] : null });
  });
  // players: names always (from any stat table), K/D only when vlr is publishing numbers for the map being played right now
  // vlr's current markup: .ovw-table blocks (one per team) of .ovw-row players; stat cells stay blank until a map finishes
  const rowsNew = g => {
    const rows = [], val = c => { let n = parseInt(txt(c.find('.mod-both').first()).replace(/[^\d]/g, ''), 10); if (isNaN(n)) n = parseInt((/\d+/.exec(txt(c)) || [''])[0], 10); return isNaN(n) ? null : n; };
    g.find('.ovw-table').each((_, tb) => {
      $(tb).find('.ovw-row').not('.mod-head').each((_, tr) => {
        const t = $(tr), nm = txt(t.find('.ovw-player-name').first());
        const ag = (/agents\/([a-z0-9]+)\.(?:png|webp)/i.exec(t.find('.ovw-agents img').first().attr('src') || '') || [])[1];
        let k = val(t.find('.ovw-kda-stat[data-col="kills"]').first()), d = val(t.find('.ovw-kda-stat[data-col="deaths"]').first()), as = val(t.find('.ovw-kda-stat[data-col="assists"]').first());
        if (k == null || d == null) { const m3 = /(\d+)\s*\/\s*(\d+)\s*\/\s*(\d+)/.exec(txt(t.find('.mod-kda').first())); if (m3) { k = +m3[1]; d = +m3[2]; as = +m3[3]; } }
        const st = col => { const c = t.find('.ovw-cell[data-col="' + col + '"]').first(); if (!c.length) return null; const v = parseFloat(txt(c.find('.mod-both').first()).replace(/[^\d.\-]/g, '')); return isNaN(v) ? null : v; };
        const x = { r: st('rating2'), acs: st('acs'), kast: st('kast'), adr: st('adr'), hs: st('hsp'), fk: st('fb'), fd: st('fd') };
        for (const key of Object.keys(x)) if (x[key] == null) delete x[key];
        if (nm) rows.push({ n: nm, k, d, ...(as != null ? { a: as } : {}), ag: ag || '', ...x, tg: txt(t.find('.ovw-player-tag').first()) });
      });
    });
    return rows;
  };
  const rowsOf = g => {
    const nr = rowsNew(g);
    if (nr.length) return nr;
    const rows = [];
    g.find('table.wf-table-inset tbody tr').each((_, tr) => {
      const t = $(tr), tds = t.find('td');
      const nm = txt(t.find('.mod-player .text-of').first()) || txt(t.find('.mod-player').first()).split(' ')[0];
      const val = (cls, idx) => {
        let c = t.find('td.' + cls).first();
        if (!c.length) c = tds.eq(idx);
        const b = c.find('.mod-both').first(), sp = c.find('span').first();
        return num((/-?\d+/.exec(txt(b.length ? b : sp.length ? sp : c)) || [])[0]);
      };
      const ag = (/agents\/([a-z0-9]+)\.png/i.exec(t.find('td.mod-agents img, img[src*="/agents/"]').first().attr('src') || '') || [])[1];
      if (nm) rows.push({ n: nm, k: val('mod-vlr-kills', 4), d: val('mod-vlr-deaths', 5), ag: ag || '' });
    });
    return rows;
  };
  const rdOf = g => {   // round by round: who won it and how (e elimination, b spike detonated, d defused, t time)
    const rd = [];
    g.find('.vlr-rounds-row-col').each((_, c) => {
      const sq = $(c).find('.rnd-sq').toArray();
      if (sq.length < 2) return;
      const w = sq.findIndex(x => $(x).hasClass('mod-win') || $(x).find('img').length);
      if (w < 0) return;
      const src = $(sq[w]).find('img').attr('src') || '';
      const sd = $(sq[w]).hasClass('mod-t') ? 't' : $(sq[w]).hasClass('mod-ct') ? 'c' : '';
      rd.push([w ? 'b' : 'a', /defuse/i.test(src) ? 'd' : /boom|spike|detonat/i.test(src) ? 'b' : /time/i.test(src) ? 't' : 'e', ...(sd ? [sd] : [])]);
    });
    return rd;
  };
  const started = m => m.a != null && m.b != null && m.a + m.b > 0;
  if (!live) {
    const pm = games.filter(m => m.n && started(m));
    // post-match summary: every played map with both rosters (agent, K/D) and the round-by-round result (overtime included)
    let tgs = null;
    const sm = pm.map(m => {
      const o = { n: m.n, a: m.a, b: m.b }, r = rowsOf(m.g);
      if (r.length >= 10) { const top = x => x.slice().sort((p, q) => (q.k ?? -1) - (p.k ?? -1) || (p.d ?? 0) - (q.d ?? 0)); o.pa = top(r.slice(0, 5)).map(({ tg, ...x }) => x); o.pb = top(r.slice(5, 10)).map(({ tg, ...x }) => x); if (!tgs && r[0].tg) tgs = [r[0].tg, r[5].tg]; }
      const rd = rdOf(m.g); if (rd.length) o.rd = rd;
      return o;
    });
    const withKd = sm.filter(x => x.pa && x.pa.some(p => p.k != null && p.a != null)).length;
    console.log('summary', path.split('/')[1], 'maps', sm.length, '| with K/D:', withKd, '| with rounds:', sm.filter(x => x.rd).length, '| sample:', sm[0] && sm[0].pa ? JSON.stringify(sm[0].pa[0]) : 'none');
    return { mp: pm.map(m => ({ n: m.n, a: m.a, b: m.b })), sm, ...(tgs ? { tg: tgs } : {}), ...common };
  }

  // live: every map of the series. d = played, l = being played (or about to start), n = still to come
  const need = Math.ceil((+bo || games.length) / 2);
  let li = games.findIndex(m => !mapDone(m));
  // a series score that reaches "need" means the series is over, except in a Bo1: there vlr's header reads 1-0 while the only map is
  // still being played (LOUD v ENVY, 13 Dec 2026, logged "live# -1 | rounds: 0"), so a Bo1 is over only when its map is (mapDone)
  if (+bo !== 1 && (+sa >= need || +sb >= need)) li = -1;
  const mp = games.map((m, i) => {
    const st = li === -1 || i < li ? 'd' : i === li ? 'l' : 'n';
    return st === 'n' ? { n: m.n || 'TBD', st } : { n: m.n || 'TBD', a: m.a ?? 0, b: m.b ?? 0, st };
  });

  let rows = li >= 0 ? rowsOf(games[li].g) : [];
  const liveRows = rows.length >= 10;
  const kd = liveRows && rows.every(r => r.k != null && r.d != null) && rows.some(r => r.k || r.d);
  for (let i = games.length - 1; i >= 0 && rows.length < 10; i--) rows = rowsOf(games[i].g);
  if (rows.length < 10) rows = rowsOf($('.vm-stats-game[data-game-id="all"]').first());
  const rd = li >= 0 ? rdOf(games[li].g) : [];
  const smLive = games.filter((m, i) => m.n && (li === -1 || i < li) && started(m)).map(m => {
    const o = { n: m.n, a: m.a, b: m.b }, r = rowsOf(m.g);
    if (r.length >= 10) { o.pa = r.slice(0, 5).map(({ tg, ...x }) => x); o.pb = r.slice(5, 10).map(({ tg, ...x }) => x); }
    const q = rdOf(m.g); if (q.length) o.rd = q; return o; });
  console.log('live detail', path.split('/')[1], 'bo' + bo, 'maps', games.length, 'live#', li, 'player rows:', rows.length, kd ? '-> live K/D' : rows.length >= 10 ? '-> names only (no live K/D on vlr)' : '-> no players', '| rounds:', rd.length, '| veto:', vt.length, '| h2h:', hw + '-' + hl);
  const out = { mp, ...common, ...(smLive.length ? { sm: smLive } : {}) };
  if (rows.length >= 10) {
    const top = r => r.slice().sort((x, y) => y.k - x.k || x.d - y.d);
    const cut = r => r.map(({ n, ag }) => ({ n, ag: liveRows ? ag : '' }));
    out.pl = kd ? { a: top(rows.slice(0, 5)).map(({ tg, ...x }) => x), b: top(rows.slice(5, 10)).map(({ tg, ...x }) => x) } : { a: cut(rows.slice(0, 5)), b: cut(rows.slice(5, 10)) };
    if (rows[0].tg && rows[5].tg) out.tg = [rows[0].tg, rows[5].tg];
    if (kd) out.plm = games[li].n; else out.nk = 1;
  }
  if (rd.length) { out.rd = rd; out.rdm = games[li].n; }
  return out;
}
const evlogos = { ...(old.evlogos || {}) };
const oldRes = Object.fromEntries((old.results || []).map(m => [m.id, m]));
const oldLive = Object.fromEntries([...(old.live || []), ...(old.xl || [])].map(m => [m.id, m]));
// full live detail (maps, rounds, players) for VCT and non-VCT live matches alike
for (const m of [...live, ...xl]) {
  try { let x; try { x = await fetchMatch(m.url.replace(BASE, ''), true, m.sa, m.sb); } catch (e1) { await sleep(2500); x = await fetchMatch(m.url.replace(BASE, ''), true, m.sa, m.sb); } const { evl, fsc, ...r } = x; if (evl) evlogos[m.ev] = evl; Object.assign(m, r); if (m.vt && !m.vt.length) delete m.vt; }
  catch (e) { console.log('LIVE DETAIL FAILED, showing older map data for', m.a, 'v', m.b, '-', e.message); const o = oldLive[m.id]; if (o) { for (const k of ['mp', 'pl', 'plm', 'nk', 'rd', 'rdm', 'bo', 'vt', 'h2h', 'evu', 'tg', 'sm', 'tid']) if (o[k] !== undefined) m[k] = o[k]; } }
  await sleep(600);
}
for (const m of results) {
  const o = oldRes[m.id];
  if (o && o.mp && o.mp.length) { m.mp = o.mp; for (const k of ['sm', 'vt', 'h2h', 'bo', 'smt', 'et', 'tg', 'tid', 'evu']) if (o[k] !== undefined) m[k] = o[k]; continue; }
  try { const x = await fetchMatch(m.url.replace(BASE, ''), false); if (x.mp.length) m.mp = x.mp; if (x.sm) m.sm = x.sm; if (x.tg) m.tg = x.tg; if (x.evl) evlogos[m.ev] = x.evl; for (const k of ['vt', 'h2h', 'bo', 'tid', 'evu']) if (x[k]) m[k] = x[k]; m.smt = Date.now(); }
  catch (e) { console.log('map detail skipped:', m.url, e.message); }
  await sleep(1200);
}

// non-VCT results with no maps: read the match page once (3 a run) so the card's map strip shows for them too (owner, 16 Dec 2026).
// `md` marks a result already read; it keeps those maps from run to run and is never read again.
{ const wasR = Object.fromEntries((old.xr || []).map(m => [m.id, m])); let n = 0;
  for (const m of xr) {
    const o = wasR[m.id];
    if (o && o.md) { for (const k of ['mp', 'bo', 'vt']) if (o[k] !== undefined) m[k] = o[k]; m.md = 1; continue; }
    if ((m.mp && m.mp.length) || n >= 3 || !m.url) continue; n++;
    try { const x = await fetchMatch(m.url.replace(BASE, ''), false); const mp = (x.mp || []).filter(y => y.a != null && y.n && y.n !== 'TBD').map(y => ({ n: y.n, a: y.a, b: y.b, st: 'd' }));
      if (mp.length) m.mp = mp; for (const k of ['bo', 'vt']) if (x[k] && (k !== 'vt' || x[k].length)) m[k] = x[k]; m.md = 1;
      console.log('other result maps', m.a, 'v', m.b, '|', mp.map(y => y.n + ' ' + y.a + '-' + y.b).join(', ') || 'none'); }
    catch (e) { console.log('other result maps skipped:', m.url, e.message); }
    await sleep(900);
  } }

// a match that just finished disappears from /matches before vlr lists it under results: keep it (with its final score) so it never just vanishes or sits "live"
const resIds = new Set(results.map(m => m.id));
for (const o of old.results || []) if (o.g && !resIds.has(o.id) && !live.some(m => m.id === o.id) && Date.now() - (o.ts || 0) < 3 * 36e5) results.unshift(o);
for (const o of old.live || []) {
  if (live.some(m => m.id === o.id) || resIds.has(o.id)) continue;
  const g = { id: o.id, a: o.a, b: o.b, sa: o.sa, sb: o.sb, ev: o.ev, ph: o.ph, ts: o.ts, et: Date.now(), url: o.url, g: 1, mp: (o.mp || []).filter(x => x.a != null).map(x => ({ n: x.n, a: x.a, b: x.b })) };
  try {
    const x = await fetchMatch(o.url.replace(BASE, ''), false);
    if (x.fsc) { g.sa = x.fsc[0]; g.sb = x.fsc[1]; }
    if (x.mp.length) g.mp = x.mp;
    if (x.tg) g.tg = x.tg;
    console.log('finished:', o.a, g.sa + '-' + g.sb, o.b, '(kept until vlr lists it)');
  } catch (e) { console.log('finished match detail skipped:', e.message); }
  results.unshift(g);
  await sleep(900);
}

// post-match summaries: (re)fetch until every map shows K/D, retrying at most every 8 minutes, and only for matches from the last 30 hours
for (const m of results) {
  const o = oldRes[m.id];
  if (o) for (const k of ['sm', 'vt', 'h2h', 'bo', 'smt', 'et', 'tg', 'tid', 'evu']) if (m[k] === undefined && o[k] !== undefined) m[k] = o[k];
  if (m.et === undefined && oldLive[m.id]) m.et = Date.now();   // end time: first run that saw it finished (drives the 1-hour post-match card)
  const full = m.tg && m.sm && m.sm.length && m.sm.every(x => x.pa && x.pa.some(p => p.k != null) && x.pa.some(p => p.r != null));
  if (full || (m.smt && Date.now() - m.smt < 8 * 60000) || Date.now() - (m.ts || 0) > 30 * 36e5) continue;
  try {
    const x = await fetchMatch(m.url.replace(BASE, ''), false);
    if (x.sm && x.sm.length) m.sm = x.sm;
    if (x.tg) m.tg = x.tg;
    if (x.mp.length) m.mp = x.mp;
    for (const k of ['vt', 'h2h', 'bo', 'tid', 'evu']) if (x[k]) m[k] = x[k];
  } catch (e) { console.log('summary skipped:', m.url, e.message); }
  m.smt = Date.now();
  await sleep(900);
}

// upcoming: veto + head-to-head for the next few matches (veto is re-checked every run once a match is within 90 min)
const oldUp = Object.fromEntries((old.upcoming || []).map(m => [m.id, m]));
for (const m of upcoming.slice(0, 3)) {
  const o = oldUp[m.id], soon = m.ts && m.ts - Date.now() < 90 * 60000;
  if (o && o.fz && !soon) { for (const k of ['vt', 'h2h', 'bo', 'evu', 'tid']) if (o[k] !== undefined) m[k] = o[k]; m.fz = 1; continue; }
  try {
    const x = await fetchMatch(m.url.replace(BASE, ''), false);
    for (const k of ['vt', 'h2h', 'bo', 'evu', 'tid']) if (x[k]) m[k] = x[k];
    if (x.evl) evlogos[m.ev] = x.evl;
    m.fz = 1;
    console.log('upcoming detail', m.a, 'v', m.b, '| veto:', (x.vt || []).length, '| h2h:', x.h2h ? x.h2h.a + '-' + x.h2h.b : 'none');
  } catch (e) { console.log('upcoming detail skipped:', m.url, e.message); }
  await sleep(900);
}

// Valorant news (vlr.gg/news): title, one-line summary, date, link
const DATE_RE = /(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.? \d{1,2}, \d{4}/;
async function fetchNews() {
  const $ = cheerio.load(await get('/news'));
  const out = [];
  $('a.wf-module-item').each((_, a) => {
    const el = $(a), href = el.attr('href') || '';
    if (!/^\/\d+\//.test(href)) return;
    const leaf = el.find('div').filter((_, d) => $(d).children('div').length === 0).map((_, d) => txt($(d))).get().filter(Boolean);
    const dm = DATE_RE.exec(txt(el)), t = leaf[0] || '';
    const d = leaf.find((x, i) => i > 0 && x.length > 20 && !DATE_RE.test(x) && !/^by\b/i.test(x)) || '';
    if (!t) return;
    out.push({ t: t.slice(0, 160), d: d.slice(0, 220), ts: dm ? Date.parse(dm[0].replace('.', '') + ' 12:00:00 UTC') : null, url: BASE + href });
  });
  return out.slice(0, 6);
}
// which team a story is about, so its card carries that team's official logo (owner, 23 Dec 2026: most Valorant stories had none).
// The article links every team it names (.article-body span.team: a link, then a hover card with the logo). The team whose name is in
// the headline wins ("G2" finds "G2 Esports"); otherwise the only team in the opening paragraph; otherwise none (the VCT mark is right
// for a story about the whole scene). Comments also carry team logos (fans' flairs), so only the article body is read.
const FILL = /\b(e-?sports|gaming|team|club|clan)\b/ig;
const plain = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const said = (title, name) => { const T = ' ' + plain(title) + ' ', full = plain(name), core = plain(String(name).replace(FILL, ' '));
  return full && T.includes(' ' + full + ' ') ? full.length + 1 : core.length > 1 && T.includes(' ' + core + ' ') ? core.length : 0; };
// A story about several teams gets no single team's logo (owner, 28 Dec 2026: "EMEA Kickoff OQ Recap: Barça, Mandatory, Galatasaray, and
// Mix My Miks" wore Mix My Miks'): a recap or a draw, or two or more teams in the headline. "from X" is where a player left, not the subject.
const ROUNDUP = /\b(recaps?|round-?ups?|rankings?|previews?|drawn|(draw|matches|groups|brackets?|schedule) (revealed|announced|set))\b/i;
function pickTeam(title, teams) {
  if (ROUNDUP.test(title)) return null;
  const named = teams.map(x => ({ ...x, m: said(title.replace(/\bfrom\s+/ig, 'from9'), x.n) })).filter(x => x.m).sort((x, y) => y.m - x.m);
  if (named.length) return named.length === 1 ? named[0] : null;
  const p0 = Math.min(...teams.map(x => x.p)), first = teams.filter(x => x.p === p0);
  return first.length === 1 ? first[0] : null;
}
async function articleTeams(path) {
  const $ = cheerio.load(await get(path)), ps = $('.article-body p').get(), T = new Map();
  $('.article-body span.team').each((_, e) => {
    const el = $(e), a = el.children('a[href^="/team/"]').first(), id = (/^\/team\/\d+\/[^/?#]+/.exec(a.attr('href') || '') || [])[0];
    if (!id || T.has(id)) return;
    const src = el.find('.article-ref-card img').first().attr('src') || '', u = !src || /\/tmp\/|vlr\.png|placeholder/i.test(src) ? '' : abs(src), i = ps.indexOf(el.closest('p').get(0));
    T.set(id, { n: txt(a), u, p: i < 0 ? 999 : i });
  });
  return [...T.values()].filter(x => x.n);
}
let news = old.news || [];
try { await sleep(1200); const n = await fetchNews(); if (n.length) news = n; else console.log('news: no articles found'); }
catch (e) { console.log('news skipped:', e.message); }
// each article is read once (4 a run) and its team remembered with the story; '' = read, no single team
{
  const was = Object.fromEntries((old.news || []).filter(x => x.tm !== undefined && x.tv === 2).map(x => [x.url, x])); let n = 0;
  for (const x of news) {
    const o = was[x.url]; if (o) { x.tm = o.tm; x.tv = 2; if (o.tu) x.tu = o.tu; continue; }
    if (x.tv === 2 || n >= 4) continue; n++; delete x.tm; delete x.tu;   // tv 2 = read with the several-teams rule
    try { await sleep(1000); const t = pickTeam(x.t, await articleTeams(x.url.replace(BASE, ''))); x.tm = t && t.u ? t.n : ''; x.tv = 2; if (x.tm) x.tu = t.u; console.log('news team:', x.t.slice(0, 50), '|', x.tm || 'none'); }
    catch (e) { console.log('news article skipped:', e.message); }
  }
}
const NEWSM = news.filter(x => x.tm && x.tu).map(x => ({ a: x.tm, b: x.tm }));   // stand-ins: these teams' logos and colours are kept too

// team logos: one match page per match with a missing logo, cached in the JSON so it rarely repeats
const logos = { ...(old.logos || {}) };
for (const x of news) if (x.tm && x.tu && !logos[x.tm]) logos[x.tm] = x.tu;
// every match the page can show (VCT first, so the 8-per-run cap favours them), then the matches behind the favourite-team
// lists (fu/fr), so a favourite like Sentinels always has its logo even when its matches sit deep in the lists
const show = [...live, ...upcoming, ...results, ...xl, ...xu, ...xr];
const favSrc = [...list.filter(m => !m.live && m.ts && m.ts > Date.now() - 36e5).slice(0, 60), ...pastList.slice(0, 50)].filter(m => m.url);
const FOLLOWM = Object.entries(FOLLOW).map(([n, p]) => ({ a: n, b: n, tid: [p, p] }));   // stand-ins: logo, colour and keep rules see followed teams
const nl = { ...(old.nl || {}) };   // teams VLR shows no logo for (placeholder): checked again after 12 hours
const miss = t => t && !/^tbd$/i.test(t) && !logos[t] && !(nl[t] && Date.now() - nl[t] < 12 * 36e5);
// every match the page shows gets its logos read (usually 0-3 pages a run); favourite-list matches 8 a run
const need = [...show.filter(m => miss(m.a) || miss(m.b) || !(m.ev in evlogos)), ...favSrc.filter(m => miss(m.a) || miss(m.b)).slice(0, 8)]
  .filter((m, i, a) => a.findIndex(x => x.url === m.url) === i).slice(0, 40);
for (const m of need) {
  try {
    const $m = cheerio.load(await get(m.url.replace(BASE, '')));
    const real = x => (!x || /\/tmp\/|vlr\.png|placeholder/i.test(x)) ? '' : (x.startsWith('//') ? 'https:' + x : x.startsWith('/') ? BASE + x : x);
    const imgs = $m('.match-header-link').map((_, l) => $m(l).find('img').first().attr('src') || '').get().map(real);
    if (imgs.length >= 2) [[m.a, imgs[0]], [m.b, imgs[1]]].forEach(([t, u]) => { if (u) { logos[t] = u; delete nl[t]; } else if (!logos[t]) nl[t] = Date.now(); });
    const ids = $m('.match-header-link').map((_, l) => (/^\/team\/\d+\/[^/?#]+/.exec($m(l).attr('href') || '') || [''])[0]).get();
    if (ids.length === 2 && ids[0] && ids[1]) m.tid = ids;
    const evx = $m('.match-header-event img').first().attr('src') || '';
    if (evx) evlogos[m.ev] = evx.startsWith('//') ? 'https:' + evx : evx.startsWith('/') ? BASE + evx : evx;
  } catch (e) { console.log('logo skipped:', m.url, e.message); }
  await sleep(1200);
}
// a team whose match header only shows VLR's placeholder: try its VLR team page once every 12 hours (3 a run);
// if that has no logo either, the team truly has none on VLR and the page shows its initials badge
const tp = { ...(old.tp || {}) };
{
  const src = [...show, ...favSrc, ...FOLLOWM].filter(m => m.tid && m.tid.length === 2);
  const want = [...new Set(src.flatMap(m => [m.a, m.b]))].filter(t => t && (nl[t] || FOLLOW[t]) && !logos[t] && !(tp[t] && Date.now() - tp[t] < 12 * 36e5)).slice(0, 3);
  for (const t of want) {
    tp[t] = Date.now();
    const m = src.find(x => x.a === t || x.b === t), path = m.tid[m.a === t ? 0 : 1];
    try {
      const $t = cheerio.load(await get(path));
      const x = $t('.team-header-logo img').first().attr('src') || '';
      const u = (!x || /\/tmp\/|vlr\.png|placeholder/i.test(x)) ? '' : (x.startsWith('//') ? 'https:' + x : x.startsWith('/') ? BASE + x : x);
      if (u) { logos[t] = u; delete nl[t]; console.log('logo from team page:', t); } else console.log('no logo on VLR at all for', t);
    } catch (e) { console.log('team page skipped:', t, e.message); }
    await sleep(1200);
  }
}
// team colours: dominant saturated colour of each logo (needs the optional "sharp" package; without it the page derives a colour from the team name)
let sharp = null; try { sharp = (await import('sharp')).default; } catch {}
async function logoColor(url) {
  const r = await fetch(url, { headers: { 'user-agent': UA } });
  if (!r.ok) return '';
  const { data } = await sharp(Buffer.from(await r.arrayBuffer())).resize(48, 48, { fit: 'inside' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const B = Array.from({ length: 12 }, () => ({ w: 0, r: 0, g: 0, b: 0 }));
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b, a] = [data[i], data[i + 1], data[i + 2], data[i + 3]];
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), v = mx / 255, sat = mx ? (mx - mn) / mx : 0;
    if (a < 128 || v < 0.25 || sat < 0.3) continue;
    let h = mx === mn ? 0 : mx === r ? ((g - b) / (mx - mn) + 6) % 6 : mx === g ? (b - r) / (mx - mn) + 2 : (r - g) / (mx - mn) + 4;
    const k = B[Math.floor(h * 2) % 12], w = sat * v;
    k.w += w; k.r += r * w; k.g += g * w; k.b += b * w;
  }
  const t = B.sort((x, y) => y.w - x.w)[0];
  if (!t || t.w < 3) return '';
  return '#' + [t.r, t.g, t.b].map(x => Math.round(x / t.w).toString(16).padStart(2, '0')).join('');
}
const colors = { ...(old.colors || {}) };
if (sharp) {
  let n = 0;
  for (const m of [...FOLLOWM, ...NEWSM, ...show, ...favSrc]) for (const t of [m.a, m.b]) {
    if (colors[t] !== undefined || !logos[t] || n >= 8) continue;
    n++;
    try { colors[t] = await logoColor(logos[t]); } catch (e) { console.log('colour skipped:', t, e.message); }
  }
}
const keep = new Set([...show, ...NEWSM, ...favSrc, ...FOLLOWM].flatMap(m => [m.a, m.b]));
// clean logo copies for the big Valorant card: backdrop removed, margins trimmed, dark parts readable (see logoclean.mjs)
const lc = { ...(old.lc || {}) };
if (sharp) {
  const { cleanLogo, liftLogo } = await import('./logoclean.mjs');
  const { createHash } = await import('node:crypto');
  fs.mkdirSync('data/logos', { recursive: true });
  let n = 0;
  for (const t of keep) {
    const u = logos[t];
    if (!u || (lc[t] && lc[t].u === u && lc[t].v === 4) || n >= 24) continue;
    n++;
    try {
      const r = await fetch(u, { headers: { 'user-agent': UA } });
      if (!r.ok) continue;
      const { data, info } = await sharp(Buffer.from(await r.arrayBuffer())).resize(320, 320, { fit: 'inside', withoutEnlargement: true }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      const c = cleanLogo(data, info.width, info.height);
      if (!c) { lc[t] = { u, v: 4 }; continue; }
      // p: a picture on its own solid square (Sentinels), shown whole; everything else: dark parts that would vanish are turned light
      if (!c.plate) c.data = liftLogo(c.data, info.width, info.height).data;
      const f = 'data/logos/' + createHash('sha1').update(u + '|v4').digest('hex').slice(0, 12) + '.png';
      await sharp(c.data, { raw: { width: info.width, height: info.height, channels: 4 } }).extract(c.box).resize(256, 256, { fit: 'inside', withoutEnlargement: true }).png({ compressionLevel: 9, palette: false }).toFile(f);
      lc[t] = { u, f, v: 4, ...(c.plate ? { p: 1 } : {}) };
    } catch (e) { console.log('logo clean skipped:', t, e.message); }
  }
}
for (const k of Object.keys(lc)) if (!keep.has(k)) delete lc[k];
try { const used = new Set(Object.values(lc).map(x => x.f).filter(Boolean)); for (const f of fs.readdirSync('data/logos')) if (!used.has('data/logos/' + f)) fs.unlinkSync('data/logos/' + f); } catch {}
for (const k of Object.keys(colors)) if (!keep.has(k)) delete colors[k];
for (const k of Object.keys(logos)) if (!keep.has(k)) delete logos[k];
for (const k of Object.keys(nl)) if (!keep.has(k)) delete nl[k];
for (const k of Object.keys(tp)) if (!keep.has(k)) delete tp[k];
{ const gone = [...new Set(show.flatMap(m => [m.a, m.b]))].filter(t => t && !/^tbd$/i.test(t) && !logos[t]);
  console.log('logos: ' + (gone.length ? 'still missing (initials shown): ' + gone.join(', ') : 'every shown team has one')); }
const evKeep = new Set(show.map(m => m.ev));
for (const k of Object.keys(evlogos)) if (!evKeep.has(k)) delete evlogos[k];
const vct = Object.entries(evlogos).find(([k]) => /vct/i.test(k))?.[1] || Object.values(evlogos)[0] || old.vct || '';

// current game patch (valorant-api.com/v1/version), checked at most once an hour; a new patch becomes a news story
let patch = old.patch || null;
if (!patch || Date.now() - (patch.chk || 0) > 36e5) {
  try {
    const r = await fetch('https://valorant-api.com/v1/version', { headers: { 'user-agent': UA } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const v = (await r.json()).data || {}, m = /^(\d+)\.(\d+)/.exec(v.version || '') || /release-(\d+)\.(\d+)/.exec(v.riotClientVersion || '');
    if (m) {
      const p = m[1] + '.' + m[2].padStart(2, '0'), same = patch && patch.p === p;
      patch = { p, ts: same ? patch.ts : (Date.parse(v.buildDate) || Date.now()), chk: Date.now(),
        url: 'https://playvalorant.com/en-us/news/game-updates/valorant-patch-notes-' + m[1] + '-' + m[2].padStart(2, '0') + '/' };
    } else patch = { ...(patch || {}), chk: Date.now() };
  } catch (e) { console.log('patch skipped:', e.message); if (patch) patch.chk = Date.now(); }
}

// agent artwork (valorant-api.com): looked up once, cached in the JSON, so the page never calls a third-party API
const agents = { ...(old.agents || {}) };
const agOf = m => [...((m.pl || {}).a || []), ...((m.pl || {}).b || []), ...(m.sm || []).flatMap(x => [...(x.pa || []), ...(x.pb || [])])].map(x => x.ag);
const needAg = [...new Set([...live, ...results].flatMap(agOf).filter(Boolean))].filter(a => !agents[a] || agents[a].g === undefined);
if (needAg.length) {
  try {
    const j = await (await fetch('https://valorant-api.com/v1/agents?isPlayableCharacter=true')).json();
    for (const a of j.data || []) agents[a.displayName.toLowerCase().replace(/[^a-z0-9]/g, '')] = { i: a.displayIcon, p: a.bustPortrait || a.fullPortraitV2 || a.displayIcon, g: (a.backgroundGradientColors || []).length >= 2 ? [a.backgroundGradientColors[0], a.backgroundGradientColors[a.backgroundGradientColors.length > 2 ? 2 : 1]].map(c => '#' + String(c).slice(0, 6)) : null };
  } catch (e) { console.log('agent art skipped:', e.message); }
}
// wider, lightweight lists for the home page (favourite teams' next/last matches within a month)
const fu = list.filter(m => !m.live && m.ts && m.ts > Date.now() - 36e5 && !isTbd(m.a) && !isTbd(m.b)).sort((x, y) => x.ts - y.ts).slice(0, 60).map(m => ({ id: m.id, a: m.a, b: m.b, ev: m.ev, ph: m.ph, ts: m.ts, ...(m.tp ? { tp: m.tp, ...(m.tr ? { tr: m.tr } : {}) } : {}) }));
const fr = pastList.filter(m => !isTbd(m.a) && !isTbd(m.b) && m.sa !== '' && m.sb !== '' && m.ts).slice(0, 50).map(m => ({ id: m.id, a: m.a, b: m.b, sa: m.sa, sb: m.sb, ev: m.ev, ts: m.ts }));
// ---- team pages: rank, roster, last results, map win rates (for tapping a team on the iPad) ----
// ids come from match pages; each team is refreshed at most every 12 h (3 h while it's live), a few teams per run
const TID = { ...(old.tid || {}) };
for (const m of [...live, ...upcoming, ...results]) if (m.tid) { TID[m.a] = m.tid[0]; TID[m.b] = m.tid[1]; }
for (const n in FOLLOW) TID[n] = FOLLOW[n];
const teams = { ...(old.teams || {}) };
const liveTeams = new Set(live.flatMap(m => [m.a, m.b]));
const wantTeams = [...new Set([...FOLLOWM, ...live, ...upcoming.slice(0, 8), ...results.slice(0, 6)].flatMap(m => [m.a, m.b]))].filter(n => TID[n] && !isTbd(n));
const staleTeam = n => !teams[n] || Date.now() - (teams[n].at || 0) > (liveTeams.has(n) ? 3 : 12) * 36e5;
async function fetchTeam(name, path) {
  const $ = cheerio.load(await get(path));
  const t = { u: path, at: Date.now() };
  const ri = txt($('.team-rating-info').first());
  const rk = /Rank\s*(\d+)\s*(.*?)\s*Rating(?:\/Peak)?\s*([\d,]+|N\/A)\s*Record\s*(\d+)W\s*(\d+)L/i.exec(ri);
  if (rk) t.rk = { n: +rk[1], rg: rk[2].trim(), rt: rk[3], w: +rk[4], l: +rk[5] };
  t.ro = $('.team-roster-item').map((_, x) => {
    const al = txt($(x).find('.team-roster-item-name-alias').first()), role = txt($(x).find('.team-roster-item-name-role').first());
    return al ? (role ? { n: al, r: role } : { n: al }) : null; }).get().filter(Boolean).slice(0, 10);
  t.rs = [];
  $('a.m-item').each((_, a) => {
    const el = $(a), res = el.find('.m-item-result').first(), win = res.hasClass('mod-win'), loss = res.hasClass('mod-loss');
    if (!win && !loss) return;
    const nm = el.find('.m-item-team-name').map((_, x) => txt($(x))).get(), sc = /(\d+)\s*:\s*(\d+)/.exec(txt(res));
    const dt = (/(\d{4})\/(\d{1,2})\/(\d{1,2})/.exec(txt(el.find('.m-item-date').first())) || []);
    if (nm.length > 1 && sc) t.rs.push({ o: nm[1], s: sc[1] + '–' + sc[2], w: win ? 1 : 0, ...(dt[1] ? { d: dt[1] + '-' + dt[2].padStart(2, '0') + '-' + dt[3].padStart(2, '0') } : {}) });
  });
  t.rs = t.rs.slice(0, 5);
  return t;
}
// each team's map record (owner, 15 Dec 2026: "best map" on the countdown and the team page). VLR's team stats page lists every
// map as a row "Bind (94) … 66% 62 32" followed by one row per match on it ("2026/12/12 G2 Esports 13/10 …"). We keep the
// all-time W/L and the last 90 days (from the match rows). Heavy page (~400 KB): at most 2 a run, each team once a day.
async function fetchTeamMaps(path) {
  const m = /^\/team\/(\d+)\/([^/?#]+)/.exec(path || ''); if (!m) return null;
  const $ = cheerio.load(await get('/team/stats/' + m[1] + '/' + m[2] + '/'));
  const out = {}, cut = Date.now() - 90 * 864e5; let cur = null;
  $('tr').each((_, tr) => {
    const cells = $(tr).find('td').map((_, td) => txt($(td))).get(); if (!cells.length) return;
    const head = /^([A-Z][A-Za-z]+)\s*\((\d+)\)$/.exec(cells[0]);
    if (head) { const i = cells.findIndex(c => /^\d+%$/.test(c)); cur = out[head[1]] = { n: head[1], w: i > 0 ? num(cells[i + 1]) || 0 : 0, l: i > 0 ? num(cells[i + 2]) || 0 : 0, w9: 0, l9: 0 }; return; }
    if (!cur) return;
    const row = cells.join(' '), d = /(\d{4})\/(\d{2})\/(\d{2})/.exec(row), sc = d && /\b(\d{1,2})\/(\d{1,2})\b/.exec(row.slice(d.index + d[0].length));
    if (!d || !sc) return; const t = Date.parse(d[1] + '-' + d[2] + '-' + d[3] + 'T12:00:00Z'); if (!(t >= cut)) return;
    const a = +sc[1], b = +sc[2]; if (a === b || Math.max(a, b) < 13) return; a > b ? cur.w9++ : cur.l9++;
  });
  return Object.values(out).filter(x => x.w + x.l > 0).sort((x, y) => (y.w + y.l) - (x.w + x.l)).slice(0, 12);
}
const oldTeamMaps = Object.fromEntries(Object.entries(teams).filter(([, t]) => t && t.mp).map(([k, t]) => [k, { mp: t.mp, mpa: t.mpa }]));
let tn = 0;
for (const n of wantTeams.filter(staleTeam).sort((x, y) => (liveTeams.has(y) ? 1 : 0) - (liveTeams.has(x) ? 1 : 0))) {
  if (tn >= 5) break; tn++;
  try { await sleep(900); teams[n] = await fetchTeam(n, TID[n]); console.log('team', n, '| rank:', teams[n].rk ? '#' + teams[n].rk.n + ' ' + teams[n].rk.rg : 'none', '| roster', teams[n].ro.length, '| results', teams[n].rs.length, '| maps', (teams[n].mp || []).length); }
  catch (e) { console.log('team skipped:', n, e.message); }
}
{ let mn = 0;
  for (const n of wantTeams.filter(n => teams[n]).sort((x, y) => (teams[x].mpa || 0) - (teams[y].mpa || 0))) {
    const was = oldTeamMaps[n]; if (was && !teams[n].mp) { teams[n].mp = was.mp; teams[n].mpa = was.mpa; }
    if (mn >= 2 || Date.now() - (teams[n].mpa || 0) < 24 * 36e5) continue; mn++;
    try { await sleep(900); const mp = await fetchTeamMaps(TID[n]); if (mp) { teams[n].mp = mp; teams[n].mpa = Date.now(); }
      console.log('team maps', n, '|', (mp || []).map(x => x.n + ' ' + x.w + '-' + x.l + ' (90d ' + x.w9 + '-' + x.l9 + ')').slice(0, 4).join(', ') || 'none found'); }
    catch (e) { console.log('team maps skipped:', n, e.message); teams[n].mpa = Date.now() - 18 * 36e5; }
  } }
const keepTeams = new Set([...FOLLOWM, ...live, ...upcoming, ...results].flatMap(m => [m.a, m.b]));
for (const k of Object.keys(teams)) if (!keepTeams.has(k)) delete teams[k];
for (const k of Object.keys(TID)) if (!keepTeams.has(k)) delete TID[k];

const out = { live, upcoming, results: results.slice(0, 9), xl, xu, xr, news, logos, nl, tp, lc, colors, agents, evlogos, vct, fu, fr, teams, tid: TID, patch };
const before = JSON.stringify({ live: old.live || [], upcoming: old.upcoming || [], results: old.results || [], xl: old.xl || [], xu: old.xu || [], xr: old.xr || [], news: old.news || [], logos: old.logos || {}, nl: old.nl || {}, tp: old.tp || {}, lc: old.lc || {}, colors: old.colors || {}, agents: old.agents || {}, evlogos: old.evlogos || {}, vct: old.vct || '', fu: old.fu || [], fr: old.fr || [], teams: old.teams || {}, tid: old.tid || {}, patch: old.patch || null });
const flat = o => JSON.stringify({ ...o, patch: o.patch && { ...o.patch, chk: 0 } });
const fresh = old.updated && Date.now() - Date.parse(old.updated) < (live.length ? 3 : 20) * 60000;
if (fresh && flat(JSON.parse(before)) === flat(out)) { console.log('No change'); process.exit(0); }
fs.mkdirSync('data', { recursive: true });
fs.writeFileSync(FILE, JSON.stringify({ updated: new Date().toISOString(), ...out }));   // minified: the iPad downloads this every 30 s while a match is live
console.log(`Wrote ${live.length} live, ${upcoming.length} upcoming, ${out.results.length} results`);
