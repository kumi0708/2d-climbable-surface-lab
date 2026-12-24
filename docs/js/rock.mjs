import { canvas, hash, noise, fbm, clamp, smooth, shade, bayer, rgb, Px } from './pix.mjs';
import { ROCKS, LEAF } from './themes.mjs';
import { holdHeights, paintPicks } from './cues.mjs';

/** いちばん近い石と2番目に近い石を探す。縦横で距離の測り方を変え、角ばった岩にする */
function stone(x, y, sx, sy, seed, out) {
  const gx = Math.floor(x / sx), gy = Math.floor(y / sy); let f1 = 1e9, f2 = 1e9, id = 0, ax = 0, ay = 0, bx = 0, by = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = gx + i, cy = gy + j, px = (cx + 0.12 + hash(cx, cy, seed) * 0.76 + (cy & 1) * 0.5) * sx, py = (cy + 0.12 + hash(cx, cy, seed + 1) * 0.76) * sy, dx = x - px, dy = (y - py) * sx / sy, adx = Math.abs(dx), ady = Math.abs(dy), d = Math.max(adx, ady) * 0.62 + (adx + ady) * 0.38;
    if (d < f1) { f2 = f1; bx = ax; by = ay; f1 = d; ax = px; ay = py; id = hash(cx, cy, seed + 2); } else if (d < f2) { f2 = d; bx = px; by = py; }
  }
  out.edge = f2 - f1; out.id = id; out.dx = (x - ax) / sx; out.dy = (y - ay) / sy; const l = Math.hypot(bx - ax, by - ay) || 1; out.side = ((bx - ax) + (by - ay)) / l; return out;
}
const S1 = {}, S2 = {};
/** 岩の明るさ。calm が 1 に近いほど細かい割れ目を消す（ホールドを埋もれさせないため） */
export function rockTone(x, y, crack = 1, calm = 0, seed = 7) {
  const wx = x + (noise(x / 23, y / 23, seed) - 0.5) * 15, wy = y + (noise(x / 21, y / 21, seed + 9) - 0.5) * 15;
  stone(wx, wy, 50, 66, seed, S1); stone(wx + 9, wy, 17, 25, seed + 20, S2);
  const a = S1.id * 6.283, b = S2.id * 6.283, keep = 1 - calm;
  // 石ごとに傾きを持たせ、左上からの光で面の明るさを変える
  let t = 0.47 + Math.cos(a) * 0.12 + (S1.dx * Math.cos(a) + S1.dy * Math.sin(a)) * 0.16 - S1.dy * 0.07 + (Math.cos(b) * 0.075 + (S2.dx * Math.cos(b) - S2.dy * 0.5) * 0.12) * (1 - calm * 0.65);
  const bevel = (e, w, k, s) => { if (e < 1.5) t -= 0.3 * k * crack; else if (e < w) t += (s < 0 ? 0.2 : -0.1) * k * (1 - (e - 1.5) / (w - 1.5)); };
  bevel(S2.edge, 4, 0.5 * keep, S2.side); bevel(S1.edge, 6.5, 1 - calm * 0.72, S1.side);
  // 大きな面の起伏と、斜めに走る地層
  t += (fbm(x / 95, y / 70, seed + 60, 3) - 0.5) * 0.42 + (Math.sin((y + x * 0.22 + noise(x / 40, y / 30, seed + 5) * 26) / 13) > 0.82 ? 0.05 : 0);
  return t + (fbm(x / 9, y / 6, seed + 40, 3) - 0.5) * 0.17 * (1 - calm * 0.4);
}
const put = (im, i, c, a = 255) => { const q = rgb(c); im.data[i] = q[0]; im.data[i + 1] = q[1]; im.data[i + 2] = q[2]; im.data[i + 3] = a; };

