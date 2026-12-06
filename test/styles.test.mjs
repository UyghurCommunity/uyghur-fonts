import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { createRequire } from 'node:module';
import test from 'node:test';
import { build, FAMILIES, STACK } from '../scripts/build-css.mjs';

const require = createRequire(import.meta.url);
const resolve = require.resolve;
const name = '@uyghurcommunity/uyghur-fonts';
const root = new URL('../', import.meta.url);

const facesOf = (css) => Array.from(css.matchAll(/@font-face\s*\{([^}]+)\}/g), ([, face]) => face);
const read = (entry) => readFile(resolve(entry), 'utf8');

test('every committed stylesheet matches the generator', async () => {
  for (const [file, css] of Object.entries(build())) {
    assert.equal(await readFile(new URL(file, root), 'utf8'), css, `${file} is stale: run npm run build`);
  }
});

test('the default import declares separate regular and bold Basma files', async () => {
  assert.equal(resolve(name), resolve(name + '/alkatip-basma.css'));
  const css = await read(name);
  assert.ok(css.includes(`.uyghur-font {\n  font-family: ${STACK};`));
  const [regular, bold] = facesOf(css);
  assert.match(regular, /font-weight: 400;/);
  assert.match(bold, /font-weight: 700;/);
  assert.match(regular, /local\("ALKATIP Basma"\)/);
  assert.match(bold, /local\("ALKATIP Basma Bold"\)/);
  const hosted = [regular, bold].map((f) => /url\("(https:\/\/db\.onlinewebfonts\.com\/t\/[a-f0-9]+\.woff2)"\)/.exec(f)?.[1]);
  assert.ok(hosted.every(Boolean));
  assert.notEqual(hosted[0], hosted[1]);
});

test('local-only imports never reach another host', async () => {
  for (const entry of ['alkatip-basma-local.css', 'uyghur-local.css']) {
    const css = await read(`${name}/${entry}`);
    assert.doesNotMatch(css, /https?:/i, entry);
    assert.doesNotMatch(css, /@import\b/i, entry);
  }
});

test('the fallback stack starts with the bundled open fonts', () => {
  assert.equal(STACK, '"ALKATIP Basma", "Noto Naskh Arabic", "Noto Sans Arabic", Tahoma, Arial, sans-serif');
});

test('every bundled face points at a woff2 file that ships', async () => {
  const pkg = JSON.parse(await readFile(new URL('package.json', root), 'utf8'));
  assert.ok(pkg.files.includes('fonts/'));
  for (const key of [...Object.keys(FAMILIES), 'uyghur']) {
    const css = await read(`${name}/${key}.css`);
    for (const [, file] of css.matchAll(/url\("\.\/(fonts\/[^"]+)"\)/g)) {
      const bytes = await readFile(new URL(file, root));
      assert.equal(bytes.subarray(0, 4).toString('latin1'), 'wOF2', file);
      assert.ok(bytes.length < 100_000, `${file} should stay small`);
    }
  }
});

test('bundled Arabic faces load only for Arabic-script text and quotes', async () => {
  for (const key of Object.keys(FAMILIES)) {
    const faces = facesOf(await read(`${name}/${key}.css`));
    assert.equal(faces.length, 4, key);
    for (const f of faces) {
      assert.match(f, /unicode-range: U\+(0600|00AB)/, key);
      assert.match(f, /font-display: swap;/);
    }
  }
});

test('each bundled family ships its OFL license', async () => {
  for (const key of Object.keys(FAMILIES)) {
    const text = await readFile(new URL(`fonts/OFL-${key}.txt`, root), 'utf8');
    assert.match(text, /SIL Open Font License, Version 1\.1/);
  }
});

test('uyghur.css styles elements marked lang="ug" and leaves Latin and Cyrillic Uyghur alone', async () => {
  const css = await read(`${name}/uyghur.css`);
  assert.match(css, /--uyghur-font-family: "ALKATIP Basma"/);
  assert.match(css, /--uyghur-line-height: 1\.9;/);
  assert.ok(css.includes(':where(.uyghur-font, [lang|="ug" i]:not([lang^="ug-Latn" i], [lang^="ug-Cyrl" i]))'));
  assert.match(css, /letter-spacing: normal;/);
});

test('the Tailwind v3 preset and v4 theme name the same families', async () => {
  const preset = require(`${name}/tailwind-preset`);
  const fonts = preset.theme.extend.fontFamily;
  assert.deepEqual(Object.keys(fonts), ['uyghur', 'uyghur-scheherazade', 'uyghur-naskh', 'uyghur-sans']);
  assert.equal(preset.theme.extend.lineHeight.uyghur, '1.9');
  const theme = await read(`${name}/tailwind-theme.css`);
  for (const key of Object.keys(fonts)) assert.match(theme, new RegExp(`--font-${key}: "`));
  assert.match(theme, /--leading-uyghur: 1\.9;/);
  const quote = (f) => (/\s/.test(f) ? `"${f}"` : f);
  assert.ok(theme.includes(`--font-uyghur: ${fonts.uyghur.map(quote).join(', ')};`));
});
