import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { promisify } from 'node:util';
import test from 'node:test';
import { checkFont, nodeDecoders, LETTERS, FontError } from '@uyghurcommunity/uyghur-fonts/check';

const root = new URL('../', import.meta.url);
const run = promisify(execFile);
const load = (path) => readFile(new URL(path, root));
const decoders = await nodeDecoders();

test('the alphabet has 33 letters: 32 plus the hamza carrier', () => {
  assert.equal(LETTERS.length, 33);
  assert.equal(new Set(LETTERS.map((l) => l.char)).size, 33);
  assert.equal(LETTERS.filter((l) => l.joining === 'R').map((l) => l.char).join(''), 'اەدرزژوۇۆۈۋ');
});

for (const file of ['noto-naskh-arabic-uyghur-400', 'noto-sans-arabic-uyghur-700', 'scheherazade-new-arabic-400']) {
  test(`bundled ${file} sets every Uyghur letter with joined forms`, async () => {
    const r = await checkFont(await load(`fonts/${file}.woff2`), { decoders });
    assert.equal(r.format, 'WOFF2');
    assert.equal(r.verdict, 'ready');
    assert.deepEqual(r.missing.letters, []);
    assert.deepEqual(r.joining.unjoined, []);
    assert.equal(r.joining.lamAlef, true);
    assert.deepEqual(r.missing.punctuation, ['«', '»'], 'quotes come from the separate quotes face');
  });
}

test('the quotes faces carry « and »', async () => {
  const r = await checkFont(await load('fonts/noto-naskh-arabic-quotes-400.woff2'), { decoders });
  assert.equal(r.verdict, 'none');
  assert.ok(!r.missing.punctuation.includes('«') && !r.missing.punctuation.includes('»'));
});

test('TTF and WOFF give the same report for the same font', async () => {
  const ttf = await checkFont(await load('test/fixtures/three-letters.ttf'), { decoders });
  const woff = await checkFont(await load('test/fixtures/three-letters.woff'), { decoders });
  assert.equal(ttf.format, 'TTF');
  assert.equal(woff.format, 'WOFF');
  assert.deepEqual({ ...ttf, format: 0 }, { ...woff, format: 0 });
  assert.equal(ttf.verdict, 'missing');
  assert.equal(ttf.missing.letters.length, 30);
  assert.equal(ttf.joining.lamAlef, false);
});

test('a font without joining rules is partial', async () => {
  const r = await checkFont(await load('test/fixtures/no-joining.ttf'), { decoders });
  assert.equal(r.verdict, 'partial');
  assert.equal(r.joining.unjoined.length, 33);
});

test('unreadable input gives a clear error', async () => {
  await assert.rejects(checkFont(new TextEncoder().encode('not a font at all')), FontError);
  await assert.rejects(checkFont(new Uint8Array(4)), /too small/);
  const woff2 = await load('fonts/noto-sans-arabic-uyghur-400.woff2');
  await assert.rejects(checkFont(woff2), /Brotli/);
});

test('the CLI prints a report and sets the exit status', async () => {
  const bin = new URL('bin/uyghur-font-check.js', root).pathname;
  const ok = await run(process.execPath, [bin, new URL('fonts/noto-sans-arabic-uyghur-400.woff2', root).pathname]);
  assert.match(ok.stdout, /READY/);
  assert.match(ok.stdout, /Letters\s+33\/33/);
  const bad = await run(process.execPath, [bin, '--json', new URL('test/fixtures/three-letters.ttf', root).pathname]).catch((e) => e);
  assert.equal(bad.code, 1);
  assert.equal(JSON.parse(bad.stdout).verdict, 'missing');
});

test('font-reports.json matches the checker for every bundled font', async () => {
  const { SOURCES, summarize } = await import('../scripts/report.mjs');
  const reports = JSON.parse(await load('font-reports.json'));
  for (const source of SOURCES.filter((s) => s.bundled)) {
    const saved = reports.find((r) => r.id === source.id);
    for (const [w, file] of Object.entries(source.files)) {
      const bytes = await load(file);
      assert.deepEqual(saved.weights[w], summarize(await checkFont(bytes, { decoders }), bytes.length), `${file}: run node scripts/report.mjs`);
    }
  }
});

test('text option lists each character the font cannot show, once', async () => {
  const bytes = await load('fonts/noto-naskh-arabic-uyghur-400.woff2');
  const r = await checkFont(bytes, { decoders, text: 'ئۇيغۇرچە Kitab kitab‌ «سۆز»\n' });
  assert.deepEqual(r.text.missing, ['K', 'i', 't', 'a', 'b', 'k', '«', '»']);
  assert.equal((await checkFont(bytes, { decoders })).text, undefined);
  assert.deepEqual((await checkFont(bytes, { decoders, text: 'ئۇيغۇرچە' })).text.missing, []);
});

test('the CLI --text option reports and fails on missing characters', async () => {
  const bin = new URL('bin/uyghur-font-check.js', root).pathname;
  const font = new URL('fonts/noto-sans-arabic-uyghur-400.woff2', root).pathname;
  const ok = await run(process.execPath, [bin, '--text', 'ئۇيغۇرچە', font]);
  assert.match(ok.stdout, /Your text\s+every character shown/);
  const bad = await run(process.execPath, [bin, font, '--text', 'ئۇيغۇر Ö']).catch((e) => e);
  assert.equal(bad.code, 1);
  assert.match(bad.stdout, /cannot show Ö/);
});
