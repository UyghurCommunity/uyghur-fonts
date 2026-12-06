// Tailwind CSS v3 preset: `presets: [require('@uyghurcommunity/uyghur-fonts/tailwind-preset')]`.
// Adds font-uyghur, font-uyghur-scheherazade, font-uyghur-naskh, font-uyghur-sans
// and leading-uyghur. Load the faces with one of this package's stylesheets.
const fallback = ['Noto Naskh Arabic', 'Noto Sans Arabic', 'Tahoma', 'Arial', 'sans-serif'];

module.exports = {
  theme: {
    extend: {
      fontFamily: {
        uyghur: ['ALKATIP Basma', ...fallback],
        'uyghur-scheherazade': ['Scheherazade New', 'Noto Naskh Arabic', 'Tahoma', 'serif'],
        'uyghur-naskh': ['Noto Naskh Arabic', 'Tahoma', 'serif'],
        'uyghur-sans': ['Noto Sans Arabic', 'Tahoma', 'Arial', 'sans-serif'],
      },
      lineHeight: { uyghur: '1.9' },
    },
  },
};
