/**
 * The dictionary lives in data/lexicon.json so the JavaScript and Python
 * packages share one source. Each entry is [arabic, ...arabizi spellings];
 * the first spelling is used when converting Arabic -> Arabizi.
 *
 * Lists: common (shared across dialects), lebanese, names, gulf, egyptian.
 * To add or fix a word, edit data/lexicon.json (see CONTRIBUTING.md).
 */
import data from '../data/lexicon.json';

export type LexiconEntry = readonly [arabic: string, ...arabizi: string[]];

const asEntries = (list: string[][]): LexiconEntry[] => list as unknown as LexiconEntry[];

export const COMMON: LexiconEntry[] = asEntries(data.common);
export const LEBANESE: LexiconEntry[] = asEntries(data.lebanese);
export const NAMES: LexiconEntry[] = asEntries(data.names);
export const GULF: LexiconEntry[] = asEntries(data.gulf);
export const EGYPTIAN: LexiconEntry[] = asEntries(data.egyptian);
