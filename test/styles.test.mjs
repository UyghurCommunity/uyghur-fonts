import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import test from 'node:test';

const resolve = createRequire(import.meta.url).resolve;
const name = '@uyghurcommunity/uyghur-fonts';

async function readFaces(entry) {
  const css = await readFile(resolve(entry), 'utf8');
  const faces = Array.from(css.matchAll(/@font-face\s*\{([^}]+)\}/g), ([, face]) => face);
  assert.match(css, /\.uyghur-font\s*\{\s*font-family:\s*"ALKATIP Basma", Tahoma, Arial, sans-serif;/);
  assert.deepEqual(faces.map((face) => /font-weight:\s*(\d+);/.exec(face)?.[1]), ['400', '700']);
  for (const face of faces) {
    assert.match(face, /font-family:\s*"ALKATIP Basma";/);
    assert.match(face, /font-display:\s*swap;/);
  }
  return faces;
}

test('the default import declares separate regular and bold Basma files', async () => {
  assert.equal(resolve(name), resolve(name + '/alkatip-basma.css'));
  const [regular, bold] = await readFaces(name);
  assert.match(regular, /local\("ALKATIP Basma"\)/);
  assert.match(bold, /local\("ALKATIP Basma Bold"\)/);
  const hosted = [regular, bold].map((face) => /url\("(https:\/\/db\.onlinewebfonts\.com\/t\/[a-f0-9]+\.woff2)"\)/.exec(face)?.[1]);
  assert.ok(hosted.every(Boolean));
  assert.notEqual(hosted[0], hosted[1]);
});

test('the local-only import does not load external font files', async () => {
  const faces = await readFaces(name + '/alkatip-basma-local.css');
  for (const face of faces) {
    assert.match(face, /src:\s*local\(/);
    assert.doesNotMatch(face, /url\(/i);
  }
  const css = await readFile(resolve(name + '/alkatip-basma-local.css'), 'utf8');
  assert.doesNotMatch(css, /@import\b/i);
});
