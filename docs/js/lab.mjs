import { $, $$, T, el } from './dom.mjs';
import { canvas, clamp, hash, noise } from './pix.mjs';
import { CUES } from './scene.mjs';
import { CUE_NAMES } from './game.mjs';
import { cueIcon } from './icons.mjs';
import { KINDS, KIND_NAMES, wall, rockOf, drawWall, measure } from './labart.mjs';
import { nub } from './scene.mjs';
import { Route, stopsOn, LeadAnimal, LookCue, holdHeights, handsAt } from './cues.mjs';
import * as S from './sprites.mjs';
import * as R from './rock.mjs';
const TABS = [['wall', '見分けやすさ', 'Readability'], ['table', '岩 × 手がかり', 'Rock × cue'], ['hands', '手とホールド', 'Hands & holds'], ['goat', '先導する山羊', 'Lead goat'], ['look', '頭の向き', 'Head turn']];
let tab = 'wall', loop = null, visible = false, raf = 0, last = 0; const root = $('#lab');
const seg = (items, get, set) => { const box = el('div', { className: 'seg' }), draw = () => $$('button', box).forEach((b, i) => b.setAttribute('aria-pressed', items[i][0] === get())); for (const [v, ja, en] of items) box.append(el('button', { textContent: T(ja, en), onclick: () => { set(v); draw(); } })); draw(); return box; };
const field = (name, ...k) => el('fieldset', {}, el('legend', { textContent: name }), ...k);
const range = (name, min, max, step, get, set, unit = 'px') => { const out = el('b', { className: 'num2', textContent: get() + unit }), i = el('input', { type: 'range', min, max, step, value: get(), oninput: () => { set(+i.value); out.textContent = i.value + unit; } }); i.dataset.name = name; return el('label', {}, el('span', {}, name, out), i); };
const bench = (cv, extra, title, text, ...ctl) => el('div', { className: 'bench' }, el('div', { className: 'stage' }, cv, ...extra), el('div', { className: 'ctl' }, el('h2', { textContent: title }), el('p', { textContent: text }), ...ctl));
const show1 = r => r < 0 ? T(`逆 ${(-r).toFixed(1)}:1`, `inverted ${(-r).toFixed(1)}:1`) : `${r.toFixed(1)}:1`;
const pose = o => ({ vx: 0, vy: 0, run: 0, b: 0, tm: 0, st: 'ground', face: 1, ...o });

// ───── 1. 見分けやすさ ─────
const W = { kind: 'slate', cues: new Set(['hold']), off: 0, view: 0, tone: 'green', go: 1 };
function wallTab() {
  const st = wall(320, 200, 160), cv = canvas(320, 200), g = cv.getContext('2d'), list = el('div', { className: 'cue-list' }); let b = 0, st2 = 'climb', tm = 0, look = 0;
  const opt = () => ({ off: W.off, tone: W.tone }), fill = () => { list.replaceChildren(...CUES.map(c => { const r = c === 'look' ? null : measure(W.kind, st, c, opt()), e = el('button', { onclick: () => { W.cues.has(c) ? W.cues.delete(c) : W.cues.add(c); fill(); } }, cueIcon(c), T(...CUE_NAMES[c]), el('em', { textContent: r === null ? '—' : show1(r), className: r >= 3 ? 'pass' : '' })); e.setAttribute('aria-pressed', W.cues.has(c)); e.dataset.cue = c; return e; })); };
  const node = bench(cv, [], T('どの壁が登れるか、わかりますか', 'Can you tell which wall climbs?'), T('手がかりを1つずつ重ね、グレーと縮小でも残るかを見ます。数字は壁とのコントラスト比です。3:1以上が緑になります。', 'Layer the cues, then check that they survive greyscale and shrinking. The numbers are contrast against the bare wall; 3:1 or better turns green.'),
    field(T('岩', 'Rock'), seg(KINDS.map(k => [k, ...KIND_NAMES[k]]), () => W.kind, v => { W.kind = v; fill(); })), field(T('手がかり', 'Cues'), list), field(T('つたの色', 'Vine colour'), seg([['green', '緑の葉', 'Green'], ['red', '赤い葉', 'Red']], () => W.tone, v => { W.tone = v; fill(); })),
    range(T('光のずれ', 'Light offset'), -110, 110, 2, () => W.off, v => { W.off = v; W.cues.add('light'); fill(); }), field(T('見え方', 'View'), seg([[0, 'カラー', 'Colour'], [1, 'グレー', 'Grey'], [2, '幅400px', '400 px wide']], () => W.view, v => { W.view = v; view(); })));
  const view = () => { cv.dataset.view = W.view; $('.stage', node).classList.toggle('small', W.view === 2); }; fill(); view();
  loop = (dt, t) => { const len = st.c.bottom - st.c.top; if (st2 === 'climb') { b += dt * 34; if (b > len - 24) { st2 = 'mantle'; tm = 0; } } else if (st2 === 'mantle') { tm += dt; if (tm > 0.42) { st2 = 'rest'; tm = 0; } } else { tm += dt; if (tm > 1.6) { st2 = 'climb'; b = 0; } }
    const y = st2 === 'rest' ? st.c.top : st2 === 'mantle' ? st.c.bottom - b - (len - b) * (1 - (1 - tm / 0.42) ** 2) : st.c.bottom - b; drawWall(g, W.kind, st, W.cues, { ...opt(), t, shake: st2 === 'climb' ? { x: 160, y: y - 16 } : null });
    g.drawImage(S.hero(pose({ x: 160, y, st: st2 === 'rest' ? 'ground' : st2, b, tm }), W.cues.has('look') ? (st2 === 'rest' ? (tm > 0.3 ? 2 : 0) : 0) : 0, t), 160 - S.CX, Math.round(y) - S.CY);
    if (W.cues.has('look')) { const near = Math.floor(t / 2) % 2; g.drawImage(S.hero(pose({ face: near ? 1 : -1 }), t % 2 > 0.3 ? 1 : 0, t), 104 - S.CX, st.c.bottom - S.CY); } };
  return node;
}

