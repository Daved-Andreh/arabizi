import { describe, expect, it } from 'vitest';
import { COMMON, EGYPTIAN, GULF, LEBANESE, NAMES } from '../src/lexicon.js';
import { ENGLISH_WORDS } from '../src/english.js';
import cases from './cases.json';
import { arabiziScore, isArabizi, romanizeWord, toArabic, toArabizi, transliterateWord } from '../src/index.js';

describe('shared cases (test/cases.json)', () => {
  it.each(cases.toArabic)('toArabic: %s', (input, expected) => expect(toArabic(input)).toBe(expected));
  it.each(cases.toArabicGulf)('toArabic gulf: %s', (input, expected) => expect(toArabic(input, { dialect: 'gulf' })).toBe(expected));
  it.each(cases.toArabizi)('toArabizi: %s', (input, expected) => expect(toArabizi(input)).toBe(expected));
  it.each(cases.toArabiziGulf)('toArabizi gulf: %s', (input, expected) => expect(toArabizi(input, { dialect: 'gulf' })).toBe(expected));
});

describe('toArabic', () => {
  const cases: Array<[string, string]> = [
    ['kifak, shou 3am ta3mel?', 'كيفك، شو عم تعمل؟'],
    ['marhaba habibi, wenak?', 'مرحبا حبيبي، وينك؟'],
    ['ana mni7 el7amdella, w enta?', 'انا منيح الحمد لله، وانت؟'],
    ['bade rou7 3al bet ba3den', 'بدي روح عالبيت بعدين'],
    ['yalla bas khalas, bshoufak bukra inshallah', 'يلا بس خلص، بشوفك بكرا إن شاء الله'],
    ['mabsout ktir lyom', 'مبسوط كتير اليوم'],
    ['el sayyara jdide w 7elwe ktir', 'السيارة جديدة وحلوة كتير'],
    ['wallah ma ba3ref shi', 'والله ما بعرف شي'],
    ['msh 3aref shou baddo', 'مش عارف شو بدو'],
    ['b7ebak ya 2albe', 'بحبك يا قلبي'],
    ['kteeeeer 7elo', 'كتير حلو'],
    ['sa3ah w nos', 'ساعة ونوس'],
  ];
  it.each(cases)('%s', (input, expected) => {
    expect(toArabic(input)).toBe(expected);
  });

  it('handles Gulf words and the Gulf reading of 8 and g', () => {
    expect(toArabic('shlonak? zein wayed', { dialect: 'gulf' })).toBe('شلونك؟ زين وايد');
    expect(toArabic('8al galbi', { dialect: 'gulf' })).toBe('قال قلبي');
  });

  it('handles Egyptian words', () => {
    expect(toArabic('ezayak? 3amel eh?', { dialect: 'egyptian' })).toBe('ازيك؟ عامل ايه؟');
  });

  it('reads 8 as غ in Levantine and ق in Gulf', () => {
    expect(transliterateWord('8ali', 'levantine')).toBe('غلي');
    expect(transliterateWord('8ali', 'gulf')).toBe('قلي');
  });

  it('keeps English words, URLs, mentions and numbers', () => {
    expect(toArabic('el meeting ba3d el dohr, ok?')).toBe('el meeting بعد الضهر، ok?');
    expect(toArabic('check https://example.com w @rami')).toBe('check https://example.com و @rami');
    expect(toArabic('ana jeye 3pm')).toBe('انا جاي 3pm');
    expect(toArabic('3andi 2026 ideas')).toBe('عندي 2026 ideas');
  });

  it('can convert everything when keepEnglish is false', () => {
    expect(toArabic('ok', { keepEnglish: false })).toBe('اك');
  });

  it('supports custom words', () => {
    expect(toArabic('fadi ra7', { words: { fadi: 'فادي' } })).toBe('فادي رح');
  });

  it('keeps French phrases in Latin script', () => {
    expect(toArabic("c'est pas grave")).toBe("c'est pas grave");
    expect(toArabic('on se voit demain')).toBe('on se voit demain');
    expect(toArabic('merci ktir')).toBe('ميرسي كتير');
  });

  it('can transliterate French when keepFrench is false', () => {
    expect(toArabic("c'est pas grave", { keepFrench: false })).toMatch(/[\u0600-\u06FF]/);
  });

  it('can leave punctuation alone', () => {
    expect(toArabic('kifak?', { arabicPunctuation: false })).toBe('كيفك?');
  });

  it('applies the rule engine to unknown words', () => {
    expect(transliterateWord('flous')).toBe('فلوس');
    expect(transliterateWord('3arabia')).toBe('عربية');
    expect(transliterateWord('3aref')).toBe('عارف');
    expect(transliterateWord('ma3ha')).toBe('معها');
    expect(transliterateWord("3'ali")).toBe('غلي');
    expect(transliterateWord('maTar')).toBe('مطر');
  });
});

