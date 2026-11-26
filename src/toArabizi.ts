import { getLexicon } from './index-lexicon.js';
import { normalizeArabicKey, tokenize, type Token } from './tokenize.js';
import type { Dialect, ToArabiziOptions } from './types.js';

type Style = 'digits' | 'letters';

const FATHA = 'َ', DAMMA = 'ُ', KASRA = 'ِ', SUKUN = 'ْ', SHADDA = 'ّ';
const TANWEEN: Record<string, string> = { 'ً': 'an', 'ٌ': 'un', 'ٍ': 'in' };
const HARAKAT: Record<string, string> = { [FATHA]: 'a', [DAMMA]: 'u', [KASRA]: 'i' };

function consonant(ch: string, dialect: Dialect, style: Style): string | undefined {
  const lev = dialect === 'levantine';
  const egy = dialect === 'egyptian';
  const gulf = dialect === 'gulf';
  const digits = style === 'digits';
  switch (ch) {
    case 'ب': return 'b';
    case 'ت': return 't';
    case 'ث': return 'th';
    case 'ج': return egy ? 'g' : 'j';
    case 'ح': return digits ? '7' : 'h';
    case 'خ': return digits ? '5' : 'kh';
    case 'د': return 'd';
    case 'ذ': return lev || egy ? 'z' : 'dh';
    case 'ر': return 'r';
    case 'ز': return 'z';
    case 'س': return 's';
    case 'ش': return 'sh';
    case 'ص': return digits && !lev && !egy ? '9' : 's';
    case 'ض': return 'd';
    case 'ط': return digits && !lev && !egy ? '6' : 't';
    case 'ظ': return 'z';
    case 'ع': return '3';
    case 'غ': return digits && gulf ? "3'" : 'gh';
    case 'ف': return 'f';
    case 'ق':
      if (gulf) return 'g';
      if (dialect === 'msa') return 'q';
      return digits ? '2' : 'q';
    case 'ك': return 'k';
    case 'ل': return 'l';
    case 'م': return 'm';
    case 'ن': return 'n';
    case 'ه': return 'h';
    case 'ء': case 'ؤ': case 'ئ': return digits ? '2' : "'";
    default: return undefined;
  }
}

interface Letter {
  ch: string;
  marks: string;
}

function splitLetters(word: string): Letter[] {
  const letters: Letter[] = [];
  for (const ch of word.replace(/ـ/g, '')) {
    if (/[ً-ْٰ]/.test(ch)) {
      if (letters.length) letters[letters.length - 1]!.marks += ch;
    } else {
      letters.push({ ch, marks: '' });
    }
  }
  return letters;
}

const LONG = new Set(['ا', 'و', 'ي', 'ى', 'آ']);

/** Rule-based romanization of a single Arabic word. */
export function romanizeWord(word: string, dialect: Dialect = 'levantine', style: Style = 'digits'): string {
  const lev = dialect === 'levantine';
  let letters = splitLetters(word);
  let out = '';

  // Definite article
  if (letters.length > 3 && letters[0]!.ch === 'ا' && letters[1]!.ch === 'ل') {
    out += lev || dialect === 'egyptian' ? 'el' : 'al';
    letters = letters.slice(2);
  }

  const vowelFrom = (marks: string): string => {
    for (const m of marks) {
      if (TANWEEN[m]) return TANWEEN[m]!;
      if (HARAKAT[m]) return HARAKAT[m]!;
    }
    return '';
  };

  for (let i = 0; i < letters.length; i++) {
    const { ch, marks } = letters[i]!;
    const prev = letters[i - 1];
    const next = letters[i + 1];
    const first = i === 0 && out === '';
    const last = i === letters.length - 1;
    const prevVowelMark = prev ? vowelFrom(prev.marks) : '';
    const prevIsLong = prev ? LONG.has(prev.ch) : false;

    switch (ch) {
      case 'ا':
        if (prevVowelMark === 'a') break; // already written as fatha
        out += 'a';
        break;
      case 'آ':
        out += first ? 'a' : style === 'digits' ? '2a' : "'a";
        break;
      case 'أ':
        out += first ? (vowelFrom(marks) || 'a') : style === 'digits' ? '2' : "'";
        if (first) continue;
        break;
      case 'إ':
        out += first ? (lev ? 'e' : 'i') : style === 'digits' ? '2' : "'";
        if (first) continue;
        break;
      case 'ى':
        out += 'a';
        break;
      case 'ة':
        out += lev ? 'e' : 'a';
        break;
      case 'و': {
        const asConsonant = first || prevIsLong || next?.ch === 'ا' || next?.ch === 'ة' || vowelFrom(marks) !== '' || marks.includes(SHADDA);
        if (asConsonant && !(prevVowelMark === 'u')) out += 'w';
        else if (prevVowelMark === 'u') { /* long u already written */ }
        else out += last ? (lev ? 'o' : 'u') : lev ? 'ou' : 'u';
        break;
      }
      case 'ي': {
        const asConsonant = first || prevIsLong || next?.ch === 'ا' || next?.ch === 'ة' || vowelFrom(marks) !== '' || marks.includes(SHADDA);
        if (asConsonant && !(prevVowelMark === 'i')) out += 'y';
        else if (prevVowelMark === 'i') { /* long i already written */ }
        else out += last ? (lev ? 'e' : 'i') : 'i';
        break;
      }
      default: {
        const c = consonant(ch, dialect, style);
        out += c ?? ch;
      }
    }
    if (marks.includes(SHADDA)) {
      const c = consonant(ch, dialect, style);
      if (c && c.length === 1) out += c;
      else if (ch === 'و') out += 'w';
      else if (ch === 'ي') out += 'y';
    }
    if (!marks.includes(SUKUN)) out += vowelFrom(marks);
  }
  return out;
}

