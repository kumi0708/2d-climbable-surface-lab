import { canvas, hash, noise, clamp, smooth, shade, bayer, Px, lerp } from './pix.mjs';
import { THEMES, ROCKS } from './themes.mjs';
import * as R from './rock.mjs';
import * as S from './sprites.mjs';
import { Backdrop } from './sky.mjs';
export const CUES = ['vine', 'paint', 'hold', 'goat', 'light', 'look'];
const worlds = new Map();

/** ステージ全体を1度だけ焼く。手がかりは壁と別の絵なので、いつでも個別に外せる */
export function bakeWorld(lv) {
  if (worlds.has(lv.id)) return worlds.get(lv.id);
  const th = THEMES[lv.id], snow = !!th.moon, W = lv.W, H = lv.H, cols = Array.from({ length: W }, () => []);
  // 手前（低い段）から順に並んでいるので、列ごとに最初に見つかった段がその画素の岩になる
  lv.blocks.forEach((b, i) => { for (let x = 0; x < W; x++) if (x >= b.x0 - 6 && x <= b.x1 + 6) cols[x].push({ ...b, i }); });
  const topAt = (x, y) => { let up = 1e3; for (const b of cols[x]) { const e = (noise(y / 7, b.i, 3) - 0.35) * 9, l = x - b.x0 - e, r = b.x1 + e - x; if (l < 0 || r < 0) continue; if (b.top <= y) return { d: y - b.top, up, left: l, right: r, seed: b.i * 13, lift: 0.015 * b.i }; up = Math.min(up, b.top - y); } return null; };
  const calmAt = (x, y) => { let m = 0; for (const c of lv.climbs) { const dx = Math.abs(x - c.x) - c.w / 2; if (dx < 22 && y > c.top - 4 && y < c.bottom + 4) m = Math.max(m, 1 - smooth(4, 22, dx)); } return m; };
  const base = R.bakeRock(W, H, lv.rock, topAt, calmAt), g = base.getContext('2d');
  for (const d of lv.deco) R.drawLeaves(g, R.leavesOf(d.x, d.w, d.bottom, d.top, 'green', true), 0);
  for (const p of lv.props) prop(g, p, th, lv.rock, snow);
  for (const b of lv.blocks) ledge(g, b, th, snow, W);
  const lit = lv.climbs.filter(c => c.cues.light), lamps = snow ? lit.flatMap(c => [[c.x - 25, c.bottom - 26, 78], [c.x - 25, c.top - 26, 62]]) : [];
  const light = R.bakeLight(W, H, base, th.dark, th.glow, (x, y) => { let v = 0; if (snow) for (const [a, b, r] of lamps) { if (Math.abs(x - a) < r && Math.abs(y - b) < r * 1.1) v = Math.max(v, R.lampLit(a, b, r, x, y)); } else for (const c of lit) if (Math.abs(x - c.x) < 90 && y > c.top - 50 && y < c.bottom + 22) v = Math.max(v, R.shaftLit(c, x, y)); return v; });
  const layer = (c, f, pad = 34) => { const cv = canvas(c.w + pad * 2, c.bottom - c.top + 40), k = cv.getContext('2d'), ox = c.x - c.w / 2 - pad, oy = c.top - 14; k.translate(-ox, -oy); f(k); return { cv, x: ox, y: oy }; };
  const climbs = lv.climbs.map(c => ({ c, hold: c.cues.hold && layer(c, k => R.drawHolds(k, c.x, c.bottom, c.top, lv.rock)), paint: c.cues.paint && layer(c, k => R.drawPaint(k, c.x, c.bottom, c.top)), vine: c.cues.vine && layer(c, k => R.drawStems(k, c.x, c.w, c.bottom, c.top, 'red')), leaves: c.cues.vine ? R.leavesOf(c.x, c.w, c.bottom, c.top, 'red') : [], shaft: c.cues.light && !snow ? shaft(c, th.shaft) : null }));
  const nubs = lv.goat ? lv.stops.map(d => lv.path.point(d)).filter(([, y]) => !lv.blocks.some(b => Math.abs(b.top - y) < 1)) : [];
  const w = { lv, th, snow, base, light, climbs, lamps, nubs, nub: nub(lv.rock) }; worlds.set(lv.id, w); return w;
}
/** 空中に見える光の帯 */
function shaft(c, col) { const h = c.bottom - c.top + 100, cv = canvas(120, h), g = cv.getContext('2d'); g.fillStyle = col; for (let y = 0; y < h; y++) for (let x = 0; x < 120; x++) { const wy = c.top - 90 + y, mid = 60 + (c.bottom - wy) * 0.16 - 5, u = 1 - Math.abs(x - mid) / (c.w / 2 + 13); if (u > 0) { const a = smooth(0, 0.35, u) * smooth(0, 60, y) * smooth(0, 26, h - y) * (0.6 + 0.4 * noise((x - mid) / 4, 1, 2)); if (a > 0.3 + bayer(x, wy) * 0.6) { g.globalAlpha = a > 0.7 ? 0.15 : 0.09; g.fillRect(x, y, 1, 1); } } } return { cv, x: c.x - 60, y: c.top - 90 }; }
/** 山羊が立つ小さな岩の出っぱり。ホールドと見間違えないよう、上に草をのせる */
const NUB = ['#a9d65c', '#5c9f48', '#ffffff', '#a5bde0'];
export function nub(kind) { const q = ROCKS[kind].ramp, p = new Px(18, 9); for (let y = 0; y < 6; y++) for (let x = 0; x < 14 - y * 2; x++) p.set(2 + x + y, 1 + y, y < 2 ? NUB[(kind === 'night') * 2 + y] : q[3 - Math.floor(y / 2)]); return p.outline(q[0]).canvas(); }
function prop(g, p, th, rock, snow) {
  const c = { pine: () => S.pine(p.s, snow ? 'night' : 'pine', snow), tree: () => S.tree(p.s, 'tree'), bush: () => S.bush(p.s, snow ? 'night' : 'tree', snow), fern: () => S.fern(p.s, 'tree'), dead: () => S.dead(p.s, snow), rock: () => S.boulder(p.s, ROCKS[rock].ramp, snow), sign: () => S.sign() }[p.k]();
  g.drawImage(c, Math.round(p.x - c.width / 2), Math.round(p.y - c.height + 4));
}
/** 足場の縁。草（または雪）をのせ、下へ房を垂らす */
function ledge(g, b, th, snow, W) {
  const L = th.ledge, x0 = Math.max(0, b.x0 - 3), x1 = Math.min(W, b.x1 + 3), dot = (x, y, c, h = 1) => { g.fillStyle = c; g.fillRect(x, y, 1, h); };
  for (let x = x0; x < x1; x++) {
    const n = noise(x / 5, b.top, 1), end = Math.min(x - x0, x1 - 1 - x), drop = end < 3 ? 3 - end : 0;
    if (snow) { const d = 5 + n * 6 + (hash(x >> 1, b.top) > 0.9 ? 4 : 0); for (let y = -2 + drop; y < d; y++) dot(x, b.top + y, y < 1 ? L[4] : shade(L, 0.95 - y / d * 0.75, x, y)); if (hash(x, b.top, 3) > 0.94) { dot(x, b.top + d, L[3], 4); dot(x, b.top + d + 4, L[1], 3); } continue; }
    const d = 5 + n * 5 + hash(x, b.top, 2) * 3; for (let y = drop; y < d; y++) dot(x, b.top + y, shade(L, 0.92 - y / d * 0.85 + (hash(x, y, b.top) - 0.5) * 0.12, x, y, 0.6));
    dot(x, b.top + Math.ceil(d), L[0]); const bl = hash(x, b.top, 5); if (bl > 0.45 && !drop) { const q = 1 + Math.floor(bl * bl * 4.4); dot(x, b.top - q, L[bl > 0.8 ? 4 : 3], q); if (bl > 0.985) { dot(x, b.top - q - 2, '#fff6d8', 2); dot(x - 1, b.top - q - 1, '#ffd0c4'); dot(x + 1, b.top - q - 1, '#ffd0c4'); } }
  }
}
const puff = (r => { const c = {}; return (k, ramp) => c[k + ramp[0]] ??= (() => { const s = r[k], p = new Px(s * 2 + 4, s * 2 + 4); for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { const u = (x - s - 2) / s, v = (y - s - 2) / s, n = noise(x / 5, y / 5, k); if (u * u + v * v + (n - 0.5) * 0.4 < 1) p.set(x, y, shade(ramp, 0.46 - v * 0.5 - u * 0.14 + (n - 0.5) * 0.4, x, y)); } return p.canvas(); })(); })([15, 20, 26]);

