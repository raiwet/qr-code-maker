# QR Code Maker

QR codes for links, Wi-Fi, contacts and text, in your colours, saved as SVG or PNG.

Live at **[raiwet.ca/qr-code-maker](https://raiwet.ca/qr-code-maker/)**, served by GitHub Pages from `docs/`.

## Files

| File | What it is |
| --- | --- |
| `docs/index.html` | The page |
| `docs/style.css` | This tool's own styles |
| `docs/qr.js` | What goes in the code, and drawing it |
| `docs/app.js` | The page itself |
| `docs/qrcode.js` | The QR code library (see qrcode-LICENSE.txt) |
| `docs/icon.svg`, `docs/icon.png` | Its icon (the PNG is for home screens) |

## Shared files

It also loads files shared by all the tools from the main site (raiwet.github.io),
scripts from `/assets/js/project/` and styles from `/assets/css/project/`:

- `/assets/css/project/tool.css` and `scroll.css`: the base look and scroll bars
- `/assets/js/project/look.js`: the site's look when opened from raiwet.ca
- `/assets/css/project/popup.css` and `/assets/js/project/popup.js`: the Guide pop-up

A change to a shared file reaches every tool at once. Details are in the main site's
`docs/assets/js/project/README.md`.

Your data is saved in the browser on raiwet.ca, so it isn't affected by which repo
serves the page.
