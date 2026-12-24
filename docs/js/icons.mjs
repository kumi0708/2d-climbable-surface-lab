import { Px, canvas } from './pix.mjs';
import * as A from './sprites.mjs';
import { drawLeaves, PAINT } from './rock.mjs';
import { ROCKS } from './themes.mjs';
/** 手がかりの切り替えボタンに使う 22×22 の絵 */
export function cueIcon(k) {
  const p = new Px(22, 22), R = ROCKS.slate.ramp, c = canvas(22, 22), g = c.getContext('2d');
  if (k === 'vine') { g.fillStyle = '#a9693f'; g.fillRect(9, 0, 3, 22); g.fillStyle = '#6d3a2c'; g.fillRect(12, 0, 1, 22); drawLeaves(g, [{ x: 5, y: 7, r: 3, tone: 'red', big: 1, ph: 0 }, { x: 16, y: 5, r: 0, tone: 'red', big: 1, ph: 0 }, { x: 16, y: 16, r: 1, tone: 'red', big: 1, ph: 0 }, { x: 5, y: 17, r: 4, tone: 'red', big: 0, ph: 0 }], 0); return c; }
  if (k === 'paint') { p.disc(11, 8, 9, 6, [PAINT[2], PAINT[0], PAINT[0], PAINT[1]]).rect(5, 12, 2, 7, PAINT[0]).rect(10, 12, 2, 9, PAINT[0]).rect(15, 12, 2, 5, PAINT[2]); return p.outline('#6b4a08').canvas(); }
  if (k === 'hold') { p.rect(1, 1, 20, 20, R[4]); for (const [x, y] of [[3, 4], [10, 11], [3, 16]]) p.rect(x, y, 8, 3, R[0]).rect(x, y + 3, 8, 1, R[7]); return p.outline(R[1]).canvas(); }
  if (k === 'goat') { g.drawImage(A.goat(1), 20, 4, 22, 22, 0, 0, 22, 22); return c; }
  if (k === 'light') { for (let y = 0; y < 22; y++) for (let x = 0; x < 22; x++) { const d = Math.abs(x - 18 + y * 0.62); if (d < 5.5) p.set(x, y, d < 2 ? '#fff6cf' : d < 4 ? '#ffe28a' : '#d9a940'); } return p.canvas(); }
  g.drawImage(A.hero({ st: 'ground', face: 1, vx: 0, run: 0, b: 0, tm: 0 }, 0, 0), 17, 15, 22, 22, 0, 0, 22, 22); return c;
}
/** 文字をドット絵にして、段のついた色と影をつける */
export function logo(cv, text, size = 34) {
  const m = canvas(8, 8).getContext('2d'); m.font = `${size}px DotGothic16`; const w = Math.ceil(m.measureText(text).width) + 10, h = size + 14, a = canvas(w, h), g = a.getContext('2d', { willReadFrequently: true }); g.font = m.font; g.textBaseline = 'top'; g.fillStyle = '#fff'; g.fillText(text, 4, 4);
  const d = g.getImageData(0, 0, w, h).data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 110, fat = (x, y) => on(x, y) || on(x - 1, y) || on(x, y - 1) || on(x - 1, y - 1), p = new Px(w, h), C = ['#fffdf0', '#fff3a8', '#ffe85c', '#ffdd30', '#ffc21f', '#f59a1c'];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (fat(x, y)) { p.set(x, y + 1, '#8a3a1a').set(x, y + 2, '#8a3a1a').set(x + 1, y + 2, '#8a3a1a'); }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (fat(x, y)) p.set(x, y, C[Math.min(5, Math.max(0, Math.floor((y - 5) / size * 6 + ((x + y) & 1) * 0.5)))]);
  // 文字の縁に、削れたホールドを刻む
  const o = p.outline('#1a1230').canvas(); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(o, 0, 0);
}
