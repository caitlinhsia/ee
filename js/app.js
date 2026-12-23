import { $, $$, html, plural, render, toast, today, uid } from './util.js';
import { isDue, rank, replaceState, save, state } from './store.js';
import { leaveReader, readerView } from './reader.js';
import { leaveReview, reviewView } from './review.js';
import { wordsView } from './words.js';
import { writeView } from './write.js';
import { measure } from './level.js';
import { zipf } from './dict.js';

const main = $('main');
let readings = [];
let level = 'All';
const all = () => [...readings, ...state.custom];
const minutes = r => Math.max(1, Math.round(r.words / 180));

function shelfView() {
  const books = all(), due = state.words.filter(isDue).length, done = books.filter(b => state.reads[b.id]?.done).length;
  const r = rank(), current = books.find(b => { const l = state.reads[b.id]; return l && !l.done && l.at > .08; });
  const wroteToday = state.daily?.day === today() && state.daily.done;
  render(main, html`<section class="hero"><div class="intro"><h1 tabindex="-1">Read something good. Keep the words.</h1>
      <p>Look up any word as you read, save it, and it comes back to you in games until it’s yours.</p>
      <div class="rank"><b>${r.name}</b><span>${r.next ? `${plural(r.left, 'point')} to ${r.next}` : 'Top rank'}</span><div class="pencil" role="img" aria-label="${Math.round(r.share * 100)}% of the way"><i style="width:${Math.round(r.share * 100)}%"></i><svg viewBox="0 0 120 20" aria-hidden="true"><path fill="#f3d3a2" d="M0 10 18 2v16z"/><path fill="#2a2622" d="M0 10l7-3.2v6.4z"/><path fill="#e8432e" d="M18 2h76v16H18z"/><path fill="#ff7a62" d="M18 2h76v5H18z"/><path fill="#b5b9bf" d="M94 2h9v16h-9z"/><path fill="#ff9dbb" d="M103 2h10a6 6 0 0 1 6 6v4a6 6 0 0 1-6 6h-10z"/></svg></div></div></div>
    <div class="shelfwrap"><nav class="shelf" aria-label="Bookshelf">${books.map((b, i) => html`<a href="#read-${b.id}" class="spine ${b.color}" style="--h:${72 + (i * 37 % 28)}%;--w:${Math.min(66, 38 + b.words / 65)}px" aria-label="${b.title}${state.reads[b.id]?.done ? ', finished' : ''}"><span>${b.title}</span>${state.reads[b.id]?.done ? html`<i class="ribbon"></i>` : ''}</a>`)}</nav><div class="plank"><span>${done ? `${done} of ${books.length} finished` : 'A ribbon marks each one you finish'}</span></div></div></section>
    <section class="today"><a href="#${current ? `read-${current.id}` : `read-${(books.find(b => !state.reads[b.id]?.done) ?? books[0]).id}`}"><b>${current ? 'Keep reading' : 'Read next'}</b><span>${(current ?? books.find(b => !state.reads[b.id]?.done) ?? books[0]).title}</span></a>
      <a href="#review"><b>Review</b><span>${due ? `${plural(due, 'word')} due today` : state.words.length ? 'Nothing due, practice anyway' : 'Save a word to begin'}</span></a>
      <a href="#write"><b>Today’s dare</b><span>${wroteToday ? 'Done for today' : 'Three words, one short piece'}</span></a></section>
    <section class="band"><div class="split"><h2>Choose by level</h2><div class="switch" role="group" aria-label="Level">${['All', 'Easier', 'Middle', 'Stretch'].map(l => html`<button data-level="${l}" aria-pressed="${level === l}">${l}</button>`)}</div></div>
      <ul class="books">${books.filter(b => level === 'All' || b.level === level).map(b => { const l = state.reads[b.id]; return html`<li><a href="#read-${b.id}"><span class="cover ${b.color}" aria-hidden="true"></span><span class="about"><b>${b.title}</b><span>${b.author || 'Added by you'}</span><span class="blurb">${b.blurb}</span><small>${b.kind}, ${b.level.toLowerCase()}, about grade ${b.grade}, ${minutes(b)} min${l?.done ? html`, <strong>finished</strong>` : l?.at > .08 ? html`, <strong>${Math.round(l.at * 100)}% read</strong>` : ''}</small></span></a>${b.custom ? html`<button data-drop="${b.id}" aria-label="Remove ${b.title}">Remove</button>` : ''}</li>`; })}
      <li class="own"><a href="#add"><span class="cover plus" aria-hidden="true"></span><span class="about"><b>Add your own text</b><span class="blurb">Paste an article, a story or song lyrics. It gets a reading level and stays on this device.</span></span></a></li></ul></section>`);
  $$('[data-level]').forEach(b => { b.onclick = () => { level = b.dataset.level; const y = scrollY; shelfView(); scrollTo(0, y); $(`[data-level=${level}]`).focus({ preventScroll: true }); }; });
  $$('[data-drop]').forEach(b => { b.onclick = () => {
    const i = state.custom.findIndex(c => c.id === b.dataset.drop), [c] = state.custom.splice(i, 1); save(); shelfView();
    toast(`${c.title} removed`, 'Undo', () => { state.custom.splice(i, 0, c); save(); route(); });
  }; });
}

