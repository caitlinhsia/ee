import { $, $$, html, niceDate, render, toast, uid } from './util.js';
import { addWord, findWord, save, state } from './store.js';
import { bases, loadForms, lookup } from './dict.js';
import { BASE, inflect, scales, understand, unpainted } from './lexicon.js';
import { draw, ease, picture, still } from './scene.js';
import { loadNouns, nouns, whenDrawn } from './art.js';
import { actorsReady } from './actors.js';
import { hear, hush, soundOn, toggleSound } from './sound.js';
import { define as openWord } from './lookup.js';
import { aiReady, asUrl } from './ai.js';
import { easelView, leaveEasel } from './easel.js';
import { COPIES, PASSAGES } from './challenges.js';

const seen = new Map(), known = new Map();
/** First meaning of a less common word, so words nobody planned for can still paint. */
async function meaning(w) {
  if (!seen.has(w)) seen.set(w, lookup(w).then(r => r[0] && r[0].zipf < 44 && r[0].senses[0][0].length === 1 ? { word: r[0].word, def: r[0].senses[0][1] } : null).catch(() => { seen.delete(w); return null; }));
  const d = await seen.get(w); if (seen.has(w)) known.set(w, d); return d;
}
/** Paint straight away from the words already known, without waiting for any dictionary file. */
const glance = text => understand(text, { bases, nouns: nouns(), define: w => known.get(w) ?? null });
export const read = async text => { await Promise.all([loadForms(), loadNouns()]).catch(() => {}); return understand(text, { bases, nouns: nouns(), define: meaning }); };

const FIRST = 'A dragon ';
const ENDINGS = ['floats over the city', 'chases a wizard', 'dances on the beach', 'hides under a bridge', 'sleeps in space'];
const IDEAS = ['Three penguins dance on the moon.', 'A furious chef throws a pizza at a robot.', 'Everyone whispers. A tiny knight trembles beside a giant spider.', 'A whale leaps over a pirate ship at dawn.', 'Underwater, a sleepy octopus plays with a crown.', 'A detective chases a thief through the city in the pouring rain.', 'A rocket exploded. The astronaut is heartbroken.', 'A derelict house. Fog, and one bright window.', 'Three children and a red kite in a gale.', 'Midnight. A lighthouse, a tiny boat and a furious sea.', 'An orchard on a glorious spring morning, and five sheep.', 'The snow had stopped. A deer stood by the leafless tree.', 'A forlorn scarecrow at dusk, and crows.', 'A colossal castle. An uneasy sky.', 'Drizzle on a shabby cottage. A cat waits by the door.'];
let idea = 0, stop = null;
let visit = 0;
export const leavePaint = () => { visit++; leaveEasel(); stop?.(); stop = null; document.body.classList.remove('painting'); };
/** The home screen: AI drawing when the site has it switched on, the built-in painter otherwise. */
export async function homeView(main) { const v = ++visit, ai = await aiReady(); if (v === visit) await (ai ? easelView(main) : paintView(main)); }
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

const OFF = { light: ['It should be lighter.', 'It should be darker.'], glow: ['There should be more color low in the sky.', 'There’s too much sunset.'], cloud: ['It needs more cloud.', 'It needs a clearer sky.'], rain: ['It should be raining harder.', 'That’s too much rain.'], storm: ['It should feel more violent.', 'It’s too violent.'], snow: ['More should be falling.', 'Too much snow is falling.'], cover: ['The ground should be whiter.', 'The ground is too white.'], wind: ['There should be more wind.', 'That’s too much wind.'], fog: ['The air should be thicker.', 'The air should be clearer.'], leaf: ['The tree has lost too many leaves.', 'The tree should be barer.'], decay: ['The house should be in worse shape.', 'The house shouldn’t be that run-down.'], fear: ['It should be more frightening.', 'It’s too frightening.'], bloom: ['It needs more flowers.', 'There are too many flowers.'], dry: ['The ground should be drier.', 'The ground is too dry.'], autumn: ['The leaves should be turning.', 'The leaves shouldn’t be turning.'], water: ['There should be water.', 'There shouldn’t be water.'] };
/** How far a painting is from the one being copied: 0 to 1, and the most useful hint. */
export function compare(mine, goal, start) {
  let gap = 0, whole = 0, worst = null, far = 0;
  for (const k of Object.keys(OFF)) {
    const d = goal.p[k] - mine.p[k], need = Math.abs(goal.p[k] - start.p[k]), miss = Math.max(0, Math.abs(d) - .13);
    whole += need > .1 ? need : 0; gap += need > .1 ? miss : miss * .5;
    if (miss * (need > .1 ? 1 : .6) > far) { far = miss * (need > .1 ? 1 : .6); worst = OFF[k][d > 0 ? 0 : 1]; }
  }
  const lost = Object.keys(goal.things).filter(t => !mine.things[t]);
  if (lost.length) return { near: 0, hint: `Where did the ${lost[0]} go?` };
  return { near: Math.max(0, 1 - gap / Math.max(.2, whole)), hint: worst };
}

