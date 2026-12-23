// Paintings to copy without the obvious words, and passages that paint themselves.
// `secret` is the sentence behind each picture. `answer` proves it can be done without the banned words.
export const COPIES = [
  { id: 'soft-rain', title: 'Barely raining', start: 'There is a house on the hill. ', secret: 'There is a house on the hill. A drizzle.', ban: ['rain', 'raining', 'rainy', 'raindrop', 'rainfall', 'wet'], answer: 'A drizzly afternoon.' },
  { id: 'big-wind', title: 'Hold on to your hat', start: 'A tree on the hill. ', secret: 'A tree on the hill. A gale.', ban: ['wind', 'windy', 'blow', 'blowing', 'blew', 'storm', 'stormy'], answer: 'It is howling.' },
  { id: 'low-light', title: 'Nearly night', start: 'A house and a tree. ', secret: 'A house and a tree. Dusk.', ban: ['night', 'dark', 'evening', 'sunset', 'dusk'], answer: 'Dim, warm twilight.' },
  { id: 'white', title: 'White over everything', start: 'A house and a tree. ', secret: 'A house and a tree. A blizzard.', ban: ['snow', 'snowy', 'snowing', 'winter', 'blizzard', 'white'], answer: 'A whiteout.' },
  { id: 'no-one', title: 'No one lives here', start: 'A house and a tree. ', secret: 'A house and a tree. Desolate.', ban: ['old', 'empty', 'dead', 'sad', 'desolate', 'broken'], answer: 'Forsaken.' },
  { id: 'wrong', title: 'Something is wrong', start: 'A house and a tree. ', secret: 'A house and a tree. Eerie.', ban: ['scary', 'spooky', 'creepy', 'dark', 'night', 'eerie', 'haunted'], answer: 'Uncanny.' },
  { id: 'good-day', title: 'The best day of the year', start: 'A house and a tree. ', secret: 'A house and a tree. Glorious.', ban: ['happy', 'nice', 'good', 'sunny', 'beautiful', 'glorious'], answer: 'Magnificent.' },
  { id: 'too-hot', title: 'Too hot to move', start: 'A tree on the hill. ', secret: 'A tree on the hill. Scorching.', ban: ['hot', 'heat', 'summer', 'sun', 'sunny', 'scorching', 'desert'], answer: 'Sweltering and parched.' },
  { id: 'left-alone', title: 'Left for too long', start: 'A house on the hill. ', secret: 'A house on the hill. Derelict.', ban: ['old', 'broken', 'ruined', 'abandoned', 'derelict'], answer: 'Dilapidated.' },
  { id: 'end-storm', title: 'The end of the world', start: 'A house and a tree. ', secret: 'A house and a tree. A tempest.', ban: ['storm', 'stormy', 'rain', 'wind', 'thunder', 'lightning', 'thunderstorm', 'tempest'], answer: 'A tempestuous sky.' },
];

export const PASSAGES = [
  { id: 'usher', title: 'The Fall of the House of Usher', author: 'Edgar Allan Poe, 1839', book: 932, parts: ['During the whole of a dull, dark, and soundless day in the autumn of the year, when the clouds hung oppressively low in the heavens,', 'I had been passing alone, on horseback, through a singularly dreary tract of country;', 'and at length found myself, as the shades of the evening drew on, within view of the melancholy House of Usher.'] },
  { id: 'garden', title: 'The Secret Garden', author: 'Frances Hodgson Burnett, 1911', book: 113, before: 'A tempest over the moor.', parts: ['The rainstorm had ended and the gray mist and clouds had been swept away in the night by the wind.', 'The wind itself had ceased and a brilliant, deep blue sky arched high over the moorland.'] },
  { id: 'willows', title: 'The Wind in the Willows', author: 'Kenneth Grahame, 1908', book: 289, before: 'A tree.', parts: ['It was a cold still afternoon with a hard steely sky overhead, when he slipped out of the warm parlour into the open air.', 'The country lay bare and entirely leafless around him,', 'and he thought that he had never seen so far and so intimately into the insides of things as on that winter day when Nature was deep in her annual slumber…'] },
  { id: 'dracula', title: 'Dracula', author: 'Bram Stoker, 1897', book: 345, before: 'The sea. A boat.', parts: ['…masses of sea-fog came drifting inland—white, wet clouds, which swept by in ghostly fashion,', 'At times the mist cleared, and the sea for some distance could be seen in the glare of the lightning,', 'which now came thick and fast, followed by such sudden peals of thunder that the whole sky overhead seemed trembling under the shock of the footsteps of the storm.'] },
];
