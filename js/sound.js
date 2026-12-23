// Wind and rain made from filtered noise. Off until asked for.
let ctx, wind, rain, filter;
export const soundOn = () => !!ctx && ctx.state === 'running';
export async function toggleSound() {
  if (ctx) { await (ctx.state === 'running' ? ctx.suspend() : ctx.resume()); return soundOn(); }
  ctx = new (window.AudioContext ?? window.webkitAudioContext)();
  const buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const make = (type, f, q) => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = buf; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(ctx.destination); s.start(0, Math.random() * 3); return [g, b]; };
  [wind, filter] = make('bandpass', 260, 1.4); [rain] = make('highpass', 1800, .3);
  await ctx.resume(); return soundOn();
}
export function hear(p, t) {
  if (!soundOn()) return;
  const now = ctx.currentTime, swell = .75 + .25 * Math.sin(t / 1700) * Math.sin(t / 830);
  wind.gain.setTargetAtTime(Math.max(0, p.wind - .1) * .5 * swell, now, .3); filter.frequency.setTargetAtTime(190 + p.wind * 420 * swell, now, .4);
  rain.gain.setTargetAtTime(p.rain * .07, now, .4);
}
export const hush = () => { if (ctx?.state === 'running') ctx.suspend(); };
