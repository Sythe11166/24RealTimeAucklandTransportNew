// VLR's start times. The match page's "data-utc-ts" is NOT UTC, whatever its name says: it is New York's clock ("2027-01-11 05:00:00" is
// 5:00 am EST = 10:00 UTC, which is what the page itself, Riot and the organisers all say). Read as UTC, every match came out five hours
// early, four in New York's summer (found 30 Dec 2026, ISS-106).
const NY = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
const off = ms => { const p = Object.fromEntries(NY.formatToParts(new Date(ms)).map(x => [x.type, +x.value])); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000; };
// New York clock digits, held as if they were UTC -> the real moment (looked up twice, so it is right on both sides of a clock change)
export const fromNY = wall => { if (!Number.isFinite(wall)) return NaN; let t = wall - off(wall); t = wall - off(t); return t; };
export const vlrTs = s => { const m = /^(\d{4}-\d\d-\d\d)[ T](\d\d:\d\d)(:\d\d)?/.exec(String(s || '').trim()); return m ? fromNY(Date.parse(m[1] + 'T' + m[2] + (m[3] || ':00') + 'Z')) : NaN; };
// "in 1w 5d", "2d 4h", "3h 12m": how far off the list's countdown can be, given the smallest unit it shows
export const etaSlack = s => /\dm(?!o)|\d\s*m\b/.test(s) ? 12 * 6e4 : /\d\s*h/.test(s) ? 70 * 6e4 : /\d\s*d/.test(s) ? 25 * 36e5 : 8 * 864e5;
// a remembered start time still agrees with the list's countdown (if not, the match was moved: read its page again)
export const agrees = (ts, eta, etaTxt, now = Date.now()) => eta == null || Math.abs(ts - (now + eta)) <= etaSlack(etaTxt || '');
