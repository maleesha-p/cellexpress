# CellExpress website preview

## Open it
Open `website/site/` and double-click `index.html`. Use Chrome or Edge. No internet or installation is needed.

## Change it
Edit files in `src`, then run `node build.mjs` in the `website` folder. Do not edit `site`; it is rebuilt each time.

- `src/data/products.json`: products, prices, choices and stock. A tool writes it from the shop's list, so do not edit it by hand. See New stock list below.
- `src/data/phones.json`: the phone models, their colours and specifications.
- `koko` in `src/data/config.json`: the number of instalments and the percentage used for the KOKO line. It is for information only.
- `fullSetBoxPrice` in `src/data/config.json`: what a full set box adds to a used phone, in rupees. Phones that the shop's list already sells with a box do not get it.
- `src/data/config.json`: phone, WhatsApp, address, hours and other shop details. `null` shows a marked placeholder.
- `whatsapp` in the same file is the one number that gets every WhatsApp button and order.
- Motion: `src/js/motion.js` and the end of `src/css/site.css`. An element with `data-r` arrives once when it scrolls into view. Without scripts, in print and with reduced motion, everything is simply visible.
- Before launch: set `preview` to `false` (removes the top notice and lets search engines list the site) and set `siteUrl`.
- Pictures are in `src/assets/img` as `<id>_<choice>_pair.webp` with a small `-s.webp` copy, and `_detail` for phones. The build stops and names any that are missing.

## New stock list
The private files stay in the folder above `website`: `cellexpress-pos-phones.csv`, `cellexpress-pos-accessories.csv`, `cellexpress-pos-tempered-glass.csv` and `cellexpress-names.json` (turns the shop's names into public names).

1. Replace the lists. Only rows with status `include` are used. In the tempered glass list that is every row with stock above 0.
2. `node tools/import-stock.mjs` writes `products.json`. If a name, colour, model or condition is not clear, it writes nothing and lists what to fix.
3. `node tools/render.mjs` draws pictures for new models or colours. It is needed only when the build names a missing picture.
4. `node build.mjs`, then `node tools/check-catalog.mjs`.

A phone whose condition is not set stays off. To add it, write Used or Brand New and `include` in the list and repeat the steps. When the shop has the same choice at several prices, the site shows From and the lowest price.

## Shop by budget
`budget.html` works from the same catalogue. Covers come from products with `cover: true` whose choice names the phone in `fits`. Lens guards and tempered glass also need `fits`. Cables and earphones match by `conn`. A cover the shop lists for "17 Pro / 17 Pro Max" together is not offered as a match, here or under "Which iPhone do you have?", because the two sizes differ. Both places use `CE.fits` in `src/js/store.js`. The quick amounts and the slider follow the phone prices at each build. The amount stays in the browser tab.

## Technology and why
Plain HTML, CSS and JavaScript, built from one data file. It is fast, easy for search engines to read, cheap to host and not tied to one company. The bag and checkout already work in the browser.

Later: an admin area and live stock need either a small server with a database, or the same data moved to Shopify or WooCommerce. Card payment is not on the site now; it always needs a server, see `payments.md`.

## Tests
From `website`, with Node and Chrome installed:
- `node tools/check-catalog.mjs` compares the finished site with the shop's lists, row by row: price, choice, condition and stock. It needs the private lists
- `node tools/test-pages.mjs 390` (any width, and a height such as `844 390`) checks every page
- `node tools/test-motion.mjs` checks motion, print, reduced motion and the page without scripts
- `node tools/test-shop.mjs browse` (also `glass`, `cart`, `checkout`) clicks through the shop. `glass` needs the private lists
- `node tools/test-menu.mjs 1280 720` (any width and height) checks the menu, the accessories view, the phone row and the footer
- `node tools/test-budget.mjs amounts` (also `typing`, `fit`, `order`) checks the budget page. `fit` compares the covers and tempered glass for every phone with the shop's list and needs the private lists
- `node tools/shots.mjs <folder> <filter> full` takes screenshots

The page, shop and screenshot tools need `npm install` in `tools` first.

`tools` is for our work only. On a web host, upload only `site`.
