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
  pace: `crawl|to move slowly on hands and knees|act:go speed=.016
    trudge|to walk slowly with heavy, tired steps|act:go speed=.03
    stroll|to walk in a slow, relaxed way|act:go speed=.045
    walk|to move on foot at an ordinary speed|act:go speed=.065
    march|to walk with firm, regular steps|act:go speed=.085
    jog|to run at a slow, steady pace|act:go speed=.13
    run|to move fast on foot|act:go speed=.2
    sprint|to run as fast as possible for a short distance|act:go speed=.36`,
  flight: `float|to rest or move gently in air or water|act:fly speed=0
    drift|to be carried slowly by wind or water|act:fly speed=.025
    glide|to move smoothly and without effort|act:fly speed=.07
    fly|to move through the air|act:fly speed=.13
    soar|to fly very high in the air|act:fly speed=.17 high=1.5
    swoop|to fly down suddenly and fast|act:swoop speed=.26`,
  leap: `hop|to make a small jump|act:jump high=.35
    skip|to move with light, quick hops|act:jump high=.55
    jump|to push off the ground into the air|act:jump high=1
    leap|to jump high or a long way|act:jump high=1.8`,
  voice: `whisper|to speak very quietly|act:say loud=.45
    mutter|to speak quietly and unclearly, often in annoyance|act:say loud=.65
    talk|to speak|act:say loud=1
    shout|to say something very loudly|act:say loud=1.5
    shriek|to make a sudden, high, frightened cry|act:say loud=2.1`,
  shaking: `quiver|to shake with small, fast movements|act:shake high=.3
    shiver|to shake from cold or fear|act:shake high=.55
    tremble|to shake because of fear or excitement|act:shake high=.9
    shudder|to shake suddenly and strongly|act:shake high=1.6`,
  gladness: `content|quietly happy with what you have|face:slightly-smiling-face
    happy|feeling pleased and good|face:grinning-face-with-smiling-eyes
    thrilled|extremely pleased and excited|face:star-struck
    ecstatic|so happy you can hardly contain it|face:partying-face`,
  grief: `disappointed|sad because something was not as good as hoped|face:pensive-face
    sad|unhappy|face:crying-face
    heartbroken|extremely sad, as if your heart had broken|face:loudly-crying-face`,
  anger: `annoyed|slightly angry|face:unamused-face
    angry|feeling strong displeasure|face:angry-face
    furious|extremely angry|face:pouting-face`,
  fright: `nervous|worried about what may happen|face:worried-face
    scared|frightened|face:fearful-face
    terrified|extremely frightened|face:face-screaming-in-fear`,
  tiredness: `sleepy|ready to fall asleep|face:yawning-face
    tired|needing rest|face:weary-face
    exhausted|so tired you have no energy left|face:tired-face`,
  height: `tiny|extremely small|size=.45
    small|little|size=.72
    large|big|size=1.3
    enormous|extremely large|size=1.65
    colossal|so big it is hard to believe|size=2`,
};

