// Everything the reader makes lives in one object, saved in this browser.
import { today, toast, uid } from './util.js';

const KEY = 'dogear-v1';
const blank = () => ({ v: 1, words: [], notes: {}, reads: {}, journal: [], custom: [], drafts: {}, paintings: [], solved: {}, easel: { text: '', svg: '', words: [] }, quality: 'detailed', size: 19 });
const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
const str = (x, max = 5000) => typeof x === 'string' ? x.slice(0, max) : '';
const num = (x, d = 0) => Number.isFinite(x) ? x : d;
const safeId = x => /^[a-z0-9-]{1,40}$/.test(x) ? x : uid();

const svgOf = x => { const s = str(x, 200000); return s.startsWith('<svg') ? s : ''; };
const wordsOf = x => (Array.isArray(x) ? x : []).filter(w => isObj(w) && str(w.word) && Array.isArray(w.row)).slice(0, 4).map(w => ({ word: str(w.word, 60), base: str(w.base, 60) || str(w.word, 60), means: str(w.means, 200), row: w.row.map(r => str(r, 60)).filter(Boolean).slice(0, 7) }));

/** Rebuild state from untrusted JSON (a backup file, or an older save), dropping anything malformed. */
export function clean(raw) {
  if (!isObj(raw) || !Array.isArray(raw.words)) throw new Error('not a Dogear backup');
  const s = blank();
  const list = x => Array.isArray(x) ? x.filter(isObj) : [];
  s.words = list(raw.words).filter(w => str(w.word) && str(w.def)).map(w => ({
    id: safeId(w.id), word: str(w.word, 60), form: str(w.form, 60) || str(w.word, 60), pos: str(w.pos, 8), def: str(w.def, 600),
    sentence: str(w.sentence, 800), from: str(w.from, 200), box: Math.min(5, Math.max(0, Math.round(num(w.box)))),
    due: num(w.due), added: num(w.added, Date.now()), mastered: !!w.mastered,
  }));
  for (const [id, notes] of Object.entries(isObj(raw.notes) ? raw.notes : {})) {
    s.notes[id] = list(notes).filter(n => n.end > n.start).map(n => ({
      id: safeId(n.id), p: num(n.p), start: num(n.start), end: num(n.end), tag: str(n.tag, 12), text: str(n.text), quote: str(n.quote, 2000),
    }));
  }
  for (const [id, r] of Object.entries(isObj(raw.reads) ? raw.reads : {})) if (isObj(r)) s.reads[id] = { at: num(r.at), done: num(r.done), score: Number.isFinite(r.score) ? r.score : null };
  s.journal = list(raw.journal).map(j => ({ id: safeId(j.id), title: str(j.title, 300), text: str(j.text, 20000), at: num(j.at, Date.now()) }));
  s.custom = list(raw.custom).filter(c => Array.isArray(c.paras)).map(c => ({
    id: safeId(c.id), title: str(c.title, 120) || 'Untitled', author: str(c.author, 120), kind: 'Yours', custom: true, color: 'ink',
    level: ['Easier', 'Middle', 'Stretch'].includes(c.level) ? c.level : 'Middle', grade: num(c.grade), words: num(c.words),
    blurb: str(c.blurb, 300), paras: c.paras.map(p => str(p, 20000)).filter(Boolean),
  }));
  for (const [k, v] of Object.entries(isObj(raw.drafts) ? raw.drafts : {})) s.drafts[k] = str(v, 20000);
  s.paintings = list(raw.paintings).filter(p => str(p.text)).map(p => ({ id: safeId(p.id), text: str(p.text, 2000), at: num(p.at, Date.now()), ...(svgOf(p.svg) ? { svg: svgOf(p.svg), words: wordsOf(p.words) } : {}) }));
  if (isObj(raw.easel) && svgOf(raw.easel.svg)) s.easel = { text: str(raw.easel.text, 2000), svg: svgOf(raw.easel.svg), words: wordsOf(raw.easel.words) };
  if (raw.quality === 'quick') s.quality = 'quick';
  for (const [k, v] of Object.entries(isObj(raw.solved) ? raw.solved : {})) if (str(v)) s.solved[k] = str(v, 2000);
  s.size = Math.min(26, Math.max(16, num(raw.size, 19)));
  return s;
}

export let state = blank();
const load = () => { try { const t = localStorage.getItem(KEY); if (t) state = clean(JSON.parse(t)); } catch (e) { console.warn('Could not read saved data', e); } };
load();
addEventListener('storage', e => { if (e.key === KEY) load(); });  // another tab saved

let warned = false;
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch { if (!warned) toast('This browser is not letting Dogear save. Copy a backup before you leave.'); warned = true; }
}
export const replaceState = raw => { state = clean(raw); save(); };

// ---- word bank, with spaced review: each correct answer pushes a word further out
const GAPS = [0, 1, 3, 7, 14, 30];
export const status = w => w.box === 0 ? 'New' : w.box < 4 ? 'Learning' : 'Mastered';
export const isDue = w => w.due <= today();
export const findWord = word => state.words.find(w => w.word === word);
export function addWord({ word, form, pos, def, sentence = '', from = '' }) {
  const w = { id: uid(), word, form: form || word, pos, def, sentence, from, box: 0, due: today(), added: Date.now(), mastered: false };
  state.words.unshift(w); save();
  return w;
}
export function removeWord(id) {
  const i = state.words.findIndex(w => w.id === id);
  if (i < 0) return () => {};
  const [w] = state.words.splice(i, 1); save();
  return () => { state.words.splice(i, 0, w); save(); };
}
export function grade(w, right) {
  if (!right) { w.box = Math.max(0, w.box - 1); w.due = today(); save(); return; }
  if (!isDue(w)) { save(); return; }  // practising early is fine, but does not count as remembering
  w.box = Math.min(5, w.box + 1); w.due = today() + GAPS[w.box];
  if (w.box >= 4) w.mastered = true;
  save();
}
