"""Choose a picture for every noun we can: data/pictures.json (artwork) and data/nouns.json (word -> picture).

  python3 tools/build_pictures.py <wordnet dict dir> <fluent icons.json> <unicode data-by-emoji.json>

Artwork: Microsoft Fluent Emoji (flat), MIT, from npm @iconify-json/fluent-emoji-flat.
A word gets the picture with its own name, or else the nearest thing it is a kind of in WordNet (spaniel -> dog).
"""
import sys, json, re, os, collections, glob
wn, icons_f, uni_f = sys.argv[1:4]
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
icons = json.load(open(icons_f))['icons']
GROUPS = {'Animals & Nature', 'Food & Drink', 'Travel & Places', 'Activities', 'Objects'}
group = {e['slug'].replace('_', '-'): e['group'] for e in json.load(open(uni_f)).values()}
DROP = re.compile(r'face$|clock$|thirty|moon|button|globe|map|cigarette|beer|wine|cocktail|sake|tumbler|champagne|clinking|syringe|pill$|pistol|bomb|kaaba|cloud|foggy|sunrise|sunset|cityscape|night|milky|sun$|beach|desert|national|motorway|railway-track|house|houses|suit|mahjong|flower-playing|rainbow|fog$|tornado|wind-face|snowflake|droplet|water-wave|umbrella-with|umbrella-on|construction$|bank$|sun-behind|chart|calendar|love-hotel|oncoming|1st|2nd|3rd|coffin|urn|cityscape|bone$|microbe|litter|currency|yen|euro|pound-b|heart|high-voltage|cyclone|fallen-leaf|maple-leaf|leaf-flut|paw|pig-nose|wing$|guide-dog|service-dog|front-facing|hatching|carp|tanabata|moon-view|pine-dec|red-env|admission|with-wrench|outbox|inbox|closed-mail|open-mailbox|incoming|e-mail|index|file|page|memo$|muted|speaker-|no-|bell-with|dna|bucket|placard|identification|building-construction|chains|razor|bikini|briefs|underwear|swimsuit')
PEOPLE = 'baby child boy girl person man woman old-man old-woman student teacher judge farmer cook mechanic factory-worker office-worker scientist technologist singer artist pilot astronaut firefighter police-officer detective guard ninja construction-worker person-with-crown prince princess person-in-tuxedo person-with-veil baby-angel santa-claus man-superhero woman-supervillain man-mage woman-mage woman-fairy man-vampire woman-elf man-genie man-zombie troll health-worker person-standing person-swimming person-surfing person-biking skier person-in-bed'.split()
EXTRA = 'cooking robot alien ogre goblin clown-face skull alien-monster collision fire zzz musical-note musical-notes sparkles red-heart speech-balloon anger-symbol sweat-droplets dashing-away question-mark house-with-garden office-building sunflower bone star ringed-planet full-moon sun beach-with-umbrella jack-o-lantern'.split()
FACES = 'slightly-smiling-face grinning-face-with-smiling-eyes star-struck partying-face face-with-tears-of-joy pensive-face crying-face loudly-crying-face unamused-face angry-face pouting-face worried-face fearful-face face-screaming-in-fear yawning-face sleeping-face tired-face expressionless-face astonished-face smiling-face-with-heart-eyes nauseated-face hot-face cold-face confused-face flushed-face relieved-face smiling-face-with-sunglasses zany-face shushing-face face-savoring-food thinking-face smiling-face-with-horns weary-face enraged-face'.split()
keep = [n for n, g in group.items() if n in icons and g in GROUPS and not DROP.search(n)] + PEOPLE + EXTRA + FACES
keep = [k for k in dict.fromkeys(keep) if k in icons]
print('missing', [k for k in PEOPLE + EXTRA + FACES if k not in icons])

