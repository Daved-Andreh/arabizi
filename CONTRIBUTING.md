# Contributing

Thanks for helping. Every word you add makes conversions better for everyone.

## Adding words (the easiest and most useful contribution)

1. Open [`src/lexicon.ts`](src/lexicon.ts).
2. Add an entry to the right list (`COMMON`, `GULF` or `EGYPTIAN`):

   ```ts
   ['مبسوط', 'mabsout', 'mabsoot', 'mabsut'],
   ```

   - First item: the Arabic word as people would write it.
   - Then the Arabizi spellings, lowercase. **The first spelling is used for Arabic → Arabizi**, so put the most common one first.
3. Add a test case in `test/arabizi.test.ts` if it fixes a sentence that was wrong.
4. Run `npm test`.

Rules:
- Don't add spellings that are also everyday English words (`she`, `man`, `bad`). The test suite checks this.
- One spelling should not point to two different Arabic words in the same list.

## Fixing rules

The rule engine lives in `src/toArabic.ts` (`transliterateWord`) and `src/toArabizi.ts` (`romanizeWord`).
Please include before/after examples in your PR.

## Development

```bash
npm install
npm test          # run tests
npm run typecheck
npm run build
```

## Reporting a wrong conversion

Open an issue with the input, what you got, what you expected, and the dialect.