// ───── 2. 岩と手がかりの組み合わせ ─────
let grey = false;
function tableTab() {
  const box = el('div', { className: 'matrix' }), st = wall(120, 160, 54), cues = ['vine', 'paint', 'hold', 'goat', 'light']; box.append(el('span'), ...cues.map(c => el('span', { className: 'h', textContent: T(...CUE_NAMES[c]) })));
  for (const k of KINDS) { box.append(el('span', { textContent: T(...KIND_NAMES[k]) })); for (const c of cues) { const cv = canvas(120, 160); drawWall(cv.getContext('2d'), k, st, new Set([c]), { tone: 'green' }); const r = measure(k, st, c, { tone: 'green' }); box.append(el('figure', {}, cv, el('figcaption', { textContent: show1(r), className: r >= 3 ? 'pass' : 'num' }))); } }
  const paint = () => $$('canvas', box).forEach(c => c.style.filter = grey ? 'grayscale(1)' : ''); paint(); loop = null;
  return el('div', {}, field('', seg([[false, 'カラー', 'Colour'], [true, 'グレー', 'Grey']], () => grey, v => { grey = v; paint(); })), box, el('p', { className: 'note', textContent: T('同じ手がかりでも、岩の色が変わると見え方が変わります。黄色は明るい砂岩で弱くなり、緑の葉は苔に溶けます。', 'The same cue reads differently on every rock. Yellow weakens on pale sandstone; green leaves dissolve into moss.') }));
}

