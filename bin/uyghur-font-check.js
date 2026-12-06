#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { checkFont, nodeDecoders, VERDICTS, LETTERS, PUNCTUATION, LATIN, CYRILLIC } from '../check.js';

const HELP = `Usage: uyghur-font-check [--json] [--text "your text"] <font file>...

Checks whether TTF, OTF, WOFF or WOFF2 fonts can set Uyghur text: the 33
Arabic-script letters and their joined forms, the لا ligature, Uyghur
punctuation, and the Latin (ULY) and Cyrillic (USY) letters. With --text,
it also lists the characters of your text that the font cannot show.

Exit status: 0 when every font sets all Uyghur letters with joined forms
(or uses contextual rules the checker cannot read), 1 when a font falls
short, 2 when a file cannot be read.
`;

const args = process.argv.slice(2);
if (!args.length || args.includes('--help') || args.includes('-h')) {
  process.stdout.write(HELP);
  process.exit(args.length ? 0 : 2);
}
const json = args.includes('--json');
const textAt = args.indexOf('--text');
const text = textAt >= 0 ? args[textAt + 1] : undefined;
if (textAt >= 0 && text === undefined) {
  process.stderr.write('--text needs a value, for example --text "ئۇيغۇرچە"\n');
  process.exit(2);
}
const files = args.filter((a, i) => !a.startsWith('--') && (textAt < 0 || i !== textAt + 1));

const share = (missing, all) => (missing.length ? `${all.length - missing.length}/${all.length}, missing ${missing.join(' ')}` : `${all.length}/${all.length}`);
const shareCount = (missing, all) => (missing.length ? `${all.length - missing.length}/${all.length}` : `${all.length}/${all.length}`);

const decoders = await nodeDecoders();
const results = [];
let status = 0;
for (const file of files) {
  try {
    const report = await checkFont(await readFile(file), { decoders, text });
    results.push({ file, ...report });
    if (!['ready', 'unverified'].includes(report.verdict) || report.text?.missing.length) status = Math.max(status, 1);
  } catch (error) {
    results.push({ file, error: error.message });
    status = 2;
  }
}

if (json) {
  process.stdout.write(JSON.stringify(results.length === 1 ? results[0] : results, null, 2) + '\n');
} else {
  for (const r of results) {
    if (r.error) {
      process.stdout.write(`${basename(r.file)}\n  Error: ${r.error}\n\n`);
      continue;
    }
    const name = [r.family, r.style].filter(Boolean).join(' ') || basename(r.file);
    const joined = r.letters.filter((l) => l.joins).length;
    process.stdout.write([
      `${name} (${basename(r.file)}, ${r.format}${r.glyphCount ? `, ${r.glyphCount} glyphs` : ''})`,
      `  ${r.verdict.toUpperCase()}: ${VERDICTS[r.verdict]}`,
      `  Letters         ${share(r.missing.letters, LETTERS)}`,
      `  Joined forms    ${joined}/${LETTERS.length}${r.joining.unjoined.length ? `, check ${r.joining.unjoined.join(' ')}` : ''}`,
      `  Lam-alef (لا)   ${r.joining.lamAlef ? 'yes' : 'not found'}`,
      `  Punctuation     ${share(r.missing.punctuation, PUNCTUATION)}`,
      `  Latin (ULY)     ${shareCount(r.missing.latin, LATIN)}`,
      `  Cyrillic (USY)  ${shareCount(r.missing.cyrillic, CYRILLIC)}`,
      ...(r.text ? [`  Your text       ${r.text.missing.length ? `cannot show ${r.text.missing.join(' ')}` : 'every character shown'}`] : []),
      '',
    ].join('\n') + '\n');
  }
}
process.exitCode = status;
