// Checks whether a font file can set Uyghur: which letters it maps, whether its
// OpenType tables give every letter its joined forms, and whether it covers the
// punctuation and the Latin (ULY) and Cyrillic (USY) letters Uyghur also uses.
// Reads TTF, OTF, WOFF and WOFF2. Works in Node and in browsers; nothing is
// uploaded. Pass `decoders` for compressed formats (see nodeDecoders and
// browserDecoders below).

// D: joins on both sides. R: joins only to the letter before it.
export const LETTERS = [
  ['ئ', 'D'], ['ا', 'R'], ['ە', 'R'], ['ب', 'D'], ['پ', 'D'], ['ت', 'D'], ['ج', 'D'], ['چ', 'D'],
  ['خ', 'D'], ['د', 'R'], ['ر', 'R'], ['ز', 'R'], ['ژ', 'R'], ['س', 'D'], ['ش', 'D'], ['غ', 'D'],
  ['ف', 'D'], ['ق', 'D'], ['ك', 'D'], ['گ', 'D'], ['ڭ', 'D'], ['ل', 'D'], ['م', 'D'], ['ن', 'D'],
  ['ھ', 'D'], ['و', 'R'], ['ۇ', 'R'], ['ۆ', 'R'], ['ۈ', 'R'], ['ۋ', 'R'], ['ې', 'D'], ['ى', 'D'],
  ['ي', 'D'],
].map(([char, joining]) => ({ char, joining }));

export const PUNCTUATION = ['،', '؛', '؟', '«', '»', 'ـ'];
export const LATIN = [...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ', 'ë', 'é', 'ö', 'ü', 'Ë', 'É', 'Ö', 'Ü'];
export const CYRILLIC = [
  ...'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюя',
  'Ә', 'ә', 'Ғ', 'ғ', 'Җ', 'җ', 'Қ', 'қ', 'Ң', 'ң', 'Ө', 'ө', 'Ү', 'ү', 'Һ', 'һ',
];

const WOFF2_TAGS = ['cmap', 'head', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'post', 'cvt ', 'fpgm', 'glyf', 'loca', 'prep', 'CFF ', 'VORG', 'EBDT', 'EBLC', 'gasp', 'hdmx', 'kern', 'LTSH', 'PCLT', 'VDMX', 'vhea', 'vmtx', 'BASE', 'GDEF', 'GPOS', 'GSUB', 'EBSC', 'JSTF', 'MATH', 'CBDT', 'CBLC', 'COLR', 'CPAL', 'SVG ', 'sbix', 'acnt', 'avar', 'bdat', 'bloc', 'bsln', 'cvar', 'fdsc', 'feat', 'fmtx', 'fvar', 'gvar', 'hsty', 'just', 'lcar', 'mort', 'morx', 'opbd', 'prop', 'trak', 'Zapf', 'Silf', 'Glat', 'Gloc', 'Feat', 'Sill'];
const WANTED = ['cmap', 'name', 'maxp', 'GSUB'];

const view = (u8) => new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
const tagAt = (dv, o) => String.fromCharCode(dv.getUint8(o), dv.getUint8(o + 1), dv.getUint8(o + 2), dv.getUint8(o + 3));

class FontError extends Error {}

async function readTables(bytes, decoders = {}) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (u8.length < 12) throw new FontError('This file is too small to be a font.');
  const dv = view(u8);
  const sig = tagAt(dv, 0);
  const tables = {};
  if (sig === 'wOFF') {
    const n = dv.getUint16(12);
    for (let i = 0; i < n; i++) {
      const o = 44 + i * 20;
      const tag = tagAt(dv, o);
      if (!WANTED.includes(tag)) continue;
      const off = dv.getUint32(o + 4), comp = dv.getUint32(o + 8), orig = dv.getUint32(o + 12);
      const data = u8.subarray(off, off + comp);
      if (comp < orig) {
        if (!decoders.zlib) throw new FontError('WOFF needs a zlib decoder here.');
        tables[tag] = await decoders.zlib(data);
      } else tables[tag] = data;
    }
    return { format: 'WOFF', tables };
  }
  if (sig === 'wOF2') {
    if (tagAt(dv, 4) === 'ttcf') throw new FontError('Font collections are not supported.');
    const n = dv.getUint16(12);
    const compressedSize = dv.getUint32(20);
    let p = 48;
    const base128 = () => {
      let v = 0;
      for (let i = 0; i < 5; i++) {
        const b = u8[p++];
        v = v * 128 + (b & 0x7f);
        if (!(b & 0x80)) return v;
      }
      throw new FontError('This WOFF2 file has a damaged table directory.');
    };
    const dir = [];
    for (let i = 0; i < n; i++) {
      const flags = u8[p++];
      let tag = WOFF2_TAGS[flags & 0x3f];
      if ((flags & 0x3f) === 63) { tag = tagAt(dv, p); p += 4; }
      const version = flags >> 6;
      const orig = base128();
      const transformed = tag === 'glyf' || tag === 'loca' ? version === 0 : version !== 0;
      const length = transformed ? base128() : orig;
      dir.push({ tag, length });
    }
    if (!decoders.brotli) throw new FontError('WOFF2 needs a Brotli decoder here. Try a TTF or OTF file.');
    const data = await decoders.brotli(u8.subarray(p, p + compressedSize));
    let off = 0;
    for (const { tag, length } of dir) {
      if (WANTED.includes(tag)) tables[tag] = data.subarray(off, off + length);
      off += length;
    }
    return { format: 'WOFF2', tables };
  }
  if (sig === '\0\x01\0\0' || sig === 'OTTO' || sig === 'true') {
    const n = dv.getUint16(4);
    for (let i = 0; i < n; i++) {
      const o = 12 + i * 16;
      const tag = tagAt(dv, o);
      if (WANTED.includes(tag)) tables[tag] = u8.subarray(dv.getUint32(o + 8), dv.getUint32(o + 8) + dv.getUint32(o + 12));
    }
    return { format: sig === 'OTTO' ? 'OTF' : 'TTF', tables };
  }
  if (sig === 'ttcf') throw new FontError('Font collections (.ttc) are not supported. Check one font at a time.');
  throw new FontError('This is not a TTF, OTF, WOFF or WOFF2 font.');
}

