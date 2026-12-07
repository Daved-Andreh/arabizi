import { looksEnglish } from './english.js';
import { looksFrench } from './french.js';
import { getLexicon } from './index-lexicon.js';
import { tokenize } from './tokenize.js';
import type { Dialect, ToArabicOptions } from './types.js';

const VOWELS = new Set(['a', 'e', 'i', 'o', 'u']);

type Unit = { kind: 'C'; ar: string; src: string } | { kind: 'V'; run: string };

const DIGIT_APOSTROPHE: Record<string, string> = { "3'": 'غ', "7'": 'خ', "9'": 'ض', "6'": 'ظ' };
const DIGRAPHS: Record<string, string> = { sh: 'ش', ch: 'ش', kh: 'خ', gh: 'غ', th: 'ث', dh: 'ذ' };
// Capital letters used mid-word for emphatic consonants, e.g. "maTar", "Sa7".
const EMPHATIC: Record<string, string> = { T: 'ط', S: 'ص', D: 'ض', Z: 'ظ', H: 'ح' };

function singleConsonant(ch: string, dialect: Dialect): string | undefined {
  switch (ch) {
    case 'b': case 'p': return 'ب';
    case 't': return 'ت';
    case 'd': return 'د';
    case 'r': return 'ر';
    case 'z': return 'ز';
    case 's': return 'س';
    case 'f': case 'v': return 'ف';
    case 'q': return 'ق';
    case 'k': case 'c': return 'ك';
    case 'g': return dialect === 'gulf' ? 'ق' : 'ج';
    case 'j': return 'ج';
    case 'l': return 'ل';
    case 'm': return 'م';
    case 'n': return 'ن';
    case 'h': return 'ه';
    case 'w': return 'و';
    case 'y': return 'ي';
    case 'x': return 'كس';
    case '3': return 'ع';
    case '5': return 'خ';
    case '6': return 'ط';
    case '7': return 'ح';
    case '9': return 'ص';
    case '8': return dialect === 'levantine' ? 'غ' : 'ق';
    default: return undefined;
  }
}

function toUnits(word: string, dialect: Dialect): Unit[] {
  const units: Unit[] = [];
  let i = 0;
  while (i < word.length) {
    const raw = word[i]!;
    const ch = raw.toLowerCase();
    const pair = word.slice(i, i + 2).toLowerCase();

    if (i > 0 && EMPHATIC[raw] && word !== word.toUpperCase()) {
      units.push({ kind: 'C', ar: EMPHATIC[raw]!, src: raw });
      i += 1;
      continue;
    }
    if (DIGIT_APOSTROPHE[pair]) {
      units.push({ kind: 'C', ar: DIGIT_APOSTROPHE[pair]!, src: pair });
      i += 2;
      continue;
    }
    if (DIGRAPHS[pair]) {
      units.push({ kind: 'C', ar: DIGRAPHS[pair]!, src: pair });
      i += 2;
      continue;
    }
    if (VOWELS.has(ch)) {
      let j = i;
      while (j < word.length && VOWELS.has(word[j]!.toLowerCase())) j++;
      units.push({ kind: 'V', run: word.slice(i, j).toLowerCase() });
      i = j;
      continue;
    }
    if (ch === '2') {
      const qaf = dialect === 'levantine' || dialect === 'egyptian';
      const ar = qaf ? 'ق' : i === 0 ? 'أ' : 'ء';
      units.push({ kind: 'C', ar, src: '2' });
      i += 1;
      continue;
    }
    const ar = singleConsonant(ch, dialect);
    if (ar) units.push({ kind: 'C', ar, src: ch });
    // Anything else (stray apostrophes, other digits) is dropped.
    i += 1;
  }
  return units;
}

function initialVowel(run: string): string {
  if (/^(ee|ii|ei|ey|ie)/.test(run)) return 'اي';
  if (/^(ou|oo|uu)/.test(run)) return 'او';
  if (run === 'aa') return 'آ';
  return 'ا';
}

function medialVowel(run: string): string {
  if (run.length === 1) return '';
  if (run === 'aa') return 'ا';
  if (/^(ou|oo|uu|ua|oa)$/.test(run)) return 'و';
  if (/^(ee|ii|ei|ai|ie|ia|ae)$/.test(run)) return 'ي';
  if (run.startsWith('a') && run.length > 2) return 'ا';
  return '';
}

