import { canvas, hash, noise, fbm, clamp, shade, Px, lerp } from './pix.mjs';
import { LEAF, BARK } from './themes.mjs';
import { handsAt } from './cues.mjs';
const INK = '#1a1230', SKIN = ['#c97a5c', '#efab82', '#ffd3a8'], HAIR = ['#2a1530', '#4a2540', '#7a3f50'], COAT = ['#0f4a5a', '#1b7a80', '#35aba0', '#7fdcc0'], PACK = ['#6b2f22', '#a8542b', '#dc863a', '#f8bf62'], ROLL = ['#8f8aa8', '#d5cfe0', '#ffffff'], RED = ['#7d1238', '#c9243f', '#f2504a', '#ff8f6b'], PANT = ['#2b2547', '#443a66', '#655a8c'], BOOT = ['#3a1c22', '#6a3830'];
export const CW = 56, CH = 64, CX = 28, CY = 54;   // 主人公の絵の大きさと、足元の位置

/** 頭。look: 0 横顔 / 2 後ろ頭（壁を見上げる）。横顔は鼻とまげを輪郭からはみ出させ、小さくても向きを読めるようにする */
function head(p, x, y, look, dir, up = 0) {
  if (look === 2) { p.disc(x, y, 6, 5.6, HAIR, 0.05).disc(x, y - 7, 2.6, 2.2, HAIR, 0.15).rect(x - 5, y - 1, 11, 2, RED[2]).rect(x - 5, y + 1, 11, 1, RED[1]).rect(x - 1, y - 5, 3, 1, RED[2]).rect(x - 3, y + 4, 7, 1, SKIN[0]); return p; }
  const d = dir;
  p.disc(x, y, 6, 5.6, HAIR, 0.05).disc(x - d * 5, y - 6, 2.7, 2.4, HAIR, 0.15).set(x - d * 3, y - 4, RED[2]).set(x - d * 4, y - 4, RED[2]);
  p.disc(x + d * 2, y + 1.6, 4, 3.6, SKIN, 0.18); for (let i = -5; i <= 5; i++) p.set(x + i, y - 2 - (up && i * d > 1 ? 1 : 0), RED[2]); for (let i = -5; i <= 5; i++) p.set(x + i, y - 1 - (up && i * d > 1 ? 1 : 0), i * d > 0 ? RED[1] : RED[0]);
  p.rect(x + d * 3 - (d < 0 ? 0 : 0), y + 1 - up, 1, 2, INK).rect(x + d * 6, y + 2 - up, 1, 1, SKIN[2]).set(x + d * 7, y + 2 - up, SKIN[1]).set(x + d * 1, y + 3, '#f58a78').set(x + d * 4, y + 4, SKIN[0]).set(x - d * 1, y + 1, HAIR[1]).set(x - d * 1, y + 2, HAIR[1]);
  return p;
}
/** 主人公を1コマ描く。s は物理の状態、side は頭の向き */
export function hero(p0, side = 0, t = 0, stemX = null) {
  const p = new Px(CW, CH), f = p0.face, st = p0.st;
  if (st === 'climb' || st === 'mantle' || st === 'slip') {
    // 後ろ姿。手は壁に固定した高さから逆算するので、ホールドに必ず重なる
    const b = st === 'slip' ? 0 : p0.b, hs = handsAt(b), pull = b / 7.4, sway = st === 'climb' ? Math.sin(pull * Math.PI) * 1.2 : 0, x = CX + Math.round(sway), y = CY;
    const lift = st === 'mantle' ? clamp(p0.tm / 0.42) : 0, hand = i => { let h = hs[i].h - b; if (st === 'slip') h = 33 + Math.sin(p0.tm * 40 + i * 2) * 2; if (lift) h = lerp(h, 13, lift); return [CX + (i ? 5 : -5) + (lift ? (i ? 5 : -5) * lift : 0) - (i ? 0 : 1), CY - h + 1]; };
    const feet = i => { const u = ((pull + i) % 2) / 2, lx = x + (i ? 4 : -5); return [lx + (i ? 1 : -1), y - 1 - (st === 'climb' ? (1 - u) * 9 : lift * 6 * (i ? 1 : 0.2)) + (st === 'slip' ? Math.sin(p0.tm * 50 + i * 3) : 0)]; };
    for (const i of [0, 1]) { const [fx, fy] = feet(i); p.limb(x + (i ? 2 : -3), y - 11, fx, fy - 2, i ? -0.3 : 0.3, 4, PANT[1], PANT[0]).rect(Math.round(fx) - 2, Math.round(fy) - 2, 4, 3, BOOT[1]).rect(Math.round(fx) - 2, Math.round(fy), 4, 1, BOOT[0]); }
    for (const i of [0, 1]) { const [hx, hy] = hand(i); p.limb(x + (i ? 5 : -6), y - 19, hx, hy + 2, i ? 0.16 : -0.16, 3, COAT[2], COAT[1]); p.rect(Math.round(hx) - 1, Math.round(hy), 3, 3, SKIN[2]).set(Math.round(hx) + 1, Math.round(hy) + 2, SKIN[0]); }
    p.disc(x, y - 15, 6.4, 6, COAT).disc(x, y - 15, 4.8, 5.6, PACK).rect(x - 3, y - 13, 7, 1, PACK[0]).rect(x, y - 13, 1, 2, '#ffe28a').rect(x - 6, y - 21, 13, 2, ROLL[1]).rect(x - 6, y - 19, 13, 1, ROLL[0]).rect(x - 6, y - 22, 12, 1, ROLL[2]).rect(x - 4, y - 22, 1, 4, RED[1]).rect(x + 4, y - 22, 1, 4, RED[1]);
    head(p, x + (side && side !== 2 ? side : 0), y - 27, side && side !== 2 ? 0 : 2, side || 1, 1); return p.outline(INK).canvas();
  }
  const air = st === 'air', go = Math.abs(p0.vx) > 8 && !air, ph = p0.run / 7.2, bob = go ? Math.abs(Math.sin(ph)) * 1.6 : Math.sin(t * 2.6) * 0.5 + 0.4, x = CX, y = CY - Math.round(bob), lean = go ? f * 1 : 0;
  const foot = i => air ? [x + f * (i ? 4 : -4), CY - (p0.vy < 0 ? (i ? 5 : 1) : (i ? 2 : 4))] : go ? [x + f * Math.cos(ph + i * Math.PI) * 6.5, CY - Math.max(0, Math.sin(ph + i * Math.PI)) * 5] : [x + (i ? 2 : -3), CY];
  const leg = i => { const [a, b] = foot(i); p.limb(x + (i ? 1 : -1), y - 10, a, b - 2, f * (go || air ? -0.22 : 0), 4, PANT[i ? 2 : 1], PANT[i ? 1 : 0]).rect(Math.round(a) - 2 + (f > 0 ? 0 : -1), Math.round(b) - 2, 5, 2, BOOT[1]).rect(Math.round(a) - 2 + (f > 0 ? 0 : -1), Math.round(b), 5, 1, BOOT[0]); };
  const arm = i => { const a = air ? (i ? 2.4 : -2.2) : go ? Math.cos(ph + (i ? 0 : Math.PI)) * 0.9 : 0.12 * (i ? 1 : -1), sx = x + lean + (i ? 0 : 1) * f; const ex = sx + Math.sin(a) * f * 7, ey = y - 18 + Math.cos(a) * 7; p.limb(sx, y - 18, ex, ey, -f * 0.12, 3, COAT[i ? 3 : 1], COAT[i ? 2 : 0]).rect(Math.round(ex) - 1, Math.round(ey), 3, 2, SKIN[i ? 2 : 1]); };
  arm(0); leg(0); p.disc(x - f * 6 + lean, y - 15, 4, 6, PACK).rect(x - f * 7 + lean - 1, y - 13, 4, 1, PACK[0]).disc(x - f * 6 + lean, y - 22, 4, 2, ROLL).rect(x - f * 6 + lean, y - 23, 1, 4, RED[1]);
  leg(1); p.disc(x + lean, y - 14.5, 4.8, 6, COAT).rect(x + lean - 4, y - 10, 9, 1, BOOT[1]).set(x + lean + f * 2, y - 10, '#ffe28a').rect(x + lean - 3, y - 20, 7, 2, RED[2]).rect(x + lean - 3, y - 19, 7, 1, RED[1]); arm(1);
  const d = side === 1 || side === -1 ? side : f; head(p, x + lean * 2, y - 26, side === 2 ? 2 : 0, d, side && side !== 2 ? 1 : 0); return p.outline(INK).canvas();
}
/** 首から流れるマフラー。前の節を追いかける鎖で動かす */
export class Scarf {
  constructor() { this.q = null; }
  update(x, y, wind) { if (!this.q || Math.hypot(this.q[0][0] - x, this.q[0][1] - y) > 60) this.q = Array.from({ length: 8 }, (_, i) => [x, y + i]); this.q[0] = [x, y]; this.ph = (this.ph ?? 0) + 0.16; for (let i = 1; i < 8; i++) { const a = this.q[i - 1], b = this.q[i]; b[0] += wind * 0.55; b[1] += 0.42 + Math.sin(this.ph - i * 0.8) * 0.5; const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, m = 2.7; if (l > m) { b[0] = a[0] + dx / l * m; b[1] = a[1] + dy / l * m; } } }
  draw(g, ox, oy) { if (!this.q) return; const dots = (c, r, o) => { g.fillStyle = c; for (let i = 1; i < 8; i++) for (let u = 0; u < 1; u += 0.34) { const x = lerp(this.q[i - 1][0], this.q[i][0], u), y = lerp(this.q[i - 1][1], this.q[i][1], u); g.fillRect(Math.round(x - ox) - r, Math.round(y - oy) - r + o, r * 2 + 1, r * 2 + 1); } }; dots(INK, 2, 0); dots(RED[1], 1, 0); dots(RED[2], 0, -1); }
}
const WOOL = ['#8d86b0', '#c3bfd8', '#ece9f2', '#ffffff'], HORN = ['#5b3d38', '#93694c', '#cfa270'];
export const GW = 44, GH = 40, GX = 22, GY = 34;
/** 山羊。hop: 跳んでいる割合 0〜1、look: 振り返り */
export function goat(dir = 1, hop = 0, t = 0, back = false) {
  const p = new Px(GW, GH), f = dir, air = hop > 0 && hop < 1, x = GX, y = GY, br = air ? 0 : Math.sin(t * 3) * 0.4, str = air ? Math.sin(hop * Math.PI) : 0;
  for (const [i, lx, k] of [[0, -6, 0], [1, 4, 0], [2, -4, 1], [3, 6, 1]]) { const front = lx > 0, sw = str * (front ? 5 : -4); p.line(x + f * lx, y - 8, x + f * (lx + sw), y - 1 - str * (front ? 4 : 1), 2, WOOL[k ? 2 : 1]).rect(Math.round(x + f * (lx + sw)) - (f < 0 ? 1 : 0), Math.round(y - 1 - str * (front ? 4 : 1)), 2, 1, INK); }
  p.disc(x, y - 11 + br, 9, 5.4, WOOL).disc(x - f * 5, y - 11.5 + br, 4.6, 5, WOOL).disc(x - f * 9, y - 14, 2, 1.6, WOOL); for (let i = -6; i < 6; i += 3) p.set(x + i, y - 7 + (i & 1), WOOL[0]).set(x + i + 1, y - 10, WOOL[1]);
  const hd = back ? -f : f, hx = x + f * 8 + (back ? -f * 1 : 0), hy = y - 19 + br - str * 2; p.line(x + f * 6, y - 14, hx, hy + 2, 5, WOOL[2], WOOL[1]);
  p.disc(hx + hd * 2, hy, 4.2, 3.2, WOOL, 0.1).rect(hx + hd * 5, Math.round(hy), 2, 2, '#f2b9ae').set(hx + hd * 6, hy, INK).set(hx + hd * 2, hy - 1, INK).set(hx + hd * 2, hy, INK).line(hx + hd * 3, hy + 4, hx + hd * 3, hy + 6, 1, WOOL[1]);
  p.line(hx, hy - 3, hx - hd * 3, hy - 7, 2, HORN[1], HORN[0]).line(hx - hd * 3, hy - 7, hx - hd * 6, hy - 6, 2, HORN[2], HORN[1]).line(hx - hd * 1, hy - 1, hx - hd * 4, hy, 1, WOOL[1]);
  p.line(x + f * 5, y - 15, x + f * 8, y - 11, 2, RED[2]).rect(x + f * 7, y - 11, 3, 3, '#ffcf4a').set(x + f * 7 + 1, y - 8, '#a86a1c'); return p.outline(INK).canvas();
}

