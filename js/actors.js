// Everybody and everything the words put in the picture, and what they are doing.
import { about, ready, sprite } from './art.js';

const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), wrap = (x, n) => ((x % n) + n) % n;
// People come as a head, or as head and shoulders; either way they are given a body that can walk.
const HEADS = new Set('baby child boy girl person man woman old-man old-woman baby-angel'.split(' '));
const BUSTS = new Set('student teacher judge farmer cook mechanic factory-worker office-worker scientist technologist singer artist pilot astronaut firefighter police-officer detective guard ninja construction-worker person-with-crown prince princess person-in-tuxedo person-with-veil santa-claus man-superhero woman-supervillain man-mage woman-mage woman-fairy man-vampire woman-elf man-genie health-worker'.split(' '));
const SMALL = { baby: .55, child: .72, boy: .74, girl: .74, 'baby-angel': .6 };
const COATS = ['#4a6d8c', '#b5584a', '#5f7f56', '#8a6aa0', '#c08a3e', '#3f7f7c', '#a8557a'];
const FACES_RIGHT = new Set('blackbird rocket airplane small-airplane kangaroo camel satellite comet'.split(' '));
const DEEP = new Set(['underwater', 'space']);

/** Names of every picture a scene needs. */
export const artFor = s => { const out = new Set(); for (const o of [...(s.objs ?? []), ...Object.values(s.fx ?? {})]) { if (o.icon) out.add(o.icon); if (o.face) out.add(o.face); if (o.say) out.add('speech-balloon'); if (o.burn) out.add('fire'); if (o.boom) out.add('collision'); if (o.love) out.add('red-heart'); if (o.sparkle) out.add('sparkles'); if (o.act === 'sleep') out.add('zzz'); if (o.act === 'dance') out.add('musical-notes'); if (o.act === 'fight') out.add('collision'); if (o.act === 'throw') out.add('dashing-away'); if (o.act === 'rise') out.add('fire'); if (o.act === 'cook') out.add('cooking'); } return [...out]; };
export const actorsReady = s => ready(artFor(s));

// Where the painted-by-hand things stand: x, height above the ground, half width (percent of the picture).
const BUILT = { house: [.62, 17, 9], castle: [.74, 36, 14], church: [.8, 18, 9], lighthouse: [.88, 35, 4], windmill: [.36, 25, 5], tent: [.26, 10, 7], tree: [.52, 25, 8], boat: [.12, 6, 6], bridge: [.3, 7.4, 15], fence: [.77, 5, 12], mountain: [.72, 30, 14], fire: [.44, 5, 3], scarecrow: [.24, 13, 4], ghost: [.44, 12, 3], road: [.55, 0, 6] };

