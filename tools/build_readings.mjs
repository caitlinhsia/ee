// Cuts the readings out of Project Gutenberg text files, works out each reading level,
// checks every question, and writes data/readings.json.
//   node tools/build_readings.mjs <folder with 19994.txt, 2781.txt, ...>
// The files come from https://www.gutenberg.org/cache/epub/<id>/pg<id>.txt
import { readFileSync, writeFileSync } from 'node:fs';
import { measure } from '../js/level.js';
const root = new URL('..', import.meta.url).pathname, books = process.argv[2];
globalThis.fetch = async p => ({ ok: true, json: async () => JSON.parse(readFileSync(root + p, 'utf8')) });
const { zipf } = await import('../js/dict.js');

const specs = [
  { id: 'wolf', book: 19994, start: 'A Shepherd Boy tended', end: 'away into the forest.', title: 'The Shepherd Boy and the Wolf', author: 'Aesop', year: 1919, kind: 'Fable', color: 'red',
    blurb: 'A bored boy finds a joke that works twice.',
    prompt: 'Rewrite the ending so that one villager decides to run and help anyway. What makes them go?',
    questions: [
      { q: 'Why does the boy first shout “Wolf”?', options: ['He sees something move in the trees', 'He is bored and wants to amuse himself', 'His master tells him to test the villagers', 'He wants to go home early'], answer: 1, why: 'The story says life in the pasture was “very dull” and he “thought of a plan to amuse himself.”' },
      { q: 'Which line best shows why nobody comes the third time?', options: ['“the shadows were creeping out over the pasture”', '“He cannot fool us again,” they said.', '“In terror the Boy ran toward the village”', '“a Wolf really did spring from the underbrush”'], answer: 1, why: 'Their own words show they think it is another trick.' },
      { q: 'What does this fable want you to take away?', options: ['Wolves are more dangerous at night', 'Villagers should guard their own sheep', 'If you lie often, people stop believing the truth', 'Laughing at people is good fun'], answer: 2, why: 'He tells the truth at last, but his earlier lies have used up everyone’s trust.' }] },
  { id: 'crow', book: 19994, start: 'In a spell of dry weather', end: 'could drink.', title: 'The Crow and the Pitcher', author: 'Aesop', year: 1919, kind: 'Fable', color: 'sky',
    blurb: 'The water is right there. The beak is too short.',
    prompt: 'Describe a problem you solved by thinking instead of pushing harder. Use the word “pitcher” somewhere.',
    questions: [
      { q: 'What stops the crow from drinking?', options: ['The water is dirty', 'The pitcher is tall with a narrow neck', 'Another bird is guarding it', 'The pitcher is empty'], answer: 1, why: '“The pitcher was high and had a narrow neck,” so his beak could not reach.' },
      { q: 'Why do the pebbles help?', options: ['They break the pitcher', 'They clean the water', 'They take up space, so the water rises', 'They make the crow stronger'], answer: 2, why: '“With each pebble the water rose a little higher.”' },
      { q: 'In “a spell of dry weather,” what does “spell” mean?', options: ['A magic charm', 'A period of time', 'Naming letters in order', 'A loud noise'], answer: 1, why: 'Weather can come in spells, meaning stretches of time. The other meanings don’t fit here.' }] },
  { id: 'camel', book: 2781, start: 'NOW this is the next tale', end: 'learned how to behave.', title: 'How the Camel Got His Hump', author: 'Rudyard Kipling', year: 1902, kind: 'Story', color: 'cream',
    blurb: 'Everyone else is working. The camel says one word.',
    prompt: 'Invent your own “how it got its…” story: how the giraffe got its neck, or the skunk its smell. Give one character a phrase they keep repeating.',
    questions: [
      { q: 'Why are the Horse, the Dog and the Ox angry?', options: ['The Camel eats their food', 'They must work double-time to make up for the Camel', 'The Djinn has punished them', 'The Man sends them to the desert'], answer: 1, why: 'The Man tells them they “must work double-time to make up for it.”' },
      { q: 'How does the Djinn’s punishment fit the crime?', options: ['The hump lets the Camel work three days without eating, the same number he missed', 'The hump makes the Camel too heavy to walk', 'The hump makes the Camel say “Humph”', 'The hump hides the Camel from the others'], answer: 0, why: 'He missed three days, so now he can “work now for three days without eating.”' },
      { q: 'The camel is “most ’scruciating idle.” What does “idle” mean?', options: ['Angry', 'Hungry', 'Not doing any work', 'Very clever'], answer: 2, why: 'He “hasn’t done a stroke of work since Monday morning.”' }] },
  { id: 'alice', book: 11, start: 'Alice was beginning to get very tired', end: 'the fall was over.', title: 'Down the Rabbit-Hole', author: 'Lewis Carroll', year: 1865, kind: 'Story', color: 'rose',
    intro: 'The opening of Alice’s Adventures in Wonderland.', blurb: 'A rabbit checks his watch, and Alice stops being bored.',
    prompt: 'You are falling slowly down a very deep well. What is on the shelves as you pass? Write what you see and what you think.',
    questions: [
      { q: 'What finally makes Alice jump up and follow the Rabbit?', options: ['He has pink eyes', 'He talks to himself', 'He takes a watch out of his waistcoat-pocket', 'He calls her name'], answer: 2, why: 'Pink eyes and talking seem “quite natural” to her. The watch is what makes her start to her feet.' },
      { q: 'Why does Alice use the words “Latitude” and “Longitude”?', options: ['She is working out where she will land', 'She thinks they are nice grand words to say', 'Her sister asked her to', 'She read them on a jar'], answer: 1, why: 'The narrator tells us she “had no idea” what they were, “but thought they were nice grand words to say.”' },
      { q: 'What do Alice’s thoughts during the fall tell you about her?', options: ['She is terrified the whole way', 'She is curious and likes to seem clever', 'She is angry with her sister', 'She has done this before'], answer: 1, why: 'She studies the shelves, guesses distances and shows off her lessons, even with nobody listening.' }] },
  { id: 'keller', book: 2397, start: 'The most important day I remember', end: 'a new day to come.', title: 'The Day Everything Had a Name', author: 'Helen Keller', year: 1903, kind: 'True story', color: 'sea',
    intro: 'From The Story of My Life. Helen Keller lost her sight and hearing before she was two. Here she is almost seven. The title is ours. When she calls herself “dumb,” she means unable to speak, an old use of the word that many people now find hurtful.', blurb: 'She can’t see or hear. Then someone spells a word into her hand.',
    prompt: 'Describe a moment when something suddenly made sense to you. Use touch, sound or smell, but not sight.',
    questions: [
      { q: 'What does Keller compare herself to before her education began?', options: ['A broken doll', 'A ship lost in dense fog', 'A closed flower', 'A locked house'], answer: 1, why: '“I was like that ship before my education began, only I was without compass or sounding-line.”' },
      { q: 'What does she understand at the well-house?', options: ['How to pump water', 'That the letters spelled into her hand name real things', 'That her teacher is leaving', 'How to say “water” aloud'], answer: 1, why: 'She had spelled words before without understanding. Now she knows “w-a-t-e-r” means what is flowing over her hand.' },
      { q: 'Why does she cry about the doll only after the well-house?', options: ['She finds out it was expensive', 'Her teacher scolds her', 'She cuts her hand on it', 'Now she understands what she did and feels sorry'], answer: 3, why: 'When she broke it she felt “neither sorrow nor regret.” Afterwards she “realized what I had done.”' }] },
  { id: 'magi', book: 7256, start: 'One dollar and eighty-seven cents.', end: 'They are the magi.', title: 'The Gift of the Magi', author: 'O. Henry', year: 1905, kind: 'Story', color: 'moss',
    blurb: 'Two people, no money, and one day until Christmas.',
    prompt: 'Write the same evening from Jim’s point of view, starting as he climbs the stairs.',
    questions: [
      { q: 'What two possessions are the couple proudest of?', options: ['The flat and the letter-box', 'Jim’s gold watch and Della’s hair', 'The combs and the chain', 'The mirror and the jacket'], answer: 1, why: 'Both are named as things “in which they both took a mighty pride.”' },
      { q: 'What makes the ending ironic?', options: ['Each sold the very thing the other’s gift was for', 'They both forgot to buy a present', 'The gifts were stolen', 'Della’s hair will never grow back'], answer: 0, why: 'She sold her hair to buy a watch chain. He sold the watch to buy combs for her hair.' },
      { q: 'Why does the narrator call them “the wisest”?', options: ['They saved money carefully', 'They guessed each other’s gifts', 'Each gave up what they valued most for the other', 'They returned the presents'], answer: 2, why: 'The gifts can’t be used, but the sacrifice behind them shows how much each is loved.' }] },
  { id: 'wave', book: 5199, start: 'On the tenth night Worsley', end: 'was always\nhappy.', title: 'The Great Wave', author: 'Ernest Shackleton', year: 1919, kind: 'True story', color: 'cobalt',
    intro: 'From South. In 1916, with their ship crushed by Antarctic ice, Shackleton and five others crossed about 800 miles of ocean in a small open boat to find help. The title is ours.', blurb: 'At midnight he thinks the sky is clearing. It isn’t sky.',
    prompt: 'Write about a moment of danger in two parts: one very long sentence, then three very short ones. How does it change the feeling?',
    questions: [
      { q: 'What does Shackleton first think the white line is?', options: ['Land', 'An iceberg', 'A gap of clear sky', 'Another ship'], answer: 2, why: 'He tells the men the sky is clearing before he sees it is “the white crest of an enormous wave.”' },
      { q: '“We felt our boat lifted and flung forward like a cork.” What does this comparison show?', options: ['The boat is well built', 'The boat is tiny and helpless against the sea', 'The boat is moving smoothly', 'The boat is made of cork'], answer: 1, why: 'A cork goes wherever the water throws it. So does the boat.' },
      { q: 'What does “receptacle” mean in “every receptacle that came to our hands”?', options: ['A container that can hold something', 'A rope', 'A piece of clothing', 'A weapon'], answer: 0, why: 'They are flinging water over the side, so they need anything that can scoop and hold it.' }] },
  { id: 'hat', book: 1661, start: 'I had called upon my friend Sherlock Holmes', end: 'Are you satisfied?”', title: 'What the Hat Said', author: 'Arthur Conan Doyle', year: 1892, kind: 'Mystery', color: 'plum',
    intro: 'From The Adventure of the Blue Carbuncle. The title is ours.', blurb: 'One dusty hat. Sherlock Holmes describes its owner.',
    prompt: 'Choose an object near you and deduce three things about its owner. Give the evidence for each.',
    questions: [
      { q: 'How does Holmes know the owner has less money than before?', options: ['The hat is cracked', 'It was an expensive hat three years ago, and he hasn’t bought one since', 'The name inside is faded', 'Peterson told him'], answer: 1, why: 'Good quality, but three years out of date: he could afford it then and can’t now.' },
      { q: 'What does the ink on the stains suggest?', options: ['He is a writer', 'He is careless with pens', 'He still cares how he looks', 'He wants to hide his name'], answer: 2, why: 'He tried to hide the stains, “a sign that he has not entirely lost his self-respect.”' },
      { q: 'Holmes tells Watson he is “too timid in drawing your inferences.” What is an inference?', options: ['A picture of the evidence', 'A conclusion you reach from clues', 'A question for a witness', 'A kind of magnifying lens'], answer: 1, why: 'Watson sees the same clues but won’t say what they mean. Holmes does.' }] },
  { id: 'road', book: 59824, start: 'Two roads diverged', end: 'all the difference.', title: 'The Road Not Taken', author: 'Robert Frost', year: 1916, kind: 'Poem', color: 'lilac', verse: true,
    level: 'Middle', grade: 7, // short words, but the meaning is not simple
    blurb: 'Two paths, one traveler, and a story he plans to tell later.',
    prompt: 'Write about a choice you made and the one you didn’t. Are you sure it made “all the difference”?',
    questions: [
      { q: 'How different are the two roads, really?', options: ['One is much steeper', 'They are worn “really about the same”', 'One is closed', 'One is on the map and one isn’t'], answer: 1, why: 'He first says one was grassier, then admits the passing there “had worn them really about the same.”' },
      { q: 'When will the speaker tell the story “with a sigh”?', options: ['That evening', 'When he comes back to try the other road', 'Far in the future', 'He already has'], answer: 2, why: '“Somewhere ages and ages hence.” He is imagining how he will describe it one day.' },
      { q: 'What does “diverged” mean?', options: ['Went in different directions', 'Were covered with leaves', 'Came to an end', 'Crossed over water'], answer: 0, why: 'One road splits into two that lead away from each other.' }] },
  { id: 'heart', book: 2148, start: 'True!—nervous', end: 'hideous heart!”', title: 'The Tell-Tale Heart', author: 'Edgar Allan Poe', year: 1843, kind: 'Scary story', color: 'ink',
    intro: 'A classic horror story. It includes a murder, described by the murderer.', blurb: 'He insists he isn’t mad. Listen to how he says it.',
    prompt: 'Write a narrator who insists something is true while the reader can tell it isn’t. Never say so directly.',
    questions: [
      { q: 'What does the narrator say made him want to kill the old man?', options: ['His gold', 'An insult', 'His pale blue eye', 'An old quarrel'], answer: 2, why: 'He rules out gold and insults himself: “I think it was his eye! yes, it was this!”' },
      { q: 'Why might a reader not trust this narrator?', options: ['He keeps insisting he is sane while describing something terrible', 'He forgets the old man’s name', 'He says he wasn’t there', 'He tells the story out of order'], answer: 0, why: 'He offers his careful planning as proof of sanity, which convinces us of the opposite. That is an unreliable narrator.' },
      { q: 'What makes him confess at the end?', options: ['The officers find the body', 'A neighbor saw him', 'He believes he hears the heart beating louder and louder', 'The old man wakes'], answer: 2, why: 'The officers are chatting pleasantly. Only he hears the sound, and he cannot bear it.' }] },
  { id: 'douglass', book: 23, start: 'I lived in Master Hugh', end: 'on the part of the master.', title: 'Learning to Read in Secret', author: 'Frederick Douglass', year: 1845, kind: 'True story', color: 'red',
    intro: 'From Narrative of the Life of Frederick Douglass. Douglass was enslaved as a child in Maryland, where teaching him to read was forbidden. The title is ours.', blurb: 'Reading is forbidden, so he trades bread for lessons.',
    prompt: 'Douglass trades bread for “that more valuable bread of knowledge.” What would you give up to learn something? Why?',
    questions: [
      { q: 'How does Douglass get reading lessons after his mistress stops?', options: ['He pays a schoolteacher', 'He gives bread to neighborhood boys, who teach him', 'He finds an answer book', 'His mistress changes her mind'], answer: 1, why: 'He carries bread with him, and the boys give him “that more valuable bread of knowledge.”' },
      { q: 'What does Douglass say slavery did to his mistress?', options: ['It made her wealthy', 'It had no effect on her', 'It turned a kind woman hard and fierce', 'It made her want to teach more people'], answer: 2, why: '“The tender heart became stone, and the lamblike disposition gave way to one of tiger-like fierceness.”' },
      { q: 'Why won’t Douglass name the boys who helped him?', options: ['He has forgotten them', 'It might cause trouble for them', 'They asked for money', 'They never really helped'], answer: 1, why: '“It might embarrass them,” he says, because teaching enslaved people to read was treated as a serious offense.' }] },
];

