import { $, $$, html, render, toast, uid } from './util.js';
import { award, save, state } from './store.js';
import { define, editNote, TAGS } from './lookup.js';
import { norm } from './dict.js';

const WORD = /[A-Za-z]+(?:[’'-][A-Za-z]+)*/g;
const textBefore = (p, node, off) => { const r = document.createRange(); r.selectNodeContents(p); r.setEnd(node, off); return r.toString().length; };
/** The sentence of `text` around position i. */
export function sentenceAt(text, i) {
  const ends = [...text.matchAll(/[.!?]+["”’)]*(?=\s+["“‘(A-Z]|\s*$)|\n/g)].map(m => m.index + m[0].length);
  const start = ends.filter(e => e <= i).at(-1) ?? 0, end = ends.find(e => e > i) ?? text.length;
  const s = text.slice(start, end).trim();  // drop a speech mark whose partner is in another sentence
  if (s.endsWith('”') && !s.includes('“')) return s.slice(0, -1);
  return s.startsWith('“') && !s.includes('”') ? s.slice(1) : s;
}

let cleanup = null;
export const leaveReader = () => { cleanup?.(); cleanup = null; };

export function readerView(main, r) {
  const notes = state.notes[r.id] ??= [];
  const log = state.reads[r.id] ??= { at: 0, done: 0, score: null };
  let marking = false;

  render(main, html`<article class="reader" style="--size:${state.size}px">
    <div class="tools" role="toolbar" aria-label="Reading tools">
      <a class="btn" href="#shelf">Back to shelf</a>
      <div class="switch" role="group" aria-label="Reading mode"><button data-mode="read" aria-pressed="true">Just read</button><button data-mode="mark" aria-pressed="false">Annotate</button></div>
      <div class="sizes"><button data-size="-1" aria-label="Smaller text">A−</button><button data-size="1" aria-label="Larger text">A+</button></div>
      <form class="find"><label class="sr" for="find-word">Look up a word</label><input id="find-word" placeholder="Look up a word" autocomplete="off"></form>
    </div>
    <header class="${r.color}"><h1 tabindex="-1">${r.title}</h1><p>${[r.author, r.year].filter(Boolean).join(', ')}</p>${r.intro ? html`<p class="intro">${r.intro}</p>` : ''}</header>
    <div class="page">
      <div class="text"><p class="hint" id="hint"></p><div id="text" class="${r.kind === 'Poem' ? 'verse' : ''}"></div></div>
      <aside id="margin" hidden></aside>
    </div>
    <section id="after"></section></article>`);

  const box = $('#text'), aside = $('#margin');
  const from = r.title;
  const touch = matchMedia('(pointer:coarse)').matches;
  const hint = () => { $('#hint').textContent = marking ? 'Select a phrase, then choose a highlighter. Click a highlight to add a note.' : `${touch ? 'Tap' : 'Double-click'} any word to see what it means.`; };

  function draw() {
    const bank = new Set(state.words.flatMap(w => [w.word, norm(w.form)]));
    render(box, html`${r.paras.map((t, p) => {
      const mine = marking ? notes.filter(n => n.p === p) : [];
      const cuts = new Set([0, t.length]);
      for (const n of mine) { cuts.add(Math.min(n.start, t.length)); cuts.add(Math.min(n.end, t.length)); }
      const known = [];
      for (const m of t.matchAll(WORD)) if (bank.has(norm(m[0]))) { known.push([m.index, m.index + m[0].length]); cuts.add(m.index); cuts.add(m.index + m[0].length); }
      const at = [...cuts].sort((a, b) => a - b);
      return html`<p data-p="${p}">${at.slice(0, -1).map((s, i) => {
        const piece = t.slice(s, at[i + 1]);
        const n = mine.findLast(n => n.start <= s && n.end >= at[i + 1]);
        const k = known.some(([a, b]) => a <= s && b >= at[i + 1]);
        const inner = k ? html`<span class="known">${piece}</span>` : html`${piece}`;
        return n ? html`<mark class="${n.tag}" data-note="${n.id}">${inner}</mark>` : inner;
      })}</p>`;
    })}`);
    aside.hidden = !marking;
    $('.page').classList.toggle('marking', marking);
    const sorted = [...notes].sort((a, b) => a.p - b.p || a.start - b.start);
    render(aside, html`<h2>Your notes</h2>${sorted.length ? sorted.map(n => html`<button class="note ${n.tag}" data-note="${n.id}"><b>${TAGS[n.tag] ?? 'Highlight'}</b><span class="quote">${n.quote}</span>${n.text ? html`<span>${n.text}</span>` : ''}</button>`)
      : html`<p>Nothing yet. Try marking one line you love and one that confuses you.</p>`}`);
    hint();
  }

  const openNote = (id, el) => {
    const n = notes.find(n => n.id === id); if (!n) return;
    editNote(n, el.getBoundingClientRect(), { onChange: draw, onDelete: () => {
      const i = notes.indexOf(n); notes.splice(i, 1); save(); draw();
      toast('Highlight deleted', 'Undo', () => { notes.splice(i, 0, n); save(); if (box.isConnected) draw(); });
    } });
  };

  function wordAt(x, y) {
    const c = document.caretPositionFromPoint?.(x, y), rg = c ? null : document.caretRangeFromPoint?.(x, y);
    const node = c?.offsetNode ?? rg?.startContainer, off = c?.offset ?? rg?.startOffset;
    const p = node?.parentElement?.closest('[data-p]');
    if (!p || !box.contains(p) || node.nodeType !== 3) return;
    const i = textBefore(p, node, off), text = r.paras[p.dataset.p];
    const m = [...text.matchAll(WORD)].find(m => m.index <= i && m.index + m[0].length >= i);
    if (!m) return;
    define(m[0], { sentence: sentenceAt(text, m.index), from, rect: new DOMRect(x - 1, y - 12, 2, 24), onChange: draw });
  }

  let kind = 'mouse';
  box.addEventListener('pointerdown', e => { kind = e.pointerType; });
  box.addEventListener('dblclick', e => { if (kind === 'mouse') wordAt(e.clientX, e.clientY); });
  let wait;
  box.addEventListener('click', e => {
    if (!getSelection().isCollapsed) return;
    const mark = e.target.closest('mark');
    if (mark) {  // leave time for a double-click, which asks for the definition instead
      clearTimeout(wait);
      if (e.detail < 2) wait = setTimeout(() => { if (getSelection().isCollapsed) openNote(mark.dataset.note, mark); }, kind === 'mouse' ? 260 : 0);
      return;
    }
    if (kind !== 'mouse') wordAt(e.clientX, e.clientY);
  });
  aside.addEventListener('click', e => { const b = e.target.closest('[data-note]'); if (b) openNote(b.dataset.note, b); });

  // ---- highlighting
  const pens = $('#pens');
  render(pens, html`${Object.entries(TAGS).map(([k, v]) => html`<button class="tag ${k}" data-tag="${k}">${v}</button>`)}`);
  const picked = () => {
    const s = getSelection();
    if (!marking || s.isCollapsed || !s.rangeCount) return [];
    const g = s.getRangeAt(0);
    return $$('[data-p]', box).filter(p => g.intersectsNode(p)).map(p => {
      const t = r.paras[p.dataset.p];
      let start = p.contains(g.startContainer) ? textBefore(p, g.startContainer, g.startOffset) : 0;
      let end = p.contains(g.endContainer) ? textBefore(p, g.endContainer, g.endOffset) : t.length;
      while (start < end && /\s/.test(t[start])) start++;
      while (end > start && /\s/.test(t[end - 1])) end--;
      return { p: +p.dataset.p, start, end, quote: t.slice(start, end) };
    }).filter(n => n.end > n.start);
  };
  const onSelect = () => { pens.hidden = !picked().length; };
  document.addEventListener('selectionchange', onSelect);
  pens.onpointerdown = e => e.preventDefault();  // keep the selection
  pens.onclick = e => {
    const b = e.target.closest('[data-tag]'); if (!b) return;
    const made = picked().map(n => ({ id: uid(), ...n, tag: b.dataset.tag, text: '' }));
    if (!made.length) return;
    notes.push(...made); save(); getSelection().removeAllRanges(); pens.hidden = true; draw();
    openNote(made[0].id, $(`mark[data-note="${made[0].id}"]`));
  };

  // ---- toolbar
  $('.tools').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.mode) { marking = b.dataset.mode === 'mark'; $$('[data-mode]').forEach(x => x.setAttribute('aria-pressed', x === b)); pens.hidden = true; draw(); }
    if (b.dataset.size) { state.size = Math.min(26, Math.max(16, state.size + 1.5 * b.dataset.size)); save(); $('.reader').style.setProperty('--size', `${state.size}px`); }
  });
  $('.find').addEventListener('submit', e => {
    e.preventDefault(); const input = $('#find-word'), w = input.value.trim(); if (!w) return;
    let sentence = '';
    for (const t of r.paras) { const m = [...t.matchAll(WORD)].find(m => norm(m[0]) === norm(w)); if (m) { sentence = sentenceAt(t, m.index); break; } }
    define(w, { sentence, from, rect: input.getBoundingClientRect(), onChange: draw });
  });

  // ---- remember the place
  let t2;
  const onScroll = () => { clearTimeout(t2); t2 = setTimeout(() => {
    const b = box.getBoundingClientRect(); if (!b.height) return;
    log.at = Math.min(1, Math.max(0, (innerHeight * .6 - b.top) / b.height)); if (b.top > 0) log.at = 0; save();
  }, 250); };
  addEventListener('scroll', onScroll, { passive: true });
  cleanup = () => { clearTimeout(t2); clearTimeout(wait); removeEventListener('scroll', onScroll); document.removeEventListener('selectionchange', onSelect); pens.hidden = true; };

  draw(); drawAfter();
  if (log.at > .08 && log.at < .97) toast('You were partway through this one', 'Jump back in', () => {
    const b = box.getBoundingClientRect(); scrollTo({ top: scrollY + b.top + b.height * log.at - innerHeight * .6 });
  });

  // ---- questions and writing, after the text
  function drawAfter() {
    const el = $('#after'), key = `read-${r.id}`;
    if (!log.done) {
      render(el, html`<div class="finish"><h2>Reached the end?</h2><p>${r.questions ? 'Finish it to put a ribbon in this book. Three questions follow, if you want them.' : 'Finish it to put a ribbon in this book.'}</p><button class="main" id="done">I finished it</button></div>`);
      $('#done').onclick = () => { log.done = Date.now(); log.at = 0; award(20); drawAfter(); $('h2', el).focus(); };
      return;
    }
    const answers = [];
    render(el, html`${r.questions ? html`<h2 tabindex="-1">Did you catch it?</h2><p>Look back at the text whenever you like. That’s what good readers do.</p>
      ${r.questions.map((q, i) => html`<fieldset data-q="${i}"><legend>${q.q}</legend>${q.options.map((o, j) => html`<button data-a="${j}">${o}</button>`)}<p class="why" role="status"></p></fieldset>`)}` : html`<h2 tabindex="-1">Finished</h2>`}
      <div class="respond"><h2>Write back</h2><label for="respond">${r.prompt ?? 'What stayed with you from this piece? Point to a line that shows why.'}</label>
      <textarea id="respond" rows="6">${state.drafts[key] ?? ''}</textarea><div class="row"><button class="main" id="keep">Save to journal</button></div></div>`);
    $('#respond').oninput = e => { state.drafts[key] = e.target.value; save(); };
    $('#keep').onclick = () => {
      const text = $('#respond').value.trim(); if (!text) { toast('Write a line or two first'); return; }
      state.journal.unshift({ id: uid(), title: `On “${r.title}”`, text, at: Date.now() });
      delete state.drafts[key]; $('#respond').value = ''; award(10); toast('Saved to your journal', 'See it', () => { location.hash = 'write'; });
    };
    el.onclick = e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      const f = b.closest('fieldset'), i = +f.dataset.q, q = r.questions[i];
      if (answers[i] !== undefined) return;
      answers[i] = +b.dataset.a === q.answer;
      b.classList.add(answers[i] ? 'right' : 'wrong'); $$('button', f)[q.answer].classList.add('right');
      $$('button', f).forEach(x => x.setAttribute('aria-disabled', 'true'));
      $('.why', f).textContent = `${answers[i] ? 'Yes.' : 'Not quite.'} ${q.why}`;
      if (answers.filter(a => a !== undefined).length === r.questions.length) {
        const s = answers.filter(Boolean).length;
        if (log.score === null) award(s * 5);
        log.score = Math.max(s, log.score ?? 0); save();
        toast(`${s} of ${r.questions.length} right`);
      }
    };
  }
}
