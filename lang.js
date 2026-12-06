// Marks Uyghur Arabic-script text that was published without a lang attribute,
// so the :lang(ug) rules in uyghur.css, screen readers and line breaking apply.
// The detection is a heuristic: it looks for letters that modern Uyghur uses
// and Arabic does not. Prefer setting lang="ug-Arab" in your markup.

const ARABIC_SCRIPT = /\p{Script=Arabic}/u;
const LETTER = /\p{L}/u;
// ە ې ۆ ۈ ۇ ڭ ۋ: common in Uyghur, absent from Arabic.
const UYGHUR_MARKERS = /[ەېۆۈۇڭۋ]/u;

export const DEFAULT_SELECTOR = 'p, h1, h2, h3, h4, h5, h6, li, dt, dd, td, th, blockquote, figcaption, caption, label, legend, button, summary, a';

export function isUyghurText(text, { threshold = 0.6 } = {}) {
  let letters = 0;
  let arabic = 0;
  for (const ch of String(text ?? '')) {
    if (!LETTER.test(ch)) continue;
    letters++;
    if (ARABIC_SCRIPT.test(ch)) arabic++;
  }
  return letters > 0 && arabic / letters >= threshold && UYGHUR_MARKERS.test(text);
}

const isUyghurLang = (lang) => /^ug(-arab)?(-|$)/i.test(lang) && !/^ug-(latn|cyrl)/i.test(lang);

/**
 * Adds lang="ug-Arab" (and dir="rtl" unless dir is already set) to elements
 * under `root` whose text reads as Uyghur and that are not already inside a
 * Uyghur-language element. Returns the elements it changed.
 */
export function markUyghur(root = globalThis.document?.body, { selector = DEFAULT_SELECTOR, dir = true, threshold } = {}) {
  if (!root?.querySelectorAll) return [];
  const changed = [];
  for (const el of root.querySelectorAll(selector)) {
    if (el.hasAttribute('lang')) continue;
    const owner = el.closest('[lang]');
    if (owner && isUyghurLang(owner.getAttribute('lang'))) continue;
    if (!isUyghurText(el.textContent, { threshold })) continue;
    el.setAttribute('lang', 'ug-Arab');
    if (dir && !el.hasAttribute('dir')) el.setAttribute('dir', 'rtl');
    changed.push(el);
  }
  return changed;
}
