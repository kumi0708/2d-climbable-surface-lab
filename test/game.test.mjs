import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../docs/js/levels.mjs';
import { createState, step, climbAt, faceAt, DT } from '../docs/js/core.mjs';
import { createBot } from '../docs/js/bot.mjs';
const play = (lv, bot, max = 150, until = s => s.win) => { const s = createState(lv); for (let i = 0; i < max * 60 && !until(s); i++) step(s, bot(s)); return s; };

for (const lv of LEVELS) {
  test(`${lv.id}: 登れる壁は、下も上も足場につながっている`, () => {
    for (const c of lv.climbs) {
      const on = (x, y) => lv.blocks.some(b => b.top === y && x >= b.x0 && x <= b.x1);
      assert.ok(on(c.x, c.bottom) || lv.climbs.some(d => d.mid && d.top < c.bottom && d.bottom > c.bottom), `${c.id} 下`); assert.ok(c.mid || on(c.x, c.top), `${c.id} 上`);
      // 途中に別の足場があると、そこで壁が隠れる
      for (const x of [c.x - c.w / 2, c.x + c.w / 2]) { assert.ok(!lv.blocks.some(b => b.top > c.top && b.top < c.bottom && x >= b.x0 && x <= b.x1), `${c.id} 途中`); assert.ok(faceAt(lv, x, c.top + 1), `${c.id} 面`); }
    }
  });
  test(`${lv.id}: 「登れる」の手がかりは、登れる壁すべてに同じ種類で付いている`, () => { const kinds = c => ['hold', 'vine', 'paint'].filter(k => c.cues[k]).join(), rule = kinds(lv.climbs[0]); assert.ok(rule); for (const c of lv.climbs) assert.equal(kinds(c), rule, `登れる壁 ${c.id}`); });
  test(`${lv.id}: 自動操縦で頂上に着く`, () => { const s = play(lv, createBot(lv)); assert.ok(s.win, `x=${s.p.x} y=${s.p.y} st=${s.p.st}`); assert.equal(s.slips, 0); assert.equal(s.falls, 0); console.log(`  ${lv.id}: ${s.clock.toFixed(1)}秒`); });
  test(`${lv.id}: 花は3つとも取れる`, () => {
    for (const f of lv.flowers) {
      const c = lv.climbs.find(c => !lv.route.includes(c.id) && Math.abs(c.top - (f.y + 9)) < 1 && Math.abs(c.x - f.x) < 110); assert.ok(c, `花${f.id}の壁`);
      const pre = lv.route.filter(i => lv.climbs[i].top >= c.bottom), s = play(lv, createBot(lv, [...pre, c.id], [f.x, f.y + 9]), 90, s => s.got.has(f.id)); assert.ok(s.got.has(f.id), `花${f.id} x=${s.p.x} y=${s.p.y}`);
    }
  });
}
test('手がかりのない壁では滑り、同じ場所に戻る', () => {
  const lv = LEVELS[0], s = createState(lv); s.p.x = 520; assert.equal(climbAt(lv, 520, s.p.y), null); const y = s.p.y;
  step(s, { up: true }); assert.equal(s.p.st, 'slip'); for (let i = 0; i < 90; i++) step(s, { up: true }); assert.equal(s.p.st, 'ground'); assert.equal(s.p.y, y); assert.equal(s.slips, 1);
});
test('嵐に飲まれると、最後の段から再開する', () => {
  const s = createState(LEVELS[2]); let seen = 0; for (let i = 0; i < 60 * 40; i++) { step(s, {}); seen += s.ev.filter(e => e.k === 'respawn').length; } assert.ok(seen >= 1); assert.equal(s.p.x, LEVELS[2].start[0]);
});
test('山羊は、頂上までプレイヤーの先を行く', () => {
  const lv = LEVELS[0], s = createState(lv), bot = createBot(lv); let behind = 0, n = 0; while (!s.win && n < 9000) { step(s, bot(s)); n++; if (s.goat.gap < -30) behind++; } assert.ok(behind / n < 0.05, `${behind}/${n}`); assert.ok(s.goat.stop >= s.goat.stops.length - 3);
});
