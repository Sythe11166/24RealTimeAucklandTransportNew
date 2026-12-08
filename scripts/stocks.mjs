// The day's price line for the dashboard's Stocks tile. Finnhub's free quote (used on the iPad) has no intraday history,
// so this runs in the GitHub Action and reads Yahoo Finance's public chart data (5 minute steps, latest session).
// Writes data/stocks.json: { at, s: { VOO: { c: [closes...], pc: previousClose, d: 'YYYY-MM-DD' }, ... } }
// Every 5 minutes while the US market is open, otherwise every 2 hours; only rewrites the file when the line changed.
import fs from 'node:fs';

const OUT = 'data/stocks.json', SYMS = ['VOO', 'VEU'], MARK = '/tmp/stocks.last';
const ny = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
  .formatToParts(new Date()).reduce((o, p) => (o[p.type] = p.value, o), {});
const m = +ny.hour * 60 + +ny.minute, open = !['Sat', 'Sun'].includes(ny.weekday) && m >= 9 * 60 + 25 && m <= 16 * 60 + 10;
try { if (Date.now() - +fs.readFileSync(MARK, 'utf8') < (open ? 5 : 120) * 60e3 && !process.argv.includes('--force')) { console.log('stocks: checked recently'); process.exit(0); } } catch {}
fs.writeFileSync(MARK, String(Date.now()));

let old = { at: 0, s: {} };
try { old = { ...old, ...JSON.parse(fs.readFileSync(OUT, 'utf8')) }; } catch {}
const out = { at: Date.now(), s: { ...old.s } };
for (const sym of SYMS) {
  try {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 12000);
    const r = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${sym}?range=1d&interval=5m&includePrePost=false`,
      { headers: { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15' }, signal: c.signal });
    clearTimeout(t);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = (await r.json()).chart.result[0], q = j.indicators.quote[0].close || [], ts = j.timestamp || [];
    const c2 = q.map(v => v == null ? null : Math.round(v * 100) / 100).filter(v => v != null);
    if (c2.length < 2) throw new Error('no points');
    const pc = j.meta.chartPreviousClose ?? j.meta.previousClose ?? null;
    const d = new Date((ts[ts.length - 1] || Date.now() / 1000) * 1000).toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
    out.s[sym] = { c: c2, pc: pc == null ? null : Math.round(pc * 100) / 100, d };
  } catch (e) { console.log('stocks failed', sym, e.message); }
}
const same = JSON.stringify(out.s) === JSON.stringify(old.s);
if (same && Date.now() - old.at < 6 * 36e5) { console.log('stocks: no change'); process.exit(0); }
fs.mkdirSync('data', { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(out));
console.log('stocks: wrote', Object.entries(out.s).map(([k, v]) => k + ' ' + v.c.length + ' points').join(', '));