// ───── 3. 手とホールドの位置 ─────
const H = { gap: 7.4, first: 35, speed: 26 };
function handsTab() {
  const st = wall(210, 150, 105), cv = canvas(210, 150), g = cv.getContext('2d'); let b = 0, seen = []; const miss = el('b');
  loop = (dt, t) => { const len = st.c.bottom - st.c.top; b = (b + dt * H.speed) % (len - 24); g.drawImage(rockOf('slate', st), 0, 0); g.fillStyle = '#92b5d1'; g.fillRect(94, st.c.top + 3, 22, 2); const hs = holdHeights(len, H.first, H.gap);
    // ホールドだけを動かし、手は常に 35 + 7.4k に着く
    const q = canvas(210, 150), k = q.getContext('2d'); hs.forEach((h, i) => { const x = 105 + (i & 1 ? 5 : -5), y = Math.round(st.c.bottom - h); k.fillStyle = '#131a36'; k.fillRect(x - 3, y - 1, 6, 1); k.fillRect(x - 4, y, 8, 2); k.fillStyle = '#c6dfe9'; k.fillRect(x - 4, y + 2, 8, 1); k.fillStyle = '#92b5d1'; k.fillRect(x - 3, y + 3, 6, 1); }); g.drawImage(q, 0, 0);
    const y = st.c.bottom - b; g.globalAlpha = 0.72; g.drawImage(S.hero(pose({ st: 'climb', b }), 0, t), 105 - S.CX, Math.round(y) - S.CY); g.globalAlpha = 1; let worst = 0;
    [0, 1].forEach(i => { const h = handsAt(b)[i], near = hs.filter((_, j) => j % 2 === i).reduce((m, v) => Math.min(m, Math.abs(v - h.h)), 99); const edge = h.k < 0 || h.h > len - 8; /* 登り始めの岩と、上端の縁はホールドの外 */ if (!h.moving && !edge) worst = Math.max(worst, near); const c = h.moving || edge ? '#ffffff' : near < 1.5 ? '#6ff0a8' : '#ff6b57', X = 105 + (i ? 5 : -5), Y = Math.round(st.c.bottom - h.h); g.fillStyle = c; for (const [a, d, w, e] of [[-6, -4, 13, 1], [-6, 5, 13, 1], [-6, -4, 1, 10], [6, -4, 1, 10]]) g.fillRect(X + a, Y + d, w, e); g.fillRect(i ? X + 7 : 40, Y, i ? 168 - X - 7 : X - 46, 1); });
    g.fillStyle = '#ffdd30'; for (let i = 0; 35 + 7.4 * i < len - 8; i++) g.fillRect(174, Math.round(st.c.bottom - 35 - 7.4 * i), i % 2 ? 10 : 16, 1); g.fillRect(172, st.c.top + 8, 1, len - 8 - 35); cv.dataset.miss = worst;
    // 直近2秒でいちばん大きいずれを出す
    seen.push([t, worst]); seen = seen.filter(q => t - q[0] < 2); const top = Math.max(...seen.map(q => q[1])); miss.textContent = `${top.toFixed(1)}px`; miss.className = top < 1.5 ? 'pass' : 'num'; };
  return bench(cv, [], T('手が着く場所から、ホールドを決める', 'Place holds where the hands land'), T('手の高さはアニメーションが決めます。最初の手は35px、体が7.4px上がるごとに左右交互です。間隔を変えると、手が岩をつかみます。', 'The animation decides hand height: 35 px first, then alternating every 7.4 px. Change the spacing and the hands grab bare rock.'),
    range(T('ホールドの間隔', 'Hold spacing'), 5, 12, 0.1, () => H.gap, v => H.gap = v), range(T('最初の高さ', 'First hold'), 24, 46, 1, () => H.first, v => H.first = v), range(T('登る速さ', 'Climb speed'), 4, 60, 1, () => H.speed, v => H.speed = v, 'px/s'), el('div', { className: 'read' }, T('手とホールドのずれ', 'Hand to hold'), miss));
}

