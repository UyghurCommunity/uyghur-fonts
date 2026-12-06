// Writes font-reports.json, the checker results the specimen site shows for
// each font. Bundled fonts are read from fonts/. ALKATIP Basma is fetched from
// its host, because this package does not ship it.
import { readFile, writeFile } from 'node:fs/promises';
import { checkFont, nodeDecoders } from '../check.js';

const root = new URL('../', import.meta.url);
const decoders = await nodeDecoders();

export const SOURCES = [
  { id: 'alkatip-basma', name: 'ALKATIP Basma', license: 'Uighursoft (see notice)', bundled: false,
    files: { 400: 'https://db.onlinewebfonts.com/t/3c16518f40da2fc2901f37666c0556a7.woff2', 700: 'https://db.onlinewebfonts.com/t/7675459f51597b38938916f2253af895.woff2' } },
  { id: 'scheherazade-new', name: 'Scheherazade New', license: 'OFL-1.1', bundled: true,
    files: { 400: 'fonts/scheherazade-new-arabic-400.woff2', 700: 'fonts/scheherazade-new-arabic-700.woff2' } },
  { id: 'noto-naskh-arabic', name: 'Noto Naskh Arabic', license: 'OFL-1.1', bundled: true,
    files: { 400: 'fonts/noto-naskh-arabic-uyghur-400.woff2', 700: 'fonts/noto-naskh-arabic-uyghur-700.woff2' } },
  { id: 'noto-sans-arabic', name: 'Noto Sans Arabic', license: 'OFL-1.1', bundled: true,
    files: { 400: 'fonts/noto-sans-arabic-uyghur-400.woff2', 700: 'fonts/noto-sans-arabic-uyghur-700.woff2' } },
];

export function summarize(report, bytes) {
  return {
    bytes,
    verdict: report.verdict,
    glyphs: report.glyphCount,
    joined: report.letters.filter((l) => l.joins).length,
    lamAlef: report.joining.lamAlef,
    missing: report.missing,
  };
}

const load = async (src) => (src.startsWith('https:')
  ? new Uint8Array(await (await fetch(src)).arrayBuffer())
  : readFile(new URL(src, root)));

if (import.meta.url === `file://${process.argv[1]}`) {
  const out = [];
  for (const { files, ...font } of SOURCES) {
    const weights = {};
    for (const [w, src] of Object.entries(files)) {
      const bytes = await load(src);
      weights[w] = summarize(await checkFont(bytes, { decoders }), bytes.length);
    }
    out.push({ ...font, weights });
  }
  await writeFile(new URL('font-reports.json', root), JSON.stringify(out, null, 2) + '\n');
  console.log(out.map((f) => `${f.name}: ${f.weights[400].verdict}`).join('\n'));
}
