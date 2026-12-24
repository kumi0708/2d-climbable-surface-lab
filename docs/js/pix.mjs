// ドット絵の道具箱: 乱数、ノイズ、ディザ、画素バッファ
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
export const hash = (x, y = 0, s = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
export const lerp = (a, b, u) => a + (b - a) * u;
export function noise(x, y, s = 0) {
  const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return lerp(lerp(hash(X, Y, s), hash(X + 1, Y, s), a), lerp(hash(X, Y + 1, s), hash(X + 1, Y + 1, s), a), b);
}
export const fbm = (x, y, s = 0, o = 4) => { let v = 0, a = 0.5, n = 0; for (let i = 0; i < o; i++) { v += noise(x, y, s + i) * a; n += a; a /= 2; x *= 2.03; y *= 2.03; } return v / n; };
const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16 - 0.5);
export const bayer = (x, y) => B[(y & 3) * 4 + (x & 3)];
const memo = new Map();
export const rgb = h => { let v = memo.get(h); if (!v) { v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); memo.set(h, v); } return v; };
export const mix = (a, b, u) => '#' + rgb(a).map((v, i) => Math.round(lerp(v, rgb(b)[i], u)).toString(16).padStart(2, '0')).join('');
/** 0〜1 の明るさを、ディザをかけて色の段に割り当てる */
export const shade = (ramp, t, x, y, d = 0.9) => ramp[clamp(Math.round(t * (ramp.length - 1) + bayer(x, y) * d), 0, ramp.length - 1)];

/** 1画素ずつ塗るバッファ。最後に縁取りしてキャンバスにする */
export class Px {
  constructor(w, h) { this.w = w; this.h = h; this.c = new Array(w * h).fill(null); }
  set(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h && c) this.c[y * this.w + x] = c; return this; }
  get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.c[y * this.w + x] : null; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); return this; }
  /** 左上から光が当たる丸み */
  disc(cx, cy, rx, ry, ramp, bias = 0, d = 0.35) {
    if (typeof ramp === 'string') ramp = [ramp];
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const u = (x - cx) / rx, v = (y - cy) / ry; if (u * u + v * v <= 1.02) this.set(x, y, shade(ramp, 0.55 - u * 0.32 - v * 0.42 + bias, x, y, d)); }
    return this;
  }
  line(x0, y0, x1, y1, w, c, dark) {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2) || 1, r = (w - 1) / 2;
    for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), y = lerp(y0, y1, i / n); for (let a = 0; a < w; a++) for (let b = 0; b < w; b++) this.set(Math.round(x - r) + a, Math.round(y - r) + b, dark && (a === w - 1) ? dark : c); }
    return this;
  }
  /** 関節が1つある手足。bend は曲がる向きと量 */
  limb(x0, y0, x1, y1, bend, w, c, dark) { const mx = (x0 + x1) / 2 - (y1 - y0) * bend, my = (y0 + y1) / 2 + (x1 - x0) * bend; return this.line(x0, y0, mx, my, w, c, dark).line(mx, my, x1, y1, w, c, dark); }
  outline(col) { const o = this.c.slice(); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!this.get(x, y) && (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1))) o[y * this.w + x] = col; this.c = o; return this; }
  canvas(flip = false) {
    const cv = canvas(this.w, this.h), g = cv.getContext('2d'), im = g.createImageData(this.w, this.h);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const c = this.c[y * this.w + (flip ? this.w - 1 - x : x)]; if (c) { const q = rgb(c); im.data.set([q[0], q[1], q[2], 255], (y * this.w + x) * 4); } }
    g.putImageData(im, 0, 0); return cv;
  }
}
