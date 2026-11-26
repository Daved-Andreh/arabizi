import { toArabic, toArabizi } from './index.js';
import type { Dialect } from './types.js';

const HELP = `Usage: arabizi [options] [text...]

Converts Arabizi to Arabic, or Arabic to Arabizi (direction is detected).
Reads from stdin when no text is given.

Options:
  -d, --dialect <name>   levantine (default) | gulf | egyptian | msa
  -r, --reverse          force Arabic -> Arabizi
  -a, --arabic           force Arabizi -> Arabic
      --letters          Arabizi output with letters instead of digits (h, kh, q)
  -h, --help             show this help
`;

async function main() {
  const args = process.argv.slice(2);
  let dialect: Dialect = 'levantine';
  let direction: 'auto' | 'toArabic' | 'toArabizi' = 'auto';
  let style: 'digits' | 'letters' = 'digits';
  const words: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i]!;
    if (a === '-h' || a === '--help') { process.stdout.write(HELP); return; }
    else if (a === '-d' || a === '--dialect') dialect = args[++i] as Dialect;
    else if (a === '-r' || a === '--reverse') direction = 'toArabizi';
    else if (a === '-a' || a === '--arabic') direction = 'toArabic';
    else if (a === '--letters') style = 'letters';
    else words.push(a);
  }
  let input = words.join(' ');
  if (!input) {
    const chunks: Buffer[] = [];
    for await (const c of process.stdin) chunks.push(c as Buffer);
    input = Buffer.concat(chunks).toString('utf8');
  }
  if (direction === 'auto') {
    const arabicChars = (input.match(/[؀-ۿ]/g) ?? []).length;
    const latinChars = (input.match(/[A-Za-z]/g) ?? []).length;
    direction = arabicChars > latinChars ? 'toArabizi' : 'toArabic';
  }
  const out = direction === 'toArabic' ? toArabic(input, { dialect }) : toArabizi(input, { dialect, style });
  process.stdout.write(out.endsWith('\n') ? out : out + '\n');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