/** 岩壁を1枚焼く。topAt(x, y) はその画素の段 { d: 段の上端からの深さ, up: 次の段までの距離, side: 左右の端からの距離 } を返す */
export function bakeRock(w, h, kind, topAt, calmAt = () => 0, seed = 7) {
  const cv = canvas(w, h), g = cv.getContext('2d'), im = g.createImageData(cv.width, cv.height), R = ROCKS[kind];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const q = topAt(x, y); if (!q) continue;
    let t = rockTone(x, y, R.crack, calmAt(x, y), seed + (q.seed ?? 0));
    t += (q.lift ?? 0) - 0.3 * (1 - smooth(0, 13, q.d - 4)) - 0.24 * (1 - smooth(0, 24, q.up));   // 縁の下の影と、足場に接する影
    if (q.right < 9) t -= 0.2 * (1 - q.right / 9); if (q.left < 4) t += 0.2 * (1 - q.left / 4);
    let col = shade(R.ramp, clamp(t), x, y);
    if (R.moss) { const m = fbm(x / 26, y / 17, 90, 4) + 0.12 * (1 - smooth(0, 40, q.d)) + (S1.edge < 5 ? 0.05 : 0); if (m > 0.515 + bayer(x, y) * 0.05) col = shade(R.moss, clamp(t + (m - 0.5) * 0.9 + 0.02), x, y); }
    put(im, (y * cv.width + x) * 4, col);
  }
  g.putImageData(im, 0, 0); return cv;
}

// ───── 「登れる」と示す手がかり。壁とは別の絵にして、1つずつ外せるようにする ─────

/** 削れたホールド: 暗いくぼみ、壁の色、下縁の明るい欠けの3色 */
export function drawHolds(g, x, bottom, top, kind) {
  const R = ROCKS[kind].ramp, wall = bottom - top;
  for (const [k, h] of holdHeights(wall).entries()) {
    const cx = Math.round(x + (k & 1 ? 5 : -5)), y = Math.round(bottom - h), dot = (dx, dy, w, c, a = 1) => { g.globalAlpha = a; g.fillStyle = c; g.fillRect(cx + dx, y + dy, w, 1); };
    dot(-4, -2, 8, R[5], 0.45); dot(-5, -1, 1, R[5], 0.5); dot(4, -1, 1, R[5], 0.5);
    dot(-3, -1, 6, R[0]); dot(-4, 0, 8, R[0]); dot(-4, 1, 8, R[0]); dot(-3, 1, 5, R[1]); dot(-4, 2, 8, R[7]); dot(-3, 3, 6, R[6]); dot(-2, 4, 4, R[4], 0.7);
  }
  // 何人もが体を引き上げて、丸く擦れた上端。草や雪もここだけ消えている
  for (let i = -12; i <= 12; i++) for (let j = 3; j < 13 - Math.abs(i) * 0.15; j++) { g.fillStyle = shade(R, 0.36 + (noise(i / 3, j / 3, x) - 0.5) * 0.3, x + i, top + j); g.fillRect(x + i, top + j, 1, 1); }
  for (let i = -11; i <= 11; i++) { const d = 4 - Math.abs(i) * 0.28; g.globalAlpha = 1; g.fillStyle = R[7]; g.fillRect(x + i, top + 4, 1, Math.max(1, d * 0.5)); g.fillStyle = R[6]; g.fillRect(x + i, top + 4 + d * 0.5, 1, Math.max(1, d)); if (hash(i, 3) > 0.6) { g.fillStyle = R[1]; g.fillRect(x + i, top + 6 + d, 1, 2); } }
  g.globalAlpha = 1;
}

