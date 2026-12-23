# CellExpress website preview

## Open it
Open `website/site/` and double-click `index.html`. Use Chrome or Edge. No internet or installation is needed.

## Change it
Edit files in `src`, then run `node build.mjs` in the `website` folder. Do not edit `site`; it is rebuilt each time.

- `src/data/products.json`: products, prices, choices, stock. `sample: true` shows the Sample label.
- `src/data/config.json`: phone, WhatsApp, address, hours and other shop details. `null` shows a marked placeholder. WhatsApp buttons open a real chat only when a number is set (country code first, for example 94...).
- Before launch: set `preview` to `false` (removes the top notice and lets search engines list the site) and set `siteUrl`.
- A new product needs four pictures in `src/assets/img`: `<id>_<finish>_pair.webp`, `_detail.webp` and a small `-s.webp` of each. Use `default` when there is no finish choice. The build stops and names any that are missing.

## Technology and why
Plain HTML, CSS and JavaScript, built from one data file. It is fast, easy for search engines to read, cheap to host and not tied to one company. The bag and checkout already work in the browser.

Later: an admin area and live stock need either a small server with a database, or the same data moved to Shopify or WooCommerce. Card payment always needs a server; see `payments.md`.

## Tests
From `website`, with Node and Chrome installed:
- `node tools/check-catalog.mjs` compares the shop with the internal stock list. It needs `web-catalog-from-pos.csv` in the folder above `website`; that file is private and is not in the repository
- `node tools/test-pages.mjs 390` (also 768, 1440) checks every page
- `node tools/test-shop.mjs browse` (also cart, checkout) clicks through the shop
- `node tools/shots.mjs <folder> <filter> full` takes screenshots

The page, shop and screenshot tools need `npm install` in `tools` first.

`tools` is for our work only. On a web host, upload only `site`.
