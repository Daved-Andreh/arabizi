/**
 * Common English words that show up in mixed Arabizi/English chat.
 * With `keepEnglish: true` (the default) these are left untouched.
 * Words that are also common Arabizi (e.g. "law", "men", "bas") are deliberately NOT here.
 */
export const ENGLISH_WORDS = new Set(
  `
a an the and or but so if then than not no yes yeah yep nope ok okay k kk lol lmao omg btw idk tbh brb pls plz thx thanks thank you u ur
i me my mine we us our you your he him his she her it its they them their this that these those there here
is am are was were be been being do does did done have has had will would can could should shall may might must
what why how who whom which when where
to of in on at for with from by about into over under up down out off again just really very too also only
all any some every each more most less many much few other another same such own
go goes going went gone come comes coming came get gets got getting make made take took see saw seen look know knew
think thought want wanted need needed like liked love loved hate feel felt say said tell told call called text texted
good bad nice cool great fine sure maybe right wrong best better worse happy sad tired busy free late early
time day today tomorrow yesterday tonight now later soon week weekend month year morning night evening
home work office school uni university meeting class exam party birthday dinner lunch breakfast coffee
phone email link file photo pic video voice message msg chat group
bro dude guys man girl boy friend friends babe baby
wow yay oops hey hi hello bye goodbye welcome sorry please
check send sent done wait ready already still next last first deal plan idea project team boss client meeting
whatsapp google instagram insta facebook fb tiktok snap snapchat youtube netflix uber zoom teams
`
    .split(/\s+/)
    .filter(Boolean),
);

const ENGLISH_SUFFIXES = /(tion|sion|ment|ness|ing|ed|ly|ful|less|able|ible)$/;

export function looksEnglish(word: string): boolean {
  const w = word.toLowerCase();
  if (ENGLISH_WORDS.has(w)) return true;
  if (w.length > 3 && w.endsWith('s') && ENGLISH_WORDS.has(w.slice(0, -1))) return true;
  // Arabizi digits mean it is not English.
  if (/[0-9]/.test(w)) return false;
  return w.length >= 6 && ENGLISH_SUFFIXES.test(w);
}
