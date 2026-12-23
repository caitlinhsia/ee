// html`...` escapes every value unless it is itself html`` output (or an array of it).
class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }
const MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const put = v => v instanceof Safe ? v.s
  : Array.isArray(v) ? v.map(put).join('')
  : v === null || v === undefined || v === false ? ''
  : String(v).replace(/[&<>"']/g, c => MAP[c]);
export const html = (parts, ...vals) => new Safe(parts.reduce((out, p, i) => out + put(vals[i - 1]) + p));

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const render = (el, safe) => { el.innerHTML = safe.toString(); };
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
export const shuffle = list => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
/** Whole days since 1970 in the reader's own time zone. */
export const today = () => { const d = new Date(); return Math.floor((d - d.getTimezoneOffset() * 6e4) / 864e5); };
export const niceDate = ms => new Date(ms).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

let timer;
/** Short message at the bottom of the screen, optionally with one button. */
export function toast(text, label, action) {
  const el = $('#toast');
  render(el, html`<span>${text}</span>${label ? html`<button>${label}</button>` : ''}`);
  el.hidden = false;
  clearTimeout(timer);
  if (label) $('button', el).onclick = () => { el.hidden = true; action(); };
  timer = setTimeout(() => { el.hidden = true; }, label ? 9000 : 3500);
}
