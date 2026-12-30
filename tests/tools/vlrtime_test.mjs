// Valorant start times (30 Dec 2026): VLR's "utc" stamp is New York's clock. Real matches, checked against Riot and the organisers. Must print "vlrtime ok".
import { vlrTs, fromNY, agrees } from '../../scripts/vlrtime.mjs';
import fs from 'node:fs';
let bad = 0; const nz = t => new Intl.DateTimeFormat('en-NZ', { timeZone: 'Pacific/Auckland', weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(new Date(t));
const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; }, iso = t => isNaN(t) ? 'none' : new Date(t).toISOString().slice(0, 16);
ok(iso(vlrTs('2027-01-11 05:00:00')) === '2027-01-11T10:00', 'QT DIG v Gen.G opens Pacific Kickoff at 10:00 UTC');
ok(iso(vlrTs('2027-01-14 15:00:00')) === '2027-01-14T20:00', 'Americas Kickoff opens at 12pm Pacific time, 5pm in Brazil');
ok(/Sat.*16 Jan.*12:00.*pm/.test(nz(vlrTs('2027-01-15 18:00:00'))), 'Sentinels play at 12pm Saturday in Auckland: ' + nz(vlrTs('2027-01-15 18:00:00')));
ok(iso(vlrTs('2027-07-10 12:00:00')) === '2027-07-10T16:00', 'summer in New York is four hours');
ok(iso(vlrTs('2027-03-14 01:30:00')) === '2027-03-14T06:30' && iso(vlrTs('2027-03-14 03:30:00')) === '2027-03-14T07:30', 'the night New York goes forward');
ok(iso(vlrTs('2027-11-07 00:30:00')) === '2027-11-07T04:30' && iso(vlrTs('2027-11-07 02:30:00')) === '2027-11-07T07:30', 'the night it goes back');
ok(['', null, undefined, 'soon', '2027-01-11'].every(x => isNaN(vlrTs(x))), 'nothing usable: no time, never a wrong one');
ok(iso(fromNY(Date.parse('2027-01-15T18:00Z'))) === '2027-01-15T23:00', 'times saved the old way are put right');
const now = Date.parse('2027-01-01T00:00Z'), H = 36e5;
ok(agrees(now + 100 * H, 100 * H - 40 * 6e4, '4d 3h', now) && !agrees(now + 100 * H, 103 * H, '4d 7h', now), 'a match moved by three hours is noticed');
ok(agrees(now + 300 * H, 288 * H, '1w 5d', now), 'a rounded countdown is not a move');
const s = fs.readFileSync(new URL('../../scripts/valorant.mjs', import.meta.url), 'utf8');
ok(!/data-utc-ts[^\n]*\+ 'Z'|\.replace\(' ', 'T'\) \+ 'Z'/.test(s), 'the loop never reads the stamp as UTC again');
console.log(bad ? 'VLRTIME FAILED' : 'vlrtime ok');
