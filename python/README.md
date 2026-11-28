# arabizi-converter (Python)

Convert Arabizi (Arabic chat alphabet / Franco-Arabic, "3arabizi") to Arabic script and back.
Offline, zero dependencies, dialect-aware (Levantine, Gulf, Egyptian, MSA). Install it as `arabizi-converter`, import it as `arabizi`.

**[Try it in your browser](https://daved-andreh.github.io/arabizi/)** · [GitHub](https://github.com/Daved-Andreh/arabizi) · also on [npm](https://www.npmjs.com/package/arabizi)

```bash
pip install arabizi-converter
```

```python
from arabizi import to_arabic, to_arabizi, is_arabizi

to_arabic("kifak, shou 3am ta3mel?")          # 'كيفك، شو عم تعمل؟'
to_arabic("shlonak? zein wayed", dialect="gulf")  # 'شلونك؟ زين وايد'
to_arabic("fadi ra7", words={"fadi": "فادي"})   # your own words win
to_arabizi("إن شاء الله منشوف بعض بكرا")       # 'inshallah menshouf b3d bukra'
to_arabizi("مرحبا حبيبي", style="letters")     # 'marhaba habibi'
is_arabizi("kifak shou 3am ta3mel")            # True
```

Command line:

```bash
arabizi "kifak, shou 3am ta3mel?"
echo "shlonak" | arabizi -d gulf
```

`to_arabic(text, dialect="levantine", keep_english=True, arabic_punctuation=True, words=None)`
`to_arabizi(text, dialect="levantine", style="digits", latin_punctuation=True, words=None)`
`is_arabizi(text, threshold=0.3)`, `arabizi_score(text)`

The Python and JavaScript packages share one dictionary and one test suite, so they give the same results.
Found a wrong conversion? See [CONTRIBUTING.md](https://github.com/Daved-Andreh/arabizi/blob/main/CONTRIBUTING.md). MIT licensed.
