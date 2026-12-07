export type Dialect = 'levantine' | 'gulf' | 'egyptian' | 'msa';

export interface ToArabicOptions {
  /** Dialect conventions for ambiguous digits/letters (2, 8, g). Default: "levantine". */
  dialect?: Dialect;
  /** Leave common English words (and words that look English) untouched. Default: true. */
  keepEnglish?: boolean;
  /** Leave common French words and phrases in Latin script. Default: true. */
  keepFrench?: boolean;
  /** Convert ? , ; to ؟ ، ؛ . Default: true. */
  arabicPunctuation?: boolean;
  /** Extra or overriding words: { arabizi: arabic }. */
  words?: Record<string, string>;
}

export interface ToArabiziOptions {
  /** Dialect conventions (ق → 2 / g / q, final ة → e / a). Default: "levantine". */
  dialect?: Dialect;
  /** "digits" uses 3 7 5 2 (chat style); "letters" uses h kh q where possible. Default: "digits". */
  style?: 'digits' | 'letters';
  /** Convert ؟ ، ؛ to ? , ; . Default: true. */
  latinPunctuation?: boolean;
  /** Extra or overriding words: { arabic: arabizi }. */
  words?: Record<string, string>;
}
