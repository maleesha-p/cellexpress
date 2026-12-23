# CellExpress website

Preview of the CellExpress online shop: home, shop, product, compare, bag and checkout pages. Plain HTML, CSS and JavaScript.

**This is a preview.** Phones, phone prices and contact details are samples or placeholders. Checkout is a demo: it takes no payment and sends no order. Product pictures are illustrations.

## Open it
Download the repository and double-click `site/index.html`. It works in Chrome or Edge without installing anything.

## Build it
You need [Node.js](https://nodejs.org) 22 or newer. Edit the files in `src`, then run this in the main folder:

```
node build.mjs
```

This writes the `site` folder again, so never edit `site` by hand.

## Folders
- `src`: products, shop details, styles, scripts and pictures
- `site`: the finished website
- `docs`: how to change it, licences, payment notes and screenshots
- `tools`: checks and picture tools, not needed to open or build the site

## Tools
Run `npm install` in `tools` first. Chrome must be installed.

- `node tools/test-pages.mjs 390` (also `768`, `1440`) checks every page
- `node tools/test-shop.mjs browse` (also `cart`, `checkout`) clicks through the shop

Two tools need private files that are not included here: `tools/check-catalog.mjs` needs the internal stock list `web-catalog-from-pos.csv`, and `tools/logo.mjs` needs the original logo files. Both look in the folder above this one.

Never put payment keys or passwords in this repository. See `docs/payments.md`.
