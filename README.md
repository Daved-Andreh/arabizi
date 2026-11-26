# arabizi

**Convert Arabizi (Arabic chat alphabet, Franco-Arabic, "3arabizi") to Arabic script — and back.**
Offline, zero dependencies, dialect-aware. Works in Node, Deno, Bun, browsers and Cloudflare Workers.

```js
import { toArabic, toArabizi } from 'arabizi';

toArabic('kifak, shou 3am ta3mel?');
// → 'كيفك، شو عم تعمل؟'

toArabizi('إن شاء الله منشوف بعض بكرا');
// → 'inshallah menshouf b3d bukra'
```

## Why

Millions of people in Lebanon, the Gulf, Egypt and the diaspora type Arabic with Latin letters and digits
(`3` = ع, `7` = ح, `2` = ء/ق, `5` = خ). Chatbots, search, moderation and analytics tools usually treat it as
broken English. Most existing tools are research models, online APIs, or single-direction letter swaps.

`arabizi` is a small, fast library you can drop into any JavaScript project:

- **Both directions**: Arabizi → Arabic and Arabic → Arabizi
- **Dialect-aware**: Levantine (default), Gulf, Egyptian, MSA. `8` is غ in Beirut and ق in Kuwait; `g` is ج or ق.
- **Dictionary + rules**: ~300 common chat words spelled the ways people actually type them, plus a rule engine for everything else
- **Mixed text friendly**: keeps English words, URLs, emails, @mentions, #hashtags and numbers like `3pm` untouched
- **Handles chat habits**: `kteeeeer` → كتير, `el bet` → البيت, `w enta` → وانت, `3al bet` → عالبيت
- **Detection**: `isArabizi()` tells you whether a message is Arabizi before you route it
- **CLI included**

## Install

```bash
npm install arabizi
```

## Usage

### Arabizi → Arabic

```js
import { toArabic } from 'arabizi';

toArabic('yalla bas khalas, bshoufak bukra inshallah');
// 'يلا بس خلص، بشوفك بكرا إن شاء الله'

toArabic('el meeting ba3d el dohr, ok?');
// 'el meeting بعد الضهر، ok?'   ← English stays English

toArabic('shlonak? zein wayed', { dialect: 'gulf' });
// 'شلونك؟ زين وايد'

toArabic('fadi ra7 yeje', { words: { fadi: 'فادي' } });
// custom words for names, brands and domain terms
```

| Option              | Default       | Description                                                       |
| ------------------- | ------------- | ----------------------------------------------------------------- |
| `dialect`           | `'levantine'` | `'levantine' \| 'gulf' \| 'egyptian' \| 'msa'`                    |
| `keepEnglish`       | `true`        | Leave common English words untouched                              |
| `arabicPunctuation` | `true`        | Turn `? , ;` into `؟ ، ؛` after Arabic words                     |
| `words`             | `{}`          | Your own `{ arabizi: arabic }` entries; these win over built-ins |

### Arabic → Arabizi

```js
import { toArabizi } from 'arabizi';

toArabizi('كيفك، شو عم تعمل؟');                       // 'kifak, shou 3am ta3mel?'
toArabizi('قلبي معك', { dialect: 'gulf' });            // 'galbi ma3ak'
toArabizi('مرحبا حبيبي', { style: 'letters' });        // 'marhaba habibi'
toArabizi('كِتَاب');                                    // 'kitab' (uses diacritics when present)
```

| Option             | Default       | Description                                               |
| ------------------ | ------------- | --------------------------------------------------------- |
| `dialect`          | `'levantine'` | Affects ق (2 / g / q), ة (e / a), ذ, ص, ط                 |
| `style`            | `'digits'`    | `'digits'` (7, 5, 3) or `'letters'` (h, kh)               |
| `latinPunctuation` | `true`        | Turn `؟ ، ؛` into `? , ;`                                 |
| `words`            | `{}`          | Your own `{ arabic: arabizi }` entries                    |

### Detection

```js
import { isArabizi, arabiziScore } from 'arabizi';

isArabizi('kifak shou 3am ta3mel');   // true
isArabizi('see you at 3pm');          // false

arabiziScore('ana 3am ekol pizza');
// { score: 0.5, words: 4, arabiziWords: ['ana', '3am'] }
```

### Single words

`transliterateWord(word, dialect)` and `romanizeWord(word, dialect, style)` run only the rule engine,
without the dictionary.

### CLI

```bash
npx arabizi "kifak, shou 3am ta3mel?"      # كيفك، شو عم تعمل؟
npx arabizi "شو عم تعمل"                   # shou 3am ta3mel
echo "shlonak" | npx arabizi -d gulf        # شلونك
npx arabizi --letters "حبيبي"               # habibi
```

## Use with a chatbot

Normalize incoming messages before they reach your model or intent matcher:

```js
import { isArabizi, toArabic } from 'arabizi';

function normalize(message) {
  return isArabizi(message) ? toArabic(message) : message;
}
```

## Character map

| Arabizi | Arabic | Notes                                  |
| ------- | ------ | -------------------------------------- |
| `2`     | ق / ء  | ق in Levantine & Egyptian, ء elsewhere |
| `3`     | ع      |                                        |
| `3'`    | غ      |                                        |
| `5`     | خ      | also `7'`, `kh`                        |
| `6`     | ط      | `6'` = ظ                               |
| `7`     | ح      |                                        |
| `8`     | غ / ق  | غ in Levantine, ق elsewhere            |
| `9`     | ص      | `9'` = ض                               |
| `sh` `ch` | ش    |                                        |
| `gh`    | غ      |                                        |
| `g`     | ج / ق  | ق in Gulf                              |

## Limitations

Arabizi has no fixed spelling and drops most short vowels, so the rule engine guesses for words it does not know.
Names are a common miss (`fadi` → فدي). Use the `words` option for names and domain terms, and please
contribute common words you see converted wrongly. The dictionary is what makes results good.

## Contributing

The most valuable contribution is **words**: add entries to [`src/lexicon.ts`](src/lexicon.ts) with the spellings
people really use. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT
