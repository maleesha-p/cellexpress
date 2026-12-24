// node tools/check-catalog.mjs  compares the built site with the shop's lists, row by row. Prints every mismatch.
// It does not use the importer's code: it reads the lists again and looks each row up in site/data.js and in the built pages.
// Brand New choices that can be requested (request.json) have no row with stock behind them. They are worked out here again and counted on their own.
import fs from 'node:fs';import {FILES,names,need} from './stock.mjs';need();
const R=import.meta.dirname+'/../',N=names();let bad=0;const err=(...a)=>{bad++;console.log('MISMATCH',...a)};
const cells=l=>{const o=[];let c='',q=0;for(let i=0;i<l.length;i++){const h=l[i];if(h=='"'){if(q&&l[i+1]=='"'){c+='"';i++}else q=!q}else if(h==','&&!q){o.push(c);c=''}else c+=h}o.push(c);return o};
const read=f=>{const [h,...r]=fs.readFileSync(R+'../'+f,'utf8').replace(/^\uFEFF/,'').trim().split(/\r?\n/).map(cells);return r.map(x=>Object.fromEntries(h.map((k,i)=>[k,x[i]])))};
const [phones,goods]=FILES.slice(0,2).map(read),keep=l=>l.filter(r=>r.status==='include');
globalThis.window=globalThis;(0,eval)(fs.readFileSync(R+'site/data.js','utf8').replace(/^const CE_DATA/,'globalThis.CE_DATA'));const D=globalThis.CE_DATA,P=D.products,by=Object.fromEntries(P.map(p=>[p.id,p]));
const names1=(p,k)=>k.split('+').filter(Boolean).map((id,i)=>p.options[i].values.find(v=>v.id===id).name);
const flat=s=>s.toLowerCase().replace(/\bip /g,'iphone ').replace(/[^a-z0-9]/g,'');
const requests=p=>p.requests||[],requestNames=p=>requests(p).map(k=>names1(p,k).map(flat).join('|'));let soldOutNew=0;
const want=new Map(),put=(p,k,price,out,row)=>{const id=p.id+'|'+k;(want.get(id)||want.set(id,[]).get(id)).push({price,out,row})};
const find=(p,texts,row)=>{const k=Object.keys(p.variants).filter(k=>{const n=names1(p,k).map(flat);return n.length===texts.length&&texts.every((t,i)=>n[i]===flat(t))});if(k.length!==1)err(`${k.length} choices found`,p.name,texts,'for',row);return k[0]};
// Phones: model, colour, storage, condition and box must all match
for(const r of keep(phones)){const name=N.phoneNames[r.model]||r.model,p=P.find(p=>p.name===name);if(!p){err('missing phone',r.pos_name);continue}
 const t=[N.phoneColours[`${r.model}|${r.colour}`]||r.colour,r.storage,r.condition,...(p.options.some(o=>o.name==='Box')?[N.boxes[r.box]]:[])];
 // A Brand New row with no stock can be requested instead
 if(r.condition==='Brand New'&&r.units==='0'&&requestNames(p).includes(t.slice(0,3).map(flat).join('|'))){soldOutNew++;continue}
 const k=find(p,t,r.pos_name);if(k!=null)put(p,k,+r.price_lkr,r.units==='0',r.pos_name)}
// Accessories: one choice for every entry in the options column
const long=t=>/^iP /.test(t)?t.split('/').map((s,i,a)=>i&&s.trim()==='Max'?a[0].replace('iP ','')+' Max':s).join('/').replace(/iP 17 ?Air/,'iP Air'):t;
for(const r of keep(goods)){let rule=N.rows[r.product];for(const [re,id,set,list] of rule?[]:N.patterns){const m=r.product.match(re);if(m){rule=[id,{...set,Model:m[1]},list];break}}
 const p=rule&&by[rule[0]];if(!p){err('missing product',r.product);continue}const [,set={},list]=rule;
 const items=[];if(!list)items.push('');else for(const s of r.options_in_stock.split('/').map(s=>s.trim()))if(['Model','Cable'].includes(list)&&items.length&&!/^(iP|Pixel|Galaxy|Cable)\b/.test(s))items[items.length-1]+='/'+s;else items.push(s);
 for(const c of new Set(items)){const k=p.options.length?find(p,p.options.map(o=>long(N.choiceNames[o.name===list?c:set[o.name]]||(o.name===list?c:set[o.name])||'?')),r.product):'';if(k!=null)put(p,k,+r.price_lkr,r.units==='0',r.product)}}
