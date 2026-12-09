// One-off: makes icons/spotify.png for the smart stack's music card from Spotify's own site icon (never redrawn).
// The icon is turned into a plain shape (the circle with the three sound waves cut out) so the page can tint it to the
// album colour. Skips when the file already exists.
import fs from 'node:fs';
const OUT = 'icons/spotify.png';
if (fs.existsSync(OUT) && !process.argv.includes('--force')) process.exit(0);
let sharp; try { sharp = (await import('sharp')).default; } catch { console.log('brand: no sharp'); process.exit(0); }
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';
const get = async u => { const r = await fetch(u, { headers: { 'user-agent': UA } }); if (!r.ok) throw new Error(u + ' HTTP ' + r.status); return r; };
const cands = [];
for (const page of ['https://open.spotify.com/', 'https://www.spotify.com/nz/']) {
  try {
    const h = await (await get(page)).text();
    for (const m of h.matchAll(/<link[^>]+rel=["'](?:apple-touch-icon|icon|shortcut icon)["'][^>]*>/gi)) {
      const href = (m[0].match(/href=["']([^"']+)["']/i) || [])[1], sz = +((m[0].match(/sizes=["'](\d+)/i) || [])[1] || 0);
      if (href && /\.png(\?|$)/i.test(href)) cands.push({ u: new URL(href, page).href, sz });
    }
  } catch (e) { console.log('brand:', e.message); }
}
cands.sort((a, b) => b.sz - a.sz);
for (const c of cands) {
  try {
    const { data, info } = await sharp(Buffer.from(await (await get(c.u)).arrayBuffer())).ensureAlpha().resize(256, 256, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).raw().toBuffer({ resolveWithObject: true });
    const W = info.width, H = info.height, at = (x, y) => (y * W + x) * 4, k = at(2, 2), corner = data[k + 3] > 200 ? [data[k], data[k + 1], data[k + 2]] : null;
    const out = Buffer.alloc(W * H * 4); let n = 0;
    for (let i = 0; i < W * H * 4; i += 4) {
      const a = data[i + 3], L = (.2126 * data[i] + .7152 * data[i + 1] + .0722 * data[i + 2]) / 255;
      // the logo is the green circle: keep pixels unlike the square's background (or bright enough on a transparent icon); the black waves drop out
      const keep = corner ? Math.abs(data[i] - corner[0]) + Math.abs(data[i + 1] - corner[1]) + Math.abs(data[i + 2] - corner[2]) > 90 : a > 128 && L > .22;
      out[i] = out[i + 1] = out[i + 2] = 255; out[i + 3] = keep ? a : 0; if (keep) n++;
    }
    if (n < W * H * .15) { console.log('brand: unusable icon', c.u); continue; }
    await sharp(out, { raw: { width: W, height: H, channels: 4 } }).trim().resize(192, 192, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toFile(OUT);
    console.log('brand: spotify icon from', c.u); break;
  } catch (e) { console.log('brand: failed', c.u, e.message); }
}
