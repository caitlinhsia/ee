// Talks to api/draw.js, and turns what comes back, finished or not, into pictures.
const CODE = 'dogear-passcode';
let on = null;
/** Is AI drawing switched on for this site, and can we reach it? */
export async function aiReady() {
  if (navigator.onLine === false) return false;
  if (on === null) try { const r = await fetch('api/draw', { cache: 'no-store', signal: AbortSignal.timeout(4000) }); if (r.ok) on = (await r.json()).on === true; else if (r.status === 404) on = false; } catch { return false; }
  return !!on;
}
const kept = f => { try { return f(); } catch { return null; } };
export const passcode = () => kept(() => localStorage.getItem(CODE)) ?? '';
export const setPasscode = v => kept(() => v ? localStorage.setItem(CODE, v) : localStorage.removeItem(CODE));

const TAG = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w:-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/g;
/** The drawing so far, with whatever is still open closed, so it can be shown while it arrives. */
export function drawable(raw) {
  const from = raw.lastIndexOf('<svg'); if (from < 0) return '';
  const s = raw.slice(from), open = []; let end = 0, m; TAG.lastIndex = 0;
  while ((m = TAG.exec(s))) {
    if (m[2] === 'style' && !m[1] && !/\/$/.test(m[3])) { const shut = s.indexOf('</style>', TAG.lastIndex); if (shut < 0) break; TAG.lastIndex = end = shut + 8; continue; }
    end = TAG.lastIndex; if (!m[2]) continue;
    if (m[1]) { if (open.at(-1) !== m[2]) break; open.pop(); if (!open.length) return s.slice(0, end); }
    else if (!m[3].endsWith('/')) open.push(m[2]);
  }
  return end ? s.slice(0, end) + open.reverse().map(t => `</${t}>`).join('') : '';
}
export const parses = svg => !new DOMParser().parseFromString(svg, 'image/svg+xml').querySelector('parsererror');
/** Always shown as an <img>: browsers never run scripts or load anything from inside one. */
export const asUrl = svg => `data:image/svg+xml,${encodeURIComponent(svg)}`;
export function notes(raw) {
  return (raw.split(/\nWORDS\s*\n/)[1] ?? '').split('\n').map(l => l.split('|').map(x => x.trim())).filter(x => x.length === 4 && x[0] && x[2])
    .slice(0, 4).map(([word, base, means, row]) => ({ word: word.slice(0, 60), base: (base || word).slice(0, 60), means: means.slice(0, 200), row: [...new Set(row.split(',').map(w => w.trim()).filter(Boolean))].slice(0, 7) }));
}

/** Draw `text`. Calls `onPart(svg)` as it appears; resolves to { svg, words } or throws an Error whose message is a reason code. */
export async function drawing({ text, before, quality, signal, onPart }) {
  let r;
  try { r = await fetch('api/draw', { method: 'POST', signal, headers: { 'content-type': 'application/json', 'x-passcode': encodeURIComponent(passcode().trim()) }, body: JSON.stringify({ text, before, quality }) }); }
  catch (e) { throw signal?.aborted ? e : new Error('offline'); }
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? 'busy');
  const reader = r.body.getReader(), dec = new TextDecoder(); let raw = '', shown = 0;
  try {
    for (;;) { const { done, value } = await reader.read(); if (done) break; raw += dec.decode(value, { stream: true }); const now = performance.now(); if (now - shown > 450) { shown = now; const s = drawable(raw); if (s) onPart(s); } }
  } catch (e) { throw signal?.aborted ? e : new Error('cut'); }
  const end = raw.match(/\n\[\[(\w+)\]\]$/)?.[1] ?? 'cut'; if (end !== 'done') throw new Error(end);
  const svg = drawable(raw); if (!svg || !parses(svg)) throw new Error('cut');
  return { svg, words: notes(raw.slice(0, -end.length - 5)) };
}
