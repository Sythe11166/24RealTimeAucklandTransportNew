// Team logos on the dark card (23 Dec 2026): node logo_test.mjs. Drawn shapes, no image library. Must print `logos ok`.
import { cleanLogo, liftLogo, contrast, lumOf } from '../../scripts/logoclean.mjs';
// share of a finished logo that can't be told from the card where it meets open space (0 = everything reads)
function lostShare(d, w, h) {
  let e = 0, lost = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; if (d[i + 3] < 200) continue;
    let open = x < 3 || y < 3 || x >= w - 3 || y >= h - 3; for (const [a, b] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) if (!open && d[((y + b) * w + x + a) * 4 + 3] < 60) open = true;
    if (!open) continue; e++; if (contrast(lumOf(d[i], d[i + 1], d[i + 2])) < 1.6) lost++;
  }
  return e ? +(lost / e).toFixed(2) : 0;
}
const W = 120, img = () => Buffer.alloc(W * W * 4), at = (d, x, y) => [...d.subarray((y * W + x) * 4, (y * W + x) * 4 + 4)];
const rect = (d, x0, y0, x1, y1, c) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) d.set([...c, 255], (y * W + x) * 4); };
const run = d => { const c = cleanLogo(d, W, W); return { plate: c.plate, d: c.plate ? c.data : liftLogo(c.data, W, W).data }; };
const BLK = [18, 18, 20], RED = [240, 51, 51], WHT = [255, 255, 255], NAVY = [13, 40, 112], GOLD = [219, 182, 87], bad = [];
const need = (ok, w) => { if (!ok) bad.push(w); };
{ const d = img(); rect(d, 10, 40, 60, 80, BLK); rect(d, 60, 40, 110, 80, RED); const r = run(d).d;            // 100 Thieves: black beside red
  need(at(r, 30, 60)[0] > 220, 'black part beside a colour stays black'); need(at(r, 85, 60).join() === '240,51,51,255', 'red changed'); need(lostShare(r, W, W) === 0, 'still vanishes'); }
{ const d = img(); rect(d, 0, 50, 120, 70, BLK); rect(d, 50, 0, 70, 120, BLK); const r = run(d); need(!r.plate, 'a logo reaching the edges taken for a backdrop'); need(at(r.d, 60, 60)[0] > 220, 'all-black logo stays black'); }
{ const d = img(); rect(d, 20, 20, 100, 100, BLK); rect(d, 24, 24, 96, 96, WHT); need(at(run(d).d, 21, 60)[0] < 40, 'an outline turned white'); }
{ const d = img(); rect(d, 20, 20, 100, 100, GOLD); rect(d, 24, 24, 96, 96, BLK); need(at(run(d).d, 60, 60)[0] < 40, "a shield's black inside turned white"); }
{ const d = img(); rect(d, 20, 40, 100, 80, NAVY); const p = at(run(d).d, 60, 60); need(contrast(lumOf(...p)) > 2.6 && p[2] > p[0] + 60, 'navy alone not lifted, or not blue any more'); }
{ const d = img(); rect(d, 20, 20, 100, 100, GOLD); rect(d, 24, 24, 96, 96, NAVY); need(at(run(d).d, 60, 60).join() === '13,40,112,255', 'framed navy lost its exact colour'); }
{ const d = img(); rect(d, 0, 0, 120, 120, [207, 0, 55]); rect(d, 40, 40, 80, 80, BLK); for (let x = 0; x < 120; x++) for (const y of [0, 119]) d.set([(x * 7) % 256, (x * 13) % 256, 60, 255], (y * W + x) * 4); need(run(d).plate && at(run(d).d, 60, 60)[0] < 40, 'a logo on its own square was changed'); }
{ const d = img(); rect(d, 0, 0, 120, 120, [207, 0, 55]); rect(d, 40, 40, 80, 80, BLK); for (let k = 0; k < 120; k++) for (const i of [k, 119 * W + k, k * W, k * W + 119]) d[i * 4 + 3] = 120;   // Sentinels: a square with a faint rim
  for (let y = 45; y < 75; y++) for (let x = 45; x < 75; x++) d[(y * W + x) * 4 + 3] = 0; need(run(d).plate, 'a square with a faint rim not seen as one'); }
console.log(bad.length ? 'logos FAILED\n' + bad.join('\n') : 'logos ok');
