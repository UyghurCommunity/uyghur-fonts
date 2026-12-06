import assert from 'node:assert/strict';
import test from 'node:test';
import { isUyghurText, markUyghur } from '@uyghurcommunity/uyghur-fonts/lang';

test('isUyghurText tells Uyghur from Arabic and Latin text', () => {
  assert.equal(isUyghurText('ئۇيغۇر تىلى'), true);
  assert.equal(isUyghurText('مەكتەپكە بارىمەن'), true);
  assert.equal(isUyghurText('السلام عليكم'), false);
  assert.equal(isUyghurText('Uyghur tili'), false);
  assert.equal(isUyghurText(''), false);
  assert.equal(isUyghurText('Read this: ئۇيغۇر', { threshold: 0.9 }), false);
});

function fakeTree(items) {
  const els = items.map(({ text, attrs = {}, parentLang }) => {
    const a = new Map(Object.entries(attrs));
    const el = {
      textContent: text,
      hasAttribute: (k) => a.has(k),
      getAttribute: (k) => a.get(k) ?? null,
      setAttribute: (k, v) => a.set(k, v),
      closest: () => (parentLang ? { getAttribute: () => parentLang } : (a.has('lang') ? el : null)),
      attrs: a,
    };
    return el;
  });
  return { root: { querySelectorAll: () => els }, els };
}

test('markUyghur sets lang and dir only where they are missing', () => {
  const { root, els } = fakeTree([
    { text: 'ئۇيغۇرچە تېكىست' },
    { text: 'English text' },
    { text: 'ئۇيغۇرچە', attrs: { lang: 'en' } },
    { text: 'ئۇيغۇرچە', parentLang: 'ug-Arab' },
    { text: 'ئۇيغۇرچە', attrs: { dir: 'auto' } },
    { text: 'ئۇيغۇرچە', parentLang: 'ug-Latn' },
  ]);
  const changed = markUyghur(root);
  assert.deepEqual(changed, [els[0], els[4], els[5]]);
  assert.equal(els[0].attrs.get('lang'), 'ug-Arab');
  assert.equal(els[0].attrs.get('dir'), 'rtl');
  assert.equal(els[4].attrs.get('dir'), 'auto');
  assert.equal(els[1].attrs.has('lang'), false);
});

test('markUyghur is safe without a DOM', () => {
  assert.deepEqual(markUyghur(null), []);
  assert.deepEqual(markUyghur(), []);
});