const curl = t => t.replace(/(^|[\s([—-])"/g, '$1“').replace(/"/g, '”').replace(/(\w)'(\w)/g, '$1’$2').replace(/(^|\s)'(?=\w)/g, '$1‘').replace(/'/g, '’');
const out = [];
for (const { book, start, end, verse, level, grade, ...r } of specs) {
  const raw = readFileSync(`${books}/${book}.txt`, 'utf8').replace(/\r/g, '');
  const a = raw.indexOf(start), z = raw.indexOf(end, a);
  if (a < 0 || z < 0) throw new Error(`${r.id}: could not find the ${a < 0 ? 'start' : 'end'}`);
  const text = curl(raw.slice(a, z + end.length).replace(/\[Illustration[^\]]*\]/g, '').replace(/_([^_]+)_/g, '$1').replace(/--/g, '—').replace(/—-/g, '—').replace(/([\s(])‘scruciat/g, '$1’scruciat'));
  const paras = text.split(/\n\s*\n/).map(p => verse ? p.split('\n').map(l => l.trim()).join('\n').trim() : p.replace(/\s+/g, ' ').trim()).filter(Boolean);
  for (const q of r.questions) if (q.options.length !== 4 || !q.options[q.answer]) throw new Error(`${r.id}: bad question`);
  // Every quotation in a question must really be in the text.
  const flat = s => s.toLowerCase().replace(/[’‘']/g, "'").replace(/\s+/g, ' ');
  const body = flat(paras.join(' '));
  for (const q of r.questions) for (const s of [q.q, q.why, ...q.options]) for (const m of s.matchAll(/“([^”]+)”/g)) if (!body.includes(flat(m[1]).replace(/[.,!?]$/, ''))) console.warn(`${r.id}: not in text: ${m[1]}`);
  out.push({ ...r, source: `https://www.gutenberg.org/ebooks/${book}`, ...await measure(paras, zipf), ...(level && { level, grade }), paras });
}
const order = ['Easier', 'Middle', 'Stretch'];
out.sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level) || a.grade - b.grade);
writeFileSync(root + 'data/readings.json', '[\n' + out.map(r => JSON.stringify(r)).join(',\n') + '\n]\n');
console.table(out.map(({ id, words, grade, rare, level, paras }) => ({ id, words, grade, rare, level, paras: paras.length })));
