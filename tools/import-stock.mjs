// node tools/import-stock.mjs  -> writes src/data/products.json from the shop's lists, then run: node build.mjs
// Only rows with status "include" are used. Anything unclear stops the import, so nothing wrong reaches the site.
import fs from 'node:fs';import path from 'node:path';import {csv,names,need,FILES} from './stock.mjs';
need();const DATA=path.join(import.meta.dirname,'../src/data'),N=names(),{models}=JSON.parse(fs.readFileSync(path.join(DATA,'phones.json'),'utf8')),bad=[];
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const mix=(h,t=.86,to=[238,238,237])=>'#'+[1,3,5].map((i,k)=>Math.round(parseInt(h.slice(i,i+2),16)*(1-t)+to[k]*t).toString(16).padStart(2,'0')).join('');
const live=(f)=>csv(f).filter(r=>r.status==='include'),rupees=(r,name)=>{const n=+r.price_lkr;if(!(n>0))bad.push(`No price: ${name}`);return n};
const add=(map,key,price,inStock)=>{const x=map.get(key)||map.set(key,[]).get(key);x.push({price,inStock})};
// The same choice at several prices shows the lowest one with "From". It is out of stock only when no unit is left.
const settle=(map,order)=>Object.fromEntries([...map].sort((a,b)=>order(a[0])-order(b[0])).map(([k,l])=>{const have=l.some(x=>x.inStock)?l.filter(x=>x.inStock):l,p=have.map(x=>x.price),v={price:Math.min(...p)};if(Math.max(...p)>v.price)v.from=true;if(!l.some(x=>x.inStock))v.out=true;return [k,v]}));
const orderOf=options=>k=>k.split('+').reduce((n,id,i)=>n*100+options[i].values.findIndex(v=>v.id===id),0);
// Phones
const phones=[],rows=live(FILES[0]);
for(const m of models){
 const mine=rows.filter(r=>r.model===m.name);if(!mine.length)continue;
 const list=mine.map(r=>{if(!['Used','Brand New'].includes(r.condition))bad.push(`Condition "${r.condition}" is not Used or Brand New: ${r.pos_name}`);if(!(r.box in N.boxes))bad.push(`Unknown box text "${r.box}": ${r.pos_name}`);
  const colour=N.phoneColours[`${r.model}|${r.colour}`]||r.colour;if(!m.colours[colour])bad.push(`Colour "${colour}" is not in phones.json for ${m.name}`);return {colour,storage:r.storage.replace(/(\d)(GB|TB)/i,'$1 $2'),condition:r.condition,box:N.boxes[r.box],hasBox:!!r.box,price:rupees(r,r.pos_name),inStock:r.units===undefined||+r.units>0}});
 const size=s=>parseInt(s)*(/TB/.test(s)?1024:1),uniq=k=>[...new Set(list.map(x=>x[k]))],val=n=>({id:slug(n),name:n});
 const options=[{name:'Colour',type:'swatch',pic:true,values:Object.keys(m.colours).filter(c=>uniq('colour').includes(c)).map(c=>({...val(c),hex:m.colours[c],stage:mix(m.colours[c])}))},
  {name:'Storage',values:uniq('storage').sort((a,b)=>size(a)-size(b)).map(val)},{name:'Condition',values:['Brand New','Used'].filter(c=>uniq('condition').includes(c)).map(val)}];
 if(list.some(x=>x.hasBox))options.push({name:'Box',values:Object.values(N.boxes).filter(b=>uniq('box').includes(b)).map(val)});
 const map=new Map();for(const x of list)add(map,[x.colour,x.storage,x.condition,...(options[3]?[x.box]:[])].map(slug).join('+'),x.price,x.inStock);
 const {white,...art}=m.art;phones.push({id:m.id,name:N.phoneNames[m.name]||m.name,brand:'Apple',category:'iphone',options,variants:settle(map,orderOf(options)),conn:m.conn,line:`${m.specs.Display} display and ${m.specs.Chip} chip.`,art:{...art,...(white&&{white:white.map(slug)}),stage:options[0].values[0].stage},specs:m.specs,specSource:m.specSource});
}
for(const r of rows)if(!models.some(m=>m.name===r.model))bad.push(`Model "${r.model}" is not in phones.json`);
// Accessories. "iP 12/12 Pro" is one item that fits both; "iP 12/iP 13" is two choices.
const LINE=['iPhone 17 Pro Max','iPhone 17 Pro','iPhone 17','iPhone Air','iPhone 16 Pro Max','iPhone 16 Pro','iPhone 16 Plus','iPhone 16','iPhone 16e','iPhone 15 Pro Max','iPhone 15 Pro','iPhone 15 Plus','iPhone 15','iPhone 14 Pro Max','iPhone 14 Pro','iPhone 14 Plus','iPhone 14','iPhone 13 Pro Max','iPhone 13 Pro','iPhone 13','iPhone 13 mini','iPhone 12 Pro Max','iPhone 12 Pro','iPhone 12','iPhone 12 mini','iPhone 11 Pro Max','iPhone 11 Pro','iPhone 11','iPhone XS Max','iPhone XS','iPhone XR','iPhone X','iPhone SE 3','iPhone SE 2','iPhone 8 Plus','iPhone 8','iPhone 7 Plus','iPhone 7','iPhone 6s','iPhone 6 Plus','iPhone 6'];
const groups=t=>{const out=[];for(const x of t.split('/').map(s=>s.trim()).filter(Boolean)){if(/^(iP|Pixel|Galaxy|Cable) ?/.test(x)||!out.length)out.push([x]);else out.at(-1).push(x)}return out};
const model=t=>{const g=groups(t);if(g.length!==1)bad.push(`Not one model: ${t}`);if(!/^iP /.test(t))return {name:t.replace(/(Pixel \d)(Pro)/,'$1 $2').replace('6A','6a')};
 const tidy=s=>s.replace(/^iP /,'').replace(/ ?Pro ?Max$/i,' Pro Max').replace(/(\d)(Pro|Plus)/,'$1 $2').replace(/^Xs/,'XS').replace(/^SE(\d)/,'SE $1').replace('Mini','mini').trim();
 const base=tidy(g[0][0]),short=g[0].map((s,i)=>i&&s==='Max'?base+' Max':tidy(s)),fits=short.map(s=>s==='SE'?'iPhone SE 2':s==='17 Air'?'iPhone Air':'iPhone '+s);
 for(const f of fits)if(!LINE.includes(f))bad.push(`Unknown iPhone "${f}" in ${t}`);return {name:base==='17 Air'?'iPhone Air':'iPhone '+short.join(' / '),fits:fits.map(slug)}};
