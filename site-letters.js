import { LETTERS } from './check.js';
import { FONTS, fontStack, fontById, onFontsChange, fillFontSelect } from './site-fonts.js';

const ZWJ = '‍';
const select = document.getElementById('letters-font');
const body = document.querySelector('#letter-table tbody');

function cell(text, state) {
  const td = document.createElement('td');
  if (text == null) {
    td.className = 'none';
    td.innerHTML = '<span aria-hidden="true">·</span><span class="sr-only">No form</span>';
    return td;
  }
  const span = document.createElement('span');
  span.className = 'glyph';
  span.lang = 'ug-Arab';
  span.dir = 'rtl';
  span.textContent = text;
  td.append(span);
  if (state === false) {
    td.classList.add('flag');
    td.title = 'The checker found no joining rule for this form.';
  }
  return td;
}

function render() {
  const id = select.value;
  const letters = fontById(id)?.report?.letters;
  body.replaceChildren(...LETTERS.map(({ char, joining }, i) => {
    const r = letters?.[i];
    const tr = document.createElement('tr');
    const th = document.createElement('th');
    th.scope = 'row';
    th.textContent = char;
    th.lang = 'ug-Arab';
    if (r && !r.mapped) tr.classList.add('missing');
    tr.append(
      th,
      cell(char),
      cell(joining === 'D' ? char + ZWJ : null, r?.init),
      cell(joining === 'D' ? ZWJ + char + ZWJ : null, r?.medi),
      cell(ZWJ + char, r?.fina),
    );
    return tr;
  }));
  body.parentElement.style.setProperty('--letters-font', fontStack(id));
}

fillFontSelect(select);
onFontsChange(() => { fillFontSelect(select); render(); });
select.addEventListener('change', render);
document.addEventListener('font-uploaded', () => { select.value = 'upload'; render(); });
FONTS.ready.then(render);
render();
