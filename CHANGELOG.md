# Changelog

## 0.2.0

- Bundles three open-license fonts (SIL Open Font License 1.1), served from your own site:
  - Noto Naskh Arabic and Noto Sans Arabic, trimmed to the characters Uyghur uses (about 26 KB per weight).
  - Scheherazade New, unmodified, because its license reserves the name for the original files.
  - Each family also has a small separate file for « and ».
- New stylesheets:
  - `uyghur.css` and `uyghur-local.css` style every element whose own `lang` is `ug` or `ug-Arab`, and the `uyghur-font` class. They set the `--uyghur-font-family` and `--uyghur-line-height` variables.
  - `scheherazade-new.css`, `noto-naskh-arabic.css` and `noto-sans-arabic.css` load one family each.
- The `uyghur-font` class in `alkatip-basma.css` now falls back to Noto Naskh Arabic and Noto Sans Arabic before Tahoma.
- Tailwind CSS: `tailwind-theme.css` for v4 and `tailwind-preset` for v3.
- `@uyghurcommunity/uyghur-fonts/lang`: `markUyghur()` adds `lang` and `dir` to Uyghur text that has none.
- `@uyghurcommunity/uyghur-fonts/check` and the `uyghur-font-check` command check any TTF, OTF, WOFF or WOFF2 font for Uyghur letters, joined forms, لا, punctuation, and ULY and USY letters. Pass `text` (or `--text`) to list the characters of your own text that a font cannot show.
- The specimen site adds a font picker, a side-by-side comparison, a letter-form table and an in-browser font checker.

## 0.1.0

- ALKATIP Basma Regular and Bold stylesheets, hosted and local-only.