function parseCmap(t) {
  const dv = view(t);
  const map = new Map();
  const n = dv.getUint16(2);
  const subs = [];
  for (let i = 0; i < n; i++) {
    const pid = dv.getUint16(4 + i * 8), eid = dv.getUint16(6 + i * 8), off = dv.getUint32(8 + i * 8);
    subs.push({ pid, eid, off, format: dv.getUint16(off) });
  }
  const pick = subs.find((s) => s.format === 12 && (s.pid === 3 || s.pid === 0))
    ?? subs.find((s) => s.format === 4 && (s.pid === 3 || s.pid === 0));
  if (!pick) return map;
  const o = pick.off;
  if (pick.format === 12) {
    const groups = dv.getUint32(o + 12);
    for (let g = 0; g < groups; g++) {
      const start = dv.getUint32(o + 16 + g * 12), end = dv.getUint32(o + 20 + g * 12), gid = dv.getUint32(o + 24 + g * 12);
      for (let c = start; c <= end && c <= 0x10ffff; c++) map.set(c, gid + c - start);
    }
    return map;
  }
  const seg = dv.getUint16(o + 6) / 2;
  const ends = o + 14, starts = ends + seg * 2 + 2, deltas = starts + seg * 2, ranges = deltas + seg * 2;
  for (let s = 0; s < seg; s++) {
    const end = dv.getUint16(ends + s * 2), start = dv.getUint16(starts + s * 2);
    const delta = dv.getInt16(deltas + s * 2), ro = dv.getUint16(ranges + s * 2);
    for (let c = start; c <= end && c !== 0xffff; c++) {
      let gid;
      if (ro === 0) gid = (c + delta) & 0xffff;
      else {
        const at = ranges + s * 2 + ro + (c - start) * 2;
        gid = at + 2 <= t.length ? dv.getUint16(at) : 0;
        if (gid) gid = (gid + delta) & 0xffff;
      }
      if (gid) map.set(c, gid);
    }
  }
  return map;
}

function parseName(t) {
  if (!t) return {};
  const dv = view(t);
  const count = dv.getUint16(2), strings = dv.getUint16(4);
  const out = {};
  for (let i = 0; i < count; i++) {
    const r = 6 + i * 12;
    const pid = dv.getUint16(r), id = dv.getUint16(r + 6), len = dv.getUint16(r + 8), off = dv.getUint16(r + 10);
    if (![1, 2, 4].includes(id) || out[id]) continue;
    const raw = t.subarray(strings + off, strings + off + len);
    if (pid === 3 || pid === 0) {
      let s = '';
      for (let j = 0; j + 1 < raw.length; j += 2) s += String.fromCharCode((raw[j] << 8) | raw[j + 1]);
      out[id] = s;
    } else if (pid === 1) out[id] = String.fromCharCode(...raw);
  }
  return { family: out[1], style: out[2], fullName: out[4] };
}

