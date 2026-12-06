import { checkFont, browserDecoders, VERDICTS, LETTERS, PUNCTUATION, LATIN, CYRILLIC } from './check.js';
import { addUploadedFont } from './site-fonts.js';

const input = document.getElementById('font-file');
const zone = document.getElementById('drop-zone');
const out = document.getElementById('check-result');
const textBox = document.getElementById('check-text');
let lastFile = null;

const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter((c) => c != null));
  return node;
};

function row(label, missing, all) {
  const ok = !missing.length;
  const value = ok ? `${all.length}/${all.length}` : `${all.length - missing.length}/${all.length}`;
  const detail = ok || missing.length > 20 ? null : el('span', { className: 'missing-list', lang: 'und', textContent: ` Missing: ${missing.join(' ')}` });
  return el('div', { className: `stat ${ok ? 'ok' : 'warn'}` }, el('dt', {}, label), el('dd', {}, value, detail));
}

function letterChips(report) {
  return el('ul', { className: 'letter-chips', 'aria-label': 'Letters' }, ...report.letters.map((l) => {
    const state = !l.mapped ? 'missing' : l.joins ? 'ok' : 'unjoined';
    const label = { ok: 'has every form', missing: 'missing', unjoined: 'joined forms not found' }[state];
    return el('li', { className: state, title: `${l.char}: ${label}` }, el('span', { lang: 'ug-Arab', textContent: l.char }), el('span', { className: 'sr-only', textContent: `: ${label}` }));
  }));
}

async function registerFont(buffer) {
  try {
    const face = new FontFace('Uploaded Font', buffer);
    await face.load();
    for (const old of [...document.fonts].filter((f) => f.family.replace(/"/g, '') === 'Uploaded Font')) document.fonts.delete(old);
    document.fonts.add(face);
    return true;
  } catch {
    return false;
  }
}

async function check(file) {
  lastFile = file;
  out.hidden = false;
  out.replaceChildren(el('p', { textContent: `Reading ${file.name}…` }));
  const buffer = await file.arrayBuffer();
  const drawn = await registerFont(buffer.slice(0));
  let report = null;
  let error = null;
  try {
    report = await checkFont(buffer, { decoders: browserDecoders(), text: textBox.value.trim() ? textBox.value : undefined });
  } catch (e) {
    error = e.message;
  }
  const name = report?.fullName || report?.family || file.name;
  if (drawn) {
    addUploadedFont(name, report);
    document.dispatchEvent(new CustomEvent('font-uploaded'));
  }
  if (!report) {
    const woff2 = /Brotli/.test(error ?? '');
    out.replaceChildren(
      el('h3', { textContent: file.name }),
      el('p', { className: 'verdict-line warn', textContent: woff2
        ? 'This browser cannot unpack WOFF2 tables, so the checker cannot read them here.'
        : error }),
      woff2 ? el('p', {}, 'Run ', el('code', { textContent: `npx -p @uyghurcommunity/uyghur-fonts uyghur-font-check ${file.name}` }), ', or check the TTF or OTF version of the font.') : null,
      drawn ? el('p', {}, 'The letter-form table above now uses your font. ', el('a', { href: '#letters', textContent: 'See the letter forms' }), '.') : null,
    );
    return;
  }
  out.replaceChildren(
    el('h3', { textContent: `${name} (${report.format}${report.glyphCount ? `, ${report.glyphCount} glyphs` : ''})` }),
    el('p', { className: `verdict-line ${report.verdict === 'ready' ? 'ok' : 'warn'}`, textContent: VERDICTS[report.verdict] }),
    el('dl', { className: 'stats' },
      row('Letters', report.missing.letters, LETTERS),
      row('Joined forms', report.joining.unjoined, LETTERS),
      el('div', { className: `stat ${report.joining.lamAlef ? 'ok' : 'warn'}` }, el('dt', {}, 'لا'), el('dd', {}, report.joining.lamAlef ? 'Yes' : 'Not found')),
      row('Punctuation', report.missing.punctuation, PUNCTUATION),
      row('Latin (ULY)', report.missing.latin, LATIN),
      row('Cyrillic (USY)', report.missing.cyrillic, CYRILLIC),
      report.text ? el('div', { className: `stat ${report.text.missing.length ? 'warn' : 'ok'}` }, el('dt', {}, 'Your text'),
        el('dd', {}, report.text.missing.length ? `${report.text.missing.length} missing` : 'All shown',
          report.text.missing.length ? el('span', { className: 'missing-list', textContent: ` ${report.text.missing.join(' ')}` }) : null)) : null,
    ),
    letterChips(report),
    drawn ? el('p', {}, 'The specimen and letter-form table can now use your font. ', el('a', { href: '#letters', textContent: 'See the letter forms' }), '.') : null,
  );
}

let textTimer;
textBox.addEventListener('input', () => { clearTimeout(textTimer); if (lastFile) textTimer = setTimeout(() => check(lastFile), 400); });
input.addEventListener('change', () => input.files[0] && check(input.files[0]));
zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('dragging'); });
zone.addEventListener('dragleave', () => zone.classList.remove('dragging'));
zone.addEventListener('drop', (e) => {
  e.preventDefault();
  zone.classList.remove('dragging');
  const file = e.dataTransfer.files[0];
  if (file) check(file);
});
