// Catalogue, prices, stock and the bag. Used by the pages and by build.mjs.
(() => {
  const D = globalThis.CE_DATA, KEY = 'cellexpress-bag', MAX = 10;
  const byId = Object.fromEntries(D.products.map(p => [p.id, p]));
  const money = n => 'Rs ' + Math.round(n).toLocaleString('en-US');

  // A choice is the option ids joined with "+", for example "glacier+256gb".
  const values = (p, v) => {
    const ids = v ? v.split('+') : [];
    if (ids.length !== p.options.length) return null;
    const r = p.options.map((o, i) => o.values.find(x => x.id === ids[i]));
    return r.every(Boolean) ? r : null;
  };
  const price = (p, v) => (values(p, v) || []).reduce((n, x) => (x.price ?? n) + (x.add || 0), p.price);
  const isOut = (p, v) => p.outOfStock.includes(v);
  const choices = p => p.options.reduce((a, o) => a.flatMap(x => o.values.map(y => x ? x + '+' + y.id : y.id)), ['']);
  const first = p => choices(p).find(v => !isOut(p, v)) ?? choices(p)[0];
  const range = p => { const a = choices(p).map(v => price(p, v)); return [Math.min(...a), Math.max(...a)]; };
  const label = (p, v) => (values(p, v) || []).map(x => x.name).join(', ');
  const image = (p, v) => {
    const i = p.options.findIndex(o => o.type === 'swatch');
    return `assets/img/${p.id}_${i < 0 ? 'default' : (values(p, v) || p.options.map(o => o.values[0]))[i].id}_pair-s.webp`;
  };
  const stage = (p, v) => (values(p, v) || []).find(x => x.stage)?.stage || p.options.find(o => o.type === 'swatch')?.values[0].stage || p.art.stage;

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
  const same = (a, b) => a.id === b.id && a.v === b.v && (a.note || '') === (b.note || '');

  // Prices always come from the catalogue, never from what the browser saved.
  const lines = () => read().map(x => {
    const p = byId[x.id], v = x.v || '', known = !!p && (p.options.length ? !!values(p, v) : !v);
    return { ...x, v, p, qty: qty(x.qty), ok: known && !isOut(p, v), problem: !known ? 'No longer in the shop' : isOut(p, v) ? 'Out of stock' : '',
      name: p?.name || 'Unknown item', label: known ? label(p, v) : '', unit: known ? price(p, v) : 0 };
  });

  globalThis.CE = {
    D, byId, money, values, price, isOut, choices, first, range, label, image, stage, MAX,
    bag: {
      lines,
      count: () => lines().reduce((n, l) => n + l.qty, 0),
      total: () => lines().reduce((n, l) => n + (l.ok ? l.unit * l.qty : 0), 0),
      ready: () => { const l = lines(); return l.length > 0 && l.every(x => x.ok); },
      add(id, v, note = '') {
        const p = byId[id]; if (!p || isOut(p, v)) return false;
        const a = read(), n = { id, v, note }, hit = a.find(x => same(x, n));
        if (hit) hit.qty = qty(hit.qty + 1); else a.push({ ...n, qty: 1 });
        write(a); return true;
      },
      set(i, n) { const a = read(); if (a[i]) { a[i].qty = qty(n); write(a); } },
      remove(i) { const a = read(); a.splice(i, 1); write(a); },
      clear: () => write([]),
    },
  };
})();
