// What each word does to the painting.
// A scale is a row of related words from weakest to strongest: "word | meaning | effects".
// Effects are targets from 0 to 1 for the settings in BASE, or +thing to put something on the hill.
export const BASE = { light: .8, glow: .08, cloud: .2, storm: 0, rain: 0, snow: 0, cover: 0, wind: .16, fog: .05, leaf: .85, autumn: 0, decay: 0, lamp: -1, bloom: .05, fear: 0, joy: .3, water: 0, dry: 0, grow: .35, cold: 0, smoke: 0 };

const SCALES = {
  wind: `still|not moving at all|wind=0
    breath|the lightest movement of air|wind=.12
    breeze|a light, pleasant wind|wind=.34
    wind|moving air|wind=.52
    gust|a sudden strong rush of wind|wind=.66
    gale|a very strong wind|wind=.86 cloud=.6
    hurricane|a violent storm with enormous winds|wind=1 cloud=1 rain=.8 storm=.7 light=.32`,
  rain: `damp|slightly wet|fog=.25 rain=.06 cloud=.6 light=.6
    drizzle|very light rain in tiny drops|rain=.24 cloud=.7 light=.6
    shower|a short fall of rain|rain=.42 cloud=.65 light=.62
    rain|water falling in drops from clouds|rain=.6 cloud=.8 light=.55
    downpour|a sudden heavy fall of rain|rain=.84 cloud=.95 light=.45
    deluge|an overwhelming flood of rain|rain=1 cloud=1 light=.38 water=.8`,
  snow: `frost|a thin layer of ice crystals|cover=.3 cold=.7 leaf=.3
    flurry|a brief, light fall of snow|snow=.3 cover=.3 cold=.7 cloud=.6 leaf=.2
    snow|frozen flakes falling from the sky|snow=.55 cover=.85 cold=.8 cloud=.7 leaf=.05
    snowstorm|heavy snow with strong wind|snow=.85 cover=1 cold=.9 cloud=1 wind=.7 leaf=0 light=.55
    blizzard|a blinding snowstorm with violent wind|snow=1 cover=1 cold=1 cloud=1 wind=.95 fog=.6 leaf=0 light=.5`,
  light: `pitch-black|completely without light|light=0 glow=0 cloud=.9
    dark|with little or no light|light=.1 glow=0
    dim|not bright; hard to see in|light=.32 glow=0
    pale|light in color and weak|light=.68 glow=0 joy=.1
    bright|giving out a lot of light|light=.9 cloud=.12 fog=0
    radiant|sending out light; glowing with joy|light=1 glow=.35 cloud=.05 fog=0 joy=.8
    blinding|so bright you cannot look|light=1.15 glow=.1 cloud=0 fog=0`,
  time: `midnight|twelve o’clock at night|light=0 glow=0
    night|the dark hours between sunset and sunrise|light=.07 glow=0
    twilight|the soft light just after sunset|light=.22 glow=.35
    dusk|the time when day is turning to night|light=.32 glow=.65
    sunset|when the sun goes down|light=.46 glow=1
    afternoon|between noon and evening|light=.82 glow=.2
    noon|twelve o’clock in the day|light=1 glow=0
    morning|the early part of the day|light=.78 glow=.25
    dawn|the first light of day|light=.42 glow=.75 fog=.2`,
  fog: `clear|free from cloud, mist or rain|fog=0 cloud=.03 rain=0
    haze|a thin blur in warm air|fog=.25 glow=.3
    mist|a thin cloud of water near the ground|fog=.48 cloud=.45
    fog|a thick cloud near the ground|fog=.78 cloud=.6 light=.6
    murk|thick, gloomy darkness|fog=.9 cloud=.9 light=.25 fear=.3`,
  cloud: `cloudless|without a single cloud|cloud=0 rain=0
    cloudy|partly covered with clouds|cloud=.55
    overcast|completely covered with gray cloud|cloud=.88 light=.6 glow=0
    leaden|heavy, dull and gray like lead|cloud=1 light=.45 glow=0 joy=0`,
  storm: `rumble|a long, low sound like far-off thunder|storm=.25 cloud=.75 light=.45
    storm|violent weather with wind and rain|storm=.55 rain=.7 wind=.72 cloud=.95 light=.35 glow=0
    thunderstorm|a storm with thunder and lightning|storm=.85 rain=.8 wind=.7 cloud=1 light=.28 glow=0
    tempest|a violent, terrible storm|storm=1 rain=1 wind=1 cloud=1 light=.2 glow=0`,
  sorrow: `somber|dark, serious and sad|joy=.05 light=.5 cloud=.65 glow=0
    gloomy|dark in a way that lowers your spirits|joy=0 light=.4 cloud=.8 glow=0
    dreary|dull, gray and depressing|joy=0 light=.48 cloud=.9 rain=.16 glow=0 grow=.2
    bleak|cold, bare and without hope|joy=0 light=.5 cloud=.8 leaf=.05 cold=.5 wind=.5 bloom=0 grow=.1
    desolate|empty, lonely and abandoned|joy=0 light=.42 cloud=.75 leaf=0 decay=.7 bloom=0 grow=.08 dry=.4`,
  joy: `pleasant|nice; enjoyable|joy=.5 cloud=.15 light=.85
    cheerful|happy and bright|joy=.72 bloom=.45 cloud=.1 light=.92 glow=.2
    merry|full of fun and laughter|joy=.82 bloom=.6 light=.92 glow=.25 +bird*2
    glorious|splendid; beautiful in a way that amazes|joy=1 bloom=.8 light=.96 glow=.45 cloud=.08`,
  peace: `restless|unable to be still|wind=.55 cloud=.5
    quiet|with little or no noise|wind=.08 storm=0
    calm|peaceful and still|wind=.05 storm=0 rain=0 fear=0
    peaceful|quiet and free from trouble|wind=.06 storm=0 fear=0 joy=.55
    serene|perfectly calm and untroubled|wind=.02 storm=0 fear=0 joy=.65 cloud=.08 fog=.12`,
  temperature: `freezing|cold enough to turn water to ice|cold=1 cover=.35 leaf=.15
    chilly|uncomfortably cool|cold=.5
    mild|neither hot nor cold|cold=0 joy=.45 dry=0
    warm|comfortably hot|cold=0 glow=.35 joy=.55
    hot|very high in temperature|cold=0 light=1 dry=.45 cloud=.03
    scorching|hot enough to burn|cold=0 light=1.1 glow=.4 dry=1 cloud=0 leaf=.3 bloom=0 fog=.12`,
  ruin: `new|just made; never used|decay=0
    worn|damaged by long use|decay=.25
    shabby|in poor condition from lack of care|decay=.45
    neglected|not looked after|decay=.62 grow=.85
    derelict|abandoned and falling apart|decay=.85 grow=.9 lamp=0
    ruined|destroyed; broken beyond use|decay=1 lamp=0`,
  growth: `barren|with nothing growing|leaf=0 grow=0 bloom=0 dry=.6
    bare|without covering or leaves|leaf=0 grow=.1 bloom=0
    green|covered in living plants|leaf=.9 grow=.6 autumn=0 dry=0
    lush|growing thickly and richly|leaf=1 grow=.85 bloom=.35 autumn=0 dry=0
    overgrown|covered with plants that have grown wild|leaf=1 grow=1 bloom=.3 decay=.45`,
  fear: `uneasy|slightly worried or uncomfortable|fear=.3
    eerie|strange in a quietly frightening way|fear=.6 fog=.5 light=.25 glow=0 wind=.05
    sinister|seeming evil or dangerous|fear=.85 light=.2 glow=0 cloud=.85
    nightmarish|as terrifying as a bad dream|fear=1 light=.12 glow=0 cloud=1 leaf=0 storm=.4 wind=.6`,
  season: `spring|the season when plants begin to grow|leaf=.75 bloom=.75 grow=.55 autumn=0 cover=0 cold=0
    summer|the warmest season|leaf=1 bloom=.4 grow=.7 autumn=0 cover=0 light=.95 cold=0
    autumn|the season when leaves turn and fall|autumn=1 leaf=.6 bloom=0 glow=.3 cover=0
    winter|the coldest season|leaf=0 cover=.6 cold=.85 bloom=0 grow=.1`,
  height: `tiny|extremely small|size=.45
    small|little|size=.72
    large|big|size=1.3
    enormous|extremely large|size=1.65
    colossal|so big it is hard to believe|size=2`,
};

