// Team logo clean-up for the dashboard: makes every logo sit straight on the dark card.
// Pure JS on raw RGBA pixels, so it can be tested without any image library.
//  1. If the logo came on a solid backdrop (white square, black square...), that backdrop is
//     removed by flooding in from the edges, so colours inside the logo are left alone.
//  2. Empty margins are trimmed, so every logo fills its slot at the same visual size.
//  3. It reports how bright the logo is, so the page can add a soft light halo
//     to dark logos (black/navy marks) that would otherwise vanish on the dark card.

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
  let x0 = w, y0 = h, x1 = -1, y1 = -1, lum = 0, cov = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = at(x, y), a = d[i + 3];
    if (a < 24) continue;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    const L = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255;
    lum += L * a; cov += a;
  }
  if (x1 < 0) return null;                                       // nothing left: not a usable logo
  const pad = Math.round(Math.max(x1 - x0, y1 - y0) * 0.02);
  const box = { left: Math.max(0, x0 - pad), top: Math.max(0, y0 - pad) };
  box.width = Math.min(w, x1 + pad + 1) - box.left; box.height = Math.min(h, y1 + pad + 1) - box.top;
  const L = cov ? lum / cov : 1;
  return { data: d, box, removed, lum: +L.toFixed(3), dark: L < 0.3 };
}

// Make a cleaned logo read on the dark card without any glow:
//  - a logo that is mostly black/charcoal (a one-colour dark mark) becomes white, like a brand's "reverse" logo;
//  - otherwise deep colours (dark green, maroon, navy) are lifted to a readable lightness, keeping their hue.
//    Thin black outlines are left alone (they were drawn for white backgrounds and simply fade into the card).
export function liftLogo(src, w, h) {
  const d = Buffer.from(src);
  let vis = 0, blk = 0, lit = 0;
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3]; if (a < 128) continue; vis++;
    const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]);
    if (mx < 80 && mx - mn < 30) blk++;
    if (mx > 150) lit++;
  }
  const mono = vis && blk / vis > 0.55 && lit / vis < 0.12;   // mostly black and nothing bright: a one-colour dark mark
  let lifted = 0;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 8) continue;
    let r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, c = mx - mn;
    if (mono) { if (mx < 0.35 && c < 0.13) { const k = 0.93 - mx * 0.25; d[i] = d[i + 1] = d[i + 2] = Math.round(k * 255); } continue; }
    if (c < 0.12 || l >= 0.4) continue;                          // greys/blacks and already-bright colours stay
    const s = c / (1 - Math.abs(2 * l - 1));
    let hh = mx === r ? ((g - b) / c + 6) % 6 : mx === g ? (b - r) / c + 2 : (r - g) / c + 4;
    const L = 0.4 + (l - 0.4) * 0.35 + (0.4 - l) * 0.3 * 0;     // pull up to ~0.4, keeping a little of the original depth
    const nl = Math.max(L, l), C = (1 - Math.abs(2 * nl - 1)) * s, X = C * (1 - Math.abs(hh % 2 - 1)), m = nl - C / 2;
    const [r1, g1, b1] = hh < 1 ? [C, X, 0] : hh < 2 ? [X, C, 0] : hh < 3 ? [0, C, X] : hh < 4 ? [0, X, C] : hh < 5 ? [X, 0, C] : [C, 0, X];
    d[i] = Math.round((r1 + m) * 255); d[i + 1] = Math.round((g1 + m) * 255); d[i + 2] = Math.round((b1 + m) * 255); lifted++;
  }
  return { data: d, info: { mono, lifted: vis ? +(lifted / vis).toFixed(2) : 0 } };
}