export const PAINT = ['#ffdd30', '#fff08a', '#d9a514'];   // 記事と同じ (255, 221, 48)
/** 黄色ペイント: 最初のホールド、3つおき、上端の縁 */
export function drawPaint(g, x, bottom, top) {
  const hs = holdHeights(bottom - top), splash = (cx, cy, w, h, seed) => {
    for (let j = -h; j <= h; j++) for (let i = -w; i <= w; i++) { const e = (i / w) ** 2 + (j / h) ** 2 + (noise(i / 2.2 + seed * 7, j / 2.2, seed) - 0.5) * 0.9; if (e < 0.92) { g.fillStyle = PAINT[e < 0.35 && hash(i, j, seed) > 0.72 ? 1 : (j > h * 0.4 && hash(i, j, seed) > 0.5) ? 2 : 0]; g.fillRect(cx + i, cy + j, 1, 1); } }
    for (const d of [-0.5, 0.1, 0.55]) { const n = Math.floor(hash(seed, d * 10) * 8) + 2; g.fillStyle = PAINT[0]; g.fillRect(Math.round(cx + d * w), cy + h - 1, 1, n); g.fillStyle = PAINT[2]; g.fillRect(Math.round(cx + d * w), cy + h - 1 + n, 1, 1); }
  };
  for (const k of paintPicks(hs.length)) splash(Math.round(x + (k & 1 ? 5 : -5)), Math.round(bottom - hs[k]) + 1, 8, 5, k + 3 + (x & 15));
  for (let i = -14; i <= 14; i++) { const n = 3 + Math.floor(noise(i / 3, x) * 3); g.fillStyle = PAINT[0]; g.fillRect(x + i, top - 1, 1, n + 1); g.fillStyle = PAINT[1]; if (hash(i, x) > 0.55) g.fillRect(x + i, top - 1, 1, 1); if (hash(i, x, 2) > 0.8) { g.fillStyle = PAINT[2]; g.fillRect(x + i, top + n, 1, 2 + hash(i, 8) * 5); } }
}