export async function paintView(main, { copy, passage } = {}) {
  const key = copy ? `copy-${copy.id}` : 'paint', c = copy;
  document.body.classList.add('painting');
  let part = 0;
  const first = c ? state.drafts[key] ?? c.start : passage ? '' : state.drafts[key] ?? FIRST;
  render(main, html`<div class="easel">
    <canvas id="scene" role="img" aria-label="The painting your words make"></canvas>
    ${c ? html`<figure class="goal"><canvas id="goal"></canvas><figcaption>Copy this</figcaption></figure>` : ''}
    <div class="corner"><button id="sound" aria-pressed="${soundOn()}">${soundOn() ? 'Sound on' : 'Sound off'}</button></div>
    <div class="desk">
      <h1 class="sr" tabindex="-1">${c ? c.title : passage ? passage.title : 'Paint with words'}</h1>
      ${passage ? html`<p class="from">${passage.title}<span>${passage.author}</span></p><p class="passage" id="passage" aria-live="polite"></p>
        <div class="row"><button class="main" id="on">Next</button><button id="mine" hidden>Change the words</button><a class="btn plain" href="#gallery">Back</a></div>`
      : html`<div class="shades" id="shades"></div>
        <label class="sr" for="words">Describe the scene</label><textarea id="words" rows="2" spellcheck="true" autocapitalize="sentences" maxlength="1500" placeholder="Describe a place.">${first}</textarea>
        ${c ? html`<p class="banned">Not allowed: ${c.ban.slice(0, 7).map(b => html`<s>${b}</s> `)}</p><p class="hint2" id="hint" role="status"></p>` : ''}
        <div class="row">${c ? html`<a class="btn main" id="after-copy" href="#gallery" hidden>Next painting</a><button class="plain" id="clear">Start over</button><a class="btn plain" href="#gallery">All paintings</a>`
          : html`<button class="main" id="keep">Keep it</button><button class="plain" id="idea">Give me an idea</button><button class="plain" id="clear">Blank page</button>`}</div>`}
    </div></div>`);

  const canvas = $('#scene'), g = canvas.getContext('2d'), area = $('#words');
  Promise.all([loadForms(), loadNouns()]).then(() => { if (area?.isConnected) repaint(); }).catch(() => {});
  let scene = await glance(passage ? passage.before ?? '' : first), cur = still(scene);
  if (!canvas.isConnected) return;
  if (!c && !passage && !state.drafts[key]) { for (const o of Object.values(cur.on)) o.a = 0; }  // the first picture grows in
  cur.spin = .4;

  // ---- the loop
  let W = 0, H = 0, raf, last = 0;
  const size = () => { const r = canvas.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; canvas.width = Math.round(W * k); canvas.height = Math.round(H * k); g.setTransform(k, 0, 0, k, 0, 0); if (W && H) draw(g, W, H, cur, calm() ? 0 : last); };
  const frame = now => {
    raf = requestAnimationFrame(frame);
    if (now - last < 30) return;
    const dt = Math.min(80, now - last); last = now;
    ease(cur, scene, 1 - .9985 ** (dt * 1.5)); cur.spin += dt / 1000 * cur.p.wind ** 1.5 * 3.4;
    if (W && H) draw(g, W, H, cur, now); hear(cur.p, now);
  };
  const ro = new ResizeObserver(size); ro.observe(canvas);
  const fit = () => { document.body.style.setProperty('--tall', `${visualViewport.height}px`); };  // keep the picture visible above a phone keyboard
  fit(); visualViewport.addEventListener('resize', fit);
  if (!calm()) raf = requestAnimationFrame(frame);
  const onHide = () => { if (document.hidden) hush(); };
  document.addEventListener('visibilitychange', onHide);
  stop = () => { whenDrawn(null); cancelAnimationFrame(raf); ro.disconnect(); hush(); visualViewport.removeEventListener('resize', fit); document.removeEventListener('visibilitychange', onHide); document.removeEventListener('selectionchange', onCaret); document.body.classList.remove('painting'); };
  whenDrawn(() => { if (calm()) size(); });
  const show = s => { scene = s; if (calm()) { cur = still(s); size(); } };
  $('#sound').onclick = async e => { const on = await toggleSound().catch(() => false); e.target.textContent = on ? 'Sound on' : 'Sound off'; e.target.setAttribute('aria-pressed', on); };

  function onCaret() { if (area && document.activeElement === area) shades(); }
  if (passage) { passageMode(); return; }

  // ---- writing
  let goal, begin, turn = 0, focus = null, won = false;
  if (c) { goal = await glance(c.secret); begin = await glance(c.start); if (!canvas.isConnected) return; picture($('#goal'), goal, 300, 210); }
  const update = () => { state.drafts[key] = area.value; save(); return repaint(); };  // saves only when something was written
  const repaint = async () => {
    const n = ++turn, text = area.value; grow();
    const paint = s => { if (n !== turn || !area.isConnected) return; show(s); focus = null; shades(); if (c) judge(s, text); };
    paint(await glance(text));
    paint(await read(text));  // then again with rarer words looked up
  };
  const grow = () => { area.style.height = 'auto'; area.style.height = `${Math.min(area.scrollHeight + 2, innerHeight * .28)}px`; };
  area.oninput = update;
  document.addEventListener('selectionchange', onCaret);

  function judge(s, text) {
    const used = c.ban.find(b => s.tokens.some(t => t.w === b)), r = compare(s, goal, begin);
    won = !used && r.near >= .8;
    $('#hint').textContent = used ? `“${used}” is off limits here. What else could you call it?` : won ? 'That’s it. You painted the same picture.' : text.trim() === c.start.trim() ? 'Finish the description so your picture matches.' : `${r.near > .6 ? 'Very close. ' : r.near > .3 ? 'Getting there. ' : ''}${r.hint ?? ''}`;
    $('#hint').classList.toggle('won', won); $('#after-copy').hidden = !won;
    if (won) { state.solved[c.id] = text; save(); const next = COPIES.find(x => !state.solved[x.id]); $('#after-copy').href = next ? `#copy-${next.id}` : '#gallery'; $('#after-copy').textContent = next ? 'Next painting' : 'See the gallery'; }
  }

  /** The row of stronger and weaker words for whichever word the cursor is on. */
  function shades() {
    const el = $('#shades'), hits = scene.tokens.filter(t => t.hit && t.c && area.value.slice(t.start, t.end) === t.raw), at = area.selectionStart ?? 0;
    const t = hits.find(t => t.start <= at && t.end >= at) ?? hits.filter(t => t.end <= at && scales[t.c.scale]).at(-1) ?? hits.filter(t => t.end <= at).at(-1) ?? hits.at(-1);
    const miss = unpainted(scene), id = `${t ? `${t.start}-${t.raw}` : ''}|${miss}`; if (id === focus) return; focus = id;
    if (!c && area.value === FIRST) {  // a first visit: offer endings for the opening sentence
      render(el, html`<div class="scale" role="group" aria-label="Ways to finish the sentence">${ENDINGS.map(w => html`<button data-end="${w}">${w}</button>`)}</div><p class="gloss">Finish the sentence, in your own words or one of these.</p>`);
      el.onclick = e => { const b = e.target.closest('[data-end]'); if (b) put(`${FIRST}${b.dataset.end}.`); }; return;
    }
    if (!t) { render(el, html`<p>Say who, what they’re doing and where. ${miss.length ? `No picture yet for ${miss.slice(0, 3).join(', ')}.` : ''}</p>`); return; }
    const x = t.c, row = scales[x.scale], here = x.like ?? x.word;
    const note = x.heard ? html`<b>${t.raw}</b> ${x.meaning}` : x.meaning ? html`<b>${t.raw}</b> ${x.meaning}` : x.like ? html`<b>${t.raw}</b> close to <i>${x.like}</i>` : html`<b>${t.raw}</b>`;
    render(el, html`${row ? html`<div class="scale" role="group" aria-label="Other words, from one end to the other">${row.map(w => { const banned = c?.ban.includes(w.word); return html`<button data-swap="${w.word}" aria-pressed="${w.word === here}" ${banned ? 'disabled' : ''}>${banned ? '•••' : w.word === here ? t.raw.toLowerCase() : w.word}</button>`; })}</div>` : ''}
      <p class="gloss">${note} <button class="link" data-more>${findWord(x.like || x.heard ? bases(t.w).find(findWord) ?? t.w : x.word) ? 'In your word bank' : 'Keep word'}</button>${miss.length && !c ? html`<span class="miss">No picture yet for ${miss.slice(0, 3).join(', ')}</span>` : ''}</p>`);
    el.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.swap) {
        const form = inflect(b.dataset.swap, x.scale, t.raw, bases(t.w).find(b => b === here) && t.w === here ? t.w : here), w = /^[A-Z]/.test(t.raw) ? form[0].toUpperCase() + form.slice(1) : form, v = area.value;
        area.value = v.slice(0, t.start) + w + v.slice(t.end); area.setSelectionRange(t.start + w.length, t.start + w.length);
        focus = null; update().then(() => $(`[data-swap="${b.dataset.swap}"]`)?.focus({ preventScroll: true })); return;
      }
      keepWord(t, x);
    };
    $('[aria-pressed=true]', el)?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  function keepWord(t, x) {
    const s = area.value.slice(area.value.slice(0, t.start).search(/[^.!?]*$/)).match(/^[^.!?]*[.!?]?/)[0].trim();
    const again = () => { focus = null; if (area.isConnected) shades(); };
    if (x.meaning && !x.heard && !findWord(x.word)) { addWord({ word: x.word, form: t.raw, pos: '', def: x.meaning, sentence: s, from: 'Your painting' }); toast(`${x.word} is in your word bank`); again(); }
    else openWord(t.raw, { sentence: s, from: 'Your painting', rect: $('#shades').getBoundingClientRect(), onChange: again });
  }

  const put = text => { const old = area.value; area.value = text; focus = null; update(); area.focus(); area.setSelectionRange(text.length, text.length); return old; };
  $('#clear').onclick = () => { const old = put(c ? c.start : ''); if (old.trim() && !c) toast('Page cleared', 'Undo', () => { if (area.isConnected) put(old); }); };
  if (!c) {
    $('#idea').onclick = () => { put(IDEAS[idea++ % IDEAS.length]); };
    $('#keep').onclick = () => {
      const text = area.value.trim(); if (!text) { toast('Write something first'); return; }
      if (state.paintings.some(p => p.text === text)) { toast('Already in your gallery', 'See it', () => { location.hash = 'gallery'; }); return; }
      state.paintings.unshift({ id: uid(), text, at: Date.now() }); save(); toast('Hung in your gallery', 'See it', () => { location.hash = 'gallery'; });
    };
  }
  grow(); shades(); if (c) judge(scene, area.value);
  if (matchMedia('(pointer:fine)').matches) { area.focus({ preventScroll: true }); area.setSelectionRange(area.value.length, area.value.length); }

  // ---- a passage from a book, a piece at a time
  async function passageMode() {
    const go = async () => {
      part++;
      const lines = passage.parts.slice(0, part), s = await read([passage.before, ...lines].filter(Boolean).join(' ')); if (!canvas.isConnected) return;
      show(s);
      const now = await read(lines.at(-1)); const text = lines.at(-1); let i = 0; const out = [];
      for (const t of now.tokens.filter(t => t.c || t.hit)) { out.push(text.slice(i, t.start), html`<b>${t.raw}</b>`); i = t.end; } out.push(text.slice(i));
      render($('#passage'), html`${lines.slice(0, -1).map(l => html`<span class="past">${l} </span>`)}${out}`);
      const end = part >= passage.parts.length; $('#on').hidden = end; $('#mine').hidden = false; $('#mine').classList.toggle('main', end); if (end) $('#mine').focus();
    };
    $('#on').onclick = go;
    $('#mine').onclick = () => { state.drafts.paint = [passage.before, ...passage.parts.slice(0, part)].filter(Boolean).join(' '); save(); location.hash = 'paint'; };
    go();
  }
}

