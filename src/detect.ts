import { looksEnglish } from './english.js';
import { getLexicon } from './index-lexicon.js';
import { tokenize } from './tokenize.js';

export interface ArabiziScore {
  /** 0..1 share of Latin-script words that look like Arabizi. */
  score: number;
  /** Number of Latin-script words considered. */
  words: number;
  /** Words recognised as Arabizi. */
  arabiziWords: string[];
}

const ARABIZI_DIGIT = /[a-z][2356789]|[2356789][a-z]/i;
const NOT_ARABIZI = /^[0-9]+(st|nd|rd|th|am|pm|k|m|h|s|x|g|gb|mb)$/i;

/** Score how much of a text is written in Arabizi. */
export function arabiziScore(text: string): ArabiziScore {
  const lex = getLexicon('levantine').toArabic;
  const arabiziWords: string[] = [];
  let words = 0;
  for (const t of tokenize(text)) {
    const w = t.value.toLowerCase();
    if (t.type !== 'latin' || /^[0-9]+$/.test(w) || (NOT_ARABIZI.test(w) && !lex.has(w))) continue;
    words++;
    if (ARABIZI_DIGIT.test(w) || (lex.has(w) && !looksEnglish(w))) arabiziWords.push(t.value);
  }
  return { score: words ? arabiziWords.length / words : 0, words, arabiziWords };
}

/** True when a text is likely Arabizi (at least 30% of its Latin words). */
export function isArabizi(text: string, threshold = 0.3): boolean {
  const { score, arabiziWords } = arabiziScore(text);
  return arabiziWords.length > 0 && score >= threshold;
}
