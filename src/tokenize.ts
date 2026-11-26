export type TokenType = 'latin' | 'arabic' | 'space' | 'protected' | 'other';

export interface Token {
  type: TokenType;
  value: string;
}

// URLs, emails, @mentions, #hashtags, and emoji-free code-ish things stay as they are.
const PROTECTED = /^(?:https?:\/\/\S+|www\.\S+|\S+@\S+\.\S+|[@#][\w؀-ۿ]+)$/i;
const PIECES =
  /([A-Za-z0-9]+(?:'[A-Za-z0-9]*)*)|([ء-غـ-ْٰٱ-ۓ]+)|(\s+)|([\s\S])/gu;

export function tokenize(text: string): Token[] {
  const out: Token[] = [];
  for (const chunk of text.split(/(\s+)/)) {
    if (!chunk) continue;
    if (/^\s+$/.test(chunk)) {
      out.push({ type: 'space', value: chunk });
      continue;
    }
    const trimmed = chunk.replace(/[.,!?;:)\]]+$/, '');
    if (PROTECTED.test(trimmed)) {
      out.push({ type: 'protected', value: trimmed });
      const rest = chunk.slice(trimmed.length);
      for (const ch of rest) out.push({ type: 'other', value: ch });
      continue;
    }
    for (const m of chunk.matchAll(PIECES)) {
      if (m[1]) out.push({ type: 'latin', value: m[1] });
      else if (m[2]) out.push({ type: 'arabic', value: m[2] });
      else if (m[3]) out.push({ type: 'space', value: m[3] });
      else out.push({ type: 'other', value: m[4]! });
    }
  }
  return out;
}

/** Strip diacritics and tatweel; unify alef/yaa/taa-marbuta forms for lookups. */
export function normalizeArabicKey(s: string): string {
  return s
    .replace(/[ً-ْٰـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');
}
