(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const { D, bag, money } = CE, page = document.body.dataset.page, query = new URLSearchParams(location.search);
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(k => k != null)); return n; };
  const say = t => { $('#live').textContent = ''; setTimeout(() => { $('#live').textContent = t; }, 30); };
  const session = {
    get() { try { return JSON.parse(sessionStorage.getItem('cellexpress-order')); } catch { return null; } },
    set(o) { try { sessionStorage.setItem('cellexpress-order', JSON.stringify(o)); return true; } catch { return false; } },
  };

  // Header
  const menu = $('#menu-button'), nav = $('#nav');
  const toggle = open => { menu.setAttribute('aria-expanded', open); nav.classList.toggle('open', open); };
  menu.addEventListener('click', () => toggle(menu.getAttribute('aria-expanded') !== 'true'));
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { toggle(false); menu.focus(); } });
  const count = () => { const n = bag.count(); $('#bag-count').textContent = n || ''; $('#bag-link').setAttribute('aria-label', `Bag, ${n} ${n === 1 ? 'item' : 'items'}`); };
  count(); addEventListener('bag', () => { count(); const n = $('#bag-count'); if (!matchMedia('(prefers-reduced-motion:reduce)').matches && n.textContent && n.animate) n.animate({ transform: ['scale(1)', 'scale(1.3)', 'scale(1)'] }, { duration: 380, easing: 'ease' }); }); addEventListener('storage', () => { count(); if (page === 'cart') drawCart(); }); addEventListener('pageshow', count);

  // WhatsApp. Opens a chat with the message typed in; the customer presses send. It uses the same tab,
  // so popup blockers do not stop it. Without a shop number in config.json it only shows the text.
  const chat = $('#chat'), chatText = $('#chat-text'), LIMIT = 8000;
  const link = text => `https://wa.me/${D.config.whatsapp}?text=${encodeURIComponent(text.toWellFormed?.() ?? text)}`;
  function whatsapp(text) {
    if (D.config.whatsapp) { location.href = link(text); return; }
    chatText.value = text; $('#chat-copy').textContent = 'Copy message'; chat.showModal();
  }
  async function copy(area, button) {
    let done = false;
    try { await navigator.clipboard.writeText(area.value); done = true; } catch { area.select(); try { done = document.execCommand('copy'); } catch {} }
    button.textContent = done ? 'Copied' : 'Select the text and copy it';
  }
  $('#chat-copy')?.addEventListener('click', e => copy(chatText, e.target));
  chat?.addEventListener('click', e => { if (e.target === chat) chat.close(); });
  $$('[data-chat]').forEach(b => b.addEventListener('click', () => whatsapp(`Hello ${D.config.name}, I have a question.`)));
  // Order messages
  const itemText = (l, i, short) => {
    const p = CE.byId[l.id], has = CE.values(p, l.v) || [], n = i == null ? '' : `${i + 1}. `, sum = `${l.qty} x ${l.from ? 'From ' : ''}${money(l.unit)} = ${l.from ? 'From ' : ''}${money(l.unit * l.qty)}`;
    const about = [...(short ? [CE.label(p, l.v)] : has.map((x, k) => `${p.options[k].name}: ${x.name === 'Ask the shop' ? 'please ask me' : x.name}`)), l.note && `For: ${l.note}`].filter(Boolean);
    return short ? `${n}${l.name}${about.length ? ` (${about.join(', ')})` : ''}, ${sum}` : [n + l.name, ...about, sum].join('\n');
  };
  const fromNote = lines => lines.some(l => l.from) ? 'Prices marked From: please confirm the exact item and price.' : null;
  // short puts each item on one line; max stops after that many items. Both are only for very full bags.
  const orderText = (o, short = false, max = Infinity) => {
    const c = o.customer, pick = c.method === 'pickup', rest = o.lines.length - max;
    return [`Hello ${D.config.name}, I would like to order:`, '', o.lines.slice(0, max).map((l, i) => itemText(l, i, short)).join(short ? '\n' : '\n\n'),
      rest > 0 ? `...and ${rest} more items. I will send the full list next.` : null, '', `Total: ${o.lines.some(l => l.from) ? 'From ' : ''}${money(o.total)}`, pick ? null : 'Delivery fee: to be confirmed by the shop', fromNote(o.lines), '',
      `Name: ${c.name}`, `Phone: ${c.phone}`, pick ? 'Store pickup' : `Deliver to: ${c.address}, ${c.city}`, c.notes ? `Note: ${c.notes}` : null].filter(x => x != null).join('\n');
  };
  const orderLink = o => {
    for (const short of [false, true]) { const u = link(orderText(o, short)); if (u.length <= LIMIT) return u; }
    let n = o.lines.length; while (n > 1 && link(orderText(o, true, n)).length > LIMIT) n--;
    return link(orderText(o, true, n));
  };

  // Changes a picture only after the new one has loaded, then fades from the old one to the new one.
  const calm = matchMedia('(prefers-reduced-motion:reduce)'), ease = 'cubic-bezier(.2,.7,.2,1)';
  function fadeFrom(img) {
    if (calm.matches || !img.animate || !img.complete) return;
    $$('.ghost').forEach(x => x.remove());
    const g = img.cloneNode(); g.removeAttribute('id'); g.className = 'ghost'; g.alt = ''; g.setAttribute('aria-hidden', 'true'); g.loading = 'eager';
    Object.assign(g.style, { left: img.offsetLeft + 'px', top: img.offsetTop + 'px', width: img.offsetWidth + 'px', height: img.offsetHeight + 'px' });
    img.after(g); g.animate({ opacity: [1, 0] }, { duration: 420, easing: 'ease', fill: 'forwards' }).onfinish = () => g.remove();
    img.animate({ opacity: [0, 1], transform: ['scale(.985)', 'none'] }, { duration: 420, easing: ease });
  }
  function tint(box, colour) {
    const was = getComputedStyle(box).backgroundColor; box.style.setProperty('--stage', colour);
    if (calm.matches || !box.animate || getComputedStyle(box).backgroundColor === was) return;
    $$('.tint', box).forEach(x => x.remove());
    const t = el('span', { className: 'tint' }); t.style.background = was; box.prepend(t);
    t.animate({ opacity: [1, 0] }, { duration: 600, easing: 'ease', fill: 'forwards' }).onfinish = () => t.remove();
  }
  let swapId = 0;
  function swap(img, src, srcset, alt) {
    const id = ++swapId, next = new Image(); next.sizes = img.sizes; if (srcset) next.srcset = srcset; next.src = src;
    const put = () => { if (id !== swapId) return; fadeFrom(img); if (srcset) img.srcset = srcset; else img.removeAttribute('srcset'); img.src = src; img.alt = alt; };
    next.decode().then(put, put);
  }
  const shot = (p, sw, view) => { const b = `assets/img/${p.id}_${sw}_${view}`, w = view === 'hero' ? [900, 1800] : [600, 1200]; return [`${b}.webp`, `${b}-s.webp ${w[0]}w, ${b}.webp ${w[1]}w`]; };

  // Shop: filter, search and sort the cards that are already in the page
  if (page === 'shop') {
    const grid = $('#grid'), cards = $$('.card', grid), f = $('#filters');
    const want = query.get('category'); if (want && $(`input[value="${CSS.escape(want)}"]`, f)) $(`input[value="${CSS.escape(want)}"]`, f).checked = true;
    if (query.get('q')) f.q.value = query.get('q');
    for (const k of ['for', 'condition']) { const x = query.get(k); if (x && [...f[k].options].some(o => o.value === x)) f[k].value = x; }
    const base = new Map(cards.map(x => [x, { price: x.dataset.price, stock: x.dataset.stock, href: x.getAttribute('href'), text: $('.card-price', x).textContent, cond: $('.card-cond', x)?.textContent }]));
    const run = () => {
      const c = f.category.value, dev = ['all', 'cases', 'camera'].includes(c) ? f.for.value : '', con = c === 'iphone' ? f.condition.value : '', q = f.q.value.trim().toLowerCase().split(/\s+/).filter(Boolean), s = f.sort.value; let n = 0;
      const by = { featured: (a, b) => a.dataset.i - b.dataset.i, low: (a, b) => a.dataset.price - b.dataset.price || a.dataset.i - b.dataset.i, high: (a, b) => b.dataset.price - a.dataset.price || a.dataset.i - b.dataset.i, name: (a, b) => a.dataset.name.localeCompare(b.dataset.name) };
      $('#for-box').hidden = !['all', 'cases', 'camera'].includes(c); $('#condition-box').hidden = c !== 'iphone';
      // With a phone or condition chosen, each card shows the price and link of the choices that match
      for (const x of cards) {
        const p = CE.byId[x.dataset.id], b = base.get(x); let list = CE.choices(p);
        if (dev && dev !== 'other') list = CE.fits(p, dev); if (con) list = list.filter(v => CE.condition(p, v) === con);
        const on = (dev || con) && list.length; x.dataset.fit = !dev && !con || (dev === 'other' ? x.dataset.fits.split(' ').includes('other') : list.length > 0) ? 'yes' : 'no';
        x.dataset.price = on ? CE.lowest(p, list).price : b.price; x.dataset.stock = on ? (list.some(v => !CE.isOut(p, v)) ? 'yes' : 'no') : b.stock;
        x.setAttribute('href', on && dev !== 'other' ? `product-${p.id}.html?v=${CE.first(p, list)}` : b.href);
        if (b.stock === 'yes') $('.card-price', x).textContent = on ? CE.lowText(p, list) : b.text; if (b.cond) $('.card-cond', x).textContent = con || b.cond;
      }
      cards.sort(by[s]).forEach(x => { x.hidden = !(x.dataset.fit === 'yes' && (c === 'all' || x.dataset.category === c) && (!f.stock.checked || x.dataset.stock === 'yes') && q.every(w => x.dataset.search.includes(w))); if (!x.hidden) n++; });
      const focus = document.activeElement; grid.append(...cards); if (focus !== document.activeElement) focus.focus();
      $('#result-count').textContent = `${n} ${n === 1 ? 'product' : 'products'}`; $('#none').hidden = n > 0;
      const cat = D.categories.find(x => x.id === c); $('h1').textContent = cat ? cat.name : 'Shop'; $('#blurb').textContent = cat ? cat.blurb : f.dataset.blurb;
      const u = new URLSearchParams(); if (c !== 'all') u.set('category', c); if (q.length) u.set('q', f.q.value.trim()); if (dev) u.set('for', dev); if (con) u.set('condition', con);
      try { history.replaceState(null, '', location.pathname + (u.size ? '?' + u : '')); } catch {}
    };
    f.addEventListener('input', () => { run(); if (!calm.matches && grid.animate) grid.animate({ opacity: [.35, 1] }, { duration: 260, easing: 'ease' }); }); f.addEventListener('submit', e => e.preventDefault());
    $('#clear').addEventListener('click', () => { f.reset(); run(); f.q.focus(); }); run();
  }

  // Product
  if (page === 'product') {
    const p = CE.byId[document.body.dataset.product], f = $('#options'), img = $('#shot'), add = $('#add'), phone = p.category === 'iphone';
    const wanted = (query.get('v') || '').replace(/ /g, '+');
    const fit = query.get('for') ? CE.fits(p, query.get('for')) : [];
    const put = c => c.split('+').forEach((id, i) => { const e = f['o' + i]; if (e) e.value = id; });
    put(CE.has(p, wanted) ? wanted : fit.length ? CE.first(p, fit) : CE.first(p));
    let view = 'pair', shown = '', timer;
    const v = () => p.options.map((o, i) => f['o' + i].value).join('+');
    const note = () => p.ask ? f.note.value.trim().slice(0, 40) : '';
    function draw() {
      const c = v(), out = CE.isOut(p, c), n = CE.price(p, c), i = p.options.findIndex(o => o.pic), sw = CE.picture(p, c), from = CE.isFrom(p, c), cond = CE.condition(p, c);
      $('#price').textContent = CE.priceText(p, c); $('#koko').textContent = (from ? 'From ' : '') + CE.koko(n); $('#from-note').hidden = !from; if ($('#cond')) $('#cond').textContent = cond; $('#stock').textContent = out ? 'Out of stock' : 'In stock'; $('#stock').classList.toggle('out', out);
      clearTimeout(timer); add.disabled = out; add.textContent = out ? 'Out of stock' : 'Add to bag';
      $('#wa').textContent = out ? 'Ask on WhatsApp' : 'Order on WhatsApp';
      p.options.forEach((o, k) => {
        const e = $(`#o${k}-name`), x = c.split('+'); if (e) e.textContent = o.values.find(y => y.id === x[k]).name;
        const state = id => { const y = [...x]; y[k] = id; const w = y.join('+'); return CE.has(p, w) ? (CE.isOut(p, w) ? 'none' : '') : 'other'; };
        // Phones show every choice. Accessories show only what is sold for the options above.
        const sold = id => phone || CE.choices(p).some(w => { const y = w.split('+'); return y[k] === id && y.slice(0, k).every((z, j) => z === x[j]); });
        $$(`input[name=o${k}][type=radio]`, f).forEach(r => {
          const s = state(r.value), box = r.parentElement, t = $('.sr', box); box.hidden = !sold(r.value); box.classList.toggle('none', s === 'none'); box.classList.toggle('other', s === 'other');
          if (t) t.textContent = s === 'none' ? ', out of stock' : s === 'other' ? ', changes your other choices' : '';
        });
        $$(`select[name=o${k}] option`, f).forEach(r => { r.hidden = r.disabled = !sold(r.value); });
      });
      tint($('.stage'), CE.stage(p, c));
      const key = sw + view; if (key !== shown) { if (shown || sw !== img.dataset.sw) swap(img, ...shot(p, sw, view), `Illustration of ${p.name}${i < 0 ? '' : (p.options[i].type === 'swatch' ? ' in ' : ', ') + CE.values(p, c)[i].name}`); shown = key; }
      if (phone) $$('.views img').forEach(x => { x.src = `assets/img/${p.id}_${sw}_${x.dataset.view}-s.webp`; });
      if (p.options.length) try { history.replaceState(null, '', location.pathname + '?v=' + c); } catch {}
    }
    f.addEventListener('change', e => {
      const k = /^o\d+$/.test(e.target.name) ? +e.target.name.slice(1) : -1; let moved = '';
      if (k >= 0) {
        const ask = v(), got = CE.closest(p, ask.split('+'), k); put(got);
        moved = CE.values(p, got).map((x, i) => x.id === ask.split('+')[i] ? '' : `${p.options[i].name}: ${x.name}`).filter(Boolean).join(', ');
      }
      $('#changed').hidden = !moved; $('#changed').textContent = moved ? `Changed to match: ${moved}.` : '';
      draw(); say(`${moved ? $('#changed').textContent + ' ' : ''}${CE.label(p, v())}. ${$('#price').textContent}. ${$('#stock').textContent}.`); $('#added').hidden = true; });
    $$('.views button').forEach(b => b.addEventListener('click', () => { view = b.dataset.view; $$('.views button').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); }));
    const noteOk = () => { if (!p.ask) return true; const ok = !!note(); f.note.setAttribute('aria-invalid', !ok); $('#note-error').hidden = ok; if (!ok) f.note.focus(); return ok; };
    if (p.ask) f.note.addEventListener('input', () => { f.note.removeAttribute('aria-invalid'); $('#note-error').hidden = true; });
    f.addEventListener('submit', e => {
      e.preventDefault(); if (!noteOk()) return;
      const before = bag.count(); if (!bag.add(p.id, v(), note())) return;
      const text = bag.count() > before ? 'Added to your bag.' : `Your bag already has ${CE.MAX}, the most per item.`;
      $('#added span').textContent = text; $('#added').hidden = false; say(text);
      if (bag.count() > before) { add.textContent = 'Added'; clearTimeout(timer); timer = setTimeout(() => { add.textContent = 'Add to bag'; }, 1400); }
    });
    $('#wa').addEventListener('click', () => {
      if (!noteOk()) return; const c = v(), l = { id: p.id, v: c, name: p.name, note: note(), qty: 1, unit: CE.price(p, c), from: CE.isFrom(p, c) };
      whatsapp(CE.isOut(p, c) ? `Hello ${D.config.name}, when will ${p.name}${c ? ` (${CE.label(p, c)})` : ''} be back in stock?` : [`Hello ${D.config.name}, I would like to order:`, '', itemText(l), '', fromNote([l])].filter(x => x != null).join('\n').trim());
    });
    draw();
  }

  // Compare
  if (page === 'compare') {
    const sel = $$('.compare select'), small = matchMedia('(max-width:600px)');
    const span = () => $$('.row-name th').forEach(t => { t.colSpan = small.matches ? 2 : 3; }); span(); small.addEventListener('change', span);
    const draw = () => sel.forEach((s, i) => { $$(`[data-col="${i}"]`).forEach(c => { const src = $(`#cmp-${s.value} [data-row="${c.dataset.row}"]`); c.replaceChildren(...[...src.content.cloneNode(true).childNodes]); }); });
    const w = (query.get('m') || '').split(',').filter(x => CE.byId[x]?.category === 'iphone'); w.slice(0, sel.length).forEach((x, i) => { sel[i].value = x; });
    sel.forEach(s => s.addEventListener('change', () => { draw(); say(`Showing ${sel.map(x => CE.byId[x.value].name).join(', ')}`); try { history.replaceState(null, '', location.pathname + '?m=' + sel.map(x => x.value).join(',')); } catch {} })); draw();
  }

  const thumb = l => { const i = el('img', { src: l.p ? CE.image(l.p, l.v) : 'assets/brand/favicon.png', alt: '', width: 96, height: 96 }); const s = el('span', { className: 'thumb' }, i); if (l.p) s.style.setProperty('--stage', CE.stage(l.p, l.v)); return s; };
  const tag = x => x.condition ? el('span', { className: 'tag', textContent: x.condition }) : null, sum = x => (x.from ? 'From ' : '') + money(x.unit * x.qty);
  const snapshot = () => bag.lines().map(({ id, v, note, qty, name, label, condition, unit, from }) => ({ id, v, note, qty, name, label, condition, unit, from }));

  // Bag
  function drawCart() {
    const l = bag.lines(), list = $('#lines'); $('#empty').hidden = l.length > 0; $('#full').hidden = !l.length;
    list.replaceChildren(...l.map((x, i) => {
      const step = (d, t, off) => el('button', { type: 'button', textContent: d > 0 ? '+' : '\u2212', disabled: off, onclick() { bag.set(i, x.qty + d); drawCart(); const b = $$('.line')[i].querySelectorAll('.qty button'); (b[d > 0 ? 1 : 0].disabled ? b[d > 0 ? 0 : 1] : b[d > 0 ? 1 : 0]).focus(); say(`${x.name}, quantity ${bag.lines()[i].qty}. Total ${bag.totalText()}`); } }, );
      const minus = step(-1, '', x.qty <= 1 || !x.ok), plus = step(1, '', x.qty >= CE.MAX || !x.ok); minus.setAttribute('aria-label', `One less ${x.name}`); plus.setAttribute('aria-label', `One more ${x.name}`);
      const title = x.p ? el('a', { href: `product-${x.id}.html${x.v ? '?v=' + x.v : ''}`, textContent: x.name }) : el('span', { textContent: x.name });
      return el('li', { className: 'line' }, thumb(x),
        el('div', { className: 'line-text' }, el('h2', {}, title), el('p', { textContent: [x.label, x.note && `For ${x.note}`].filter(Boolean).join('. ') }), tag(x), x.problem ? el('p', { className: 'error', textContent: `${x.problem}. Remove it to continue.` }) : null),
        el('div', { className: 'qty', role: 'group', ariaLabel: `Quantity of ${x.name}` }, minus, el('output', { textContent: x.qty }), plus),
        el('p', { className: 'line-price', textContent: x.ok ? sum(x) : '' }),
        el('button', { type: 'button', className: 'text-button', textContent: 'Remove', ariaLabel: `Remove ${x.name}`, onclick() { bag.remove(i); drawCart(); say(`${x.name} removed`); const t = $('.cart h1'); t.focus(); } }));
    }));
    $('#subtotal').textContent = $('#total').textContent = bag.totalText();
    const go = $('#to-checkout'); if (bag.ready()) { go.href = 'checkout.html'; go.removeAttribute('aria-disabled'); } else { go.removeAttribute('href'); go.setAttribute('aria-disabled', 'true'); }
    $('#has-from').hidden = !bag.from();
  }
  if (page === 'cart') drawCart();

  const summary = (lines, box) => box.replaceChildren(...lines.map(x => el('li', {}, el('span', {}, `${x.qty} x ${x.name}`, x.label || x.note ? el('small', { textContent: [x.label, x.note && `For ${x.note}`].filter(Boolean).join('. ') }) : null, tag(x)), el('span', { textContent: sum(x) }))));
  const fee = pickup => { $('#get-label').textContent = pickup ? 'Store pickup' : 'Delivery'; $('#get-value').textContent = pickup ? 'No delivery fee' : 'To be confirmed'; $('#fee-note').hidden = pickup; };

  // Checkout
  if (page === 'checkout') {
    const f = $('#checkout'), keys = ['name', 'phone', 'address', 'city', 'notes'], g = k => f.elements[k].value.trim();
    const old = session.get() || {}; if (old.method) f.method.value = old.method; keys.forEach(k => { if (typeof old[k] === 'string') f.elements[k].value = old[k]; });
    let opened = old.opened || '';
    const order = () => ({ lines: snapshot(), total: bag.total(), customer: { method: f.method.value, ...Object.fromEntries(keys.map(k => [k, g(k)])) } });
    const save = () => session.set({ method: f.method.value, opened, ...Object.fromEntries(keys.map(k => [k, f.elements[k].value])) });
    // The note under "Did WhatsApp open?" shows only while the bag and the form still match the message that was opened.
    const again = () => { const ready = bag.ready(), o = order(), text = ready ? orderText(o) : '', on = ready && text === opened; $('#again').hidden = !on; if (on) { $('#wa-text').value = text; $('#wa-again').href = D.config.whatsapp ? orderLink(o) : 'checkout.html'; } };
    const sync = () => { const pick = f.method.value === 'pickup'; fee(pick); $('#address-fields').hidden = pick; f.address.disabled = f.city.disabled = pick; again(); };
    const draw = () => { const blocked = !bag.ready(); $('#blocked').hidden = !blocked; $('#checkout-body').hidden = blocked; summary(snapshot(), $('#order-lines')); $('#order-total').textContent = bag.totalText(); sync(); };
    f.addEventListener('input', () => { save(); sync(); }); draw();
    addEventListener('pageshow', e => { if (e.persisted) draw(); }); addEventListener('storage', draw); addEventListener('bag', draw);
    const rules = {
      name: v => v ? '' : 'Enter your name.',
      phone: v => /^(?:\+?94|0)\d{9}$/.test(v.replace(/[\s()-]/g, '')) ? '' : 'Enter a Sri Lankan number, for example 07X XXX XXXX.',
      address: v => v ? '' : 'Enter the delivery address.', city: v => v ? '' : 'Enter the city.',
    };
    const check = k => { const i = f.elements[k]; const m = i.disabled ? '' : rules[k](i.value.trim()); if (m) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid'); $(`#${k}-error`).textContent = m; return !m; };
    Object.keys(rules).forEach(k => f.elements[k].addEventListener('blur', () => { if (f.elements[k].value || f.elements[k].hasAttribute('aria-invalid')) check(k); }));
    f.addEventListener('submit', e => {
      e.preventDefault(); const bad = Object.keys(rules).filter(k => !check(k)); if (bad.length) { f.elements[bad[0]].focus(); return; }
      if (!bag.ready()) { location.href = 'cart.html'; return; }
      const o = order(); opened = orderText(o); save(); again();
      if (D.config.whatsapp) location.href = orderLink(o); else whatsapp(opened);
    });
    $('#wa-copy').addEventListener('click', e => { $('#again details').open = true; copy($('#wa-text'), e.target); });
    $('#wa-empty').addEventListener('click', () => { opened = ''; save(); bag.clear(); say('Your bag is empty.'); });
  }
})();