export class Scene {
  constructor(lv, w, h) { this.lv = lv; this.world = bakeWorld(lv); this.cv = canvas(w, h); this.g = this.cv.getContext('2d'); this.resize(w, h); this.reset(); }
  resize(w, h) { this.w = this.cv.width = w; this.h = this.cv.height = h; this.back = new Backdrop(this.lv.id, w, h); }
  reset() { this.parts = []; this.fade = {}; this.scarf = new S.Scarf(); this.cam = null; this.shake = 0; this.flash = 0; this.stormHead = 0; }
  burst(x, y, n, col, v = 40, grav = 160, life = 0.7) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = v * (0.3 + Math.random()); this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - v * 0.4, g: grav, life: life * (0.5 + Math.random() * 0.7), c: col[Math.floor(Math.random() * col.length)], s: Math.random() > 0.6 ? 2 : 1 }); } }
  events(s) {
    const q = ROCKS[this.lv.rock].ramp, dust = [q[5], q[6], q[4]], leaf = ['#c93845', '#f06a55', '#8c1b38'];
    for (const e of s.ev) {
      if (e.k === 'hand') e.c.cues.vine ? this.burst(e.x, e.y, 2, leaf, 18, 26, 1.6) : this.burst(e.x, e.y + 2, 3, dust, 18, 170, 0.5);
      if (e.k === 'grab') this.burst(e.x, e.y, 5, e.c.cues.vine ? leaf : dust, 26, 90, 0.8); if (e.k === 'slip') { this.burst(e.x, e.y - 30, 16, dust, 42, 260, 0.9); this.shake = 5; }
      if (e.k === 'land') this.burst(e.x, e.y, 6, [this.world.th.ledge[3], this.world.th.ledge[4]], 24, 90, 0.4); if (e.k === 'goat-land') this.burst(e.x, e.y, 3, dust, 16, 160, 0.4);
      if (e.k === 'flower') this.burst(e.x, e.y, 24, ['#ffffff', '#ffd34a', '#a9b4ee'], 60, 40, 1.1); if (e.k === 'win') for (let i = 0; i < 5; i++) this.burst(this.lv.goal[0] + 26, this.lv.goal[1] - 34, 18, ['#ffe58a', '#ffffff', '#f2504a', '#7fdcc0'], 95, 60, 1.8); if (e.k === 'caught') this.shake = 14;
    }
  }
  camera(s, k = 0.09, fx = 0.5) { const { lv, w, h } = this, p = s.p, tx = clamp(p.x + p.face * 16 - w * fx, 0, Math.max(0, lv.W - w)), ty = clamp(p.y - h * 0.6 - (p.st === 'climb' ? 16 : 0), 0, lv.H - h); if (!this.cam) this.cam = [tx, ty]; this.cam[0] += (tx - this.cam[0]) * k; this.cam[1] += (ty - this.cam[1]) * k; }
  /** on は手がかりごとの表示。opt.upto で重ね描きの途中までを出せる */
  draw(s, on, opt = {}) {
    const { g, world: wd, lv, w, h } = this, { th } = wd, t = s.t, upto = opt.upto ?? 99, sh = this.shake > 0 ? (this.shake--, Math.round(Math.sin(this.shake * 2.4) * this.shake * 0.3)) : 0, cx = Math.round(this.cam[0]) + sh, cy = Math.round(this.cam[1]);
    for (const c of CUES) { const to = on[c] === false ? 0 : 1, v = this.fade[c] ?? to; this.fade[c] = opt.instant ? to : clamp(v + Math.sign(to - v) * 0.09); if (Math.abs(this.fade[c] - to) < 0.05) this.fade[c] = to; }
    const F = this.fade, at = (c, x, y) => g.drawImage(c, Math.round(x) - cx, Math.round(y) - cy);
    g.globalAlpha = 1; this.back.draw(g, cx, cy, lv.H - h, t); if (upto < 1) return;
    if (this.flash > 0) { this.flash--; g.fillStyle = `rgba(190,200,255,${this.flash * 0.03})`; g.fillRect(0, 0, w, h); }
    g.drawImage(wd.base, cx, cy, w, h, 0, 0, w, h); for (const f of lv.falls) this.fall(f, t, cx, cy); if (upto < 2) return;
    // 登れると示す手がかり
    const seen = wd.climbs.filter(({ c }) => c.x + 80 > cx && c.x - 80 < cx + w && c.bottom + 20 > cy && c.top - 100 < cy + h);
    g.save(); g.translate(-cx, -cy); for (const q of seen) for (const k of ['paint', 'hold', 'vine']) if (q[k] && F[k]) { g.globalAlpha = F[k]; g.drawImage(q[k].cv, q[k].x, q[k].y); if (k === 'vine') R.drawLeaves(g, q.leaves, t, s.p.st === 'climb' ? { x: s.p.x, y: s.p.y - 16 } : null); } g.restore(); g.globalAlpha = 1;
    if (F.goat) for (const [x, y] of wd.nubs) { g.globalAlpha = F.goat; at(wd.nub, x - 9, y - 1); } g.globalAlpha = 1; if (upto < 3) return;
    // 光: 周囲を暗くする乗算と、暖かさを足す加算
    if (F.light) { g.globalAlpha = F.light; g.globalCompositeOperation = 'multiply'; g.drawImage(wd.light.mul, cx, cy, w, h, 0, 0, w, h); g.globalCompositeOperation = 'lighter'; g.globalAlpha = F.light * (wd.snow ? 0.85 + Math.sin(t * 9) * 0.05 + Math.sin(t * 23) * 0.05 : 1); g.drawImage(wd.light.add, cx, cy, w, h, 0, 0, w, h); g.globalCompositeOperation = 'source-over'; g.globalAlpha = F.light; for (const [x, y] of wd.lamps) at(S.lantern(Math.floor(t * 7 + x) % 3), x - 8, y - 11); }
    g.globalAlpha = 1; if (upto < 4) return;
    for (const f of lv.flowers) if (!s.got.has(f.id)) { at(S.flower(t + f.id), f.x - 10, f.y - 12 + 1); if (hash(Math.floor(t * 5), f.id) > 0.6) { g.fillStyle = '#fff'; g.fillRect(f.x + Math.round((hash(Math.floor(t * 5), 3, f.id) - 0.5) * 22) - cx, f.y - Math.round(hash(Math.floor(t * 5), 4) * 14) - cy, 1, 1); } }
    const [gx, gy] = lv.goal; at(S.bell(s.win ? Math.sin(s.win * 0.13) * Math.exp(-s.win / 260) * 1.6 : 0), gx, gy - 58); this.goat(s, F, at, gx, gy); this.player(s, on, cx, cy, at);
    if (F.light) { g.globalCompositeOperation = 'lighter'; for (const { shaft: q } of seen) if (q) { g.globalAlpha = F.light; at(q.cv, q.x, q.y); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; this.motes(seen, t, cx, cy, F.light); }
    this.particles(cx, cy); this.weather(s, t, cx, cy); if (s.storm !== null) this.storm(s, t, cx, cy);
  }
  goat(s, F, at, gx, gy) {
    const { g } = this; if (s.goat) { if (!F.goat) return; const q = s.goat; g.globalAlpha = F.goat; at(S.goat(q.left ? q.dir : q.dir, q.left ? 1 - q.left / q.hop : 0, s.t, !q.left && q.gap > 14), q.x - S.GX, q.y - S.GY); g.globalAlpha = 1; } else { const j = s.win ? Math.abs(Math.sin(s.win * 0.12)) * 7 : 0; at(S.goat(-1, j > 1 ? 0.5 : 0, s.t), gx + 74 - S.GX, gy - S.GY - j); }
  }
  player(s, on, cx, cy, at) {
    const { g } = this, p = s.p, climb = p.st === 'climb' || p.st === 'mantle' || p.st === 'slip', side = on.look === false ? 0 : s.side, y = Math.round(p.y), wind = s.storm !== null ? -1.3 : climb ? -0.25 : -p.face * 0.55 - p.vx * 0.006;
    this.scarf.update(p.x - (climb ? 3 : p.face * 2), y - (climb ? 21 : 19), wind); const im = S.hero(p, side, s.t); if (s.caught && s.caught % 8 < 4) return;
    if (!climb) this.scarf.draw(g, cx, cy); at(im, p.x - S.CX, y - S.CY); if (climb) this.scarf.draw(g, cx, cy);
  }
  motes(seen, t, cx, cy, a) { const { g } = this; g.fillStyle = this.world.th.shaft; for (const { c, shaft: q } of seen) if (q) for (let i = 0; i < 12; i++) { const u = (hash(i, c.id) + t * (0.02 + hash(i, 5) * 0.03)) % 1, y = c.top - 40 + u * (c.bottom - c.top + 40), x = c.x + (c.bottom - y) * 0.16 - 5 + (hash(i, c.id, 2) - 0.5) * c.w + Math.sin(t + i) * 4; g.globalAlpha = a * (0.4 + 0.5 * Math.sin(t * 2 + i * 1.7)) ** 2; g.fillRect(Math.round(x) - cx, Math.round(y) - cy, 1, 1); } g.globalAlpha = 1; }
  particles(cx, cy) { const { g } = this; this.parts = this.parts.filter(p => (p.life -= 1 / 60) > 0); for (const p of this.parts) { p.vy += p.g / 60; p.vx *= 0.98; p.x += p.vx / 60; p.y += p.vy / 60; g.fillStyle = p.c; g.fillRect(Math.round(p.x) - cx, Math.round(p.y) - cy, p.s, p.s); } }
  fall(f, t, cx, cy) {
    const { g } = this, x0 = Math.round(f.x - f.w / 2) - cx, y0 = f.top - cy, n = f.bottom - f.top, C = ['#2c7f8c', '#4fb0ac', '#8fdcc8', '#d9f7e4', '#ffffff']; if (x0 > this.w || x0 + f.w < 0) return;
    for (let i = 0; i < f.w; i++) { const e = Math.min(i, f.w - 1 - i), sp = 95 + hash(i, 1) * 70; for (let y = 0; y < n; y += 3) { if (y0 + y < -3 || y0 + y > this.h) continue; const v = noise(i / 2.4, (y - t * sp) / 19, 4) * 0.75 + noise(i / 1.3, (y - t * sp * 1.2) / 7, 6) * 0.3 - (e < 2 ? 0.25 : 0) + (y < 8 ? 0.25 : 0); if (e < 2 && v < 0.2) continue; g.fillStyle = C[clamp(Math.floor(v * 5.4), 0, 4)]; g.fillRect(x0 + i, y0 + y - 2, 1, 3); } }
    for (let i = 0; i < 26; i++) { const u = (hash(i, f.x) + t * (0.7 + hash(i, 2) * 0.6)) % 1, a = (hash(i, 3) - 0.5) * 2, x = x0 + f.w / 2 + a * (f.w * 0.5 + u * 18), y = y0 + n - Math.sin(u * 3.14) * (5 + hash(i, 4) * 12); g.fillStyle = u < 0.5 ? '#ffffff' : '#c4f0e0'; g.globalAlpha = 1 - u * 0.6; g.fillRect(Math.round(x), Math.round(y), u < 0.4 ? 2 : 1, u < 0.4 ? 2 : 1); } g.globalAlpha = 1;
  }
  weather(s, t, cx, cy) {
    const { g, w, h, lv } = this, wrap = (v, m) => ((v % m) + m) % m;
    if (lv.id === 'storm') { const v = 1 + this.stormHead; for (let i = 0; i < 130; i++) { const z = 0.5 + hash(i, 1), x = wrap(hash(i, 2) * w - t * 62 * z * v - cx * z, w), y = wrap(hash(i, 3) * h + t * 40 * z + Math.sin(t * 1.4 + i) * 5 - cy * z, h); g.fillStyle = z > 1.15 ? '#ffffff' : z > 0.8 ? '#c4d4ee' : '#7f95c4'; g.fillRect(x | 0, y | 0, z > 1.25 ? 3 : z > 0.9 ? 2 : 1, z > 1.25 ? 2 : 1); } return; }
    const valley = lv.id === 'valley'; for (let i = 0; i < 26; i++) { const x = wrap(hash(i, 2) * w + t * (valley ? 4 : 17) * (0.5 + hash(i, 4)) + Math.sin(t * 0.8 + i) * 12 - cx, w), y = wrap(hash(i, 3) * h + (valley ? Math.sin(t * 0.5 + i * 2) * 16 : t * 11) - cy, h); if (valley) { const a = Math.sin(t * 1.6 + i * 2.4); if (a < 0) continue; g.globalAlpha = a * 0.35; g.fillStyle = '#e9ff8a'; g.fillRect((x | 0) - 1, (y | 0) - 1, 3, 3); g.globalAlpha = 1; g.fillStyle = '#fbffd0'; g.fillRect(x | 0, y | 0, 1, 1); } else { g.fillStyle = i & 1 ? '#ffd3c2' : '#fff1da'; g.fillRect(x | 0, y | 0, Math.sin(t * 3 + i) > 0 ? 2 : 1, 1); } }
    if (!valley) for (let i = 0; i < 5; i++) { const x = wrap(w * 0.3 + i * 13 + (i % 2) * 5 + t * 13 - cx * 0.2, w + 80) - 40, y = 34 + i * 5 + Math.sin(t * 0.7 + i) * 4, f = Math.sin(t * 7 + i * 1.3) > 0 ? 1 : -1; g.fillStyle = '#38507f'; g.fillRect(x | 0, y | 0, 2, 1); g.fillRect((x | 0) - 2, (y | 0) - f, 2, 1); g.fillRect((x | 0) + 2, (y | 0) - f, 2, 1); }
  }
  /** 下から追ってくる嵐の雲 */
  storm(s, t, cx, cy) {
    const { g, w, h } = this, top = s.storm - cy; this.stormHead = clamp(1 - (s.storm - s.p.y) / 170); if (top > h + 40) return;
    const rows = [[['#4d5c96', '#6e7fb5', '#97a8d2', '#cbd8f0'], -4, 9, 2], [['#2b3468', '#3e4a85', '#5a6aa5', '#8494c6'], 8, -14, 1], [['#151a42', '#1f2757', '#2e3870', '#46538e'], 24, 22, 0]];
    for (const [ramp, dy, v, k] of rows) { const y0 = top + dy; g.fillStyle = ramp[0]; g.fillRect(0, Math.round(y0 + 18), w, h); for (let x = -40; x < w + 40; x += 17) { const id = Math.floor((x + cx + t * v) / 17), px = id * 17 - cx - t * v, r = Math.floor(hash(id, k) * 3), c = puff(r, ramp); g.drawImage(c, Math.round(px - c.width / 2), Math.round(y0 + Math.sin(t * 1.2 + id * 1.9) * 4 - hash(id, 7) * 9)); } }
    if (hash(Math.floor(t * 1.7), 5) > 0.93 && t % 0.59 < 0.05) this.flash = 7;
    if (this.flash > 3) { let x = w * hash(Math.floor(t), 2), y = top + 24; g.fillStyle = '#ffffff'; while (y < h) { const n = 4 + hash(y | 0, 1) * 9, d = (hash(y | 0, Math.floor(t)) - 0.5) * 3; for (let i = 0; i < n; i++) g.fillRect(Math.round(x += d * 0.6), Math.round(y++), 2, 1); } }
  }
}
