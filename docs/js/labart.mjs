import { canvas, clamp, smooth, noise, hash, shade } from './pix.mjs';
import { ROCKS, THEMES, LEAF } from './themes.mjs';
import * as R from './rock.mjs';
import * as S from './sprites.mjs';
import { cueContrast, luminance, ratio } from './cues.mjs';
import { nub } from './scene.mjs';
export const KINDS = ['slate', 'moss', 'sand', 'night'], KIND_NAMES = { slate: ['青い粘板岩', 'Blue slate'], moss: ['苔の岩', 'Mossy rock'], sand: ['砂岩', 'Sandstone'], night: ['夜の岩', 'Night rock'] };
const memo = new Map(), once = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
const THEME = { slate: THEMES.dawn, moss: THEMES.valley, sand: { ...THEMES.dawn, ledge: ['#5b3a26', '#8a6a2e', '#b99a3e', '#dcc45a', '#f6e58e'] }, night: THEMES.storm };
/** 登れる壁1枚ぶんの舞台。c は登る列 */
export const wall = (w, h, x) => ({ w, h, c: { x, w: 26, top: 46, bottom: h - 26, id: 1 } });
export function rockOf(kind, st, calm = true) {
  return once([kind, st.w, st.h, st.c.x, calm], () => { const { w, h, c } = st, L = THEME[kind].ledge, cv = R.bakeRock(w, h, kind, (x, y) => y >= c.bottom ? { d: y - c.bottom, up: 99, left: 99, right: 99, seed: 5 } : y >= c.top ? { d: y - c.top, up: c.bottom - y, left: 99, right: 99 } : { d: 60 + y, up: c.top - y, left: 99, right: 99, seed: 13, lift: -0.06 }, (x, y) => calm ? 1 - smooth(4, 22, Math.abs(x - c.x) - 13) : 0), g = cv.getContext('2d');
    for (const y0 of [c.top, c.bottom]) for (let x = 0; x < w; x++) { const d = 5 + noise(x / 5, y0, 1) * 5 + hash(x, y0, 2) * 2; for (let y = 0; y < d; y++) { g.fillStyle = shade(L, 0.95 - y / d * 0.85, x, y, 0.6); g.fillRect(x, y0 + y, 1, 1); } const b = hash(x, y0, 5); if (kind !== 'night' && b > 0.5) { g.fillStyle = L[3]; g.fillRect(x, y0 - 1 - Math.floor(b * b * 3), 1, 3); } }
    return cv; });
}
const pixels = c => c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data;
const lightOf = (kind, st, off) => once(['L', kind, st.w, st.h, st.c.x, off], () => { const night = kind === 'night', c = st.c; return R.bakeLight(st.w, st.h, rockOf(kind, st), THEME[kind].dark, THEME[kind].glow, (x, y) => night ? Math.max(R.lampLit(c.x - 25 + off, c.bottom - 26, 74, x, y), R.lampLit(c.x - 25 + off, c.top - 22, 58, x, y)) : R.shaftLit(c, x, y, off)); });
/** 壁と手がかりを描く。cues は表示する手がかりの集まり */
export function drawWall(g, kind, st, cues, { off = 0, t = 0, tone = 'green', shake = null, goatAt = 0.55 } = {}) {
  const { c } = st, night = kind === 'night'; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(rockOf(kind, st), 0, 0);
  if (cues.has('paint')) R.drawPaint(g, c.x, c.bottom, c.top); if (cues.has('hold')) R.drawHolds(g, c.x, c.bottom, c.top, kind); if (cues.has('vine')) { R.drawStems(g, c.x, 38, c.bottom, c.top, tone); R.drawLeaves(g, once(['v', c.x, st.h, tone], () => R.leavesOf(c.x, 38, c.bottom, c.top, tone)), t, shake); }
  const gy = Math.round(c.bottom - (c.bottom - c.top) * goatAt); if (cues.has('goat')) g.drawImage(nub(kind), c.x + 14, gy - 1);
  if (cues.has('light')) { const L = lightOf(kind, st, off); g.globalCompositeOperation = 'multiply'; g.drawImage(L.mul, 0, 0); g.globalCompositeOperation = 'lighter'; g.drawImage(L.add, 0, 0); g.globalCompositeOperation = 'source-over'; if (night) for (const y of [c.bottom - 26, c.top - 22]) g.drawImage(S.lantern(Math.floor(t * 7) % 3), c.x - 33 + off, y - 11); }
  if (cues.has('goat')) g.drawImage(S.goat(1, 0, t), c.x + 23 - S.GX, gy - S.GY);
}
/** 1つの手がかりが、その壁でどれだけ目立つか。光だけは「当たった所」と「まわり」を比べる */
export function measure(kind, st, cue, opt = {}) {
  const key = ['m', kind, st.w, st.h, st.c.x, cue, opt.off ?? 0, opt.tone, [...(opt.with ?? [])].join()]; return once(key, () => {
    const a = canvas(st.w, st.h), b = canvas(st.w, st.h), base = new Set(opt.with ?? []), o = { ...opt, t: 0 }; drawWall(b.getContext('2d', { willReadFrequently: true }), kind, st, base, o); drawWall(a.getContext('2d', { willReadFrequently: true }), kind, st, new Set([...base, cue]), o); const A = pixels(a), B = pixels(b);
    if (cue !== 'light') return cueContrast(A, B).ratio;
    // 登る列の中（手がかりがある所）が、列の外よりどれだけ明るいか
    let p = 0, q = 0, n = 0, m = 0; for (let y = st.c.top + 12; y < st.c.bottom - 4; y++) for (let x = 0; x < st.w; x++) { const i = (y * st.w + x) * 4, d = Math.abs(x - st.c.x), v = luminance(A[i], A[i + 1], A[i + 2]); if (d < 13) { p += v; n++; } else if (d > 48) { q += v; m++; } } return p / n < q / m ? -ratio(p / n, q / m) : ratio(p / n, q / m);
  });
}