// Words that act like another word. "= x" copies a word on a scale.
const ALIKE = {
  still: 'motionless windless', breath: 'whisper', breeze: 'breezy draft', wind: 'windy blow blustery windswept', gust: 'gusty squall squally', gale: 'howl howling roar roaring rage raging furious fury fierce angry violent', hurricane: 'typhoon cyclone tornado',
  damp: 'wet moist dampness', drizzle: 'drizzly sprinkle spatter', rain: 'rainy raindrop rainfall', downpour: 'pour pelting torrential cloudburst torrent', deluge: 'flood', storm: 'stormy rainstorm', thunderstorm: 'thunder lightning thunderous', tempest: 'tempestuous', rumble: 'grumble',
  frost: 'frosty icy ice hoarfrost', snow: 'snowy snowfall snowflake snowing', blizzard: 'whiteout',
  'pitch-black': 'blackness inky', dark: 'darkness unlit', dim: 'shadowy shadow shade faint murky dusky', pale: 'faded washed-out', bright: 'sunny sunlit sunshine sunlight brilliant shine shining daylight', radiant: 'glow glowing gleaming luminous golden', blinding: 'dazzling dazzle glare',
  night: 'nighttime moonlit moonlight starlit starlight starry nightfall', twilight: 'gloaming crepuscular', dusk: 'evening', sunset: 'sundown', noon: 'midday', morning: 'day', dawn: 'daybreak sunrise',
  haze: 'hazy', mist: 'misty', fog: 'foggy smog', murk: 'murkiness', cloudy: 'cloud', overcast: 'sunless', leaden: 'oppressive oppressively', clear: 'crisp',
  somber: 'sombre sad mournful solemn melancholy sorrowful grave', gloomy: 'gloom dismal glum', dreary: 'drab dull', bleak: 'hopeless grim forbidding cheerless', desolate: 'forsaken forlorn wasteland desolation',
  pleasant: 'nice lovely', cheerful: 'happy cheery joyful joy gay', merry: 'jolly jubilant festive', glorious: 'magnificent splendid beautiful',
  quiet: 'silent hushed silence hush soundless', peaceful: 'peace tranquil gentle', serene: 'placid', restless: 'wild wildly',
  freezing: 'frigid frozen bitter arctic', chilly: 'cold cool chill', warm: 'cozy balmy', scorching: 'blazing sweltering parched arid sun-baked drought',
  worn: 'old aged weathered ancient', shabby: 'tattered ramshackle scruffy rickety', neglected: 'deserted abandoned lonely decayed decay', derelict: 'dilapidated crumbling tumbledown', ruined: 'ruin ruins destroyed shattered wrecked',
  bare: 'leafless naked stripped', green: 'grassy leafy verdant', lush: 'flourishing blossoming', overgrown: 'tangled weedy',
  uneasy: 'nervous strange odd', eerie: 'spooky creepy haunted ghostly weird uncanny', sinister: 'menacing evil threatening ominous dreadful scary', nightmarish: 'terrifying horrifying hellish monstrous',
  spring: 'springtime', summer: 'summery summertime', autumn: 'autumnal', winter: 'wintry wintertime', tiny: 'minute miniature', small: 'little', large: 'big great tall huge', enormous: 'giant massive immense vast', colossal: 'gigantic mountainous towering',
};