// Tempered glass: every row is one choice at that row's own price. The label is worked out here again
const glassRows=read(FILES[3]),glass=keep(glassRows);for(const r of glassRows)if((r.status==='include')!==(+r.units>0))err('glass status and stock differ',r.sku);
for(const r of glass){const [id,fixed]=N.glass[r.product]||[],p=by[id];if(!p||p.category!=='glass'){err('missing glass',r.product);continue}
 let t=fixed||r.variation.replace('Model-','');t=/^iP/.test(t)?long(t):/^S\d/.test(t)?'Galaxy '+t:t.replace(/^SA /,'Galaxy ');if(/-(Black|White)$/.test(r.sku))t+=r.sku.split('-').pop();
 const k=p.options.length?find(p,[t],r.sku):'';if(k==null)continue;put(p,k,+r.price_lkr,false,r.sku);if(p.variants[k].price!==+r.price_lkr||p.variants[k].from)err('glass price',r.sku,p.name,k,p.variants[k],r.price_lkr);
 // The iPhones a choice is offered for are all named in the row
 for(const f of p.options.length?p.options[0].values.find(v=>v.id===k).fits||[]:[]){const words=t.toLowerCase().replace(/^ip /,'').split('/').map(s=>s.trim().replace(/,? ?(black|white)$/,'').replace(/(\d)(plus|pro)/,'$1 $2').replace(/^se ?2?$/,'se 2').replace('se3','se 3'));if(!words.includes(f.replace('iphone-','').replace(/-/g,' ')))err('glass offered for a phone the row does not name',r.sku,f,words)}}