# ---- WordNet nouns
LEX_OK = {'05', '06', '13', '17', '18', '20'}
NAMED = set()
syn = {}
for line in open(f'{wn}/data.noun', encoding='latin-1'):
    if line[0] == ' ': continue
    f = line.split(' | ')[0].split(); n = int(f[3], 16); words = [f[4 + 2 * i].lower() for i in range(n)]; p = f[4 + 2 * n + 1:]
    if '@i' in p[::4] or '@i' in p: NAMED.add(f[0])  # particular people and places, not kinds of thing
    syn[f[0]] = (f[1], words, [p[i + 1] for i in range(0, len(p) - 3, 4) if p[i] in ('@', '@i')])
index = {}
for line in open(f'{wn}/index.noun', encoding='latin-1'):
    if line[0] == ' ': continue
    f = line.split(); n = int(f[2]); index[f[0]] = f[-n:]
def sense(word, lex=None):
    for o in index.get(word.replace(' ', '_').replace('-', '_'), []):
        if lex is None or syn[o][0] in lex: return o
WANT = {'Animals & Nature': {'05', '20'}, 'Food & Drink': {'13', '20'}, 'Travel & Places': {'06', '17'}, 'Activities': {'06'}, 'Objects': {'06', '10'}}
anchor, nouns = {}, {}
def tie(icon, *words, lex=None):
    for w in words:
        o = sense(w, lex)
        if o: anchor.setdefault(o, icon)
        nouns.setdefault(w, icon)
