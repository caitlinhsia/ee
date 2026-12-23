# Dogear

A reading, vocabulary and writing site for ages 11 to 14. It works offline.

- **Shelf:** 11 public-domain readings with levels, three questions each and a writing prompt. You can paste in your own text too.
- **Look up any word:** double-click it (or tap on a phone), choose the meaning that fits and add it to your word bank.
- **Annotate:** four highlighters and margin notes, or switch to Just read.
- **Review:** notecards, match-up, missing word and a typed test. Words come back after 1, 3, 7, 14 and 30 days.
- **Write:** a daily dare using three words from your bank, and a journal.

Everything a reader makes is saved in their own browser. There are no accounts and no server.

## Run it

It is a plain static site with no build step, but it needs a web server (opening `index.html` directly won't work):

```bash
python3 -m http.server 8000
```

To host it, serve this folder as is. On Vercel, choose the "Other" framework preset with no build command.

## Changing things

After editing any file, run this so that visitors get the new version offline:

```bash
node tools/build_sw.mjs
```

- **Readings** are listed in `tools/build_readings.mjs`, which also works out the reading level and checks quotations in the questions.
- **Dictionary** files in `data/dict/` come from `tools/build_dict.py`. Slurs and explicit meanings are filtered out.

## Credits

- Definitions: WordNet, © Princeton University (`data/dict/WORDNET-LICENSE.txt`)
- Word frequencies: [wordfreq](https://github.com/rspeer/wordfreq) by Robyn Speer, CC BY-SA 4.0
- Texts: Project Gutenberg, public domain in the United States
- Fonts: Gabarito and Literata, SIL Open Font License
