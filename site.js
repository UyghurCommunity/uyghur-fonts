import { FONTS, fontStack, onFontsChange, fillFontSelect } from './site-fonts.js';
import './site-compare.js';
import './site-letters.js';
import './site-checker.js';

const source = document.getElementById('sample-text');
const preview = document.getElementById('preview');
const size = document.getElementById('font-size');
const sizeLabel = document.getElementById('font-size-value');
const direction = document.getElementById('text-direction');
const family = document.getElementById('font-family');
const status = document.getElementById('copy-status');

// The character sequence follows the modern Arabic-script repertoire in Uyghur Text.
const samples = {
  alphabet: 'ئا ئە ب پ ت ج چ خ د ر ز ژ س ش غ ف ق ك گ ڭ ل م ن ھ ئو ئۇ ئۆ ئۈ ۋ ئې ئى ي',
  sentence: 'ئۇيغۇر تىلى ئۇيغۇرلارنىڭ ئانا تىلى. «ياخشىمۇسىز؟»',
  mixed: 'ئۇيغۇرچە / Uyghur / Уйғурчә · 2026',
  numbers: '١٢٣٤٥٦٧٨٩٠ · 0123456789',
};

export function currentWeight() {
  return document.querySelector('input[name="weight"]:checked').value;
}

function updatePreview() {
  preview.textContent = source.value;
  preview.dir = direction.value;
  source.dir = direction.value;
  preview.style.setProperty('--specimen-size', size.value + 'px');
  preview.style.fontWeight = currentWeight();
  preview.style.fontFamily = fontStack(family.value);
  sizeLabel.value = size.value + ' px';
  document.dispatchEvent(new CustomEvent('specimen-change', { detail: { text: source.value, weight: currentWeight() } }));
}

fillFontSelect(family);
onFontsChange(() => fillFontSelect(family));
source.addEventListener('input', updatePreview);
size.addEventListener('input', updatePreview);
direction.addEventListener('change', updatePreview);
family.addEventListener('change', updatePreview);
for (const weight of document.querySelectorAll('input[name="weight"]')) {
  weight.addEventListener('change', updatePreview);
}
for (const button of document.querySelectorAll('[data-sample]')) {
  button.addEventListener('click', () => {
    source.value = samples[button.dataset.sample];
    updatePreview();
    source.focus({ preventScroll: true });
  });
}
for (const button of document.querySelectorAll('[data-copy]')) {
  let copyTimer;
  button.addEventListener('click', async () => {
    const code = document.getElementById(button.dataset.copy);
    try {
      await navigator.clipboard.writeText(code.textContent);
      status.textContent = button.getAttribute('aria-label').replace(/^Copy /, 'Copied ') + '.';
      button.textContent = 'Copied';
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => { button.textContent = 'Copy'; }, 1600);
    } catch {
      const range = document.createRange();
      range.selectNodeContents(code);
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(range);
      status.textContent = 'Code selected for copying.';
    }
  });
}

FONTS.ready.then(updatePreview);
updatePreview();
