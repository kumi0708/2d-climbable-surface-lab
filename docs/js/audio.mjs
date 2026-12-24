// 効果音と環境音。音のファイルは使わず、その場で合成する
import { store } from './dom.mjs';
let ac, out, wind, windGain; export let on = store.get('sound') !== 'off';
export function setSound(v) { on = v; store.set('sound', v ? 'on' : 'off'); if (out) out.gain.setTargetAtTime(v ? 0.5 : 0, ac.currentTime, 0.05); }
export function wake() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; } const C = window.AudioContext ?? window.webkitAudioContext; if (!C) return;
  ac = new C(); out = ac.createGain(); out.gain.value = on ? 0.5 : 0; out.connect(ac.destination);
  const b = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), d = b.getChannelData(0); let v = 0; for (let i = 0; i < d.length; i++) { v = v * 0.98 + (Math.random() * 2 - 1) * 0.02; d[i] = v * 6 * Math.min(1, i / 4000, (d.length - i) / 4000); }
  const s = ac.createBufferSource(); s.buffer = b; s.loop = true; wind = ac.createBiquadFilter(); wind.type = 'bandpass'; wind.frequency.value = 420; wind.Q.value = 0.6; windGain = ac.createGain(); windGain.gain.value = 0; s.connect(wind).connect(windGain).connect(out); s.start();
}
/** 風の強さ。嵐が近いほど強く、高くなる */
export function ambience(level, bright = 0) { if (!ac) return; windGain.gain.setTargetAtTime(level, ac.currentTime, 0.4); wind.frequency.setTargetAtTime(320 + bright * 900, ac.currentTime, 0.5); }
function tone(f, len, type = 'triangle', vol = 0.2, to = f, at = 0) { const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0005, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02); }
function puff(len, freq, vol, q = 1) { const n = ac.createBufferSource(), b = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = b.getChannelData(0), f = ac.createBiquadFilter(), g = ac.createGain(); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2; n.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol; n.connect(f).connect(g).connect(out); n.start(); }
const S = {
  jump: () => tone(260, 0.13, 'square', 0.05, 470), land: () => puff(0.09, 380, 0.5), top: () => { tone(392, 0.12, 'triangle', 0.13); tone(587, 0.2, 'triangle', 0.13, 587, 0.07); }, grab: () => puff(0.08, 1300, 0.5, 2), mantle: () => puff(0.2, 600, 0.35),
  hand: e => e.c?.cues.vine ? puff(0.1, 2600, 0.3, 1.5) : puff(0.05, 1700, 0.45, 3), slip: () => { puff(0.55, 800, 0.8); tone(210, 0.45, 'sawtooth', 0.05, 85); },
  'goat-hop': () => tone(700, 0.05, 'triangle', 0.035, 880), 'goat-land': () => { tone(1890, 0.25, 'sine', 0.03); tone(2530, 0.18, 'sine', 0.018); },
  flower: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.3, 'triangle', 0.1, f, i * 0.06)), caught: () => { puff(0.9, 260, 1.3); tone(150, 0.8, 'sawtooth', 0.1, 45); },
  win: () => [0, 1.1, 2.2].forEach((a, i) => [220, 441, 663, 925, 1190].forEach((f, k) => tone(f, 2.6 - k * 0.35, 'sine', 0.17 / (k + 1) * (1 - i * 0.25), f, a))),
};
export function sfx(e) { if (ac && on && S[e.k]) S[e.k](e); }
