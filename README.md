# QR Code Maker

QR codes for links, Wi-Fi, contacts and text, in your colours, saved as SVG or PNG.

Live at **[raiwet.ca/qr-code-maker](https://raiwet.ca/qr-code-maker/)**, served by GitHub Pages from `docs/`.

## Before relying on it

- **Always scan it before printing a stack.** It doesn't check that a code in your colours can be read.
- **A code can't be changed or switched off later.** It holds the link or text itself.
- **Anyone who scans a Wi-Fi code can read the password.**
- **The toughness levels (about 7, 15 and 30%) are the QR standard's,** and only a rough guide to how much dirt or damage a printed one can take.
- **The 2 cm size is a rule of thumb,** not from a standard.

## Files

| File | What it is |
| --- | --- |
| `docs/index.html` | The page |
| `docs/assets/css/style.css` | This tool's own styles |
| `docs/assets/js/qr.js` | What goes in the code, and drawing it |
| `docs/assets/js/app.js` | The page itself |
| `docs/assets/js/qrcode.js` | The QR code library (see qrcode-LICENSE.txt) |
| `docs/assets/svg/icon.svg`, `docs/assets/png/icon.png` | Its icon (the PNG is for home screens) |

## Tests

The tests check that it opens without errors, can be installed, works offline, opens its Guide, and does its job. They run on GitHub after every push.

To run them on your own computer (needs Node):

```
cd tests
git clone https://github.com/raiwet/raiwet.github.io .site
npm ci
npx playwright install chromium
npx playwright test
```

## Shared files

It also loads files shared by all the tools from the main site (raiwet.github.io), by
dated release. This one uses **2026-12-23**:

- `/projects/assets/css/2026-12-23/tool.css` and `scroll.css`: the base look and scroll bars
- `/projects/assets/js/2026-12-23/look.js`: the site's look when opened from raiwet.ca
- `/projects/assets/css/2026-12-23/popup.css` and `/projects/assets/js/2026-12-23/popup.js`: the Guide pop-up

To move it to a newer release, change `2026-12-23` in `docs/index.html` and check the
tool still looks and works right. Details are in the main site's
`docs/projects/assets/js/README.md`.

Your data is saved in the browser on raiwet.ca, so it isn't affected by which repo
serves the page.
