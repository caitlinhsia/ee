import { $, html, niceDate, plural, render, shuffle, toast, today, uid } from './util.js';
import { award, save, state } from './store.js';
import { bases, loadForms } from './dict.js';
import { wordsIn } from './level.js';
import { STARTERS } from './words.js';

const uses = (text, word) => wordsIn(text).some(t => bases(t).includes(word)) || text.toLowerCase().includes(word);
const has = (t, list) => wordsIn(t).some(w => list.includes(w.toLowerCase()));
const count = t => wordsIn(t).length;
const DARES = [
  ['Describe a storm without saying rain, wind, dark or thunder', t => !has(t, ['rain', 'wind', 'dark', 'thunder'])],
  ['Tell the whole story in 40 words or fewer', t => count(t) <= 40],
  ['Write a conversation. Use quotation marks', t => /["“][^"”]+["”]/.test(t)],
  ['Someone is frightened, but never say scared, afraid or fear', t => !has(t, ['scared', 'afraid', 'fear', 'frightened'])],
  ['Open with a question', t => /^[^.!]*\?/.test(t.trim())],
  ['Write about today without using the word “I”', t => !has(t, ['i', "i'm", 'i’m', "i'd", 'i’d', "i've", 'i’ve', "i'll", 'i’ll'])],
  ['End with a sentence of three words or fewer', t => { const s = t.trim().split(/[.!?]+["”’]?\s*/).filter(x => /\w/.test(x)); return s.length > 1 && count(s.at(-1)) <= 3; }],
  ['Describe a place using a sound, a smell and a texture. Don’t use very', t => !has(t, ['very'])],
];

export async function writeView(main) {
  const day = today();
  if (state.daily?.day !== day) {
    const mine = shuffle(state.words).sort((a, b) => a.box - b.box).slice(0, 3);
    const extra = shuffle(STARTERS.filter(s => !mine.some(m => m.word === s.word))).slice(0, 3 - mine.length);
    state.daily = { day, done: false, words: [...mine, ...extra].map(({ word, def }) => ({ word, def })) };
    delete state.drafts.daily; save();
  }
  await loadForms().catch(() => {});
  const d = state.daily, [dare, passes] = DARES[day % DARES.length];
  render(main, html`<section class="band blue"><div class="desk"><div><h1 tabindex="-1">Today’s dare</h1><p class="dare">${dare}.</p><p>Fit all three words in:</p>
      <ul class="trio">${d.words.map(w => html`<li><b>${w.word}</b><span>${w.def}</span></li>`)}</ul></div>
    <div class="sheet"><label for="daily">Your piece</label><textarea id="daily" rows="9" placeholder="Start anywhere. You can fix it later.">${state.drafts.daily ?? ''}</textarea><ul class="checks" id="checks"></ul><div class="row"><button class="main" id="save-daily">Save to journal</button><span id="wc"></span></div></div></div></section>
    <section class="band"><h2>Journal</h2><div id="journal" class="journal"></div></section>`);
  const area = $('#daily');
  const tests = () => { const t = area.value; return [...d.words.map(w => [`Uses “${w.word}”`, uses(t, w.word)]), ['Meets the dare', count(t) >= 12 && passes(t)], ['At least 12 words', count(t) >= 12]]; };
  const check = () => { render($('#checks'), html`${tests().map(([name, ok]) => html`<li class="${ok ? 'ok' : ''}">${name}<span class="sr">${ok ? ', done' : ', not yet'}</span></li>`)}`); $('#wc').textContent = plural(count(area.value), 'word'); };
  check();
  area.oninput = () => { state.drafts.daily = area.value; save(); check(); };
  $('#save-daily').onclick = () => {
    const text = area.value.trim(); if (!text) { toast('Write a line or two first'); return; }
    const all = tests().every(t => t[1]);
    state.journal.unshift({ id: uid(), title: dare, text, at: Date.now() });
    if (!d.done) { d.done = true; award(all ? 15 : 8); }
    delete state.drafts.daily; area.value = ''; save(); check(); journal();
    toast(all ? 'Dare complete. Saved to your journal' : 'Saved to your journal');
  };
  const journal = () => render($('#journal'), html`${state.journal.length ? state.journal.map(j => html`<article><h3>${j.title}</h3><small>${niceDate(j.at)}, ${plural(count(j.text), 'word')}</small><p>${j.text}</p><button data-del="${j.id}">Delete</button></article>`) : html`<p>Pieces you save here, and answers you write after a reading, collect in this journal.</p>`}`);
  journal();
  $('#journal').onclick = e => {
    const id = e.target.closest('[data-del]')?.dataset.del; if (!id) return;
    const i = state.journal.findIndex(j => j.id === id), [j] = state.journal.splice(i, 1); save(); journal();
    toast('Entry deleted', 'Undo', () => { state.journal.splice(i, 0, j); save(); if ($('#journal')) journal(); });
  };
}