// Things that appear on the hill: thing | words | extra effects
const THINGS = `house|house cottage cabin home hut farmhouse building mansion
  tree|tree oak elm beech willow maple wood forest orchard
  castle|castle fortress palace tower
  church|church chapel steeple
  lighthouse|lighthouse beacon
  windmill|windmill mill
  tent|tent camp
  person|person man woman traveler traveller stranger figure farmer king queen witch mother father sister brother wanderer he she
  child|child girl boy kid
  cat|cat kitten
  dog|dog puppy wolf fox
  horse|horse pony horseback
  sheep|sheep lamb flock
  deer|deer stag elk
  bird|bird crow raven swallow gull
  boat|boat ship sailboat|water=1
  kite|kite
  balloon|balloon
  fence|fence gate
  road|road path lane trail
  scarecrow|scarecrow
  ghost|ghost spirit phantom specter
  fire|fire campfire bonfire flame
  mountain|mountain peak cliff
  rainbow|rainbow
  moon|moon|light=.1 glow=0
  star|star|light=.05 glow=0 cloud=.05
  flower|flower blossom rose daisy tulip bloom poppy|bloom=1
  lake|lake river sea ocean pond stream|water=1
  smoke|smoke chimney|smoke=1
  leaf|leaf foliage`;

const parse = s => { const p = {}, things = []; for (const x of (s ?? '').trim().split(/\s+/).filter(Boolean)) if (x[0] === '+') { const [t, n] = x.slice(1).split('*'); things.push([t, +(n ?? 1)]); } else { const [k, v] = x.split('='); p[k] = +v; } return { p, things }; };
export const WORDS = new Map();   // word -> { word, scale?, step?, meaning?, p, things, thing? }
export const scales = {};
for (const [name, text] of Object.entries(SCALES)) scales[name] = text.split('\n').map((line, step) => {
  const [word, meaning, fx] = line.trim().split('|');
  const w = { word, meaning, scale: name, step, ...parse(fx) };
  WORDS.set(word, w); return w;
});
for (const [like, words] of Object.entries(ALIKE)) for (const w of words.split(' ')) { if (!WORDS.has(like)) throw new Error(like); if (!WORDS.has(w)) WORDS.set(w, { ...WORDS.get(like), word: w, like, meaning: null }); }
for (const line of THINGS.split('\n')) { const [thing, words, fx] = line.trim().split('|'); for (const w of words.split(' ')) WORDS.set(w, { word: w, thing, ...parse(fx) }); }

