// Builds the site into ./site from src/. Needs only Node.js: node build.mjs
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const HERE = import.meta.dirname, SRC = path.join(HERE, 'src'), OUT = path.join(HERE, 'site');
const json = f => JSON.parse(fs.readFileSync(path.join(SRC, 'data', f), 'utf8'));
const cfg = json('config.json'), { categories, products } = json('products.json');
globalThis.CE_DATA = { config: cfg, categories, products }; await import(pathToFileURL(path.join(SRC, 'js/store.js')).href);
const { byId, money, choices, isOut, range, first, price } = globalThis.CE;
const e = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Stop on data mistakes instead of building a wrong shop
const bad = [];
if (new Set(products.map(p => p.id)).size !== products.length) bad.push('Two products share an id');
for (const p of products) {
  if (!categories.some(c => c.id === p.category)) bad.push(`${p.id}: unknown category`);
  if (!(p.price > 0)) bad.push(`${p.id}: price missing`);
  for (const o of p.outOfStock) if (!choices(p).includes(o)) bad.push(`${p.id}: outOfStock "${o}" is not a choice`);
  const s = p.options.find(o => o.type === 'swatch');
  for (const v of s ? s.values : [{ id: 'default' }]) for (const w of ['pair', 'detail']) for (const z of ['', '-s']) if (!fs.existsSync(path.join(SRC, `assets/img/${p.id}_${v.id}_${w}${z}.webp`))) bad.push(`missing picture ${p.id}_${v.id}_${w}${z}.webp`);
}
if (bad.length) { console.error('Not built:\n- ' + bad.join('\n- ')); process.exit(1); }

const phones = products.filter(p => p.category === 'iphone'), real = products.filter(p => !p.sample);
const sw = p => p.options.find(o => o.type === 'swatch')?.values[0];
const pic = (p, view = 'pair', o = {}) => { const s = o.sw || sw(p)?.id || 'default', b = `assets/img/${p.id}_${s}_${view}`, [a, z] = view === 'hero' ? [900, 1800] : [600, 1200];
  return `<img ${o.id ? `id="${o.id}" ` : ''}src="${b}-s.webp" srcset="${b}-s.webp ${a}w, ${b}.webp ${z}w" sizes="${o.sizes || '(max-width:700px) 50vw, 25vw'}" width="${z}" height="${z}" alt="${o.alt === '' ? '' : e(`Illustration of ${p.name}${sw(p) ? ' in ' + (p.options.find(x => x.type === 'swatch').values.find(x => x.id === s).name) : ''}`)}" data-sw="${s}" ${o.eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`; };
const stageOf = p => sw(p)?.stage || p.art.stage;
const priceText = p => { const [a, b] = range(p); return (a === b ? '' : 'From ') + money(a); };
const sample = '<span class="tag">Sample</span>';
const anyStock = p => choices(p).some(v => !isOut(p, v));
const wait = t => `<span class="wait">${t}</span>`;
const arrow = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>';

const NAV = [['shop.html?category=iphone', 'iPhone'], ['shop.html?category=charging', 'Charging'], ['shop.html?category=audio', 'Audio'], ['shop.html?category=cases', 'Cases'], ['compare.html', 'Compare'], ['store.html', 'Store']];
function layout({ file, name, title, desc, body, ld, attrs = '' }) {
  const here = cfg.siteUrl ? new URL(file === 'index.html' ? '' : file, cfg.siteUrl).href : null;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(title)}</title>