function coverage(dv, o) {
  const list = [];
  const format = dv.getUint16(o);
  if (format === 1) {
    const n = dv.getUint16(o + 2);
    for (let i = 0; i < n; i++) list.push(dv.getUint16(o + 4 + i * 2));
  } else if (format === 2) {
    const n = dv.getUint16(o + 2);
    for (let i = 0; i < n; i++) {
      const start = dv.getUint16(o + 4 + i * 6), end = dv.getUint16(o + 6 + i * 6);
      for (let g = start; g <= end; g++) list.push(g);
    }
  }
  return list;
}

// For each feature tag, the glyphs its substitution lookups act on, and where
// single and multiple substitutions send them. Types 1-4 (single, multiple,
// alternate, ligature) are read directly; a feature that also relies on
// contextual lookups is flagged, because this checker cannot follow those.
function parseGsub(t) {
  const features = new Map();
  if (!t) return features;
  const dv = view(t);
  const featureList = dv.getUint16(6), lookupList = dv.getUint16(8);
  const lookupCache = new Map();
  const lookup = (index) => {
    if (lookupCache.has(index)) return lookupCache.get(index);
    const lo = lookupList + dv.getUint16(lookupList + 2 + index * 2);
    const type = dv.getUint16(lo);
    const n = dv.getUint16(lo + 4);
    const result = { glyphs: new Set(), next: new Map(), contextual: false };
    const link = (from, to) => {
      if (!result.next.has(from)) result.next.set(from, new Set());
      result.next.get(from).add(to);
    };
    for (let s = 0; s < n; s++) {
      let so = lo + dv.getUint16(lo + 6 + s * 2);
      let st = type;
      if (type === 7) { st = dv.getUint16(so + 2); so += dv.getUint32(so + 4); }
      if (st < 1 || st > 4) { result.contextual = true; continue; }
      const cov = coverage(dv, so + dv.getUint16(so + 2));
      for (const g of cov) result.glyphs.add(g);
      const format = dv.getUint16(so);
      if (st === 1 && format === 1) {
        const delta = dv.getInt16(so + 4);
        for (const g of cov) link(g, (g + delta) & 0xffff);
      } else if (st === 1 && format === 2) {
        cov.forEach((g, i) => link(g, dv.getUint16(so + 6 + i * 2)));
      } else if (st === 2) {
        cov.forEach((g, i) => {
          const seq = so + dv.getUint16(so + 6 + i * 2);
          const count = dv.getUint16(seq);
          for (let k = 0; k < count; k++) link(g, dv.getUint16(seq + 2 + k * 2));
        });
      }
    }
    lookupCache.set(index, result);
    return result;
  };
  const count = dv.getUint16(featureList);
  for (let i = 0; i < count; i++) {
    const r = featureList + 2 + i * 6;
    const tag = tagAt(dv, r);
    const fo = featureList + dv.getUint16(r + 4);
    const entry = features.get(tag) ?? { glyphs: new Set(), next: new Map(), contextual: false };
    const n = dv.getUint16(fo + 2);
    for (let j = 0; j < n; j++) {
      const l = lookup(dv.getUint16(fo + 4 + j * 2));
      for (const g of l.glyphs) entry.glyphs.add(g);
      for (const [from, to] of l.next) {
        if (!entry.next.has(from)) entry.next.set(from, new Set());
        for (const g of to) entry.next.get(from).add(g);
      }
      entry.contextual ||= l.contextual;
    }
    features.set(tag, entry);
  }
  return features;
}

// The glyph for a character plus the glyphs that the features applied before
// joining (ccmp, locl) turn it into, e.g. a dotted letter split into a dotless
// base and its dots.
function decomposed(gsub, gid) {
  const out = new Set([gid]);
  for (const tag of ['ccmp', 'locl']) {
    const next = gsub.get(tag)?.next;
    if (!next) continue;
    for (const g of [...out]) for (const h of next.get(g) ?? []) out.add(h);
  }
  return out;
}

const missingFrom = (cmap, chars) => chars.filter((c) => !cmap.has(c.codePointAt(0)));

// Characters a font does not need to draw: spaces, controls, joiners and
// direction marks.
const INVISIBLE = /[\s\p{Cc}\p{Cf}]/u;

/** The characters of `text` that `cmap` has no glyph for, each listed once. */
function missingInText(cmap, text) {
  const missing = new Set();
  for (const ch of String(text ?? '')) {
    if (!INVISIBLE.test(ch) && !cmap.has(ch.codePointAt(0))) missing.add(ch);
  }
  return [...missing];
}

