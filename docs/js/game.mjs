import { LEVELS } from './levels.mjs';
import { createState, step, climbAt, DT } from './core.mjs';
import { createBot } from './bot.mjs';
import { Scene, CUES } from './scene.mjs';
import { $, $$, T, el, store, localize } from './dom.mjs';
import { sfx, ambience, wake } from './audio.mjs';
import { cueIcon, logo } from './icons.mjs';
export const CUE_NAMES = { vine: ['つた', 'Vines'], paint: ['ペイント', 'Paint'], hold: ['ホールド', 'Holds'], goat: ['山羊', 'Goat'], light: ['光', 'Light'], look: ['視線', 'Gaze'] };
export const STAGES = [['夜明けの青岩', 'Dawn Slate'], ['苔むす谷', 'Mossy Valley'], ['嵐の稜線', 'Storm Ridge']];
const keys = { left: 0, right: 0, up: 0, down: 0, jump: 0 }, MAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', Space: 'jump', KeyZ: 'jump' };
const on = Object.fromEntries(CUES.map(c => [c, true])); let mode = 'title', n = 0, s, sc, bot, scale = 3, acc = 0, last = 0, active = false, paused = false, frozen = false, hint = 0, view = 0, attract = 0;
const cv = $('#screen'), g = cv.getContext('2d'), fmt = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}.${Math.floor(t * 10 % 10)}`;

function size() { const w = innerWidth, h = innerHeight - $('header').offsetHeight; scale = Math.max(2, Math.round(Math.min(w / 400, h / 235)), Math.ceil(w / 1090)); return [Math.ceil(w / scale), Math.ceil(h / scale)]; }
function load(i, m) {
  n = i; mode = m; s = createState(LEVELS[i]); bot = createBot(LEVELS[i]); const [w, h] = size(); sc = new Scene(LEVELS[i], w, h); cv.width = w; cv.height = h; cv.style.width = w * scale + 'px'; cv.style.height = h * scale + 'px'; acc = 0; hint = 0; paused = false;
  $('#title').hidden = m !== 'title'; $('#hud').hidden = m !== 'play'; $('#card').hidden = true; document.body.dataset.mode = m; if (m === 'play') { cv.focus({ preventScroll: true }); chips(); hud(); } render();
}
export function start(i) { wake(); history.replaceState(null, '', '#/'); load(i, 'play'); }
export function title() { on.look = on.goat = on.light = on.hold = on.vine = on.paint = true; view = 0; look(); load(attract % 3, 'title'); menu(); }
function menu() { const box = $('#stages'); box.replaceChildren(...STAGES.map((q, i) => { const b = store.get('best' + i); return el('button', { onclick: () => start(i) }, el('b', { textContent: `${i + 1} ${T(...q)}` }), el('small', { textContent: b ? fmt(+b) : '—' })); })); logo($('#logo'), T('テガカリ', 'HANDHOLD'), T(38, 34)); }
function render() { sc.camera(s, mode === 'title' ? 0.05 : 0.09, mode === 'title' && sc.w > 330 ? 0.68 : 0.5); sc.draw(s, on); g.drawImage(sc.cv, 0, 0); }
function tick() {
  step(s, mode === 'title' ? bot(s) : keys); sc.events(s); if (mode === 'play') for (const e of s.ev) sfx(e);
  if (mode === 'title') { if (s.win > 150) { attract++; cv.classList.add('fade'); s.win = -1e9; setTimeout(() => { if (mode === 'title') load(attract % 3, 'title'); cv.classList.remove('fade'); }, 420); } return; }
  if (s.win === 130) result(); if (n === 2) ambience(0.16 + sc.stormHead * 0.5, 0.2 + sc.stormHead); else ambience(n === 1 ? 0.13 : 0.08, n === 1 ? 0.9 : 0.1);
  message();
}
function message() {
  const p = s.p, m = $('#sign'), slip = s.ev.some(e => e.k === 'slip'), back = s.ev.some(e => e.k === 'respawn'); let t = null;
  if (slip) { t = T('つかめる所がない', 'Nothing to hold on to'); hint = 110; } else if (back) { t = T('嵐に追いつかれた。最後の段から', 'The storm caught you. Back to the last ledge'); hint = 150; } else if (hint > 0) { hint--; return; }
  else if (s.t < 6 && n === 0 && p.x < s.lv.start[0] + 24) t = T('← → で歩く', '← → to walk'); else if (n === 0 && p.st === 'ground' && s.cp[1] === s.lv.start[1] && climbAt(s.lv, p.x, p.y, 5)) t = T('↑ で登る', '↑ to climb'); else if (n === 2 && s.clock > 1.5 && s.clock < 6) t = T('下から嵐が来る', 'The storm is rising');
  if (m.textContent !== (t ?? '')) m.textContent = t ?? ''; m.classList.toggle('show', !!t);
}
function hud() { $('#h-stage').textContent = `${n + 1} ${T(...STAGES[n])}`; $('#h-time').textContent = fmt(s.clock); $('#h-flower').textContent = `✿ ${s.got.size}/3`; $('#h-slip').textContent = T(`滑り ${s.slips}`, `Slips ${s.slips}`); }
function chips() { const used = new Set(LEVELS[n].climbs.flatMap(c => Object.keys(c.cues))); $('#cues').replaceChildren(...CUES.map((c, i) => { const b = el('button', { onclick: () => toggle(c), disabled: !used.has(c) }, cueIcon(c), el('span', { textContent: T(...CUE_NAMES[c]) }), el('kbd', { textContent: i + 1 })); b.setAttribute('aria-pressed', on[c]); b.dataset.cue = c; return b; })); }
function toggle(c) { on[c] = !on[c]; $(`#cues [data-cue=${c}]`)?.setAttribute('aria-pressed', on[c]); cv.focus({ preventScroll: true }); }
const VIEWS = [['カラー', 'Colour'], ['グレー', 'Grey'], ['縮小', 'Small']]; function look() { cv.dataset.view = view; $('#b-view').textContent = T('見え方: ', 'View: ') + T(...VIEWS[view]); }
function pause(v = !paused) { if (mode !== 'play' || s.win) return; paused = v; if (v) card(T('ひと休み', 'Paused'), '', [[T('続ける', 'Resume'), () => pause(false)], [T('最初から', 'Restart'), () => load(n, 'play')], [T('タイトルへ', 'Title'), title]]); else { $('#card').hidden = true; cv.focus({ preventScroll: true }); } }
function card(head, body, acts) { const c = $('#card'); c.replaceChildren(el('h2', { textContent: head }), ...(body ? [body] : []), el('div', { className: 'row' }, ...acts.map(([t, f], i) => el('button', { textContent: t, onclick: f, className: i ? '' : 'go' })))); c.hidden = false; $('.go', c).focus(); }
function result() {
  const best = +store.get('best' + n) || Infinity, rec = s.clock < best, used = CUES.filter(c => on[c] && LEVELS[n].climbs.some(q => q.cues[c])); if (rec) store.set('best' + n, s.clock);
  const row = (a, b) => el('div', {}, el('dt', { textContent: a }), el('dd', {}, b)), icons = el('span', { className: 'icons' }, ...used.map(cueIcon)); if (!used.length) icons.textContent = T('なし', 'none');
  card(T('登頂', 'Summit'), el('dl', {}, row(T('時間', 'Time'), fmt(s.clock) + (rec ? T('　自己ベスト', '  best') : '')), row(T('花', 'Flowers'), `${s.got.size} / 3`), row(T('滑った回数', 'Slips'), String(s.slips)), row(T('使った手がかり', 'Cues on'), icons)),
    [n < 2 ? [T('次の山へ', 'Next climb'), () => start(n + 1)] : [T('タイトルへ', 'Title'), title], [T('手がかりなしで登る', 'Climb with no cues'), () => { CUES.forEach(c => on[c] = false); load(n, 'play'); }], [T('もう一度', 'Again'), () => load(n, 'play')]]);
}
function frame(now) { requestAnimationFrame(frame); if (!active || frozen) return; acc = Math.min(0.1, acc + (now - last) / 1000); last = now; if (paused || document.hidden) { acc = 0; return; } let did = 0; while (acc >= DT) { acc -= DT; tick(); did++; } if (did) { render(); if (mode === 'play' && !s.win) hud(); } }
export function show(v) { active = v; last = performance.now(); if (!v) ambience(0); if (v && !s) title(); }
export function init() {
  addEventListener('keydown', e => { if (!active || e.metaKey || e.ctrlKey) return; const k = MAP[e.code]; if (mode === 'title') { if ((e.code === 'Enter' || e.code === 'Space') && !e.target.closest('button,a')) { e.preventDefault(); start(0); } return; } if (k && !paused && $('#card').hidden) { keys[k] = 1; e.preventDefault(); } if (e.repeat) return; const i = 'Digit1 Digit2 Digit3 Digit4 Digit5 Digit6'.split(' ').indexOf(e.code); if (i >= 0 && !$$('#cues button')[i].disabled) toggle(CUES[i]); if (e.code === 'KeyR') load(n, 'play'); if (e.code === 'KeyV') $('#b-view').click(); if (e.code === 'KeyP' || e.code === 'Escape') pause(); });
  addEventListener('keyup', e => { const k = MAP[e.code]; if (k) keys[k] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
  for (const b of $$('#pad [data-key]')) { const set = v => e => { e.preventDefault(); wake(); keys[b.dataset.key] = v; b.classList.toggle('down', !!v); }; b.addEventListener('pointerdown', e => { try { b.setPointerCapture(e.pointerId); } catch { /* 合成イベント */ } set(1)(e); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, set(0)); b.addEventListener('contextmenu', e => e.preventDefault()); }
  $('#start').onclick = () => start(0); $('#b-retry').onclick = () => load(n, 'play'); $('#b-pause').onclick = () => pause(); $('#b-view').onclick = () => { view = (view + 1) % 3; look(); cv.focus({ preventScroll: true }); };
  document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') pause(true); }); let tm; addEventListener('resize', () => { clearTimeout(tm); tm = setTimeout(() => { if (!sc) return; const [w, h] = size(); sc.resize(w, h); sc.cam = null; cv.width = w; cv.height = h; cv.style.width = w * scale + 'px'; cv.style.height = h * scale + 'px'; render(); }, 120); });
  addEventListener('langchange', () => { if (!s) return; menu(); look(); if (mode === 'play') { chips(); hud(); } $('#sign').textContent = ''; }); look(); requestAnimationFrame(frame);
  // 撮影と検証のための入口
  if (new URLSearchParams(location.search).has('debug')) window.tegakari = { get s() { return s; }, get sc() { return sc; }, on, keys, load, render, freeze: (v = true) => { frozen = v; }, tick: () => { tick(); render(); }, step: tick, hud, bot: () => bot(s), makeBot: createBot, LEVELS, toggle };
}