<meta name="description" content="${e(desc)}">
${cfg.preview || ['cart', 'checkout', 'payment-demo', 'confirmation'].includes(name) ? '<meta name="robots" content="noindex">' : ''}
${here ? `<link rel="canonical" href="${here}">` : ''}
<meta property="og:title" content="${e(title)}"><meta property="og:description" content="${e(desc)}"><meta property="og:type" content="website">
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="assets/brand/favicon.png" type="image/png">
${cfg.siteUrl ? `<link rel="preload" href="assets/fonts/InstrumentSans.woff2" as="font" type="font/woff2" crossorigin>` : ''}
<link rel="stylesheet" href="site.css">
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body data-page="${name}"${attrs}>
<a class="skip" href="#main">Skip to content</a>
${cfg.preview ? '<p class="notice">Preview. iPhone models, iPhone prices and contact details are samples.</p>' : ''}
<header class="head">
<a class="mark" href="index.html" aria-label="${cfg.name}, home"><img src="assets/brand/mark-black.png" width="160" height="106" alt=""></a>
<button id="menu-button" type="button" aria-expanded="false" aria-controls="nav">Menu</button>
<nav id="nav" aria-label="Main">${NAV.map(([h, t]) => `<a href="${h}"${h === file ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
<a class="bag" id="bag-link" href="cart.html">Bag <span id="bag-count"></span></a>
</header>
<main id="main" tabindex="-1">
${body}
</main>
<footer class="foot">
<div class="foot-in">
<img class="foot-logo" src="assets/brand/logo-white.png" width="720" height="422" alt="${cfg.name}. ${cfg.tagline}" loading="lazy">
<nav aria-label="Shop"><h2>Shop</h2><a href="shop.html">All products</a>${categories.map(c => `<a href="shop.html?category=${c.id}">${c.name}</a>`).join('')}<a href="compare.html">Compare iPhone</a></nav>
<nav aria-label="Help"><h2>Help</h2><a href="store.html">Store and contact</a><a href="delivery.html">Delivery</a><a href="returns.html">Returns</a><a href="warranty.html">Warranty</a><a href="privacy.html">Privacy</a></nav>
</div>
<p class="legal">${cfg.name} is an independent shop. It is not an Apple Store and does not present itself as an Apple Authorised Reseller. Apple, iPhone, iPad, EarPods and Lightning are trademarks of Apple Inc. Other names belong to their owners. Product pictures are our own illustrations, not maker photos.</p>
</footer>
<dialog id="chat" aria-labelledby="chat-title"><h2 id="chat-title">Your WhatsApp message</h2><p>The shop’s WhatsApp number is not set yet, so nothing is sent. This is the message that will open in WhatsApp.</p><textarea id="chat-text" rows="7" readonly aria-label="Message"></textarea><div class="actions"><button class="button" type="button" id="chat-copy">Copy message</button><form method="dialog"><button class="button quiet">Close</button></form></div></dialog>
<p id="live" class="sr" role="status"></p>
<script src="data.js"></script><script src="store.js"></script><script src="payments.js"></script><script src="app.js"></script>
</body>
</html>
`.replace(/^\s*\n/gm, '');
}

const card = (p, i = 0, big = false) => `<a class="card${big ? ' big' : ''}" href="product-${p.id}.html" data-i="${i}" data-category="${p.category}" data-price="${range(p)[0]}" data-name="${e(p.name)}" data-stock="${anyStock(p) ? 'yes' : 'no'}" data-search="${e([p.name, p.brand, p.line, categories.find(c => c.id === p.category).name, ...p.options.flatMap(o => o.values.map(v => v.name))].join(' ').toLowerCase())}">
<span class="card-stage" style="--stage:${stageOf(p)}">${pic(p, 'pair', { alt: '', sizes: big ? '(max-width:700px) 100vw, 50vw' : undefined })}</span>
<span class="card-name">${e(p.name)}</span><span class="card-price">${priceText(p)} ${p.sample ? sample : ''}</span>${anyStock(p) ? '' : '<span class="card-out">Out of stock</span>'}</a>`;

const pages = {};
const add = (file, o) => { pages[file] = layout({ file, name: o.name || file.replace('.html', ''), ...o }); };

// Home
{
  const h = byId['iphone-18-pro'], lineup = [...phones].sort((a, b) => phones.indexOf(a) - phones.indexOf(b));
  const tile = (id, view, cls, swId) => { const p = byId[id], s = p.options[0].values.find(v => v.id === swId) || sw(p);
    return `<article class="tile ${cls}" style="--stage:${s.stage}"><div class="tile-text"><h3>${p.name}</h3><p>${p.line}</p><p class="tile-price">${priceText(p)} ${sample}</p><a class="button" href="product-${id}.html?v=${s.id}+256gb">Choose<span class="sr"> ${p.name}</span></a></div>${pic(p, view, { sw: s.id, sizes: '(max-width:900px) 100vw, 60vw' })}</article>`; };
  const feat = real.filter(p => p.featured); feat.unshift(...feat.splice(feat.findIndex(p => p.id === 'anker-soundcore-r50i-nc'), 1));
  add('index.html', { name: 'home', title: `${cfg.name} | iPhone, charging, audio and cases`, desc: 'Choose an iPhone finish and storage, or shop adapters, power banks, earbuds and cases. Prices and stock are shown before you order.', body: `
<section class="hero" style="--stage:${sw(h).stage}">
<h1>Everything<br>for you.</h1>
<div class="hero-img">${pic(h, 'hero', { id: 'hero-img', eager: true, sizes: '(max-width:900px) 100vw, 62vw' })}</div>
<div class="hero-foot">
<div><h2>${h.name}</h2><p>${priceText(h)} ${sample}</p></div>
<fieldset class="finish"><legend>Finish: <span id="hero-finish">${sw(h).name}</span></legend>${h.options[0].values.map((v, i) => `<label class="dot" style="--c:${v.hex}"><input type="radio" name="hero-finish" value="${v.id}"${i ? '' : ' checked'}><span class="sr">${v.name}</span></label>`).join('')}</fieldset>
<a class="button" id="hero-link" href="product-${h.id}.html">Choose yours</a>
</div></section>
<section class="lineup" aria-labelledby="lineup-h"><div class="wrap split"><h2 id="lineup-h">Six models, side by side.</h2><a class="more" href="compare.html">Compare them ${arrow}</a></div>
<ul class="models" tabindex="0" aria-label="iPhone models">${lineup.map(p => `<li${p.art.kind === 'duo' ? ' class="wide"' : ''} style="--h:${p.art.h ? (p.art.h / 16.34).toFixed(3) : 1}"><a href="product-${p.id}.html"><span class="model-img">${pic(p, 'pair', { alt: '', sizes: '240px' })}</span><strong>${p.name}</strong><span>${p.specs.Display.split(/ OLED| inner/)[0]}</span></a></li>`).join('')}</ul></section>
<section class="tiles" aria-label="iPhone">${tile('iphone-duo', 'pair', 'a', 'night-sky')}${tile('iphone-air', 'detail', 'b crop', 'light-gold')}${tile('iphone-17', 'detail', 'c crop', 'sage')}${tile('iphone-18-pro-max', 'pair', 'd', 'burgundy')}</section>
<section class="wrap block" aria-labelledby="now-h"><div class="split"><h2 id="now-h">In the shop now</h2><a class="more" href="shop.html">See all products ${arrow}</a></div><div class="featured">${feat.map((p, i) => card(p, i, i === 0)).join('')}</div></section>
<section class="wrap block" aria-labelledby="cat-h"><h2 id="cat-h" class="sr">Categories</h2><ul class="cats">${[['charging', 'anker-power-adapter-20w'], ['audio', 'apple-lightning-earpods'], ['cases', 'just-fun-case']].map(([c, id]) => { const k = categories.find(x => x.id === c); return `<li><a href="shop.html?category=${c}"><strong>${k.name}</strong><span>${k.blurb}</span>${pic(byId[id], 'pair', { alt: '', sizes: '180px' })}</a></li>`; }).join('')}</ul></section>
<section class="how" aria-labelledby="how-h"><div class="wrap"><h2 id="how-h">Know exactly what you are ordering.</h2><dl>
<div><dt>The exact one</dt><dd>Pick the colour, storage or fit. The price and stock change with your choice.</dd></div>
<div><dt>Stock comes first</dt><dd>Every choice shows In stock or Out of stock before you add it.</dd></div>
<div><dt>Card or WhatsApp</dt><dd>Pay by card, or send the same order as a WhatsApp message.${cfg.preview ? ' Card payment is a demo in this preview.' : ''}</dd></div>
<div><dt>Delivered or picked up</dt><dd>Choose delivery or store pickup at checkout.</dd></div></dl></div></section>
<section class="wrap block visit" aria-labelledby="visit-h"><h2 id="visit-h">Come in, or send a message.</h2>${contact()}</section>` });
}
function contact() {
  return `<div class="contact"><dl><div><dt>Address</dt><dd>${cfg.address ? e(cfg.address) : wait('Shop address to be added')}</dd></div><div><dt>Phone</dt><dd>${cfg.phone ? `<a href="tel:${e(cfg.phone.replace(/[^+\d]/g, ''))}">${e(cfg.phone)}</a>` : wait('Phone number to be added')}</dd></div><div><dt>Opening hours</dt><dd>${cfg.hours ? e(cfg.hours) : wait('Opening hours to be added')}</dd></div>${cfg.email ? `<div><dt>Email</dt><dd><a href="mailto:${e(cfg.email)}">${e(cfg.email)}</a></dd></div>` : ''}</dl><div class="actions"><button class="button" type="button" data-chat>Message on WhatsApp</button>${cfg.mapUrl ? `<a class="button quiet" href="${e(cfg.mapUrl)}">Open the map</a>` : ''}</div></div>`;
}

// Shop
add('shop.html', { name: 'shop', title: `Shop | ${cfg.name}`, desc: 'iPhone, charging, audio, cases and camera protection with prices and stock.', body: `
<div class="wrap page-head"><h1>Shop</h1><p id="blurb">iPhone, charging, audio, cases and camera protection.</p></div>
<form id="filters" class="wrap filters" data-blurb="iPhone, charging, audio, cases and camera protection.">
<fieldset class="chips"><legend class="sr">Category</legend>${[{ id: 'all', name: 'All' }, ...categories].map((c, i) => `<label><input type="radio" name="category" value="${c.id}"${i ? '' : ' checked'}><span>${c.name}</span></label>`).join('')}</fieldset>
<div class="tools"><label class="search"><span class="sr">Search products</span><input type="search" name="q" placeholder="Search products"></label>
<label class="check"><input type="checkbox" name="stock"> In stock only</label>
<label class="sort">Sort <select name="sort"><option value="featured">Shop order</option><option value="low">Price, low to high</option><option value="high">Price, high to low</option><option value="name">Name</option></select></label></div></form>
<div class="wrap"><p id="result-count" class="count" role="status">${products.length} products</p><h2 class="sr">Products</h2><div id="grid" class="grid">${products.map((p, i) => card(p, i)).join('')}</div>
<div id="none" class="none" hidden><p>No product matches. Try another word or category.</p><button class="button quiet" type="button" id="clear">Clear filters</button></div></div>` });

// Products
for (const p of products) {
  const v = first(p), vals = v.split('+'), s = p.options.findIndex(o => o.type === 'swatch'), swId = s < 0 ? 'default' : vals[s], cat = categories.find(c => c.id === p.category);
  const more = (p.sample ? ['anker-power-adapter-20w', 'usb-c-c-cable-60w', 'wiwu-power-bank-10000mah', 'anker-soundcore-r50i-nc'].map(x => byId[x]) : [...products.filter(x => x !== p && x.category === p.category), ...real.filter(x => x !== p && x.category !== p.category && x.featured)].slice(0, 4));
  const opts = p.options.map((o, i) => o.values.length === 1 ? `<div class="fixed"><input type="hidden" name="o${i}" value="${o.values[0].id}"><span>${o.name}</span> ${e(o.values[0].name)}</div>`
    : `<fieldset class="${o.type === 'swatch' ? 'swatches' : o.values.length === 4 && o.name === 'Storage' ? 'picks four' : 'picks'}"><legend>${o.name}: <span id="o${i}-name">${e(o.values.find(x => x.id === vals[i]).name)}</span></legend>${o.values.map(x => `<label${o.type === 'swatch' ? ` class="dot" style="--c:${x.hex}"` : ''}><input type="radio" name="o${i}" value="${x.id}"${x.id === vals[i] ? ' checked' : ''}><span class="${o.type === 'swatch' ? 'name sr' : ''}">${e(x.name)}</span><span class="sr"></span></label>`.replace('<span class="name sr">' + e(x.name) + '</span><span class="sr"></span>', `<span class="nm">${e(x.name)}</span><span class="sr"></span>`)).join('')}</fieldset>`).join('');
  add(`product-${p.id}.html`, { name: 'product', attrs: ` data-product="${p.id}"`, title: `${p.name} | ${cfg.name}`, desc: `${p.name}. ${p.line} ${p.sample ? 'Sample listing.' : priceText(p) + '.'}`,
    ld: p.sample ? null : { '@context': 'https://schema.org', '@type': 'Product', name: p.name, ...(p.brand && { brand: { '@type': 'Brand', name: p.brand } }), offers: choices(p).map(c => ({ '@type': 'Offer', ...(c && { name: CE.label(p, c) }), price: price(p, c), priceCurrency: 'LKR', availability: `https://schema.org/${isOut(p, c) ? 'OutOfStock' : 'InStock'}` })) },
    body: `
<div class="product"><div class="stage" style="--stage:${CE.stage(p, v)}"><nav class="crumb" aria-label="Breadcrumb"><a href="shop.html">Shop</a> / <a href="shop.html?category=${cat.id}">${cat.name}</a></nav>
${pic(p, 'pair', { id: 'shot', sw: swId, eager: true, sizes: '(max-width:900px) 100vw, 60vw' })}
<div class="views" role="group" aria-label="Picture">${[['pair', 'Whole'], ['detail', 'Close']].map(([w, t], i) => `<button type="button" data-view="${w}" aria-pressed="${!i}"><img src="assets/img/${p.id}_${swId}_${w}-s.webp" data-view="${w}" alt="" width="64" height="64">${t}</button>`).join('')}<span>Illustration</span></div></div>
<div class="buy"><h1>${e(p.name)}</h1><p class="lead">${e(p.line)}</p>
<p class="price"><span id="price">${money(price(p, v))}</span> ${p.sample ? '<span class="tag">Sample price</span>' : ''}</p><p id="stock" class="stock">In stock</p>
<form id="options" novalidate>${opts}
${p.ask ? `<div class="field"><label for="note">${p.ask}</label><input id="note" name="note" maxlength="40" placeholder="For example iPhone 16 Pro" aria-describedby="note-error" required><p id="note-error" class="error" hidden>Enter your iPhone model so the shop can match it.</p></div>` : ''}
${p.sample ? `<dl class="terms"><div><dt>Cash price</dt><dd><span id="cash"></span></dd></div><div><dt>${cfg.sampleTerms.months} monthly payments</dt><dd><span id="monthly"></span> a month</dd></div></dl><p class="hint">Sample terms to show the layout. The shop will confirm its cash discount and instalment plans.</p>` : ''}
<div class="actions"><button id="add" class="button" type="submit">Add to bag</button><button id="wa" class="button quiet" type="button">Order on WhatsApp</button></div>
<p id="added" class="added" hidden><span></span> <a href="cart.html">View bag</a></p></form>
<p class="hint">Delivery or store pickup. <a href="delivery.html">Delivery</a>, <a href="returns.html">returns</a> and <a href="warranty.html">warranty</a> details are waiting for the shop’s terms.</p></div></div>
${p.specs ? `<section class="wrap block specs" aria-labelledby="spec-h"><h2 id="spec-h">Specifications</h2><div><dl>${Object.entries(p.specs).map(([k, x]) => `<div><dt>${k}</dt><dd>${e(x)}</dd></div>`).join('')}</dl><p class="hint">From <a href="${p.specSource}" rel="noopener">Apple’s US specification page</a>. Models sold in Sri Lanka may differ.</p><a class="more" href="compare.html?m=${[p.id, ...['iphone-18-pro', 'iphone-air', 'iphone-17'].filter(x => x !== p.id)].slice(0, 3).join(',')}">Compare with other models ${arrow}</a></div></section>` : ''}
<section class="wrap block" aria-labelledby="more-h"><h2 id="more-h">${p.sample ? 'To go with it' : 'You may also need'}</h2><div class="grid few">${more.map((x, i) => card(x, i)).join('')}</div></section>` });
}

// Compare
{
  const rows = ['Display', 'Chip', 'Rear camera', 'Material', 'Depth', 'Weight', 'Water resistance'], start = ['iphone-18-pro', 'iphone-air', 'iphone-17'];
  const side = p => { const h = p.art.h || 11.78, d = p.art.d || 1.13; return `<span class="side" style="height:${(h * 9).toFixed(0)}px;width:${(d * 9).toFixed(1)}px;background:${sw(p).hex}"></span><span>${p.art.kind === 'duo' ? 'Closed' : p.specs.Depth}</span>`; };
  const cell = (p, r) => r === 'top' ? `<a class="cmp-img" style="--stage:${stageOf(p)}" href="product-${p.id}.html">${pic(p, 'pair', { sizes: '(max-width:700px) 50vw, 33vw' })}</a>` : r === 'price' ? `${priceText(p)} ${sample}<a class="button" href="product-${p.id}.html">Choose<span class="sr"> ${p.name}</span></a>` : r === 'side' ? side(p)
    : r === 'finish' ? `<span class="mini">${p.options[0].values.map(v => `<i style="--c:${v.hex}"></i>`).join('')}</span>${p.options[0].values.map(v => v.name).join(', ')}` : r === 'storage' ? p.options[1].values.map(v => v.name).join(', ') : e(p.specs[r]);
  const all = [['top', 'Model'], ['price', 'Price'], ['side', 'Side view, to one scale'], ['finish', 'Finishes'], ['storage', 'Storage'], ...rows.map(r => [r, r])];
  add('compare.html', { title: `Compare iPhone | ${cfg.name}`, desc: 'Compare three iPhone models by size, display, cameras, storage and weight.', body: `
<div class="wrap page-head"><h1>Compare iPhone</h1><p>Choose the models to put side by side. Prices are samples.</p></div>
<div class="wrap"><table class="compare"><caption class="sr">iPhone comparison</caption><thead><tr>${start.map((id, i) => `<th scope="col"><label class="sr" for="m${i}">Model ${i + 1}</label><select id="m${i}">${phones.map(p => `<option value="${p.id}"${p.id === id ? ' selected' : ''}>${p.name}</option>`).join('')}</select></th>`).join('')}</tr></thead>
<tbody>${all.map(([r, t]) => `${r === 'top' ? '' : `<tr class="row-name"><th scope="rowgroup" colspan="3">${t}</th></tr>`}<tr class="r-${r.toLowerCase().replace(/ /g, '-')}">${start.map((id, i) => `<td data-col="${i}" data-row="${r}">${cell(byId[id], r)}</td>`).join('')}</tr>`).join('')}</tbody></table>
<p class="hint">Specifications are from Apple’s US pages: ${[...new Set(phones.map(p => p.specSource))].map((u, i) => `<a href="${u}" rel="noopener">${phones.find(p => p.specSource === u).name}</a>`).join(', ')}. Models sold in Sri Lanka may differ.</p>
<div hidden>${phones.map(p => `<div id="cmp-${p.id}">${all.map(([r]) => `<template data-row="${r}">${cell(p, r)}</template>`).join('')}</div>`).join('')}</div></div>` });
}

// Bag, checkout, demo payment, confirmation
const sum = (extra = '') => `<aside class="summary" aria-labelledby="sum-h"><h2 id="sum-h">Your order</h2><ul id="order-lines"></ul><dl><div><dt id="get-label">Delivery</dt><dd id="get-value">To be confirmed</dd></div><div class="total"><dt>Total</dt><dd id="order-total"></dd></div></dl><p class="hint" id="fee-note">The delivery fee is not included. The shop has not set it yet.</p>${extra}</aside>`;
add('cart.html', { name: 'cart', title: `Your bag | ${cfg.name}`, desc: 'Review your bag.', body: `
<div class="wrap cart"><h1 tabindex="-1">Your bag</h1>
<div id="empty" hidden><p class="lead">Your bag is empty.</p><a class="button" href="shop.html">Go to the shop</a></div>
<div id="full" class="two" hidden><ul id="lines" class="lines"></ul><aside class="summary" aria-labelledby="sum-h"><h2 id="sum-h">Summary</h2><dl><div><dt>Subtotal</dt><dd id="subtotal"></dd></div><div><dt>Delivery</dt><dd>To be confirmed</dd></div><div class="total"><dt>Total</dt><dd id="total"></dd></div></dl><p class="hint">The delivery fee is not included.</p><p class="hint" id="has-sample">Lines marked Sample have sample prices.</p><a class="button" id="to-checkout" role="link" href="checkout.html">Checkout</a><a class="more" href="shop.html">Keep shopping</a></aside></div></div>` });
const field = (n, l, type, ac, x = '') => `<div class="field"><label for="${n}">${l}</label><input id="${n}" name="${n}" type="${type}" autocomplete="${ac}" aria-describedby="${n}-error" required ${x}><p id="${n}-error" class="error"></p></div>`;
add('checkout.html', { name: 'checkout', title: `Checkout | ${cfg.name}`, desc: 'Checkout.', body: `
<div class="wrap cart"><h1>Checkout</h1><div id="blocked" hidden><p class="lead">Your bag is empty or has an item that cannot be ordered.</p><a class="button" href="cart.html">Open the bag</a></div>
<div id="checkout-body" class="two" hidden><form id="checkout" novalidate><p id="declined" class="alert" tabindex="-1" hidden>The demo payment was declined. No money was taken and your bag is unchanged. Try again, or order on WhatsApp.</p>
<fieldset><legend>Your details</legend><div class="pairs">${field('first', 'First name', 'text', 'given-name')}${field('last', 'Last name', 'text', 'family-name')}${field('email', 'Email', 'email', 'email')}${field('phone', 'Phone', 'tel', 'tel')}</div></fieldset>
<fieldset><legend>How would you like to get it?</legend><div class="choice"><label><input type="radio" name="method" value="delivery" checked><span><strong>Delivery</strong><small>Fee and time to be confirmed by the shop</small></span></label><label><input type="radio" name="method" value="pickup"><span><strong>Store pickup</strong><small>${cfg.address ? e(cfg.address) : 'Shop address to be added'}</small></span></label></div>
<div id="address-fields" class="pairs">${field('address', 'Address', 'text', 'street-address').replace('"field"', '"field full"')}${field('city', 'City', 'text', 'address-level2')}</div>
<div class="field"><label for="notes">Notes (optional)</label><textarea id="notes" name="notes" rows="2" maxlength="300"></textarea></div></fieldset>
<fieldset><legend>How would you like to pay?</legend><div class="choice"><label><input type="radio" name="payment" value="card" checked><span><strong>Pay by card</strong><small>Demo only. No money is taken and no card number is asked for.</small></span></label><label><input type="radio" name="payment" value="whatsapp"><span><strong>Order on WhatsApp</strong><small>We prepare the message and you send it</small></span></label></div></fieldset>
<p id="form-error" class="alert" role="alert" hidden></p><button class="button" id="place" type="submit">Continue to demo payment</button><p class="hint">Your details stay in this browser tab in this preview. They are not sent anywhere.</p></form>${sum('<a class="more" href="cart.html">Edit bag</a>')}</div></div>` });
const none = '<div id="no-order" class="narrow" hidden><h1>No order here.</h1><p class="lead">Start from your bag.</p><a class="button" href="cart.html">Open the bag</a></div>';
add('payment-demo.html', { name: 'payment-demo', title: `Demo payment | ${cfg.name}`, desc: 'Demo payment page.', body: `
${none}<div id="pay" class="narrow" hidden><p class="demo-flag">Demo</p><h1>Card payment demo</h1><p class="lead">This page stands in for the payment company’s secure page. It takes no money, so do not enter a card number anywhere.</p><dl class="receipt"><div><dt>Order</dt><dd id="pay-id"></dd></div><div class="total"><dt>Total</dt><dd id="pay-total"></dd></div></dl><div class="actions"><button class="button" type="button" id="approve">Simulate approved payment</button><button class="button quiet" type="button" id="decline">Simulate declined payment</button></div><p><a class="more" href="checkout.html">Back to checkout</a></p></div>` });
add('confirmation.html', { name: 'confirmation', title: `Order | ${cfg.name}`, desc: 'Order confirmation.', body: `
${none}<div id="done" class="wrap cart" hidden><h1></h1><p id="done-text" class="lead"></p><div class="two"><div><dl class="receipt"><div><dt>Demo order number</dt><dd id="done-id"></dd></div><div><dt>Getting it to you</dt><dd id="done-how"></dd></div><div><dt>Payment</dt><dd id="done-pay"></dd></div></dl>
<div id="wa-order" hidden><label for="wa-text">Your message</label><textarea id="wa-text" rows="11" readonly></textarea><div class="actions"><button class="button" type="button" id="wa-send">Open WhatsApp</button><button class="button quiet" type="button" id="wa-copy">Copy message</button><button class="text-button" type="button" id="wa-empty">Empty bag</button></div></div><p><a class="more" href="shop.html">Back to the shop</a></p></div>${sum()}</div></div>` });

// Store and policies
add('store.html', { name: 'store', title: `Store and contact | ${cfg.name}`, desc: `Find ${cfg.name} and get in touch.`, body: `
<div class="wrap page-head"><h1>Store and contact</h1><p>Visit the shop, call, or ask on WhatsApp.</p></div><div class="wrap store">${contact()}<div class="map">${wait('Map and shop photo to be added')}</div></div>
<section class="wrap block visit"><h2>Before you visit</h2><ul class="plain"><li><a href="delivery.html">Delivery and pickup</a></li><li><a href="returns.html">Returns</a></li><li><a href="warranty.html">Warranty</a></li></ul></section>` });
const policy = (f, t, d, q) => add(f + '.html', { name: 'policy', title: `${t} | ${cfg.name}`, desc: d, body: `<div class="wrap page-head"><h1>${t}</h1><p>${d}</p></div><div class="wrap policy"><p class="alert">Waiting for the shop’s text. The headings show what this page will answer. Nothing here is a promise yet.</p>${q.map(x => `<section><h2>${x}</h2><p>${wait('Text to be supplied by the shop')}</p></section>`).join('')}</div>` });
policy('delivery', 'Delivery and pickup', 'How orders reach you, and how to collect one.', ['Where do you deliver?', 'How much is delivery?', 'How long does it take?', 'How do I collect from the store?']);
policy('returns', 'Returns', 'What to do if something is not right.', ['Which items can be returned?', 'How many days do I have?', 'What condition must the item be in?', 'How are refunds paid?']);
policy('warranty', 'Warranty', 'What is covered, for how long, and how to claim.', ['Which products have a warranty?', 'How long does it last, and who provides it?', 'What is not covered?', 'How do I make a claim?']);
policy('privacy', 'Privacy', 'What happens to the details you give us.', ['What do we collect, and why?', 'Who do we share it with?', 'How are card payments handled?', 'How can you ask us to delete your details?']);

fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) if (f.endsWith('.html') && !pages[f]) fs.unlinkSync(path.join(OUT, f)); // pages of removed products
for (const [f, h] of Object.entries(pages)) fs.writeFileSync(path.join(OUT, f), h);
const slim = products.map(({ id, name, brand, category, price, options, outOfStock, art, sample, ask }) => ({ id, name, brand, category, price, options, outOfStock, art: { stage: art.stage }, sample, ask }));
const { note, ...pub } = cfg;
fs.writeFileSync(path.join(OUT, 'data.js'), '// Made by build.mjs. Edit src/data instead.\nglobalThis.CE_DATA=' + JSON.stringify({ config: pub, categories, products: slim }) + ';\n');
for (const f of ['store.js', 'payments.js', 'app.js']) fs.copyFileSync(path.join(SRC, 'js', f), path.join(OUT, f));
fs.copyFileSync(path.join(SRC, 'css/site.css'), path.join(OUT, 'site.css')); fs.cpSync(path.join(SRC, 'assets'), path.join(OUT, 'assets'), { recursive: true });
console.log(`${Object.keys(pages).length} pages built in ${OUT}`);
