// The picture vocabulary: which picture each noun gets, and the pictures themselves, turned into sprites on demand.
let table = null, art = null, loading;
export const nouns = () => table ?? {};
const get = f => fetch(f).then(r => { if (!r.ok) throw Error(f); return r.json(); });
export const loadNouns = () => table ? Promise.resolve(table) : get('data/nouns.json').then(t => table = t);
const loadArt = () => loading ??= get('data/pictures.json').then(a => { art = a; for (const n of [...wanted]) start(n); wanted.clear(); return a; }).catch(e => { loading = null; throw e; });

const sprites = new Map(), wanted = new Set(), waiting = new Set();
let onReady = null;
/** Called whenever another picture finishes loading, for views that do not animate. */
export const whenDrawn = f => { onReady = f; };
const PX = 256;
function start(name) {
  if (sprites.has(name) || !Object.hasOwn(art, name)) return;
  const img = new Image(), s = { ok: false, img: null, lit: new Map() }; sprites.set(name, s);
  const p = new Promise(done => {
    img.onload = () => { const c = document.createElement('canvas'); c.width = c.height = PX; c.getContext('2d').drawImage(img, 0, 0, PX, PX); s.img = c; s.ok = true; done(); onReady?.(); };
    img.onerror = done;
  }).finally(() => waiting.delete(p));
  waiting.add(p);
  img.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${PX}" height="${PX}" viewBox="0 0 32 32">${art[name][0]}</svg>`)}`;
}
export const want = name => { if (art) start(name); else { wanted.add(name); loadArt().catch(() => {}); } };
/** Resolves once every picture named so far can be drawn. */
export async function ready(names) { if (!names.length) return; names.forEach(want); await loadArt().catch(() => {}); names.forEach(n => art && start(n)); await Promise.all([...waiting]); }
/** [size beside a house 20 wide, home: g(round) w(ater) s(ky)] */
export const about = name => art && Object.hasOwn(art, name) ? [art[name][1], art[name][2]] : [9, 'g'];

/** A sprite, tinted with `color` and toned by `shadow` (0 to 1 of [r,g,b]); null until it has loaded. */
export function sprite(name, color = null, shadow = 0, night = [23, 29, 43]) {
  const s = sprites.get(name); if (!s) { want(name); return null; } if (!s.ok) return null;
  const level = Math.round(Math.min(.8, Math.max(0, shadow)) * 12), key = `${color ?? ''}|${level}`;
  if (!color && !level) return s.img;
  if (!s.lit.has(key)) {
    if (s.lit.size > 24) s.lit.clear();
    const c = document.createElement('canvas'); c.width = c.height = PX; const g = c.getContext('2d'); g.drawImage(s.img, 0, 0);
    const wash = (mode, fill, a) => { g.globalCompositeOperation = mode; g.globalAlpha = a; g.fillStyle = fill; g.fillRect(0, 0, PX, PX); g.globalAlpha = 1; };
    if (color) { const v = parseInt(color.slice(1), 16), lum = ((v >> 16) * .3 + (v >> 8 & 255) * .59 + (v & 255) * .11) / 255; wash('color', color, 1); if (lum < .3) wash('multiply', color, .75); else if (lum > .8) wash('screen', '#ffffff', .6); else wash('source-atop', color, .3); }
    if (level) wash('multiply', `rgb(${night.map(n => Math.round(n + 60))})`, level / 12);
    g.globalCompositeOperation = 'destination-in'; g.drawImage(s.img, 0, 0);
    s.lit.set(key, c);
  }
  return s.lit.get(key);
}
