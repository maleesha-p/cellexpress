// The catalogue the site is built from: the shop's stock (products.json) plus the Brand New iPhones that can be requested (request.json).
// p.requests lists the choices that can be requested: colour+storage+brand-new. They have no price and are never in p.variants.
import fs from 'node:fs'; import path from 'node:path';
export const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const mix = (h, t = .86, to = [238, 238, 237]) => '#' + [1, 3, 5].map((i, k) => Math.round(parseInt(h.slice(i, i + 2), 16) * (1 - t) + to[k] * t).toString(16).padStart(2, '0')).join('');
const size = s => parseInt(s) * (/TB/.test(s) ? 1024 : 1), NEW = 'brand-new';

export function merge(products, models, list) {
  const bad = [], out = products.map(p => ({ ...p })), fresh = [];
  for (const r of list) {
    const m = models.find(x => x.name === r.model); if (!m) { bad.push(`"${r.model}" is not in phones.json`); continue; }
    if (typeof r.on !== 'boolean') bad.push(`${r.model}: on must be true or false`);
    if (list.filter(x => x.model === r.model).length > 1) bad.push(`${r.model} is listed twice`);
    if (!r.colours?.length || !r.storages?.length) { bad.push(`${r.model}: colours or storages are missing`); continue; }
    for (const c of r.colours) if (!m.colours[c]) bad.push(`${r.model}: colour "${c}" is not in phones.json`);
    for (const s of r.storages) if (!/^\d+ (GB|TB)$/.test(s)) bad.push(`${r.model}: write the storage like "256 GB", not "${s}"`);
    if (!r.on || bad.length) continue;
    let p = out.find(x => x.id === m.id); const stocked = !!p;
    if (!p) { const { white, ...art } = m.art; p = { id: m.id, name: m.name, brand: 'Apple', category: 'iphone', options: [], variants: {}, conn: m.conn, line: `${m.specs.Display} display and ${m.specs.Chip} chip.`, art: { ...art, ...(white && { white: white.map(slug) }) }, specs: m.specs, specSource: m.specSource }; }
    const has = name => p.options.find(o => o.name === name)?.values || [], variants = { ...p.variants }, requests = [];
    for (const c of Object.keys(m.colours).filter(c => r.colours.includes(c))) for (const s of [...r.storages].sort((a, b) => size(a) - size(b))) {
      const key = [slug(c), slug(s), NEW].join('+'), mine = Object.keys(variants).filter(v => v === key || v.startsWith(key + '+'));
      if (mine.some(v => !variants[v].out)) continue; // in stock: a normal choice with its price
      mine.forEach(v => delete variants[v]); requests.push(key); // Brand New that is sold out can be requested instead
    }
    if (!requests.length) continue;
    const names = (own, extra) => [...new Set([...own.map(v => v.name), ...extra])], value = (own, n, more = {}) => own.find(v => v.name === n) || { id: slug(n), name: n, ...more };
    const colours = has('Colour'), sizes = has('Storage'), conds = has('Condition'), order = Object.keys(m.colours);
    p.options = [{ name: 'Colour', type: 'swatch', pic: true, values: names(colours, r.colours).sort((a, b) => order.indexOf(a) - order.indexOf(b)).map(n => value(colours, n, { hex: m.colours[n], stage: mix(m.colours[n]) })) },
      { name: 'Storage', values: names(sizes, r.storages).sort((a, b) => size(a) - size(b)).map(n => value(sizes, n)) },
      { name: 'Condition', values: ['Brand New', 'Used'].filter(n => n === 'Brand New' || conds.some(v => v.name === n)).map(n => value(conds, n)) }, ...p.options.filter(o => o.name === 'Box')];
    p.variants = variants; p.requests = requests; p.art = { ...p.art, stage: p.art.stage || p.options[0].values[0].stage };
    if (!stocked) fresh.push({ p, at: models.indexOf(m) });
  }
  // Phones in stock first, then the ones that can only be requested, newest first
  const end = out.findLastIndex(p => p.category === 'iphone') + 1; out.splice(end, 0, ...fresh.sort((a, b) => a.at - b.at).map(x => x.p));
  return { products: out, bad };
}

export function catalog(data = path.join(import.meta.dirname, '../src/data')) {
  const json = f => JSON.parse(fs.readFileSync(path.join(data, f), 'utf8')), stock = json('products.json'), { products, bad } = merge(stock.products, json('phones.json').models, json('request.json').models);
  if (bad.length) { console.error('request.json:\n- ' + bad.join('\n- ')); process.exit(1); }
  return { ...stock, products };
}