// Words that act like another word. "= x" copies a word on a scale.
const ALIKE = {
  still: 'motionless windless', breath: 'whisper', breeze: 'breezy draft', wind: 'windy blow blustery windswept', gust: 'gusty squall squally', gale: 'howl howling roar roaring rage raging fierce violent', hurricane: 'typhoon cyclone tornado',
  damp: 'wet moist dampness', drizzle: 'drizzly sprinkle spatter', rain: 'rainy raindrop rainfall', downpour: 'pour pelting torrential cloudburst torrent', deluge: 'flood', storm: 'stormy rainstorm', thunderstorm: 'thunder lightning thunderous', tempest: 'tempestuous', rumble: 'grumble',
  frost: 'frosty icy ice hoarfrost', snow: 'snowy snowfall snowflake snowing', blizzard: 'whiteout',
  'pitch-black': 'blackness inky', dark: 'darkness unlit', dim: 'shadowy shadow shade faint murky dusky', pale: 'faded washed-out', bright: 'sunny sunlit sunshine sunlight brilliant shine shining daylight', radiant: 'glow glowing gleaming luminous golden', blinding: 'dazzling dazzle glare',
  night: 'nighttime moonlit moonlight starlit starlight starry nightfall', twilight: 'gloaming crepuscular', dusk: 'evening', sunset: 'sundown', noon: 'midday', morning: 'day', dawn: 'daybreak sunrise',
  haze: 'hazy', mist: 'misty', crawl: 'creep slither inch', trudge: 'limp stagger plod shuffle', stroll: 'wander amble roam', walk: 'step pace travel go went come follow hike cross arrive leave return move', march: 'stride parade', jog: 'trot hurry', run: 'chase race rush escape flee gallop hunt pursue scurry drive drove ride rode speed skate ski', sprint: 'dash zoom bolt charge', float: 'hover levitate', fly: 'flap flutter', soar: 'orbit', swoop: 'pounce', hop: 'bounce', skip: 'prance frolic', leap: 'spring-up pounced', whisper: 'murmur', mutter: 'mumble', talk: 'say said speak chat ask answer reply sing tell bark meow quack', shout: 'yell cheer call argue growl', shriek: 'scream screech wail', shiver: 'shake', tremble: 'wobble vibrate jiggle', content: 'smile satisfied proud', thrilled: 'excited amazed delighted', ecstatic: 'overjoyed elated', disappointed: 'lonesome sorry', sad: 'cry weep unhappy upset', heartbroken: 'sob devastated miserable', annoyed: 'grumpy irritated jealous bored', angry: 'mad cross', furious: 'enraged livid', nervous: 'worried anxious shy', scared: 'afraid frightened', terrified: 'petrified horrified', sleepy: 'drowsy yawn', tired: 'weary', exhausted: 'worn-out', fog: 'foggy smog', murk: 'murkiness', cloudy: 'cloud', overcast: 'sunless', leaden: 'oppressive oppressively', clear: 'crisp',
  somber: 'sombre mournful solemn melancholy sorrowful grave', gloomy: 'gloom dismal glum', dreary: 'drab dull', bleak: 'hopeless grim forbidding cheerless', desolate: 'forsaken forlorn wasteland desolation',
  pleasant: 'nice lovely', cheerful: 'cheery joyful joy gay', merry: 'jolly jubilant festive', glorious: 'magnificent splendid beautiful',
  quiet: 'silent hushed silence hush soundless', peaceful: 'peace tranquil gentle', serene: 'placid', restless: 'wild wildly',
  freezing: 'frigid frozen bitter arctic', chilly: 'cold cool chill', warm: 'cozy balmy', scorching: 'blazing sweltering parched arid sun-baked drought',
  worn: 'old aged weathered ancient', shabby: 'tattered ramshackle scruffy rickety', neglected: 'deserted abandoned lonely decayed decay', derelict: 'dilapidated crumbling tumbledown', ruined: 'ruin ruins destroyed shattered wrecked',
  bare: 'leafless naked stripped', green: 'grassy leafy verdant', lush: 'flourishing blossoming', overgrown: 'tangled weedy',
  uneasy: 'nervous strange odd', eerie: 'spooky creepy haunted ghostly weird uncanny', sinister: 'menacing evil threatening ominous dreadful scary', nightmarish: 'terrifying horrifying hellish monstrous',
  spring: 'springtime', summer: 'summery summertime', autumn: 'autumnal', winter: 'wintry wintertime', tiny: 'minute miniature', small: 'little', large: 'big great tall huge', enormous: 'giant massive immense vast', colossal: 'gigantic mountainous towering',
};

// Things that appear on the hill: thing | words | extra effects
const THINGS = `house|house cottage cabin home farmhouse mansion
  tree|tree oak elm beech willow maple wood forest orchard
  castle|castle fortress palace
  church|church chapel steeple
  lighthouse|lighthouse beacon
  windmill|windmill mill
  tent|tent camp
  bridge|bridge|water=.7
  boat|boat sailboat|water=1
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
  star|star stars|light=.05 glow=0 cloud=.05
  flower|flower blossom rose daisy tulip bloom poppy|bloom=1
  lake|lake river sea ocean pond stream|water=1
  smoke|smoke chimney|smoke=1
  leaf|leaf foliage`;