describe('toArabizi', () => {
  it('converts common Levantine sentences', () => {
    expect(toArabizi('كيفك، شو عم تعمل؟')).toBe('kifak, shou 3am ta3mel?');
    expect(toArabizi('مرحبا حبيبي')).toBe('marhaba 7abibi');
    expect(toArabizi('إن شاء الله منشوف بعض بكرا')).toBe('inshallah menshouf b3d bukra');
    expect(toArabizi('الحمد لله')).toBe('el7amdella');
  });

  it('respects dialect', () => {
    expect(toArabizi('قلبي معك', { dialect: 'gulf' })).toBe('galbi ma3ak');
    expect(toArabizi('قهوة', { dialect: 'gulf' })).toBe('gahwa');
    expect(toArabizi('قهوة')).toBe('2ahwe');
  });

  it('supports the letters style', () => {
    expect(toArabizi('مرحبا حبيبي', { style: 'letters' })).toBe('marhaba habibi');
  });

  it('uses diacritics when present', () => {
    expect(romanizeWord('كِتَاب')).toBe('kitab');
  });

  it('converts Arabic-Indic digits and punctuation', () => {
    expect(toArabizi('عندي ٣ ولاد؟')).toBe('3ande 3 wled?');
  });

  it('supports custom words', () => {
    expect(toArabizi('فادي', { words: { فادي: 'fadi' } })).toBe('fadi');
  });
});

describe('detection', () => {
  it('detects Arabizi', () => {
    expect(isArabizi('kifak shou 3am ta3mel')).toBe(true);
    expect(isArabizi('ana 3am ekol pizza with friends')).toBe(true);
  });
  it('does not flag plain English', () => {
    expect(isArabizi('how are you today')).toBe(false);
    expect(isArabizi('see you at 3pm on the 2nd')).toBe(false);
  });
  it('reports the words it recognised', () => {
    expect(arabiziScore('ana 3am ekol pizza').arabiziWords).toEqual(['ana', '3am', 'ekol']);
  });
});

describe('lexicon hygiene', () => {
  const all = [...COMMON, ...LEBANESE, ...NAMES, ...GULF, ...EGYPTIAN];
  it('keeps common and lebanese separate (no word in both)', () => {
    const lebanese = new Set(LEBANESE.map(([ar]) => ar));
    expect(COMMON.map(([ar]) => ar).filter((ar) => lebanese.has(ar))).toEqual([]);
  });
  it('has lowercase spellings only', () => {
    for (const [, ...variants] of all) for (const v of variants) expect(v).toBe(v.toLowerCase());
  });
  it('does not overlap with the English word list', () => {
    const clash = all.flatMap(([, ...v]) => v).filter((v) => ENGLISH_WORDS.has(v));
    expect(clash).toEqual([]);
  });
  it('does not map the same spelling to two words within one list', () => {
    for (const list of [COMMON, LEBANESE, NAMES, GULF, EGYPTIAN]) {
      const seen = new Map<string, string>();
      const dupes: string[] = [];
      for (const [ar, ...variants] of list) {
        for (const v of variants) {
          if (seen.has(v) && seen.get(v) !== ar) dupes.push(`${v}: ${seen.get(v)} / ${ar}`);
          seen.set(v, ar);
        }
      }
      expect(dupes).toEqual([]);
    }
  });
});
