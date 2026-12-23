import { $, $$, html, render, toast, uid } from './util.js';
import { replaceState, save, state } from './store.js';
import { leaveReader, readerView } from './reader.js';
import { leaveReview, reviewView } from './review.js';
import { wordsView } from './words.js';
import { COPIES, galleryView, homeView, leavePaint, paintView, PASSAGES } from './paint.js';
import { measure } from './level.js';
import { zipf } from './dict.js';

const main = $('main');
let readings = [];
let level = 'All';
const all = () => [...readings, ...state.custom];
const minutes = r => Math.max(1, Math.round(r.words / 180));

function shelfView() {
  const books = all();
  render(main, html`<section class="band head"><h1 tabindex="-1">Library</h1><p>Short classics to read or mark up. Look up any word as you go.</p></section>
    <section class="band"><div class="switch" role="group" aria-label="Level">${['All', 'Easier', 'Middle', 'Stretch'].map(l => html`<button data-level="${l}" aria-pressed="${level === l}">${l}</button>`)}</div>
      <ul class="books">${books.filter(b => level === 'All' || b.level === level).map(b => { const l = state.reads[b.id]; return html`<li><a href="#read-${b.id}"><b>${b.title}</b><span>${b.blurb}</span><small>${[b.author || 'Added by you', `grade ${b.grade}`, `${minutes(b)} min`].join(', ')}${l?.done ? ', finished' : l?.at > .08 ? `, ${Math.round(l.at * 100)}% read` : ''}</small></a>${b.custom ? html`<button class="link" data-drop="${b.id}" aria-label="Remove ${b.title}">Remove</button>` : ''}</li>`; })}
      <li><a href="#add"><b>Add your own text</b><span>Paste an article, a story or song lyrics. It stays on this device.</span></a></li></ul></section>`);
  $$('[data-level]').forEach(b => { b.onclick = () => { level = b.dataset.level; const y = scrollY; shelfView(); scrollTo(0, y); $(`[data-level=${level}]`).focus({ preventScroll: true }); }; });
  $$('[data-drop]').forEach(b => { b.onclick = () => {
    const i = state.custom.findIndex(c => c.id === b.dataset.drop), [c] = state.custom.splice(i, 1); save(); shelfView();
    toast(`${c.title} removed`, 'Undo', () => { state.custom.splice(i, 0, c); save(); route(); });
  }; });
}

function addView() {
  const d = state.drafts;
  render(main, html`<section class="band head"><h1 tabindex="-1">Add your own text</h1><p>It’s saved only on this device, for your own reading.</p></section>
    <section class="band"><form id="own" class="form"><label for="own-title">Title</label><input id="own-title" required maxlength="120" value="${d.ownTitle ?? ''}"><label for="own-author">Author or artist</label><input id="own-author" maxlength="120" value="${d.ownAuthor ?? ''}">
    <label for="own-text">Text</label><textarea id="own-text" rows="14" required maxlength="60000">${d.ownText ?? ''}</textarea><div class="row"><button class="main">Add to library</button></div></form></section>`);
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
  render(main, html`<section class="band head"><h1 tabindex="-1">Backup and offline</h1><p class="offline">${offline}</p></section>
    <section class="band columns"><div><h2>Keep a copy</h2><p>Your paintings, words and notes live only in this browser. Clearing its data erases them, so save a backup now and then, or use one to move to another device.</p><div class="row"><button class="main" id="download">Download backup</button><button id="copy">Copy backup</button></div></div>
    <div><h2>Restore</h2><p>This replaces what’s here now.</p><label for="file">Backup file</label><input id="file" type="file" accept=".json,application/json"><label for="paste">Or paste a copied backup</label><textarea id="paste" rows="4"></textarea><div class="row"><button id="restore">Restore from pasted text</button></div></div>
    <div><h2>Use it without internet</h2><p>New AI paintings need a connection. Without one, Dogear uses its simpler built-in painter, and everything you’ve kept still opens. Open Dogear once while online and wait for “Ready offline”. On a phone or tablet, choose Add to Home Screen from the browser’s share or menu button. On a computer, look for Install in the address bar.</p></div>
    <div><h2>Credits</h2><p>AI paintings are drawn by Claude, from Anthropic. Built-in pictures are Microsoft’s Fluent Emoji (MIT). Definitions come from WordNet, © Princeton University. Word frequencies come from wordfreq by Robyn Speer (CC BY-SA 4.0). Readings are in the public domain in the United States. Type is Gabarito and Literata, under the Open Font License.</p></div></section>`);
  const json = () => JSON.stringify(state);
  $('#download').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json()], { type: 'application/json' })); a.download = 'dogear-backup.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  $('#copy').onclick = async () => { try { await navigator.clipboard.writeText(json()); toast('Backup copied'); } catch { $('#paste').value = json(); $('#paste').select(); toast('Copy the selected text yourself'); } };
  const restore = text => { const old = structuredClone(state); try { replaceState(JSON.parse(text)); } catch { toast('That doesn’t look like a Dogear backup'); return; } toast('Backup restored', 'Undo', () => { replaceState(old); }); };
  $('#file').onchange = async e => { const f = e.target.files[0]; if (f) restore(await f.text()); e.target.value = ''; };
  $('#restore').onclick = () => restore($('#paste').value);
}

if (location.search) history.replaceState(null, '', location.pathname + location.hash);
let first = true;
function route() {
  leaveReader(); leaveReview(); leavePaint(); $('#toast').hidden = true;
  const h = location.hash.slice(1) || 'paint';
  const book = h.startsWith('read-') && all().find(r => `read-${r.id}` === h);
  const copy = COPIES.find(c => `copy-${c.id}` === h), passage = PASSAGES.find(p => `watch-${p.id}` === h);
  const views = { library: shelfView, gallery: galleryView, words: wordsView, review: reviewView, add: addView, backup: backupView };
  if (book) readerView(main, book); else if (views[h]) views[h](main); else if (copy || passage) paintView(main, { copy, passage }); else homeView(main);
  const tab = book || h === 'add' ? 'library' : h === 'review' ? 'words' : copy || passage ? 'gallery' : views[h] ? h : 'paint';
  $$('.nav nav a').forEach(a => { if (a.hash === `#${tab}`) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  document.title = book ? `${book.title} · Dogear` : 'Dogear';
  scrollTo(0, 0);
  if (!first && !(tab === 'paint')) $('h1')?.focus({ preventScroll: true });
  first = false;
}

try {
  const r = await fetch('data/readings.json'); if (!r.ok) throw new Error(r.status);
  readings = await r.json();
  addEventListener('hashchange', route); route();
} catch (e) {
  console.error(e);
  render(main, html`<section class="band"><h1>Dogear didn’t load</h1><p>Check your connection and reload. If you opened the file directly, it needs to run from a web server: see the README.</p></section>`);
}

if ('serviceWorker' in navigator) try {
  const reg = await navigator.serviceWorker.register('sw.js');
  navigator.storage?.persist?.();
  reg.addEventListener('updatefound', () => { const w = reg.installing; w.addEventListener('statechange', () => { if (w.state === 'redundant' && !reg.active) setOffline('Couldn’t save for offline. Reload to try again'); }); });
  navigator.serviceWorker.ready.then(() => setOffline('Ready offline'));
} catch { setOffline('Offline use needs the installed site'); }
else setOffline(offline);