const parse = s => { const p = {}, things = [], a = {}; for (const x of (s ?? '').trim().split(/\s+/).filter(Boolean)) if (x[0] === '+') { const [t, n] = x.slice(1).split('*'); things.push([t, +(n ?? 1)]); } else if (x.includes(':')) { const [k, v] = x.split(':'); a[k] = v; } else { const [k, v] = x.split('='); (/^(speed|high|loud)$/.test(k) ? a : p)[k] = +v; } return Object.keys(a).length ? { p, things, a } : { p, things }; };
export const WORDS = new Map();   // word -> { word, scale?, step?, meaning?, p, things, thing? }
export const scales = {};
for (const [name, text] of Object.entries(SCALES)) scales[name] = text.split('\n').map((line, step) => {
  const [word, meaning, fx] = line.trim().split('|');
  const w = { word, meaning, scale: name, step, ...parse(fx) };
  WORDS.set(word, w); return w;
});
for (const [like, words] of Object.entries(ALIKE)) for (const w of words.split(' ')) { if (!WORDS.has(like)) throw new Error(like); if (!WORDS.has(w)) WORDS.set(w, { ...WORDS.get(like), word: w, like, meaning: null }); }
for (const line of THINGS.split('\n')) { const [thing, words, fx] = line.trim().split('|'); for (const w of words.split(' ')) WORDS.set(w, { word: w, thing, ...parse(fx) }); }

// Actions with no ladder of stronger words.
const DOING = { spin: 'spin twirl whirl rotate swirl', dance: 'dance groove celebrate party boogie juggle', sleep: 'sleep asleep nap snooze dream rest doze', fall: 'fall tumble drop collapse plummet trip land', burn: 'burn ignite torch sizzle', cook: 'cook grill bake fry boil', boom: 'explode crash smash blast destroy erupt collide shatter detonate break pop wreck bomb', hide: 'hide sneak lurk peek disguise bury', swim: 'swim dive paddle sail surf drown', grow: 'grow expand swell stretch', shrink: 'shrink shrivel', eat: 'eat devour munch chew lick bite gobble feast taste drink sip nibble', throw: 'kick throw toss roll hurl fling dribble hit', rise: 'launch rise lift climb ascend', vanish: 'disappear evaporate', fight: 'fight battle attack punch wrestle duel defeat', love: 'love kiss hug adore cuddle marry', sparkle: 'sparkle glitter twinkle shimmer magic magical enchanted cute adorable shiny pretty fancy', dead: 'die dead perish upside-down faint', hold: 'hold carry steal stole take took grab lift bring wear wield find buy read catch', wait: 'sit stand wait watch look see stay write draw play work study listen think live lie stop search' };
const DEEDS = new Map(Object.entries(DOING).flatMap(([act, ws]) => ws.split(' ').map(w => [w, { word: w, p: {}, things: [], a: { act } }])));
const MOODS = { 'face-savoring-food': 'hungry delicious yummy', 'nauseated-face': 'sick ill dizzy disgusted gross disgusting', 'hot-face': 'sweaty', 'confused-face': 'confused puzzled lost curious', 'astonished-face': 'surprised shocked astonished stunned', 'smiling-face-with-sunglasses': 'cool confident brave bold famous awesome', 'zany-face': 'crazy silly wild goofy funny weird', 'smiling-face-with-horns': 'evil wicked naughty mischievous cruel sneaky', 'face-with-tears-of-joy': 'laugh giggle chuckle hilarious', 'flushed-face': 'embarrassed ashamed awkward', 'relieved-face': 'calm relaxed peaceful relieved kind gentle', 'thinking-face': 'wonder clever smart wise suspicious', 'smiling-face-with-heart-eyes': 'lovestruck infatuated', 'pensive-face': 'lonely alone guilty', 'expressionless-face': 'bored indifferent', 'grinning-face-with-smiling-eyes': 'friendly proud cheerful grin' };
for (const [face, ws] of Object.entries(MOODS)) for (const w of ws.split(' ')) DEEDS.set(w, { word: w, p: {}, things: [], a: { face } });
// Places the painting can move to.
const PLACES = { beach: 'beach shore seaside coast seashore', desert: 'desert dune dunes sahara', city: 'city town street downtown village traffic sidewalk neighborhood', space: 'space galaxy universe orbit cosmos', underwater: 'underwater seabed reef aquarium', room: 'room bedroom kitchen classroom hallway office library museum attic basement restaurant cafe mall gym', stage: 'stage concert theater theatre disco nightclub circus', cave: 'cave cavern tunnel dungeon mine', lava: 'lava hell underworld inferno', clouds: 'heaven', hill: 'hill field meadow park farm garden valley countryside moor yard' };
const WHERE = new Map(Object.entries(PLACES).flatMap(([s, ws]) => ws.split(' ').map(w => [w, s])));
export const PEOPLEISH = /^(i|me|we|us|he|she|him|her|they|them|everyone|everybody|someone|somebody|nobody|anyone|it)$/;

