// The painting: a hill, a sky and whatever has been written onto it, drawn on a canvas.
import { BASE } from './lexicon.js';

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * Math.min(1, Math.max(0, t)));
const css = (c, a = 1) => `rgba(${c.map(Math.round).join()},${a})`;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const rng = seed => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const C = Object.fromEntries(Object.entries({
  nightTop: '#141a2e', nightLow: '#34405c', dayTop: '#7fa9c4', dayLow: '#e8e6d4', glowTop: '#75718f', glowLow: '#e9a070', gray: '#a9adad', storm: '#3e454f', fear: '#4a5148',
  grass: '#7f9465', lush: '#5f8a52', autumn: '#b08a4e', dry: '#c9aa6c', snow: '#eef0f0', night: '#171d2b', bark: '#4b3d35', leaf: '#5f7f4c', gold: '#c6883a', rust: '#a9512f', wall: '#ddd2bd', roof: '#8a5648', lamp: '#ffd27a', water: '#6f96a5', ink: '#2b2c33',
}).map(([k, v]) => [k, hex(v)]));

const r0 = rng(77), many = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const stars = many(130, () => [r0(), r0() * .62, .5 + r0() * 1.1, r0() * 6]);
const puffs = many(26, i => [r0(), .06 + r0() * .3, .12 + r0() * .2, .4 + r0() * .6, i / 26]);
const drops = many(520, () => [r0(), r0(), .6 + r0() * .8]);
const tufts = many(230, () => [r0(), r0(), .5 + r0(), r0()]);
const blown = many(26, () => [r0(), r0(), r0()]);
const LIGHT = [.62, .3, .84, .15, .93];  // where trees stand
const TREE = (() => {  // one fixed skeleton, reused for every tree
  const r = rng(4242), grow = d => ({ a: (r() - .5) * .3, l: d === 0 ? 1 : .62 + r() * .24, kids: d < 7 ? [-1, 1].concat(r() > .72 ? [0] : []).map(s => { const k = d < 6 || r() > .15 ? grow(d + 1) : null; if (k) k.turn = s * (.32 + r() * .3); return k; }).filter(Boolean) : [], rank: r(), tone: r(), size: .7 + r() * .7 });
  return grow(0);
})();

export const still = scene => ({ p: { ...BASE, ...scene.p }, on: Object.fromEntries(Object.entries(scene.things).map(([k, n]) => [k, { n, a: 1, size: scene.sizes[k] ?? 1 }])), tints: Object.fromEntries(Object.entries(scene.tints).map(([k, v]) => [k, hex(v)])) });
/** Move the painting `cur` a little way towards `scene`. */
export function ease(cur, scene, k) {
  for (const n of Object.keys(BASE)) cur.p[n] += ((n === 'lamp' && scene.p.lamp < 0 ? autoLamp(scene.p) : scene.p[n]) - (n === 'lamp' && cur.p.lamp < 0 ? 0 : cur.p[n])) * k + (n === 'lamp' && cur.p.lamp < 0 ? -cur.p.lamp : 0);
  for (const [n, c] of Object.entries(scene.things)) { const o = cur.on[n] ??= { n: c, a: 0, size: scene.sizes[n] ?? 1 }; o.n = c; }
  for (const [n, o] of Object.entries(cur.on)) { const there = n in scene.things; o.a += ((there ? 1 : 0) - o.a) * k; o.size += ((there ? scene.sizes[n] ?? 1 : o.size) - o.size) * k; if (!there && o.a < .02) delete cur.on[n]; }
  for (const [n, h] of Object.entries(scene.tints)) cur.tints[n] = mix(cur.tints[n] ?? hex(h), hex(h), k);
  for (const n of Object.keys(cur.tints)) if (!(n in scene.tints)) delete cur.tints[n];
}
const autoLamp = p => p.light < .45 && p.decay < .5 ? 1 : 0;

