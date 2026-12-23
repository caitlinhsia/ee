// The easel when AI drawing is on: write anything, press Paint, change a word, paint again.
import { $, html, render, toast, uid } from './util.js';
import { addWord, findWord, save, state } from './store.js';
import { asUrl, drawing, passcode, setPasscode } from './ai.js';

const IDEAS = ['My grandmother’s kitchen smelled like a secret she had forgotten to keep.', 'The last bus of the night waited for someone who wasn’t coming.', 'A furious chef hurls a pizza at a very polite robot.', 'The house leaned closer, as if it wanted to listen.', 'Three penguins argue over a map in the middle of a desert.', 'She crept past the sleeping giant with his favorite spoon.', 'The whole town glittered after the rain.'];
const WHY = {
  passcode: 'That passcode didn’t work.', locked: 'Too many wrong passcodes. Try again tomorrow.', limit: 'That’s all the paintings for today. More tomorrow.', offline: 'Painting needs the internet. Your words are saved.',
  busy: 'The painter is busy. Try again in a moment.', refused: 'The painter won’t draw that one. Try describing it another way.', cut: 'The painting stopped partway. Try again.', bad: 'Write a sentence first, up to 1,500 characters.',
  key: 'The site’s API key isn’t working. Its owner can check it on Vercel.', account: 'The Anthropic account turned this down. Its owner should check the balance and spending limit.', off: 'AI painting is switched off right now.',
};
let idea = 0, job = null;
export const leaveEasel = () => { job?.abort(); job = null; };