export const COLORS = { red: '#b8483a', scarlet: '#c0392b', crimson: '#96283a', orange: '#d0803c', yellow: '#dcb44e', gold: '#cfa03c', green: '#6b8a5a', blue: '#5b82a6', purple: '#7d6393', violet: '#83689f', pink: '#d490a0', white: '#ecebe4', black: '#2c2d33', gray: '#85888c', grey: '#85888c', brown: '#7b5c42', silver: '#b4bac0', turquoise: '#5aa3a0' };
const TINTABLE = new Set(['house', 'castle', 'church', 'lighthouse', 'windmill', 'tent', 'boat', 'kite', 'balloon', 'leaf', 'tree', 'flower', 'moon']);
const COUNT = { two: 2, both: 2, three: 3, four: 4, five: 5, several: 4, some: 3, many: 5, few: 3, dozen: 12, dozens: 12, hundred: 12, hundreds: 12, thousand: 12, thousands: 12, million: 12, millions: 12, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, lots: 8, crowd: 9, army: 10, herd: 7, flock: 7, swarm: 9, countless: 12 };
const CALM = { rain: 0, snow: 0, wind: .05, cloud: .06, fog: 0, storm: 0, cover: 0, light: .8, fear: 0, joy: .4, glow: .08, cold: 0, dry: 0, decay: 0, leaf: .85, water: 0, bloom: 0, smoke: 0, autumn: 0, grow: .35, lamp: -1 };
const WEATHER = new Set(['wind', 'rain', 'snow', 'fog', 'storm']);
const isWeather = c => c && (WEATHER.has(c.scale) || c.scale === 'cloud');
const STOPS = new Set('stopped stops ended ends ceased ceases faded fades vanished disappeared cleared melted melts lifted passed gone swept'.split(' '));
const NO = /^(no|not|never|without|nor|neither|.*n't)$/;
const SKIP = new Set('a an the and or but of to in on at by for from with as is was were are be been being it its they them that this these those there here had has have do did does so very too then than when while where who what which would could will can i you we my your his her our their into over under up down out off about again just only all every any more most much through across between'.split(' '));

export const tokens = text => [...text.matchAll(/[A-Za-z]+(?:[’'-][A-Za-z]+)*/g)].map(m => ({ raw: m[0], w: m[0].toLowerCase().replace(/’/g, "'"), start: m.index, end: m.index + m[0].length }));

/** Read a piece of writing as a painting. find(word) -> bases; meaning(word) -> definition text, for words not listed here. */
export async function understand(text, { bases, define, nouns = {} }) {
  const ts = tokens(text);
  const noun = w => Object.hasOwn(nouns, w) ? nouns[w] : null;
  const concept = async (t, i) => {
    const prev = ts[i - 1]?.w, all = [t.w, ...bases(t.w)], named = /^(a|an|the|my|his|her|our|their|your|this|that|two|three|four|five|many|some|several|of|giant|tiny|little|big|huge|red|black|white|blue|green)$/.test(prev ?? '');
    if (t.inside) return null;
    const pair = ts[i + 1] && !/[.,;!?]/.test(text.slice(t.end, ts[i + 1].start)) && [`${t.w} ${ts[i + 1].w}`, ...bases(ts[i + 1].w).map(b => `${t.w} ${b}`)].find(noun);
    if (pair) { ts[i + 1].inside = true; return { word: pair, icon: noun(pair), p: {}, things: [] }; }
    if (/^(everyone|everybody|audience|team|family|people|friends|kids|children)$/.test(t.w)) return { word: t.w, icon: /friends|kids|children/.test(t.w) ? 'child' : 'person', count: /family|friends|kids|children/.test(t.w) ? 3 : 5, p: {}, things: [] };
    if (/^(someone|somebody|anyone)$/.test(t.w)) return { word: t.w, icon: 'person', p: {}, things: [] };
    const deed = all.find(b => DEEDS.has(b)), isNoun = all.find(b => noun(b) && !(t.w === `${b}es` && !/([sxzo]|ch|sh)$/.test(b)));
    if (isNoun && named && !WORDS.get(t.w)?.scale) return { word: isNoun, icon: noun(isNoun), p: {}, things: [] };
    if (deed && (!WORDS.has(t.w) || DEEDS.get(deed).a.face && ts.some(x => noun(x.w) || PEOPLEISH.test(x.w)))) return DEEDS.get(deed);
    if (WHERE.has(t.w) || WHERE.has(all[1])) return { word: t.w, place: WHERE.get(t.w) ?? WHERE.get(all[1]), p: {}, things: [] };
    if (SKIP.has(t.w) && !WORDS.has(t.w)) return null;
    for (const b of [t.w, ...bases(t.w), ...(t.w.includes('-') ? t.w.split('-').reverse() : [])]) if (WORDS.has(b)) return WORDS.get(b);
    if (SKIP.has(t.w) || COLORS[t.w] || COUNT[t.w]) return null;
    if (isNoun) return { word: isNoun, icon: noun(isNoun), p: {}, things: [] };
    if (t.w.length < 4) return null;
    // Not on the list: read its definition and paint what that says.
    const d = await define(t.w); if (!d) return null;
    const heard = [];
    for (const x of tokens(d.def)) { if (SKIP.has(x.w)) continue; const b = [x.w, ...bases(x.w)].find(b => WORDS.has(b)); const c = b && WORDS.get(b); if (c && c.scale && c.scale !== 'height' && !heard.includes(c)) heard.push(c); if (heard.length === 2) break; }
    if (!heard.length) return null;
    return { word: d.word, meaning: d.def, heard: heard.map(h => h.word), p: Object.assign({}, ...heard.map(h => h.p)), things: [], soft: true };
  };
  for (let i = 0; i < ts.length; i++) ts[i].c = await concept(ts[i], i);
  const p = { ...BASE }, things = {}, tints = {}, sizes = {}, objs = [], fx = {}; let place = 'hill';
  const gapHas = (a, b, re) => re.test(text.slice(a.end, b.start));
  const nounNear = (i, ok) => {  // the noun an adjective belongs to: "a red house", "the house was red"
    for (let j = i + 1; j < Math.min(ts.length, i + 4); j++) { if (gapHas(ts[i], ts[j], /[.;!?]/)) break; if (/^(window|windows|sky|door|roof|grass|hill)$/.test(ts[j].w) || ts[j].c?.thing || ts[j].c?.icon) return ok(ts[j]) ? ts[j] : null; }
    for (let j = i - 1; j >= Math.max(0, i - 5); j--) { if (gapHas(ts[j], ts[i], /[.;!?]/)) break; if ((/^(window|windows|sky|door|roof)$/.test(ts[j].w) || ts[j].c?.thing || ts[j].c?.icon) && ts.slice(j + 1, i).some(x => /^(is|was|are|were|grew|looked|turned|became|stood|went)$/.test(x.w))) return ok(ts[j]) ? ts[j] : null; }
    return null;
  };
  const apply = (fx, k = 1) => { for (const [n, v] of Object.entries(fx)) if (n in p) p[n] = n === 'lamp' || p[n] < 0 ? v : p[n] + (v - p[n]) * k; };
  ts.forEach((t, i) => {
    const c = t.c;
    if (COLORS[t.w]) {
      const n = nounNear(i, x => x.w === 'sky' || /door|roof/.test(x.w) || x.c?.icon || TINTABLE.has(x.c?.thing));
      if (n?.c?.icon) { n.color = COLORS[t.w]; t.hit = true; return; }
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
    if (denied && !c.icon && !c.a) { if (c.thing) delete things[c.thing]; const zero = {}; for (const k of Object.keys(c.p)) if (k in CALM) zero[k] = CALM[k]; apply(zero); t.hit = true; return; }
    if (c.scale === 'height') { const n = nounNear(i, x => x.c?.thing || x.c?.icon); if (n) { if (n.c.icon) n.size = c.p.size; else sizes[n.c.thing] = c.p.size; t.hit = true; } return; }
    if (c.icon) { if (denied) { t.hit = true; return; } let n = c.count ?? 1; for (let j = i - 1; j >= Math.max(0, i - 4); j--) if (COUNT[ts[j].w] && !gapHas(ts[j], t, /[.,;!?]/)) n = COUNT[ts[j].w]; if (n === 1 && t.w !== c.word && t.w.endsWith('s')) n = 3; t.n = n; t.hit = true; return; }
    if (c.place) { const inside = ts.slice(Math.max(0, i - 3), i).some(x => /^(in|inside|at)$/.test(x.w)); place = c.place; if (c.place === 'space') apply({ light: .03, cloud: 0, glow: 0, fog: 0 }); if (c.place === 'desert') apply({ dry: 1, cloud: .03 }); if (c.place === 'beach') apply({ water: 1 }); if (c.word === 'farm' || inside) {} t.hit = true; return; }
    if (c.a) { t.hit = true; return; }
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
  act(ts, { objs, fx, things, sizes, gapHas, apply, near: w => bases(w), p });
  for (const t of ts) if (/^(school|hospital|office|store|hotel|restaurant)$/.test(t.w) && /^(at|in|inside)$/.test(ts[ts.indexOf(t) - 1]?.w ?? '') || (/^(house|castle|church|hospital|school)$/.test(t.w) && ts[ts.indexOf(t) - 1]?.w === 'the' && /^(in|inside)$/.test(ts[ts.indexOf(t) - 2]?.w ?? ''))) { place = 'room'; const k = objs.findIndex(o => o.word === t.w); if (k >= 0) objs.splice(k, 1); delete things[t.w]; }
  if (things.moon && ts.some((t, i) => t.w === 'moon' && /^(on|onto)$/.test(ts[i - 2]?.w ?? ''))) { place = 'moonland'; delete things.moon; apply({ light: .05, cloud: 0, glow: 0, fog: 0 }); }
  if (/under the (sea|ocean|water)|bottom of the (sea|ocean)/i.test(text)) place = 'underwater';
  if (place === 'moonland') { delete fx.moon; for (const o of objs) if (o.to?.built === 'moon') { delete o.rel; delete o.to; } }
  if (place === 'hill' && !things.house && !things.castle && objs.some(o => o.wet && !(o.to && !o.to.wet && o.rel !== 'above'))) place = objs.some(o => !o.wet && !o.rel && !/^(fly|swoop|go)$/.test(o.act)) ? 'beach' : 'sea';
  if (place === 'hill' && objs.some(o => o.wet)) p.water = Math.max(p.water, 1);
  return { p, things, tints, sizes, tokens: ts, objs, fx, place };
}

const WETICONS = new Set('whale spouting-whale shark dolphin fish tropical-fish blowfish octopus squid jellyfish ship passenger-ship ferry sailboat canoe speedboat motor-boat person-surfing person-swimming coral'.split(' '));
const PREPS = { on: 'on', onto: 'on', atop: 'on', under: 'under', beneath: 'under', below: 'under', above: 'above', over: 'above', in: 'in', inside: 'in', into: 'in', beside: 'by', near: 'by', by: 'by', behind: 'by', with: 'by', at: 'by', to: 'by', toward: 'by', towards: 'by', past: 'none', from: 'none', of: 'none', through: 'none', across: 'none' };
/** Second reading: who is there, what are they doing, and where. */
function act(ts, { objs, fx, things, gapHas, apply }) {
  let clause = [], subject = null, lastPerson = null, thrown = null;
  const seen = {};
  const make = (word, icon, t = {}) => {
    const again = seen[word]; if (again && !t.fresh) { if (t.n > again.n) again.n = t.n; if (t.color) again.color = t.color; if (t.size) again.size = t.size; return again; }
    const k = objs.filter(o => o.icon === icon).length, o = { id: `${icon}#${k}`, word, icon, n: t.n ?? 1, size: t.size ?? 1, color: t.color ?? null, wet: WETICONS.has(icon) };
    objs.push(o); seen[word] = o; return o;
  };
  const target = t => t.o ?? null;
  // first pass: every noun becomes something in the picture
  ts.forEach((t, i) => {
    if (t.c?.icon && t.hit && t.n) t.o = make(t.c.word, t.c.icon, { n: t.n, size: t.size, color: t.color, fresh: /^(another|second|other)$/.test(ts[i - 1]?.w ?? '') });
    else if (t.c?.thing && things[t.c.thing]) t.o = fx[t.c.thing] ??= { built: t.c.thing };
  });
  const said = (o, a) => { if (a.face) o.face = a.face; if (a.act) { if (/burn|boom/.test(a.act)) o[a.act] = true; else if (a.act === 'say') o.say = a.loud; else if (a.act === 'sparkle' || a.act === 'love') o[a.act] = true; else { o.act = a.act; o.speed = a.speed ?? 0; o.high = a.high ?? 1; } } };
  ts.forEach((t, i) => {
    if (i && gapHas(ts[i - 1], t, /[.;!?]/)) { clause = []; thrown = null; }
    if (/^(and|but|while|as|then|when)$/.test(t.w) && clause.some(x => x.verb)) clause = [];
    if (/^(i|me|we|us|he|she|they)$/.test(t.w)) {
      const back = t.w === 'i' || t.w === 'me' || t.w === 'we' || t.w === 'us' ? null : lastPerson;
      t.o = back ?? make(/^(we|us)$/.test(t.w) ? 'we' : t.w === 'me' ? 'i' : t.w, t.w === 'she' ? 'woman' : t.w === 'he' ? 'man' : 'person', { n: /^(we|us|they)$/.test(t.w) ? 3 : 1 }); t.hit = true;
    } else if (t.w === 'it' && subject) t.o = subject;
    if (t.o) {
      const o = target(t), prev = clause.filter(x => x.o).at(-1);
      let prep = null; for (let j = i - 1; j >= Math.max(0, i - 5); j--) { if (ts[j].o || ts[j].c?.a?.act || gapHas(ts[j], t, /[.,;!?]/)) break; if (PREPS[ts[j].w]) { prep = PREPS[ts[j].w]; break; } }
      const who = clause.find(x => x.o && !x.prep) ?? prev;
      if (thrown && thrown !== o && /^(at|to|into|toward|towards|over|on)$/.test(ts.slice(Math.max(0, i - 4), i).filter(x => PREPS[x.w]).at(-1)?.w ?? '')) { thrown.aim = o; thrown = null; }
      else if (prep && who && who.o !== o && prep !== 'none') { const mover = prev?.fell ? prev.o : who.o; if (!mover.built) { if (mover.act === 'go' && prep !== 'on' || mover.hits) { if (mover.hits) { mover.rel = 'by'; mover.to = o; } } else { mover.rel = prep; mover.to = o; } } }
      else if (who && who.o !== o && who.o.act === 'go' && /^from$/.test(ts.slice(Math.max(0, i - 5), i).filter(x => PREPS[x.w]).at(-1)?.w ?? '') && !o.built && !who.o.built) { said(o, { act: 'go', speed: who.o.speed }); o.lane = who.o.lane = who.o.id; o.lag = 1; who.o.lag = 0; }
      clause.push({ o, prep }); if (!prep) { subject = o; if (!o.built) lastPerson = o; }
      return;
    }
    if (/^(sky|air|clouds)$/.test(t.w) && /^(the|in|into)$/.test(ts[i - 1]?.w ?? '')) { const who = clause.find(x => x.o)?.o; if (who && !who.built && !/^(fly|go|swoop|fall)$/.test(who.act)) { who.rel = 'above'; t.hit = true; } }
    const c = t.c; if (!c?.a) return;
    const next = (() => { for (let j = i + 1; j < Math.min(ts.length, i + 5); j++) { if (gapHas(ts[j - 1], ts[j], /[.,;!?]/) || PREPS[ts[j].w] || /^(and|but|while|as)$/.test(ts[j].w)) return null; if (ts[j].o) return ts[j].o; } return null; })();
    let who = clause.find(x => x.o && !x.prep)?.o ?? clause.find(x => x.o)?.o ?? null;
    const describing = next && (c.a.face || c.a.act === 'sparkle' || c.a.act === 'dead' || /(ing|ed|en)$/.test(t.w) && /^(a|an|the|my|two|three|and)$/.test(ts[i - 1]?.w ?? ''));
    if (describing) who = next;
    else if (!who) who = subject ?? next;
    if (c.a.face && (!who || who.built)) {
      if (who || subject?.built || things.lake) { if (c.scale === 'anger') apply({ wind: .88, cloud: .7 }); else if (c.scale === 'grief') apply({ joy: 0, light: .45, cloud: .8, rain: .3 }); else if (c.scale === 'gladness') apply({ joy: 1, bloom: .7, light: .95, cloud: .1 }); else if (c.scale === 'fright') apply({ fear: .6, light: .3 }); return; }
      who = make('someone', 'person');
    }
    if (!who) who = c.a.act === 'sparkle' ? null : make('someone', 'person');
    if (!who) return;
    if (/^(rid|rode|driv|drove)/.test(t.w) && next && !next.built && next !== who) { said(next, c.a); who.rel = 'on'; who.to = next; clause.push({ verb: true }); return; }
    if (/^(chas|hunt|pursu|follow)/.test(t.w) && next && !next.built && next !== who) { const lane = who.lane ?? who.id; said(who, c.a); said(next, c.a); Object.assign(who, { lane, lag: (who.lag ?? 0) + 1 }); Object.assign(next, { lane, lag: (who.lag ?? 1) - 1 }); clause.push({ verb: true }); return; }
    if (c.a.act === 'boom' && !next) { who.hits = !who.built && ts.slice(i + 1, i + 5).some(x => x.o) && ts.slice(i + 1, i + 3).some(x => /^(into|against|on|with)$/.test(x.w)); }
    if (/^(burn|boom|throw)$/.test(c.a.act) && next && next !== who && !describing) { said(next, c.a); if (c.a.act === 'throw') { said(who, { act: 'jump', high: .3 }); next.to = who; next.rel = 'by'; thrown = next; } }
    else if (/^(eat|hold)$/.test(c.a.act)) { said(who, c.a); if (next && next !== who && !next.built) { next.rel = 'mouth'; next.to = who; } }
    else if (/^(fight|love)$/.test(c.a.act)) { said(who, c.a); if (next && next !== who) said(next, c.a); }
    else said(who, c.a);
    clause.push({ verb: true });
  });
  // whoever is on something that moves goes with it
  for (const o of objs) if (o.rel === 'on' && o.to && /^(go|fly|swoop)$/.test(o.to.act)) { o.lane = o.to.lane ??= o.to.id; o.lag = o.to.lag ??= 0; o.act = o.to.act; o.speed = o.to.speed; o.high = o.to.high; o.rides = true; }
}

const PAST = { run: 'ran', fly: 'flew', speak: 'spoke' }, ACTIONS = new Set(['pace', 'flight', 'leap', 'voice', 'shaking']);
/** Put a word from an action scale into the same form as the one it replaces: flew -> soared. */
export function inflect(word, scale, raw, base) {
  const r = raw.toLowerCase(); if (!ACTIONS.has(scale) || r === base) return word;
  const e = word.endsWith('e'), twin = /^(run|jog|hop|skip)$/.test(word) ? word + word.at(-1) : word;
  if (r.endsWith('ing')) return `${e ? word.slice(0, -1) : twin}ing`;
  if (r.endsWith('s') && !r.endsWith('ss')) return /(sh|ch)$/.test(word) ? `${word}es` : /[^aeiou]y$/.test(word) ? `${word.slice(0, -1)}ies` : `${word}s`;
  if (isPast(r)) return PAST[word] ?? (e ? `${word}d` : /[^aeiou]y$/.test(word) ? `${word.slice(0, -1)}ied` : `${twin}ed`);
  return word;
}
const isPast = r => /ed$/.test(r) || /^(ran|flew|went|came|crept|leapt|fled|drove|rode|sprang|left|said|spoke|told|sang|shook|wept|swept|sped)$/.test(r);
const PLAIN = new Set('the and but for nor yet with from into onto that this these those was were are been being have has had did does not very just then than there their they them his her its our your you what when where who how why all any some each every more most such only own same too can will would could should may might must about after again against because before during further here once off out over under until while also ever never let lets got get gets like one full up down away around through between among another other much many few really still even every both either neither toward towards across along best most thing things made make makes'.split(' '));
/** Words the picture did nothing with, worth telling the writer about. */
export const unpainted = scene => [...new Set(scene.tokens.filter(t => !t.hit && !t.inside && t.w.length > 2 && !PLAIN.has(t.w) && !COUNT[t.w] && !PEOPLEISH.test(t.w) && !PREPS[t.w]).map(t => t.w))];
