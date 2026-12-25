// Builds the site into ./site from src/. Needs only Node.js: node build.mjs
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { catalog } from './tools/catalog.mjs';
const HERE = import.meta.dirname, SRC = path.join(HERE, 'src'), OUT = path.join(HERE, 'site');
const json = f => JSON.parse(fs.readFileSync(path.join(SRC, 'data', f), 'utf8'));
const cfg = json('config.json'), { categories, devices, products } = catalog(path.join(SRC, 'data')); // stock from products.json, requests from request.json
globalThis.CE_DATA = { config: cfg, categories, products }; await import(pathToFileURL(path.join(SRC, 'js/store.js')).href);
const { byId, money, choices, isOut, first, price, priceText, lowest, lowText, condition, requests, isRequest } = globalThis.CE;
const e = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const views = p => p.category === 'iphone' ? ['pair', 'detail'] : ['pair'];
const picturesOf = p => (p.options.find(o => o.pic)?.values || [{ id: 'default' }]).flatMap(v => [...views(p), ...(p.id === HERO ? ['hero'] : [])].map(w => `${p.id}_${v.id}_${w}`));
const HERO = 'iphone-17-pro-max';

// Stop on data mistakes instead of building a wrong shop
const bad = [];
if (new Set(products.map(p => p.id)).size !== products.length) bad.push('Two products share an id');
for (const p of products) {
  if (!categories.some(c => c.id === p.category)) bad.push(`${p.id}: unknown category`);
  if (!choices(p).length && !requests(p).length) bad.push(`${p.id}: nothing to sell`);
  for (const [v, x] of Object.entries(p.variants)) if (!(x.price > 0) || (v ? v.split('+') : []).length !== p.options.length || CE.values(p, v).includes(undefined)) bad.push(`${p.id}: choice "${v}" is wrong`);
  for (const v of requests(p)) if (p.variants[v] || condition(p, v) !== 'Brand New' || CE.values(p, v).length !== 3 || CE.values(p, v).includes(undefined)) bad.push(`${p.id}: request "${v}" is wrong`);
  if (p.category === 'iphone' && choices(p).some(v => !['Used', 'Brand New'].includes(condition(p, v)))) bad.push(`${p.id}: a phone has no condition`);
  // The box is not a visible choice on a used phone, so two used handsets that differ only in the box could not both be reached
  const at = p.options.findIndex(o => o.name === 'Box'), used = p.category === 'iphone' && at >= 0 ? choices(p).filter(v => CE.boxMode(p, v)).map(v => v.split('+').filter((x, i) => i !== at).join('+')) : [];
  if (new Set(used).size !== used.length) bad.push(`${p.id}: the same used phone is listed with and without its box`);
  for (const n of picturesOf(p)) for (const z of ['', '-s']) if (!fs.existsSync(path.join(SRC, `assets/img/${n}${z}.webp`))) bad.push(`missing picture ${n}${z}.webp (run node tools/render.mjs)`);
}
if (categories[0].id !== 'iphone') bad.push('categories.json: iPhone must be the first category');
if (!(cfg.fullSetBoxPrice > 0)) bad.push('config.json: fullSetBoxPrice is not an amount');
if (bad.length) { console.error('Not built:\n- ' + bad.join('\n- ')); process.exit(1); }

// Device only or a full set box, for used phones. Same look on the product and budget pages.
const boxPick = (id, name, legend, attrs = '') => `<fieldset id="${id}" class="picks box"${attrs}><legend>${legend}</legend><label><input type="radio" name="${name}" value="device" checked><span>Device only</span></label><label><input type="radio" name="${name}" value="full"><span>Full set box <small>+ ${money(cfg.fullSetBoxPrice)}</small>${name === 'set-box' ? ' <small class="over" id="set-box-over" hidden></small>' : ''}</span></label></fieldset>`;

const phones = products.filter(p => p.category === 'iphone'), extras = products.filter(p => p.category !== 'iphone');
const sw = p => p.options.find(o => o.type === 'swatch')?.values[0];
const pic = (p, view = 'pair', o = {}) => { const s = o.sw || CE.picture(p, first(p)), b = `assets/img/${p.id}_${s}_${view}`, [a, z] = view === 'hero' ? [900, 1800] : [600, 1200], c = p.options.find(x => x.type === 'swatch')?.values.find(x => x.id === s);
  return `<img ${o.id ? `id="${o.id}" ` : ''}src="${b}-s.webp" srcset="${b}-s.webp ${a}w, ${b}.webp ${z}w" sizes="${o.sizes || '(max-width:700px) 50vw, 25vw'}" width="${z}" height="${z}" alt="${o.alt === '' ? '' : e(`Illustration of ${p.name}${c ? ' in ' + c.name : ''}`)}" data-sw="${s}" ${o.eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`; };
const stageOf = p => CE.stage(p, first(p));
// The conditions in the shop's list. A request is not one of them: newToOrder is its label, "More" when some Brand New are in stock.
const conditions = p => p.options.find(o => o.name === 'Condition')?.values.map(v => v.name).filter(n => choices(p).some(v => condition(p, v) === n)) || [];
const newest = json('phones.json').models.map(m => m.id); // newest first, the order of the group that can be requested
const newToOrder = p => !requests(p).length ? '' : conditions(p).includes('Brand New') ? 'More Brand New to order' : 'Brand New to order', ORDER = 'shop.html?category=iphone&amp;condition=to-order';
const fitsOf = p => [...new Set([...devices.map(d => d.id).filter(d => CE.fits(p, d).length), ...(['cases', 'camera', 'glass'].includes(p.category) && /Galaxy|Pixel/.test(p.name + p.options.map(o => o.values.map(v => v.name)).join()) ? ['other'] : [])])];
const deviceOptions = devices.map(d => `<option value="${d.id}">${d.name}</option>`).join('') + '<option value="other">Samsung or Pixel</option>';
const anyStock = p => choices(p).some(v => !isOut(p, v));
const wait = t => `<span class="wait">${t}</span>`;
const arrow = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>';