const PREFIXES: Array<[string, string]> = [
  ['وال', 'wel'], ['بال', 'bel'], ['فال', 'fel'], ['ال', 'el'], ['و', 'w'], ['ب', 'b'], ['ل', 'l'], ['ف', 'f'],
];

const PUNCT: Record<string, string> = { '؟': '?', '،': ',', '؛': ';' };

function lettersStyle(s: string): string {
  return s.replace(/3'/g, 'gh').replace(/7'/g, 'kh').replace(/7/g, 'h').replace(/5/g, 'kh')
    .replace(/9/g, 's').replace(/6/g, 't').replace(/2/g, "'");
}

/**
 * Convert Arabic script to Arabizi.
 *
 * @example toArabizi('كيفك، شو عم تعمل؟') // 'kifak, shou 3am ta3mel?'
 */
export function toArabizi(text: string, options: ToArabiziOptions = {}): string {
  const dialect = options.dialect ?? 'levantine';
  const style: Style = options.style ?? 'digits';
  const latinPunctuation = options.latinPunctuation ?? true;
  const { toArabizi: lex, maxPhraseWords } = getLexicon(dialect);
  const custom = new Map(Object.entries(options.words ?? {}).map(([k, v]) => [normalizeArabicKey(k), v]));
  const lookup = (key: string) => {
    const c = custom.get(key);
    if (c !== undefined) return c;
    const hit = lex.get(key);
    return hit === undefined ? undefined : style === 'letters' ? lettersStyle(hit) : hit;
  };

  const tokens: Token[] = tokenize(text);
  let out = '';
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]!;
    if (t.type === 'arabic') {
      // Longest phrase match first: "ان شاء الله" -> "inshallah"
      let matched = false;
      for (let n = maxPhraseWords; n >= 2 && !matched; n--) {
        const words: string[] = [];
        let j = i;
        for (; words.length < n && j < tokens.length; j += 2) {
          if (tokens[j]?.type !== 'arabic') break;
          words.push(normalizeArabicKey(tokens[j]!.value));
          if (words.length < n && !(tokens[j + 1]?.type === 'space' && tokens[j + 1]!.value === ' ')) break;
        }
        if (words.length === n) {
          const hit = lookup(words.join(' '));
          if (hit) {
            out += hit;
            i = j - 2;
            matched = true;
          }
        }
      }
      if (matched) continue;

      const key = normalizeArabicKey(t.value);
      let word = lookup(key);
      if (word === undefined) {
        for (const [p, lat] of PREFIXES) {
          if (key.startsWith(p) && key.length - p.length >= 2) {
            const rest = lookup(key.slice(p.length));
            if (rest) {
              word = lat + rest;
              break;
            }
          }
        }
      }
      out += word ?? romanizeWord(t.value, dialect, style);
      continue;
    }
    if (t.type === 'other') {
      if (latinPunctuation && PUNCT[t.value]) { out += PUNCT[t.value]; continue; }
      const code = t.value.charCodeAt(0);
      if (code >= 0x0660 && code <= 0x0669) { out += String(code - 0x0660); continue; }
      if (code >= 0x06f0 && code <= 0x06f9) { out += String(code - 0x06f0); continue; }
    }
    out += t.value;
  }
  return out;
}