const glassProducts=P.filter(p=>p.category==='glass');
// Same price, same "From", same stock; and nothing on the site without a row behind it
let choices=0;for(const p of P)for(const [k,v] of Object.entries(p.variants)){choices++;const w=want.get(p.id+'|'+k);if(!w){err('no include row behind',p.name,k);continue}const live=w.some(x=>!x.out)?w.filter(x=>!x.out):w,l=live.map(x=>x.price);if(v.price!==Math.min(...l))err('price',p.name,k,v.price,l);if(!!v.from!==new Set(l).size>1)err('From',p.name,k,l);if(!!v.out!==w.every(x=>x.out))err('stock',p.name,k)}
// Requests: every colour and storage in request.json that has no Brand New row with stock, and nothing else
const inStockNew=new Set(keep(phones).filter(r=>r.condition==='Brand New'&&r.units!=='0').map(r=>[N.phoneNames[r.model]||r.model,N.phoneColours[`${r.model}|${r.colour}`]||r.colour,r.storage].map(flat).join('|')));
const list=JSON.parse(fs.readFileSync(R+'src/data/request.json','utf8')).models.filter(m=>m.on),wantRequests=list.flatMap(m=>m.colours.flatMap(c=>m.storages.map(s=>[m.model,c,s].map(flat).join('|')))).filter(k=>!inStockNew.has(k)),gotRequests=P.flatMap(p=>requestNames(p).map(k=>{if(!k.endsWith('|brandnew'))err('request is not Brand New',p.name,k);return flat(p.name)+'|'+k.replace(/\|brandnew$/,'')}));
for(const k of wantRequests)if(!gotRequests.includes(k))err('request missing',k);for(const k of gotRequests)if(!wantRequests.includes(k))err('request not in request.json, or in stock',k);if(new Set(gotRequests).size!==gotRequests.length)err('request listed twice');
for(const p of P)for(const k of requests(p))if(p.variants[k]||want.has(p.id+'|'+k))err('request is also sold',p.name,k);
// Built pages: product page offers, first price, KOKO line and shop card
const rs=n=>'Rs '+n.toLocaleString('en-US'),shop=fs.readFileSync(R+'site/shop.html','utf8');let offers=0;
for(const p of P){const h=fs.readFileSync(`${R}site/product-${p.id}.html`,'utf8'),v=Object.values(p.variants),ld=[...h.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map(m=>JSON.parse(m[1])).find(x=>x['@type']==='Product');offers+=ld?.offers?.length||0;
 if(!v.length){const card=shop.match(new RegExp(`<a[^>]*data-id="${p.id}".*?</a>`,'s'))?.[0]||'',ask='Price on request';
  if(!requests(p).length)err('nothing to sell or request',p.name);if(!ld||'offers' in ld||/InStock|"price/.test(JSON.stringify(ld)))err('page claims a price or stock',p.name);
  if(h.match(/id="price"[^>]*>([^<]*)/)?.[1]!==ask||h.match(/id="koko"[^>]*>([^<]*)/)?.[1]!==''||/Rs \d|In stock/.test(h.match(/<div class="price-box">.*?<div class="actions">/s)?.[0]??'Rs 0'))err('request page price',p.name);
  if(card.match(/class="card-price"[^>]*>([^<]*)/)?.[1]!==ask||!/data-price=""/.test(card)||!/data-stock="no"/.test(card))err('request card',p.name);continue}
 if(JSON.stringify(ld?.offers?.map(o=>+o.price))!==JSON.stringify(v.map(x=>x.price)))err('page offers',p.name);if(ld?.offers.some((o,i)=>o.availability.endsWith('OutOfStock')!==!!v[i].out))err('page stock',p.name);
 if(p.category==='iphone'&&ld.offers.some((o,i)=>o.itemCondition.endsWith('UsedCondition')!==names1(p,Object.keys(p.variants)[i]).includes('Used')))err('page condition',p.name);
 const cash=h.match(/id="price"[^>]*>([^<]*)/)?.[1].replace(/^From /,''),koko=h.match(/id="koko"[^>]*>([^<]*)/)?.[1].replace(/^From /,''),n=+cash?.replace(/\D/g,'');if(!v.some(x=>rs(x.price)===cash))err('page price',p.name,cash);if(koko!==`${rs(n*1.14/3)} x 3`&&koko!==`${rs(Math.round(n*38)/100)} x 3`)err('page KOKO',p.name,cash,koko);
 const low=Math.min(...v.map(x=>x.price)),card=shop.match(new RegExp(`<a[^>]*data-id="${p.id}".*?</a>`,'s'))?.[0]||'';if(!card.match(/class="card-price"[^>]*>([^<]*)/)?.[1].endsWith(rs(low))&&!v.every(x=>x.out))err('card price',p.name)}
// Words that must not be public. The private ones are in the names file
const site=fs.readdirSync(R+'site').filter(f=>/\.(html|js|css)$/.test(f)).map(f=>[f,fs.readFileSync(R+'site/'+f,'utf8')]),text=JSON.stringify(P);
for(const [f,s] of site)for(const w of [...N.notPublic.map(x=>new RegExp(x)),/sampleTerms/,/interest[- ]free/i,/\b0 ?%/])if(w.test(s.replace(/<style.*?<\/style>/gs,''))&&!(f.endsWith('.js')&&f!=='data.js')&&!f.endsWith('.css'))err('word',w,'in',f);
const orig=P.filter(p=>/original/i.test(p.name)),raw=new Set(keep(goods).filter(r=>/\bOrg\b|original/i.test(r.product)).map(r=>r.product));
console.log(`${keep(phones).length} phone rows (${keep(phones).filter(r=>r.condition==='Used').length} Used, ${keep(phones).filter(r=>r.condition==='Brand New').length} Brand New), ${keep(goods).length} accessory rows, ${glass.length} glass rows as ${glassProducts.length} products and ${glassProducts.flatMap(p=>Object.keys(p.variants)).length} choices; ${P.filter(p=>p.category==='iphone').length} models, ${P.length} products, ${choices} choices, ${offers} page offers; "Original" on ${orig.length} products from ${raw.size} rows: ${orig.map(p=>p.name).join(', ')}; ${gotRequests.length} Brand New choices to request on ${P.filter(p=>requests(p).length).length} models, ${P.filter(p=>!Object.keys(p.variants).length).length} of them only to request, ${soldOutNew} sold out Brand New rows among them; ${bad} mismatches`);process.exitCode=bad?1:0;