// ───── 4. 山羊 ─────
const G = { lead: 40, back: 72, safe: true, straight: false, mode: 'up' };
function goatTab() {
  const cw = 420, ch = 236, cv = canvas(cw, ch), g = cv.getContext('2d'), plot = canvas(1040, 210), pg = plot.getContext('2d'); plot.className = 'plot'; const pts = [[40, 214], [372, 214], [372, 158], [56, 158], [56, 102], [372, 102], [372, 48], [70, 48]], route = new Route(pts), stops = stopsOn(route), bg = canvas(cw, ch), k = bg.getContext('2d');
  k.drawImage(rockOf('slate', { w: cw, h: ch, c: { x: -80, w: 26, top: -60, bottom: 214 } }), 0, 0); for (const [y, a, b] of [[158, 30, 400], [102, 30, 400], [48, 40, 400]]) for (let x = a; x < b; x++) { const d = 4 + noise(x / 5, y) * 4; for (let i = 0; i < d; i++) { k.fillStyle = ['#bfe06c', '#7db84f', '#4b9146', '#2d6b3e', '#1d4a3a'][Math.min(4, Math.floor(i / d * 5))]; k.fillRect(x, y + i, 1, 1); } } k.fillStyle = 'rgba(8,12,34,.34)'; k.fillRect(0, 0, cw, ch);
  let goat, d = 60, log = [], hops = [], dir = 1, drag = false, face = 1, run = 0; const make = () => { const o = { lead: G.lead, comeBack: G.back, unsafe: !G.safe, straight: G.straight }, old = goat; goat = new LeadAnimal(route, stops, o); goat.straight = G.straight; if (old) { goat.stop = old.stop; [goat.x, goat.y] = route.point(stops[old.stop]); } }; make();
  const out = Object.fromEntries(['state', 'gap', 'back', 'hops'].map(q => [q, el('b')])), at = e => { const r = cv.getBoundingClientRect(); return route.closest((e.clientX - r.left) / r.width * cw, (e.clientY - r.top) / r.height * ch + 12).d; }; cv.onpointerdown = e => { drag = true; cv.setPointerCapture(e.pointerId); d = at(e); G.mode = 'hold'; $$('.seg button', node).forEach(b => b.dataset.m && b.setAttribute('aria-pressed', b.dataset.m === 'hold')); }; cv.onpointermove = e => { if (drag) d = at(e); }; cv.onpointerup = cv.onpointercancel = () => drag = false;
  const modes = seg([['up', '進む', 'Advance'], ['hold', '止まる', 'Stop'], ['down', '戻る', 'Retreat'], ['auto', '行き来', 'Back & forth']], () => G.mode, v => G.mode = v); $$('button', modes).forEach((b, i) => b.dataset.m = ['up', 'hold', 'down', 'auto'][i]);
  const node = bench(cv, [plot], T('先に行き、待ち、戻ってくる', 'Leads, waits, comes back'), T('道のりの差が緑の範囲なら先へ跳び、白なら待ち、赤まで離れると戻ります。主人公はドラッグで動かせます。', 'Within the green stretch the goat hops ahead, within white it waits, and past red it comes back. Drag the climber along the path.'), field(T('主人公', 'Climber'), modes),
    range('lead', 20, 70, 1, () => G.lead, v => { G.lead = v; make(); }), range('come_back', 30, 120, 1, () => G.back, v => { G.back = v; make(); }), field(T('come_back が小さすぎるとき', 'If come_back is too small'), seg([[true, '安全な値へ上げる', 'Raise to safe'], [false, 'そのまま使う', 'Use as is']], () => G.safe, v => { G.safe = v; make(); })), field(T('差の測り方', 'Measure gap by'), seg([[false, '道のり', 'Path distance'], [true, '直線距離', 'Straight line']], () => G.straight, v => { G.straight = v; make(); })),
    el('div', { className: 'read' }, T('状態', 'State'), out.state, T('差（gap）', 'Gap'), out.gap, T('実際の come_back', 'Effective come_back'), out.back, T('直近5秒の跳躍', 'Hops in last 5 s'), out.hops));
  const path = (a, b, c) => { g.fillStyle = c; for (let q = Math.max(0, a); q < Math.min(route.length, b); q += 1) { const [x, y] = route.point(q); g.fillRect(Math.round(x), Math.round(y) + 3, 2, 3); } };
  loop = (dt, t) => { const v = drag ? 0 : G.mode === 'up' ? 1 : G.mode === 'down' ? -1 : G.mode === 'auto' ? (dir = d > route.length - 90 ? -1 : d < 50 ? 1 : dir) : 0; const o = route.point(d); d = clamp(d + v * 40 * dt, 0, route.length - 12); if (G.mode === 'up' && d > route.length - 14) d = 40, goat.stop = 1, goat.left = 0, [goat.x, goat.y] = route.point(stops[1]); const [x, y] = route.point(d), moving = Math.abs(x - o[0]) > 0.02, climbing = Math.abs(y - o[1]) > 0.02 || (!moving && pts.every(p => Math.abs(p[1] - y) > 1)); if (moving) { face = Math.sign(x - o[0]); run += Math.abs(x - o[0]) * 1.5; }
    if (goat.update(dt, x, y) === 'hop') hops.push(t); hops = hops.filter(q => t - q < 5); log.push([t, goat.gap, goat.state]); log = log.filter(q => t - q[0] < 10);
    g.drawImage(bg, 0, 0); path(d, d + goat.lead, '#58d98a'); path(d + goat.lead, d + goat.comeBack, '#eef3ff'); path(d + goat.comeBack, d + goat.comeBack + 46, '#ff6b57'); for (const q of stops) { const [a, b] = route.point(q); g.fillStyle = '#10142c'; g.fillRect(Math.round(a) - 3, Math.round(b) + 1, 7, 7); g.fillStyle = '#ffdd30'; g.fillRect(Math.round(a) - 2, Math.round(b) + 2, 5, 5); }
    g.drawImage(S.goat(goat.dir, goat.left ? 1 - goat.left / goat.hop : 0, t, !goat.left && goat.gap > 14), Math.round(goat.x) - S.GX, Math.round(goat.y) - S.GY + 1); g.drawImage(S.hero(pose({ st: climbing ? 'climb' : 'ground', b: 214 - y, face, run, vx: moving ? 60 : 0 }), 0, t), Math.round(x) - S.CX, Math.round(y) - S.CY + 1);
    out.state.textContent = { lead: T('先へ跳ぶ', 'hop ahead'), back: T('戻る', 'hop back'), wait: T('待つ', 'wait'), ignore: T('無視', 'ignore') }[goat.state]; out.gap.textContent = goat.gap.toFixed(0) + 'px'; out.back.textContent = goat.comeBack.toFixed(0) + 'px'; out.hops.textContent = hops.length; out.hops.className = hops.length > 11 && G.mode === 'hold' ? 'num' : '';
    const PH = 210, Y = q => clamp(PH - 26 - (q + 40) / 200 * (PH - 34), 4, PH - 26), X = q => 1040 - (t - q) * 98; pg.fillStyle = '#131939'; pg.fillRect(0, 0, 1040, PH); pg.fillStyle = '#58d98a2e'; pg.fillRect(0, Y(goat.lead), 1040, Y(-40) - Y(goat.lead)); pg.fillStyle = '#ff6b572e'; pg.fillRect(0, 4, 1040, Y(goat.comeBack) - 4); pg.font = '20px DotGothic16'; pg.fillStyle = '#ff9b83'; pg.fillText(`come_back ${goat.comeBack.toFixed(0)}`, 10, Y(goat.comeBack) - 6); pg.fillStyle = '#8fe3b4'; pg.fillText(`lead ${goat.lead}`, 10, Y(goat.lead) + 21); pg.fillStyle = '#a9b8dc'; pg.fillText(T('gap（直近10秒）', 'gap, last 10 s'), 868, PH - 6); pg.lineWidth = 3; pg.strokeStyle = '#ffdd30'; pg.beginPath(); log.forEach(([a, v2], i) => pg[i ? 'lineTo' : 'moveTo'](X(a), Y(v2))); pg.stroke(); };
  return node;
}

