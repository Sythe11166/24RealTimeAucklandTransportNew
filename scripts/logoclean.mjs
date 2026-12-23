// Team logo clean-up for the dashboard: makes every logo sit straight on the dark card.
// Pure JS on raw RGBA pixels, so it can be tested without any image library.
//  1. If the logo came on a solid backdrop (white square, black square...), that backdrop is
//     removed by flooding in from the edges, so colours inside the logo are left alone.
//  2. Empty margins are trimmed, so every logo fills its slot at the same visual size.
//  3. Black or very dark parts that would vanish on the dark card are turned light (liftLogo).

const near = (d, i, c, tol) => Math.abs(d[i] - c[0]) + Math.abs(d[i + 1] - c[1]) + Math.abs(d[i + 2] - c[2]) <= tol;

export function cleanLogo(src, w, h) {
  const d = Buffer.from(src);
  const at = (x, y) => (y * w + x) * 4;
  // what's around the edge? sample the border ring
  let edge = 0, opaque = 0; const acc = [0, 0, 0];
  for (let x = 0; x < w; x++) for (const y of [0, h - 1]) { const i = at(x, y); edge++; if (d[i + 3] > 240) { opaque++; acc[0] += d[i]; acc[1] += d[i + 1]; acc[2] += d[i + 2]; } }
  for (let y = 1; y < h - 1; y++) for (const x of [0, w - 1]) { const i = at(x, y); edge++; if (d[i + 3] > 240) { opaque++; acc[0] += d[i]; acc[1] += d[i + 1]; acc[2] += d[i + 2]; } }
  let removed = false;
  if (opaque / edge > 0.85) {
    const bg = acc.map(v => v / opaque);
    // only a backdrop if the edge is (nearly) one flat colour
    let flat = 0;
    for (let x = 0; x < w; x++) for (const y of [0, h - 1]) if (near(d, at(x, y), bg, 60)) flat++;
    for (let y = 1; y < h - 1; y++) for (const x of [0, w - 1]) if (near(d, at(x, y), bg, 60)) flat++;
    if (flat / edge > 0.9) {
      removed = true;
      const seen = new Uint8Array(w * h), q = [];
      const push = (x, y) => { const k = y * w + x; if (!seen[k]) { seen[k] = 1; q.push(k); } };
      for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
      for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
      while (q.length) {
        const k = q.pop(), x = k % w, y = (k / w) | 0, i = k * 4;
        const dist = Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]);
        if (dist > 90) continue;                                  // reached the logo itself
        d[i + 3] = dist <= 36 ? 0 : Math.round(d[i + 3] * (dist - 36) / 54);   // soft edge, no jaggies
        if (x > 0) push(x - 1, y); if (x < w - 1) push(x + 1, y); if (y > 0) push(x, y - 1); if (y < h - 1) push(x, y + 1);
      }
    }
  }
  // trim empty margins (keep a 2% breathing edge)
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = at(x, y), a = d[i + 3];
    if (a < 24) continue;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  if (x1 < 0) return null;                                       // nothing left: not a usable logo
  const pad = Math.round(Math.max(x1 - x0, y1 - y0) * 0.02);
  const box = { left: Math.max(0, x0 - pad), top: Math.max(0, y0 - pad) };
  box.width = Math.min(w, x1 + pad + 1) - box.left; box.height = Math.min(h, y1 + pad + 1) - box.top;
  // plate: a picture on its own solid square (Sentinels): fills its file and is solid all the way round, looking 3% inside the trimmed edge, because such files
  // often have a faint see-through rim. A logo that only happens to reach the edges isn't one
  const m = Math.max(2, Math.round(Math.min(x1 - x0, y1 - y0) * 0.03)); let ring = 0, solid = 0;
  const look = (x, y) => { ring++; if (d[at(x, y) + 3] > 230) solid++; };
  if (x1 - x0 > 4 * m && y1 - y0 > 4 * m) { for (let x = x0 + m; x <= x1 - m; x++) { look(x, y0 + m); look(x, y1 - m); } for (let y = y0 + m; y <= y1 - m; y++) { look(x0 + m, y); look(x1 - m, y); } }
  return { data: d, box, removed, plate: !removed && box.width >= w * 0.98 && box.height >= h * 0.98 && solid / Math.max(1, ring) > 0.93 };
}

