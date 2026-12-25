// Catalogue and bag. Used by the pages and by build.mjs, so prices, stock and the KOKO figure are worked out in one place.
(() => {
  const D = globalThis.CE_DATA, KEY = 'cellexpress-bag', MAX = 10;
  const byId = Object.fromEntries(D.products.map(p => [p.id, p]));
  const money = n => 'Rs ' + n.toLocaleString('en-US', Number.isInteger(n) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  // A choice is the ids of its options joined with "+". Only choices listed in p.variants are sold.
  const choices = p => Object.keys(p.variants);
  const sold = (p, v) => Object.hasOwn(p.variants, v);
  // Brand New iPhones that are not in stock but can be requested. They have no price, never go in the bag and are not in choices().
  const requests = p => p.requests || [], isRequest = (p, v) => requests(p).includes(v), ASK = 'Price on request';
  const has = (p, v) => sold(p, v) || isRequest(p, v);
  const values = (p, v) => has(p, v) ? v.split('+').filter(Boolean).map((id, i) => p.options[i].values.find(x => x.id === id)) : null;
  const optionOf = (p, v, name) => values(p, v)?.[p.options.findIndex(o => o.name === name)];
  const condition = (p, v) => optionOf(p, v, 'Condition')?.name || '';
  // The box of a used phone. "choose": the customer picks device only (the listed price) or a full set box, which adds fullSetBoxPrice.
  // "included": the shop's list says this handset has its box, so the listed price covers it. Everything else has no box choice.
  const boxMode = (p, v) => p.category !== 'iphone' || condition(p, v) !== 'Used' ? '' : [undefined, 'Ask the shop'].includes(optionOf(p, v, 'Box')?.name) ? 'choose' : 'included';
  const boxText = (p, v, full) => ({ choose: full ? 'Full set box' : 'Device only', included: `${optionOf(p, v, 'Box')?.name.replace('Full set with box', 'Full set box')}, included` })[boxMode(p, v)] || '';
  // full asks for the full set box. It counts only where there is a choice.
  const price = (p, v, full) => p.variants[v].price + (full && boxMode(p, v) === 'choose' ? D.config.fullSetBoxPrice : 0);
  const isFrom = (p, v) => !!p.variants[v]?.from;
  const isOut = (p, v) => !!p.variants[v]?.out;
  const priceText = (p, v, full) => isRequest(p, v) ? ASK : (isFrom(p, v) ? 'From ' : '') + money(price(p, v, full));
  const first = (p, list = choices(p)) => list.find(v => !isOut(p, v) && !values(p, v).some(x => x.name === 'Ask the shop')) ?? list.find(v => !isOut(p, v)) ?? list[0] ?? requests(p)[0];
  // Lowest price and whether there are higher ones, for some or all of the choices
  const lowest = (p, list = choices(p)) => { const n = list.map(v => price(p, v)), low = Math.min(...n); return { price: low, from: list.some(v => isFrom(p, v)) || Math.max(...n) > low }; };
  const lowText = (p, list = choices(p)) => { if (!list.length) return ASK; const l = lowest(p, list); return (l.from ? 'From ' : '') + money(l.price); };
  // The choice for the picked option ids. A request has no box, so the ids after the condition do not count for it,
  // and a Brand New phone in stock is found by colour and storage when its box is not the one in the ids.
  const resolve = (p, ids) => {
    const v = ids.join('+'), r = ids.slice(0, 3).join('+'); if (sold(p, v)) return v;
    return isRequest(p, r) ? r : choices(p).find(c => c.startsWith(r + '+') && condition(p, c) === 'Brand New') ?? v;
  };
  // The choice nearest to what the customer asked for: keeps option k, then as many of the others as possible.
  // An exact request counts, but a tap on a condition goes to a phone in stock when there is one.
  const closest = (p, ids, k = -1) => {
    if (sold(p, ids.join('+'))) return ids.join('+');
    const r = resolve(p, ids); if (isRequest(p, r) && !(p.options[k]?.name === 'Condition' && choices(p).some(v => v.split('+')[k] === ids[k]))) return r;
    let best = null, top = -1;
    const look = list => { for (const v of list) { const x = v.split('+'); if (k >= 0 && x[k] !== ids[k]) continue; const s = x.reduce((n, id, i) => n + (id === ids[i] ? 2 ** (x.length - i) : 0), 0) + (isOut(p, v) ? 0 : .5); if (s > top) { best = v; top = s; } } };
    look(choices(p)); if (!best) look(requests(p));
    return best ?? first(p);
  };
  // Phones show every value of an option. Accessories show only what is sold for the options above it.
  const offered = (p, ids, k, id) => p.category === 'iphone' || choices(p).some(w => { const y = w.split('+'); return y[k] === id && y.slice(0, k).every((z, j) => z === ids[j]); });
  // The other choices that change with a tap: ids is what was asked for, got is what closest() gave.
  // The box is not named when it was not on show before.
  const changes = (p, ids, got, wasRequest) => values(p, got).map((x, i) => ({ option: p.options[i].name, name: x.name, same: x.id === ids[i] || (wasRequest || boxMode(p, got)) && p.options[i].name === 'Box' })).filter(x => !x.same);
  // What a tap on each colour gives with the other choices as they are: the choice, its price text and what else changes
  const taps = (p, ids, k, full) => p.options[k].values.filter(x => offered(p, ids, k, x.id)).map(x => {
    const y = [...ids]; y[k] = x.id; const v = closest(p, y, k);
    return { id: x.id, v, text: priceText(p, v, full), also: changes(p, y, v, isRequest(p, resolve(p, ids))).map(c => c.name).join(', ') };
  });
  // Prices under the colours. null when no storage, condition or box makes one colour differ from another: then the page shows plain dots.
  // It is worked out for everything below the options above the colour, so the layout stays still while the customer chooses.
  const differs = {};
  const colours = (p, ids, full) => {
    const k = p.options.findIndex(o => o.type === 'swatch' && o.values.length > 1); if (k < 0) return null;
    const above = ids.slice(0, k), key = [p.id, ...above].join('+');
    differs[key] ??= [...choices(p), ...requests(p)].map(v => v.split('+')).filter(x => above.every((id, i) => id === x[i])).some(x => [false, true].some(b => new Set(taps(p, x, k, b).map(t => t.text + t.also)).size > 1));
    if (!differs[key]) return null;
    const list = taps(p, ids, k, full), used = list.filter(t => condition(p, t.v) === 'Used');
    return { k, list, note: condition(p, resolve(p, ids)) === 'Used' && new Set(used.map(t => t.text)).size > 1 };
  };
  const say = (o, x) => x.name === 'Ask the shop' ? `${o.name}: ask the shop` : x.name;
  // Without full, a used phone that still has the box choice open says nothing about the box
  const label = (p, v, skip = '', full) => {
    const mode = boxMode(p, v), box = mode === 'included' || mode && full !== undefined ? boxText(p, v, full).replace(', included', ' included') : '';
    return [...(values(p, v) || []).map((x, i) => p.options[i].name === skip || mode && p.options[i].name === 'Box' ? '' : say(p.options[i], x)), box].filter(Boolean).join(', ');
  };
  const picture = (p, v) => { const i = p.options.findIndex(o => o.pic); return i < 0 ? 'default' : (values(p, v) || values(p, first(p)))[i].id; };
  const image = (p, v) => `assets/img/${p.id}_${picture(p, v)}_pair-s.webp`;
  const stage = (p, v) => (values(p, v) || []).find(x => x.stage)?.stage || p.art.stage;
  // The choices that fit one iPhone, taken only from the model names in the shop's own list
  // One cover cannot fit both a Pro and a Pro Max, so a cover listed for both sizes is no match until the shop says which
  const twoSizes = (p, x) => p.cover && x.name.includes(' / ') && x.name.includes('Pro Max');
  const fits = (p, phone) => choices(p).filter(v => values(p, v).some(x => x.fits?.includes(phone) && !twoSizes(p, x)));

  // The conditions in the shop's list. A request is not one of them: toOrder is its label, "More" when some Brand New are in stock.
  const conditions = p => p.options.find(o => o.name === 'Condition')?.values.map(x => x.name).filter(n => choices(p).some(v => condition(p, v) === n)) || [];
  const toOrder = p => !requests(p).length ? '' : conditions(p).includes('Brand New') ? 'More Brand New to order' : 'Brand New to order';
  const kind = p => conditions(p).join(' or ') || toOrder(p); // the line under the price on a card

  // Search, one rule for the shop page and the header: every word typed must be somewhere in what the product says.
  // Products with all the words in their name come first, the rest keep the shop's order.
  const words = text => text.trim().toLowerCase().split(/\s+/).filter(Boolean), says = {};
  const about = p => says[p.id] ??= [p.name, p.brand, p.line, D.categories.find(c => c.id === p.category).name, ...p.options.flatMap(o => o.values.map(x => x.name)), toOrder(p)].filter(Boolean).join(' ').toLowerCase();
  const matches = (p, w) => w.every(x => about(p).includes(x)), named = (p, w) => w.every(x => p.name.toLowerCase().includes(x));
  const search = text => { const w = words(text); return w.length ? D.products.filter(p => matches(p, w)).sort((a, b) => named(b, w) - named(a, w)) : []; };

  // KOKO: cash price plus the surcharge, in equal instalments. Both settings are in config.json. For information only.
  const koko = n => { const { instalments: k, surchargePercent: s } = D.config.koko, cents = Math.round(n * (100 + s) / k); return `${money(cents % 100 ? cents / 100 : Math.round(cents / 100))} x ${k}`; };

  let memory = [];
  const read = () => {
    let a = memory;
    try { a = JSON.parse(localStorage.getItem(KEY)) || []; } catch {}
    return Array.isArray(a) ? a.filter(x => x && typeof x.id === 'string') : [];
  };
  const write = a => {
    memory = a;
    try { localStorage.setItem(KEY, JSON.stringify(a)); } catch {}
    globalThis.dispatchEvent?.(new Event('bag'));
  };
  const qty = n => Math.min(MAX, Math.max(1, Math.floor(+n) || 1));
  const same = (a, b) => a.id === b.id && a.v === b.v && (a.note || '') === (b.note || '') && (a.box === true) === (b.box === true);

  // Prices always come from the catalogue, never from what the browser saved. A bag saved before there was a box choice has no box: device only.
  const lines = () => read().map(x => {
    const p = byId[x.id], v = String(x.v || ''), known = !!p && sold(p, v), box = known && x.box === true && boxMode(p, v) === 'choose';
    return { ...x, v, box, p, qty: qty(x.qty), ok: known && !isOut(p, v), problem: !known ? 'No longer in the shop' : isOut(p, v) ? 'Out of stock' : '',
      name: p?.name || 'Unknown item', label: known ? label(p, v, 'Condition', box) : '', condition: known ? condition(p, v) : '', unit: known ? price(p, v, box) : 0, from: known && isFrom(p, v) };
  });
  const total = (l = lines()) => l.reduce((n, x) => n + (x.ok ? x.unit * x.qty : 0), 0);

  globalThis.CE = {
    D, byId, money, ASK, has, sold, requests, isRequest, resolve, values, price, priceText, isFrom, isOut, choices, first, lowest, lowText, closest, offered, changes, colours, label, optionOf, condition, boxMode, boxText, picture, image, stage, fits, conditions, toOrder, kind, words, matches, named, search, koko, MAX,
    bag: {
      lines, total,
      count: () => lines().reduce((n, l) => n + l.qty, 0),
      from: () => lines().some(l => l.ok && l.from),
      totalText: () => (lines().some(l => l.ok && l.from) ? 'From ' : '') + money(total()),
      ready: () => { const l = lines(); return l.length > 0 && l.every(x => x.ok); },
      add(id, v, note = '', box = false) {
        const p = byId[id]; if (!p || !sold(p, v) || isOut(p, v)) return false;
        const a = read(), n = { id, v, note, ...(box && boxMode(p, v) === 'choose' && { box: true }) }, hit = a.find(x => same(x, n));
        if (hit) hit.qty = qty(hit.qty + 1); else a.push({ ...n, qty: 1 });
        write(a); return true;
      },
      set(i, n) { const a = read(); if (a[i]) { a[i].qty = qty(n); write(a); } },
      remove(i) { const a = read(), [x] = a.splice(i, 1); write(a); return x; },
      // Puts a removed item back in its place, or joins it to the same item if that was added again meanwhile
      restore(i, x) { const a = read(), hit = a.find(y => same(y, x)); if (hit) hit.qty = qty(qty(hit.qty) + qty(x.qty)); else a.splice(i, 0, x); write(a); return a.indexOf(hit || x); },
      clear: () => write([]),
    },
  };
})();