const address = cfg.address ? `${cfg.address.street}, ${cfg.address.city} ${cfg.address.postcode}` : null;
const intl = n => n.replace(/\D/g, '').replace(/^0/, '94'); // 070 389 3033 becomes 94703893033
const tel = cfg.phone ? `tel:+${intl(cfg.phone)}` : null;
const waLink = (n, t = '') => `https://wa.me/${intl(n)}${t && '?text=' + encodeURIComponent(t)}`, hello = `Hello ${cfg.name}, I have a question.`;
const out = 'target="_blank" rel="noopener"';
const NAV = [['shop.html?category=iphone', 'iPhone'], ['shop.html?category=accessories', 'Accessories'], ['budget.html', 'Budget'], ['compare.html', 'Compare'], ['store.html', 'Store']];
function layout({ file, name, title, desc, body, ld, attrs = '' }) {
  const here = cfg.siteUrl ? new URL(file === 'index.html' ? '' : file, cfg.siteUrl).href : null;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${e(title)}</title>
<meta name="description" content="${e(desc)}">
${cfg.preview || ['cart', 'checkout'].includes(name) ? '<meta name="robots" content="noindex">' : ''}
${here ? `<link rel="canonical" href="${here}">` : ''}
<meta property="og:title" content="${e(title)}"><meta property="og:description" content="${e(desc)}"><meta property="og:type" content="website">
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="assets/brand/favicon.png" type="image/png">
${cfg.siteUrl ? `<link rel="preload" href="assets/fonts/InstrumentSans.woff2" as="font" type="font/woff2" crossorigin>` : ''}
<script>/* Scroll motion is on only when it can work. If motion.js does not start, everything shows. */
(function(d){if(!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion:reduce)').matches)return;d.classList.add('anim');setTimeout(function(){if(!window.CE_MOTION)d.classList.remove('anim')},1500)})(document.documentElement)</script>
<link rel="stylesheet" href="site.css">
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body data-page="${name}"${attrs}>
<a class="skip" href="#main">Skip to content</a>
${cfg.preview ? `<p class="notice">Preview. The shop has not approved this website yet.</p>` : ''}
<header class="head">
<a class="mark" href="index.html" aria-label="${cfg.name}, home"><img src="assets/brand/mark-black.png" width="160" height="106" alt=""></a>
<button id="menu-button" type="button" aria-expanded="false" aria-controls="nav">Menu</button>
<nav id="nav" aria-label="Main">${NAV.map(([h, t]) => `<a href="${h}"${h === 'budget.html' ? ' class="nav-budget"' : ''}${h === file ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
<div class="head-icons"><a class="find" id="search-link" href="shop.html" aria-label="Search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.75" cy="10.75" r="6.5"/><path d="m15.6 15.6 4.65 4.65"/></svg></a>
<a class="bag" id="bag-link" href="cart.html" aria-label="Bag"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.75 8h14.5l.95 12.25H3.8L4.75 8Z"/><path d="M8.5 10.75V7a3.5 3.5 0 0 1 7 0v3.75"/></svg><span id="bag-count"></span></a></div>
${name === 'shop' ? '' : `<form id="search" class="head-search" action="shop.html" role="search" hidden><input type="search" name="q" placeholder="Search products" aria-label="Search products" autocomplete="off" enterkeyhint="search"><button type="button" id="search-close" aria-label="Close search"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></form>`}
</header>
<main id="main" tabindex="-1">
${body}
</main>
<footer class="foot">
<div class="foot-in">
<img class="foot-logo" src="assets/brand/logo-white.png" width="720" height="422" alt="${cfg.name}. ${cfg.tagline}" loading="lazy">
<nav class="foot-list" aria-label="Shop"><h2>Shop</h2><a href="shop.html">All products</a><a href="shop.html?category=iphone">iPhone</a><a href="shop.html?category=accessories">Accessories</a><a href="shop.html?category=glass">Tempered glass</a><a href="shop.html?category=cases">Cases and straps</a><a href="shop.html?category=charging">Charging</a><a href="budget.html">Shop by budget</a><a href="compare.html">Compare iPhone</a></nav>
<nav aria-label="Help"><h2>Help</h2><a href="store.html">Store and contact</a><a href="delivery.html">Delivery</a><a href="returns.html">Returns</a><a href="warranty.html">Warranty</a><a href="privacy.html">Privacy</a></nav>
${address ? `<div class="foot-shop"><h2>Visit</h2><div><p>${e(cfg.address.street)}<br>${e(cfg.address.city)} ${e(cfg.address.postcode)}</p><p>${e(cfg.hours).replace(', ', '<br>')}</p></div><div><a href="${tel}">${e(cfg.phone)}</a>${cfg.whatsapp ? `<a href="${waLink(cfg.whatsapp, hello)}" ${out}>${e(cfg.whatsapp)} (WhatsApp)</a>` : ''}<a href="mailto:${e(cfg.email)}">${e(cfg.email)}</a>${cfg.instagram ? `<a href="${e(cfg.instagram)}" ${out}>Instagram</a>` : ''}</div></div>` : ''}
</div>
<p class="legal">${cfg.name} is an independent shop, not an Apple Store or Apple Authorised Reseller. Trademarks belong to their owners. Pictures are our own illustrations.</p>
</footer>
${cfg.whatsapp ? '' : `<dialog id="chat" aria-labelledby="chat-title"><h2 id="chat-title">Your WhatsApp message</h2><p>${cfg.phone ? 'WhatsApp is not connected yet, so nothing is sent. Copy your message, or call the shop.' : 'The shop’s WhatsApp number is not set yet, so nothing is sent.'}</p><textarea id="chat-text" rows="7" readonly aria-label="Message"></textarea><div class="actions"><button class="button" type="button" id="chat-copy">Copy message</button>${tel ? `<a class="button quiet" href="${tel}">Call ${e(cfg.phone)}</a>` : ''}<form method="dialog"><button class="text-button">Close</button></form></div></dialog>`}
<p id="live" class="sr" role="status"></p>
<script src="motion.js" onerror="document.documentElement.classList.remove('anim')"></script><script src="data.js"></script><script src="store.js"></script><script src="app.js"></script>
</body>
</html>
`.replace(/^\s*\n/gm, '');
}

const card = (p, i = 0, big = false, r = 'pic', q = '') => `<a data-r="${r}" class="card${big ? ' big' : ''}" href="product-${p.id}.html${q}" data-id="${p.id}" data-i="${i}" data-category="${p.category}" data-price="${choices(p).length ? lowest(p).price : ''}" data-fits="${fitsOf(p).join(' ')}" data-condition="${conditions(p).join(',')}" data-name="${e(p.name)}"${requests(p).length ? ` data-newest="${newest.indexOf(p.id)}"` : ''} data-stock="${anyStock(p) ? 'yes' : 'no'}" data-search="${e([p.name, p.brand, p.line, categories.find(c => c.id === p.category).name, ...p.options.flatMap(o => o.values.map(v => v.name)), ...[newToOrder(p)].filter(Boolean)].join(' ').toLowerCase())}">
<span class="card-stage" style="--stage:${stageOf(p)}">${pic(p, 'pair', { alt: '', sizes: big ? '(max-width:700px) 100vw, 50vw' : undefined })}</span>
<span class="card-name">${e(p.name)}</span><span class="card-price">${q ? lowText(p, CE.fits(p, q.slice(5))) : lowText(p)}</span>${conditions(p).length || newToOrder(p) ? `<span class="card-cond">${conditions(p).join(' or ') || newToOrder(p)}</span>` : ''}${conditions(p).length && newToOrder(p) ? `<span class="card-order">${newToOrder(p)}</span>` : ''}${anyStock(p) || !choices(p).length ? '' : '<span class="card-out">Out of stock</span>'}</a>`;

const pages = {};
const add = (file, o) => { pages[file] = layout({ file, name: o.name || file.replace('.html', ''), ...o }); };

// Budget amounts to tap: the cheapest and dearest phone in stock and three in between, rounded up to Rs 5,000
const phonePrices = phones.flatMap(p => choices(p).filter(v => !isOut(p, v)).map(v => CE.price(p, v))).sort((a, b) => a - b), up = (n, k = 5000) => Math.ceil(n / k) * k;
const quick = [...new Set([0, .2, .5, .8, 1].map(q => up(phonePrices[Math.round(q * (phonePrices.length - 1))])))];
// Home: round amounts, each kept only while it opens a phone in stock that the smaller one does not
const homeQuick = [100000, 150000, 200000, 300000].filter((n, i, a) => phonePrices.some(x => x <= n && x > (a[i - 1] || 0)));

// Home
{
  const h = byId[HERO], hv = first(h), lineup = phones.slice(0, 6);
  const tile = (id, view, cls, swId) => { const p = byId[id], v = choices(p).find(x => x.startsWith(swId + '+')), s = CE.values(p, v)[0];
    return `<article data-r="tile" class="tile ${cls}" style="--stage:${s.stage}"><div class="tile-text"><h3>${p.name}</h3><p>${condition(p, v)}, ${s.name}</p><p class="tile-price">${lowText(p, choices(p).filter(x => x.startsWith(swId + '+') && condition(p, x) === condition(p, v)))}</p><a class="button" href="product-${id}.html?v=${v}">Choose<span class="sr"> ${p.name}</span></a></div>${pic(p, view, { sw: s.id, sizes: '(max-width:900px) 100vw, 60vw' })}</article>`; };
  const feat = ['anker-r50i-nc', 'magsafe-clear-case', 'original-20w-usb-c-adapter', 'wiwu-power-bank-10000', 'soundcore-select-4-go'].map(id => byId[id]).filter(Boolean);
  add('index.html', { name: 'home', ld: address ? { '@context': 'https://schema.org', '@type': 'MobilePhoneStore', name: cfg.name, address: { '@type': 'PostalAddress', streetAddress: cfg.address.street, addressLocality: cfg.address.city, postalCode: cfg.address.postcode, addressCountry: 'LK' }, telephone: tel?.slice(4), email: cfg.email, openingHours: cfg.hoursCode, hasMap: cfg.mapUrl, sameAs: [cfg.instagram].filter(Boolean) } : null, title: `${cfg.name} | iPhone, cases, tempered glass and charging`, desc: 'Used and Brand New iPhones, cases, tempered glass, lens guards, chargers, cables, power banks and earbuds. Prices and stock are shown before you order.', body: `
<section class="hero" style="--stage:${sw(h).stage}">
<h1>Everything<br>for you.</h1>
<div class="hero-img">${pic(h, 'hero', { id: 'hero-img', eager: true, sizes: '(max-width:900px) 100vw, 62vw' })}</div>
<div class="hero-foot">
<div><h2>${h.name}</h2><p>${condition(h, hv)}, ${CE.label(h, hv, 'Condition')}</p><p>${lowText(h)}</p></div>
<a class="button" id="hero-link" href="product-${h.id}.html">See this iPhone</a>
</div></section>
<section class="lineup" aria-labelledby="lineup-h"><div class="wrap split" data-r="rise"><h2 id="lineup-h">Newest models first.</h2><a class="more" href="shop.html?category=iphone">See all ${phones.length} models ${arrow}</a><a class="more" href="compare.html">Compare them ${arrow}</a></div>
<ul data-r="models" class="models" aria-label="iPhone models">${lineup.map(p => `<li style="--h:${p.art.h ? (p.art.h / 16.34).toFixed(3) : 1}"><a href="product-${p.id}.html"><span class="model-img">${pic(p, 'pair', { alt: '', sizes: '240px' })}</span><strong>${p.name}</strong><span>${conditions(p).join(' or ')}</span></a></li>`).join('')}</ul>${phones.some(p => requests(p).length) ? `<p class="wrap order-link" data-r="rise"><a class="more" href="${ORDER}">Request a Brand New iPhone ${arrow}</a></p>` : ''}</section>
<section class="budget-home" aria-labelledby="budget-h"><div class="wrap" data-r="rise"><div><h2 id="budget-h">What is your budget?</h2><p class="lead">See the phones at or under it, then covers and accessories for what is left.</p></div><form id="budget-home" action="budget.html" novalidate><label for="amount-home">Your budget in rupees</label><div class="amount"><span aria-hidden="true">Rs</span><input id="amount-home" inputmode="numeric" autocomplete="off" aria-describedby="home-error"><button class="button" type="submit">See devices</button></div><p id="home-error" class="error" role="alert" hidden></p><ul class="quick" aria-label="Quick amounts">${homeQuick.map(n => `<li><a href="budget.html#${n}">${CE.money(n)}</a></li>`).join('')}</ul></form></div></section>
<section class="tiles" aria-label="iPhone">${tile('iphone-air', 'pair', 'a', 'cloud-white')}${tile('iphone-16', 'detail', 'b crop', 'pink')}${tile('iphone-13-pro', 'detail', 'c crop', 'sierra-blue')}${tile('iphone-14-pro', 'pair', 'd', 'deep-purple')}</section>
<section class="wrap block" aria-labelledby="now-h"><div class="split" data-r="rise"><h2 id="now-h">Accessories</h2><a class="more" href="shop.html?category=accessories">See all accessories ${arrow}</a></div><div class="featured">${feat.map((p, i) => card(p, i, i === 0, 'card')).join('')}</div></section>
<section class="wrap block" aria-labelledby="cat-h"><h2 id="cat-h" class="sr">Categories</h2><form class="device-pick" action="shop.html" data-r="rise"><input type="hidden" name="category" value="accessories"><label for="device-home">Which iPhone do you have?</label><select id="device-home" name="for">${deviceOptions}</select><button class="button" type="submit">See what fits</button></form><ul class="cats">${[['cases', 'silicone-case'], ['glass', 'duodon-3d-glass'], ['charging', 'anker-zolo-20w-charger'], ['audio', 'original-earpods']].map(([c, id]) => { const k = categories.find(x => x.id === c); return `<li data-r="row"><a href="shop.html?category=${c}"><strong>${k.name}</strong><span>${k.blurb}</span>${pic(byId[id], 'pair', { alt: '', sizes: '180px' })}</a></li>`; }).join('')}</ul></section>
<section class="how" aria-labelledby="how-h"><div class="wrap" data-r="list"><h2 id="how-h">Know exactly what you are ordering.</h2><dl>
<div><dt>The exact one</dt><dd>Pick the colour, storage or fit. The price and stock change with your choice.</dd></div>
<div><dt>Stock comes first</dt><dd>Every choice shows In stock or Out of stock before you add it.</dd></div>
<div><dt>Order on WhatsApp</dt><dd>Your bag becomes a WhatsApp message to the shop. You check it and press send.</dd></div>
<div><dt>Delivered or picked up</dt><dd>Island-wide delivery, or collect it from the shop${cfg.address ? ' in ' + cfg.address.city : ''}.</dd></div></dl></div></section>
<section class="wrap block visit" aria-labelledby="visit-h" data-r="rise"><h2 id="visit-h">Come in, or send a message.</h2>${contact()}</section>` });
}
function contact() {
  return `<div class="contact"><dl><div><dt>Address</dt><dd>${address ? `${e(cfg.address.street)}<br>${e(cfg.address.city)} ${e(cfg.address.postcode)}` : wait('Shop address to be added')}</dd></div><div><dt>Phone</dt><dd>${cfg.phone ? `<a href="${tel}">${e(cfg.phone)}</a>${cfg.phoneOnWhatsapp ? '<small>Also on WhatsApp</small>' : ''}` : wait('Phone number to be added')}</dd></div>${cfg.whatsapp ? `<div><dt>WhatsApp</dt><dd><a href="${waLink(cfg.whatsapp, hello)}" ${out}>${e(cfg.whatsapp)}</a></dd></div>` : ''}<div><dt>Opening hours</dt><dd>${cfg.hours ? e(cfg.hours).replace(', ', '<br>') : wait('Opening hours to be added')}</dd></div>${cfg.email ? `<div><dt>Email</dt><dd><a href="mailto:${e(cfg.email)}">${e(cfg.email)}</a></dd></div>` : ''}${cfg.instagram ? `<div><dt>Instagram</dt><dd><a href="${e(cfg.instagram)}" ${out}>cell_express.lk</a></dd></div>` : ''}</dl><div class="actions">${cfg.whatsapp ? `<a class="button" href="${waLink(cfg.whatsapp, hello)}" ${out}>Message on WhatsApp</a>` : ''}${tel ? `<a class="button${cfg.whatsapp ? ' quiet' : ''}" href="${tel}">Call the shop</a>` : ''}${cfg.mapUrl ? `<a class="button quiet" href="${e(cfg.mapUrl)}" ${out}>Get directions</a>` : ''}${cfg.whatsapp ? '' : '<button class="text-button" type="button" data-chat>Write a WhatsApp message</button>'}</div></div>`;
}

// Shop
const toOrder = phones.filter(p => requests(p).length), orderBlurb = 'The shop brings these in when you ask. It confirms the price and time on WhatsApp before you order.';
const BLURB = 'iPhones marked Used or Brand New, and accessories in stock.', EXTRAS = 'Cases, tempered glass, charging, audio and more. Pick a category, or your iPhone.';
add('shop.html', { name: 'shop', title: `Shop | ${cfg.name}`, desc: 'iPhones, cases, tempered glass, camera protection, charging, cables, power banks, audio, storage and car chargers with prices and stock.', body: `
<div class="wrap page-head"><h1>Shop</h1><p id="blurb">${BLURB}</p></div>
<form id="filters" class="wrap filters" data-blurb="${BLURB}" data-accessories="${EXTRAS}" data-order="${orderBlurb}">
<fieldset class="chips"><legend class="sr">Category</legend>${[{ id: 'all', name: 'All' }, categories[0], { id: 'accessories', name: 'Accessories' }, ...categories.slice(1)].map((c, i) => `<label><input type="radio" name="category" value="${c.id}"${i ? '' : ' checked'}><span>${c.name}</span></label>`).join('')}</fieldset>
<div class="tools"><label class="sort" id="for-box">Which iPhone do you have? <select name="for"><option value="">Any</option>${deviceOptions}</select></label>
<label class="sort" id="condition-box" hidden>Condition <select name="condition"><option value="">Any</option><option>Brand New</option><option>Used</option>${toOrder.length ? '<option value="to-order">Brand New to order</option>' : ''}</select></label>
<label class="search"><span class="sr">Search products</span><input type="search" name="q" placeholder="Search products"></label>
<label class="check"><input type="checkbox" name="stock"> In stock only</label>
<label class="sort">Sort <select name="sort"><option value="featured">Shop order</option><option value="low">Price, low to high</option><option value="high">Price, high to low</option><option value="name">Name</option></select></label></div></form>
<div class="wrap"><p id="result-count" class="count" role="status">${products.length} products</p><p id="order-note" class="order-note" hidden>${toOrder.length ? `Want it Brand New? <a href="${ORDER}">See the ${toOrder.length} models the shop can bring to order</a>` : ''}</p><h2 class="sr">Products</h2><div id="grid" class="grid"><div id="order-head" class="order-head" hidden><h2>Brand New to order</h2><p>${orderBlurb}</p></div>${products.map((p, i) => card(p, i)).join('')}</div>
<div id="none" class="none" hidden><p>No product matches. Try another word or category.</p><button class="button quiet" type="button" id="clear">Clear filters</button></div></div>` });

// Shop by budget. The lists are filled in by app.js.
{
  const part = (id, h) => `<section id="${id}" class="set-part" aria-labelledby="${id}-h" hidden><h2 id="${id}-h">${h}</h2><p class="hint"></p><p class="note"></p><ul class="items"></ul><div class="actions"><button type="button" class="button quiet show-all" hidden>Show more</button><button type="button" class="text-button show-over" hidden>Show what goes over my budget</button></div></section>`;
  add('budget.html', { name: 'budget', title: `Shop by budget | ${cfg.name}`, desc: 'Enter your budget in rupees. See Used and Brand New iPhones at or under it, back covers and tempered glass that fit, and accessories.', body: `
<div class="wrap page-head"><h1>Shop by budget</h1><p>One amount for the phone, the cover, the glass and the accessories.</p></div>
<form id="budget" class="wrap budget" novalidate><div><label for="amount">Your budget in rupees</label><div class="amount"><span aria-hidden="true">Rs</span><input id="amount" inputmode="numeric" autocomplete="off" aria-describedby="amount-error"><button class="button" type="submit">Show devices</button></div><p id="amount-error" class="error" role="alert" hidden></p></div>
<div><input type="range" id="slide" min="${Math.floor(phonePrices[0] / 5000) * 5000}" max="${up(phonePrices.at(-1) + 25000)}" step="5000" value="${quick[2]}" aria-label="Budget slider"><div class="quick" role="group" aria-label="Quick amounts">${quick.map(n => `<button type="button" data-amount="${n}">${CE.money(n)}</button>`).join('')}</div></div></form>
<noscript><p class="wrap">This page needs JavaScript. You can see every phone and price in the <a href="shop.html">shop</a>.</p></noscript>
<div id="result" class="wrap two set-page" hidden><div>
<section aria-labelledby="phones-h"><h2 id="phones-h">Choose a phone</h2><fieldset id="conditions" class="chips"><legend class="sr">Condition</legend>${[['', 'All'], ['Used', 'Used'], ['Brand New', 'Brand New']].map(([v, t], i) => `<label><input type="radio" name="condition" value="${v}"${i ? '' : ' checked'}><span>${t}</span></label>`).join('')}</fieldset><p id="phone-count" class="count"></p>
<div id="phones" class="phones" role="radiogroup" aria-labelledby="phones-h"></div><div class="actions"><button type="button" class="button quiet" id="phones-more" hidden>Show more devices</button><button type="button" class="button" id="use-low" hidden>Use the lowest price</button><button type="button" class="button quiet" id="any" hidden>Show Used and Brand New</button></div>${boxPick('set-box', 'set-box', 'Box for <bdi class="set-box-phone"></bdi>: <span id="set-box-name">Device only</span>', ' hidden')}<p id="set-box-fixed" class="fixed" hidden><span>Box for <bdi class="set-box-phone"></bdi>:</span> <bdi id="set-box-text"></bdi></p></section>
${part('covers', 'Back covers')}${part('glass', 'Tempered glass')}${part('suits', 'Accessories')}${part('general', 'General accessories')}</div>
<aside class="summary" id="set" aria-labelledby="set-h" tabindex="-1"><h2 id="set-h">Your set</h2><p id="set-empty">Nothing chosen yet.</p><ul id="set-list"></ul><dl><div><dt>Your budget</dt><dd id="set-budget"></dd></div><div><dt>Total</dt><dd id="set-total"></dd></div><div class="set-left"><dt id="left-label"></dt><dd id="set-left"></dd></div></dl><p id="set-from" class="hint" hidden>From is the lowest price. The shop confirms the exact item and price on WhatsApp.</p><button type="button" class="button" id="set-add">Add all to bag</button><div id="set-done" hidden><p></p><div class="actions"><a class="button" href="checkout.html">Go to checkout</a><a class="button quiet" href="cart.html">View bag</a></div></div><p class="hint">Cash prices. Delivery is not included, and the shop confirms the fee.</p></aside></div>
<p id="bar" class="bar" hidden><span><strong id="bar-total"></strong> <span id="bar-left"></span></span><a class="button" href="#set">Your set</a></p>` });
}

// Products
for (const p of products) {
  const v = first(p), vals = v.split('+'), swId = CE.picture(p, v), cat = categories.find(c => c.id === p.category);
  const ask = isRequest(p, v), newHere = conditions(p).includes('Brand New'); // ask: the page opens on a request
  const phone = p.category === 'iphone', q = `?for=${p.id}`;
  const goes = phone && [extras.find(x => x.category === 'cases' && fitsOf(x).includes(p.id) && x.options.some(o => o.type)) || extras.find(x => x.category === 'cases' && fitsOf(x).includes(p.id)), extras.find(x => x.category === 'glass' && fitsOf(x).includes(p.id)), extras.find(x => x.category === 'camera' && fitsOf(x).includes(p.id)), extras.find(x => x.category === 'cables' && x.conn === p.conn), byId['anker-zolo-20w-charger'], byId['wiwu-power-bank-10000'], byId['anker-r50i-nc']].filter(Boolean);
  const same = products.filter(x => x.category === p.category), at = same.indexOf(p), more = (phone ? goes : [...same.slice(at + 1), ...same.slice(0, at)]).slice(0, 4);
  const taps = CE.colours(p, vals, false), tap = x => taps?.list.find(t => t.id === x.id);
  const opts = p.options.map((o, i) => { const now = o.values.find(x => x.id === vals[i]) || o.values[0];
    // A used phone shows its box below. The list's own Box row stays only for a Brand New one.
    const box = phone && o.name === 'Box'; if (box && !choices(p).some(c => !CE.boxMode(p, c))) return `<input type="hidden" name="o${i}" value="${now.id}">`;
    const brought = o.name === 'Condition' && requests(p).length && !newHere;
    if (o.values.length === 1) return `<div class="fixed"><input type="hidden" name="o${i}" value="${now.id}"><span>${o.name}:</span> ${e(now.name)}${brought ? ', brought to order' : ''}</div>`;
    if (o.name === 'Model' && o.values.length > 6) return `<div class="field"><label for="o${i}">Which phone do you have?</label><select id="o${i}" name="o${i}">${o.values.map(x => `<option value="${x.id}"${x === now ? ' selected' : ''}>${e(x.name)}</option>`).join('')}</select></div>`;
    return `<fieldset${box ? ` id="box-own"${CE.boxMode(p, v) ? ' hidden' : ''}` : o.name === 'Condition' ? ' id="cond-pick"' : ''} class="${o.type === 'swatch' ? `swatches${taps ? ' priced' : ''}${taps?.list.length === 4 ? ' by-two' : ''}` : 'picks'}${o.values.some(x => x.name.length > 20) ? ' long' : ''}"><legend>${o.name}: <span id="o${i}-name">${e(now.name)}</span></legend>${o.values.map(x => `<label${o.type === 'swatch' ? ` class="dot" style="--c:${x.hex}"${CE.offered(p, vals, i, x.id) ? '' : ' hidden'}` : ''}><input type="radio" name="o${i}" value="${x.id}"${x === now ? ' checked' : ''}><span class="nm">${e(x.name)}${brought && x.name === 'Brand New' ? ' <small>Brought to order</small>' : ''}</span>${o.type === 'swatch' ? ` <span class="cost">${tap(x)?.text || ''}</span> <span class="also">${tap(x)?.also || ''}</span>` : ''}<span class="sr state"></span></label>`).join('')}${o.type === 'swatch' && conditions(p).includes('Used') ? `<p id="used-note" class="used-note"${taps?.note ? '' : ' hidden'}>Used phones are priced one by one. The price depends on each phone’s condition.</p>` : ''}</fieldset>`; }).join('');
  const mode = CE.boxMode(p, v), modes = choices(p).map(c => CE.boxMode(p, c)), hide = m => mode === m ? '' : ' hidden';
  const boxes = (modes.includes('choose') ? boxPick('box-pick', 'box', 'Box: <span id="box-name">Device only</span>', hide('choose')) : '') + (modes.includes('included') ? `<div class="fixed" id="box-fixed"${hide('included')}><span>Box:</span> <bdi id="box-text">${CE.boxText(p, v)}</bdi></div>` : '');
  add(`product-${p.id}.html`, { name: 'product', attrs: ` data-product="${p.id}"`, title: `${p.name} | ${cfg.name}`, desc: `${[p.name, p.line?.replace(/\.$/, ''), conditions(p).join(' or ') || newToOrder(p), lowText(p)].filter(Boolean).join('. ')}.`,
    ld: { '@context': 'https://schema.org', '@type': 'Product', name: p.name, ...(p.brand && { brand: { '@type': 'Brand', name: p.brand } }), ...(choices(p).length && { offers: choices(p).map(c => ({ '@type': 'Offer', ...(c && { name: CE.label(p, c) }), price: price(p, c), priceCurrency: 'LKR', ...(phone && { itemCondition: `https://schema.org/${condition(p, c) === 'Used' ? 'Used' : 'New'}Condition` }), availability: `https://schema.org/${isOut(p, c) ? 'OutOfStock' : 'InStock'}` })) }) },
    body: `
<div class="product"><div class="stage" style="--stage:${CE.stage(p, v)}"><nav class="crumb" aria-label="Breadcrumb"><a href="shop.html">Shop</a> / <a href="shop.html?category=${cat.id}">${cat.name}</a></nav>
${pic(p, 'pair', { id: 'shot', sw: swId, eager: true, sizes: '(max-width:900px) 100vw, 60vw' })}
<div class="views" role="group" aria-label="Picture">${[['pair', 'Whole'], ['detail', 'Close']].map(([w, t], i) => `<button type="button" data-view="${w}" aria-pressed="${!i}"${views(p).includes(w) && phone ? '' : ' hidden'}><img src="assets/img/${p.id}_${swId}_${views(p).includes(w) ? w : 'pair'}-s.webp" data-view="${w}" alt="" width="64" height="64">${t}</button>`).join('')}<span>Illustration</span></div></div>
<div class="buy"><h1>${e(p.name)}</h1>${p.line ? `<p class="lead">${e(p.line)}</p>` : ''}
<div class="price-box"><p class="price-label" id="price-label">${ask ? 'Brand New, brought to order' : 'Cash price'}</p><p class="price"><span id="price">${priceText(p, v)}</span>${phone ? ` <span class="tag" id="cond"${ask ? ' hidden' : ''}>${condition(p, v)}</span>` : ''}</p>
<div id="koko-box"${ask ? ' hidden' : ''}><p class="koko"><span>KOKO</span> <strong id="koko">${CE.isFrom(p, v) ? 'From ' : ''}${ask ? '' : CE.koko(price(p, v))}</strong></p><p class="koko-note">Pay in ${cfg.koko.instalments} instalments</p></div></div>
${requests(p).length ? `<p id="request-note" class="request-note"${ask ? '' : ' hidden'}>The shop confirms the price and time on WhatsApp before you order.</p>` : ''}
<p id="stock" class="stock"${ask ? ' hidden' : ''}>${ask ? '' : isOut(p, v) ? 'Out of stock' : 'In stock'}</p>
<p id="from-note" class="hint"${CE.isFrom(p, v) ? '' : ' hidden'}>The shop has this choice at more than one price. This is the lowest. The shop confirms the exact ${phone ? 'handset' : 'item'} on WhatsApp.</p>
<form id="options" novalidate>${opts}${boxes}<p id="changed" class="changed" hidden></p>
${p.ask ? `<div class="field"><label for="note">${p.ask}</label><input id="note" name="note" maxlength="40" placeholder="${p.askHint}" aria-describedby="note-error" required><p id="note-error" class="error" hidden>${p.askError}</p></div>` : ''}
<div class="actions"><button id="add" class="button" type="submit"${ask ? ' hidden disabled' : ''}>Add to bag</button><button id="wa" class="button${ask ? '' : ' quiet'}" type="button">${ask ? 'Request this iPhone' : 'Order on WhatsApp'}</button></div>
<p id="added" class="added" hidden><span></span> <a href="cart.html">View bag</a></p></form>
<p class="hint">Island-wide delivery or store pickup. <a href="delivery.html">Delivery</a>, <a href="returns.html">returns</a> and <a href="warranty.html">warranty</a> terms are still being confirmed.</p></div></div>
${p.specs ? `<section class="wrap block specs" aria-labelledby="spec-h" data-r="list"><h2 id="spec-h">Specifications</h2><div><dl>${Object.entries(p.specs).map(([k, x]) => `<div><dt>${k}</dt><dd>${e(x)}</dd></div>`).join('')}</dl><p class="hint">From <a href="${p.specSource}" rel="noopener">Apple’s US specification page</a>. Models sold in Sri Lanka may differ. Water resistance is the rating for a new phone.</p><a class="more" href="compare.html?m=${[p.id, ...['iphone-17-pro-max', 'iphone-air', 'iphone-16'].filter(x => x !== p.id)].slice(0, 3).join(',')}">Compare with other models ${arrow}</a></div></section>` : ''}
<section class="wrap block" aria-labelledby="more-h"><h2 id="more-h" data-r="rise">${phone ? 'To go with it' : 'You may also need'}</h2><div class="grid few">${more.map((x, i) => card(x, i, false, 'card', phone && fitsOf(x).includes(p.id) ? q : '')).join('')}</div></section>` });
}

// Compare
{
  const rows = ['Display', 'Chip', 'Rear camera', 'Material', 'Depth', 'Weight', 'Water resistance'], start = ['iphone-17-pro-max', 'iphone-air', 'iphone-16'];
  const side = p => { const h = p.art.h || 11.78, d = p.art.d || 1.13; return `<span class="side" style="height:${(h * 9).toFixed(0)}px;width:${(d * 9).toFixed(1)}px;background:${sw(p).hex}"></span><span>${p.specs.Depth}</span>`; };
  const cell = (p, r) => r === 'top' ? `<a class="cmp-img" style="--stage:${stageOf(p)}" href="product-${p.id}.html">${pic(p, 'pair', { sizes: '(max-width:700px) 50vw, 33vw' })}</a>` : r === 'price' ? `${conditions(p).map(c => `<p class="cmp-price"><b>${c}</b> ${lowText(p, choices(p).filter(v => condition(p, v) === c))}</p>`).join('')}${requests(p).length ? `<p class="cmp-price"><b>${conditions(p).includes('Brand New') ? 'Other Brand New' : 'Brand New'}, brought to order</b> ${CE.ASK}</p>` : ''}<a class="button" href="product-${p.id}.html">Choose<span class="sr"> ${p.name}</span></a>` : r === 'side' ? side(p)
    : r === 'finish' ? `<span class="mini">${p.options[0].values.map(v => `<i style="--c:${v.hex}"></i>`).join('')}</span>${p.options[0].values.map(v => v.name).join(', ')}` : r === 'storage' ? p.options[1].values.map(v => v.name).join(', ') : e(p.specs[r]);
  const all = [['top', 'Model'], ['price', 'Condition and cash price'], ['side', 'Side view, to one scale'], ['finish', 'Finishes'], ['storage', 'Storage'], ...rows.map(r => [r, r])];
  add('compare.html', { title: `Compare iPhone | ${cfg.name}`, desc: 'Compare three iPhone models by size, display, cameras, storage and weight.', body: `
<div class="wrap page-head"><h1>Compare iPhone</h1><p>Choose the models to put side by side. Every iPhone in the shop is here, and the Brand New ones it can bring to order.</p></div>
<div class="wrap"><table class="compare"><caption class="sr">iPhone comparison</caption><thead><tr>${start.map((id, i) => `<th scope="col"><label class="sr" for="m${i}">Model ${i + 1}</label><select id="m${i}">${phones.map(p => `<option value="${p.id}"${p.id === id ? ' selected' : ''}>${p.name}</option>`).join('')}</select></th>`).join('')}</tr></thead>
<tbody>${all.map(([r, t]) => `${r === 'top' ? '' : `<tr class="row-name"><th scope="rowgroup" colspan="3">${t}</th></tr>`}<tr class="r-${r.toLowerCase().replace(/ /g, '-')}">${start.map((id, i) => `<td data-col="${i}" data-row="${r}">${cell(byId[id], r)}</td>`).join('')}</tr>`).join('')}</tbody></table>
<p class="hint">Specifications are from Apple’s US pages: ${[...new Set(phones.map(p => p.specSource))].map((u, i) => `<a href="${u}" rel="noopener">${phones.find(p => p.specSource === u).name}</a>`).join(', ')}. Models sold in Sri Lanka may differ.</p>
<div hidden>${phones.map(p => `<div id="cmp-${p.id}">${all.map(([r]) => `<template data-row="${r}">${cell(p, r)}</template>`).join('')}</div>`).join('')}</div></div>` });
}

// Bag and checkout. The checkout turns the bag into a WhatsApp message.
add('cart.html', { name: 'cart', title: `Your bag | ${cfg.name}`, desc: 'Review your bag.', body: `
<div class="wrap cart"><h1 tabindex="-1">Your bag</h1>
<p id="undo" class="undo" hidden>Removed. <button type="button" class="text-button">Undo</button></p>
<div id="empty" hidden><p class="lead">Your bag is empty.</p><a class="button" href="shop.html">Go to the shop</a></div>
<div id="full" class="two" hidden><ul id="lines" class="lines"></ul><aside class="summary" aria-labelledby="sum-h"><h2 id="sum-h">Summary</h2><dl><div><dt>Subtotal</dt><dd id="subtotal"></dd></div><div><dt>Delivery</dt><dd>To be confirmed</dd></div><div class="total"><dt>Total</dt><dd id="total"></dd></div></dl><p class="hint">The delivery fee is not included.</p><p class="hint" id="has-from" hidden>From means the shop has that choice at more than one price. The shop confirms the exact item and price on WhatsApp.</p><a class="button" id="to-checkout" role="link" href="checkout.html">Checkout</a><a class="more" href="shop.html">Keep shopping</a></aside></div></div>` });
const field = (n, l, type, ac, x = '') => `<div class="field"><label for="${n}">${l}</label><input id="${n}" name="${n}" type="${type}" autocomplete="${ac}" aria-describedby="${n}-error" required ${x}><p id="${n}-error" class="error"></p></div>`;
add('checkout.html', { name: 'checkout', title: `Checkout | ${cfg.name}`, desc: 'Send your order to the shop on WhatsApp.', body: `
<div class="wrap cart"><h1>Checkout</h1><div id="blocked" hidden><p class="lead">Your bag is empty or has an item that cannot be ordered.</p><a class="button" href="cart.html">Open the bag</a></div>
<div id="checkout-body" class="two" hidden><div><section id="again" class="again" aria-labelledby="again-h" hidden><h2 id="again-h">Did WhatsApp open?</h2><p>Your order reaches the shop only when you press send in WhatsApp. Your bag is still here.</p><div class="actions"><a class="button" id="wa-again" href="checkout.html">Open WhatsApp again</a><button class="button quiet" type="button" id="wa-copy">Copy message</button></div><details><summary>See the message</summary><textarea id="wa-text" rows="12" readonly aria-label="Your order message"></textarea></details><p class="again-more">${tel ? `<a href="${tel}">Call ${e(cfg.phone)}</a>` : ''}<button class="text-button" type="button" id="wa-empty">Empty bag</button></p></section>
<form id="checkout" novalidate>
<fieldset><legend>Your details</legend><div class="pairs">${field('name', 'Name', 'text', 'name', 'maxlength="80"')}${field('phone', 'Phone', 'tel', 'tel', 'maxlength="20"')}</div></fieldset>
<fieldset><legend>How would you like to get it?</legend><div class="choice"><label><input type="radio" name="method" value="delivery" checked><span><strong>Delivery</strong><small>Island-wide. The shop confirms the fee and time.</small></span></label><label><input type="radio" name="method" value="pickup"><span><strong>Store pickup</strong><small>${address ? e(address) : 'Shop address to be added'}</small></span></label></div>
<div id="address-fields" class="pairs">${field('address', 'Address', 'text', 'street-address', 'maxlength="160"').replace('"field"', '"field full"')}${field('city', 'City', 'text', 'address-level2', 'maxlength="60"')}</div>
<div class="field"><label for="notes">Note (optional)</label><textarea id="notes" name="notes" rows="2" maxlength="300"></textarea></div></fieldset>
<button class="button" id="place" type="submit">Order on WhatsApp</button><p class="hint">WhatsApp opens with your order typed in. Check it and press send.</p></form></div><aside class="summary" aria-labelledby="sum-h"><h2 id="sum-h">Your order</h2><ul id="order-lines"></ul><dl><div><dt id="get-label">Delivery</dt><dd id="get-value">To be confirmed</dd></div><div class="total"><dt>Total</dt><dd id="order-total"></dd></div></dl><p class="hint" id="fee-note">The delivery fee is not included. The shop confirms it on WhatsApp.</p><a class="more" href="cart.html">Edit bag</a></aside></div></div>` });

// Store and policies
add('store.html', { name: 'store', title: `Store and contact | ${cfg.name}`, desc: `Find ${cfg.name} and get in touch.`, body: `
<div class="wrap page-head"><h1>Store and contact</h1><p>${cfg.address ? `Visit us in ${cfg.address.city}, seven days a week.` : 'Visit the shop, or call.'}</p></div><div class="wrap store">${contact()}${cfg.mapUrl && cfg.address ? `<a class="map" data-r="rise" href="${e(cfg.mapUrl)}" ${out}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.5s7-6.6 7-12a7 7 0 0 0-14 0c0 5.4 7 12 7 12Z"/><circle cx="12" cy="9.5" r="2.5"/></svg><strong>${e(cfg.address.city)}</strong><span>${e(cfg.address.street)}</span><span class="more">Open in Google Maps ${arrow}</span></a>` : `<div class="map">${wait('Map to be added')}</div>`}</div>
<section class="wrap block visit" data-r="rise"><h2>Before you visit</h2><ul class="plain"><li><a href="delivery.html">Delivery and pickup</a></li><li><a href="returns.html">Returns</a></li><li><a href="warranty.html">Warranty</a></li></ul></section>` });
const policy = (f, t, d, q) => add(f + '.html', { name: 'policy', title: `${t} | ${cfg.name}`, desc: d, body: `<div class="wrap page-head"><h1>${t}</h1><p>${d}</p></div><div class="wrap policy"><p class="alert">${q.some(Array.isArray) ? 'Some answers are still waiting for the shop’s text.' : 'Waiting for the shop’s text. The headings show what this page will answer. Nothing here is a promise yet.'}</p>${q.map(x => { const [h, a] = [].concat(x); return `<section data-r="rise"><h2>${h}</h2><p>${a || wait('Text to be supplied by the shop')}</p></section>`; }).join('')}</div>` });
policy('delivery', 'Delivery and pickup', 'How orders reach you, and how to collect one.', [['Where do you deliver?', 'Island-wide, across Sri Lanka.'], 'How much is delivery?', 'How long does it take?', address ? ['How do I collect from the store?', `Choose Store pickup at checkout, then collect from ${e(address)}. We are open ${e(cfg.hours)}.`] : 'How do I collect from the store?']);
policy('returns', 'Returns', 'What to do if something is not right.', ['Which items can be returned?', 'How many days do I have?', 'What condition must the item be in?', 'How are refunds paid?']);
policy('warranty', 'Warranty', 'What is covered, for how long, and how to claim.', ['Which products have a warranty?', 'How long does it last, and who provides it?', 'What is not covered?', 'How do I make a claim?']);
policy('privacy', 'Privacy', 'What happens to the details you give us.', [['What do we collect, and why?', 'Your name, phone number, delivery address and note, so the shop can prepare your order. They stay in this browser tab until you send them. A budget you type stays in this tab too, and is not sent.'], ['Who gets my details?', 'They go to the shop through WhatsApp when you send the message. WhatsApp handles the message under its own terms. This website does not keep a copy.'], 'How can you ask us to delete your details?']);

fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) if (f.endsWith('.html') && !pages[f]) fs.unlinkSync(path.join(OUT, f)); // pages of removed products
for (const [f, h] of Object.entries(pages)) fs.writeFileSync(path.join(OUT, f), h);
const slim = products.map(({ id, name, brand, category, options, variants, requests, art, ask, conn, cover }) => ({ id, name, brand, category, options: options.map(o => ({ ...o, values: o.values.map(({ art, ...v }) => v) })), variants, requests, art: { stage: art.stage }, ask, conn, cover }));
const { note, ...pub } = cfg; if (cfg.whatsapp) pub.whatsapp = intl(cfg.whatsapp);
fs.writeFileSync(path.join(OUT, 'data.js'), '// Made by build.mjs. Edit src/data instead.\nglobalThis.CE_DATA=' + JSON.stringify({ config: pub, categories, devices, products: slim }) + ';\n');
for (const f of ['motion.js', 'store.js', 'app.js']) fs.copyFileSync(path.join(SRC, 'js', f), path.join(OUT, f));
fs.copyFileSync(path.join(SRC, 'css/site.css'), path.join(OUT, 'site.css')); fs.rmSync(path.join(OUT, 'assets/img'), { recursive: true, force: true }); fs.cpSync(path.join(SRC, 'assets'), path.join(OUT, 'assets'), { recursive: true });
console.log(`${Object.keys(pages).length} pages built in ${OUT}`);