/** Give everyone a place to stand. Positions are fractions of the width; heights are in percent of the picture's size. */
export function layout(scene, W, S, hy, place) {
  const u = S * .01 / W, spots = new Map(), objs = scene.objs ?? [], fx = scene.fx ?? {};
  const kind = o => { let [k, home] = about(o.icon); if (HEADS.has(o.icon) || BUSTS.has(o.icon)) { k = 13 * (SMALL[o.icon] ?? 1); home = o.icon === 'woman-fairy' || o.icon === 'baby-angel' ? 's' : 'g'; } return { k: k * (o.size ?? 1), home, person: HEADS.has(o.icon) || BUSTS.has(o.icon) }; };
  const all = objs.map(o => ({ o, ...kind(o) }));
  const roots = all.filter(x => !x.o.rel || !x.o.to), crowd = roots.reduce((n, x) => n + x.k * Math.min(x.o.n, 4) ** .7, 0), room = .86 / u, squeeze = clamp(room / (crowd * 1.12), .55, 1.75);
  const builtX = Object.keys(scene.things).filter(t => BUILT[t] && t !== 'mountain' && t !== 'road').map(t => t === 'tree' && scene.things.house ? .37 : BUILT[t][0]);
  // spread along the ground, wide things first given more room, avoiding what is already built
  const wide = roots.map(x => x.k * Math.min(x.o.n, 4) ** .7), total = wide.reduce((a, b) => a + b, 0) || 1; let run = 0;
  roots.forEach((x, i) => {
    let at = roots.length === 1 ? (builtX.length ? .3 : .48) : .1 + .8 * (run + wide[i] / 2) / total; run += wide[i];
    if (x.k < 26) for (const b of builtX) if (Math.abs(at - b) < .09) at = b + (at < b || b > .8 ? -.13 : .13);
    const k = Math.min(48, x.k * squeeze * (x.k > 16 ? 1.05 : 1.25));
    spots.set(x.o, { x: clamp(at, .07, .93), k, home: x.home, person: x.person, front: x.k > 17 ? 0 : .025 + (i % 3) * .022, up: x.home === 's' ? 34 : 0 });
  });
  for (let pass = 0; pass < 3; pass++) for (const x of all) {
    if (spots.has(x.o)) continue;
    const to = x.o.to; let t;
    if (to.built) { const [bx, h, half] = BUILT[to.built] ?? [.5, 10, 6], z = scene.sizes[to.built] ?? 1; t = { x: to.built === 'tree' && scene.things.house ? .37 : bx, top: h * z, half: half * z, front: 0, up: 0 }; if (to.built === 'moon') t = { x: .2, top: 48, half: 5, front: 0, up: 0 }; }
    else { const p = spots.get(to); if (!p) { if (pass < 2) continue; } t = p ? { x: p.x, top: p.k * (p.person ? 1 : .7), half: p.k * .5, front: p.front, up: p.up, n: to.n } : { x: .5, top: 0, half: 5, front: 0, up: 0 }; }
    const k = x.k * squeeze * 1.2, sibs = [...spots.values()].filter(s => s.to === to && s.rel === x.o.rel).length, side = sibs % 2 ? -1 : 1, far = 1 + (sibs >> 1) * .9, s = { k, home: x.home, person: x.person, to, rel: x.o.rel, front: t.front + .002, up: t.up };
    if (x.o.rel === 'on') { s.x = t.x + side * sibs * k * .5 * u; s.lift = t.top * .93; s.up = t.up + s.lift; s.home = 'g'; }
    else if (x.o.rel === 'above') { s.x = t.x + side * sibs * k * .6 * u; s.up = t.up + t.top + 6; s.home = 's'; }
    else if (x.o.rel === 'under') { s.x = t.x + (to.built === 'tree' ? (sibs + .6) * side * k * .55 * u : side * sibs * k * .5 * u); s.front = t.front + .04; if (!to.built) { s.up = Math.max(0, t.up - k * .7); if (!t.up) { s.k = Math.min(k, t.half * 1.1); const p = spots.get(to); if (p) p.up += s.k * .75; } } }
    else if (x.o.rel === 'in') { const small = Math.min(k, t.half * 1.25); s.k = to.built || t.half > 7 ? small : k; s.x = t.x + side * sibs * s.k * .7 * u; s.up = t.up + (to.built ? 0 : t.top * .12); s.front = t.front + .006; if (!to.built && t.half <= 7) s.x = t.x - (t.half + k * .4) * u; }
    else if (x.o.rel === 'mouth') { s.k = Math.max(4.5, Math.min(k, t.half * .9)); s.x = t.x - (t.half * .62) * u; s.up = t.up + t.top * .34; s.front = t.front + .003; }
    else { s.x = t.x + side * (t.half + k * .55 * far) * u; s.front = Math.max(.02, t.front); if (s.x > .95 || s.x < .05) s.x = t.x - side * (t.half + k * .55 * far) * u; }
    const host = spots.get(to); if (host) { s.hostX = host.hostX ?? host.x; s.hostHome = host.hostHome ?? host.home; }
    s.x = clamp(s.x, .05, .95); spots.set(x.o, s);
  }
  return spots;
}

