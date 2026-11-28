# Contributing

Thanks for helping! Every word you add makes conversions better for everyone, in JavaScript and Python at once.
You don't need to be a programmer: if you speak the dialect, you can help.

## 1. Report a wrong conversion (no coding)

Open the [demo](https://daved-andreh.github.io/arabizi/), type the sentence, and click **Report a wrong conversion**.
It opens an issue with what you typed and what you got already filled in. Just write what it should be.

## 2. Fix a word yourself

All words live in one file: [`data/lexicon.json`](data/lexicon.json). Each line is one word:

```json
["مبسوط", "mabsout", "mabsoot", "mabsut"],
```

- **First item:** the Arabic, the way people write it.
- **Then:** the Arabizi spellings people actually type, in lowercase. **The first spelling is used for Arabic → Arabizi**, so put the most common one first.

The file has four lists: `common` (all dialects, mostly Levantine), `names`, `gulf` and `egyptian`.

| You want to… | Do this |
| --- | --- |
| Fix a wrong word | Find the spelling in the file (Ctrl+F) and move it to the right entry, or change the Arabic |
| Add a missing word | Add a new line to the right list |
| Add another spelling | Add it to the end of that word's line |

You can do all of this **in your browser**: open `data/lexicon.json` on GitHub, click the ✏️ pencil, edit, then click
**Commit changes** (or **Propose changes** if you're not a maintainer, which opens a pull request).

Then add the sentence that was wrong to [`test/cases.json`](test/cases.json) under `toArabic` (or `toArabizi`), so it can never break again:

```json
["dakhlak shou sar ma3ak?", "دخلك شو صار معك؟"],
```

The automatic checks on the pull request will tell you if anything else broke.

### Rules

- Don't add spellings that are also everyday English words (`she`, `bad`, `man`). The tests check this.
- One spelling can't point to two different Arabic words in the same list. If a spelling is ambiguous, keep the more common meaning.
- Lowercase only.

## 3. Work on the code

```bash
npm install
npm test            # JavaScript tests (also runs every sentence in test/cases.json)
npm run sync        # copy data/lexicon.json into the Python package for local Python testing (CI does this for you)
npm run build:demo  # rebuild the demo page's script

pip install -e ./python pytest
pytest python/tests # Python tests, same sentences
```

- Rules for unknown words: `src/toArabic.ts` (`transliterateWord`) and `src/toArabizi.ts` (`romanizeWord`).
- The Python port is in `python/src/arabizi/_core.py` and must give the same results; the shared tests make sure it does.
- Please include before/after examples in your pull request.

## Releasing (maintainers)

1. Bump `version` in `package.json`, `python/pyproject.toml` and `python/src/arabizi/__init__.py`.
2. Run `npm run sync` and `npm run build:demo`, commit and push.
3. On GitHub, create a release with a tag like `v0.3.0`. This publishes to npm and PyPI.
4. Approve the npm version at npmjs.com → **Staged Packages** with your 2FA code.