/** つたの葉1枚。r は向き */
const leafCache = new Map();
function leaf(tone, r, big) {
  const key = tone + r + big; if (leafCache.has(key)) return leafCache.get(key);
  const L = LEAF[tone], p = new Px(17, 17), n = big ? 6.4 : 5;
  // 付け根が丸く、先がとがった葉。中央に葉脈を通し、光の側と影の側で色を変える
  for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) { const a = r * 0.785, u = (x * Math.cos(a) + y * Math.sin(a)) / n, v = -x * Math.sin(a) + y * Math.cos(a); if (u < -0.9 || u > 1) continue; const w = n * 0.62 * Math.sqrt(Math.max(0, u + 0.9)) * (1 - u) * 0.95; if (Math.abs(v) <= w) p.set(8 + x, 8 + y, Math.abs(v) < 0.5 && u < 0.6 ? L[1] : L[clamp(Math.round(2.6 - (v * Math.cos(a) + x * 0.15 > 0 ? 0.8 : -0.6) - y * 0.1 + bayer(x, y) * 0.4), 1, 4)]); }
  const c = p.outline(L[0]).canvas(); leafCache.set(key, c); return c;
}
/** つたの茎の位置。手の間隔に合わせて約11pxおき */
export const stemsOf = (x, w) => { const n = Math.max(2, Math.round((w - 8) / 11) + 1); return Array.from({ length: n }, (_, i) => Math.round(x - (n - 1) * 5.5 + i * 11)); };
/** 茎だけを描く。地面から上端の縁まで切れ目なく通す */
export function drawStems(g, x, w, bottom, top, tone) {
  const c = tone === 'red' ? ['#2c1420', '#6d3a2c', '#a9693f', '#dba466'] : ['#14261d', '#4d5a2a', '#838a3c', '#bfc068'];
  for (const [i, sx] of stemsOf(x, w).entries()) for (let y = top - 2; y <= bottom; y++) { const o = Math.round(Math.sin(y / 13 + i * 2.1) * 1.6 + Math.sin(y / 5.3 + i) * 0.6), q = [0, 1, 2, 3, 0]; for (let k = 0; k < 5; k++) { g.fillStyle = c[q[k] === 3 && ((y + i * 5) % 9 < 2) ? 1 : q[k]]; g.fillRect(sx - 2 + o + k, y, 1, 1); } }
}
/** 葉の一覧。間をあけて茎を見せる。装飾のつたは茎なしでこれだけを使う */
export function leavesOf(x, w, bottom, top, tone, deco = false) {
  const out = [], st = deco ? Array.from({ length: Math.ceil(w / 6) }, (_, i) => x - w / 2 + i * 6) : stemsOf(x, w);
  st.forEach((sx, i) => { for (let y = top + (deco ? 0 : 1); y < bottom - 4; y += deco ? 7 : 10 + hash(sx, y) * 9) { if (deco && hash(sx, y, 5) > 0.62 * (1 - Math.abs(sx - x) / w)) continue; const s = hash(sx, y | 0, 1) > 0.5 ? 1 : -1; out.push({ x: Math.round(sx + s * (deco ? hash(y, sx) * 5 : 4)), y: Math.round(y), r: s > 0 ? (hash(y | 0, 2) > 0.5 ? 0 : 1) : (hash(y | 0, 3) > 0.5 ? 4 : 3), big: hash(sx, y | 0, 4) > 0.55, tone, ph: hash(sx, y | 0, 7) * 6.28, flower: !deco && tone === 'red' && hash(sx, y | 0, 9) > 0.86 }); } });
  return out;
}
const bloom = (() => { let c; return () => c ??= new Px(9, 9).disc(4, 2, 2, 1.6, '#fff4d0').disc(2, 4, 1.6, 2, '#ffe3a0').disc(6, 4, 1.6, 2, '#ffe3a0').disc(4, 6, 2, 1.6, '#ffc46b').rect(3, 3, 3, 3, '#f0803c').set(4, 4, '#fff').outline('#5a1c2c').canvas(); })();
export function drawLeaves(g, list, t, shake = null) {
  for (const l of list) {
    const near = shake ? Math.max(0, 1 - Math.hypot(l.x - shake.x, l.y - shake.y) / 26) : 0, sway = Math.sin(t * 1.7 + l.ph) * 0.7 + Math.sin(t * 19 + l.ph) * near * 2.2;
    g.drawImage(leaf(l.tone, l.r, l.big), Math.round(l.x + sway) - 8, l.y - 8 + (near > 0.4 ? 1 : 0)); if (l.flower) g.drawImage(bloom(), Math.round(l.x + sway) - 4, l.y - 1);
  }
}
/** 岩陰の光。周囲を dark 倍の暗さに落とし、登る列だけを残す。lit(x,y) が 0〜1 */
export function bakeLight(w, h, mask, dark, glow, lit) {
  const a = canvas(w, h), b = canvas(w, h), g = a.getContext('2d'), k = b.getContext('2d'), im = g.createImageData(a.width, a.height), jm = k.createImageData(a.width, a.height), src = mask.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, a.width, a.height).data;
  for (let y = 0, i = 0; y < a.height; y++) for (let x = 0; x < a.width; x++, i += 4) {
    if (!src[i + 3]) continue; const v = clamp(Math.round(clamp(lit(x, y)) * 5 + bayer(x, y) * 0.95) / 5);
    for (let c = 0; c < 3; c++) { im.data[i + c] = dark[c] + (255 - dark[c]) * v; jm.data[i + c] = glow[c] * v; } im.data[i + 3] = 255; jm.data[i + 3] = v ? 255 : 0;
  }
  g.putImageData(im, 0, 0); k.putImageData(jm, 0, 0); return { mul: a, add: b };
}
/** 斜めに差す日の光。登る列の上から下まで、地面側へ少し広げる */
export const shaftLit = (c, x, y, off = 0) => { const mid = c.x + off + (c.bottom - y) * 0.16 - 5, half = c.w / 2 + 13 + (y - c.top) * 0.05, u = 1 - smooth(half - 7, half + 5, Math.abs(x - mid)); return u * smooth(c.top - 46, c.top - 6, y) * (1 - smooth(c.bottom + 6, c.bottom + 20, y)); };
/** ランタンの丸い明かり */
export const lampLit = (lx, ly, r, x, y) => { const d = Math.hypot(x - lx, (y - ly) * 0.92) / r; return d < 1 ? (1 - d * d) ** 0.8 : 0; };