// ───── 5. 頭の向き ─────
const K = { enter: 72, exit: 96, delay: 0.3, mode: 'edge' };
function lookTab() {
  const cw = 420, ch = 200, cv = canvas(cw, ch), g = cv.getContext('2d'), plot = canvas(1040, 150), pg = plot.getContext('2d'); plot.className = 'plot'; const st = { w: cw, h: ch, c: { x: 210, w: 26, top: 50, bottom: 170 } }, m = [{ x: 210, y: 170, used: false }]; let cue = new LookCue(K), x = 100, drag = false, log = [], turns = [], face = 1, run = 0, prev = 0; const make = () => { cue = new LookCue(K); prev = 0; }, out = Object.fromEntries(['dist', 'side', 'turns'].map(q => [q, el('b')]));
  const at = e => { const r = cv.getBoundingClientRect(); x = clamp((e.clientX - r.left) / r.width * cw, 20, cw - 20); }; cv.onpointerdown = e => { drag = true; K.mode = 'hold'; $$('[data-m]', node).forEach(b => b.setAttribute('aria-pressed', b.dataset.m === 'hold')); cv.setPointerCapture(e.pointerId); at(e); }; cv.onpointermove = e => drag && at(e); cv.onpointerup = cv.onpointercancel = () => drag = false;
  const modes = seg([['edge', '境目で揺れる', 'Hover at the edge'], ['walk', '通りすぎる', 'Walk past'], ['hold', '止まる', 'Stop']], () => K.mode, v => K.mode = v); $$('button', modes).forEach((b, i) => b.dataset.m = ['edge', 'walk', 'hold'][i]);
  const node = bench(cv, [plot], T('入る距離と、出る距離を分ける', 'Separate the way in from the way out'), T('72px以内に入って0.3秒たつと向き、96pxを超えるまで向き続けます。出る距離を72pxにすると、境目で首を振り続けます。', 'Turn after 0.3 s inside 72 px, and keep looking until 96 px. Set the exit to 72 px as well and the head flickers at the edge.'), field(T('主人公', 'Climber'), modes),
    range(T('入る距離', 'Enter'), 40, 110, 1, () => K.enter, v => { K.enter = v; make(); }), range(T('出る距離', 'Exit'), 40, 140, 1, () => K.exit, v => { K.exit = v; make(); }), range(T('待ち時間', 'Delay'), 0, 1, 0.05, () => K.delay, v => { K.delay = v; make(); }, T('秒', ' s')), el('div', { className: 'read' }, T('距離', 'Distance'), out.dist, T('頭', 'Head'), out.side, T('直近10秒の首振り', 'Turns in last 10 s'), out.turns));
  const ring = (r, c) => { g.fillStyle = c; for (let a = 0; a < 6.283; a += 0.035) { const X = 210 + Math.cos(a) * r, Y = 170 - Math.abs(Math.sin(a)) * r; g.fillRect(Math.round(X), Math.round(Y), 2, 2); } };
  loop = (dt, t) => { const ox = x; if (!drag) { if (K.mode === 'edge') x = 210 - K.enter + Math.sin(t * 2.6) * 7; else if (K.mode === 'walk') { x += 44 * dt; if (x > cw - 22) x = 24; } } const v = x - ox, moving = Math.abs(v) > 0.05 && Math.abs(v) < 20; if (K.mode === 'walk') face = 1; else face = -1; if (moving) run += Math.abs(v) * 1.6; const side = cue.update(dt, x, 170, m); if (side !== prev) { turns.push(t); prev = side; } turns = turns.filter(q => t - q < 10); log.push([t, side]); log = log.filter(q => t - q[0] < 10);
    drawWall(g, 'slate', st, new Set(['hold']), { t }); g.fillStyle = 'rgba(8,12,34,.25)'; g.fillRect(0, 0, cw, ch); ring(K.exit, '#ff8b6a'); ring(K.enter, '#58d98a'); g.fillStyle = '#ffdd30'; g.fillRect(207, 167, 7, 7); if (cue.target) { const n = Math.abs(210 - x); for (let q = 14; q < n; q += 6) { g.fillStyle = side ? '#ffdd30' : '#8f9cc4'; g.fillRect(Math.round(x + Math.sign(210 - x) * q), 145, 3, 1); } } g.drawImage(S.hero(pose({ face, run, vx: moving ? 60 : 0 }), side, t), Math.round(x) - S.CX, 170 - S.CY + 1);
    out.dist.textContent = Math.abs(x - 210).toFixed(0) + 'px'; out.side.textContent = side === 2 ? T('見上げる', 'looking up') : side ? T('壁のほう', 'at the wall') : T('前', 'ahead'); out.turns.textContent = turns.length; out.turns.className = turns.length > 4 ? 'num' : '';
    const X = q => 1040 - (t - q) * 98; pg.fillStyle = '#131939'; pg.fillRect(0, 0, 1040, 150); pg.font = '20px DotGothic16'; pg.fillStyle = '#a9b8dc'; pg.fillText(T('壁', 'wall'), 10, 40); pg.fillText(T('前', 'ahead'), 10, 118); pg.strokeStyle = '#ffdd30'; pg.lineWidth = 3; pg.beginPath(); log.forEach(([a, s], i) => { const Y = s ? 34 : 112; if (!i) pg.moveTo(X(a), Y); else { pg.lineTo(X(a), log[i - 1][1] ? 34 : 112); pg.lineTo(X(a), Y); } }); pg.stroke(); };
  return node;
}
const make = { wall: wallTab, table: tableTab, hands: handsTab, goat: goatTab, look: lookTab };
function build() { loop = null; root.replaceChildren(el('div', { className: 'tabs' }, ...TABS.map(([k, ja, en]) => { const a = el('a', { href: '#/lab/' + k, textContent: T(ja, en) }); a.toggleAttribute('aria-current', k === tab); return a; })), make[tab]()); }
function tick(now) { if (!visible) return; raf = requestAnimationFrame(tick); if (globalThis.labFrozen) return; const n = Math.min(4, Math.floor((now - last) / 16.6)); if (n < 1) return; last = now; for (let i = 0; i < n; i++) { clock += 1 / 60; loop?.(1 / 60, clock); } } let clock = 0;
export function show(v, name) { visible = v; cancelAnimationFrame(raf); if (!v) { loop = null; return; } tab = make[name] ? name : 'wall'; build(); last = performance.now(); raf = requestAnimationFrame(tick); }
addEventListener('langchange', () => { if (visible) build(); });