/** Where one actor is and how it is posed at time t. Everything loops, so a picture never runs out of story. */
function pose(o, s, i, t, place, wind) {
  const q = { x: s.x, up: s.up, turn: 0, sx: 1, sy: 1, dir: 0, a: 1, step: 0, puff: 0, bang: 0, jet: 0 }, ph = i * 1.7 + s.x * 9, floaty = DEEP.has(place) || s.home === 's' && !s.rel, wet = s.home === 'w' && !s.rel;
  if (s.rel && DEEP.has(place) && s.hostX != null) { const h = s.hostX * 9; q.up = s.up + (place === 'space' ? 24 + Math.sin(h * 3) * 16 : s.hostHome === 'g' ? 0 : 26 + Math.sin(h * 3) * 18); }
  else if (place === 'space') { q.up = 24 + Math.sin(ph * 3) * 16; }
  else if (place === 'underwater' && s.home !== 'g') q.up = 26 + Math.sin(ph * 3) * 18;
  if (floaty || wet) { q.up += Math.sin(t * .9 + ph) * (wet ? .8 : 1.6); q.turn = Math.sin(t * .8 + ph) * (wet ? .05 : .04) * (1 + wind); }
  else q.sy = 1 + Math.sin(t * 2 + ph) * .012;
  const travel = v => { if (!t || !v) return; const lane = o.lane, at = lane ? .5 - (o.lag ?? 0) * (.1 + s.k * .004) : q.x - .1, u = wrap(at + t * v * (lane ? 1 : 1 + (i % 3) * .12), 1.6); q.x = .1 + (u < .8 ? u : 1.6 - u); q.dir = u < .8 ? 1 : -1; };
  const loop = (len, off = 0) => wrap(t + off, len) / len;
  switch (o.act) {
    case 'go': travel(o.speed); q.step = o.rides ? 0 : o.speed; q.up += Math.abs(Math.sin(t * (4 + o.speed * 22) + ph)) * (.4 + o.speed * 5); q.turn += .08 * clamp(o.speed * 4) * (s.person ? 1 : .4); break;
    case 'fly': q.up = Math.max(q.up, 22) + 12 * (o.high ?? 1) - 6 + Math.sin(t * 1.3) * 3 + (o.rides ? s.lift - Math.max(0, s.up - 22) : 0); travel(o.speed); break;
    case 'swoop': travel(o.speed); q.up = (o.rides ? s.lift : 0) + 34 - 28 * Math.sin(clamp((q.x + .1) / 1.2) * Math.PI); q.turn = Math.cos(clamp((q.x + .1) / 1.2) * Math.PI) * .5; break;
    case 'swim': travel(.05); q.turn += Math.sin(t * 3 + ph) * .08; q.up += Math.sin(t * 2 + ph) * 1; break;
    case 'jump': { const v = loop(1.5 + o.high * .25, ph * .3), air = v < .62 ? Math.sin(v / .62 * Math.PI) : 0; q.up += air * 15 * o.high; q.sy = v > .62 ? 1 - .12 * Math.sin((v - .62) / .38 * Math.PI) : 1 + air * .06; q.sx = 2 - q.sy; if (wet) q.turn = Math.cos(clamp(v / .62) * Math.PI) * .7; break; }
    case 'dance': q.turn = Math.sin(t * 4.2 + ph) * .18; q.up += Math.abs(Math.sin(t * 4.2 + ph)) * 2.6; q.x += Math.sin(t * 2.1 + ph) * .008; q.step = .1; break;
    case 'spin': q.turn = t * 2.6 + ph; break;
    case 'shake': q.x += Math.sin(t * 31 + ph) * .0022 * o.high; q.turn = Math.sin(t * 27) * .03 * o.high; break;
    case 'fall': { const v = loop(4, ph), f = clamp(v / .4); q.up += (1 - f * f) * (t ? 70 : 0); q.turn = f < 1 ? t * 1.5 : 1.45; if (v > .9) q.a = (1 - v) * 10; break; }
    case 'rise': { const v = t ? loop(6, 5) : .4, r = clamp((v - .2) / .7); q.up += r * r * 105; q.x += v < .2 ? Math.sin(t * 40) * .001 : 0; q.jet = v > .08 && o.icon !== 'rocket' ? 1 : 0; q.dir = 1; if (o.icon === 'rocket') q.turn = -Math.PI / 4; break; }
    case 'sleep': if (s.person) { q.turn = -Math.PI / 2; q.up += s.k * .16; } q.sy *= 1 + Math.sin(t * 1.3 + ph) * .025; break;
    case 'eat': q.turn = Math.sin(t * 6 + ph) * .04; q.sy = 1 + Math.sin(t * 6 + ph) * .03; break;
    case 'fight': q.x += Math.sin(t * 5 + ph) * .012; q.turn = Math.sin(t * 5 + ph) * .14; break;
    case 'grow': { const g = t ? 1 + .9 * clamp(loop(6) * 1.6) : 1.6; q.sx = g; q.sy = g; break; }
    case 'shrink': { const g = t ? 1 - .72 * clamp(loop(6) * 1.6) : .45; q.sx = g; q.sy = g; break; }
    case 'hide': q.sink = .5 + .28 * Math.sin(t * .9 + ph); break;
    case 'vanish': q.a = t ? .5 + .5 * Math.cos(loop(5) * TAU) : .5; break;
    case 'dead': q.turn = s.person ? -Math.PI / 2 : Math.PI; q.up += s.person ? s.k * .16 : 0; q.sy = 1; break;
    case 'throw': if (s.rel) { const v = t ? loop(1.9) : .4, f = clamp(v / .8); q.x += f * (s.aim == null ? .24 : s.aim - q.x); q.up += Math.sin(f * Math.PI) * 26; q.turn = f * 7; } break;
  }
  if (o.boom) { const v = t ? loop(6, 3.6) : .72; if (v < .6) q.x -= o.hits ? (1 - clamp(v / .6) ** 2) * .45 : 0; else if (v < .78) { q.bang = Math.sin((v - .6) / .18 * Math.PI); q.a *= v < .66 ? 1 : 0; } else { q.a *= clamp((v - .9) * 10); q.puff = 1 - (v - .78) / .22; } }
  return q;
}

