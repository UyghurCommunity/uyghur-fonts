import { FONTS, fontStack, onFontsChange } from './site-fonts.js';
import { LATIN, CYRILLIC, LETTERS } from './check.js';

const grid = document.getElementById('compare-grid');
let text = document.getElementById('sample-text').value;
let weight = '400';

const kb = (bytes) => `${Math.round(bytes / 1024)} KB`;
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter((c) => c != null));
  return node;
};

function stat(label, value, ok) {
  return el('div', { className: `stat ${ok ? 'ok' : 'warn'}` }, el('dt', {}, label), el('dd', {}, value));
}

function card(font) {
  const r = font.weights?.[weight] ?? font.weights?.['400'];
  const sample = el('p', { className: 'compare-sample', lang: 'ug-Arab', dir: 'auto', textContent: text });
  sample.style.fontFamily = fontStack(font.id);
  sample.style.fontWeight = weight;
  const source = font.bundled
    ? `Bundled · ${font.license}${r ? ` · ${kb(r.bytes)}` : ''}`
    : `Hosted on db.onlinewebfonts.com · ${font.license}`;
  const stats = r ? el('dl', { className: 'stats' },
    stat('Letters', `${LETTERS.length - r.missing.letters.length}/${LETTERS.length}`, !r.missing.letters.length),
    stat('Joined forms', `${r.joined}/${LETTERS.length}`, r.joined === LETTERS.length),
    stat('لا', r.lamAlef ? 'Yes' : 'No', r.lamAlef),
    stat('« »', r.missing.punctuation.some((c) => '«»'.includes(c)) ? (font.bundled ? 'Separate file' : 'No') : 'Yes', true),
    stat('Latin (ULY)', `${LATIN.length - r.missing.latin.length}/${LATIN.length}`, !r.missing.latin.length),
    stat('Cyrillic (USY)', `${CYRILLIC.length - r.missing.cyrillic.length}/${CYRILLIC.length}`, !r.missing.cyrillic.length),
  ) : null;
  return el('article', { className: 'compare-card' },
    el('header', {}, el('h3', { textContent: font.name }), el('span', { className: `verdict ${r?.verdict ?? ''}`, textContent: r ? (r.verdict === 'ready' ? 'Ready for Uyghur' : r.verdict) : '' })),
    sample,
    el('p', { className: 'compare-meta', textContent: source }),
    stats,
  );
}

function render() {
  grid.replaceChildren(...FONTS.list.filter((f) => !f.uploaded).map(card));
}

document.addEventListener('specimen-change', (e) => {
  ({ text, weight } = e.detail);
  for (const sample of grid.querySelectorAll('.compare-sample')) {
    sample.textContent = text;
    sample.style.fontWeight = weight;
  }
  if (grid.dataset.weight !== weight) { grid.dataset.weight = weight; render(); }
});
onFontsChange(render);
render();
