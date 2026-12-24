import { LeadAnimal, LookCue, handsAt } from './cues.mjs';
// 1/60秒の固定刻みで進む物理と状態遷移
export const DT = 1 / 60, RUN = 84, CLIMB = 46, GRAVITY = 640, JUMP = 196, MANTLE = 0.42, SLIP = 0.85, PULL = 7.4;
// 記事の値は26px/秒で登る相手のもの。ここでは84px/秒で走るので、先行を広げ、休みを短くする
const GOAT = { lead: 74, comeBack: 106, rest: 0.06, hop: 0.3 };
const near = (v, to, d) => v < to ? Math.min(to, v + d) : Math.max(to, v - d);

export function createState(lv) {
  const [x, y] = lv.start;
  return { lv, t: 0, clock: 0, ev: [], win: 0, slips: 0, falls: 0, got: new Set(), storm: lv.storm ? lv.start[1] + 80 : null, caught: 0, cp: [x, y],
    markers: lv.climbs.filter(c => c.cues.look).map(c => ({ id: c.id, x: c.x, y: c.bottom, used: false })),
    goat: lv.goat ? new LeadAnimal(lv.path, lv.stops, GOAT) : null, look: new LookCue(), side: 0,
    p: { x, y, vx: 0, vy: 0, st: 'ground', face: 1, run: 0, b: 0, c: null, tm: 0, cool: 0, coyote: 0, buffer: 0, k: 0, idle: 0 } };
}

/** x にある足場のうち、y0 から y1 へ落ちる間に最初に触れるもの */
export const landing = (lv, x, y0, y1) => lv.blocks.filter(b => x >= b.x0 && x <= b.x1 && b.top >= y0 - 0.01 && b.top <= y1).reduce((m, b) => !m || b.top < m.top ? b : m, null);
/** (x, y) の背後に岩の面があるか */
export const faceAt = (lv, x, y) => lv.blocks.some(b => x >= b.x0 && x <= b.x1 && b.top <= y);
export const climbAt = (lv, x, y, pad = 0) => lv.climbs.find(c => Math.abs(x - c.x) <= c.w / 2 + pad && y >= c.top - 0.01 && y <= c.bottom + 0.01) ?? null;