/** `env`: { W, H, S, t, hy, place, shadow, wind, warm } */
export function drawActors(g, cur, env) {
  const { W, H, S, t, hy, place, shadow, wind } = env, unit = S * .01, jobs = [];
  const img = (name, x, y, k, a = 1, turn = 0, o = {}) => { const im = sprite(name, o.color, o.flat ? 0 : shadow); if (!im || a <= .01) return; g.save(); g.globalAlpha = a; g.translate(x, y); if (turn) g.rotate(turn); g.scale(o.sx ?? 1, o.sy ?? 1); g.drawImage(im, -k / 2, -k / 2, k, k); g.restore(); };
  const dim = h => { const n = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return `rgb(${n.map((v, i) => Math.round(v * (1 - shadow * .8) + [40, 48, 68][i] * shadow * .5))})`; };

  for (const c of cur.cast.values()) {
    const { o, s } = c, n = Math.min(12, Math.round(c.n)); if (!s) continue;
    for (let i = 0; i < n; i++) {
      const ring = i ? Math.ceil(i / 2) * (i % 2 ? 1 : -1) : 0, pack = n > 5 ? .62 : .95;
      const si = { ...s, x: c.x + ring * s.k * pack * unit / W * (n > 1 ? 1 : 0), k: c.k * (n > 1 ? 1 - (i % 3) * .07 : 1) * (n > 6 ? .72 : 1), front: s.front + (n > 1 ? (i % 3) * .022 : 0), up: c.up + (s.home === 's' && n > 1 ? (i % 3) * 5 : 0) };
      const q = pose(o, si, i, t, place, wind); jobs.push({ o, s: si, q, c, i, depth: si.front + (s.rel === 'on' || s.rel === 'mouth' || s.rel === 'in' ? .001 : 0) });
    }
  }
  jobs.sort((a, b) => a.depth - b.depth);
  for (const { o, s, q, c, i } of jobs) {
    const pop = c.a < 1 && !c.leaving ? 1 + Math.sin(c.a * Math.PI) * .22 : 1, k = s.k * unit * pop * (.35 + .65 * c.a), a = c.a * q.a;
    const water = s.home === 'w' && !s.rel && place !== 'underwater' && place !== 'space', base = water ? H * (place === 'beach' ? .74 : place === 'sea' ? .74 + s.front * 2 : place === 'hill' ? .77 : .8) : (hy(clamp(q.x)) + H * (s.home === 's' ? 0 : s.front));
    const X = q.x * W, Y = base - q.up * unit;
    if (!water && !DEEP.has(place) && s.home !== 's' && !s.rel && a > .1) { g.fillStyle = `rgba(20,24,34,${.17 * a * clamp(1 - q.up / 40)})`; g.beginPath(); g.ellipse(X, base + unit * .3, k * .38 * clamp(1 - q.up / 80, .3), k * .06, 0, 0, TAU); g.fill(); }
    const way = q.dir || (i % 2 ? 1 : -1), face = way * (FACES_RIGHT.has(o.icon) ? 1 : -1);
    let headX = X, headY = Y - k * .95;
    g.save();
    if (o.act === 'hide' || q.sink) { g.beginPath(); g.rect(0, 0, W, base); g.clip(); }
    if (water && place !== 'hill') { g.beginPath(); g.rect(0, 0, W, base + k * .1); if (q.up < 4) g.clip(); }
    g.translate(X, Y + (q.sink ?? 0) * k + (water ? k * .12 : 0)); g.rotate(q.turn);
    if (s.person) {
      const coat = dim(o.color ?? COATS[(i + [...o.word].reduce((a, ch) => a + ch.charCodeAt(0), 0)) % COATS.length]), stride = q.step ? Math.sin(t * (5 + q.step * 30) + i) : 0, head = HEADS.has(o.icon), leg = k * .2;
      g.globalAlpha = a; g.scale(q.dir ? 1 : face, q.sy); g.lineCap = 'round'; g.lineWidth = k * .075; g.strokeStyle = dim('#34384a');
      for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * k * .07, -leg - k * .04); g.lineTo(d * k * .07 + stride * d * leg * .75, -k * .03); g.stroke(); }
      if (head) {
        g.strokeStyle = coat; g.lineWidth = k * .08; const wave = o.act === 'dance' || o.act === 'jump' || o.say > 1.4 ? -1 : q.step ? stride * .6 : .8;
        for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * k * .11, -k * .43); g.lineTo(d * k * .23, -k * .43 + k * .17 * (q.step && wave !== -1 ? .7 + d * wave * .5 : wave)); g.stroke(); }
        g.fillStyle = coat; g.beginPath(); g.moveTo(-k * .12, -k * .48); g.quadraticCurveTo(0, -k * .56, k * .12, -k * .48); g.lineTo(k * .16, -leg); g.lineTo(-k * .16, -leg); g.fill();
        const z = k * .54, im = sprite(o.icon, null, shadow); if (im) g.drawImage(im, -z / 2, -k * .49 - z * .92, z, z);
      } else { const z = k * .84, im = sprite(o.icon, o.color, shadow); if (im) g.drawImage(im, -z / 2, -leg * .9 - z * .96, z, z); }
    } else {
      const im = sprite(o.icon, o.color, shadow); g.globalAlpha = a; g.translate(0, -k * .46); g.scale(face * q.sx, q.sy);
      if (im) g.drawImage(im, -k / 2, -k / 2, k, k);
    }
    g.restore();
    if (q.jet) img('fire', X, Y + k * .12, k * .5, a, Math.PI + Math.sin(t * 20) * .1, { flat: 1 });
    // ---- how they feel and what they are up to
    const lie = s.person && (o.act === 'sleep' || o.act === 'dead'); if (lie) { headX = X - k * .7; headY = Y - k * .35; }
    const beat = Math.sin(t * 3 + i);
    if (o.burn) { for (const [dx, dy, z] of [[-.24, -.24, .5], [.22, -.3, .56], [0, -.62, .62]]) img('fire', X + dx * k, Y + dy * k, k * z * (1 + Math.sin(t * 9 + dx * 20) * .07), a, Math.sin(t * 7 + dx * 9) * .07, { flat: 1 }); smoke(g, X, Y - k * .9, k, t, a * .5); }
    if (q.bang) img('collision', X, Y - k * .45, k * (1 + q.bang * 1.1), Math.min(1, q.bang * 2) * c.a, 0, { flat: 1 });
    if (q.puff) smoke(g, X, Y - k * .3, k * 1.3, t, q.puff * c.a);
    if (o.face && i < 3) { const z = Math.max(5.5 * unit, k * .44), side = headX > W * .86 ? -1 : 1, fx = headX + side * (k * .26 + z * .45), fy = Math.max(z * .6, headY - z * .35 + beat * unit * .3); g.globalAlpha = a * .92; g.fillStyle = '#fbf9f2'; g.beginPath(); g.arc(fx, fy, z * .62, 0, TAU); g.fill(); g.beginPath(); g.arc(fx - side * z * .6, fy + z * .62, z * .12, 0, TAU); g.fill(); g.globalAlpha = 1; img(o.face, fx, fy, z, a, 0, { flat: 1 }); }
    if (o.say && i < 4) { const z = k * .42 * o.say, loud = o.say > 1.3; img('speech-balloon', headX - k * .3 + (loud ? Math.sin(t * 24) * unit * .22 : 0), Math.max(z * .5, headY - z * .2), z * (1 + beat * .03), a, 0, { flat: 1 }); }
    if (o.act === 'sleep') img('zzz', headX + (lie ? 0 : k * .4), headY - k * .12 - wrap(t * .25, 1) * k * .3, k * .34, a * (t ? 1 - wrap(t * .25, 1) : 1), 0, { flat: 1 });
    if (o.act === 'cook') { const cx = X + k * .5; img('cooking', cx, Y - k * .24, k * .52, a, beat * .05); smoke(g, cx, Y - k * .4, k * .35, t, a * .5); }
    if (o.act === 'dance' && i < 3) img('musical-notes', headX + k * .4, headY - beat * unit, k * .3, a, beat * .12, { flat: 1 });
    if (o.act === 'fight' && i === 0) img('collision', X + k * .5, Y - k * .6, k * .34 * (1 + Math.sin(t * 5) * .4), a * .9, 0, { flat: 1 });
    if (o.love) for (let j = 0; j < 3; j++) { const v = t ? wrap(t * .35 + j / 3, 1) : .3 + j * .2; img('red-heart', X + Math.sin(v * 5 + j * 2) * k * .3, headY - v * k * .5, k * .2, a * (1 - v), 0, { flat: 1 }); }
    if (o.sparkle) for (const [dx, dy, d] of [[-.45, -.8, 0], [.48, -.6, 2], [.3, -1.05, 4]]) img('sparkles', X + dx * k, Y + dy * k, k * .26 * (.75 + .25 * Math.sin(t * 2.4 + d)), a * (.6 + .4 * Math.sin(t * 2.4 + d)), 0, { flat: 1 });
  }
  // hand-painted things can burn, shine or fall in love too
  for (const f of Object.values(cur.fx ?? {})) {
    const b = BUILT[f.built]; if (!b || !cur.on[f.built]) continue;
    const z = cur.on[f.built].size, x = (f.built === 'tree' && cur.on.house ? .37 : b[0]) * W, y = f.built === 'boat' ? H * .775 : hy(b[0]), h = b[1] * unit * z, w2 = b[2] * unit * z;
    if (f.burn) { for (let j = 0; j < 6; j++) img('fire', x + ((j % 3) - 1) * w2 * .7, y - h * (.2 + (j >> 1) * .3), Math.max(h, 12 * unit) * .5 * (1 + Math.sin(t * 9 + j * 2) * .07), 1, Math.sin(t * 6 + j) * .07, { flat: 1 }); smoke(g, x, y - h, h, t, .6); }
    if (f.boom) { const v = t ? wrap(t + 2, 5) / 5 : .5, b2 = v > .4 && v < .6 ? Math.sin((v - .4) / .2 * Math.PI) : 0; img('collision', x, y - h * .5, h * 1.5 * b2, b2, 0, { flat: 1 }); smoke(g, x, y - h * .6, h, t, .5); }
    if (f.sparkle) for (let j = 0; j < 4; j++) img('sparkles', x + (j % 2 ? 1 : -1) * w2 * (.7 + j * .1), y - h * (.3 + j * .2), 5 * unit * (.7 + .3 * Math.sin(t * 2 + j * 2)), .5 + .5 * Math.sin(t * 2 + j * 2), 0, { flat: 1 });
  }
}
function smoke(g, x, y, k, t, a) { for (let i = 0; i < 6; i++) { const v = wrap(t * .22 + i / 6, 1); g.fillStyle = `rgba(92,92,98,${(1 - v) * .32 * a})`; g.beginPath(); g.arc(x + Math.sin(v * 6 + i) * k * .14, y - v * k * .8, k * (.1 + v * .22), 0, TAU); g.fill(); } }

/** Keep the cast on canvas in step with what the words say now. */
export function direct(cur, scene, W, S, hy, place, k) {
  const spots = layout(scene, W, S, hy, place), now = new Set();
  for (const o of scene.objs ?? []) {
    const s = spots.get(o), key = o.id; now.add(key); let c = cur.cast.get(key);
    if (!c) { c = { a: k >= 1 ? 1 : 0, x: s.x, k: s.k, up: s.up }; cur.cast.set(key, c); }
    c.o = o; c.s = s; s.aim = o.aim ? o.aim.built ? BUILT[o.aim.built]?.[0] : spots.get(o.aim)?.x : null; c.n = o.n; c.leaving = false; c.a += (1 - c.a) * Math.min(1, k * 1.8); if (c.a > .995) c.a = 1; c.x += (s.x - c.x) * k; c.k += (s.k - c.k) * k; c.up += (s.up - c.up) * k;
  }
  for (const [key, c] of cur.cast) if (!now.has(key)) { c.leaving = true; c.a -= c.a * Math.min(1, k * 2); if (c.a < .03) cur.cast.delete(key); }
  cur.fx = scene.fx;
}
