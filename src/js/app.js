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
  count(); addEventListener('bag', count); addEventListener('storage', () => { count(); if (page === 'cart') drawCart(); }); addEventListener('pageshow', count);

  // WhatsApp. Without a shop number this only shows the text. It never opens a chat.
  const chat = $('#chat'), chatText = $('#chat-text');
  function whatsapp(text) {
    if (D.config.whatsapp) { window.open(`https://wa.me/${D.config.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`, '_blank', 'noopener'); return; }
    chatText.value = text; $('#chat-copy').textContent = 'Copy message'; chat.showModal();
  }
  async function copy(area, button) {
    let done = false;
    try { await navigator.clipboard.writeText(area.value); done = true; } catch { area.select(); try { done = document.execCommand('copy'); } catch {} }
    button.textContent = done ? 'Copied' : 'Select the text and copy it';
  }
  $('#chat-copy').addEventListener('click', e => copy(chatText, e.target));
  chat.addEventListener('click', e => { if (e.target === chat) chat.close(); });
  $$('[data-chat]').forEach(b => b.addEventListener('click', () => whatsapp(`Hello ${D.config.name}, I have a question.`)));
  const lineText = l => `${l.qty} x ${l.name}${l.label ? ` (${l.label})` : ''}${l.note ? `, for ${l.note}` : ''}: ${money(l.unit * l.qty)}${l.sample ? ' (sample price)' : ''}`;

  // Changes a picture only after the new one has loaded.
  let swapId = 0;
  function swap(img, src, srcset, alt) {
    const id = ++swapId, next = new Image(); next.sizes = img.sizes; if (srcset) next.srcset = srcset; next.src = src;
    const put = () => { if (id !== swapId) return; if (srcset) img.srcset = srcset; else img.removeAttribute('srcset'); img.src = src; img.alt = alt; img.classList.remove('swapping'); };
    img.classList.add('swapping'); next.decode().then(put, put);
  }
  const shot = (p, sw, view) => { const b = `assets/img/${p.id}_${sw}_${view}`, w = view === 'hero' ? [900, 1800] : [600, 1200]; return [`${b}.webp`, `${b}-s.webp ${w[0]}w, ${b}.webp ${w[1]}w`]; };

  // Home: the chosen finish sets the stage colour
  if (page === 'home') {
    const p = CE.byId['iphone-18-pro'], hero = $('.hero');
    const apply = first => {
      const x = p.options[0].values.find(o => o.id === $('input[name=hero-finish]:checked').value);
      hero.style.setProperty('--stage', x.stage); $('#hero-finish').textContent = x.name; $('#hero-link').href = `product-${p.id}.html?v=${x.id}+256gb`;
      if (!first) swap($('#hero-img'), ...shot(p, x.id, 'hero'), `Illustration of ${p.name} in ${x.name}`);
    };
    $$('input[name=hero-finish]').forEach(i => i.addEventListener('change', () => apply(false)));
    apply($('input[name=hero-finish]').checked);
  }

  // Shop: filter, search and sort the cards that are already in the page
  if (page === 'shop') {
    const grid = $('#grid'), cards = $$('.card', grid), f = $('#filters');
    const want = query.get('category'); if (want && $(`input[value="${CSS.escape(want)}"]`, f)) $(`input[value="${CSS.escape(want)}"]`, f).checked = true;
    if (query.get('q')) f.q.value = query.get('q');
    const run = () => {
      const c = f.category.value, q = f.q.value.trim().toLowerCase().split(/\s+/).filter(Boolean), s = f.sort.value; let n = 0;
      const by = { featured: (a, b) => a.dataset.i - b.dataset.i, low: (a, b) => a.dataset.price - b.dataset.price || a.dataset.i - b.dataset.i, high: (a, b) => b.dataset.price - a.dataset.price || a.dataset.i - b.dataset.i, name: (a, b) => a.dataset.name.localeCompare(b.dataset.name) };
      cards.sort(by[s]).forEach(x => { x.hidden = !((c === 'all' || x.dataset.category === c) && (!f.stock.checked || x.dataset.stock === 'yes') && q.every(w => x.dataset.search.includes(w))); if (!x.hidden) n++; });
      const focus = document.activeElement; grid.append(...cards); if (focus !== document.activeElement) focus.focus();
      $('#result-count').textContent = `${n} ${n === 1 ? 'product' : 'products'}`; $('#none').hidden = n > 0;
      const cat = D.categories.find(x => x.id === c); $('h1').textContent = cat ? cat.name : 'Shop'; $('#blurb').textContent = cat ? cat.blurb : f.dataset.blurb;
      const u = new URLSearchParams(); if (c !== 'all') u.set('category', c); if (q.length) u.set('q', f.q.value.trim());
      try { history.replaceState(null, '', location.pathname + (u.size ? '?' + u : '')); } catch {}
    };
    f.addEventListener('input', run); f.addEventListener('submit', e => e.preventDefault());
    $('#clear').addEventListener('click', () => { f.reset(); run(); f.q.focus(); }); run();
  }

  // Product
  if (page === 'product') {
    const p = CE.byId[document.body.dataset.product], f = $('#options'), img = $('#shot'), add = $('#add'), t = D.config.sampleTerms;
    const wanted = (query.get('v') || '').replace(/ /g, '+');
    const start = CE.values(p, wanted) ? wanted : CE.first(p);
    start.split('+').forEach((id, i) => { const r = $(`input[name=o${i}][value="${id}"]`, f); if (r) r.checked = true; });
    let view = 'pair', shown = '';
    const v = () => p.options.map((o, i) => f['o' + i].value).join('+');
    const note = () => p.ask ? f.note.value.trim().slice(0, 40) : '';
    function draw() {
      const c = v(), out = CE.isOut(p, c), n = CE.price(p, c), i = p.options.findIndex(o => o.type === 'swatch'), sw = i < 0 ? 'default' : f['o' + i].value;
      $('#price').textContent = money(n); $('#stock').textContent = out ? 'Out of stock' : 'In stock'; $('#stock').classList.toggle('out', out);
      add.disabled = out; add.textContent = out ? 'Out of stock' : 'Add to bag';
      $('#wa').textContent = out ? 'Ask on WhatsApp' : 'Order on WhatsApp';
      if (p.sample) { $('#cash').textContent = money(n * (1 - t.cashDiscount)); $('#monthly').textContent = money(Math.ceil(n / t.months)); }
      p.options.forEach((o, k) => {
        const e = $(`#o${k}-name`); if (e) e.textContent = o.values.find(x => x.id === f['o' + k].value).name;
        $$(`input[name=o${k}]`, f).forEach(r => { const x = c.split('+'); x[k] = r.value; const no = CE.isOut(p, x.join('+')); r.parentElement.classList.toggle('none', no); const s = $('.sr', r.parentElement); if (s) s.textContent = no ? ', out of stock' : ''; });
      });
      $('.stage').style.setProperty('--stage', CE.stage(p, c));
      const key = sw + view; if (key !== shown) { if (shown || sw !== img.dataset.sw) swap(img, ...shot(p, sw, view), `Illustration of ${p.name}${i < 0 ? '' : ' in ' + CE.values(p, c)[i].name}`); shown = key; }
      $$('.views img').forEach(x => { x.src = `assets/img/${p.id}_${sw}_${x.dataset.view}-s.webp`; });
      if (p.options.length) try { history.replaceState(null, '', location.pathname + '?v=' + c); } catch {}
    }
    f.addEventListener('change', () => { draw(); say(`${CE.label(p, v())}. ${$('#price').textContent}. ${$('#stock').textContent}.`); $('#added').hidden = true; });
    $$('.views button').forEach(b => b.addEventListener('click', () => { view = b.dataset.view; $$('.views button').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); }));
    const noteOk = () => { if (!p.ask) return true; const ok = !!note(); f.note.setAttribute('aria-invalid', !ok); $('#note-error').hidden = ok; if (!ok) f.note.focus(); return ok; };
    if (p.ask) f.note.addEventListener('input', () => { f.note.removeAttribute('aria-invalid'); $('#note-error').hidden = true; });
    f.addEventListener('submit', e => {
      e.preventDefault(); if (!noteOk()) return;
      const before = bag.count(); if (!bag.add(p.id, v(), note())) return;
      const text = bag.count() > before ? 'Added to your bag.' : `Your bag already has ${CE.MAX}, the most per item.`;
      $('#added span').textContent = text; $('#added').hidden = false; say(text);
    });
    $('#wa').addEventListener('click', () => {
      if (!noteOk()) return; const c = v(), l = { name: p.name, label: CE.label(p, c), note: note(), qty: 1, unit: CE.price(p, c), sample: p.sample };
      whatsapp(CE.isOut(p, c) ? `Hello ${D.config.name}, when will ${p.name} (${l.label}) be back in stock?` : `Hello ${D.config.name}, I would like to order:\n${lineText(l)}`);
    });
    draw();
  }

  // Compare
  if (page === 'compare') {
    const sel = $$('.compare select'), small = matchMedia('(max-width:600px)');
    const span = () => $$('.row-name th').forEach(t => { t.colSpan = small.matches ? 2 : 3; }); span(); small.addEventListener('change', span);
    const draw = () => sel.forEach((s, i) => { $$(`[data-col="${i}"]`).forEach(c => { const src = $(`#cmp-${s.value} [data-row="${c.dataset.row}"]`); c.replaceChildren(...[...src.content.cloneNode(true).childNodes]); }); });
    const w = (query.get('m') || '').split(',').filter(x => CE.byId[x]?.sample); w.slice(0, sel.length).forEach((x, i) => { sel[i].value = x; });
    sel.forEach(s => s.addEventListener('change', () => { draw(); say(`Showing ${sel.map(x => CE.byId[x.value].name).join(', ')}`); try { history.replaceState(null, '', location.pathname + '?m=' + sel.map(x => x.value).join(',')); } catch {} })); draw();
  }

  const thumb = l => { const i = el('img', { src: l.p ? CE.image(l.p, l.v) : 'assets/brand/favicon.png', alt: '', width: 96, height: 96 }); const s = el('span', { className: 'thumb' }, i); if (l.p) s.style.setProperty('--stage', CE.stage(l.p, l.v)); return s; };
  const tag = () => el('span', { className: 'tag', textContent: 'Sample' });
  const snapshot = () => bag.lines().map(({ id, v, note, qty, name, label, unit, p }) => ({ id, v, note, qty, name, label, unit, sample: !!p?.sample }));

  // Bag
  function drawCart() {
    const l = bag.lines(), list = $('#lines'); $('#empty').hidden = l.length > 0; $('#full').hidden = !l.length;
    list.replaceChildren(...l.map((x, i) => {
      const step = (d, t, off) => el('button', { type: 'button', textContent: d > 0 ? '+' : '\u2212', disabled: off, onclick() { bag.set(i, x.qty + d); drawCart(); const b = $$('.line')[i].querySelectorAll('.qty button'); (b[d > 0 ? 1 : 0].disabled ? b[d > 0 ? 0 : 1] : b[d > 0 ? 1 : 0]).focus(); say(`${x.name}, quantity ${bag.lines()[i].qty}. Total ${money(bag.total())}`); } }, );
      const minus = step(-1, '', x.qty <= 1 || !x.ok), plus = step(1, '', x.qty >= CE.MAX || !x.ok); minus.setAttribute('aria-label', `One less ${x.name}`); plus.setAttribute('aria-label', `One more ${x.name}`);
      const title = x.p ? el('a', { href: `product-${x.id}.html${x.v ? '?v=' + x.v : ''}`, textContent: x.name }) : el('span', { textContent: x.name });
      return el('li', { className: 'line' }, thumb(x),
        el('div', { className: 'line-text' }, el('h2', {}, title), el('p', { textContent: [x.label, x.note && `For ${x.note}`].filter(Boolean).join('. ') }), x.p?.sample ? tag() : null, x.problem ? el('p', { className: 'error', textContent: `${x.problem}. Remove it to continue.` }) : null),
        el('div', { className: 'qty', role: 'group', ariaLabel: `Quantity of ${x.name}` }, minus, el('output', { textContent: x.qty }), plus),
        el('p', { className: 'line-price', textContent: x.ok ? money(x.unit * x.qty) : '' }),
        el('button', { type: 'button', className: 'text-button', textContent: 'Remove', ariaLabel: `Remove ${x.name}`, onclick() { bag.remove(i); drawCart(); say(`${x.name} removed`); const t = $('.cart h1'); t.focus(); } }));
    }));
    $('#subtotal').textContent = $('#total').textContent = money(bag.total());
    const go = $('#to-checkout'); if (bag.ready()) { go.href = 'checkout.html'; go.removeAttribute('aria-disabled'); } else { go.removeAttribute('href'); go.setAttribute('aria-disabled', 'true'); }
    $('#has-sample').hidden = !l.some(x => x.p?.sample);
  }
  if (page === 'cart') drawCart();

  const summary = (lines, box) => box.replaceChildren(...lines.map(x => el('li', {}, el('span', {}, `${x.qty} x ${x.name}`, x.label || x.note ? el('small', { textContent: [x.label, x.note && `For ${x.note}`].filter(Boolean).join('. ') }) : null, x.sample ? tag() : null), el('span', { textContent: money(x.unit * x.qty) }))));
  const fee = pickup => { $('#get-label').textContent = pickup ? 'Store pickup' : 'Delivery'; $('#get-value').textContent = pickup ? 'No delivery fee' : 'To be confirmed'; $('#fee-note').hidden = pickup; };
  const orderText = o => [`Hello ${D.config.name}, I would like to place this order (${o.id}):`, ...o.lines.map(lineText), `Total: ${money(o.total)}${o.customer.method === 'pickup' ? '' : ', delivery fee not included'}`, '', `Name: ${o.customer.first} ${o.customer.last}`, `Phone: ${o.customer.phone}`, `Email: ${o.customer.email}`, o.customer.method === 'pickup' ? 'Store pickup' : `Deliver to: ${o.customer.address}, ${o.customer.city}`, o.customer.notes ? `Notes: ${o.customer.notes}` : null].filter(x => x != null).join('\n');

  // Checkout
  if (page === 'checkout') {
    const f = $('#checkout'), blocked = !bag.ready(); $('#blocked').hidden = !blocked; $('#checkout-body').hidden = blocked;
    summary(snapshot(), $('#order-lines')); $('#order-total').textContent = money(bag.total());
    const old = session.get(); if (old?.customer) for (const [k, val] of Object.entries(old.customer)) if (f.elements[k]) f.elements[k].value = val;
    if (old?.status === 'declined' && query.get('pay') === 'declined') { $('#declined').hidden = false; $('#declined').focus(); }
    const sync = () => { const pick = f.method.value === 'pickup'; fee(pick); $('#address-fields').hidden = pick; f.address.disabled = f.city.disabled = pick; $('#place').textContent = f.payment.value === 'card' ? 'Continue to demo payment' : 'Prepare WhatsApp order'; };
    f.addEventListener('change', sync); sync();
    const rules = {
      first: v => v ? '' : 'Enter your first name.', last: v => v ? '' : 'Enter your last name.',
      email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Enter an email address, for example name@example.com.',
      phone: v => /^(?:\+?94|0)\d{9}$/.test(v.replace(/[\s()-]/g, '')) ? '' : 'Enter a Sri Lankan number, for example 07X XXX XXXX.',
      address: v => v ? '' : 'Enter the delivery address.', city: v => v ? '' : 'Enter the city.',
    };
    const check = k => { const i = f.elements[k]; const m = i.disabled ? '' : rules[k](i.value.trim()); i.toggleAttribute('aria-invalid', !!m); if (m) i.setAttribute('aria-invalid', 'true'); $(`#${k}-error`).textContent = m; return !m; };
    Object.keys(rules).forEach(k => f.elements[k].addEventListener('blur', () => { if (f.elements[k].value || f.elements[k].hasAttribute('aria-invalid')) check(k); }));
    f.addEventListener('submit', async e => {
      e.preventDefault(); const bad = Object.keys(rules).filter(k => !check(k)); if (bad.length) { f.elements[bad[0]].focus(); return; }
      if (!bag.ready()) { location.href = 'cart.html'; return; }
      const g = k => f.elements[k].value.trim(), pick = f.method.value === 'pickup';
      const o = { id: 'DEMO-' + (1000 + crypto.getRandomValues(new Uint16Array(1))[0] % 9000), payment: f.payment.value, status: f.payment.value === 'card' ? 'pending' : 'prepared', lines: snapshot(), total: bag.total(),
        customer: { first: g('first'), last: g('last'), email: g('email'), phone: g('phone'), method: f.method.value, address: pick ? '' : g('address'), city: pick ? '' : g('city'), notes: g('notes') } };
      const fail = t => { $('#form-error').textContent = t; $('#form-error').hidden = false; };
      if (!session.set(o)) return fail('This browser blocks page storage, so the demo cannot continue. Allow it and try again.');
      if (o.payment === 'whatsapp') { location.href = 'confirmation.html'; return; }
      try { await CE.payments.start(o); } catch { fail('The payment page did not open. Nothing was charged. Try again.'); }
    });
  }

  if (page === 'payment-demo') {
    const o = session.get(), ok = o?.payment === 'card' && ['pending', 'declined'].includes(o.status); $('#no-order').hidden = ok; $('#pay').hidden = !ok;
    if (ok) {
      $('#pay-id').textContent = o.id; $('#pay-total').textContent = money(o.total);
      $('#approve').addEventListener('click', () => { session.set({ ...o, status: 'approved' }); bag.clear(); location.href = 'confirmation.html'; });
      $('#decline').addEventListener('click', () => { session.set({ ...o, status: 'declined' }); location.href = 'checkout.html?pay=declined'; });
    }
  }

  if (page === 'confirmation') {
    const o = session.get(), ok = o && ['approved', 'prepared'].includes(o.status); $('#no-order').hidden = !!ok; $('#done').hidden = !ok;
    if (ok) {
      const card = o.payment === 'card'; $('#done h1').textContent = card ? `Thank you, ${o.customer.first}.` : 'Your order message is ready.';
      $('#done-text').textContent = card ? 'The demo payment was approved. No money was taken and no order was sent to the shop.' : 'Nothing has been sent yet. The order starts when you send this message to the shop.';
      $('#done-id').textContent = o.id; $('#done-how').textContent = o.customer.method === 'pickup' ? 'Store pickup' : `Delivery to ${o.customer.address}, ${o.customer.city}`; $('#done-pay').textContent = card ? 'Card (demo)' : 'To be agreed on WhatsApp';
      summary(o.lines, $('#order-lines')); $('#order-total').textContent = money(o.total); fee(o.customer.method === 'pickup'); $('#wa-order').hidden = card;
      if (!card) { $('#wa-text').value = orderText(o); $('#wa-send').addEventListener('click', () => whatsapp(orderText(o))); $('#wa-copy').addEventListener('click', e => copy($('#wa-text'), e.target)); $('#wa-empty').addEventListener('click', e => { bag.clear(); e.target.textContent = 'Bag is empty'; e.target.disabled = true; }); }
    }
  }
})();
