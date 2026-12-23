import { $, $$, html, plural, render, shuffle } from './util.js';
import { grade, isDue, state, status } from './store.js';
import { POS } from './dict.js';
import { addStarters, STARTERS } from './words.js';

const MODES = {
  cards: ['Notecards', 'See the word, remember the meaning, then turn it over.'],
  match: ['Match-up', 'Pair five words with their meanings.'],
  blank: ['Missing word', 'Put the right word back in the sentence you found it in.'],
  type: ['Test', 'Read the meaning and type the word. Spelling counts.'],
};
let chosen = 'due', keys = null;
export const leaveReview = () => { if (keys) removeEventListener('keydown', keys); keys = null; };
const onKeys = fn => { leaveReview(); keys = e => { if (!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && $('#pop').hidden) fn(e); }; addEventListener('keydown', keys); };

const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const gap = w => {
  const re = new RegExp(`(?<![A-Za-z])${escRe(w.form)}(?![A-Za-z])`, 'gi');
  return w.sentence && w.sentence.search(re) >= 0 ? w.sentence.replace(re, '______') : null;
};

export function reviewView(main) {
  leaveReview();
  const due = state.words.filter(isDue);
  const scope = due.length ? chosen : 'all';
  const words = scope === 'due' ? due : state.words;
  render(main, html`<section class="band head"><h1 tabindex="-1">Review</h1>
    <p>${!state.words.length ? 'You need a few words in your bank first.' : due.length ? `${plural(due.length, 'word is', 'words are')} ready to review today. Words you miss come back sooner; words you know wait longer.` : 'Nothing is due today. You can still practice any word you like.'}</p>
    ${state.words.length ? html`<div class="switch" role="group" aria-label="Which words"><button data-scope="due" aria-pressed="${scope === 'due'}" ${due.length ? '' : 'disabled'}>Due today (${due.length})</button><button data-scope="all" aria-pressed="${scope === 'all'}">All words (${state.words.length})</button></div>` : ''}</section>
    <section class="band">${state.words.length ? html`<div class="modes">${Object.entries(MODES).map(([k, [name, what]]) => html`<button data-play="${k}" class="mode ${k}"><span class="art" aria-hidden="true">${ART[k]}</span><b>${name}</b><span>${what}</span></button>`)}</div>`
      : html`<div class="empty"><h2>Your bank is empty</h2><p>Save words as you read, or begin with the starter set.</p><div class="row"><a class="btn main" href="#library">Go to the library</a><button id="starters">Add the starter set</button></div></div>`}</section>`);
  if ($('#starters')) $('#starters').onclick = () => { addStarters(); reviewView(main); };
  $$('[data-scope]').forEach(b => { b.onclick = () => { chosen = b.dataset.scope; reviewView(main); $(`[data-scope=${chosen}]`).focus(); }; });
  $$('[data-play]').forEach(b => { b.onclick = () => play(main, b.dataset.play, words); });
}
const ART = {
  cards: html`<i class="card a"></i><i class="card b">Aa</i>`, match: html`<i></i><i></i><i></i><i></i>`,
  blank: html`<i></i><i class="hole"></i><i></i><i></i>`, type: html`<i>w</i><i>o</i><i>r</i><i class="hole"></i>`,
};

