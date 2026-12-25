# CellExpress website

Preview of the CellExpress online shop: home, shop, budget, product, compare, bag and checkout pages. Plain HTML, CSS and JavaScript.

**This is a preview.** Products, conditions and cash prices come from the shop's own stock list. The delivery fee, returns and warranty terms are not confirmed yet, and the site says so. There is no online payment: checkout opens WhatsApp with the order typed in and the customer presses send. The KOKO line on product pages is for information only. Product pictures are illustrations.

## Open it
Download the repository and double-click `site/index.html`. It works in any current browser without installing anything.

## Build it
You need [Node.js](https://nodejs.org) 22 or newer. Edit the files in `src`, then run this in the main folder:

```
node build.mjs
```

This writes the `site` folder again, so never edit `site` by hand.

## Folders
- `src`: products, shop details, styles, scripts and pictures
- `site`: the finished website
- `docs`: how to change it, licences, notes for card payment later and screenshots
- `tools`: checks and picture tools, not needed to open or build the site

## Tools
Run `npm install` in `tools` first. Chrome must be installed.

- `node tools/test-pages.mjs 390` (any width, and a height such as `844 390`) checks every page
- `node tools/test-motion.mjs` checks the scroll motion, print, and the page without scripts
- `node tools/test-shop.mjs browse` (also `glass`, `cart`, `checkout`) clicks through the shop. `glass` checks every tempered glass price against the shop's list and needs the private lists
- `node tools/test-menu.mjs 1280 720` (any width and height) checks the menu, the accessories view, the phone row and the footer
- `node tools/test-search.mjs 390` (any width) checks the search in the header, the results while typing, and Remove and Undo in the bag
- `node tools/test-box.mjs 390` (any width) checks the box choice of used phones, from the product page to the order
- `node tools/test-budget.mjs amounts` (also `typing`, `fit`, `order`) checks the budget page. `fit` compares the covers and tempered glass for every phone with the shop's list and needs the private lists

Some tools need private files that are not included here and are never committed. `tools/import-stock.mjs` and `tools/check-catalog.mjs` need the shop's stock lists, and `tools/logo.mjs` needs the original logo files. They look in the folder above this one.

Never put payment keys or passwords in this repository. See `docs/payments.md`.