function finalVowel(run: string, prev: Unit | undefined, wordLength: number): string {
  const last = run[run.length - 1]!;
  if (last === 'a') {
    if (run.length >= 2 && /^[ie]/.test(run)) return 'ية';
    const prevAr = prev && prev.kind === 'C' ? prev.ar : '';
    // -na / -ha are suffixes (we/our, her): write alef. Longer nouns ending in -a usually take taa marbuta.
    if (wordLength >= 4 && prevAr !== 'ن' && prevAr !== 'ه' && prevAr !== '') return 'ة';
    return 'ا';
  }
  if (last === 'o' || last === 'u') return 'و';
  return 'ي';
}

/** Rule-based transliteration of a single Arabizi word. */
export function transliterateWord(word: string, dialect: Dialect = 'levantine'): string {
  const units = toUnits(word, dialect);
  let out = '';
  // C a C e/i C  (3aref, nater, raye7, kateb): active participle, first vowel is long.
  const participle =
    units.length === 5 && units[0]!.kind === 'C' && units[1]!.kind === 'V' && (units[1] as { run: string }).run === 'a' &&
    units[2]!.kind === 'C' && units[3]!.kind === 'V' && /^[ei]$/.test((units[3] as { run: string }).run) && units[4]!.kind === 'C';
  for (let k = 0; k < units.length; k++) {
    const u = units[k]!;
    const isFirst = k === 0;
    const isLast = k === units.length - 1;

    if (u.kind === 'C') {
      // Doubled consonant (shadda) -> write once.
      const prevUnit = units[k - 1];
      if (prevUnit && prevUnit.kind === 'C' && prevUnit.ar === u.ar) continue;
      // Word-final "-ah" / "-eh" -> taa marbuta.
      if (
        isLast && u.src === 'h' && k >= 2 && units.length >= 3 &&
        prevUnit?.kind === 'V' && /^[ae]$/.test(prevUnit.run) && units[k - 2]?.kind === 'C'
      ) {
        out += 'ة';
        continue;
      }
      out += u.ar;
      continue;
    }

    // Vowels
    if (isFirst) {
      out += initialVowel(u.run);
      continue;
    }
    if (isLast) {
      // "-ah"/"-eh" handled above; a lone final vowel:
      out += finalVowel(u.run, units[k - 1], word.length);
      continue;
    }
    // Medial: short vowels vanish, long ones are written.
    let v = participle && k === 1 ? 'ا' : medialVowel(u.run);
    // A short i/u/o in a final closed syllable is usually long: ktir, mni7, kif, mabsut, flus.
    const next = units[k + 1];
    if (
      !v && /^[iuo]$/.test(u.run) && k === units.length - 2 && next?.kind === 'C' && next.src !== 'h'
    ) {
      v = u.run === 'i' ? 'ي' : 'و';
    }
    // C i C + final vowel (jdide, kbire, mni7a): the i is long.
    const after = units[k + 2];
    if (
      !v && u.run === 'i' && k === units.length - 3 && k >= 2 && next?.kind === 'C' && after?.kind === 'V' &&
      units[k - 1]?.kind === 'C' && units[k - 2]?.kind === 'C'
    ) {
      v = 'ي';
    }
    out += v;
  }
  return out;
}

const ARTICLE = new Set(['el', 'al', 'il', 'l', 'll']);
const ATTACHING: Record<string, string> = {
  w: 'و', wa: 'و', b: 'ب', bi: 'ب', f: 'ف', '3al': 'عال', '3a': 'ع',
  bel: 'بال', bil: 'بال', fel: 'بال', fil: 'بال', wel: 'وال', wil: 'وال', lal: 'لل',
};
const PREFIXES: Array<[string, string]> = [
  ['wel', 'وال'], ['wil', 'وال'], ['bel', 'بال'], ['bil', 'بال'], ['fel', 'بال'], ['fil', 'بال'],
  ['3al', 'عال'], ['el', 'ال'], ['al', 'ال'], ['il', 'ال'], ['l', 'ال'],
  ['wa', 'و'], ['w', 'و'], ['bi', 'ب'], ['b', 'ب'], ['la', 'ل'], ['fa', 'ف'], ['f', 'ف'],
];

