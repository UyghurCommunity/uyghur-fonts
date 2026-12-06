# Uyghur Fonts

Use ALKATIP Basma regular and bold in Uyghur web projects with a CSS import. The stylesheets work without JavaScript.

[Open the live font specimen](https://uyghurcommunity.github.io/uyghur-fonts/) to try the weights on your own text and copy the npm setup. The Uyghur specimen strings need native-speaker review. The alphabet is based on [Uyghur Text’s modern Arabic-script repertoire](https://github.com/UyghurCommunity/uyghur-text/blob/main/src/alphabet.js).

## Install

```sh
npm install @uyghurcommunity/uyghur-fonts
```

In a project with a CSS-aware bundler, import the stylesheet from your application entry point.

```js
import '@uyghurcommunity/uyghur-fonts/alkatip-basma.css';
```

Apply the class to Uyghur Arabic-script text. Set language and direction on the markup so browsers and assistive technologies can handle mixed-script content.

```html
<article class="uyghur-font" lang="ug-Arab" dir="rtl">
  <!-- Add your Uyghur content here. -->
</article>
```

For plain HTML, serve the stylesheet with your static assets and add a link to it.

```html
<link rel="stylesheet" href="/assets/alkatip-basma.css">
```

The stylesheet tries the visitor's installed copy first. If the face is missing, the browser requests it from `db.onlinewebfonts.com`. Sites with a Content Security Policy can allow the host with `font-src https://db.onlinewebfonts.com` alongside their existing font sources. [Regular face](https://www.onlinewebfonts.com/download/3c16518f40da2fc2901f37666c0556a7) · [Bold face](https://www.onlinewebfonts.com/download/7675459f51597b38938916f2253af895)

## Local fonts only

Use this stylesheet where every font request must stay local. It uses an installed ALKATIP Basma face when available, with Tahoma, Arial, and the browser's sans-serif as fallbacks. Use one entry point per page.

```js
import '@uyghurcommunity/uyghur-fonts/alkatip-basma-local.css';
```

## Credits and license

ALKATIP Basma is credited to Alim Ahat and Ruzmuhammad of Uighursoft. The MIT license covers the stylesheets, documentation, and tests in this project. The font binaries have their own copyright notices and are served separately by the font host or accessed on the visitor's device. [Font credits and notices](https://www.onlinewebfonts.com/download/3c16518f40da2fc2901f37666c0556a7)