export const COLORS = { red: '#b8483a', scarlet: '#c0392b', crimson: '#96283a', orange: '#d0803c', yellow: '#dcb44e', gold: '#cfa03c', green: '#6b8a5a', blue: '#5b82a6', purple: '#7d6393', violet: '#83689f', pink: '#d490a0', white: '#ecebe4', black: '#2c2d33', gray: '#85888c', grey: '#85888c', brown: '#7b5c42', silver: '#b4bac0', turquoise: '#5aa3a0' };
const TINTABLE = new Set(['house', 'castle', 'church', 'lighthouse', 'windmill', 'tent', 'person', 'child', 'cat', 'dog', 'horse', 'bird', 'boat', 'kite', 'balloon', 'leaf', 'tree', 'flower', 'moon']);
const COUNT = { two: 2, both: 2, three: 3, four: 4, five: 5, several: 4, some: 3, many: 5, few: 3, dozen: 5, dozens: 5, hundreds: 5 };
const CALM = { rain: 0, snow: 0, wind: .05, cloud: .06, fog: 0, storm: 0, cover: 0, light: .8, fear: 0, joy: .4, glow: .08, cold: 0, dry: 0, decay: 0, leaf: .85, water: 0, bloom: 0, smoke: 0, autumn: 0, grow: .35, lamp: -1 };
const WEATHER = new Set(['wind', 'rain', 'snow', 'fog', 'storm']);
const isWeather = c => c && (WEATHER.has(c.scale) || c.scale === 'cloud');
const STOPS = new Set('stopped stops ended ends ceased ceases faded fades vanished disappeared cleared melted melts lifted passed gone swept'.split(' '));
const NO = /^(no|not|never|without|nor|neither|.*n't)$/;
const SKIP = new Set('a an the and or but of to in on at by for from with as is was were are be been being it its they them that this these those there here had has have do did does so very too then than when while where who what which would could will can i you we my your his her our their into over under up down out off about again just only all every any more most much through across between'.split(' '));

export const tokens = text => [...text.matchAll(/[A-Za-z]+(?:[’'-][A-Za-z]+)*/g)].map(m => ({ raw: m[0], w: m[0].toLowerCase().replace(/’/g, "'"), start: m.index, end: m.index + m[0].length }));

/** Read a piece of writing as a painting. find(word) -> bases; meaning(word) -> definition text, for words not listed here. */
export async function understand(text, { bases, define }) {
  const ts = tokens(text);
  const concept = async t => {
    if (SKIP.has(t.w) && !WORDS.has(t.w)) return null;
    for (const b of [t.w, ...bases(t.w), ...(t.w.includes('-') ? t.w.split('-').reverse() : [])]) if (WORDS.has(b)) return WORDS.get(b);
    if (SKIP.has(t.w) || COLORS[t.w] || COUNT[t.w] || t.w.length < 4) return null;
    // Not on the list: read its definition and paint what that says.
    const d = await define(t.w); if (!d) return null;
    const heard = [];
    for (const x of tokens(d.def)) { if (SKIP.has(x.w)) continue; const b = [x.w, ...bases(x.w)].find(b => WORDS.has(b)); const c = b && WORDS.get(b); if (c && c.scale && c.scale !== 'height' && !heard.includes(c)) heard.push(c); if (heard.length === 2) break; }
    if (!heard.length) return null;
    return { word: d.word, meaning: d.def, heard: heard.map(h => h.word), p: Object.assign({}, ...heard.map(h => h.p)), things: [], soft: true };
  };
  for (const t of ts) t.c = await concept(t);
  const p = { ...BASE }, things = {}, tints = {}, sizes = {};
  const gapHas = (a, b, re) => re.test(text.slice(a.end, b.start));
  const nounNear = (i, ok) => {  // the noun an adjective belongs to: "a red house", "the house was red"
    for (let j = i + 1; j < Math.min(ts.length, i + 4); j++) { if (gapHas(ts[i], ts[j], /[.;!?]/)) break; if (/^(window|windows|sky|door|roof|grass|hill)$/.test(ts[j].w) || ts[j].c?.thing) return ok(ts[j]) ? ts[j] : null; }
    for (let j = i - 1; j >= Math.max(0, i - 5); j--) { if (gapHas(ts[j], ts[i], /[.;!?]/)) break; if ((/^(window|windows|sky|door|roof)$/.test(ts[j].w) || ts[j].c?.thing) && ts.slice(j + 1, i).some(x => /^(is|was|are|were|grew|looked|turned|became|stood|went)$/.test(x.w))) return ok(ts[j]) ? ts[j] : null; }
    return null;
  };
  const apply = (fx, k = 1) => { for (const [n, v] of Object.entries(fx)) if (n in p) p[n] = n === 'lamp' || p[n] < 0 ? v : p[n] + (v - p[n]) * k; };
  ts.forEach((t, i) => {
    const c = t.c;
    if (COLORS[t.w]) {
      const n = nounNear(i, x => x.w === 'sky' || /door|roof/.test(x.w) || TINTABLE.has(x.c?.thing));
      if (n) { tints[n.w === 'sky' ? 'sky' : /door|roof/.test(n.w) ? n.w : n.c.thing === 'tree' ? 'leaf' : n.c.thing] = COLORS[t.w]; t.hit = true; if (n.c?.thing === 'leaf') return; if (t.w !== 'green') return; }
      if (t.w !== 'green') return;
    }
    if (STOPS.has(t.w) && (t.w !== 'swept' || ts[i + 1]?.w === 'away')) {
      let j = i - 1, any = false;
      for (; j >= 0 && !gapHas(ts[j], ts[i], /[.;!?]/); j--) {
        const x = ts[j];
        if (isWeather(x.c) && !/(ed|ing|blew)$/.test(x.w)) { const zero = {}; for (const k of Object.keys(x.c.p)) if (!(k === 'cover' && t.w !== 'melted' && t.w !== 'melts')) zero[k] = CALM[k]; if (x.c.scale === 'snow' && !/melt/.test(t.w)) { delete zero.leaf; delete zero.cold; } apply(zero); any = true; }
        else if (!SKIP.has(x.w) && !COLORS[x.w] && !/^(itself|finally|suddenly|slowly|already)$/.test(x.w) && any) break;
        else if (!SKIP.has(x.w) && x.c && !any && !x.c.scale) break;
      }
      if (any) t.hit = true; return;
    }
    if (!c) return;
    // "still" meaning "even now" is not about the wind
    if (t.w === 'still' && ts[i + 1] && !gapHas(t, ts[i + 1], /[.,;!?]/) && !/^(a|the|was|were|is|grew|stood|so|very|cold|and)$/.test(ts[i - 1]?.w ?? 'the')) return;
    const denied = [1, 2, 3].some(k => ts[i - k] && NO.test(ts[i - k].w) && !gapHas(ts[i - k], t, /[.,;!?]/));
    if (denied) { if (c.thing) delete things[c.thing]; const zero = {}; for (const k of Object.keys(c.p)) if (k in CALM) zero[k] = CALM[k]; apply(zero); t.hit = true; return; }
    if (c.scale === 'height') { const n = nounNear(i, x => x.c?.thing); if (n) { sizes[n.c.thing] = c.p.size; t.hit = true; } return; }
    if (['light', 'time', 'temperature'].includes(c.scale)) {
      const n = nounNear(i, x => /^window/.test(x.w));
      if (n) { p.lamp = c.p.light < .4 || c.scale === 'temperature' && c.p.cold ? 0 : 1; t.hit = true; return; }
    }
    // Rain at midnight must not bring back the daylight: only words about light can raise it.
    const fx = { ...c.p };
    if (fx.light > p.light && !['light', 'time', 'temperature'].includes(c.scale) && !(c.soft && fx.light > .85) && p.light < .5) { delete fx.light; delete fx.glow; }
    else if (['rain', 'snow', 'fog', 'cloud', 'storm', 'wind', 'sorrow', 'fear'].includes(c.scale) && fx.light > p.light) delete fx.light;
    apply(fx, c.soft ? .8 : 1);
    for (const [n, k] of c.things) things[n] = Math.max(things[n] ?? 0, k);
    if (c.thing && !['lake', 'smoke', 'leaf', 'flower', 'star'].includes(c.thing)) {
      let n = 1;
      for (let j = i - 1; j >= Math.max(0, i - 3); j--) if (COUNT[ts[j].w]) n = COUNT[ts[j].w];
      if (n === 1 && (/^(wood|forest|orchard|flock)$/.test(c.word) || (/s$/.test(t.w) && !/s$/.test(c.word)))) n = /forest|wood/.test(c.word) ? 5 : 3;
      things[c.thing] = Math.min(5, Math.max(things[c.thing] ?? 0, n));
    }
    if (c.scale === 'ruin' && c.p.decay > .2 && !things.house && !things.tree) things.house = 1;
    if (/^(barren|bare|lush|desolate|bleak|autumn)$/.test(c.like ?? c.word) && !things.tree) things.tree = 1;
    t.hit = true;
  });
  return { p, things, tints, sizes, tokens: ts };
}