# broader kinds, and everyday names the artwork uses other words for
MORE = '''person|person|03
person-swimming|mermaid|
dog|dog canine puppy hound|05
cat|cat kitten feline|05
black-cat|panther|05
lion|lion lioness|05
wolf|wolf|05
bird|bird songbird robin pigeon sparrow|05
eagle|eagle hawk falcon vulture raptor bird_of_prey|05
blackbird|crow raven blackbird|05
dove|dove seagull gull seabird|05
fish|fish|05
tropical-fish|goldfish|05
shark|shark|05
spouting-whale|whale|05
beetle|insect beetle|05
bug|caterpillar larva|05
honeybee|bee wasp hornet|05
snake|snake serpent viper cobra python|05
lizard|lizard reptile gecko|05
frog|frog toad amphibian|05
crocodile|alligator crocodile|05
sauropod|dinosaur|05
t-rex|tyrannosaur carnosaur theropod velociraptor|05
mouse|mouse rodent|05
monkey|monkey primate ape chimpanzee|05
gorilla|gorilla|05
bear|bear grizzly|05
horse|horse pony stallion mare foal|05
ewe|sheep lamb|05
goat|goat|05
cow|cow cattle calf|05
ox|bull ox|05
deer|deer stag elk antelope gazelle reindeer|05
rooster|rooster cock|05
chicken|chicken hen poultry|05
seal|seal walrus sea_lion|05
crab|crab crustacean|05
snail|snail mollusk slug|05
butterfly|butterfly moth|05
spider|spider arachnid tarantula|05
turtle|turtle tortoise|05
rabbit|rabbit bunny hare|05
chipmunk|squirrel chipmunk|05
dragon|dragon|
unicorn|unicorn|
ogre|monster ogre cyclops|
goblin|demon goblin devil gremlin imp|
troll|troll|
alien|alien extraterrestrial|
robot|robot cyborg android|
skull|skull skeleton|
clown-face|clown jester|
man-zombie|zombie|
man-vampire|vampire|
woman-fairy|fairy pixie|
woman-elf|elf dwarf gnome hobbit|
man-mage|wizard sorcerer magician|
woman-mage|witch sorceress enchantress|
man-genie|genie|
baby-angel|angel cupid|
man-superhero|superhero hero|
woman-supervillain|villain supervillain|
prince|prince|18
person-with-crown|king emperor monarch royalty pharaoh sultan|18
princess|princess queen empress duchess|18
guard|guard soldier warrior knight sentry fighter|18
ninja|ninja assassin thief burglar robber samurai bandit|18
detective|detective spy investigator|18
police-officer|police_officer policeman cop officer sheriff|18
firefighter|firefighter fireman|18
astronaut|astronaut cosmonaut|18
pilot|pilot captain aviator|18
farmer|farmer peasant gardener cowboy|18
cook|cook chef baker|18
teacher|teacher professor educator|18
student|student graduate pupil|18
judge|judge lawyer|18
health-worker|doctor nurse physician surgeon|18
scientist|scientist chemist researcher|18
mechanic|mechanic plumber engineer|18
construction-worker|builder worker laborer carpenter miner|18
office-worker|businessman boss manager president politician executive|18
technologist|programmer hacker|18
singer|singer musician performer rapper entertainer|18
artist|artist painter|18
person-in-tuxedo|groom butler waiter gentleman|18
person-with-veil|bride|18
santa-claus|santa|
baby|baby infant toddler newborn|18
girl|girl daughter sister schoolgirl|18
boy|boy son brother lad schoolboy|18
child|child kid children friend|18
man|man father dad uncle husband guy lord king|18
woman|woman mother mom aunt wife lady|18
old-man|grandfather grandpa|18
old-woman|grandmother grandma granny|18
evergreen-tree|pine fir conifer evergreen spruce|20
palm-tree|palm palm_tree|20
cactus|cactus|20
tulip|tulip|20
rose|rose|20
sunflower|sunflower|20
seedling|plant seedling weed herb sprout|20
mushroom|mushroom fungus toadstool|20
red-apple|apple fruit|13 20
carrot|carrot vegetable|13 20
bread|bread loaf|13
cut-of-meat|meat steak beef|13
poultry-leg|drumstick|13
shortcake|dessert cake pie|13
birthday-cake|birthday_cake|13
candy|candy sweet|13
cheese-wedge|cheese|13
pot-of-food|food stew soup dish meal|13
cup-with-straw|soda beverage drink juice|13
hot-beverage|coffee tea cocoa|13
glass-of-milk|milk|13
spaghetti|spaghetti pasta noodle|13
sandwich|sandwich|13
hamburger|hamburger burger cheeseburger|13
french-fries|fries|13
ice-cream|ice_cream sundae|13
soft-ice-cream|cone|13
automobile|car automobile vehicle motor_vehicle|06
racing-car|racer|06
bus|bus school_bus|06
delivery-truck|truck van lorry|06
fire-engine|fire_engine|06
locomotive|train locomotive|06
airplane|airplane plane aircraft jet|06
helicopter|helicopter|06
rocket|rocket spaceship spacecraft missile shuttle|06
flying-saucer|ufo flying_saucer|06
ship|ship vessel|06
sailboat|yacht schooner pirate_ship galleon|06
canoe|canoe raft kayak rowboat|06
speedboat|speedboat motorboat|06
bicycle|bicycle bike|06
motorcycle|motorcycle motorbike|06
tractor|tractor|06
office-building|building skyscraper apartment tower office|06
convenience-store|store shop market supermarket restaurant cafe|06
school|school schoolhouse|06
hospital|hospital clinic|06
hotel|hotel inn|06
factory|factory plant|06
classical-building|temple museum courthouse monument|06
stadium|stadium arena|06
circus-tent|circus|06
package|box package crate container|06
chair|chair furniture stool throne|06
couch-and-lamp|couch sofa|06
bed|bed cot|06
door|door|06
window|window|06
t-shirt|shirt clothing garment|06
running-shoe|shoe sneaker footwear|06
top-hat|hat|06
crown|crown tiara|06
dagger|dagger knife blade|06
crossed-swords|sword weapon|06
shield|shield armor|06
bow-and-arrow|bow arrow|06
hammer|hammer tool|06
axe|axe hatchet|06
guitar|guitar musical_instrument stringed_instrument|06
musical-keyboard|piano keyboard_instrument|06
trumpet|trumpet horn brass|06
violin|violin fiddle|06
drum|drum|06
laptop|computer laptop|06
mobile-phone|phone telephone cellphone smartphone|06
television|television tv|06
camera|camera|06
open-book|book|06 10
scroll|scroll|10 06
envelope|letter|10
money-bag|money cash fortune|21 06
gem-stone|gem jewel diamond treasure crystal jewelry ruby emerald sapphire|06 27
coin|coin|21 06
key|key|06
candle|candle|06
light-bulb|bulb lamp|06
soccer-ball|ball soccer_ball football|06
basketball|basketball|06
goal-net|net goal|06
teddy-bear|toy teddy doll teddy_bear|06
wrapped-gift|gift present|21 06
snowman|snowman|06
trophy|trophy prize|06
magic-wand|wand|06
crystal-ball|crystal_ball|06
broom|broom broomstick|06
rock|rock stone boulder|17
volcano|volcano|17
ringed-planet|planet saturn|17
full-moon|full_moon|
comet|comet asteroid meteor|17
star|starfish|
umbrella|umbrella parasol|06
parachute|parachute|06
anchor|anchor|06
pizza|pizza|13
jack-o-lantern|pumpkin jack-o-lantern|13 20
headstone|grave tomb tombstone gravestone|06
fountain|fountain|06
ferris-wheel|ferris_wheel|06
roller-coaster|roller_coaster|06
hut|hut shed shack barn|06
statue-of-liberty|statue|06
people-hugging|couple|'''
for l in MORE.split('\n'):
    icon, words, lex = l.split('|')
    if icon not in icons: print('no art', icon); continue
    if icon not in keep: keep.append(icon)
    for w in words.split():
        for o in [sense(w, set(lex.split()) or None)]:
            if o: anchor.setdefault(o, icon)
        nouns.setdefault(w.replace('_', ' '), icon)
