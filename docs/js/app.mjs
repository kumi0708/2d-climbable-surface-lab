import { $, $$, T, lang, setLang, localize } from './dom.mjs';
import * as game from './game.mjs';
import * as lab from './lab.mjs';
import { on, setSound, wake } from './audio.mjs';
const sound = v => { $('#sound').textContent = T('音 ', 'Sound ') + (v ? T('オン', 'on') : T('オフ', 'off')); }, tongue = () => { $('#lang').textContent = T('English', '日本語'); document.title = T('テガカリ — その壁は、登れる', 'HANDHOLD — That wall wants to be climbed'); };
$('#sound').onclick = () => { wake(); setSound(!on); sound(on); }; $('#lang').onclick = () => { setLang(lang === 'ja' ? 'en' : 'ja'); sound(on); tongue(); };
function route() { const isLab = location.hash.startsWith('#/lab'); $('#play').hidden = isLab; $('#lab').hidden = !isLab; for (const a of $$('[data-nav]')) a.toggleAttribute('aria-current', (a.dataset.nav === 'lab') === isLab); game.show(!isLab); lab.show(isLab, location.hash.split('/')[2]); }
localize(); sound(on); tongue(); game.init(); await document.fonts.load('38px DotGothic16', 'テガカリHANDHOLD').catch(() => {}); addEventListener('hashchange', route); $('.brand').onclick = e => { e.preventDefault(); if (location.hash.startsWith('#/lab')) location.hash = '#/'; game.title(); }; route();
