# Dogear

Write a sentence and watch it become a painting. A vocabulary and writing toy for ages 11 to 14 that works offline.

- **Paint:** describe a place and the picture follows as you type: weather, light, mood, seasons and about 30 things you can put on the hill. Put the cursor on a word to swap it for a weaker or stronger one and see the difference.
- **Gallery:** keep your paintings, copy a painting without the obvious words, or watch a passage from a classic paint itself.
- **Library:** 11 public-domain readings with word look-up, highlighting, questions and writing prompts. You can paste in your own text.
- **Words:** a word bank with notecards, match-up, missing word and a typed test.

Everything you make is saved in your own browser. There are no accounts and no server.

## Run it

It is a plain static site with no build step, but it needs a web server (opening `index.html` directly won't work):

```bash
python3 -m http.server 8000
```

To host it, serve this folder as is. On Vercel, choose the "Other" framework preset with no build command.

The live site is https://d0g3ar.vercel.app and is published by pushing to `main`.

## Changing things

After editing any file, run this so that visitors get the new version offline:

```bash
node tools/build_sw.mjs
```

- **What each word paints** is in `js/lexicon.js`. Words that aren't listed are looked up, and the picture follows their definition.
- **How it is drawn** is in `js/scene.js`; pictures to copy and book passages are in `js/challenges.js`.
- **Readings** are listed in `tools/build_readings.mjs`, which also works out the reading level and checks quotations in the questions.
- **Dictionary** files in `data/dict/` come from `tools/build_dict.py`. Slurs and explicit meanings are filtered out.

## Credits

- Definitions: WordNet, © Princeton University (`data/dict/WORDNET-LICENSE.txt`)
- Word frequencies: [wordfreq](https://github.com/rspeer/wordfreq) by Robyn Speer, CC BY-SA 4.0
- Texts: Project Gutenberg, public domain in the United States
- Fonts: Gabarito and Literata, SIL Open Font License

Pictures come from Microsoft's Fluent Emoji (flat), MIT licensed. `tools/build_pictures.py` matches them to about 6,700 nouns through WordNet, writing `data/pictures.json` and `data/nouns.json`.

## AI painting

`api/draw.js` is a Vercel function that asks Claude to draw each scene as an animated SVG. It stays off, and the built-in painter is used, until both of these are set in Vercel under Settings > Environment Variables, followed by a redeploy:

- `ANTHROPIC_API_KEY`: from platform.claude.com. Never put it in this repository. Set a monthly spending limit there too.
- `DOGEAR_PASSCODE`: a phrase people must type before they can paint.
- `DOGEAR_DAILY_LIMIT` (optional, default 60): a rough daily cap, counted separately by each running copy of the function.
