/**
 * Common French words that show up in Lebanese chat.
 * With `keepFrench: true` (the default) they stay in Latin script instead of
 * being transliterated into Arabic letters.
 */
export const FRENCH_WORDS = new Set(
  `
je tu il elle on nous vous ils elles me te se lui leur moi toi
le la les un une des de du et ou mais pas ne que qui quoi dont
est suis es sommes etes êtes sont ai as avons avez ont
cest c'est jai j'ai
bien tres très grave demain hier aujourdhui soir matin nuit jour semaine mois annee
merci salut bonjour bonsoir coucou oui non
comme avec pour dans sur sous entre chez sans
aussi encore toujours jamais rien tout tous toute toutes
mon ma mes ton ta tes son sa ses notre votre leurs
ce cet cette ces ca ça
voir vois voit voyons allons va vas vais fait faire fais dit dire
peux peut veux veut sais sait
beaucoup peu plus moins
voiture maison travail temps chose choses
daccord d'accord
quand comment pourquoi parce
jeune vieux grand petit bon mauvais
`.split(/\s+/).filter(Boolean)
);

/** True when the word is a common French word or a French elision such as "c'est". */
export function looksFrench(word: string): boolean {
  const w = word.toLowerCase();
  if (FRENCH_WORDS.has(w)) return true;
  const head = w.split("'")[0];
  return head !== w && head !== undefined && FRENCH_WORDS.has(head);
}
