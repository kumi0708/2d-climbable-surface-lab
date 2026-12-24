import { canvas, hash, noise, fbm, clamp, smooth, shade, bayer, rgb, mix, Px } from './pix.mjs';
import { THEMES } from './themes.mjs';
const paint = (w, h, f) => { const c = canvas(w, h), g = c.getContext('2d'), im = g.createImageData(c.width, c.height); for (let y = 0, i = 0; y < c.height; y++) for (let x = 0; x < c.width; x++, i += 4) { const v = f(x, y); if (v) { const q = rgb(v); im.data[i] = q[0]; im.data[i + 1] = q[1]; im.data[i + 2] = q[2]; im.data[i + 3] = 255; } } g.putImageData(im, 0, 0); return c; };

function sky(th, w, h) {
  const night = !!th.moon, [sx, sy] = night ? th.moon : th.sun, X = w * sx, Y = h * sy;
  return paint(w, h, (x, y) => {
    const d = Math.hypot(x - X, y - Y), t = y / h;
    if (night) {
      if (d < 15) { const m = fbm(x / 6, y / 6, 3) - (x - X) * 0.012; return shade(['#a9bfe0', '#d5e2f4', '#f4f8ff', '#ffffff'], 0.55 + m * 0.5 - 0.2 + (d > 13 ? -0.2 : 0), x, y, 0.6); }
      const s = hash(x, y, 77); if (s > 0.9978 && t < 0.75) return s > 0.9993 ? '#ffffff' : s > 0.9987 ? '#c9d9ff' : '#7f95cc';
      // オーロラ: ゆるく曲がる帯を縦に引きのばす
      const band = 0.24 * h + Math.sin(x / 47) * 15 + (noise(x / 60, 1, 5) - 0.5) * 50, a = y > band - 60 ? Math.exp(-Math.abs(y - band) / (y < band ? 34 : 7)) * (0.35 + 0.65 * noise(x / 5, y / 90, 8)) : 0;
      if (a > 0.32 + bayer(x, y) * 0.35 && d > 34) return shade(['#1d4a6c', '#26808a', '#45b89c', '#a4efc0'], clamp((a - 0.2) * 1.15), x, y);
      return shade(th.sky, clamp(t * 0.95 + 0.42 * Math.exp(-d / 26) + 0.12 * Math.exp(-d / 90)), x, y, 1);
    }
    if (d < 17) return d < 15.5 ? th.sun[2] : th.sun[3];
    const ray = Math.max(0, noise(Math.atan2(y - Y, x - X) * 5, 0, 4) - 0.45) * smooth(200, 20, d);
    if (d < 25 + bayer(x, y) * 6) return mix(th.sun[3], th.sky.at(-1), 0.35);
    return shade(th.sky, clamp(t * 1.06 + 0.5 * Math.exp(-d / 42) + ray * 0.5), x, y, 1);
  });
}
/** 積雲の帯。丸いかたまりを重ね、上を明るくする */
function clouds(th, w, h, seed) {
  const p = new Px(w, h), puffs = [];
  for (let i = 0; i < w / 95; i++) { const cx = (i + 0.2 + hash(i, seed) * 0.6) * 95, cy = h * (0.35 + hash(i, seed, 2) * 0.45), s = 7 + hash(i, seed, 3) * 13; for (let k = -4; k <= 4; k++) { const r = s * (1 - Math.abs(k) / 5.4) * (0.75 + hash(i, k + 9, seed) * 0.5); puffs.push([cx + k * s * 0.7, cy - r * 0.55, r, cy]); } }
  for (const [cx, cy, r, base] of puffs) for (let y = Math.floor(cy - r); y <= Math.min(base, cy + r); y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) { const u = (x - cx) / r, v = (y - cy) / r, d = u * u + v * v + (noise(x / 3, y / 3, seed) - 0.5) * 0.3; if (d > 1) continue; const t = 0.62 - v * 0.42 + u * 0.16 - smooth(base - r * 0.8, base, y) * 0.3; p.set(x, y, shade(th.cloud, t, x, y, 0.8)); }
  return p.canvas();
}
/** 山並み1枚。尾根の線から下へ、左右の斜面で明暗を分け、頂には雪をのせる */
function hills(th, k, w, h) {
  const R = th.hills[k], amp = [95, 72, 50][k], base = h * [0.6, 0.72, 0.87][k], f = [150, 105, 72][k], line = x => { const n = 1 - Math.abs(fbm(x / f + k * 31, 3.3, 60 + k, 5) * 2 - 1); return base - (n ** 1.6) * amp - (noise(x / 9, 2, k) - 0.5) * 5; };
  return paint(w, h, (x, y) => {
    const top = line(x); if (y < top) return null; const d = y - top, slope = line(x + 5) - line(x - 5) + (noise(x / 8, y / 11, k + 4) - 0.5) * 11;
    const hz = smooth(base - amp * 0.35, base + 34, y); if (hz > 0.9 + bayer(x, y) * 0.2) return mix(R[1], th.haze, k === 2 ? 0.12 : 0.3);
    const snow = th.tree !== 'tree' && k < 2 && d < (base - top) * 0.42 - 6 + (noise(x / 5, y / 7, 7) - 0.5) * 22;
    if (snow) return slope > bayer(x, y) * 6 ? R[2] : R[3]; return slope > bayer(x, y) * 7 ? R[0] : mix(R[1], th.haze, hz * 0.22);
  });
}
export class Backdrop {
  constructor(id, w, h) { const th = THEMES[id]; this.w = w; this.sky = sky(th, w, h); this.cloud = [0, 1].map(i => clouds(th, w * 2, Math.round(h * 0.42), 5 + i * 8)); this.hill = [0, 1, 2].map(k => hills(th, k, w + 460, h)); this.night = !!th.moon; }
  draw(g, cx, cy, my, t) {
    g.drawImage(this.sky, 0, 0); const cl = (i, y, v) => { const W = this.w * 2, o = Math.round((t * v + cx * (0.04 + i * 0.05)) % W); g.drawImage(this.cloud[i], -o, y); g.drawImage(this.cloud[i], W - o, y); };
    const lift = (my - cy) / my; cl(0, Math.round(-8 + lift * 8), 1.6);
    this.hill.forEach((c, k) => { g.drawImage(c, -Math.round(Math.min(455, cx * (0.1 + k * 0.11))), Math.round(lift * (10 + k * 26)) - k * 2); if (k === 0) cl(1, Math.round(40 + lift * 18), 3.2); });
  }
}