function play(main, mode, words) {
  // least-known words first, ten to a round
  const pool = shuffle(words).sort((a, b) => a.due - b.due || a.box - b.box);
  const queue = pool.slice(0, mode === 'match' ? 5 : 10), total = queue.length;
  const right = new Set(), missed = new Set();
  const mark = (w, ok) => { if (right.has(w) || missed.has(w)) return; (ok ? right : missed).add(w); grade(w, ok); };
  let q = [...queue];
  const frame = body => {
    render(main, html`<section class="play"><div class="top"><button id="quit">Stop</button><div class="bar" role="progressbar" aria-label="Round progress" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${total - new Set(q).size}"><i style="width:${100 * (total - new Set(q).size) / total}%"></i></div></div><div id="stage">${body}</div></section>`);
    $('#quit').onclick = () => reviewView(main); scrollTo(0, 0);
  };
  const step = (w, ok) => { q.shift(); if (!ok) q.push(w); next(); };
  const next = () => { leaveReview(); if (!q.length) return finish(); ({ cards, blank, type })[mode](q[0]); };
  const result = (w, ok, extra) => {
    mark(w, ok);
    $('#verdict').innerHTML = html`<p class="${ok ? 'yes' : 'no'}">${ok ? 'Right.' : 'Not this time.'} ${extra}</p><button class="main" id="next">Next</button>`.toString();
    $('#next').onclick = () => step(w, ok); $('#next').focus();
  };

  function cards(w) {
    let open = false;
    const draw = () => {
      frame(html`<div class="flash ${open ? 'open' : ''}"><h1>${w.word}</h1>${open ? html`<p class="def"><i>${POS[w.pos] ?? ''}</i> ${w.def}</p>${w.sentence ? html`<blockquote>${w.sentence}</blockquote>` : ''}` : html`<p>Say the meaning to yourself first.</p>`}</div>
        <div class="row center">${open ? html`<button data-ok="0">Missed it</button><button class="main" data-ok="1">Knew it</button>` : html`<button class="main" id="turn">Turn over</button>`}</div><p class="keys">Keyboard: ${open ? '1 for missed, 2 for knew it' : 'space to turn over'}</p>`);
      if (open) $$('[data-ok]').forEach(b => { b.onclick = () => rate(b.dataset.ok === '1'); });
      else { $('#turn').onclick = turn; $('#turn').focus(); }
    };
    const turn = () => { open = true; draw(); }, rate = ok => { mark(w, ok); step(w, ok); };
    onKeys(e => {
      if (!open && e.key === ' ') { e.preventDefault(); turn(); }
      else if (open && (e.key === '1' || e.key === '2')) rate(e.key === '2');
    });
    draw();
  }

  function blank(w) {
    const s = gap(w);
    const others = shuffle([...state.words, ...STARTERS].filter(o => o.word !== w.word)).sort((a, b) => (b.pos === w.pos) - (a.pos === w.pos));
    const opts = [];
    for (const o of others) if (opts.length < 3 && !opts.includes(o.word)) opts.push(s ? o.form.toLowerCase() : o.word);
    const answer = s ? w.form.toLowerCase() : w.word, all = shuffle([...new Set([answer, ...opts])]);
    frame(html`<p class="ask">${s ? 'Which word is missing?' : `Which word means this?`}</p><p class="sentence">${s ?? w.def}</p><div class="options">${all.map(o => html`<button data-o="${o}">${o}</button>`)}</div><div id="verdict" role="status"></div>`);
    let done = false;
    $('.options').onclick = e => {
      const b = e.target.closest('button'); if (!b || done) return;
      done = true; const ok = b.dataset.o === answer;
      b.classList.add(ok ? 'right' : 'wrong'); $$('.options button').find(x => x.dataset.o === answer).classList.add('right');
      result(w, ok, html`<b>${w.word}</b>: ${w.def}`);
    };
  }

  function type(w) {
    frame(html`<p class="ask">Which word means this?</p><p class="sentence"><i>${POS[w.pos] ?? ''}</i> ${w.def}</p><form id="spell"><label for="guess">Starts with “${w.word[0]}”, ${w.word.length} letters</label><div class="row"><input id="guess" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"><button class="main">Check</button></div></form><div id="verdict" role="status"></div>`);
    $('#guess').focus();
    $('#spell').onsubmit = e => {
      e.preventDefault(); const g = $('#guess').value.trim().toLowerCase(); if (!g || $('#guess').disabled) return;
      $('#guess').disabled = true; $('#spell button').disabled = true;
      result(w, g === w.word.toLowerCase(), html`The word is <b>${w.word}</b>.`);
    };
  }

  function match() {
    const defs = shuffle(queue); let pick = null; const solved = new Set();
    const draw = (bad) => {
      q = queue.filter(w => !solved.has(w));
      frame(html`<p class="ask">Choose a word, then its meaning.</p><div class="pairs"><div>${queue.map(w => html`<button data-w="${w.id}" aria-pressed="${pick === w}" ${solved.has(w) ? 'disabled' : ''}>${w.word}</button>`)}</div><div>${defs.map(w => html`<button data-d="${w.id}" class="${bad === w ? 'wrong' : ''}" ${solved.has(w) ? 'disabled' : ''}>${w.def}</button>`)}</div></div><p id="verdict" role="status">${bad ? 'Not that one. Try another.' : ''}</p>`);
      $('.pairs').onclick = e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.w) { pick = queue.find(w => w.id === b.dataset.w); draw(); $(`[data-w="${pick.id}"]`).focus(); return; }
        if (!pick) { $('#verdict').textContent = 'Choose a word on the left first.'; return; }
        const w = pick, d = queue.find(x => x.id === b.dataset.d), ok = w === d || w.def === d.def;
        mark(w, ok);
        if (ok) { solved.add(w); pick = null; }
        if (solved.size === queue.length) return finish();
        draw(ok ? null : d); (ok ? $('[data-w]:not(:disabled)') : $(`[data-d="${d.id}"]`)).focus();
      };
    };
    draw();
  }

  function finish() {
    leaveReview();
    const list = [...missed];
    render(main, html`<section class="band head"><h1 tabindex="-1">${right.size} of ${total} first try</h1><p>${list.length ? 'The ones you missed will come up again soon.' : 'Every one of them. They’ll come back in a few days to check they stuck.'}</p><div class="row"><button class="main" id="again">Another round</button><a class="btn" href="#paint">Back to painting</a></div></section>
      <section class="band"><ul class="words short">${[...list, ...right].map(w => html`<li><div><h2>${w.word}</h2><span class="chip ${status(w).toLowerCase()}">${status(w)}</span></div><p>${w.def}</p><p>${missed.has(w) ? 'Missed' : 'Knew it'}</p></li>`)}</ul></section>`);
    $('#again').onclick = () => reviewView(main); $('h1').focus();
  }
  if (mode === 'match') match(); else next();
}