export function step(s, k) {
  const { lv, p } = s; s.ev = []; s.t += DT;
  if (s.win) { s.win++; p.vx = near(p.vx, 0, 8); p.idle += DT; follow(s); return s; }
  if (s.caught) { if (--s.caught === 0) respawn(s); return s; }
  s.clock += DT; p.cool = Math.max(0, p.cool - DT); p.buffer = k.jump && !p.held ? 0.12 : Math.max(0, p.buffer - DT); p.held = k.jump;
  const dir = (k.right ? 1 : 0) - (k.left ? 1 : 0), up = k.up && !p.upHeld; p.idle = dir || k.up || k.down || p.st !== 'ground' ? 0 : p.idle + DT;
  if (dir && (p.st === 'ground' || p.st === 'air')) p.face = dir;
  if (p.st === 'ground') ground(s, k, dir, up); else if (p.st === 'air') air(s, k, dir); else if (p.st === 'climb') climb(s, k, dir);
  else if (p.st === 'mantle') { p.tm += DT; const u = Math.min(1, p.tm / MANTLE); p.y = p.y0 + (p.c.top - p.y0) * (1 - (1 - u) ** 2); if (u >= 1) { p.y = p.c.top; land(s, true); } }
  else if (p.st === 'slip') { p.tm += DT; const u = p.tm / SLIP; p.y = p.y0 - 11 * (u < 0.3 ? Math.sin(u / 0.3 * Math.PI / 2) : Math.max(0, 1 - (u - 0.3) / 0.55)); if (u >= 1) { p.y = p.y0; p.st = 'ground'; } }
  p.upHeld = k.up; p.x = Math.min(lv.W - 10, Math.max(10, p.x));
  for (const f of lv.flowers) if (!s.got.has(f.id) && Math.hypot(f.x - p.x, f.y - (p.y - 12)) < 17) { s.got.add(f.id); s.ev.push({ k: 'flower', x: f.x, y: f.y }); }
  if (p.st === 'ground' && Math.abs(p.x - lv.goal[0]) < 12 && p.y === lv.goal[1]) { s.win = 1; s.ev.push({ k: 'win' }); }
  if (lv.storm && s.clock > lv.storm.wait) {
    s.storm = Math.min(s.storm - lv.storm.speed * DT, p.y + lv.storm.slack);
    if (p.y > s.storm + 4) { s.caught = 80; s.falls++; s.ev.push({ k: 'caught' }); }
  }
  follow(s); return s;
}
function follow(s) {
  const { p } = s; s.side = s.look.update(DT, p.x, p.y, p.st === 'climb' || p.st === 'mantle' ? [] : s.markers);
  if (s.goat) { const e = s.goat.update(DT, p.x, p.y); if (e) s.ev.push({ k: 'goat-' + e, x: s.goat.x, y: s.goat.y }); }
}
function respawn(s) { const { p } = s; [p.x, p.y] = s.cp; Object.assign(p, { vx: 0, vy: 0, st: 'ground', c: null, cool: 0 }); s.storm = p.y + 150; s.ev.push({ k: 'respawn' }); }
function land(s, quiet) { const { p } = s; p.st = 'ground'; p.vy = 0; p.c = null; if (p.y < s.cp[1]) s.cp = [p.x, p.y]; s.ev.push({ k: quiet ? 'top' : 'land', x: p.x, y: p.y }); }
function hop(s, vx) { const { p } = s; p.st = 'air'; p.vy = -JUMP; if (vx) p.vx = vx; p.buffer = p.coyote = 0; p.c = null; s.ev.push({ k: 'jump', x: p.x, y: p.y }); }
function grab(s, c) {
  const { p } = s; p.st = 'climb'; p.c = c; p.vx = p.vy = 0; p.y = Math.min(p.y, c.bottom); p.b = c.bottom - p.y; p.k = Math.floor(p.b / PULL);
  for (const m of s.markers) if (m.id === c.id) m.used = true; s.ev.push({ k: 'grab', x: p.x, y: p.y - 30, c });
}
function ground(s, k, dir, up) {
  const { lv, p } = s; p.vx = near(p.vx, dir * RUN, (dir ? 620 : 900) * DT); p.x += p.vx * DT; p.run += Math.abs(p.vx) * DT; p.coyote = 0.09;
  if (p.buffer > 0) return hop(s);
  if (k.up) {
    const c = climbAt(lv, p.x, p.y, 4);
    if (c && p.y > c.top + 1) return grab(s, c);
    // 新しく押したときだけ、登れない壁に手をかけて滑る
    if (up && faceAt(lv, p.x, p.y - 34)) { p.st = 'slip'; p.tm = 0; p.y0 = p.y; p.vx = 0; s.slips++; s.ev.push({ k: 'slip', x: p.x, y: p.y }); return; }
  }
  if (k.down) { const c = lv.climbs.find(c => Math.abs(p.x - c.x) <= c.w / 2 + 2 && Math.abs(c.top - p.y) < 1 && !c.mid); if (c) { p.y += 23; return grab(s, c); } }
  if (!lv.blocks.some(b => b.top === p.y && p.x >= b.x0 && p.x <= b.x1)) p.st = 'air';
}
function air(s, k, dir) {
  const { lv, p } = s; p.coyote = Math.max(0, p.coyote - DT); if (p.buffer > 0 && p.coyote > 0) return hop(s);
  p.vx = near(p.vx, dir * RUN, 480 * DT); p.vy = Math.min(330, p.vy + GRAVITY * (p.vy < 0 && !k.jump ? 1.8 : 1) * DT); p.x += p.vx * DT;
  const y1 = p.y + p.vy * DT, b = p.vy >= 0 && landing(lv, p.x, p.y, y1);
  if (b) { p.y = b.top; return land(s); } p.y = y1;
  if (k.up && !p.cool) { const c = climbAt(lv, p.x, p.y, 3); if (c && p.y > c.top + 6) grab(s, c); }
}
function climb(s, k, dir) {
  const { lv, p } = s; if (p.buffer > 0) { p.cool = 0.3; return hop(s, dir * 74); }
  // 1回の引き上げごとに、ぐっと伸びて少しゆるむ
  const v = CLIMB * (0.62 + 0.6 * Math.sin(Math.PI * (p.b / PULL % 1))), dy = ((k.down ? 1 : 0) - (k.up ? 1 : 0)) * v * DT, wide = p.c.w > 30;
  if (dy) { const y = p.y + dy, c = climbAt(lv, p.x, y) ?? (Math.abs(p.x - p.c.x) > p.c.w / 2 && climbAt(lv, p.x, y, 5)); if (c) { p.c = c; p.y = y; } else if (dy > 0) { const b = landing(lv, p.x, p.y, y + 1); if (b) { p.y = b.top; return land(s, true); } } }
  if (wide && dir) { const x = p.x + dir * CLIMB * 0.8 * DT, c = climbAt(lv, x, p.y); if (c) { p.x = x; p.c = c; p.b2 = (p.b2 ?? 0) + CLIMB * 0.8 * DT; } } else if (!wide) p.x = near(p.x, p.c.x, 50 * DT);
  p.moving = !!(dy || (wide && dir)); p.b = p.c.bottom - p.y; const n = Math.floor(p.b / PULL); if (n !== p.k) { p.k = n; s.ev.push({ k: 'hand', x: p.x + (n & 1 ? 5 : -5), y: p.y - 34, c: p.c }); }
  if (!p.c.mid && k.up && p.y < p.c.top + 24) { p.st = 'mantle'; p.tm = 0; p.y0 = p.y; s.ev.push({ k: 'mantle' }); }
}
export { handsAt };
