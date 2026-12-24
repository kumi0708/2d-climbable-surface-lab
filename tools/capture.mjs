// README 用の画像と GIF を書き出す（GIF の組み立てに Python の Pillow を使う）。引数で名前を絞れる: node tools/capture.mjs stage goat
import { mkdtempSync, writeFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { open } from './browser.mjs';
const out = join(import.meta.dirname, '..', 'docs', 'images'), save = (n, url) => writeFileSync(join(out, n + '.png'), Buffer.from(url.split(',')[1], 'base64')), EN = { locale: 'en-US' };
async function gif(name, frames, ms = 60, colors = 160) {
  const dir = mkdtempSync(join(tmpdir(), 'tegakari-')); frames.forEach((b, i) => writeFileSync(join(dir, String(i).padStart(4, '0') + '.png'), Buffer.from(b.split(',')[1], 'base64')));
  await promisify(execFile)('python3', ['-c', `import glob,sys
from PIL import Image
f=[Image.open(p).convert('RGB') for p in sorted(glob.glob(sys.argv[1]+'/*.png'))]
w,h=f[0].size; s=Image.new('RGB',(w,h*4+140)); [s.paste(f[len(f)*i//4],(0,h*i)) for i in range(4)]
# 小さく写る主人公や山羊の色が減色で消えないよう、見本の帯を足す
[s.paste(c,(0,h*4+14*i,w,h*4+14*i+14)) for i,c in enumerate(['#f2504a','#c9243f','#35aba0','#ffd3a8','#dc863a','#ffffff','#ffdd30','#1a1230','#58d98a','#ff6b57'])]
q=s.quantize(int(sys.argv[4]),dither=Image.Dither.NONE); g=[i.quantize(palette=q,dither=Image.Dither.NONE) for i in f]
g[0].save(sys.argv[2],save_all=True,append_images=g[1:],duration=int(sys.argv[3]),loop=0,optimize=True)`, dir, join(out, name + '.gif'), String(ms), String(colors)]);
}
/** 自動操縦で cond まで進める */
const go = (p, cond, after = 0) => p.evaluate(([c, after]) => { const d = tegakari, f = new Function('s', 'return ' + c); d.freeze(); let n = 0; while (!f(d.s) && n++ < 9000) { Object.assign(d.keys, d.bot()); d.step(); d.render(); } for (let i = 0; i < after; i++) { Object.assign(d.keys, d.bot()); d.step(); d.render(); } d.hud(); }, [cond, after]);
const enter = (p, i) => p.locator('#stages button').nth(i).click(), shot = (p, n) => p.screenshot({ path: join(out, n + '.png') });
/** ゲームの画面を直接描いて連番にする */
const film = (page, a) => page.evaluate(async a => {
  const { LEVELS } = await import('/js/levels.mjs'), { Scene } = await import('/js/scene.mjs'), { createState, step } = await import('/js/core.mjs'), { createBot } = await import('/js/bot.mjs'), lv = LEVELS[a.n], w = a.w ?? 320, h = a.h ?? 190, sc = new Scene(lv, w, h), s = createState(lv), bot = createBot(lv), on = {}, o = [], c = document.createElement('canvas'), z = a.zoom ?? 2; c.width = w * z; c.height = h * z; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  const one = k => { step(s, k); sc.events(s); sc.camera(s); sc.draw(s, on); }, f = new Function('s', 'return ' + a.from); while (!f(s) && s.t < 90) one(bot(s)); if (a.storm) s.storm = s.p.y + a.storm;
  for (let i = 0; i < a.frames * (a.skip ?? 4); i++) { for (const [at, cue, v] of a.cues ?? []) if (i === at) on[cue] = v; const k = a.still ? {} : bot(s); if (a.still) s.p.vx = 0; one(k); if (i % (a.skip ?? 4) === 0) { g.drawImage(sc.cv, 0, 0, w * z, h * z); o.push(c.toDataURL()); } } return o;
}, a);
const lab = async (p, sel) => p.locator(sel).screenshot(), slide = (p, name, v) => p.evaluate(([n, v]) => { const i = document.querySelector(`input[data-name="${n}"]`); i.value = v; i.oninput(); }, [name, v]);
const both = (name, f, hash) => [['', {}], ['-en', EN]].map(([k, c]) => [name + k, async p => f(p, k), c, hash]);
const box = async (p, name) => p.locator('#lab').screenshot({ path: join(out, name + '.png') });
/** ラボのキャンバスを連番にする */
const labFilm = (p, frames, every = 4) => p.evaluate(async ([frames, every]) => { const [a, b] = document.querySelectorAll('.stage canvas'), c = document.createElement('canvas'), o = []; c.width = 630; c.height = 354 + 128; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; let n = 0; await new Promise(done => { const tick = () => { if (n++ % every === 0) { g.imageSmoothingEnabled = false; g.drawImage(a, 0, 0, 630, 354); g.imageSmoothingEnabled = true; g.drawImage(b, 0, 354, 630, 128); o.push(c.toDataURL()); } o.length < frames ? requestAnimationFrame(tick) : done(); }; tick(); }); return o; }, [frames, every]);

const jobs = [
  ...both('hero', async (p, k) => { await p.evaluate(() => tegakari.freeze()); await p.evaluate(() => { const d = tegakari; while (!(d.s.p.st === 'climb' && d.s.p.b > 34)) { d.step(); d.render(); } for (let i = 0; i < 6; i++) { d.step(); d.render(); } }); await shot(p, 'hero' + k); }),
  ...both('stage', async (p, k) => { for (const [i, c, e] of [[0, 's.p.st=="climb"&&s.p.c.id==1&&s.p.b>36', 0], [1, 's.p.st=="climb"&&s.p.c.id==1&&s.p.b>50', 0], [2, 's.p.st=="climb"&&s.p.c.id==4&&s.p.b>30', 0]]) { await enter(p, i); await go(p, c, e); if (i === 2) await p.evaluate(() => { const d = tegakari; d.s.storm = d.s.p.y + 48; Object.assign(d.keys, d.bot()); d.step(); d.render(); }); await shot(p, `stage${i + 1}${k}`); await p.click('.brand'); } }),
  ['route', async p => gif('goat-lead', await film(p, { n: 0, from: 's.p.x>250', frames: 60, skip: 5, w: 300, h: 180 }), 83, 96), {}, '', '/blank'],
  ['vines', async p => gif('vines', await film(p, { n: 1, from: 's.p.c&&s.p.c.id==3&&s.p.b>4', frames: 48, skip: 5, w: 300, h: 180 }), 83, 96), {}, '', '/blank'],
  ['chase', async p => gif('storm', await film(p, { n: 2, from: 's.p.c&&s.p.c.id==3&&s.p.b>4', storm: 10, frames: 48, skip: 5, w: 300, h: 180 }), 83, 96), {}, '', '/blank'],
  ['toggle', async p => gif('toggle', await film(p, { n: 0, from: 's.p.x>352', still: true, frames: 72, w: 330, h: 200, cues: [[50, 'light', false], [100, 'goat', false], [150, 'hold', false], [230, 'hold', true], [230, 'goat', true], [230, 'light', true]] }), 80), {}, '', '/blank'],
  // 手がかりを1つずつ付けた同じ壁と、光のずれ、つたの色
  ['cue', async p => { const r = await p.evaluate(async () => { const A = await import('/js/labart.mjs'), S = await import('/js/sprites.mjs'), st = A.wall(150, 170, 75), o = {}, mk = (name, kind, cues, opt = {}, extra) => { const a = document.createElement('canvas'), b = document.createElement('canvas'); a.width = 150; a.height = 170; b.width = 450; b.height = 510; A.drawWall(a.getContext('2d'), kind, st, new Set(cues), opt); extra?.(a.getContext('2d')); const g = b.getContext('2d'); g.imageSmoothingEnabled = false; if (opt.grey) g.filter = 'grayscale(1)'; g.drawImage(a, 0, 0, 450, 510); o[name] = b.toDataURL(); }, P = { vx: 0, vy: 0, run: 0, b: 0, tm: 0, st: 'ground', face: -1 };
      mk('cue-none', 'slate', []); mk('cue-vine', 'slate', ['vine']); mk('cue-paint', 'slate', ['paint']); mk('cue-hold', 'slate', ['hold']); mk('cue-goat', 'slate', ['goat']); mk('cue-light', 'slate', ['light']); mk('cue-look', 'slate', [], {}, g => g.drawImage(S.hero(P, 1), 34 - S.CX, st.c.bottom - S.CY + 1));
      mk('light-on', 'slate', ['light', 'hold']); mk('light-off', 'slate', ['light', 'hold'], { off: 52 }); mk('vine-green', 'moss', ['vine']); mk('vine-green-grey', 'moss', ['vine'], { grey: 1 }); mk('vine-red-light-grey', 'moss', ['vine', 'light'], { tone: 'red', grey: 1 }); mk('vine-red-light', 'moss', ['vine', 'light'], { tone: 'red' }); mk('paint-sand', 'sand', ['paint']); mk('paint-sand-grey', 'sand', ['paint'], { grey: 1 }); mk('paint-slate-grey', 'slate', ['paint'], { grey: 1 }); return o; }); for (const k in r) save(k, r[k]); }, {}, '', '/blank'],
  // 岩肌ができるまでの4段階、ドット絵の一覧、重ね描きの4段階
  ['art', async p => { const r = await p.evaluate(async () => {
    const { rockTone, bakeRock, drawHolds } = await import('/js/rock.mjs'), { ROCKS } = await import('/js/themes.mjs'), { canvas, shade, clamp, smooth } = await import('/js/pix.mjs'), S = await import('/js/sprites.mjs'), { LEVELS } = await import('/js/levels.mjs'), { Scene } = await import('/js/scene.mjs'), { createState, step } = await import('/js/core.mjs'), { createBot } = await import('/js/bot.mjs'), o = {}, big = (c, z) => { const b = canvas(c.width * z, c.height * z), g = b.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, b.width, b.height); return b.toDataURL(); };
    const W = 150, H = 120, R = ROCKS.slate.ramp, grey = Array.from({ length: 256 }, (_, i) => '#' + i.toString(16).padStart(2, '0').repeat(3)), panel = f => { const c = canvas(W, H), g = c.getContext('2d'); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { g.fillStyle = f(x, y); g.fillRect(x, y, 1, 1); } return c; }, calm = x => 1 - smooth(4, 22, Math.abs(x - 75) - 13);
    o['rock-1'] = big(panel((x, y) => grey[Math.round(clamp(rockTone(x, y + 40, 0, 1)) * 255)]), 2); o['rock-2'] = big(panel((x, y) => grey[Math.round(clamp(rockTone(x, y + 40)) * 255)]), 2); o['rock-3'] = big(panel((x, y) => shade(R, clamp(rockTone(x, y + 40)), x, y)), 2);
    const c4 = panel((x, y) => shade(R, clamp(rockTone(x, y + 40, 1, calm(x))), x, y)); drawHolds(c4.getContext('2d'), 75, 122, 8, 'slate'); o['rock-4'] = big(c4, 2);
    const cv = canvas(470, 150), g = cv.getContext('2d'); g.fillStyle = '#6b87ad'; g.fillRect(0, 0, 470, 150); const P = { vx: 0, vy: 0, run: 0, b: 0, tm: 0, st: 'ground', face: 1 }, put = (c, i, j) => g.drawImage(c, i * 46 - 2, j * 48 - 12); [0, 1.5, 3, 4.5].forEach((q, i) => put(S.hero({ ...P, vx: 80, run: q * 7.2 }), i, 0)); put(S.hero(P), 4, 0); put(S.hero(P, -1), 5, 0); put(S.hero(P, 2), 6, 0); put(S.hero({ ...P, st: 'air', vy: -90 }), 7, 0); put(S.hero({ ...P, st: 'air', vy: 90 }), 8, 0); [0, 5, 10, 14].forEach((b, i) => put(S.hero({ ...P, st: 'climb', b }), i, 1)); put(S.hero({ ...P, st: 'slip', tm: 0.2 }), 4, 1); put(S.hero({ ...P, st: 'mantle', b: 50, tm: 0.2 }), 5, 1); [[1, 0], [1, 0.5]].forEach(([d, h], i) => g.drawImage(S.goat(d, h), 290 + i * 48, 52)); g.drawImage(S.goat(1, 0, 0, true), 388, 52);
    let x = 6; for (const c of [S.pine(46, 'pine', false), S.pine(46, 'night', true), S.tree(46, 'tree'), S.bush(16, 'tree'), S.fern(14, 'tree'), S.boulder(14, ROCKS.night.ramp, true), S.lantern(0), S.flower(0), S.sign()]) { g.drawImage(c, x, 148 - c.height); x += c.width + 7; } g.drawImage(S.bell(0), 412, 86); o.sprites = big(cv, 2);
    const lv = LEVELS[0], sc = new Scene(lv, 320, 190), s = createState(lv), bot = createBot(lv); while (!(s.p.st === 'climb' && s.p.b > 30)) { step(s, bot(s)); sc.camera(s); sc.draw(s, {}); } [0, 1, 2, 4].forEach((u, i) => { sc.draw(s, {}, { upto: u === 4 ? 99 : u, instant: true }); o['layer-' + (i + 1)] = big(sc.cv, 2); });
    // ステージ全体と、自動操縦が通った跡
    for (const lv of LEVELS) { const sc = new Scene(lv, lv.W, lv.H), s = createState(lv), bot = createBot(lv), pts = []; while (!s.win) { step(s, bot(s)); pts.push([s.p.x, s.p.y]); } const s0 = createState(lv); sc.cam = [0, 0]; s0.storm = null; sc.draw(s0, {}, { instant: true }); const c = canvas(lv.W, lv.H), k = c.getContext('2d'); k.drawImage(sc.cv, 0, 0); pts.forEach(([x, y], i) => { if (i % 7 === 0) { k.fillStyle = '#1a1230'; k.fillRect(x - 2, y - 15, 5, 5); k.fillStyle = '#ffdd30'; k.fillRect(x - 1, y - 14, 3, 3); } }); o['map-' + lv.id] = c.toDataURL(); }
    return o; }); for (const k in r) save(k, r[k]); }, {}, '', '/blank'],
  ...both('lab-table', async (p, k) => { await box(p, 'lab-table' + k); await p.locator('.seg button').nth(1).click(); await box(p, 'lab-table-grey' + k); }, '#/lab/table'),
  ...both('lab-wall', async (p, k) => { await p.click('[data-cue=light]'); await p.waitForTimeout(900); await box(p, 'lab-wall' + k); }, '#/lab/wall'),
  ...both('lab-hands', async (p, k) => { await p.waitForTimeout(700); await box(p, 'lab-hands' + k); const n = k ? 'Hold spacing' : 'ホールドの間隔'; await slide(p, n, 9.6); await p.waitForFunction(() => +document.querySelector('.stage canvas').dataset.miss > 4 && (globalThis.labFrozen = true)); await p.waitForTimeout(100); await box(p, 'lab-hands-bad' + k); }, '#/lab/hands'),
  ...both('lab-goat', async (p, k) => { await p.waitForTimeout(6500); await box(p, 'lab-goat' + k); }, '#/lab/goat'),
  // come_back を 45 のまま使うと止まれない／72 なら止まる
  ...[['goat-ok', true], ['goat-loop', false]].map(([n, safe]) => [n, async p => { await slide(p, 'come_back', 45); await p.locator('fieldset .seg').nth(1).locator('button').nth(safe ? 0 : 1).click(); await p.waitForTimeout(3200); for (let i = 0; i < 12; i++) { await p.click('[data-m=hold]'); await p.waitForTimeout(2600); const hops = +(await p.locator('.read b').last().textContent()); if (safe || hops >= 5) break; await p.click('[data-m=up]'); await p.waitForTimeout(170); } await p.waitForTimeout(2500); await gif(n, await labFilm(p, 44, 5), 83, 128); }, {}, '#/lab/goat']),
  ...both('lab-look', async (p, k) => { await p.waitForTimeout(9000); await box(p, 'lab-look' + k); await slide(p, k ? 'Exit' : '出る距離', 72); await p.waitForTimeout(10500); await box(p, 'lab-look-bad' + k); }, '#/lab/look'),
];
const want = process.argv.slice(2), queue = want.length ? jobs.filter(([n]) => want.some(w => n.startsWith(w))) : jobs; let k = 0;
await Promise.all(Array.from({ length: 5 }, async () => { while (k < queue.length) { const [n, f, c, h, path] = queue[k++], o = await open(c, h, path); try { await f(o.page); } catch (e) { console.log(n, e.message); process.exitCode = 1; } const bad = o.errors.filter(e => !/favicon|404/.test(e)); if (bad.length) { console.log(n, bad); process.exitCode = 1; } await o.close(); } }));