function addView() {
  const d = state.drafts;
  render(main, html`<section class="band pink"><h1 tabindex="-1">Add your own text</h1><p>It’s saved only on this device, for your own reading.</p></section>
    <section class="band"><form id="own" class="form"><label for="own-title">Title</label><input id="own-title" required maxlength="120" value="${d.ownTitle ?? ''}"><label for="own-author">Author or artist</label><input id="own-author" maxlength="120" value="${d.ownAuthor ?? ''}">
    <label for="own-text">Text</label><textarea id="own-text" rows="14" required maxlength="60000">${d.ownText ?? ''}</textarea><div class="row"><button class="main">Put it on the shelf</button></div></form></section>`);
  const f = $('#own');
  f.oninput = () => { d.ownTitle = $('#own-title').value; d.ownAuthor = $('#own-author').value; d.ownText = $('#own-text').value; save(); };
  f.onsubmit = async e => {
    e.preventDefault(); const button = $('button', f); if (button.disabled) return; button.disabled = true;
    const paras = $('#own-text').value.replace(/\r/g, '').split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
    let m; try { m = await measure(paras, zipf); } catch { toast('The dictionary has not loaded, so the level could not be worked out. Try again online.'); button.disabled = false; return; }
    if (!m.words) { toast('Paste some text first'); button.disabled = false; return; }
    const r = { id: uid(), title: $('#own-title').value.trim() || 'Untitled', author: $('#own-author').value.trim(), kind: 'Yours', custom: true, color: 'ink', blurb: `${paras[0].slice(0, 110).trim()}…`, paras, ...m };
    state.custom.push(r); delete d.ownTitle; delete d.ownAuthor; delete d.ownText; save();
    toast(`${m.level}, about grade ${m.grade}`); location.hash = `read-${r.id}`;
  };
}

let offline = 'serviceWorker' in navigator ? 'Saving for offline…' : 'Offline use needs the installed site';
const setOffline = t => { offline = t; $$('.offline').forEach(e => { e.textContent = t; }); };
function backupView() {
  render(main, html`<section class="band pink"><h1 tabindex="-1">Backup and offline</h1><p class="offline">${offline}</p></section>
    <section class="band columns"><div><h2>Keep a copy</h2><p>Your words, notes and journal live only in this browser. Clearing its data erases them, so save a backup now and then, or use one to move to another device.</p><div class="row"><button class="main" id="download">Download backup</button><button id="copy">Copy backup</button></div></div>
    <div><h2>Restore</h2><p>This replaces what’s here now.</p><label for="file">Backup file</label><input id="file" type="file" accept=".json,application/json"><label for="paste">Or paste a copied backup</label><textarea id="paste" rows="4"></textarea><div class="row"><button id="restore">Restore from pasted text</button></div></div>
    <div><h2>Use it without internet</h2><p>Open Dogear once while online and wait for “Ready offline”. On a phone or tablet, choose Add to Home Screen from the browser’s share or menu button. On a computer, look for Install in the address bar.</p></div>
    <div><h2>Credits</h2><p>Definitions come from WordNet, © Princeton University. Word frequencies come from wordfreq by Robyn Speer (CC BY-SA 4.0). Readings are in the public domain in the United States. Type is Gabarito and Literata, under the Open Font License.</p></div></section>`);
  const json = () => JSON.stringify(state);
  $('#download').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json()], { type: 'application/json' })); a.download = 'dogear-backup.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  $('#copy').onclick = async () => { try { await navigator.clipboard.writeText(json()); toast('Backup copied'); } catch { $('#paste').value = json(); $('#paste').select(); toast('Copy the selected text yourself'); } };
  const restore = text => { const old = structuredClone(state); try { replaceState(JSON.parse(text)); } catch { toast('That doesn’t look like a Dogear backup'); return; } points(); toast('Backup restored', 'Undo', () => { replaceState(old); points(); }); };
  $('#file').onchange = async e => { const f = e.target.files[0]; if (f) restore(await f.text()); e.target.value = ''; };
  $('#restore').onclick = () => restore($('#paste').value);
}

const points = () => { $('#points').textContent = plural(state.points, 'point'); };
addEventListener('points', points);

let first = true;
function route() {
  leaveReader(); leaveReview();
  const h = location.hash.slice(1) || 'shelf';
  const book = h.startsWith('read-') && all().find(r => `read-${r.id}` === h);
  const views = { words: wordsView, review: reviewView, write: writeView, add: addView, backup: backupView };
  if (book) readerView(main, book); else (views[h] ?? shelfView)(main);
  const tab = book || h === 'add' || !views[h] ? 'shelf' : h;
  $$('.nav nav a').forEach(a => { if (a.hash === `#${tab}`) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  document.title = book ? `${book.title} · Dogear` : 'Dogear';
  scrollTo(0, 0);
  if (!first) $('h1')?.focus({ preventScroll: true });
  first = false;
}

try {
  const r = await fetch('data/readings.json'); if (!r.ok) throw new Error(r.status);
  readings = await r.json();
  addEventListener('hashchange', route); points(); route();
} catch (e) {
  console.error(e);
  render(main, html`<section class="band"><h1>The shelf didn’t load</h1><p>Check your connection and reload. If you opened the file directly, it needs to run from a web server: see the README.</p></section>`);
}

if ('serviceWorker' in navigator) try {
  const reg = await navigator.serviceWorker.register('sw.js');
  navigator.storage?.persist?.();
  const offer = w => { if (navigator.serviceWorker.controller) toast('A new version is ready', 'Refresh', () => { navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true }); w.postMessage('go'); }); };
  if (reg.waiting) offer(reg.waiting);
  reg.addEventListener('updatefound', () => { const w = reg.installing; w.addEventListener('statechange', () => { if (w.state === 'installed') offer(w); if (w.state === 'redundant' && !reg.active) setOffline('Couldn’t save for offline. Reload to try again'); }); });
  navigator.serviceWorker.ready.then(() => setOffline('Ready offline'));
} catch { setOffline('Offline use needs the installed site'); }
else setOffline(offline);
