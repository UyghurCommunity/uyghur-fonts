// The fonts the site can show: the four from font-reports.json and, once
// someone checks a file, their own font.
const STACKS = {
  'alkatip-basma': '"ALKATIP Basma", Tahoma, sans-serif',
  'scheherazade-new': '"Scheherazade New", serif',
  'noto-naskh-arabic': '"Noto Naskh Arabic", serif',
  'noto-sans-arabic': '"Noto Sans Arabic", sans-serif',
};

const listeners = new Set();
export const FONTS = {
  list: Object.keys(STACKS).map((id) => ({ id, name: STACKS[id].match(/"([^"]+)"/)[1] })),
  ready: null,
};

FONTS.ready = fetch('./font-reports.json')
  .then((r) => (r.ok ? r.json() : []))
  .then((reports) => {
    for (const report of reports) {
      const font = FONTS.list.find((f) => f.id === report.id);
      if (font) Object.assign(font, report);
    }
    listeners.forEach((fn) => fn());
  })
  .catch(() => {});

export const fontStack = (id) => (id === 'upload' ? '"Uploaded Font", serif' : STACKS[id] ?? STACKS['alkatip-basma']);
export const fontById = (id) => FONTS.list.find((f) => f.id === id);
export const onFontsChange = (fn) => listeners.add(fn);

export function addUploadedFont(name, report) {
  FONTS.list = FONTS.list.filter((f) => f.id !== 'upload');
  FONTS.list.push({ id: 'upload', name: `Your font: ${name}`, report, uploaded: true });
  listeners.forEach((fn) => fn());
}

export function fillFontSelect(select) {
  const value = select.value;
  select.replaceChildren(...FONTS.list.map((f) => new Option(f.name, f.id)));
  if (FONTS.list.some((f) => f.id === value)) select.value = value;
}
