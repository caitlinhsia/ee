import { $, html, niceDate, plural, render, toast } from './util.js';
import { addWord, findWord, isDue, removeWord, state, status } from './store.js';
import { define } from './lookup.js';
import { POS } from './dict.js';

export const STARTERS = [
  ['reluctant', 'a', 'not eager; slow to agree to do something', 'She was reluctant to leave the warm kitchen and step into the rain.'],
  ['vivid', 'a', 'so clear and strong that you can picture it', 'He gave such a vivid description that we could almost smell the sea.'],
  ['peculiar', 'a', 'strange or unusual in a way you notice', 'There was a peculiar silence in the house that morning.'],
  ['persist', 'v', 'to keep going even when it is difficult', 'If you persist with the piano, the hard parts slowly become easy.'],
  ['triumph', 'n', 'a great success or victory', 'Finishing the race was a triumph after months of injury.'],
  ['conceal', 'v', 'to hide something or keep it secret', 'She tried to conceal her smile behind the menu.'],
  ['solitary', 'a', 'alone; without others nearby', 'A solitary lamp burned at the end of the empty street.'],
  ['contempt', 'n', 'the feeling that someone deserves no respect', 'He looked at the broken promise with contempt.'],
].map(([word, pos, def, sentence]) => ({ word, form: word, pos, def, sentence, from: 'Starter set' }));
export const addStarters = () => { const fresh = STARTERS.filter(s => !findWord(s.word)); fresh.forEach(addWord); toast(`${plural(fresh.length, 'word')} added`); };

const view = { q: '', show: 'All', sort: 'new' };
export function wordsView(main) {
  render(main, html`<section class="band head"><div class="split"><div><h1 tabindex="-1">Word bank</h1><p>${state.words.length ? 'Every word you’ve kept, with the sentence you met it in.' : 'Words you keep while painting or reading land here.'}</p></div>
    <form class="find big" id="add-word"><label for="new-word">Look up any word</label><div class="row"><input id="new-word" autocomplete="off" placeholder="Try “luminous”"><button class="main">Look up</button></div></form></div></section>
    <section class="band" id="bank"></section>`);
  $('#add-word').onsubmit = e => { e.preventDefault(); const w = $('#new-word').value.trim(); if (w) define(w, { from: 'Looked up', rect: $('#new-word').getBoundingClientRect(), onChange: () => wordsView(main) }); };
  const bank = $('#bank');
  if (!state.words.length) {
    render(bank, html`<div class="empty"><h2>No words yet</h2><p>Keep a word you like while painting, or look one up while reading. Or start with eight good ones.</p><div class="row"><a class="btn main" href="#library">Go to the library</a><button id="starters">Add the starter set</button></div></div>`);
    $('#starters').onclick = () => { addStarters(); wordsView(main); };
    return;
  }
  const count = s => state.words.filter(w => status(w) === s).length;
  render(bank, html`<div class="counts">${['New', 'Learning', 'Mastered'].map(s => html`<div class="${s.toLowerCase()}" style="flex-grow:${count(s) || .001}"><b>${count(s)}</b> ${s}</div>`)}</div>
    <div class="row filters"><label class="sr" for="bank-q">Search your words</label><input id="bank-q" type="search" placeholder="Search your words" value="${view.q}">
      <label class="sr" for="bank-show">Show</label><select id="bank-show">${['All', 'Due', 'New', 'Learning', 'Mastered'].map(s => html`<option ${view.show === s ? 'selected' : ''}>${s}</option>`)}</select>
      <label class="sr" for="bank-sort">Sort</label><select id="bank-sort"><option value="new" ${view.sort === 'new' ? 'selected' : ''}>Newest first</option><option value="az" ${view.sort === 'az' ? 'selected' : ''}>A to Z</option></select>
      <a class="btn main" href="#review">Review words</a></div><ul class="words" id="list"></ul>`);
  const list = () => {
    let ws = state.words.filter(w => (view.show === 'All' || (view.show === 'Due' ? isDue(w) : status(w) === view.show)) && `${w.word} ${w.def}`.toLowerCase().includes(view.q.toLowerCase()));
    if (view.sort === 'az') ws = [...ws].sort((a, b) => a.word.localeCompare(b.word));
    render($('#list'), html`${ws.length ? ws.map(w => html`<li><div><h2>${w.word}</h2><span class="chip ${status(w).toLowerCase()}">${status(w)}</span></div>
      <div><p><i>${POS[w.pos] ?? ''}</i> ${w.def}</p>${w.sentence ? html`<blockquote>${w.sentence}</blockquote>` : ''}<small>${[w.from, niceDate(w.added)].filter(Boolean).join(', ')}</small></div>
      <div class="row"><button data-change="${w.id}">Change meaning</button><button data-remove="${w.id}" aria-label="Remove ${w.word}">Remove</button></div></li>`) : html`<li class="none">No words match that.</li>`}`);
  };
  list();
  $('#bank-q').oninput = e => { view.q = e.target.value; list(); };
  $('#bank-show').onchange = e => { view.show = e.target.value; list(); };
  $('#bank-sort').onchange = e => { view.sort = e.target.value; list(); };
  $('#list').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const w = state.words.find(w => w.id === (b.dataset.remove ?? b.dataset.change)); if (!w) return;
    const again = () => { if (location.hash === '#words') wordsView(main); };
    if (b.dataset.remove) { const undo = removeWord(w.id); again(); toast(`${w.word} removed`, 'Undo', () => { undo(); again(); }); }
    else define(w.word, { sentence: w.sentence, from: w.from, rect: b.getBoundingClientRect(), onChange: again });
  };
}