const value=(option,t)=>option==='Model'&&/^(iP|Pixel) /.test(t)?model(t):{name:option==='Capacity'?t.replace(/(\d)GB/,'$1 GB'):N.choiceNames[t]||t};
const goods=new Map(N.products.map(p=>[p.id,{p,map:new Map(),values:(p.options||[]).map(()=>new Map())}]));
for(const r of live(FILES[1])){
 let rule=N.rows[r.product];if(!rule)for(const [re,id,set,list] of N.patterns){const m=r.product.match(new RegExp(re));if(m){rule=[id,Object.fromEntries(Object.entries(set).map(([k,v])=>[k,v.replace('$1',m[1])])),list];break}}
 if(!rule){bad.push(`No public name for "${r.product}" (add a rule to ${FILES[2]})`);continue}
 const [id,set={},list]=rule,g=goods.get(id);if(!g){bad.push(`Rule for "${r.product}" names a missing product ${id}`);continue}
 if(list&&!r.options_in_stock)bad.push(`The options column is empty: ${r.product}`);const cells=list==='Model'||list==='Cable'?groups(r.options_in_stock).map(x=>x.join('/')):list?r.options_in_stock.split('/').map(s=>s.trim()):[''],price=rupees(r,r.product);
 for(const cell of [...new Set(cells)]){const key=(g.p.options||[]).map((o,i)=>{const v=value(o,o===list?cell:set[o]||(bad.push(`${r.product}: no ${o}`),'?'));g.values[i].set(slug(v.name),{id:slug(v.name),...v});return slug(v.name)}).join('+');add(g.map,key,price,r.units===undefined||r.units===''||+r.units>0)}
}
// Tempered glass: one row for each model, and the end of the shop's code says black or white. "SA A05" and "S24 Ultra" are Samsung Galaxy phones.
const glassName=t=>{if(!/^iP /.test(t))return {name:/^Pixel /.test(t)?t.replace(/\s*\/\s*/g,' / ').replace(/(\d)Pro/,'$1 Pro'):t.replace(/^SA (?=[AM]\d)|^(?=S\d)/,'Galaxy ')};const m=model(t);return N.glassFits[t]?{...m,fits:N.glassFits[t]}:m};
for(const r of live(FILES[3])){
 const [id,fixed]=N.glass[r.product]||[],g=goods.get(id);if(!g){bad.push(`No public name for the glass "${r.product}" (add it to "glass" in ${FILES[2]})`);continue}
 if(!(+r.units>0))bad.push(`Glass marked include with no stock: ${r.product} ${r.variation}`);const price=rupees(r,r.product);
 if(!g.p.options){if(r.variation)bad.push(`${r.product}: "${r.variation}" has no choice to go to`);add(g.map,'',price,true);continue}
 const label=fixed||r.variation.replace(/^Model-/,'');if(!label){bad.push(`${r.product}: no model`);continue}
 const v=glassName(label),tone=/-(Black|White)$/.exec(r.sku)?.[1];if(!/^(iPhone|Galaxy|Pixel) /.test(v.name))bad.push(`Unknown phone "${label}": ${r.product}`);if(tone)v.name+=', '+tone;g.values[0].set(slug(v.name),{id:slug(v.name),...v});add(g.map,slug(v.name),price,true)
}
const extras=[];
for(const {p,map,values} of goods.values()){if(!map.size)continue;const {options:names=[],values:more={},art,...pub}=p;
 const rank=(o,v)=>o==='Model'?(v.fits?Math.min(...v.fits.map(f=>LINE.findIndex(x=>slug(x)===f))):900):o==='Capacity'?parseInt(v.name):v.name==='Ask the shop'?900:o==='Cable'||o==='Connector'?Object.keys(more).indexOf(v.name):0;
 const options=names.map((o,i)=>{const l=[...values[i].values()].map((v,k)=>[v,k]).sort((a,b)=>rank(o,a[0])-rank(o,b[0])||a[1]-b[1]).map(([v])=>{const x={...v,...more[v.name]};if(o==='Colour'){if(!N.colours[v.name])bad.push(`No swatch colour for "${v.name}"`);else{x.hex=N.colours[v.name];x.stage=mix(x.hex,.9)}}return x});return {name:o,...(o==='Colour'&&{type:'swatch'}),...((o==='Colour'||l.some(v=>v.art))&&{pic:true}),values:l}});
 extras.push({...pub,options,variants:settle(map,orderOf(options)),art:{...art,stage:options.find(o=>o.type)?.values[0].stage||mix(art.tone||'#e6e6e6',.9)}});
}
if(bad.length){console.error('Nothing written:\n- '+[...new Set(bad)].join('\n- '));process.exit(1)}
const categories=JSON.parse(fs.readFileSync(path.join(DATA,'categories.json'),'utf8'));
const devices=LINE.map(n=>({id:slug(n),name:N.phoneNames[n]||n})).filter(d=>extras.some(p=>p.options.some(o=>o.values.some(v=>v.fits?.includes(d.id)))));
const products=[...phones,...extras].sort((a,b)=>categories.findIndex(c=>c.id===a.category)-categories.findIndex(c=>c.id===b.category));
fs.writeFileSync(path.join(DATA,'products.json'),`{\n"note":"Written by tools/import-stock.mjs from the shop's own list. Do not edit by hand. variants holds every choice that is sold, with its price in rupees; from means the shop has that choice at more than one price and this is the lowest.",\n"categories":${JSON.stringify(categories)},\n"devices":${JSON.stringify(devices)},\n"products":[\n${products.map(p=>JSON.stringify(p)).join(',\n')}\n]}\n`);
const v=products.flatMap(p=>Object.values(p.variants));console.log(`${rows.length} phones as ${phones.length} models, ${live(FILES[1]).length} accessory rows and ${live(FILES[3]).length} glass rows as ${extras.length} products, ${v.length} choices, ${v.filter(x=>x.from).length} with more than one price`);
