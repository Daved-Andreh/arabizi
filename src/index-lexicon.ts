import { COMMON, EGYPTIAN, GULF, LEBANESE, NAMES, type LexiconEntry } from './lexicon.js';
import { normalizeArabicKey } from './tokenize.js';
import type { Dialect } from './types.js';

export interface LexiconIndex {
  /** arabizi (lowercase) -> arabic */
  toArabic: Map<string, string>;
  /** normalized arabic -> arabizi */
  toArabizi: Map<string, string>;
  /** longest arabic phrase in words */
  maxPhraseWords: number;
}

const cache = new Map<Dialect, LexiconIndex>();

function order(dialect: Dialect): LexiconEntry[][] {
  // The chosen dialect's list comes first, so it wins when a spelling appears in several lists.
  if (dialect === 'gulf') return [GULF, COMMON, NAMES, LEBANESE, EGYPTIAN];
  if (dialect === 'egyptian') return [EGYPTIAN, COMMON, NAMES, LEBANESE, GULF];
  if (dialect === 'msa') return [COMMON, NAMES, LEBANESE, GULF, EGYPTIAN];
  return [LEBANESE, COMMON, NAMES, GULF, EGYPTIAN];
}

export function getLexicon(dialect: Dialect): LexiconIndex {
  const hit = cache.get(dialect);
  if (hit) return hit;
  const toArabic = new Map<string, string>();
  const toArabizi = new Map<string, string>();
  let maxPhraseWords = 1;
  for (const list of order(dialect)) {
    for (const [ar, ...variants] of list) {
      for (const v of variants) {
        const k = v.toLowerCase();
        if (!toArabic.has(k)) toArabic.set(k, ar);
      }
      const key = normalizeArabicKey(ar);
      if (!toArabizi.has(key)) toArabizi.set(key, variants[0]!);
      maxPhraseWords = Math.max(maxPhraseWords, ar.split(' ').length);
    }
  }
  const index = { toArabic, toArabizi, maxPhraseWords };
  cache.set(dialect, index);
  return index;
}
