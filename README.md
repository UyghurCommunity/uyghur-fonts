# Uyghur Fonts

Fonts for Uyghur web projects, with one CSS import:

- **ALKATIP Basma**, Regular and Bold, loaded from the visitor's device or from `db.onlinewebfonts.com`.
- Three open-license fonts bundled in the package and served from your own site:
  - **Noto Naskh Arabic** and **Noto Sans Arabic**, trimmed to the characters Uyghur uses (about 26 KB per weight).
  - **Scheherazade New**, unmodified.

The package also includes:

- CSS variables and automatic `:lang(ug)` styling.
- Tailwind CSS and Next.js setups.
- A helper that marks Uyghur text with `lang`.
- A font checker that tells you whether any font can set Uyghur.

[Open the live specimen](https://uyghurcommunity.github.io/uyghur-fonts/) to:

- compare the fonts on your own text;
- see every letter form;
- check a font file in your browser.

The Uyghur sample strings need native-speaker review. The alphabet follows [Uyghur Text’s modern Arabic-script repertoire](https://github.com/UyghurCommunity/uyghur-text/blob/main/src/alphabet.js).

## Install

```sh
npm install @uyghurcommunity/uyghur-fonts
```

## Style all Uyghur text

```js
import '@uyghurcommunity/uyghur-fonts/uyghur.css';
```

`uyghur.css` styles these elements:

- every element whose own `lang` attribute is `ug` or `ug-Arab`;
- the `uyghur-font` class.

The styles reach the rest of the content by ordinary inheritance, so fonts you set inside, such as for code, still apply. The rules have zero specificity, so any rule of yours wins.

Elements marked `ug-Latn` or `ug-Cyrl` are not styled. Inside a Uyghur element they inherit its font, unless you style them.

The font stack is ALKATIP Basma, then the bundled Noto Naskh Arabic, then system fonts.

```html
<article lang="ug-Arab" dir="rtl">…</article>
```

It also sets two CSS variables you can use or override:

```css
:root {
  --uyghur-font-family: "ALKATIP Basma", "Noto Naskh Arabic", "Noto Sans Arabic", Tahoma, Arial, sans-serif;
  --uyghur-line-height: 1.9;
}
```

For pages that must not request fonts from another host, use `uyghur-local.css` instead. It uses an installed ALKATIP Basma and the bundled Noto Naskh Arabic.

## Stylesheets

| Import | Fonts | Class |
| --- | --- | --- |
| `@uyghurcommunity/uyghur-fonts` or `/alkatip-basma.css` | ALKATIP Basma, installed or hosted | `uyghur-font` |
| `/alkatip-basma-local.css` | ALKATIP Basma, installed only | `uyghur-font` |
| `/uyghur.css` | ALKATIP Basma + bundled Noto Naskh Arabic, variables, `:lang(ug)` | `uyghur-font` |
| `/uyghur-local.css` | Same, without hosted files | `uyghur-font` |
| `/noto-naskh-arabic.css` | Bundled Noto Naskh Arabic | `uyghur-font-naskh` |
| `/noto-sans-arabic.css` | Bundled Noto Sans Arabic | `uyghur-font-sans` |
| `/scheherazade-new.css` | Bundled Scheherazade New | `uyghur-font-scheherazade` |

Bundled faces have a `unicode-range`, so browsers download them only for pages with Arabic-script text. « and » come from a separate file of under 1 KB, plus the original Latin file for Scheherazade New.

For plain HTML, copy the stylesheet and the `fonts/` folder next to each other and link the stylesheet.

```html
<link rel="stylesheet" href="/assets/uyghur-fonts/uyghur.css">
```

Sites with a Content Security Policy that use the hosted ALKATIP Basma files need `font-src https://db.onlinewebfonts.com` alongside their own font sources.

## Tailwind CSS

Tailwind CSS v4:

```css
@import "tailwindcss";
@import "@uyghurcommunity/uyghur-fonts/uyghur.css";
@import "@uyghurcommunity/uyghur-fonts/tailwind-theme.css";
```

Tailwind CSS v3:

```js
// tailwind.config.js
module.exports = {
  presets: [require('@uyghurcommunity/uyghur-fonts/tailwind-preset')],
};
```

With v3, import `uyghur.css` (or a single-family stylesheet) once in your app so the font files load.

Both setups add these utilities:

- `font-uyghur`
- `font-uyghur-naskh`
- `font-uyghur-sans`
- `font-uyghur-scheherazade`
- `leading-uyghur`

## Next.js

Import the stylesheet in the root layout:

```js
// app/layout.js
import '@uyghurcommunity/uyghur-fonts/uyghur.css';

export default function RootLayout({ children }) {
  return (
    <html lang="ug-Arab" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
```

To have Next.js preload a bundled font and generate a size-matched fallback, use `next/font/local` with the files in `fonts/`. The paths are relative to the file that calls `localFont`.

```js
// app/fonts.js
import localFont from 'next/font/local';

export const uyghur = localFont({
  src: [
    { path: '../node_modules/@uyghurcommunity/uyghur-fonts/fonts/noto-naskh-arabic-uyghur-400.woff2', weight: '400', style: 'normal' },
    { path: '../node_modules/@uyghurcommunity/uyghur-fonts/fonts/noto-naskh-arabic-uyghur-700.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-uyghur',
  fallback: ['Tahoma', 'serif'],
});
```

Then add `uyghur.className` or `uyghur.variable` to `<html>` or `<body>`.

## Mark Uyghur text

Content from editors or APIs often arrives without a `lang` attribute. `markUyghur` finds elements whose text reads as Uyghur and that have no language set. It adds `lang="ug-Arab"` to each one, plus `dir="rtl"` when `dir` is missing, so the `:lang(ug)` rules, screen readers and line breaking apply.

It checks paragraphs, headings, list items, table cells, labels, buttons and links. It is a heuristic: it looks for letters Uyghur uses and Arabic does not. Setting `lang` in your markup is still better.

```js
import { markUyghur, isUyghurText } from '@uyghurcommunity/uyghur-fonts/lang';

markUyghur(document.body);
isUyghurText('ئۇيغۇر تىلى'); // true
```

## Check a font for Uyghur

```sh
npx -p @uyghurcommunity/uyghur-fonts uyghur-font-check MyFont.ttf
```

```text
Noto Naskh Arabic Regular (noto-naskh-arabic-uyghur-400.woff2, WOFF2, 874 glyphs)
  READY: Sets every Uyghur letter with its joined forms.
  Letters         33/33
  Joined forms    33/33
  Lam-alef (لا)   yes
  Punctuation     4/6, missing « »
  Latin (ULY)     0/60
  Cyrillic (USY)  0/82
```

The checker reads TTF, OTF, WOFF and WOFF2 files and reports:

- whether the font maps the 33 Uyghur letters (32 plus the hamza carrier ئ);
- whether its OpenType rules give each letter its start, middle and end forms (following decompositions such as a dotted letter split into a base and dots);
- whether it has the لا ligature;
- whether it has Uyghur punctuation and the letters of the Latin (ULY) and Cyrillic (USY) scripts.

Options and exit status:

- `--text "…"` also lists the characters of your text that the font cannot show, and fails if there are any.
- `--json` prints the full report.
- Exit status 1 means a font falls short.
- Exit status 2 means a file could not be read.

The same check runs in code, in Node or the browser:

```js
import { checkFont, nodeDecoders } from '@uyghurcommunity/uyghur-fonts/check';

const report = await checkFont(bytes, { decoders: await nodeDecoders() });
report.verdict; // 'ready', 'partial', 'unverified', 'missing' or 'none'
```

In browsers, use `browserDecoders()`. Most browsers cannot yet unpack WOFF2 tables in script, so check WOFF2 files with the command or use the TTF or OTF version.

Fonts that join letters only through contextual rules get `unverified`. Look at their letter forms on the [specimen](https://uyghurcommunity.github.io/uyghur-fonts/#letters).

## Development

```sh
npm test               # stylesheets, checker, lang helper
npm run build          # regenerate the stylesheets from scripts/build-css.mjs
node scripts/report.mjs  # refresh font-reports.json for the specimen site
```

The stylesheets are generated: edit `scripts/build-css.mjs`, not the CSS files.

## Credits and licenses

**ALKATIP Basma** is credited to Alim Ahat and Ruzmuhammad of Uighursoft. This package does not include its font files: they are served by the font host or read from the visitor's device. [Font credits and notices](https://www.onlinewebfonts.com/download/3c16518f40da2fc2901f37666c0556a7)

**Bundled fonts**, under the SIL Open Font License 1.1 (license texts in `fonts/`):

- **Scheherazade New**, © SIL Global. Its reserved font names are "Scheherazade" and "SIL", so the files are shipped unmodified, from Fontsource 5.3.0.
- **Noto Naskh Arabic** and **Noto Sans Arabic**, © The Noto Project Authors. Subset to the Uyghur Arabic-script range from Fontsource 5.3.0.

The MIT license covers this package's stylesheets, scripts, documentation and tests.