for n in keep:
    if group.get(n) in GROUPS: tie(n, n.replace('-', ' '), lex=WANT[group[n]])
entries = {}
for f in glob.glob(f'{root}/data/dict/?.json'): entries.update(json.load(open(f)))
STOP = set('''thing people way hand head back side line place point part case end world area room home house tree castle church lighthouse windmill mill tent cabin cottage boat kite balloon fence gate road path ghost scarecrow mountain rainbow moon star flower lake river sea ocean leaf smoke fire campfire flame wood forest orchard hill sky ground floor wall roof street city town field park garden body matter model subject character figure member head set piece cover top bottom base match play light sound post track plant order mean second minute major general private individual adult human being homo self soul somebody life love dear bridge honey baby-doll black white red blue brown gray green yellow orange pink purple gold silver violet turquoise crimson scarlet
native novel gross brush cherry leader chief head'''.split())
via = collections.Counter()
for w, (z, senses) in entries.items():
    if w in nouns or w in STOP or senses[0][0] != 'n': continue
    o = (index.get(w) or [None])[0]
    if not o or o in NAMED or syn[o][0] not in LEX_OK: continue
    front, seen = [o], set()
    for depth in range(7):
        hit = next((anchor[x] for x in front if x in anchor), None)
        if hit: nouns[w] = hit; via[hit] += 1; break
        seen |= set(front); front = [y for x in front for y in syn[x][2] if y not in seen]