// ───── 植物と小物 ─────
const cache = new Map(), keep = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
/** 葉のかたまり: 球の丸みに葉の粒を混ぜて明るさを決める */
function foliage(p, blobs, ramp, seed) {
  const all = [...blobs].sort((a, b) => a[1] - b[1]);
  for (const [cx, cy, r, ry = r * 0.82] of all) for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
    const u = (x - cx) / r, v = (y - cy) / ry, n = noise(x / 2.6, y / 2.2, seed), d = u * u + v * v + (n - 0.5) * 0.42; if (d > 1) continue;
    p.set(x, y, shade(ramp, 0.5 - u * 0.24 - v * 0.42 + (n - 0.5) * 0.62 - (d > 0.8 && v > 0 ? 0.2 : 0), x, y, 0.6));
  }
}
export function pine(h, tone, snow) {
  return keep(`pine${h}${tone}${snow}`, () => {
    const w = Math.round(h * 0.62), p = new Px(w + 6, h + 6), cx = (w + 6) / 2, R = LEAF[tone], n = Math.max(4, Math.round(h / 12));
    p.line(cx, h * 0.4, cx, h + 3, Math.max(3, Math.round(h / 16)), BARK[2], BARK[0]);
    for (let i = n - 1; i >= 0; i--) {   // 下の枝から重ねる
      const top = 3 + i * (h * 0.8) / n, len = h * 0.8 / n * 1.75, half = lerp(h * 0.09, w * 0.5, (i + 0.6) / n);
      for (let y = 0; y < len; y++) { const u = y / len, hw = half * u ** 0.85; for (let x = -Math.ceil(hw) - 2; x <= hw + 2; x++) { const e = noise((cx + x) / 2, (top + y) / 3 + i * 9, h) * 4 - 1.4; if (Math.abs(x) > hw + e || (u > 0.82 && hash(x, y, i + h) > 1.9 - u * 1.1)) continue;
        let v = 0.62 - x / (half + 1) * 0.3 - u * 0.52 + (noise((cx + x) / 1.6, (top + y) / 2.4, i) - 0.5) * 0.55; if (snow && u < 0.5 + noise(x / 3, i, 5) * 0.4 && x < hw * 0.75) { p.set(cx + x, top + y, shade(['#5b78ae', '#93aed4', '#cfdff0', '#ffffff'], v + 0.25, x, y, 0.5)); continue; } p.set(cx + x, top + y, shade(R, v, x, y, 0.6)); } }
    }
    return p.outline(R[0]).canvas();
  });
}
export function tree(h, tone, seed = h) {
  return keep(`tree${h}${tone}`, () => {
    const w = Math.round(h * 1.05), p = new Px(w + 10, h + 6), cx = (w + 10) / 2, r = h * 0.21, blobs = [];
    for (let y = Math.round(h * 0.4); y < h + 3; y++) { const u = (y - h * 0.4) / (h * 0.6), hw = h * 0.035 + u ** 5 * h * 0.05 + 1.2, o = Math.sin(y / 14 + seed) * 2; for (let x = -hw; x <= hw; x++) p.set(cx + x + o, y, shade(BARK, 0.5 - x / hw * 0.4 + (noise(x, y / 5, 3) - 0.5) * 0.5, x | 0, y, 0.5)); }
    for (const [a, b] of [[-0.24, 0.34], [0.25, 0.3]]) p.line(cx, h * 0.58, cx + w * a, h * b, 2, BARK[2], BARK[0]);
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, q = 0.72 + hash(i, seed) * 0.4; blobs.push([cx + Math.cos(a) * w * 0.29, h * 0.29 + Math.sin(a) * h * 0.13, r * q]); } blobs.push([cx, h * 0.22, r * 1.15], [cx - w * 0.12, h * 0.32, r]);
    foliage(p, blobs, LEAF[tone], seed); return p.outline(LEAF[tone][0]).canvas();
  });
}
export function bush(s, tone, snow) { return keep(`bush${s}${tone}${snow}`, () => { const p = new Px(s * 2 + 12, s + 8), c = s + 6; foliage(p, [[c - s * 0.55, s * 0.72, s * 0.45], [c + s * 0.55, s * 0.75, s * 0.42], [c, s * 0.5, s * 0.58], [c, s * 0.85, s * 0.6]], LEAF[tone], s); for (let i = 0; i < s / 2.4; i++) { const x = c + (hash(i, s) - 0.5) * s * 1.5, y = s * (0.25 + hash(i, s, 2) * 0.6); if (p.get(Math.round(x), Math.round(y))) { const q = snow ? ['#fff', '#cfdff0'] : hash(i, 5) > 0.5 ? ['#fff3d8', '#ffb4a2'] : ['#ffd9ec', '#f07fa8']; p.set(x, y, '#ffffff').set(x + 1, y, snow ? '#cfdff0' : q[1]).set(x, y + 1, snow ? '#cfdff0' : q[0]); } } return p.outline(LEAF[tone][0]).canvas(); }); }
export function fern(s, tone) { return keep(`fern${s}${tone}`, () => { const p = new Px(s * 3 + 6, s + 8), c = p.w / 2, L = LEAF[tone]; for (let i = -4; i <= 4; i++) { const a = i * 0.36; for (let u = 0; u < 1; u += 0.03) { const x = c + Math.sin(a) * u * s * 1.35, y = s + 5 - Math.cos(a * 0.8) * u * s * 1.05 + u * u * Math.abs(i) * s * 0.12, w = (1 - u) * s * 0.17 + 0.6; p.line(x, y - w * 0.4, x, y + w, 1, L[2 + ((i + 5) % 2) + (u > 0.6 ? 1 : 0)]); } } return p.outline(L[0]).canvas(); }); }
export function dead(h, snow) { return keep(`dead${h}`, () => { const p = new Px(h, h + 6), c = h / 2, br = (x, y, a, l, w) => { if (l < 3) return; const X = x + Math.sin(a) * l, Y = y - Math.cos(a) * l; p.line(x, y, X, Y, Math.max(1, Math.round(w)), BARK[1], BARK[0]); if (w > 1.4 && snow) p.line(x - 1, y - 1, X - 1, Y - 1, 1, '#a5bde0'); br(X, Y, a - 0.42 - hash(l | 0, 1) * 0.2, l * 0.68, w * 0.66); br(X, Y, a + 0.5, l * 0.62, w * 0.6); }; br(c, h + 4, 0.06, h * 0.34, 4); return p.canvas(); }); }
export function boulder(s, ramp, snow) { return keep(`rock${s}${ramp[3]}`, () => { const p = new Px(s * 2 + 8, s + 8), c = p.w / 2; for (let y = 2; y < s + 5; y++) for (let x = 2; x < p.w - 2; x++) { const u = (x - c) / s, v = (y - s - 4) / s, d = Math.max(Math.abs(u) * 0.95, -v) * 0.6 + (Math.abs(u) - v) * 0.35 + (noise(x / 5, y / 5, s) - 0.5) * 0.2; if (d < 0.9) p.set(x, y, snow && v < -0.55 + noise(x / 4, 2) * 0.25 ? '#e4eef8' : shade(ramp, 0.62 - u * 0.3 + (v + 0.5) * -0.25 + (fbm(x / 5, y / 4, 4) - 0.5) * 0.5, x, y)); } return p.outline(ramp[0]).canvas(); }); }
export function sign() { return keep('sign', () => { const p = new Px(30, 30); p.rect(14, 10, 3, 19, BARK[2]).rect(16, 10, 1, 19, BARK[0]).rect(3, 4, 23, 11, BARK[3]).rect(3, 4, 23, 1, BARK[4]).rect(3, 14, 23, 1, BARK[1]).rect(3, 9, 23, 1, BARK[2]); p.line(14, 12, 14, 6, 1, '#fff4d0').line(14, 6, 11, 9, 1, '#fff4d0').line(14, 6, 17, 9, 1, '#fff4d0'); return p.outline(INK).canvas(); }); }
export function lantern(on = 0) { return keep('lamp' + on, () => { const p = new Px(16, 40), c = 7; p.rect(c, 4, 2, 35, BARK[2]).rect(c + 1, 4, 1, 35, BARK[0]).rect(c, 4, 6, 2, BARK[3]).rect(c + 4, 6, 1, 2, BARK[1]); p.rect(c + 1, 8, 7, 1, '#4b3b52').rect(c + 1, 9, 7, 7, ['#ffb03c', '#ffc65c', '#ff9c32'][on]).rect(c + 3, 10, 3, 5, '#fff3b8').rect(c + 1, 16, 7, 1, '#4b3b52').rect(c + 1, 9, 1, 7, '#7a4a3a').rect(c + 7, 9, 1, 7, '#7a4a3a'); return p.outline(INK).canvas(); }); }
export function flower(t) { const f = Math.floor(t * 4) % 4; return keep('flower' + f, () => { const p = new Px(21, 23), y = 9 + [0, 0, 1, 0][f]; p.line(10, y + 4, 10, 21, 1, '#3f8842').disc(7, 18, 2.6, 1.5, LEAF.green).disc(13, 17, 2.6, 1.5, LEAF.green); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.3; p.disc(10 + Math.cos(a) * 4.6, y + Math.sin(a) * 4, 2.7, 2.3, ['#a9b4ee', '#e6e9ff', '#ffffff'], 0.2); } p.disc(10, y, 2.4, 2.1, ['#e08a2c', '#ffd34a', '#fff0a0']); return p.outline('#2b2f6a').canvas(); }); }
/** 頂上の鐘 */
export function bell(swing) { const a = Math.round(clamp(swing, -1, 1) * 3); return keep('bell' + a, () => { const p = new Px(54, 62); for (const x of [8, 43]) p.rect(x, 12, 4, 49, RED[1]).rect(x + 3, 12, 1, 49, RED[0]).rect(x, 12, 1, 49, RED[2]).rect(x - 1, 57, 6, 4, '#4b3b52'); for (let x = 1; x < 53; x++) { const s = Math.round((Math.abs(x - 27) / 26) ** 3 * -4); p.rect(x, 7 + s, 1, 4, RED[2]).rect(x, 11 + s, 1, 1, RED[0]).rect(x, 5 + s, 1, 2, '#3b2b46'); } p.rect(8, 17, 39, 3, RED[1]).rect(8, 17, 39, 1, RED[2]).rect(26, 20, 2, 4, BARK[3]); for (let y = 0; y < 17; y++) { const o = a * y / 14, hw = 5 + (y / 16) ** 3 * 4 + (y < 3 ? y - 3 : 0); for (let x = -hw; x <= hw; x++) p.set(27 + x + o, 24 + y, shade(['#7a4516', '#b87322', '#eeb23c', '#ffe58a'], 0.62 - x / hw * 0.4 - (y === 13 ? 0.3 : 0), x | 0, y, 0.4)); } p.rect(26 + a * 1.4, 41, 3, 3, '#7a4516'); return p.outline(INK).canvas(); }); }
