export const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const store = { get: k => { try { return localStorage.getItem('tegakari.' + k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('tegakari.' + k, v); } catch { /* 保存できない環境でも遊べる */ } } };
export { store };
export let lang = new URLSearchParams(location.search).get('lang') ?? store.get('lang') ?? (navigator.language.startsWith('ja') ? 'ja' : 'en');
export const T = (ja, en) => lang === 'ja' ? ja : en;
export function localize(r = document) {
  document.documentElement.lang = lang;
  for (const e of $$('[data-ja]', r)) e.textContent = e.dataset[lang]; for (const e of $$('[data-ja-label]', r)) e.setAttribute('aria-label', e.getAttribute(`data-${lang}-label`));
}
export function setLang(v) { lang = v; store.set('lang', v); localize(); dispatchEvent(new Event('langchange')); }
export const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