/**
 * Checks one font file. `bytes` is an ArrayBuffer or Uint8Array. Pass `text`
 * to also list the characters of your own text that the font cannot show.
 */
export async function checkFont(bytes, { decoders, text } = {}) {
  const { format, tables } = await readTables(bytes, decoders);
  if (!tables.cmap) throw new FontError('This font has no character map (cmap table).');
  const cmap = parseCmap(tables.cmap);
  const names = parseName(tables.name);
  const glyphCount = tables.maxp ? view(tables.maxp).getUint16(4) : undefined;
  const gsub = parseGsub(tables.GSUB);
  const forms = (tag) => gsub.get(tag) ?? { glyphs: new Set(), next: new Map(), contextual: false };
  const init = forms('init'), medi = forms('medi'), fina = forms('fina');

  const letters = LETTERS.map(({ char, joining }) => {
    const gid = cmap.get(char.codePointAt(0));
    const has = gid !== undefined;
    const needs = joining === 'D' ? ['init', 'medi', 'fina'] : ['fina'];
    const result = { char, joining, mapped: has };
    const glyphs = has ? decomposed(gsub, gid) : new Set();
    for (const f of needs) result[f] = [...glyphs].some((g) => forms(f).glyphs.has(g));
    result.joins = has && needs.every((f) => result[f]);
    return result;
  });
  const lam = cmap.get(0x0644);
  // Fonts often form لا from lam's joined forms, so follow those too.
  const lamGlyphs = new Set(lam === undefined ? [] : decomposed(gsub, lam));
  for (const tag of ['isol', 'init', 'medi', 'fina']) {
    for (const g of [...lamGlyphs]) for (const h of forms(tag).next.get(g) ?? []) lamGlyphs.add(h);
  }
  const lamAlef = lam !== undefined && cmap.has(0x0627) && (['rlig', 'liga', 'calt', 'ccmp'].some((t) => [...lamGlyphs].some((g) => forms(t).glyphs.has(g)))
    || ['rlig', 'liga', 'calt'].some((t) => forms(t).contextual));

  const missingLetters = letters.filter((l) => !l.mapped).map((l) => l.char);
  const unjoined = letters.filter((l) => l.mapped && !l.joins).map((l) => l.char);
  const contextual = init.contextual || medi.contextual || fina.contextual;
  let verdict = 'ready';
  if (missingLetters.length === LETTERS.length) verdict = 'none';
  else if (missingLetters.length) verdict = 'missing';
  else if (unjoined.length) verdict = contextual ? 'unverified' : 'partial';

  return {
    format,
    family: names.family,
    style: names.style,
    fullName: names.fullName,
    glyphCount,
    verdict,
    letters,
    missing: {
      letters: missingLetters,
      punctuation: missingFrom(cmap, PUNCTUATION),
      latin: missingFrom(cmap, LATIN),
      cyrillic: missingFrom(cmap, CYRILLIC),
    },
    ...(text == null ? {} : { text: { missing: missingInText(cmap, text) } }),
    joining: {
      features: ['isol', 'init', 'medi', 'fina', 'rlig', 'liga', 'calt'].filter((t) => gsub.has(t)),
      unjoined,
      contextual,
      lamAlef,
    },
  };
}

export const VERDICTS = {
  ready: 'Sets every Uyghur letter with its joined forms.',
  partial: 'Has every Uyghur letter, but some letters lack joined forms.',
  unverified: 'Has every Uyghur letter. Some joined forms come from contextual rules this checker cannot read; look at the letter table.',
  missing: 'Is missing some Uyghur letters.',
  none: 'Has no Uyghur Arabic-script letters.',
};

export { FontError };

const fromStream = async (u8, format) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream(format))).arrayBuffer());

/** Decoders that use the browser's DecompressionStream. Brotli is used where the browser offers it. */
export function browserDecoders() {
  const d = { zlib: (u8) => fromStream(u8, 'deflate') };
  try { new DecompressionStream('brotli'); d.brotli = (u8) => fromStream(u8, 'brotli'); } catch { /* not offered */ }
  return d;
}

/** Decoders backed by node:zlib. */
export async function nodeDecoders() {
  const zlib = await import('node:zlib');
  return { zlib: async (u8) => new Uint8Array(zlib.inflateSync(u8)), brotli: async (u8) => new Uint8Array(zlib.brotliDecompressSync(u8)) };
}
