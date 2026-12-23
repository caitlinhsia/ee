"""Build the offline dictionary in data/dict/ (one file per first letter).

  python3 tools/build_dict.py <wordnet dict dir> <wordfreq en msgpack.gz>

Inputs come from the npm package `wordnet-db` and the PyPI package `wordfreq`.
Also needs: pip install msgpack lemminflect
Each entry: word -> [zipf frequency x10, [[pos, definition, example?], ...]]
forms.json maps irregular forms to their base word (ran -> run).
"""
import sys, re, json, gzip, os, collections
import msgpack
from lemminflect import getAllLemmas

wn, wf = sys.argv[1:3]
OUT = os.path.join(os.path.dirname(__file__), '..', 'data', 'dict')
MIN_ZIPF, MAX_SENSES = 17, 6
# The site is for ages 11-14: drop slurs, obscenity and explicit senses.
BLOCK = re.compile(r'\b(slur|offensive|obscene|obscenity|vulgar|disparag\w*|derogatory|sexual\w*|intercourse|genital\w*|penis|vagina|vulva|clitoris|coitus|copulat\w*|prostitut\w*|orgasm|masturbat\w*|erotic\w*|pornograph\w*|semen|fornicat\w*|testic\w*|scrotum|buttocks|street name for|sadomasoch\w*|sodomy|rape|narcotic\w*)\b', re.I)

buckets = msgpack.unpackb(gzip.open(wf).read(), raw=False)[1:]
zipf = {}
for i, words in enumerate(buckets):
    for w in words:
        zipf[w] = max(0, round(90 - i / 10))  # bucket i is -i centibels

def clean(gloss):
    parts = re.split(r';\s*(?=")', gloss.strip())
    d = parts[0].strip().rstrip(';').strip()
    ex = next((p.strip().strip('"') for p in parts[1:] if p.count('"') == 2 and p.strip().endswith('"')), '')
    return d, ex

glosses = {}
for f, p in (('noun', 'n'), ('verb', 'v'), ('adj', 'a'), ('adv', 'r')):
    for line in open(f'{wn}/data.{f}', encoding='latin-1'):
        if line[0] == ' ': continue
        glosses[p, line[:8]] = (clean(line.split('| ', 1)[1]), {x for x in line.split()[4:]})
senses = collections.defaultdict(list)
POS = {'1': 'n', '2': 'v', '3': 'a', '4': 'r', '5': 'a'}
for line in open(f'{wn}/index.sense', encoding='latin-1'):
    key, off, num, cnt = line.split()
    w, rest = key.split('%')
    if re.fullmatch(r"[a-z]+(-[a-z]+)*", w):
        senses[w].append((-int(cnt), int(num), POS[rest[0]], off))

FUNCTION = json.load(open(os.path.join(os.path.dirname(__file__), 'function_words.json')))
entries = {}
for w, ss in senses.items():
    z = zipf.get(w, 0)
    if z < MIN_ZIPF: continue
    out = []
    for _, _, p, off in sorted(ss):
        (d, ex), names = glosses[p, off]
        if BLOCK.search(d) or BLOCK.search(ex): continue
        if w not in {n.split('(')[0] for n in names} and w.replace('-', '_') not in names and len(ss) > 1: continue  # people and places crowd out real meanings
        out.append([p, d, ex] if ex else [p, d])
        if len(out) == MAX_SENSES: break
    if out: entries[w] = [z, out]
for w, (p, d) in FUNCTION.items():
    old = entries.get(w, [zipf.get(w, 0), []])
    entries[w] = [zipf.get(w, 0), [[p, d]] + old[1][:2] if w in ('will', 'may', 'can', 'might', 'must') else [[p, d]]]

def rules(w):
    for a, b in (('ies','y'),('es',''),('es','e'),('s',''),('ied','y'),('ed',''),('ed','e'),('ing',''),('ing','e'),('ier','y'),('iest','y'),('er',''),('er','e'),('est',''),('est','e')):
        if w.endswith(a):
            base = w[:-len(a)] + b
            if base in entries: return base
            if b == '' and len(base) > 2 and base[-1] == base[-2] and base[:-1] in entries: return base[:-1]
forms = {}
for w, z in zipf.items():
    if z < MIN_ZIPF or not w.isalpha() or not w.isascii(): continue
    lem = getAllLemmas(w)
    c = [l.lower() for p in ('VERB', 'NOUN', 'ADJ', 'ADV') for l in lem.get(p, ()) if l.lower() in entries and l.lower() != w]
    if not c: continue
    best = max(c, key=lambda l: entries[l][0])
    if w not in entries and rules(w) != best: forms[w] = best
    elif w in entries and w not in FUNCTION and not w.endswith(('s', 'er', 'est')) and rules(w) is None and entries[best][0] >= 38: forms[w] = best

os.makedirs(OUT, exist_ok=True)
shards = collections.defaultdict(dict)
for w in sorted(entries): shards[w[0]][w] = entries[w]
for k, v in shards.items():
    with open(f'{OUT}/{k}.json', 'w') as f:
        f.write('{\n' + ',\n'.join(f'{json.dumps(w)}:{json.dumps(e, separators=(",", ":"), ensure_ascii=False)}' for w, e in v.items()) + '\n}\n')
json.dump(dict(sorted(forms.items())), open(f'{OUT}/forms.json', 'w'), separators=(',', ':'))
print(len(entries), 'words', len(forms), 'irregular forms')