// Make a cleaned logo read on the dark card, with nothing added behind it (owner, 23 Dec 2026: 100 Thieves' black "100" vanished, and no
// white plate). The same thing brands do in their own logo for dark backgrounds:
//  - each black or near-black PART is judged by what it touches. Mostly open space around it: it carries the logo (the "100", Karmine
//    Corp's mark), so it turns white. Mostly colour or white around it: an outline or a shield's inside, which stays black.
//  - deep colours (maroon, navy, dark green) follow the same test: standing alone they are lifted until they read, same hue; framed by
//    something brighter they keep the brand's exact colour.
const lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
export const lumOf = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const CARD = lumOf(24, 26, 34);   // the dark cards the logos sit on
export const contrast = L => (Math.max(L, CARD) + 0.05) / (Math.min(L, CARD) + 0.05);
function hslLift(d, i, nl) {                                      // same hue and saturation, new lightness
  const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, c = mx - mn;
  if (c < 0.01 || nl <= l) return;
  const s = c / (1 - Math.abs(2 * l - 1)), hh = mx === r ? ((g - b) / c + 6) % 6 : mx === g ? (b - r) / c + 2 : (r - g) / c + 4;
  const C = (1 - Math.abs(2 * nl - 1)) * s, X = C * (1 - Math.abs(hh % 2 - 1)), m = nl - C / 2;
  const q = hh < 1 ? [C, X, 0] : hh < 2 ? [X, C, 0] : hh < 3 ? [0, C, X] : hh < 4 ? [0, X, C] : hh < 5 ? [X, 0, C] : [C, 0, X];
  for (let k = 0; k < 3; k++) d[i + k] = Math.round((q[k] + m) * 255);
}
export function liftLogo(src, w, h) {
  const d = Buffer.from(src), N = w * h, cls = new Uint8Array(N);   // 0 open space, 1 black part, 2 reads fine, 3 deep colour
  let vis = 0;
  for (let k = 0; k < N; k++) {
    const i = k * 4; if (d[i + 3] < 110) continue; vis++;
    const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]);
    cls[k] = mx < 84 && mx - mn < 34 ? 1 : contrast(lumOf(d[i], d[i + 1], d[i + 2])) < 2.4 ? 3 : 2;
  }
  // the dark parts, one by one, and what each one's edge touches (looking 3 px out, past the soft edge)
  const part = new Int32Array(N).fill(-1), P = [], near4 = k => { const x = k % w, o = []; if (x > 0) o.push(k - 1); if (x < w - 1) o.push(k + 1); if (k >= w) o.push(k - w); if (k < N - w) o.push(k + w); return o; };
  for (let s = 0; s < N; s++) {
    const K = cls[s]; if ((K !== 1 && K !== 3) || part[s] >= 0) continue;
    const id = P.length, q = [s]; let n = 0, open = 0, col = 0; part[s] = id;
    while (q.length) {
      const k = q.pop(), x = k % w, y = (k / w) | 0; n++;
      for (const j of near4(k)) if (cls[j] === K && part[j] < 0) { part[j] = id; q.push(j); }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) { open++; continue; }
        if (cls[Y * w + X] === K) continue;
        const X3 = Math.min(w - 1, Math.max(0, x + dx * 3)), Y3 = Math.min(h - 1, Math.max(0, y + dy * 3)), c = cls[Y3 * w + X3];
        if (c === 0) open++; else if (c !== K) col++;
      }
    }
    P.push({ n, K, share: open / Math.max(1, open + col) });
  }
  const flip = P.map(p => p.n > N * 0.00008 && p.share > 0.62);
  const out = Buffer.from(d); let flipped = 0, lifted = 0;
  for (let k = 0; k < N; k++) {
    const i = k * 4; if (d[i + 3] < 4) continue;
    if (part[k] >= 0) {
      if (flip[part[k]] && cls[k] === 3) { const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]); let nl = (mx + mn) / 510;
        for (let g = 0; g < 16 && nl < 0.7 && contrast(lumOf(out[i], out[i + 1], out[i + 2])) < 2.8; g++) { nl += 0.03; hslLift(out, i, nl); } lifted++; }
      else if (flip[part[k]]) { const v = Math.round((0.96 - Math.max(d[i], d[i + 1], d[i + 2]) / 255 * 0.2) * 255); out[i] = out[i + 1] = out[i + 2] = v; flipped++; }
      continue;
    }
    // the soft edge of a turned part: whatever share of black was mixed in becomes white, so no dark rim is left
    const x = k % w, y = (k / w) | 0; let by = false, ref = 0;
    for (let Y = Math.max(0, y - 2); Y <= Math.min(h - 1, y + 2); Y++) for (let X = Math.max(0, x - 2); X <= Math.min(w - 1, x + 2); X++) {
      const j = Y * w + X; if (part[j] >= 0) { if (flip[part[j]] && cls[j] === 1) by = true; } else if (cls[j] === 2) ref = Math.max(ref, d[j * 4], d[j * 4 + 1], d[j * 4 + 2]);
    }
    const mx = Math.max(d[i], d[i + 1], d[i + 2]);
    if (by) { const t = cls[k] === 0 && mx < 110 ? 1 : ref ? Math.max(0, 1 - mx / ref) : 0; if (t > 0.04) { for (let c = 0; c < 3; c++) out[i + c] = Math.min(255, Math.round(d[i + c] + t * 240)); continue; } }
  }
  return { data: out, info: { flipped: vis ? +(flipped / vis).toFixed(2) : 0, lifted: vis ? +(lifted / vis).toFixed(2) : 0, parts: P.filter(p => p.n > N * 0.001).map(p => +p.share.toFixed(2)) } };
}
