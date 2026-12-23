// The popup: definitions, and the editor for a highlight.
import { $, html, render, toast } from './util.js';
import { lookup, POS } from './dict.js';
import { addWord, findWord, removeWord, save } from './store.js';

const pop = $('#pop');
let back, after;
export function closePop() {
  if (pop.hidden) return;
  pop.hidden = true;
  const fn = after; after = null; fn?.();
  if (back?.isConnected) back.focus({ preventScroll: true });
}
function openPop(content, rect, onClose) {
  closePop();
  back = document.activeElement === document.body ? null : document.activeElement; after = onClose;
  render(pop, content); pop.hidden = false; place(rect);
  pop.focus({ preventScroll: true });
}
function place(rect) {
  pop.style.cssText = '';
  if (innerWidth <= 640 || !rect) return;  // CSS makes it a bottom sheet / centred card
  const w = pop.offsetWidth, h = pop.offsetHeight, below = rect.bottom + 10;
  pop.style.left = `${Math.min(innerWidth - w - 16, Math.max(16, rect.left + rect.width / 2 - w / 2))}px`;
  pop.style.top = `${below + h < innerHeight - 8 ? below : Math.max(8, rect.top - h - 10)}px`;
  pop.style.bottom = 'auto'; pop.style.transform = 'none';
}
addEventListener('keydown', e => { if (e.key === 'Escape') closePop(); });
document.addEventListener('pointerdown', e => { if (!pop.hidden && !pop.contains(e.target)) closePop(); });
addEventListener('hashchange', () => closePop());

/** Show what a word means. ctx: { sentence, from, rect, onChange } */
export async function define(raw, ctx = {}) {
  let found;
  try { found = await lookup(raw); }
  catch { toast('The dictionary has not loaded yet. Connect once so it can be saved for offline use.'); return; }
  if (!found.length) {
    openPop(html`<h2>${raw}</h2><p>This one isn’t in the dictionary. It may be a name, a very rare word or an old spelling.</p><button data-x>Close</button>`, ctx.rect);
    $('[data-x]', pop).onclick = closePop;
    return;
  }
  let pick = [0, 0];
  const draw = first => {
    const chosen = found[pick[0]], saved = findWord(chosen.word);
    const all = found.map((f, i) => html`
      <div class="entry"><h2>${f.word}${i === 0 && 'speechSynthesis' in window ? html` <button class="say" data-say aria-label="Hear ${f.word}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l6 5V4L8 9zM17 8.5a5 5 0 0 1 0 7M19.5 6a8.5 8.5 0 0 1 0 12"/></svg></button>` : ''}</h2>
      ${f.senses.map((s, j) => html`<label class="sense"><input type="radio" name="sense" value="${i}-${j}" ${pick[0] === i && pick[1] === j ? 'checked' : ''}>
        <span><i>${POS[s[0]] ?? ''}</i> ${s[1]}${s[2] ? html`<q>${s[2]}</q>` : ''}</span></label>`)}</div>`);
    const body = html`<div class="scroller">${all}</div>
      <div class="row">${saved
        ? html`<button class="main" data-swap>Use this meaning</button><button data-drop>Remove from word bank</button>`
        : html`<button class="main" data-add>Add to word bank</button>`}<button data-x>Close</button></div>`;
    if (first) openPop(body, ctx.rect); else { const top = $('.scroller', pop).scrollTop; render(pop, body); $('.scroller', pop).scrollTop = top; }
    pop.onchange = e => { pick = e.target.value.split('-').map(Number); draw(); $('input:checked', pop).focus(); };
    pop.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      const f = found[pick[0]], s = f.senses[pick[1]];
      if ('say' in b.dataset) { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(found[0].word); u.lang = 'en'; speechSynthesis.speak(u); return; }
      if ('add' in b.dataset) { addWord({ word: f.word, form: raw, pos: s[0], def: s[1], sentence: ctx.sentence || s[2] || '', from: ctx.from }); toast(`${f.word} is in your word bank`); }
      if ('swap' in b.dataset) { const w = findWord(f.word); w.pos = s[0]; w.def = s[1]; save(); toast('Meaning updated'); }
      if ('drop' in b.dataset) { const undo = removeWord(findWord(f.word).id); toast(`${f.word} removed`, 'Undo', () => { undo(); ctx.onChange?.(); }); }
      closePop(); if (!('x' in b.dataset)) ctx.onChange?.();
    };
  };
  draw(true);
}

export const TAGS = { main: 'Main idea', great: 'Great line', lost: 'Confusing', ask: 'My question' };
export function editNote(note, rect, { onChange, onDelete }) {
  openPop(html`<h2 class="small">Your highlight</h2>
    <div class="tags">${Object.entries(TAGS).map(([k, v]) => html`<label class="tag ${k}"><input type="radio" name="tag" value="${k}" ${note.tag === k ? 'checked' : ''}>${v}</label>`)}</div>
    <label for="note-text">Note in the margin</label><textarea id="note-text" rows="3" placeholder="What made you stop here?">${note.text}</textarea>
    <div class="row"><button class="main" data-x>Done</button><button data-del>Delete highlight</button></div>`, rect, onChange);
  pop.onchange = e => { if (e.target.name === 'tag') { note.tag = e.target.value; save(); } };
  pop.oninput = e => { if (e.target.id === 'note-text') { note.text = e.target.value; save(); } };
  pop.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if ('del' in b.dataset) { after = null; closePop(); onDelete(); } else closePop();
  };
}
