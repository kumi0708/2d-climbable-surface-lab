import test from 'node:test';
import assert from 'node:assert/strict';
import { holdHeights, paintPicks, handsAt, Route, stopsOn, LeadAnimal, LookCue, ratio, luminance, cueContrast } from '../docs/js/cues.mjs';
const DT = 1 / 60;

test('ホールドの高さは、手の着く位置と一致する', () => {
  assert.deepEqual(holdHeights(74), [35, 42.4, 49.8, 57.2, 64.6]);
  for (let k = 0; k < 9; k++) assert.ok(Math.abs(handsAt(7.4 * k)[k % 2].h - (35 + 7.4 * k)) < 1e-6, `k=${k}`);
});
test('どちらかの手は、いつも岩をつかんでいる', () => {
  for (let b = 0; b < 100; b += 0.1) { const h = handsAt(b); assert.ok(!(h[0].moving && h[1].moving), `b=${b}`); for (const q of h) assert.ok(q.h - b > 17 && q.h - b < 36.1, `${b} ${q.h - b}`); }
});
test('ペイントは最初のホールドから3つおき', () => assert.deepEqual(paintPicks(8), [0, 3, 6]));
test('道のりの往復で元の距離に戻る', () => {
  const r = new Route([[0, 0], [100, 0], [100, -80], [40, -80]]);
  for (let d = 0; d <= r.length; d += 7) assert.ok(Math.abs(r.closest(...r.point(d)).d - d) < 1e-6);
  const s = stopsOn(r); assert.ok(s.slice(1).every((v, i) => v - s[i] <= 30.001)); for (const c of [100, 180]) assert.ok(s.some(v => Math.abs(v - c) < 1e-9));
});
const run = (opt, sec, px) => { const r = new Route([[0, 0], [0, -300]]), g = new LeadAnimal(r, stopsOn(r, 32), opt); for (let i = 0; i < sec * 60; i++) g.update(DT, 0, px(i * DT)); return g; };
test('立ち止まると、動物も止まって待つ', () => { const a = run({}, 4, () => -60).hops, b = run({}, 12, () => -60).hops; assert.equal(a, b); });
test('come_back が小さいと、いつまでも跳び続ける', () => {
  let worst = 0; for (let y = 0; y < 32; y++) worst = Math.max(worst, run({ comeBack: 45, unsafe: true }, 12, () => -60 - y).hops); assert.ok(worst > 15, String(worst));
  for (let y = 0; y < 32; y++) assert.ok(run({ comeBack: 45 }, 12, () => -60 - y).hops < 8);
});
test('26px/秒で登る相手の先を、離れすぎずに進む', () => {
  const r = new Route([[0, 0], [0, -300]]), g = new LeadAnimal(r, stopsOn(r, 30)); for (let t = 0; t < 9; t += DT) { g.update(DT, 0, -26 * t); if (t > 1) assert.ok(g.gap > 0 && g.gap < 72, `${t} ${g.gap}`); }
});
test('下りると、動物も戻ってくる', () => { const g = run({}, 20, t => t < 8 ? -26 * t : Math.min(0, -208 + 40 * (t - 8))); assert.ok(g.stops[g.stop] <= 72); });
test('頭は0.3秒後に向き、境目で揺れない', () => {
  const m = [{ x: 0, y: 0 }], shake = l => { for (let i = 0; i < 600; i++) l.update(DT, 72 + Math.sin(i / 20) * 4, 0, m); return l.turns; };
  const l = new LookCue(); for (let i = 0; i < 17; i++) assert.equal(l.update(DT, 60, 0, m), 0); for (let i = 0; i < 4; i++) l.update(DT, 60, 0, m); assert.equal(l.side, -1);
  assert.ok(shake(new LookCue()) <= 1); assert.ok(shake(new LookCue({ exit: 72 })) > 4);
  m[0].used = true; assert.equal(l.update(DT, 60, 0, m), 0);
});
test('コントラスト比は WCAG の式どおり', () => {
  assert.equal(ratio(luminance(255, 255, 255), luminance(0, 0, 0)).toFixed(1), '21.0');
  const a = Uint8ClampedArray.from([255, 255, 255, 255, 9, 9, 9, 255]), b = Uint8ClampedArray.from([0, 0, 0, 255, 9, 9, 9, 255]), r = cueContrast(a, b); assert.equal(r.pixels, 1); assert.equal(r.ratio.toFixed(1), '21.0');
});
