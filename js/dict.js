// Offline dictionary: one JSON file per first letter, loaded when needed.
const shards = {};
let forms;
const get = async name => { const r = await fetch(`data/dict/${name}.json`); if (!r.ok) throw new Error(`dictionary ${r.status}`); return r.json(); };
const shard = l => shards[l] ??= get(l).catch(e => { delete shards[l]; throw e; });
export const loadForms = async () => forms ??= await get('forms');

export const POS = { n: 'noun', v: 'verb', a: 'adjective', r: 'adverb', det: 'determiner', conj: 'conjunction', prep: 'preposition', pron: 'pronoun', adv: 'adverb', interj: 'interjection', aux: 'helping verb' };
const SHORT = { "n't": 'not', "'ll": 'will', "'re": 'are', "'ve": 'have', "'d": 'had or would', "'m": 'am' };
const ODD = { "won't": 'will not', "can't": 'cannot', "shan't": 'shall not', "'tis": 'it is', "'twas": 'it was', "o'clock": 'of the clock; used after the hour when telling the time' };
const ENDINGS = [['ves', 'f'], ['ves', 'fe'], ['ies', 'y'], ['es', ''], ['es', 'e'], ['s', ''], ['ied', 'y'], ['ed', ''], ['ed', 'e'], ['ing', ''], ['ing', 'e'], ['ier', 'y'], ['iest', 'y'], ['er', ''], ['er', 'e'], ['est', ''], ['est', 'e'], ['ily', 'y'], ['ly', '']];

export const norm = w => w.toLowerCase().replace(/[’‘]/g, "'").replace(/^[-']+|[-']+$/g, '').replace(/'s$/, '');
/** Every base word a written form could come from: "tried" -> tried, try, tri, trie. */
export function bases(raw) {
  const w = norm(raw), out = [w];
  if (forms && Object.hasOwn(forms, w)) out.unshift(forms[w]);
  for (const [end, add] of ENDINGS) if (w.endsWith(end) && w.length - end.length > 1) {
    const b = w.slice(0, -end.length) + add;
    out.push(b);
    if (!add && b.at(-1) === b.at(-2)) out.push(b.slice(0, -1));
  }
  if (w.includes('-')) out.push(w.replaceAll('-', ''));
  return [...new Set(out)].filter(Boolean);
}
const entry = async w => { if (!/^[a-z]/.test(w)) return null; const s = await shard(w[0]); return Object.hasOwn(s, w) ? s[w] : null; };

/** -> [{ word, zipf, senses: [[pos, def, example?]] }], best guess first; [] when unknown. */
export async function lookup(raw) {
  await loadForms();
  const plain = raw.toLowerCase().replace(/[’‘]/g, "'");
  if (Object.hasOwn(ODD, plain)) return [{ word: plain, zipf: 60, senses: [['', ODD[plain]]] }];
  for (const [end, means] of Object.entries(SHORT)) if (plain.endsWith(end)) return [{ word: plain, zipf: 60, senses: [['', `${plain.slice(0, -end.length)} ${means}`]] }];
  const w = norm(raw), found = [];
  const own = await entry(w);
  if (own && own[1].every(s => s[0].length > 1)) return [{ word: w, zipf: own[0], senses: own[1] }];  // "was" needs no base word
  for (const b of bases(raw)) {
    const e = await entry(b);
    if (!e) continue;
    const exact = b === w, irregular = forms[w] === b;
    if (!exact && !irregular && !/ves$/.test(w) && found.some(f => f.word !== w)) continue;  // one regular base is enough
    if (!exact && !irregular && found.length && /(er|est|ly)$/.test(w)) continue;  // "corner" is not "corn"
    found.push({ word: b, zipf: e[0], senses: e[1] });
  }
  if (!found.length && w.includes('-')) for (const part of w.split('-')) { const r = await lookup(part); if (r[0]) found.push(r[0]); }
  // For "tables" the exact entry is missing anyway; for "trying" prefer the verb people mean.
  if (found.length === 2 && found[0].word === w && /(ing|ed|s)$/.test(w) && found[1].zipf > found[0].zipf) found.reverse();
  return found;
}
/** How common a word is, 0 (never seen) to 8; uses its most common base. */
export async function zipf(raw) {
  const r = await lookup(raw);
  return r.length ? Math.max(...r.map(e => e.zipf)) / 10 : 0;
}