function collapseRepeats(w: string, max: number): string {
  return w.replace(/([a-z])\1{2,}/g, (_m, c: string) => c.repeat(max));
}

interface WordContext {
  dialect: Dialect;
  keepEnglish: boolean;
  keepFrench: boolean;
  lex: Map<string, string>;
  custom: Map<string, string>;
}

/** Returns the Arabic for a word, or null if the word should be left as is. */
function convertWord(raw: string, ctx: WordContext): string | null {
  const lower = raw.toLowerCase();
  if (/^[0-9]+$/.test(lower)) return null;

  const lookup = (w: string) => ctx.custom.get(w) ?? ctx.lex.get(w);
  for (const candidate of [lower, collapseRepeats(lower, 2), collapseRepeats(lower, 1)]) {
    const hit = lookup(candidate);
    if (hit) return hit;
  }
  // 2nd, 5pm, 10k ... are not Arabizi.
  if (/^[0-9]+(st|nd|rd|th|am|pm|k|m|h|s|x|g|gb|mb)$/.test(lower)) return null;
  if (ctx.keepEnglish && looksEnglish(lower)) return null;
  if (ctx.keepFrench && looksFrench(lower)) return null;

  const base = collapseRepeats(lower, 2);
  for (const [p, ar] of PREFIXES) {
    if (base.startsWith(p) && base.length - p.length >= 2) {
      const rest = lookup(base.slice(p.length));
      if (rest) return ar.endsWith('ال') && rest.startsWith('ال') ? ar.slice(0, -2) + rest : ar + rest;
    }
  }
  return transliterateWord(collapseRepeats(raw, 2), ctx.dialect);
}

const PUNCT: Record<string, string> = { '?': '؟', ',': '،', ';': '؛' };

/**
 * Convert Arabizi (Arabic chat alphabet) to Arabic script.
 *
 * @example toArabic('kifak, shou 3am ta3mel?') // 'كيفك، شو عم تعمل؟'
 */
export function toArabic(text: string, options: ToArabicOptions = {}): string {
  const dialect = options.dialect ?? 'levantine';
  const ctx: WordContext = {
    dialect,
    keepEnglish: options.keepEnglish ?? true,
    keepFrench: options.keepFrench ?? true,
    lex: getLexicon(dialect).toArabic,
    custom: new Map(Object.entries(options.words ?? {}).map(([k, v]) => [k.toLowerCase(), v])),
  };
  const arabicPunctuation = options.arabicPunctuation ?? true;
  const tokens = tokenize(text);

  let out = '';
  let lastWasArabic = false;
  let pendingPrefix = '';
  let pendingRaw = '';

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]!;
    if (t.type === 'latin') {
      const lower = t.value.toLowerCase();
      const next = tokens[i + 1];
      const after = tokens[i + 2];
      const joinsNext = next?.type === 'space' && /^ $/.test(next.value) && after?.type === 'latin';
      // "el bet" -> "البيت", "w enta" -> "وانت": attach to the following word.
      if (joinsNext && (ARTICLE.has(lower) || ATTACHING[lower]) && !ctx.custom.has(lower)) {
        pendingPrefix += ARTICLE.has(lower) ? 'ال' : ATTACHING[lower]!;
        pendingRaw += t.value + next.value;
        i += 1; // skip the space
        continue;
      }
      const ar = convertWord(t.value, ctx);
      if (ar === null) {
        out += pendingRaw + t.value;
        lastWasArabic = false;
      } else {
        let word = ar;
        if (pendingPrefix.endsWith('ال') && word.startsWith('ال')) word = word.slice(2);
        out += pendingPrefix + word;
        lastWasArabic = true;
      }
      pendingPrefix = '';
      pendingRaw = '';
      continue;
    }
    if (pendingPrefix) {
      out += pendingPrefix;
      pendingPrefix = '';
      pendingRaw = '';
    }
    if (t.type === 'other' && arabicPunctuation && lastWasArabic && PUNCT[t.value]) {
      out += PUNCT[t.value];
      continue;
    }
    if (t.type === 'arabic') lastWasArabic = true;
    out += t.value;
  }
  return out + pendingPrefix;
}