nouns = {w: i for w, i in nouns.items() if w not in STOP and i in icons and (' ' in w or w in entries or len(w) > 2)}
used = sorted(set(nouns.values()) | set(PEOPLE + EXTRA + FACES) & set(icons))
# ---- how big each is beside a house (20 wide), and where it lives: ground, water, sky
SIZE = {'Animals & Nature': 8, 'Food & Drink': 5.5, 'Travel & Places': 14, 'Activities': 6.5, 'Objects': 6}
BIG = dict(x.split('=') for x in '''whale=21 spouting-whale=21 shark=14 dolphin=11 octopus=9 squid=9 elephant=17 mammoth=18 giraffe=19 sauropod=25 t-rex=23 dragon=24 rhinoceros=13 hippopotamus=12 horse=13 donkey=11 zebra=12 camel=14 two-hump-camel=14 llama=11 moose=13 bison=13 cow=11 ox=11 water-buffalo=12 deer=11 unicorn=12 lion=10 tiger=11 leopard=10 bear=12 polar-bear=12 gorilla=11 panda=11 crocodile=10 kangaroo=11 ant=3.5 honeybee=4 beetle=4 lady-beetle=3.5 bug=4 fly=3.5 mosquito=4 spider=5 cricket=4 cockroach=4 worm=3.5 snail=4.5 butterfly=5 mouse=4.5 rat=5 hamster=5 chipmunk=5 frog=5 lizard=5.5 bird=5 dove=6 blackbird=5 baby-chick=4 crab=5.5 evergreen-tree=20 palm-tree=20 deciduous-tree=20 cactus=13 sunflower=9 bouquet=6 mushroom=5
automobile=13 racing-car=13 bus=17 minibus=15 taxi=13 police-car=13 sport-utility-vehicle=14 pickup-truck=15 delivery-truck=17 articulated-lorry=19 fire-engine=18 ambulance=16 tractor=15 locomotive=19 train=18 bullet-train=20 high-speed-train=20 airplane=17 small-airplane=14 helicopter=15 rocket=17 flying-saucer=15 satellite=11 ship=21 passenger-ship=24 ferry=20 sailboat=16 canoe=12 speedboat=14 motor-boat=16 bicycle=10 motorcycle=11 motor-scooter=9 kick-scooter=8 skateboard=5 roller-skate=4 anchor=7 wheel=6 luggage=6 office-building=30 school=26 hospital=26 hotel=28 factory=26 convenience-store=20 department-store=28 classical-building=25 stadium=26 post-office=22 circus-tent=24 hut=15 japanese-castle=28 statue-of-liberty=30 tokyo-tower=34 mosque=26 synagogue=24 hindu-temple=26 fountain=12 ferris-wheel=28 roller-coaster=28 carousel-horse=12 playground-slide=13 volcano=40 mountain=40 snow-capped-mountain=40 mount-fuji=40 rock=9 comet=12 ringed-planet=17 stop-sign=8 vertical-traffic-light=11 barber-pole=9 wedding=22 desert-island=22 bus-stop=10
snowman=11 christmas-tree=16 teddy-bear=7 goal-net=13 door=10 window=9 chair=8 couch-and-lamp=12 bed=12 bathtub=11 toilet=8 television=8 headstone=8 piano=10 drum=6 jack-o-lantern=6 ladder=13 shopping-cart=9 parachute=13 birthday-cake=7 crossed-swords=8 broom=9 package=6.5 people-hugging=11 full-moon=12 sun=12 star=8 office-worker=9 beach-with-umbrella=14 snowboarder=10 person-in-bed=12 person-swimming=10 person-surfing=12 person-biking=12 skier=11'''.split())
WATER = set('whale spouting-whale shark dolphin fish tropical-fish blowfish octopus squid jellyfish ship passenger-ship ferry sailboat canoe speedboat motor-boat person-surfing person-swimming seal coral'.split())
SKY = set('bird dove eagle blackbird bat butterfly honeybee fly mosquito airplane small-airplane helicopter flying-saucer satellite comet ringed-planet full-moon sun star parachute shooting-star rocket-high'.split())
def tidy(b):
    return re.sub(r'(\d+\.\d)\d+', r'\1', b)
with open(f'{root}/data/pictures.json', 'w') as f: f.write('{\n' + ',\n'.join(f'{json.dumps(n)}:{json.dumps([tidy(icons[n]["body"]), float(BIG.get(n, SIZE.get(group.get(n), 9))), "w" if n in WATER else "s" if n in SKY else "g"], separators=(",", ":"))}' for n in used) + '\n}\n')
json.dump(dict(sorted(nouns.items())), open(f'{root}/data/nouns.json', 'w'), separators=(',', ':'))
print(len(nouns), 'words', len(used), 'pictures'); print(via.most_common(25))