export function draw(g, W, H, s, time) {
  const { p, on, tints } = s, lamp = p.lamp < 0 ? autoLamp(p) : p.lamp;
  const L = clamp(p.light, 0, 1), day = clamp((L - .12) / .6), glow = p.glow * (1 - p.cloud * .55), w = p.wind;
  const S = Math.min(H, W * .95), t = time / 1000;
  const sway = (k = 0) => (Math.sin(t * (1 + w * 2.6) + k) * .5 + Math.sin(t * 2.7 * (1 + w) + k * 2.1) * .25 + w * .8) * w;
  // ---- sky
  let top = mix(C.nightTop, C.dayTop, day), low = mix(C.nightLow, C.dayLow, day);
  top = mix(top, C.glowTop, glow * .7); low = mix(low, C.glowLow, glow * .95);
  if (tints.sky) { top = mix(top, mix(C.nightTop, tints.sky, day * .8 + .2), .8); low = mix(low, tints.sky, .4); }
  const dull = mix(C.nightTop, C.gray, .12 + day * .88);
  top = mix(top, dull, p.cloud * .72); low = mix(low, mix(dull, [235, 235, 228], day * .3), p.cloud * .6);
  top = mix(top, C.storm, p.storm * .5 * (.4 + day)); low = mix(low, C.storm, p.storm * .3); top = mix(top, C.fear, p.fear * .35 * (.3 + day)); low = mix(low, [122, 126, 96], p.fear * .32);
  if (p.light > 1) { top = mix(top, [250, 244, 220], (p.light - 1) * 3); low = mix(low, [255, 252, 236], (p.light - 1) * 4); }
  const sky = g.createLinearGradient(0, 0, 0, H * .8); sky.addColorStop(0, css(top)); sky.addColorStop(1, css(low)); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  const shade = c => { let o = mix(mix(c, C.night, .74), c, clamp(.12 + L * .95)); o = mix(o, C.glowLow, glow * .16); o = mix(o, [130, 134, 136], p.cloud * .14 + (1 - p.joy) * .1 + p.cold * .06); return mix(o, C.fear, p.fear * .16); };
  // ---- stars, moon, sun
  const starry = clamp(1 - L * 3.4) * (1 - p.cloud * .95) * (1 - p.fog * .7);
  if (starry > .02) for (const [x, y, r, k] of stars) { g.fillStyle = `rgba(255,248,226,${starry * (.55 + .35 * Math.sin(t * .8 + k))})`; g.beginPath(); g.arc(x * W, y * H, r * S / 620, 0, 7); g.fill(); }
  const orb = (x, y, r, c, a, halo) => { if (a <= .01) return; const q = g.createRadialGradient(x, y, r * .6, x, y, r * halo); q.addColorStop(0, css(c, a * .4)); q.addColorStop(1, css(c, 0)); g.fillStyle = q; g.fillRect(x - r * halo, y - r * halo, r * halo * 2, r * halo * 2); g.fillStyle = css(c, a); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const moon = Math.max(on.moon?.a ?? 0, clamp(1 - L * 3)) * (1 - p.cloud * (on.moon ? .3 : .9)) * (1 - p.fog * .5);
  const mc = tints.moon ?? [247, 240, 216];
  orb(W * .2, H * .2, S * .052 * (on.moon?.size ?? 1), mc, moon, 5);
  if (moon > .1) for (const [x, y, r] of [[-.3, -.2, .22], [.25, .25, .16], [.1, -.4, .1]]) { const R = S * .052 * (on.moon?.size ?? 1); g.fillStyle = css(mix(mc, [150, 150, 150], .25), moon * .6); g.beginPath(); g.arc(W * .2 + x * R, H * .2 + y * R, r * R, 0, 7); g.fill(); }
  const sun = clamp((L - .3) * 5) * (1 - p.cloud * .94) * (1 - p.fog * .7);
  orb(W * .25, H * (.56 - clamp(L - .38) * .62), S * (.045 + glow * .022 + clamp(p.light - 1) * .2), mix([255, 250, 228], [250, 170, 108], glow), sun, 6);
  if (on.rainbow) { const a = on.rainbow.a * .4 * (.3 + day * .7); ['#c4605a', '#d99a58', '#e0c765', '#7da874', '#6a94b5', '#8a76a6'].forEach((c, i) => { g.strokeStyle = css(hex(c), a); g.lineWidth = S * .013; g.beginPath(); g.arc(W * .55, H * .82, S * (.62 - i * .0125), Math.PI, 0); g.stroke(); }); }
  // ---- clouds
  for (const [x, y, r, a, rank] of puffs) {
    const v = clamp((p.cloud * 1.25 - rank) * 4); if (v <= 0) continue;
    const X = ((x + t * (.002 + w * .018) * a) % 1.4 - .2) * W, R = r * S * (.8 + p.cloud * .6);
    const c = mix(mix(C.night, [246, 243, 234], .16 + day * .84), C.storm, clamp(p.storm * .8 + p.rain * .35 + (1 - p.joy) * p.cloud * .2)), cc = mix(c, C.glowLow, glow * .35);
    for (const [dx, dy, k] of [[-.55, .1, .62], [0, 0, 1], [.55, .08, .72]]) { const q = g.createRadialGradient(X + dx * R, y * H + dy * R, 0, X + dx * R, y * H + dy * R, R * k); q.addColorStop(0, css(cc, v * .5)); q.addColorStop(.55, css(cc, v * .3)); q.addColorStop(1, css(cc, 0)); g.fillStyle = q; g.save(); g.translate(0, (y * H + dy * R) * .5); g.scale(1, .5); g.fillRect(X + (dx - k) * R, y * H + dy * R - k * R, 2 * k * R, 2 * k * R); g.restore(); }
  }
  if (p.storm > .4 && time) { const beat = (t % 9) / 9, f = beat < .06 ? Math.sin(beat / .06 * Math.PI) : 0; if (f) { g.fillStyle = `rgba(226,230,240,${f * .22 * p.storm})`; g.fillRect(0, 0, W, H); } }  // slow and soft, never a strobe
  // ---- far land
  const air = mix(low, top, .25), ground = (() => { let c = mix(C.grass, C.lush, p.grow); c = mix(c, C.autumn, p.autumn * .75); c = mix(c, C.dry, p.dry * .85); c = mix(c, [128, 124, 104], (1 - p.grow) * (1 - p.joy) * .5); return mix(c, C.snow, clamp(p.cover * 1.1)); })();
  const land = (f, c) => { g.fillStyle = css(c); g.beginPath(); g.moveTo(0, H); for (let i = 0; i <= 60; i++) g.lineTo(i / 60 * W, f(i / 60)); g.lineTo(W, H); g.fill(); };
  if (on.mountain) { const m = on.mountain; for (const [x, k, d] of [[.72, 1, .55], [.5, .72, .68], [.92, .8, .62]].slice(0, m.n === 1 ? 1 : 3)) { const X = x * W, B = H * .72, h = S * .42 * k * m.size * m.a, ww = h * .95, c = mix(shade([112, 116, 126]), air, d); g.fillStyle = css(c); g.beginPath(); g.moveTo(X - ww, B); g.lineTo(X - ww * .3, B - h * .62); g.lineTo(X, B - h); g.lineTo(X + ww * .35, B - h * .55); g.lineTo(X + ww, B); g.fill(); g.fillStyle = css(mix(shade(C.snow), air, d * .5)); g.beginPath(); g.moveTo(X, B - h); g.lineTo(X + ww * .16, B - h * .8); g.lineTo(X + ww * .06, B - h * .74); g.lineTo(X - ww * .03, B - h * .8); g.lineTo(X - ww * .12, B - h * .74); g.lineTo(X - ww * .13, B - h * .82); g.fill(); } }
  land(x => H * (.62 - .035 * Math.sin(x * 7 + 1) - .02 * Math.sin(x * 13)), mix(shade(ground), air, .72 + p.fog * .2));
  land(x => H * (.68 - .04 * Math.sin(x * 5 + 3.4) - .012 * Math.sin(x * 17)), mix(shade(ground), air, .48 + p.fog * .34));
  if (p.water > .02) {
    const y = H * (.75 - p.water * .035), q = g.createLinearGradient(0, y, 0, H); q.addColorStop(0, css(mix(low, C.water, .35), p.water)); q.addColorStop(1, css(shade(C.water), p.water)); g.fillStyle = q; g.fillRect(0, y, W, H - y);
    g.lineWidth = Math.max(1, S * .0025); for (let i = 0; i < 26; i++) { const yy = y + S * .008 + i * i * S * .0007, x = ((i * .377 + Math.sin(t * .4 + i) * .012) % 1) * W; g.strokeStyle = css(mix(low, [255, 255, 255], .3), .35 * p.water); g.beginPath(); g.moveTo(x, yy); g.quadraticCurveTo(x + S * .04, yy - S * .008 * w * Math.sin(t * 2 + i), x + S * .09, yy); g.stroke(); }
  }
  const mist = (y, a) => { if (a < .02) return; const c = mix(low, [226, 228, 224], .3 + day * .4); for (let i = 0; i < 3; i++) { const X = ((i * .5 + t * (.006 + w * .02)) % 1.6 - .3) * W, R = W * .55; const q = g.createRadialGradient(X, 0, 0, X, 0, R); q.addColorStop(0, css(c, a * .8)); q.addColorStop(1, css(c, 0)); g.save(); g.translate(0, y); g.scale(1, .26); g.fillStyle = q; g.fillRect(X - R, -R, 2 * R, 2 * R); g.restore(); } g.fillStyle = css(c, a * .28); g.fillRect(0, 0, W, H); };
  mist(H * .7, p.fog * .8);
  // ---- the hill
  const wet = p.water * .06, hy = x => H * (.81 + wet - .13 * Math.exp(-(((x - .56) / .33) ** 2)) + .012 * Math.sin(x * 9));
  const near = shade(ground); land(hy, near);
  const gr = g.createLinearGradient(0, H * .68, 0, H); gr.addColorStop(0, css(mix(near, low, .3), .45)); gr.addColorStop(1, css(mix(near, C.night, .4), .5)); g.save(); g.beginPath(); g.moveTo(0, H); for (let i = 0; i <= 60; i++) g.lineTo(i / 60 * W, hy(i / 60)); g.lineTo(W, H); g.clip(); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  if (on.road) { const a = on.road.a, c = shade(mix([190, 168, 134], C.snow, p.cover * .7)); g.fillStyle = css(c, a * .85); g.beginPath(); g.moveTo(W * .5, H * 1.02); g.bezierCurveTo(W * .3, H * .9, W * .66, H * .86, W * .585, hy(.585)); g.lineTo(W * .605, hy(.605)); g.bezierCurveTo(W * .72, H * .87, W * .46, H * .9, W * .68, H * 1.02); g.fill(); }
  g.restore();

  const at = (x, fn, k = 1, a = 1, flip = 1) => { if (a <= .01) return; g.save(); g.translate(x * W, hy(x) + S * .006); g.scale(k * S * .01 * flip, k * S * .01); g.globalAlpha = Math.min(1, a * 1.2); fn(); g.restore(); };  // 1 unit = 1% of the picture
  const fill = c => { g.fillStyle = css(c); }, poly = (...q) => { g.beginPath(); for (let i = 0; i < q.length; i += 2) g.lineTo(q[i], q[i + 1]); g.closePath(); g.fill(); }, dot = (x, y, r, ry = r, a = 0) => { g.beginPath(); g.ellipse(x, y, r, ry, a, 0, 7); g.fill(); }, line = (lw, c, ...q) => { g.strokeStyle = css(c); g.lineWidth = lw; g.lineCap = g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < q.length; i += 2) g.lineTo(q[i], q[i + 1]); g.stroke(); };
  const lit = (x, y, ww, h) => { fill(mix(shade([70, 74, 82]), C.lamp, lamp)); g.fillRect(x, y, ww, h); if (lamp > .1 && L < .6) { const X = x + ww / 2, Y = y + h / 2, q = g.createRadialGradient(X, Y, 0, X, Y, 9); q.addColorStop(0, css(C.lamp, .4 * lamp)); q.addColorStop(1, css(C.lamp, 0)); g.fillStyle = q; g.fillRect(X - 9, Y - 9, 18, 18); } };
  const wall = tn => shade(mix(tints[tn] ?? C.wall, [142, 134, 116], p.decay * .55)), side = c => mix(c, C.night, .22), white = c => mix(c, shade(C.snow), clamp(p.cover * 1.2));

  // ---- buildings behind the trees
  if (on.castle) at(.74, () => { const c = shade(mix(tints.castle ?? [158, 154, 150], [120, 118, 104], p.decay * .5)); for (const [x, ww, h] of [[-16, 8, 26], [8, 8, 30], [-4, 9, 36]]) { fill(c); g.fillRect(x, -h, ww, h + 3); fill(side(c)); g.fillRect(x + ww * .62, -h, ww * .38, h + 3); fill(c); for (let i = 0; i < 3; i++) if (p.decay < .7 || i !== 1) g.fillRect(x + i * ww * .38, -h - 2, ww * .24, 2.2); lit(x + ww * .32, -h + 5, 1.6, 3); } fill(side(c)); g.fillRect(-9, -15, 18, 18); fill(c); g.fillRect(-9, -15, 13, 18); fill(shade(C.ink)); g.beginPath(); g.arc(-1, -5, 3, Math.PI, 0); g.lineTo(2, 3); g.lineTo(-4, 3); g.fill(); }, on.castle.size, on.castle.a);
  if (on.church) at(.8, () => { const c = wall('church'); fill(c); g.fillRect(-4, -11, 16, 13); fill(side(c)); g.fillRect(5, -11, 7, 13); fill(white(shade([96, 88, 92]))); poly(-5, -11, 4, -18, 13, -11); fill(c); g.fillRect(-9, -19, 7, 21); fill(white(shade([96, 88, 92]))); poly(-9.8, -19, -5.5, -31, -1.2, -19); line(.5, shade(C.ink), -5.5, -31, -5.5, -35); line(.5, shade(C.ink), -6.8, -33.6, -4.2, -33.6); lit(-6.4, -15, 1.8, 4); lit(-.5, -8, 2, 4); lit(4, -8, 2, 4); }, on.church.size, on.church.a);
  if (on.lighthouse) at(.88, () => { const c = shade(tints.lighthouse ?? [232, 226, 214]); fill(c); poly(-4, 2, -2.6, -29, 2.6, -29, 4, 2); fill(shade([172, 78, 66])); poly(-3.6, -8, -3.3, -14, 3.3, -14, 3.6, -8); poly(-3, -21, -2.8, -26, 2.8, -26, 3, -21); fill(mix(shade([90, 90, 96]), C.lamp, 1 - L * .7)); g.fillRect(-2, -33, 4, 4); fill(shade(C.ink)); poly(-3, -33, 0, -37, 3, -33); if (L < .5) { const a = Math.sin(t * .35) * .5; const q = g.createRadialGradient(0, -31, 0, 0, -31, 70); q.addColorStop(0, css(C.lamp, .5 * (1 - L))); q.addColorStop(1, css(C.lamp, 0)); g.fillStyle = q; poly(0, -31, -70, -31 + a * 18 - 6, -70, -31 + a * 18 + 6); } }, on.lighthouse.size, on.lighthouse.a);
  if (on.windmill) at(.36, () => { const c = wall('windmill'); fill(c); poly(-5, 2, -3, -20, 3, -20, 5, 2); fill(side(c)); poly(1, 2, .8, -20, 3, -20, 5, 2); fill(white(shade(C.roof))); poly(-3.8, -20, 0, -25, 3.8, -20); lit(-1.2, -12, 2, 2.6); g.translate(0, -20); g.rotate((s.spin ?? .4)); for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); line(.5, shade(C.bark), 0, 0, 0, -15); g.fillStyle = css(shade([226, 216, 194]), .9); g.fillRect(.3, -15, 3, 11); } }, on.windmill.size, on.windmill.a);
  // ---- trees
  if (on.tree) for (let i = on.tree.n - 1; i >= 0; i--) {
    const x = on.house || i ? [.37, .2, .87, .08, .96][i] : .52, k = [1, .78, .72, .6, .66][i] * on.tree.size;
    at(x, () => {
      const bark = white(shade(mix(C.bark, [92, 88, 84], p.decay * .4 + p.fear * .3))), leaves = [];
      const base = tints.leaf ?? null;
      const walk = (n, X, Y, ang, len, d) => {
        const a2 = ang + n.a * (1 + p.fear * 1.4) + sway(i * 2 + d * .5) * (.018 + d * .012), x2 = X + Math.sin(a2) * len * n.l, y2 = Y - Math.cos(a2) * len * n.l;
        g.strokeStyle = css(bark); g.lineWidth = Math.max(.12, 2.5 * .62 ** d); g.lineCap = 'round'; g.beginPath(); g.moveTo(X, Y); g.lineTo(x2, y2); g.stroke();
        if (d > 3) leaves.push([x2, y2, n]);
        for (const c of n.kids) walk(c, x2, y2, a2 + c.turn, len * (d ? .82 : .7), d + 1);
      };
      walk(TREE, 0, 1, 0, 9.5, 0);
      for (const [lx, ly, n] of leaves) { if (n.rank > p.leaf) continue; let c = base ? mix(base, C.ink, n.tone * .25) : mix(mix(C.leaf, C.lush, n.tone), mix(C.gold, C.rust, n.tone), p.autumn); if (!base && p.autumn < .5 && p.bloom > .6 && n.tone > .72) c = [226, 176, 186]; c = mix(c, C.dry, p.dry * .4); g.fillStyle = css(mix(shade(c), shade(C.snow), p.cover * .5), .72); g.beginPath(); g.arc(lx, ly, 1.25 * n.size, 0, 7); g.fill(); }
    }, k * 1.12, on.tree.a);
  }
  // ---- house
  if (on.house) at(.62, () => {
    const d = p.decay, c = wall('house'); g.rotate(-d * .035);
    const smoke = Math.max(p.smoke, lamp * p.cold * .8) * (1 - d);
    if (smoke > .05) for (let i = 0; i < 7; i++) { const u = (t * .12 + i / 7) % 1; g.fillStyle = css(mix(low, [235, 235, 232], .4), (1 - u) * .34 * smoke); g.beginPath(); g.arc(6.4 + u * u * 22 * w + Math.sin(u * 7 + i) * .7, -20 - u * 16 * (1.1 - w * .6), 1 + u * 3.2, 0, 7); g.fill(); }
    fill(shade([128, 96, 84])); g.fillRect(5, -19.5, 2.8, 8); fill(c); g.fillRect(-9, -11, 18, 13); fill(side(c)); g.fillRect(4.4, -11, 4.6, 13);
    const roof = white(shade(tints.roof ?? mix(C.roof, [104, 100, 88], d * .7))); fill(roof); poly(-10.6, -10.6, -5.5, -18.5, 5.8, -18.5, 10.6, -10.6); fill(mix(roof, C.night, .18)); poly(4.2, -10.6, 5.8, -18.5, 10.6, -10.6);
    if (d > .55) { fill(shade([52, 48, 46])); g.globalAlpha *= clamp((d - .55) * 4); poly(-4.6, -16.4, -1.8, -17.4, -.6, -14.6, -3.2, -13.2); poly(2.4, -13, 4, -14.2, 4.4, -12); g.globalAlpha = 1; }
    for (const x of [-7, 5.2]) { fill(shade([238, 232, 218])); g.fillRect(x - .4, -8.4, 3.6, 4.4); lit(x, -8, 2.8, 3.6); line(.28, shade([238, 232, 218]), x + 1.4, -8, x + 1.4, -4.4); line(.28, shade([238, 232, 218]), x, -6.2, x + 2.8, -6.2); if (d > .6) { line(.7, shade([112, 90, 72]), x - .7, -7.6, x + 3.4, -5); line(.7, shade([112, 90, 72]), x - .6, -4.8, x + 3.5, -7.2); } }
    fill(shade(tints.door ?? [92, 108, 104])); g.fillRect(-1.6, -7, 3.6, 9); fill(shade(C.lamp)); dot(1.3, -2.4, .28);
    if (p.grow > .75) { g.fillStyle = css(shade(C.lush), .85); for (let i = 0; i < 26; i++) { const u = i / 26; dot(-9 + Math.sin(i * 2.4) * 1.2 + u * 3, 1 - u * 15 * (p.grow - .5) * 2, .9); } }
  }, on.house.size, on.house.a);
  if (on.fence) at(.77, () => { const c = shade([214, 204, 184]); for (let i = -4; i < 6; i++) { if (p.decay > .6 && i % 3 === 0) continue; const X = i * 3.2, y = (hy(.77 + X * S * .01 / W) - hy(.77)) / (S * .01); g.save(); g.translate(X, y); g.rotate(p.decay * Math.sin(i * 3) * .3); fill(c); poly(-.5, 1, -.5, -4.6, 0, -5.3, .5, -4.6, .5, 1); g.restore(); if (i < 5) { const y2 = (hy(.77 + (X + 3.2) * S * .01 / W) - hy(.77)) / (S * .01); line(.4, c, X, y - 3.6, X + 3.2, y2 - 3.6); line(.4, c, X, y - 1.6, X + 3.2, y2 - 1.6); } } }, on.fence.size, on.fence.a);
  if (on.tent) at(.26, () => { const c = shade(tints.tent ?? [196, 150, 96]); if (L < .5) { const q = g.createRadialGradient(0, -3, 0, 0, -3, 13); q.addColorStop(0, css(C.lamp, .35)); q.addColorStop(1, css(C.lamp, 0)); g.fillStyle = q; g.fillRect(-13, -16, 26, 26); } fill(L < .5 ? mix(c, C.lamp, .4) : c); poly(-7, 1, 0, -10, 7, 1); fill(side(c)); poly(1.5, 1, 0, -10, 7, 1); fill(shade(C.ink)); poly(-2, 1, 0, -7, 1.5, 1); }, on.tent.size, on.tent.a);

  // ---- living things
  const slots = { person: [.49, .53, .45, .56, .41], child: [.515, .55, .47, .44, .58], cat: [.555, .585, .5, .69, .43], dog: [.465, .43, .4, .52, .35], horse: [.29, .22, .36, .15, .42], sheep: [.7, .76, .81, .66, .86], deer: [.18, .25, .12, .3, .08], scarecrow: [.24], ghost: [.44, .7, .3, .8, .15] };
  const each = (n, fn) => { const o = on[n]; if (o) slots[n].slice(0, o.n).forEach((x, i) => at(x, () => fn(i), o.size * (i % 2 ? .92 : 1), o.a, i % 2 ? -1 : 1)); };
  const person = (k, coat) => { g.scale(k, k); const c = shade(coat), skin = shade([190, 146, 116]), b = sway(1) * 1.5; line(.9, shade(C.ink), -.7, -3, -.8, 1); line(.9, shade(C.ink), .7, -3, .8, 1); fill(c); g.beginPath(); g.moveTo(-1.1, -8.6); g.lineTo(1.1, -8.6); g.quadraticCurveTo(2 + b * .5, -5, 2.2 + b, -2.4); g.lineTo(-2, -2.4); g.fill(); line(.8, side(c), 1, -8, 1.9, -5); fill(skin); dot(0, -10, 1.25); fill(shade([74, 54, 46])); g.beginPath(); g.arc(0, -10.2, 1.4, Math.PI * .95, Math.PI * 2.1); g.fill(); line(.7, shade([222, 206, 170]), -.9, -8.6, .9, -8.5); line(.6, shade([222, 206, 170]), .7, -8.5, 2.6 + b * 1.6, -8.3 + Math.sin(t * 4 * w) * w); };
  const beast = ({ c, len, h, legs, neck, head, ear, tail }) => { fill(c); for (const x of [-len, -len + 1.2, len - 1.4, len - .3]) line(legs, x === -len || x > len - .5 ? c : side(c), x, -h, x, 1); fill(c); dot(0, -h - .6, len + .9, h * .36); line(neck[2], c, len - .2, -h - 1, len + neck[0], -h - neck[1]); fill(c); dot(len + neck[0] + head * .5, -h - neck[1] + .3, head, head * .5, .35); poly(len + neck[0] - ear, -h - neck[1], len + neck[0] - ear * .4, -h - neck[1] - ear * 2.2, len + neck[0] + ear * .5, -h - neck[1]); line(legs * .8, c, -len - .6, -h - 1, -len - 1.6 - w, -h + tail); };
  each('deer', () => { const c = shade([150, 112, 80]); beast({ c, len: 2.8, h: 4.6, legs: .55, neck: [1.4, 3.6, 1.1], head: 1.1, ear: .6, tail: -.4 }); line(.35, shade([98, 78, 60]), 4.1, -8.6, 3.6, -11.6, 2.6, -12.8); line(.35, shade([98, 78, 60]), 3.7, -11, 4.8, -12.6); });
  each('horse', () => { const c = shade(tints.horse ?? [112, 80, 62]); beast({ c, len: 3.9, h: 5.4, legs: .85, neck: [1.9, 3.8, 2], head: 1.6, ear: .5, tail: 1.6 }); line(.8, shade(C.ink), 3.2, -7.6, 5, -9.8); });
  each('sheep', () => { const c = shade([236, 230, 216]); line(.5, shade(C.ink), -1.4, -2, -1.4, 1); line(.5, shade(C.ink), 1.4, -2, 1.4, 1); fill(c); for (const [x, y, r] of [[-1.6, -3, 1.5], [0, -3.5, 1.7], [1.6, -3, 1.5], [0, -2.4, 1.8]]) dot(x, y, r); fill(shade([66, 60, 60])); dot(3, -3.6, .95, .7, .4); });
  each('dog', () => beast({ c: shade(tints.dog ?? [128, 100, 76]), len: 1.9, h: 2.4, legs: .55, neck: [.7, 1.7, 1], head: .95, ear: .5, tail: -2.4 }));
  each('cat', () => { const c = shade(tints.cat ?? [62, 58, 62]); fill(c); dot(0, -1.2, 1.35, 2); dot(.2, -3.7, 1.05); poly(-.7, -4.2, -.6, -5.6, .1, -4.6); poly(.4, -4.6, 1, -5.6, 1.1, -4.1); g.strokeStyle = css(c); g.lineWidth = .6; g.beginPath(); g.moveTo(-1, .4); g.quadraticCurveTo(-3.4, .6, -3.1 + Math.sin(t) * .3, -1.8); g.stroke(); });
  each('person', i => person(1, tints.person ?? [[74, 92, 110], [132, 84, 74], [96, 104, 78], [110, 92, 120], [150, 120, 80]][i]));
  each('child', i => person(.68, tints.child ?? [[186, 92, 72], [92, 128, 142], [200, 160, 84], [130, 104, 140], [110, 134, 96]][i]));
  each('scarecrow', () => { line(.6, shade(C.bark), 0, 1, 0, -10); line(.6, shade(C.bark), -4.4, -7.4, 4.4, -7.4); fill(shade([140, 96, 72])); poly(-3.6, -8, 3.6, -8, 3.6, -6.6, 1.6, -6.4, 1.9, -2.6, -1.9, -2.6, -1.6, -6.4, -3.6, -6.6); fill(shade([222, 196, 144])); dot(0, -9.6, 1.4); fill(shade([88, 74, 58])); poly(-2.3, -10.4, 2.3, -10.4, 1, -10.8, .4, -13, -1, -10.8); });
  each('ghost', i => { g.translate(0, -2 + Math.sin(t * .9 + i) * .7); g.globalAlpha *= .72; fill([232, 236, 234]); g.beginPath(); g.moveTo(-2.4, 0); g.quadraticCurveTo(-2.8, -9, 0, -9.4); g.quadraticCurveTo(2.8, -9, 2.4, 0); g.quadraticCurveTo(1.6, -1.6, .8, 0); g.quadraticCurveTo(0, -1.6, -.8, 0); g.quadraticCurveTo(-1.6, -1.6, -2.4, 0); g.fill(); fill([60, 64, 74]); dot(-.7, -6.6, .32, .5); dot(.8, -6.6, .32, .5); });
  if (on.fire) at(.44, () => { const q = g.createRadialGradient(0, -2, 0, 0, -2, 22 * on.fire.size); q.addColorStop(0, `rgba(255,170,80,${.5 - L * .25})`); q.addColorStop(1, 'rgba(255,150,60,0)'); g.fillStyle = q; g.fillRect(-40, -40, 80, 60); line(.9, shade(C.bark), -2.2, .6, 2, -.4); line(.9, shade(C.bark), 2.2, .6, -2, -.4); for (const [c, k] of [[[214, 104, 52], 1], [[240, 168, 76], .66], [[255, 226, 150], .34]]) { fill(c); const f = Math.sin(t * 5 + k * 9) * .4, b = w * 2.4; g.beginPath(); g.moveTo(-2 * k, 0); g.quadraticCurveTo(-2.4 * k, -3 * k, (f + b) * k, -7 * k); g.quadraticCurveTo(2.6 * k, -3 * k, 2 * k, 0); g.fill(); } }, on.fire.size, on.fire.a);
  // ---- on the water and in the air
  if (on.boat) for (let i = 0; i < Math.min(3, on.boat.n); i++) { g.save(); g.translate(W * [.12, .88, .24][i], H * [.775, .765, .75][i] + Math.sin(t * (.8 + w) + i) * S * .004 * (1 + w * 4)); g.rotate(Math.sin(t * (.7 + w) + i) * .03 * (1 + w * 5)); const k = S * .01 * on.boat.size * (1 - i * .2); g.scale(k, k); g.globalAlpha = on.boat.a; line(.4, shade(C.bark), 0, 0, 0, -13); fill(shade([238, 230, 212])); g.beginPath(); g.moveTo(.5, -12.6); g.quadraticCurveTo(5 + w * 3, -7, 6, -1.8); g.lineTo(.5, -1.8); g.fill(); poly(-.6, -10, -.6, -1.8, -4, -1.8); fill(shade(tints.boat ?? [134, 84, 66])); g.beginPath(); g.moveTo(-6, -1); g.lineTo(7, -1); g.quadraticCurveTo(5, 2.6, 3, 2.6); g.lineTo(-3.4, 2.6); g.quadraticCurveTo(-5.4, 2, -6, -1); g.fill(); g.restore(); }
  const fly = (n, spots, fn) => { const o = on[n]; if (o) spots.slice(0, o.n).forEach(([x, y], i) => { g.save(); g.translate(W * x + Math.sin(t * .5 + i * 2) * S * .012 * (1 + w * 2), H * y + Math.cos(t * .7 + i) * S * .008); g.scale(S * .01 * o.size, S * .01 * o.size); g.globalAlpha = o.a; fn(i); g.restore(); }); };
  fly('balloon', [[.4, .28], [.74, .2], [.58, .16], [.12, .34], [.88, .36]], i => { const c = shade(tints.balloon ?? [[190, 92, 76], [200, 160, 88], [98, 132, 150], [140, 110, 146], [122, 144, 98]][i]); g.rotate(w * .14); fill(c); g.beginPath(); g.moveTo(-1.4, 7); g.bezierCurveTo(-9, 0, -6, -8, 0, -8); g.bezierCurveTo(6, -8, 9, 0, 1.4, 7); g.fill(); fill(mix(c, [255, 255, 255], .28)); g.beginPath(); g.moveTo(-.5, 7); g.bezierCurveTo(-3.4, 0, -2.4, -8, 0, -8); g.bezierCurveTo(2.4, -8, 3.4, 0, .5, 7); g.fill(); line(.2, shade(C.ink), -1.3, 7, -1, 10); line(.2, shade(C.ink), 1.3, 7, 1, 10); fill(shade([140, 104, 74])); g.fillRect(-1.2, 10, 2.4, 1.9); });
  fly('kite', [[.72, .3], [.82, .22], [.62, .2], [.9, .32], [.55, .3]], i => { const c = shade(tints.kite ?? [[196, 88, 72], [86, 126, 146], [206, 164, 84], [128, 104, 142], [116, 140, 96]][i]); g.rotate(.3 + sway(i) * .25); g.strokeStyle = css(shade([90, 90, 90]), .6); g.lineWidth = .14; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-8, 18, -16, 30); g.stroke(); fill(c); poly(0, -4.4, 3, 0, 0, 5.4, -3, 0); fill(mix(c, [255, 255, 255], .3)); poly(0, -4.4, 3, 0, 0, 0); g.strokeStyle = css(c); g.lineWidth = .35; g.beginPath(); g.moveTo(0, 5.4); for (let j = 1; j < 8; j++) g.lineTo(Math.sin(t * 3 * (w + .2) + j) * (1 + w), 5.4 + j * 1.2); g.stroke(); });
  fly('bird', [[.46, .3], [.53, .25], [.58, .33], [.66, .27], [.4, .22]], i => { const f = Math.sin(t * 4 + i * 1.7) * 1.1, c = shade(tints.bird ?? C.ink); g.strokeStyle = css(c); g.lineWidth = .55; g.lineCap = 'round'; g.beginPath(); g.moveTo(-3, -f - .6); g.quadraticCurveTo(-1.4, -1.5 - f * .2, 0, 0); g.quadraticCurveTo(1.4, -1.5 - f * .2, 3, -f - .6); g.stroke(); });
  // ---- grass and flowers in front
  for (const [x, y, k, tone] of tufts) {
    const Y = hy(x) + (H - hy(x)) * y * y * 1.05 + S * .01, z = .5 + (Y / H - .7) * 3, h = S * .028 * k * z * (.25 + p.grow) * (1 - p.cover * .65); if (h < 1) continue;
    const b = sway(x * 9) * h * .9; g.strokeStyle = css(mix(near, tone > .5 ? low : C.night, .22), .75); g.lineWidth = Math.max(.7, S * .0022 * z); g.lineCap = 'round';
    for (const d of [-.35, 0, .4]) { g.beginPath(); g.moveTo(x * W + d * h * .3, Y); g.quadraticCurveTo(x * W + d * h * .5, Y - h * .6, x * W + d * h + b, Y - h * (1 - Math.abs(d) * .4)); g.stroke(); }
    if (tone < p.bloom * .6) { const c = tints.flower ?? [[206, 104, 92], [226, 190, 98], [236, 230, 218], [158, 126, 170]][Math.floor(k * 40) % 4]; g.fillStyle = css(shade(c)); for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(x * W + b + Math.cos(i * 1.257) * S * .0042 * z, Y - h + Math.sin(i * 1.257) * S * .0042 * z, S * .0036 * z, 0, 7); g.fill(); } }
  }
  mist(H * .84, p.fog);
  // ---- falling and blowing
  if (p.rain > .02) { g.strokeStyle = css(mix(low, [225, 232, 238], .6), .2 + p.rain * .24); g.lineWidth = Math.max(.7, S * .0017); g.beginPath(); const sl = .06 + w * .5; for (const [x, y, k] of drops.slice(0, p.rain * 520)) { const u = (y + t * (1 + p.rain * .7) * k) % 1.1 - .05, len = S * (.022 + p.rain * .035) * k, X = ((x + u * sl) % 1.15 - .05) * W; g.moveTo(X, u * H); g.lineTo(X + len * sl, u * H + len); } g.stroke(); }
  if (p.snow > .02) { g.fillStyle = css(mix([255, 255, 255], low, .1), .86); for (const [x, y, k] of drops.slice(0, p.snow * 440)) { const u = (y + t * (.06 + w * .16) * k) % 1.06 - .03, X = ((x + t * w * .22 * k + Math.sin(t * .8 + y * 20) * .008) % 1.06 - .03) * W; g.beginPath(); g.arc(X, u * H, S * .0034 * k, 0, 7); g.fill(); } }
  const loose = clamp((w - .42) * 2.4) * clamp(p.leaf * 2) * (on.tree?.a ?? 0) * (1 - p.cover); if (loose > .05) for (const [x, y, k] of blown.slice(0, loose * 26)) { const u = (x + t * (.1 + w * .22) * (.6 + k)) % 1.1 - .05; g.fillStyle = css(shade(mix(tints.leaf ?? C.leaf, mix(C.gold, C.rust, k), tints.leaf ? 0 : p.autumn)), .85); g.save(); g.translate(u * W, H * (.4 + y * .4 + Math.sin(t * 2 + k * 9) * .03)); g.rotate(t * 3 + k * 6); g.beginPath(); g.ellipse(0, 0, S * .007, S * .0035, 0, 0, 7); g.fill(); g.restore(); }
  // ---- the edges close in when it is frightening
  const v = p.fear * .55 + (1 - L) * .16 + (1 - p.joy) * .08, q = g.createRadialGradient(W / 2, H * .5, S * .35, W / 2, H * .5, Math.hypot(W, H) * .62); q.addColorStop(0, 'rgba(16,18,24,0)'); q.addColorStop(1, `rgba(16,18,24,${v})`); g.fillStyle = q; g.fillRect(0, 0, W, H);
  g.save(); g.globalAlpha = .045; g.fillStyle = paper(g); g.fillRect(0, 0, W, H); g.restore();
}
let grain;
function paper(g) {
  if (!grain) { const c = document.createElement('canvas'); c.width = c.height = 160; const x = c.getContext('2d'), d = x.createImageData(160, 160), r = rng(9); for (let i = 0; i < d.data.length; i += 4) { const v = r() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); grain = c; }
  return g.createPattern(grain, 'repeat');
}
/** One still picture on a canvas of its own size. */
export function picture(canvas, scene, w, h) {
  const k = Math.min(2, devicePixelRatio || 1); canvas.width = w * k; canvas.height = h * k;
  const g = canvas.getContext('2d'); g.scale(k, k); const s = still(scene); draw(g, w, h, s, 0);
}