export function easelView(main) {
  const e = state.easel; let last = e.svg ? { text: e.text, svg: e.svg, words: e.words } : null, asked = null;
  document.body.classList.add('painting');
  render(main, html`<div class="easel"><div class="sheet" id="sheet"><img id="art" alt="" hidden><p id="blank">Describe anything.</p></div>
    <div class="desk"><h1 class="sr" tabindex="-1">Paint with words</h1><div class="shades" id="shades" aria-live="polite"></div>
      <label class="sr" for="words">Describe the scene</label><textarea id="words" rows="2" spellcheck="true" autocapitalize="sentences" maxlength="1500" placeholder="A place, a person, a feeling, a moment.">${state.drafts.ai ?? ''}</textarea>
      <div class="row"><button class="main" id="go">Paint</button><button id="keep" hidden>Keep it</button><button class="plain" id="idea">Give me an idea</button><button class="plain" id="clear">Blank page</button>
        <div class="switch" role="group" aria-label="Kind of painting"><button data-q="quick">Quick</button><button data-q="detailed">Detailed</button></div></div></div></div>`);
  const area = $('#words'), art = $('#art'), go = $('#go');
  const grow = () => { area.style.height = 'auto'; area.style.height = `${Math.min(area.scrollHeight + 2, innerHeight * .28)}px`; };
  const say = safe => render($('#shades'), safe);
  let shot = 0;
  const show = async (svg, text) => { const n = ++shot, i = new Image(); i.src = asUrl(svg); try { await i.decode(); } catch { return; } if (n !== shot || !art.isConnected) return; art.src = i.src; art.alt = text ? `Painting of: ${text}` : 'Painting in progress'; art.hidden = false; $('#blank').hidden = true; };
  const refresh = () => {
    const same = last && area.value.trim() === last.text;
    go.textContent = job ? 'Stop' : last && !same ? 'Paint the change' : same ? 'Paint again' : 'Paint'; go.classList.toggle('main', !same || !!job);
    $('#keep').hidden = !!job || !same; $('#keep').classList.toggle('main', !!same); $('#idea').disabled = $('#clear').disabled = area.readOnly = !!job;
    main.querySelectorAll('[data-q]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.q === state.quality); b.disabled = !!job; });
  };

  // ---- the words that mattered most, each with weaker and stronger ones beside it
  const spot = w => { for (const form of [w.word, ...w.row]) { const m = new RegExp(`(?<![\\p{L}\\p{N}])${form.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu').exec(area.value); if (m) return { w, at: m.index, raw: m[0] }; } return null; };
  const words = () => {
    if (job || asked) return;
    const found = (last?.words ?? []).map(spot).filter(Boolean), at = area.selectionStart ?? 0, t = found.find(f => f.at <= at && f.at + f.raw.length >= at) ?? found[0];
    if (!t) { say(html`<p>${last ? 'Change a word and paint it again to see what that word was doing.' : 'Write a sentence, then press Paint.'}</p>`); return; }
    const original = t.raw.toLowerCase() === t.w.word.toLowerCase();
    say(html`${found.length > 1 ? html`<div class="picks" role="group" aria-label="Words in your sentence">${found.map(f => html`<button class="link" data-look="${f.at}" aria-pressed="${f === t}">${f.raw}</button>`)}</div>` : ''}<div class="scale" role="group" aria-label="Weaker to stronger">${t.w.row.map(r => html`<button data-swap="${r}" aria-pressed="${r.toLowerCase() === t.raw.toLowerCase()}">${r}</button>`)}</div>
      <p class="gloss">${original ? html`<b>${t.raw}</b> ${t.w.means} <button class="link" data-keep>${findWord(t.w.base) ? 'In your word bank' : 'Keep word'}</button>` : 'Paint the change to see the difference.'}</p>`);
    $('#shades').onclick = ev => {
      const b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.look) { area.focus(); area.setSelectionRange(+b.dataset.look, +b.dataset.look); words(); }
      else if (b.dataset.swap) { const r = b.dataset.swap, n = /^\p{Lu}/u.test(t.raw) ? r[0].toUpperCase() + r.slice(1) : r; area.value = area.value.slice(0, t.at) + n + area.value.slice(t.at + t.raw.length); area.setSelectionRange(t.at + n.length, t.at + n.length); changed(); }
      else if (!findWord(t.w.base)) { addWord({ word: t.w.base, form: t.raw, pos: '', def: t.w.means, sentence: last.text.slice(0, 800), from: 'Your painting' }); toast(`${t.w.base} is in your word bank`); words(); }
    };
  };
  const changed = () => { state.drafts.ai = area.value; save(); grow(); refresh(); words(); };

  const askCode = wrong => {
    asked = true; say(html`<form id="code"><label for="pass">${wrong ? 'That passcode didn’t work. Try again.' : 'Enter this site’s passcode to paint.'}</label><div class="row"><input id="pass" type="password" autocomplete="current-password" required><button class="main">Continue</button></div><p class="gloss">Your sentences are sent to Anthropic’s AI to be painted.</p></form>`);
    $('#shades').onclick = null; $('#pass').focus();
    $('#code').onsubmit = ev => { ev.preventDefault(); setPasscode($('#pass').value.trim()); asked = null; paint(); };
  };
  async function paint() {
    if (job) { job.abort(); return; }
    const text = area.value.trim(); if (!text) { area.focus(); toast(WHY.bad); return; }
    if (!passcode()) { askCode(false); return; }
    asked = null; const mine = job = new AbortController(), t0 = Date.now(); let begun = false, why = null; refresh();
    const tell = () => { if ($('#shades')) say(html`<p>${begun ? 'Painting' : 'Reading your sentence'}… ${Math.round((Date.now() - t0) / 1000)}s</p>`); }; tell(); const clock = setInterval(tell, 1000);
    $('#shades').onclick = null; $('#sheet').classList.add('busy');
    try {
      const out = await drawing({ text, before: last && last.text !== text ? { text: last.text, svg: last.svg } : undefined, quality: state.quality, signal: mine.signal, onPart: s => { begun = true; if (!last) show(s); } });
      last = { text, ...out }; state.easel = { ...last }; save(); if (art.isConnected) await show(out.svg, text);
    } catch (x) { why = mine.signal.aborted ? 'stopped' : x.message; }
    clearInterval(clock); if (job === mine) job = null; if (!area.isConnected) return;
    $('#sheet').classList.remove('busy');
    if (why && !last) { shot++; art.hidden = true; $('#blank').hidden = false; }
    refresh(); if (why === 'passcode') { setPasscode(''); askCode(true); return; }
    words(); if (why && why !== 'stopped') toast(WHY[why] ?? WHY.busy);
  }

  go.onclick = paint; area.oninput = changed;
  area.onkeydown = ev => { if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing && !job) { ev.preventDefault(); paint(); } };
  area.onkeyup = area.onpointerup = words;
  main.querySelectorAll('[data-q]').forEach(b => { b.onclick = () => { state.quality = b.dataset.q; save(); refresh(); }; });
  $('#idea').onclick = () => { asked = null; area.value = IDEAS[idea++ % IDEAS.length]; changed(); area.focus(); };
  $('#clear').onclick = () => { const old = [area.value, last]; const set = ([v, l]) => { asked = null; area.value = v; last = l; state.easel = l ? { ...l } : { text: '', svg: '', words: [] }; shot++; art.hidden = true; $('#blank').hidden = false; if (l) show(l.svg, l.text); changed(); }; set(['', null]); area.focus(); if (old[0].trim() || old[1]) toast('Page cleared', 'Undo', () => { if (area.isConnected) set(old); }); };
  $('#keep').onclick = () => {
    const see = () => { location.hash = 'gallery'; }; if (state.paintings.some(p => p.svg === last.svg)) { toast('Already in your gallery', 'See it', see); return; }
    state.paintings.unshift({ id: uid(), text: last.text, svg: last.svg, words: last.words, at: Date.now() }); save(); toast('Hung in your gallery', 'See it', see);
  };
  const fit = () => { document.body.style.setProperty('--tall', `${visualViewport.height}px`); }; fit(); visualViewport.onresize = fit;
  if (last) show(last.svg, last.text); grow(); refresh(); words();
  if (matchMedia('(pointer:fine)').matches) { area.focus({ preventScroll: true }); area.setSelectionRange(area.value.length, area.value.length); }
}
