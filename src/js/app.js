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
  const toggle = open => { if (open) find(false); menu.setAttribute('aria-expanded', open); nav.classList.toggle('open', open); };
  menu.addEventListener('click', () => toggle(menu.getAttribute('aria-expanded') !== 'true'));
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { toggle(false); menu.focus(); } });
  // Search. The icon opens a field under the header; the shop page already has one, so there it goes to that field.
  const icon = $('#search-link'), search = $('#search');
  const find = open => { if (!search || open !== search.hidden) return; search.hidden = !open; icon.setAttribute('aria-expanded', open); if (open) { toggle(false); search.q.focus(); search.q.select(); } live(); };
  icon.setAttribute('role', 'button'); if (search) { icon.setAttribute('aria-controls', 'search'); icon.setAttribute('aria-expanded', 'false'); }
  icon.addEventListener('click', e => {
    e.preventDefault(); if (search) return find(search.hidden);
    toggle(false); const q = $('#filters').q; q.focus({ preventScroll: true }); q.select(); q.scrollIntoView({ block: 'center' });
  });
  icon.addEventListener('keydown', e => { if (e.key === ' ') { e.preventDefault(); icon.click(); } });
  if (search) {
    const close = () => { find(false); icon.focus(); };
    $('#search-close').addEventListener('click', close);
    addEventListener('keydown', e => { if (e.key === 'Escape' && !search.hidden) close(); });
    search.addEventListener('submit', e => { search.q.value = search.q.value.trim(); if (!search.q.value) { e.preventDefault(); search.q.focus(); } });
    $('.head').addEventListener('focusout', e => { if (e.relatedTarget && !$('.head').contains(e.relatedTarget)) find(false); });
    addEventListener('pageshow', e => { if (e.persisted) find(false); });
  }
  // Results while typing, under the field. The products are already on every page, so nothing is fetched but the small pictures.
  // Each result is made once and used again, so a picture does not load twice.
  const FIRST = 6, found = $('#found'), list = $('#found-list'), made = {}; let at = -1, tell;
  const row = p => made[p.id] ??= el('a', { id: 'found-' + p.id, href: `product-${p.id}.html`, className: 'found-row', role: 'option', tabIndex: -1 },
    (() => { const s = el('span', { className: 'found-pic' }, el('img', { src: CE.image(p, CE.first(p)), alt: '', width: 600, height: 600, decoding: 'async' })); s.style.setProperty('--stage', CE.stage(p, CE.first(p))); return s; })(),
    el('span', { className: 'found-text' }, el('strong', { textContent: p.name }), el('span', { className: 'found-price', textContent: CE.lowText(p) }), CE.kind(p) && el('small', { textContent: CE.kind(p) }), CE.choices(p).length && CE.choices(p).every(v => CE.isOut(p, v)) ? el('small', { textContent: 'Out of stock' }) : null));
  const mark = i => { // the highlighted result; -1 is none, so Enter searches the shop
    const a = [...list.children]; at = i; a.forEach((x, k) => x.setAttribute('aria-selected', k === i));
    if (a[i]) { search.q.setAttribute('aria-activedescendant', a[i].id); a[i].scrollIntoView({ block: 'nearest', behavior: 'instant' }); } else search.q.removeAttribute('aria-activedescendant');
  };
  // The panel ends above the on-screen keyboard and scrolls inside itself
  const fit = () => { if (!found || found.hidden) return; const v = visualViewport, end = v ? v.offsetTop + v.height : innerHeight; found.style.maxHeight = `${Math.max(120, end - found.getBoundingClientRect().top - 8)}px`; };
  function live() {
    if (!search) return;
    clearTimeout(tell); const text = search.hidden ? '' : search.q.value.trim(), all = CE.search(text), n = all.length, sum = `${n} ${n === 1 ? 'result' : 'results'}`;
    list.replaceChildren(...all.slice(0, FIRST).map(row), ...(n ? [el('a', { id: 'found-all', href: 'shop.html?q=' + encodeURIComponent(text.toWellFormed?.() ?? text), className: 'found-all', role: 'option', tabIndex: -1, textContent: n === 1 ? 'See it in the shop' : `See all ${sum}` })] : []));
    found.hidden = !text; list.hidden = !n; $('#found-none').hidden = n > 0; search.q.setAttribute('aria-expanded', n > 0); mark(-1); found.scrollTop = 0; fit();
    if (text) tell = setTimeout(() => say(n ? sum : $('#found-none').textContent), 500); // after a pause, not at every letter
  }
  if (search) {
    for (const [k, v] of [['role', 'combobox'], ['aria-autocomplete', 'list'], ['aria-controls', 'found-list'], ['aria-expanded', 'false']]) search.q.setAttribute(k, v);
    search.q.addEventListener('input', live);
    search.q.addEventListener('keydown', e => {
      if (e.isComposing || found.hidden || !list.children.length) return; const n = list.children.length, step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (step) { e.preventDefault(); mark((at + 1 + step + n + 1) % (n + 1) - 1); } else if (e.key === 'Enter' && at >= 0) { e.preventDefault(); list.children[at].click(); }
    });
    found.addEventListener('mousedown', e => { if (e.target !== found) e.preventDefault(); }); // the cursor stays in the field
    for (const t of [window, visualViewport].filter(Boolean)) { t.addEventListener('resize', fit); t.addEventListener('scroll', fit, { passive: true }); }
  }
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
    const p = CE.byId[l.id], mode = CE.boxMode(p, l.v), has = CE.values(p, l.v) || [], n = i == null ? '' : `${i + 1}. `, sum = `${l.qty} x ${l.from ? 'From ' : ''}${money(l.unit)} = ${l.from ? 'From ' : ''}${money(l.unit * l.qty)}`;
    const about = [...(short ? [CE.label(p, l.v, '', l.box)] : has.map((x, k) => mode && p.options[k].name === 'Box' ? '' : `${p.options[k].name}: ${x.name === 'Ask the shop' ? 'please ask me' : x.name}`)),
      !short && mode && `Box: ${CE.boxText(p, l.v, l.box)}${l.box ? ` (${money(D.config.fullSetBoxPrice)}, in the price below)` : ''}`, l.note && `For: ${l.note}`].filter(Boolean);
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
    // The most items that still fit, found by halving, so a very full bag does not make the page wait
    let n = 1, high = o.lines.length - 1;
    while (n < high) { const mid = Math.ceil((n + high) / 2); if (link(orderText(o, true, mid)).length <= LIMIT) n = mid; else high = mid - 1; }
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
    const FOR = ['all', 'accessories', 'cases', 'camera', 'glass'], inside = (c, x) => c === 'all' || (c === 'accessories' ? x !== 'iphone' : x === c); // accessories is everything but the phones
    const grid = $('#grid'), cards = $$('.card', grid), f = $('#filters');
    const want = query.get('category'); if (want && $(`input[value="${CSS.escape(want)}"]`, f)) $(`input[value="${CSS.escape(want)}"]`, f).checked = true;
    if (query.get('q')) f.q.value = query.get('q');
    for (const k of ['for', 'condition']) { const x = query.get(k); if (x && [...f[k].options].some(o => o.value === x)) f[k].value = x; }
    const base = new Map(cards.map(x => [x, { price: x.dataset.price, stock: x.dataset.stock, href: x.getAttribute('href'), text: $('.card-price', x).textContent, cond: $('.card-cond', x)?.textContent }]));
    const ORDER = 'to-order', orderHead = $('#order-head'), orderText = 'Brand New to order'; // iPhones that are not in stock but can be requested
    const run = () => {
      const c = f.category.value, dev = FOR.includes(c) ? f.for.value : '', con = c === 'iphone' ? f.condition.value : '', q = CE.words(f.q.value), s = f.sort.value; let n = 0;
      const named = x => CE.named(CE.byId[x.dataset.id], q); // a search shows the products with the words in their name first
      // No price sorts last both ways
      const by = { featured: (a, b) => named(b) - named(a) || (con === ORDER ? (a.dataset.newest ?? 99) - (b.dataset.newest ?? 99) : 0) || a.dataset.i - b.dataset.i, low: (a, b) => (a.dataset.price || Infinity) - (b.dataset.price || Infinity) || a.dataset.i - b.dataset.i, high: (a, b) => b.dataset.price - a.dataset.price || a.dataset.i - b.dataset.i, name: (a, b) => a.dataset.name.localeCompare(b.dataset.name) };
      $('#for-box').hidden = !FOR.includes(c); $('#condition-box').hidden = c !== 'iphone';
      // With a phone or condition chosen, each card shows the price and link of the choices that match
      for (const x of cards) {
        const p = CE.byId[x.dataset.id], b = base.get(x); let list = CE.choices(p);
        if (dev && dev !== 'other') list = CE.fits(p, dev); const order = con === ORDER; if (con) list = order ? CE.requests(p) : list.filter(v => CE.condition(p, v) === con);
        const on = (dev || con) && list.length; x.dataset.fit = !dev && !con || (dev === 'other' ? x.dataset.fits.split(' ').includes('other') : list.length > 0) ? 'yes' : 'no';
        x.dataset.price = !on ? b.price : order ? '' : CE.lowest(p, list).price; x.dataset.stock = on ? (!order && list.some(v => !CE.isOut(p, v)) ? 'yes' : 'no') : b.stock;
        x.setAttribute('href', on && dev !== 'other' ? `product-${p.id}.html?v=${order && list.find(v => v.startsWith(CE.picture(p, CE.first(p)) + '+')) || CE.first(p, list)}` : b.href);
        $('.card-price', x).textContent = !on ? b.text : order ? CE.ASK : b.stock === 'yes' ? CE.lowText(p, list) : b.text; if (b.cond) $('.card-cond', x).textContent = order ? orderText : con || b.cond;
        const also = $('.card-order', x); if (also) also.hidden = !!con;
      }
      cards.sort(by[s]).forEach(x => { x.hidden = !(x.dataset.fit === 'yes' && inside(c, x.dataset.category) && (!f.stock.checked || x.dataset.stock === 'yes') && CE.matches(CE.byId[x.dataset.id], q)); if (!x.hidden) n++; });
      const focus = document.activeElement; grid.append(...cards);
      // The phones that can only be requested come after the ones in stock, under their own heading
      const from = c === 'iphone' && !con && !q.length && s !== 'name' && cards.find(x => !x.hidden && !x.dataset.price); orderHead.hidden = !from; if (from) from.before(orderHead);
      $('#order-note').hidden = c !== 'iphone' || !!con; if (focus !== document.activeElement) focus.focus();
      $('#result-count').textContent = `${n} ${n === 1 ? 'product' : 'products'}`; $('#none').hidden = n > 0;
      const cat = c === 'accessories' ? { name: 'Accessories', blurb: f.dataset.accessories } : con === ORDER ? { name: orderText, blurb: f.dataset.order } : D.categories.find(x => x.id === c); $('h1').textContent = cat ? cat.name : 'Shop'; $('#blurb').textContent = cat ? cat.blurb : f.dataset.blurb;
      const here = c === 'all' ? '' : c === 'iphone' ? c : 'accessories'; $$('#nav a').forEach(a => a.getAttribute('href') === 'shop.html?category=' + here ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
      const u = new URLSearchParams(); if (c !== 'all') u.set('category', c); if (q.length) u.set('q', f.q.value.trim()); if (dev) u.set('for', dev); if (con) u.set('condition', con);
      try { history.replaceState(null, '', location.pathname + (u.size ? '?' + u : '')); } catch {}
    };
    f.addEventListener('input', () => { run(); if (!calm.matches && grid.animate) grid.animate({ opacity: [.35, 1] }, { duration: 260, easing: 'ease' }); }); f.addEventListener('submit', e => e.preventDefault());
    $('#clear').addEventListener('click', () => { f.reset(); run(); f.q.focus(); }); run();
    // On a small screen the categories are one row: start at the chosen one, so the next ones show
    const row = $('.chips', f), now = $(':checked', row).parentElement; if (row.scrollWidth > row.clientWidth) row.scrollLeft = now.offsetLeft - row.offsetLeft - 20;
  }

  // Product
  if (page === 'product') {
    const p = CE.byId[document.body.dataset.product], f = $('#options'), img = $('#shot'), add = $('#add'), phone = p.category === 'iphone';
    const wanted = (query.get('v') || '').replace(/ /g, '+');
    const fit = query.get('for') ? CE.fits(p, query.get('for')) : [];
    const put = c => c.split('+').forEach((id, i) => { const e = f['o' + i]; if (e) e.value = id; });
    const link = CE.resolve(p, wanted.split('+')); put(CE.has(p, link) ? link : fit.length ? CE.first(p, fit) : CE.first(p));
    let view = 'pair', shown = '', timer;
    const picked = () => p.options.map((o, i) => f['o' + i].value), v = () => CE.resolve(p, picked());
    // The box choice of a used phone. It stays as picked while the colour or storage changes.
    if (f.box) f.box.value = query.get('box') === 'full' ? 'full' : 'device';
    const full = () => CE.boxMode(p, v()) === 'choose' && f.box.value === 'full';
    const note = () => p.ask ? f.note.value.trim().slice(0, 40) : '';
    function draw() {
      const c = v(), ask = CE.isRequest(p, c), out = CE.isOut(p, c), box = full(), mode = CE.boxMode(p, c), n = ask ? 0 : CE.price(p, c, box), i = p.options.findIndex(o => o.pic), sw = CE.picture(p, c), from = CE.isFrom(p, c), cond = CE.condition(p, c);
      $('#price').textContent = CE.priceText(p, c, box); if (!ask) $('#koko').textContent = (from ? 'From ' : '') + CE.koko(n); $('#from-note').hidden = !from; if ($('#cond')) $('#cond').textContent = cond; $('#stock').textContent = out ? 'Out of stock' : 'In stock'; $('#stock').classList.toggle('out', out);
      // A request shows no price, no KOKO, no stock and no Add to bag. Its one button opens WhatsApp.
      if (p.requests) {
        $('#price-label').textContent = ask ? 'Brand New, brought to order' : 'Cash price'; $('#cond').hidden = $('#koko-box').hidden = $('#stock').hidden = add.hidden = ask;
        $('#request-note').hidden = !ask; $('#wa').classList.toggle('quiet', !ask); if (ask) $('#koko').textContent = '';
      }
      if (phone) {
        if ($('#box-pick')) { $('#box-pick').hidden = mode !== 'choose'; $('#box-name').textContent = CE.boxText(p, c, box); }
        if ($('#box-fixed')) { $('#box-fixed').hidden = mode !== 'included'; $('#box-text').textContent = CE.boxText(p, c); }
        // The list's own Box row is only for Brand New. If the focus was in it, it goes to the chosen condition.
        const own = $('#box-own'); if (own) { const had = own.contains(document.activeElement); own.hidden = !!mode || ask; if (had && own.hidden) $('input:checked', $('#cond-pick')).focus(); }
      }
      clearTimeout(timer); add.disabled = out || ask; add.textContent = out ? 'Out of stock' : 'Add to bag';
      $('#wa').textContent = ask ? 'Request this iPhone' : out ? 'Ask on WhatsApp' : 'Order on WhatsApp';
      p.options.forEach((o, k) => {
        const e = $(`#o${k}-name`), x = c.split('+'); if (e && x[k]) e.textContent = o.values.find(y => y.id === x[k]).name;
        const state = id => { const y = [...x]; y[k] = id; const w = o.name === 'Box' ? y.join('+') : CE.resolve(p, y); if (CE.isRequest(p, w)) return CE.closest(p, y, k) === w ? 'request' : 'other'; if (ask && !CE.has(p, w)) { const near = CE.closest(p, y, k); if (near.startsWith(w + '+')) return CE.isOut(p, near) ? 'none' : ''; } return CE.has(p, w) ? (CE.isOut(p, w) ? 'none' : '') : 'other'; };
        const sold = id => CE.offered(p, x, k, id);
        $$(`input[name=o${k}][type=radio]`, f).forEach(r => {
          const s = state(r.value), box = r.parentElement, t = $('.sr', box); box.hidden = !sold(r.value); box.classList.toggle('none', s === 'none'); box.classList.toggle('other', s === 'other');
          if (t) t.textContent = s === 'none' ? ', out of stock' : s === 'other' ? ', changes your other choices' : s === 'request' && !$('small', box) ? ', brought to order' : '';
        });
        $$(`select[name=o${k}] option`, f).forEach(r => { r.hidden = r.disabled = !sold(r.value); });
      });
      // The price under each colour is the one a tap on it gives
      const set = $('.swatches', f);
      if (set) {
        const t = CE.colours(p, picked(), f.box?.value === 'full'); set.classList.toggle('priced', !!t); set.classList.toggle('by-two', t?.list.length === 4);
        $$('.dot', set).forEach(d => { const m = t?.list.find(y => y.id === $('input', d).value); $('.cost', d).textContent = m?.text || ''; $('.also', d).textContent = m?.also || ''; });
        if ($('#used-note')) $('#used-note').hidden = !t?.note;
      }
      tint($('.stage'), CE.stage(p, c));
      const key = sw + view; if (key !== shown) { if (shown || sw !== img.dataset.sw) swap(img, ...shot(p, sw, view), `Illustration of ${p.name}${i < 0 ? '' : (p.options[i].type === 'swatch' ? ' in ' : ', ') + CE.values(p, c)[i].name}`); shown = key; }
      if (phone) $$('.views img').forEach(x => { x.src = `assets/img/${p.id}_${sw}_${x.dataset.view}-s.webp`; });
      if (p.options.length) try { history.replaceState(null, '', location.pathname + '?v=' + c + (box ? '&box=full' : '')); } catch {}
    }
    let requested = CE.isRequest(p, v());
    f.addEventListener('change', e => {
      const k = /^o\d+$/.test(e.target.name) ? +e.target.name.slice(1) : -1; let moved = '';
      if (k >= 0) {
        const ask = picked(), got = CE.closest(p, ask, k); put(got);
        moved = CE.changes(p, ask, got, requested).map(x => `${x.option}: ${x.name}`).join(', ');
        // The message comes right under the choice that was tapped, where the customer is looking
        e.target.closest('fieldset,.field')?.after($('#changed'));
      }
      $('#changed').hidden = !moved; $('#changed').textContent = moved ? `Changed to match: ${moved}${CE.isRequest(p, v()) && moved.endsWith('Brand New') ? ', brought to order' : ''}.` : '';
      draw(); requested = CE.isRequest(p, v()); say(`${moved ? $('#changed').textContent + ' ' : ''}${CE.label(p, v(), '', full())}. ${$('#price').textContent}. ${requested ? 'Brought to order' : $('#stock').textContent}.`); $('#added').hidden = true; });
    $$('.views button').forEach(b => b.addEventListener('click', () => { view = b.dataset.view; $$('.views button').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); }));
    const noteOk = () => { if (!p.ask) return true; const ok = !!note(); f.note.setAttribute('aria-invalid', !ok); $('#note-error').hidden = ok; if (!ok) f.note.focus(); return ok; };
    if (p.ask) f.note.addEventListener('input', () => { f.note.removeAttribute('aria-invalid'); $('#note-error').hidden = true; });
    f.addEventListener('submit', e => {
      e.preventDefault(); if (!noteOk()) return;
      const before = bag.count(); if (!bag.add(p.id, v(), note(), full())) return;
      const text = bag.count() > before ? 'Added to your bag.' : `Your bag already has ${CE.MAX}, the most per item.`;
      $('#added span').textContent = text; $('#added').hidden = false; say(text);
      if (bag.count() > before) { add.textContent = 'Added'; clearTimeout(timer); timer = setTimeout(() => { add.textContent = 'Add to bag'; }, 1400); }
    });
    $('#wa').addEventListener('click', () => {
      if (!noteOk()) return; const c = v();
      if (CE.isRequest(p, c)) { whatsapp([`Hello ${D.config.name}, I would like to request this iPhone:`, '', p.name, ...CE.values(p, c).map((x, i) => `${p.options[i].name}: ${x.name}${p.options[i].name === 'Condition' ? ', brought to order' : ''}`), `Page: ${document.title}`, '', 'Please tell me the price and how long it takes.'].join('\n')); return; }
      const box = full(), l = { id: p.id, v: c, box, name: p.name, note: note(), qty: 1, unit: CE.price(p, c, box), from: CE.isFrom(p, c) };
      whatsapp(CE.isOut(p, c) ? `Hello ${D.config.name}, when will ${p.name}${c ? ` (${CE.label(p, c, '', box)})` : ''} be back in stock?` : [`Hello ${D.config.name}, I would like to order:`, '', itemText(l), '', fromNote([l])].filter(x => x != null).join('\n').trim());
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
  const snapshot = () => bag.lines().map(({ id, v, box, note, qty, name, label, condition, unit, from }) => ({ id, v, box, note, qty, name, label, condition, unit, from }));

  // Bag
  function drawCart() {
    const l = bag.lines(), list = $('#lines'); $('#empty').hidden = l.length > 0; $('#full').hidden = !l.length;
    list.replaceChildren(...l.map((x, i) => {
      const step = (d, t, off) => el('button', { type: 'button', textContent: d > 0 ? '+' : '\u2212', disabled: off, onclick() { bag.set(i, x.qty + d); drawCart(); const b = $$('.line')[i].querySelectorAll('.qty button'); (b[d > 0 ? 1 : 0].disabled ? b[d > 0 ? 0 : 1] : b[d > 0 ? 1 : 0]).focus(); say(`${x.name}, quantity ${bag.lines()[i].qty}. Total ${bag.totalText()}`); } }, );
      const minus = step(-1, '', x.qty <= 1 || !x.ok), plus = step(1, '', x.qty >= CE.MAX || !x.ok); minus.setAttribute('aria-label', `One less ${x.name}`); plus.setAttribute('aria-label', `One more ${x.name}`);
      const title = x.p ? el('a', { href: `product-${x.id}.html${x.v ? '?v=' + x.v : ''}${x.box ? '&box=full' : ''}`, textContent: x.name }) : el('span', { textContent: x.name });
      return el('li', { className: 'line' }, thumb(x),
        el('div', { className: 'line-text' }, el('h2', {}, title), el('p', { textContent: [x.label, x.note && `For ${x.note}`].filter(Boolean).join('. ') }), tag(x), x.problem ? el('p', { className: 'error', textContent: `${x.problem}. Remove it to continue.` }) : null),
        el('div', { className: 'qty', role: 'group', ariaLabel: `Quantity of ${x.name}` }, minus, el('output', { textContent: x.qty }), plus),
        el('p', { className: 'line-price', textContent: x.ok ? sum(x) : '' }),
        el('button', { type: 'button', className: 'text-button remove', textContent: 'Remove', ariaLabel: `Remove ${x.name}`, onclick() { offerUndo(i, bag.remove(i), x.name); drawCart(); say(`${x.name} removed`); const t = $('.cart h1'); t.focus(); } }));
    }));
    $('#subtotal').textContent = $('#total').textContent = bag.totalText();
    const go = $('#to-checkout'); if (bag.ready()) { go.href = 'checkout.html'; go.removeAttribute('aria-disabled'); } else { go.removeAttribute('href'); go.setAttribute('aria-disabled', 'true'); }
    $('#has-from').hidden = !bag.from();
  }
  // One step back after Remove: the same item, choice and quantity, in the same place
  function offerUndo(i, item, name) {
    const box = $('#undo'), b = $('button', box); box.hidden = false; b.setAttribute('aria-label', `Undo, put ${name} back`);
    b.onclick = () => { const at = bag.restore(i, item); box.hidden = true; drawCart(); say(`${name} is back in your bag`); $('.remove', $$('.line')[at])?.focus(); };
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

  // Budget amounts. "Rs 120,000", "120 000" and "120000.00" all work. Anything else gets a message.
  const amountOf = t => { const m = /^(?:rs\.?|lkr)?\s*(\d[\d,\s]*)(?:\.\d{1,2})?(?:\/[=-])?$/i.exec(t.trim()); return m ? +m[1].replace(/\D/g, '') : 0; };
  const wrongAmount = t => { const n = amountOf(t); return !t.trim() ? 'Enter your budget in rupees.' : !n ? 'Enter an amount in rupees with numbers only, for example 120,000.' : n > 99999999 ? 'This amount is too large. Check the number of zeros.' : ''; };

  // Puts the thousand commas in while an amount is typed. Only commas and spaces between the digits change, never a digit.
  // Text that is not an amount stays as typed, so it still gets its message.
  const AMOUNT = /^(\s*(?:rs\.?|lkr)?\s*)(\d[\d,\s]*)((?:\.\d*)?(?:\/[=-]?)?\s*)$/i, digitsOf = t => t.replace(/\D/g, '');
  const commas = input => {
    let was = input.value;
    const keep = e => { if (!e.isComposing) was = input.value; };
    const tidy = e => {
      if (e.isComposing) return; // a phone keyboard is still building the text; compositionend follows
      const type = e.inputType || '';
      let v = input.value, at = input.selectionStart;
      // The first digits of "1,250,000" were deleted: the comma left in front goes too
      if (/^delete/.test(type) && AMOUNT.test(was)) v = v.replace(/^(\s*(?:rs\.?|lkr)?\s*),+(?=\d)/i, '$1');
      let m = AMOUNT.exec(v);
      if (!m) return;
      // Backspace or Delete took only a comma: take the digit next to it, or the comma would come straight back
      if (was[at] === ',' && was.slice(0, at) + was.slice(at + 1) === v && !/^(?:history|deleteByCut)/.test(type)) {
        const i = /Forward$/.test(type) ? at : at - 1;
        if (/\d/.test(v[i])) { v = v.slice(0, i) + v.slice(i + 1); at = i; }
      }
      // A pasted "Rs 120,000" or "120000.00" becomes the plain amount it means
      if (/^insertFrom(?:Paste|Drop)/.test(type) && !wrongAmount(v)) {
        const after = digitsOf(m[2].slice(Math.max(0, at - m[1].length))).length;
        v = String(amountOf(v)); at = Math.max(0, v.length - after);
      }
      m = AMOUNT.exec(v);
      if (m) {
        const [, head, body, tail] = m, next = digitsOf(body).replace(/\B(?=(?:\d{3})+$)/g, ',');
        // The cursor stays after the same digit
        if (at > head.length + body.length) at += next.length - body.length;
        else if (at > head.length) { let left = digitsOf(v.slice(head.length, at)).length, i = 0; for (; left; i++) if (next[i] !== ',') left--; at = head.length + i; }
        v = head + next + tail;
      }
      if (v !== input.value) { input.value = v; input.setSelectionRange(at, at); }
      was = v;
    };
    input.addEventListener('compositionstart', keep); input.addEventListener('beforeinput', keep);
    input.addEventListener('input', tidy); input.addEventListener('compositionend', tidy);
  };

  // Shop by budget: a phone at or under the amount, covers that fit it, accessories, one running total.
  // The amount stays in this browser. From the home page it travels after the # in the address, which is never sent to a server.
  if (page === 'budget') {
    const KEY = 'cellexpress-budget', PAGE = 9, SOME = 6, f = $('#budget'), input = $('#amount'), slide = $('#slide');
    const phones = D.products.filter(p => p.category === 'iphone').flatMap(p => CE.choices(p).filter(v => !CE.isOut(p, v)).map(v => ({ p, v, key: `${p.id}|${v}`, price: CE.price(p, v), condition: CE.condition(p, v) })));
    const lowPhone = list => list.reduce((a, b) => b.price < a.price ? b : a), n0 = n => n.toLocaleString('en-US');
    // Which connector a choice has, when the shop's list says so
    const plugs = (p, v) => [p.conn, ...CE.values(p, v).map(x => x.conn)].filter(Boolean).join(' ').split(/[\s,]+/).filter(Boolean);
    const PLUG = { lightning: 'Lightning', 'usb-c': 'USB-C' };
    const model = (p, v) => CE.optionOf(p, v, 'Model')?.name || '';
    const sold = (p, list) => list.filter(v => !CE.isOut(p, v)), cheap = (p, list) => list.reduce((a, b) => CE.price(p, b) < CE.price(p, a) ? b : a);
    const rowsOf = pairs => pairs.map(([p, list]) => ({ p, list: sold(p, list) })).filter(x => x.list.length).map(x => ({ ...x, low: CE.price(x.p, cheap(x.p, x.list)) })).sort((a, b) => a.low - b.low);
    const coversFor = q => rowsOf(D.products.filter(p => p.cover).map(p => [p, CE.fits(p, q.id)]));
    const glassFor = q => rowsOf(D.products.filter(p => p.category === 'glass').map(p => [p, CE.fits(p, q.id)]));
    const suits = q => rowsOf(D.products.filter(p => !p.cover && p.category !== 'iphone' && p.category !== 'glass').map(p => [p, p.category === 'camera' || p.category === 'cases' ? CE.fits(p, q.id) : CE.choices(p).filter(v => plugs(p, v).includes(q.conn))]));
    // Items with no plug or model in the list. With a phone chosen, memory cards and drives are left out too.
    const general = q => rowsOf(D.products.filter(p => ['charging', 'cables', 'power', 'audio', 'car', ...(q ? [] : ['storage'])].includes(p.category)).map(p => [p, CE.choices(p).filter(v => !q || !plugs(p, v).length)]));

    let s = { amount: 0, condition: '', phone: '', box: false, items: [] }, limit = PAGE, boxes = [];
    try { const o = JSON.parse(sessionStorage.getItem(KEY)); if (o && typeof o === 'object') s = { amount: +o.amount > 0 ? Math.floor(+o.amount) : 0, condition: String(o.condition || ''), phone: String(o.phone || ''), box: o.box === true, items: Array.isArray(o.items) ? o.items.filter(x => x && CE.byId[x.id] && CE.sold(CE.byId[x.id], x.v) && !CE.isOut(CE.byId[x.id], x.v)) : [] }; } catch {}
    const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(s)); } catch {} };
    const phone = () => phones.find(x => x.key === s.phone), priceOf = x => CE.price(CE.byId[x.id], x.v);
    // The phones are listed at their device only price. The box is chosen for the picked phone.
    const boxMode = q => q ? CE.boxMode(q.p, q.v) : '', full = () => s.box && boxMode(phone()) === 'choose', phonePrice = () => { const q = phone(); return q ? CE.price(q.p, q.v, full()) : 0; };
    const total = () => phonePrice() + s.items.reduce((n, x) => n + priceOf(x), 0), left = () => s.amount - total();
    const fromAny = () => [phone() && { id: phone().p.id, v: phone().v }, ...s.items].some(x => x && CE.isFrom(CE.byId[x.id], x.v));
    const show = (n, on) => { const was = n.hidden; n.hidden = !on; if (on && was && !calm.matches && n.animate) n.animate({ opacity: [0, 1], transform: ['translateY(12px)', 'none'] }, { duration: 420, easing: ease }); };

    const error = t => { $('#amount-error').textContent = t; $('#amount-error').hidden = !t; input.setAttribute('aria-invalid', !!t); };
    function use(n) {
      error(''); s.amount = n; input.value = n0(n); slide.value = n; slide.setAttribute('aria-valuetext', money(n)); limit = PAGE;
      const q = phone(); if (q && q.price > n) { s.phone = ''; s.box = false; s.items = s.items.filter(x => !['cases', 'camera', 'glass'].includes(CE.byId[x.id].category)); say(`${q.p.name} is over this budget, so it was taken out of your set.`); }
      draw();
    }
    const submit = () => {
      const n = amountOf(input.value), bad = wrongAmount(input.value);
      if (bad) { error(bad); return false; }
      if (n !== s.amount || $('#result').hidden) use(n); else { error(''); input.value = n0(n); } return true;
    };
    f.addEventListener('submit', e => { e.preventDefault(); if (submit()) say($('#phone-count').textContent); else input.focus(); });
    // Not "change": a browser can skip it when the commas were put in here
    commas(input); input.addEventListener('blur', () => { if (input.value.trim()) submit(); });
    slide.addEventListener('input', () => use(+slide.value));
    $$('[data-amount]', f).forEach(b => b.addEventListener('click', () => { use(+b.dataset.amount); say($('#phone-count').textContent); }));

    // Phones
    const match = () => phones.filter(x => x.price <= s.amount && (!s.condition || x.condition === s.condition)).sort((a, b) => b.price - a.price);
    function drawPhones() {
      const list = match(), pool = phones.filter(x => !s.condition || x.condition === s.condition), low = lowPhone(pool), at = list.findIndex(x => x.key === s.phone);
      if (at >= limit) limit = Math.ceil((at + 1) / PAGE) * PAGE;
      const kind = s.condition ? s.condition + ' ' : '';
      $('#phone-count').textContent = list.length ? `${list.length} ${kind}${list.length === 1 ? 'phone' : 'phones'} at or under ${money(s.amount)}, closest to your budget first.` : `No ${kind}phone at or under ${money(s.amount)}. The lowest ${kind}phone price today is ${CE.priceText(low.p, low.v)}, for ${low.p.name.replace(/ /g, '\u00a0')}${s.condition ? '' : ', ' + low.condition}.`;
      $('#phones').replaceChildren(...list.slice(0, limit).map(x => {
        const r = el('input', { type: 'radio', name: 'phone', value: x.key, checked: x.key === s.phone });
        const img = el('img', { src: CE.image(x.p, x.v), alt: '', width: 600, height: 600, loading: 'lazy', decoding: 'async' }), pic = el('span', { className: 'thumb' }, img); pic.style.setProperty('--stage', CE.stage(x.p, x.v));
        return el('label', { className: 'pick' }, r, pic, el('span', { className: 'pick-text' }, el('strong', { textContent: x.p.name }), el('span', { className: 'tag', textContent: x.condition }), el('span', { className: 'soft', textContent: CE.label(x.p, x.v, 'Condition') }), el('span', { className: 'pick-price', textContent: CE.priceText(x.p, x.v) })));
      }));
      $('#phones-more').hidden = list.length <= limit; $('#phones-more').textContent = `Show more devices (${list.length - limit})`;
      $('#use-low').hidden = list.length > 0; $('#use-low').textContent = `Use ${money(low.price)}`; $('#use-low').dataset.amount = low.price;
      $('#any').hidden = list.length > 0 || !s.condition || !phones.some(x => x.price <= s.amount);
    }
    $('#phones').addEventListener('change', e => choose(e.target.value));
    $('#phones-more').addEventListener('click', () => { const n = limit; limit += PAGE; drawPhones(); $$('#phones input')[n]?.focus(); });
    $('#use-low').addEventListener('click', e => { use(+e.target.dataset.amount); $('#phones input')?.focus(); });
    const setCondition = c => { s.condition = c; limit = PAGE; $$('[name=condition]').forEach(r => { r.checked = r.value === c; }); drawPhones(); save(); say($('#phone-count').textContent); };
    $('#conditions').addEventListener('change', e => setCondition(e.target.value));
    $('#any').addEventListener('click', () => { setCondition(''); $('#phones input')?.focus(); });
    function choose(key) {
      // Another phone starts at its device only price again, so the box never adds to it unasked
      const was = s.phone, had = full(); s.phone = key; s.box = false; const q = phone();
      // Keep only what also suits the new phone
      const ok = [...coversFor(q.p), ...glassFor(q.p), ...suits(q.p), ...general(q.p)], gone = s.items.filter(x => !ok.some(r => r.p.id === x.id && r.list.includes(x.v)));
      s.items = s.items.filter(x => !gone.includes(x));
      if (was.split('|')[0] !== q.p.id) build(); refresh();
      say(`${q.p.name} chosen${had && boxMode(q) === 'choose' ? ', device only' : ''}. ${leftText()}.${gone.length ? ` Taken out because ${gone.length === 1 ? 'it does' : 'they do'} not suit this phone: ${gone.map(x => CE.byId[x.id].name).join(', ')}.` : ''}`);
    }

    $('#set-box').addEventListener('change', e => { s.box = e.target.value === 'full'; refresh(); say(`${CE.boxText(phone().p, phone().v, s.box)}. ${leftText()}.`); });

    // Covers and accessories. The rows are made once per phone, then only updated, so the keyboard focus never jumps.
    function box(id, rows, cap) {
      const b = { id, el: $('#' + id), cap, over: false, all: false };
      b.rows = rows.map(({ p, list, low }) => {
        const had = s.items.find(x => x.id === p.id && list.includes(x.v)), r = { p, list, low, v: had?.v ?? cheap(p, list) };
        const names = new Set(list.map(v => model(p, v))), text = v => CE.label(p, v, names.size === 1 && p.options.length > 1 ? 'Model' : '');
        r.img = el('img', { alt: '', width: 600, height: 600, loading: 'lazy', decoding: 'async' }); r.pic = el('span', { className: 'thumb' }, r.img);
        r.pick = list.length > 1 ? el('select', { ariaLabel: `Choice for ${p.name}` }, ...list.map(v => el('option', { value: v, textContent: text(v) + (new Set(list.map(x => CE.price(p, x))).size > 1 ? `, ${CE.priceText(p, v)}` : '') }))) : text(list[0]) ? el('p', { className: 'soft', textContent: text(list[0]) }) : null;
        if (list.length > 1) { r.pick.value = r.v; r.pick.addEventListener('change', () => { const old = s.items.find(x => x.id === p.id); r.v = r.pick.value; if (old) old.v = r.v; refresh(); if (old) say(`${leftText()}.`); }); }
        r.listed = el('p', { className: 'soft' }); r.price = el('p', { className: 'item-price' }); r.over = el('p', { className: 'over' });
        r.button = el('button', { type: 'button', className: 'button quiet' }); r.button.addEventListener('click', () => { const i = s.items.findIndex(x => x.id === p.id); if (i < 0) s.items.push({ id: p.id, v: r.v }); else s.items.splice(i, 1); refresh(); say(`${p.name} ${i < 0 ? 'added to' : 'taken out of'} your set. ${leftText()}.`); });
        r.el = el('li', { className: 'item', id: 'item-' + p.id }, r.pic, el('div', { className: 'item-text' }, el('h3', { textContent: p.name }), r.pick, r.listed), el('div', { className: 'item-end' }, r.price, r.over), r.button);
        return r;
      });
      $('ul', b.el).replaceChildren(...b.rows.map(r => r.el));
      $('.show-over', b.el).onclick = () => { b.over = !b.over; refresh(); };
      $('.show-all', b.el).onclick = () => { b.all = true; const next = b.rows.find(r => r.el.hidden && r.low <= left()); refresh(); next?.button.focus(); };
      return b;
    }
    function build() {
      const q = phone()?.p;
      boxes = [box('covers', q ? coversFor(q) : [], Infinity), box('glass', q ? glassFor(q) : [], SOME), box('suits', q ? suits(q) : [], Infinity), box('general', general(q), SOME)];
      if (q) { $('#covers h2').textContent = `Back covers for ${q.name}`; $('#glass h2').textContent = `Tempered glass for ${q.name}`; $('#suits h2').textContent = `Accessories for ${q.name}`; $('#suits .hint').textContent = `Lens guards listed for this model, and items with the ${PLUG[q.conn]} connector it uses.`; }
      $('#general .hint').textContent = q ? 'Not made for one model. If you are not sure it suits your phone, ask us.' : 'These do not need a phone from this page. For cables, check the connector on your phone.';
    }
    const leftText = () => { const n = left(), from = fromAny(); return n < 0 ? `${from ? 'At least ' : ''}${money(-n)} over your budget` : `${from && n ? 'Up to ' : ''}${money(n)} left from your budget`; };
    function refresh() {
      const q = phone(), n = left(), room = Math.max(0, n), t = total(), none = !match().length;
      for (const b of boxes) {
        let shown = 0, more = 0, over = 0;
        for (const r of b.rows) {
          const on = s.items.some(x => x.id === r.p.id), price = CE.price(r.p, r.v), fit = r.low <= room; let vis = on || fit || b.over;
          if (!on && fit) { if (shown >= b.cap && !b.all) { vis = false; more++; } else shown++; } if (!on && !fit) over++;
          r.el.hidden = !vis; r.el.classList.toggle('on', on);
          const src = CE.image(r.p, r.v); if (r.img.getAttribute('src') !== src) r.img.src = src; r.pic.style.setProperty('--stage', CE.stage(r.p, r.v));
          r.price.textContent = CE.priceText(r.p, r.v); r.over.hidden = on || price <= room; r.over.textContent = `${money(price - room)} over`;
          const m = model(r.p, r.v); r.listed.hidden = !q || !m || m === q.p.name || b.id === 'general' || r.pick?.tagName === 'P' && r.pick.textContent.includes(m); r.listed.textContent = `Listed for ${m}`;
          r.button.textContent = on ? 'Take out' : 'Add to set'; r.button.setAttribute('aria-label', `${on ? 'Take out' : 'Add to set'}: ${r.p.name}`); r.button.classList.toggle('quiet', on);
        }
        const low = b.rows.length ? Math.min(...b.rows.filter(r => !s.items.some(x => x.id === r.p.id)).map(r => r.low)) : 0, what = { covers: 'cover', glass: 'tempered glass' }[b.id] || 'accessory', many = k => ({ covers: ['cover', 'covers'], glass: ['glass item', 'glass items'] }[b.id] || ['accessory', 'accessories'])[k === 1 ? 0 : 1];
        const note = $('.note', b.el), toggle = $('.show-over', b.el), all = $('.show-all', b.el);
        note.textContent = !b.rows.length ? `Our list has no ${what} made for this phone today. Ask us on WhatsApp.` : shown || more || !over ? '' : `${n > 0 ? `You have ${money(n)} left. The lowest price here is ${money(low)}` : `Your budget is used up. The lowest price here is ${money(low)}`}, so nothing${s.items.length ? ' more' : ''} here fits your budget. You can still look.`;
        note.hidden = !note.textContent; toggle.hidden = !over; toggle.textContent = b.over ? 'Hide what goes over my budget' : `Show ${over} ${many(over)} over my budget`; toggle.setAttribute('aria-expanded', b.over);
        all.hidden = !more; all.textContent = `Show ${more} more`;
        show(b.el, b.id === 'general' ? !!q || none : !!q);
      }
      // The box of the chosen phone
      const mode = boxMode(q), box = full(), fee = D.config.fullSetBoxPrice;
      $('#set-box').hidden = mode !== 'choose'; $('#set-box-fixed').hidden = mode !== 'included';
      if (mode) { $$('.set-box-phone').forEach(x => { x.textContent = q.p.name; }); $('#set-box-name').textContent = CE.boxText(q.p, q.v, box); $('#set-box-text').textContent = CE.boxText(q.p, q.v); $$('#set-box input').forEach(r => { r.checked = (r.value === 'full') === box; }); }
      $('#set-box-over').hidden = box || fee <= room; $('#set-box-over').textContent = `${money(fee - room)} over`;
      // The set
      const set = [q && { p: q.p, v: q.v, box }, ...s.items.map(x => ({ p: CE.byId[x.id], v: x.v }))].filter(Boolean), from = fromAny();
      $('#set-list').replaceChildren(...set.map(x => el('li', {}, el('span', {}, x.p.name, el('small', { textContent: [CE.condition(x.p, x.v), CE.label(x.p, x.v, 'Condition', x.box)].filter(Boolean).join(', ') })), el('span', { textContent: CE.priceText(x.p, x.v, x.box) }))));
      $('#set-empty').hidden = set.length > 0; $('#set-budget').textContent = money(s.amount);
      $('#set-total').textContent = $('#bar-total').textContent = (from ? 'From ' : '') + money(t);
      $('#left-label').textContent = n < 0 ? 'Over your budget' : 'Left from your budget'; $('#set-left').textContent = `${from && n ? n < 0 ? 'At least ' : 'Up to ' : ''}${money(Math.abs(n))}`; $('#set-left').parentElement.classList.toggle('over', n < 0);
      $('#bar-left').textContent = n < 0 ? `${from ? 'At least ' : ''}${money(-n)} over` : `${from && n ? 'Up to ' : ''}${money(n)} left`; $('#bar-left').classList.toggle('over', n < 0);
      $('#set-from').hidden = !from; $('#set-add').disabled = !set.length; $('#set-done').hidden = true; $('#set-add').hidden = false; $('#bar').hidden = !set.length;
      save();
    }
    $('#set-add').addEventListener('click', () => {
      const have = bag.lines(), set = [phone() && { id: phone().p.id, v: phone().v, box: full() }, ...s.items].filter(Boolean), fresh = set.filter(x => !have.some(l => l.id === x.id && l.v === x.v && l.box === !!x.box && !l.note));
      const done = fresh.filter(x => bag.add(x.id, x.v, '', x.box)).length, was = set.length - fresh.length, extra = bag.lines().length - set.length, things = k => `${k} ${k === 1 ? 'item' : 'items'}`;
      const t = [done ? `${things(done)} added to your bag.` : '', was ? `${things(was)} already in your bag.` : '', extra > 0 ? `Your bag also has ${things(extra)} from before, so its total is different.` : ''].filter(Boolean).join(' ');
      $('#set-done p').textContent = t; $('#set-add').hidden = true; show($('#set-done'), true); $('#set-done a').focus(); say(t);
    });
    function draw() { build(); drawPhones(); show($('#result'), true); refresh(); }

    const sent = /^#(\d{1,8})$/.exec(location.hash); if (sent) history.replaceState(null, '', location.pathname);
    $$('[name=condition]').forEach(r => { r.checked = r.value === s.condition; });
    if (sent && +sent[1] > 0) use(+sent[1]); else if (s.amount) use(s.amount);
  }

  // Home: the amount goes to the budget page after the #
  if (page === 'home') commas($('#amount-home'));
  if (page === 'home') $('#budget-home').addEventListener('submit', e => {
    e.preventDefault(); const bad = wrongAmount($('#amount-home').value);
    $('#home-error').textContent = bad; $('#home-error').hidden = !bad; $('#amount-home').setAttribute('aria-invalid', !!bad);
    if (bad) $('#amount-home').focus(); else location.href = `budget.html#${amountOf($('#amount-home').value)}`;
  });
})();