export async function galleryView(main) {
  render(main, html`<section class="band head"><h1 tabindex="-1">Gallery</h1></section>
    <section class="band"><h2>Yours</h2><ul class="wall" id="yours"></ul></section>
    <section class="band"><h2>Copy a painting</h2><p>Match the picture without using the obvious words.</p><ul class="wall" id="copies"></ul></section>
    <section class="band"><h2>Painted by a book</h2><p>Watch a real author’s sentences make the weather.</p><ul class="wall" id="books"></ul></section>
    ${state.journal.length ? html`<section class="band"><h2>Your writing</h2><div class="journal" id="journal"></div></section>` : ''}`);
  const frame = (canvas, text) => read(text).then(s => { if (canvas.isConnected) picture(canvas, s, 380, 250); });
  const yours = () => {
    render($('#yours'), html`${state.paintings.length ? state.paintings.map(p => html`<li><button class="pic" data-open="${p.id}" aria-label="Open this painting">${p.svg ? html`<img src="${asUrl(p.svg)}" alt="">` : html`<canvas></canvas>`}</button><p>${p.text}</p><div class="row"><small>${niceDate(p.at)}</small><button class="link" data-save="${p.id}">Save as image</button><button class="link" data-del="${p.id}">Take down</button></div></li>`) : html`<li class="none"><p>Paintings you keep will hang here.</p><a class="btn main" href="#paint">Paint one</a></li>`}`);
    const drawn = state.paintings.filter(p => !p.svg); $$('#yours canvas').forEach((c, i) => frame(c, drawn[i].text));
  };
  yours();
  render($('#copies'), html`${COPIES.map(c => html`<li><a class="pic" href="#copy-${c.id}"><canvas></canvas></a><h3>${c.title}</h3>${state.solved[c.id] ? html`<p>${state.solved[c.id]}</p>` : ''}</li>`)}`);
  $$('#copies canvas').forEach((c, i) => frame(c, COPIES[i].secret));
  render($('#books'), html`${PASSAGES.map(p => html`<li><a class="pic" href="#watch-${p.id}"><canvas></canvas></a><h3>${p.title}</h3><small>${p.author}</small></li>`)}`);
  $$('#books canvas').forEach((c, i) => frame(c, [PASSAGES[i].before, ...PASSAGES[i].parts].filter(Boolean).join(' ')));
  $('#yours').onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    const i = state.paintings.findIndex(p => p.id === (b.dataset.open ?? b.dataset.del ?? b.dataset.save)), p = state.paintings[i];
    if (b.dataset.open) { if (p.svg) { state.easel = { text: p.text, svg: p.svg, words: p.words ?? [] }; state.drafts.ai = p.text; } else state.drafts.paint = state.drafts.ai = p.text; save(); location.hash = 'paint'; }
    if (b.dataset.del) { state.paintings.splice(i, 1); save(); yours(); toast('Taken down', 'Undo', () => { state.paintings.splice(i, 0, p); save(); if ($('#yours')) yours(); }); }
    if (b.dataset.save) { const c = document.createElement('canvas'); if (p.svg) { const i = new Image(); i.src = asUrl(p.svg); await i.decode(); c.width = 1800; c.height = 1050; c.getContext('2d').drawImage(i, 0, 0, 1800, 1050); } else await picture(c, await read(p.text), 1200, 800); const a = document.createElement('a'); a.download = 'painting.png'; a.href = c.toDataURL('image/png'); a.click(); }
  };
  const journal = () => { if ($('#journal')) render($('#journal'), html`${state.journal.map(j => html`<article><h3>${j.title}</h3><small>${niceDate(j.at)}</small><p>${j.text}</p><button class="link" data-del="${j.id}">Delete</button></article>`)}`); };
  journal();
  if ($('#journal')) $('#journal').onclick = e => { const id = e.target.closest('[data-del]')?.dataset.del; if (!id) return; const i = state.journal.findIndex(j => j.id === id), [j] = state.journal.splice(i, 1); save(); journal(); toast('Entry deleted', 'Undo', () => { state.journal.splice(i, 0, j); save(); journal(); }); };
}
export { COPIES, PASSAGES };
