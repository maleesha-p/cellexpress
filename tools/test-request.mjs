// node tools/test-request.mjs <each|pages|stock>  Brand New iPhones that are not in stock and can be requested: real clicks over file://
// WhatsApp links are caught and answered with a blank page here. Nothing is sent.
// each: every request at its own address (each 1/2 and each 2/2 are the halves, to run side by side). pages: product pages, bag, shop, budget, compare. stock builds a copy of the site with a changed stock list (in tmp/, removed at the end) and checks that a choice switches by itself.
import fs from 'node:fs';import path from 'node:path';import {execFileSync} from 'node:child_process';import {pathToFileURL} from 'node:url';import {launch,ROOT} from './lib.mjs';import {catalog} from './catalog.mjs';
const part=process.argv[2];if(!['each','pages','stock'].includes(part)){console.error('Say which part: each, pages or stock');process.exit(2)}
const [nth,of]=(process.argv[3]||'1/1').split('/').map(Number);let base=pathToFileURL(ROOT+'/site/').href,n=0,fails=0,sent=[];const b=await launch(),errs=[],p=await b.newPage();await p.setViewport({width:1280,height:900});
p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>['error','warn'].includes(m.type())&&errs.push(m.text()));
await p.setRequestInterception(true);p.on('request',r=>{const u=r.url();if(u.startsWith('https://wa.me/')){sent.push(u);return r.respond({status:200,contentType:'text/html',body:'<title>caught</title>'})}if(/^https?:/.test(u))errs.push('network '+u);r.continue()});
await p.evaluateOnNewDocument(()=>{window.open=()=>null});
const is=(name,got,want)=>{n++;const g=JSON.stringify(got),w=JSON.stringify(want);if(g!==w){fails++;console.log(`FAIL ${name}: got ${g}, want ${w}`)}};
const go=u=>p.goto(base+u),t=s=>p.$eval(s,e=>e.textContent.trim()),shown=s=>p.$eval(s,e=>e.getClientRects().length>0);
const pick=(name,v)=>p.evaluate((a,b)=>document.querySelector(`input[name="${a}"][value="${b}"]`).closest('label').click(),name,v);
const wa=async()=>{sent=[];const w=p.waitForNavigation();await p.click('#wa');await w;return [sent.length,sent[0]?.split('?')[0],decodeURIComponent(sent[0]?.split('?text=')[1]||'')]};
const cards=()=>p.$$eval('#grid .card',c=>c.filter(x=>x.getClientRects().length).map(x=>x.querySelector('.card-name').textContent.trim()));
// What the customer sees of the buying part, without the other colours: one in stock shows its own price there. In ask: everything a request must look like
const state=async()=>({price:await t('#price'),label:await t('#price-label'),koko:await shown('#koko-box'),stock:await shown('#stock'),add:await shown('#add'),off:await p.$eval('#add',e=>e.disabled),note:await shown('#request-note'),wa:await t('#wa'),box:await p.$$eval('#box-pick,#box-fixed,#box-own',a=>a.some(e=>e.getClientRects().length>0)),money:/Rs|KOKO|instalment|in stock/i.test(await p.$eval('#options',e=>{const o=[...e.querySelectorAll('.dot:not(:has(:checked))')].filter(x=>!x.hidden);o.forEach(x=>{x.hidden=true});const t=e.innerText;o.forEach(x=>{x.hidden=false});return t}))});
const ask={price:'Price on request',label:'Brand New, brought to order',koko:false,stock:false,add:false,off:true,note:true,wa:'Request this iPhone',box:false,money:false};
let TEXT='';const words=/pre-?order|official|authori[sz]ed|warranty included|advance|deposit|\b\d+ (days?|weeks?)\b/i;

if(part==='each'){
// The one text, letter by letter, and the shop's one number
await go('product-iphone-18-pro.html?v=glacier+512-gb+brand-new');is('18 Pro',await state(),ask);
TEXT='Hello CellExpress, I would like to request this iPhone:\n\niPhone 18 Pro\nColour: Glacier\nStorage: 512 GB\nCondition: Brand New, brought to order\nPage: iPhone 18 Pro | CellExpress\n\nPlease tell me the price and how long it takes.';
const m=await wa();is('WhatsApp',m,[1,'https://wa.me/94766462523',TEXT]);console.log(m[2].split('\n').map(x=>'  | '+x).join('\n'));

// Every request in the shop, at its own address
}
const all=await go('shop.html').then(()=>p.evaluate(()=>CE.D.products.flatMap(q=>CE.requests(q).map(v=>[q.id,v,q.name,CE.values(q,v).map(x=>x.name)]))));
const expected=catalog().products.flatMap(q=>(q.requests||[]).map(v=>q.id+' '+v));is('the site has every request of the list',all.map(x=>x[0]+' '+x[1]),expected);
if(part==='each'){for(const [id,v,name,[c,s]] of all.filter((x,i)=>i%of===nth-1)){await go(`product-${id}.html?v=${v}`);is(`${id} ${v}`,await state(),ask);
 is(`${id} ${v} address, picture, names`,[p.url().endsWith('?v='+v),await p.$eval('#shot',i=>i.src.split('/').pop()),await p.$eval('#o0-name',e=>e.textContent),await p.$eval('input[name=o1]:checked,input[name=o1][type=hidden]',e=>e.value)],[true,`${id}_${v.split('+')[0]}_pair${await p.$eval('#shot',i=>i.src.endsWith('-s.webp'))?'-s':''}.webp`,c,v.split('+')[1]]);
 const [k,to,x]=await wa();is(`${id} ${v} WhatsApp`,[k,to,x],[1,'https://wa.me/94766462523',TEXT.replace('iPhone 18 Pro\n',name+'\n').replace('Glacier',c).replace('512 GB',s).replace('Page: iPhone 18 Pro',`Page: ${name}`)])}
console.log(`  ${all.filter((x,i)=>i%of===nth-1).length} of ${all.length} requests on ${new Set(all.map(x=>x[0])).size} models opened`)}
if(part==='pages'){

// Pages with stock: open on it, and go to the request and back
await go('product-iphone-14.html');const used=await state();is('iPhone 14 opens on a used phone in stock',[used.price.includes('Rs '),used.koko,used.stock,used.add,used.off,used.note,used.wa,await t('#cond')],[true,true,true,true,false,false,'Order on WhatsApp','Used']);
is('the choice says how it comes',(await p.$eval('input[value=brand-new]',e=>e.closest('label').innerText.replace(/\s+/g,' ').trim())),'Brand New Brought to order');
await pick('o2','brand-new');is('iPhone 14 Brand New',await state(),ask);await pick('o2','used');is('and back',await state(),used);
await go('product-iphone-16.html');await pick('o2','brand-new');is('iPhone 16 Brand New goes to the one in stock',[await t('#price'),await shown('#add'),await shown('#request-note')],['Rs 270,000',true,false]);
await pick('o0','teal');is('iPhone 16 Teal Brand New is a request',await state(),ask);
for(const id of new Set(all.map(x=>x[0]))){await go(`product-${id}.html`);
 is(id+' opens on stock when there is any',await p.evaluate(()=>{const q=CE.byId[document.body.dataset.product],f=document.querySelector('#options'),v=CE.resolve(q,q.options.map((o,k)=>f['o'+k].value));return CE.sold(q,v)===CE.choices(q).length>0}),true);
 is(id+' every tap ends on a choice that is sold or can be requested, and shows it',await p.evaluate(()=>{const q=CE.byId[document.body.dataset.product],f=document.querySelector('#options'),bad=[];for(let r=0;r<2;r++)for(const i of f.querySelectorAll('input[type=radio][name^=o]')){const l=i.closest('label');if(!l.getClientRects().length)continue;l.click();const v=CE.resolve(q,q.options.map((o,k)=>f['o'+k].value)),a=CE.isRequest(q,v);if(!CE.has(q,v)||!v.split('+').includes(i.value)||document.querySelector('#price').textContent!==CE.priceText(q,v)||document.querySelector('#add').hidden!==a||document.querySelector('#request-note').hidden===a)bad.push(i.value+' '+v)}return bad}),[]);
 const txt=await p.evaluate(()=>document.querySelector('main').innerText);is(id+' promises nothing',txt.match(words)?.[0]??'','');
 is(id+' structured data',await p.evaluate(()=>{const q=CE.byId[document.body.dataset.product],d=[...document.querySelectorAll('script[type="application/ld+json"]')].map(x=>JSON.parse(x.textContent)).find(x=>x['@type']==='Product');return [(d.offers||[]).length,'offers' in d,/brand-new|Brand New/.test(JSON.stringify(d))]}),await p.evaluate(()=>{const q=CE.byId[document.body.dataset.product],c=CE.choices(q);return [c.length,c.length>0,c.some(v=>CE.condition(q,v)==='Brand New')]}))}

// Never in the bag, also when the saved bag is changed by hand
is('not in the bag',await p.evaluate(()=>{localStorage.clear();const r=CE.D.products.flatMap(q=>CE.requests(q).map(v=>CE.bag.add(q.id,v)));return [r.some(Boolean),CE.bag.count()]}),[false,0]);
await p.evaluate(()=>localStorage.setItem('cellexpress-bag',JSON.stringify([{id:'iphone-18-pro',v:'glacier+512-gb+brand-new',qty:1,note:''}])));await go('cart.html');is('a changed bag cannot be ordered',await p.evaluate(()=>[CE.bag.lines()[0].ok,CE.bag.total(),CE.bag.ready()]),[false,0,false]);await p.evaluate(()=>localStorage.clear());

// iPhone page: in stock first, filter, search, in stock only
await go('shop.html?category=iphone');const list=await p.$$eval('#grid > *',a=>a.filter(x=>x.getClientRects().length).map(x=>x.id==='order-head'?'--':x.dataset.price?'price':'ask')),cut=list.indexOf('--');
is('in stock first, then the heading, then the rest',[cut>0,list.slice(0,cut).every(x=>x==='price'),list.slice(cut+1).every(x=>x==='ask'),list.length-cut-1],[true,true,true,await p.evaluate(()=>CE.D.products.filter(q=>q.category==='iphone'&&!CE.choices(q).length).length)]);
await p.click('input[name=stock]');is('in stock only hides them',[(await cards()).filter(x=>/18 Pro|iPhone 15$/.test(x)),await shown('#order-head')],[[],false]);await p.click('input[name=stock]');
const nav=p.waitForNavigation();await p.click('#order-note a');await nav;is('group',[await t('h1'),await cards()],['Brand New to order',await p.evaluate(()=>[...document.querySelectorAll('#grid .card')].filter(x=>CE.requests(CE.byId[x.dataset.id]).length).sort((a,b)=>a.dataset.newest-b.dataset.newest).map(x=>CE.byId[x.dataset.id].name))]);
is('group starts with the newest',(await cards()).slice(0,2),['iPhone 18 Pro Max','iPhone 18 Pro']);is('group cards',await p.$$eval('#grid .card',a=>a.filter(x=>!x.hidden).filter(x=>x.querySelector('.card-price').textContent!=='Price on request'||x.querySelector('.card-cond').textContent!=='Brand New to order'||!CE.isRequest(CE.byId[x.dataset.id],new URL(x.href).search.slice(3))).length),0);
await p.click('input[name=stock]');is('group and in stock only',(await cards()).length,0);
for(const f of ['shop.html','shop.html?category=iphone']){await go(f);await p.type('input[name=q]','18 pro');is(f+' search 18 pro',(await cards()).slice(0,2),['iPhone 18 Pro Max','iPhone 18 Pro'])}
for(const s of ['low','high']){await go('shop.html?category=iphone');await p.select('select[name=sort]',s);const x=await p.$$eval('#grid .card',a=>a.filter(x=>!x.hidden).map(x=>!!x.dataset.price));is('sort '+s+' puts no price last',x.lastIndexOf(true)<x.indexOf(false)&&x.includes(false),true)}
is('phones without a price say so',await p.$$eval('#grid .card[data-price=""]',a=>a.every(x=>x.querySelector('.card-price').textContent==='Price on request'&&!/Rs|In stock/.test(x.innerText))),true);

// Budget page and the quick amounts on the home page
await go('index.html');const prices=await p.evaluate(()=>CE.D.products.filter(q=>q.category==='iphone').flatMap(q=>CE.choices(q).map(v=>CE.price(q,v)))),only=await p.evaluate(()=>CE.D.products.filter(q=>q.category==='iphone'&&!CE.choices(q).length).map(q=>q.name));
is('home budget part names none',await p.evaluate(o=>[...document.querySelectorAll('a[href*="budget.html"]')].filter(a=>o.some(x=>a.closest('section')?.innerText.includes(x+'\n'))).length,only),0);is('home link',await p.$eval('.order-link a',a=>[a.getAttribute('href'),a.getClientRects().length>0]),['shop.html?category=iphone&condition=to-order',true]);
await p.evaluate(()=>sessionStorage.clear());await go('budget.html#900000');const seen=new Set();for(let i=0;i<30;i++){(await p.$$eval('#phones input',a=>a.map(x=>x.value))).forEach(x=>seen.add(x));const more=await p.evaluate(()=>{const e=document.querySelector('#phones-more:not([hidden])');if(e)e.click();return !!e});if(!more)break}
is('budget page offers phones, none of them a request',[seen.size>0,await p.evaluate(o=>o.filter(k=>CE.D.products.some(q=>CE.requests(q).some(v=>k.includes(q.id)&&k.includes(v)))),[...seen]),only.filter(x=>[...seen].some(k=>k.startsWith(x.toLowerCase().replace(/ /g,'-')+'|')))],[true,[],[]]);console.log(`  budget page: ${seen.size} phones, ${prices.length} phone choices with a price`);

// Compare
await go('compare.html?m=iphone-18-pro,iphone-16,iphone-14');is('compare',await p.evaluate(()=>[0,1,2].map(i=>document.querySelector(`[data-col="${i}"][data-row="price"]`).innerText.replace(/\s+/g,' ').includes('Price on request'))),[true,true,true]);is('compare shows no price for the 18 Pro',await p.$eval('[data-col="0"][data-row="price"]',e=>/Rs/.test(e.innerText)),false);

// Keyboard and 390 wide
await go('product-iphone-14.html');await p.focus('input[name=o2]:checked');await p.keyboard.press('ArrowLeft');is('arrow key',await state(),ask);await p.focus('#wa');sent=[];const w=p.waitForNavigation();await p.keyboard.press('Enter');await w;is('Enter requests',sent.length,1);
await p.setViewport({width:390,height:844});for(const f of ['product-iphone-18-pro.html','shop.html?category=iphone','shop.html?category=iphone&condition=to-order','compare.html?m=iphone-18-pro,iphone-14','index.html']){await go(f);is(f+' fits 390',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)}await go('product-iphone-18-pro.html');is('request button is easy to tap',await p.$eval('#wa',e=>e.getBoundingClientRect().height>=44),true);await p.setViewport({width:1280,height:900});

}
// Stock arrives and stock runs out: the same build with a changed stock list
if(part==='stock'){const TMP=path.join(ROOT,'tmp/request-test');fs.rmSync(TMP,{recursive:true,force:true});
try{
 for(const f of ['src','build.mjs','tools/catalog.mjs'])fs.cpSync(path.join(ROOT,f),path.join(TMP,f),{recursive:true});
 const file=path.join(TMP,'src/data/products.json'),stock=JSON.parse(fs.readFileSync(file,'utf8')),q=structuredClone(catalog().products.find(x=>x.id==='iphone-18-pro'));
 delete q.requests;for(const [o,id] of [[0,'glacier'],[1,'512-gb'],[2,'brand-new']])q.options[o].values=q.options[o].values.filter(v=>v.id===id);q.variants={'glacier+512-gb+brand-new':{price:450000}};stock.products.splice(1,0,q); // a new model arrives
 const has=stock.products.find(x=>x.id==='iphone-16'),gone=Object.keys(has.variants).find(v=>v.startsWith('black+256-gb+brand-new'));has.variants[gone].out=true; // the last one is sold
 fs.writeFileSync(file,JSON.stringify(stock));execFileSync(process.execPath,['build.mjs'],{cwd:TMP,stdio:'pipe'});base=pathToFileURL(TMP+'/site/').href;
 await go('product-iphone-18-pro.html');is('arrived: a normal phone',[await t('#price'),await t('#koko'),await t('#price-label'),await t('#stock'),await shown('#add'),await shown('#request-note'),await t('#wa')],['Rs 450,000','Rs 171,000 x 3','Cash price','In stock',true,false,'Order on WhatsApp']);
 await p.click('#add');is('arrived: goes in the bag',await p.evaluate(()=>[CE.bag.count(),CE.bag.total()]),[1,450000]);await p.evaluate(()=>localStorage.clear());await pick('o0','burgundy');is('arrived: the other colours stay requests',await state(),ask);
 await go('shop.html?category=iphone&condition=Brand%20New');is('arrived: under Brand New',(await cards()).includes('iPhone 18 Pro'),true);
 await go('product-iphone-16.html?v='+gone);is('sold out: can be requested',await state(),ask);await go('shop.html?category=iphone&condition=Brand%20New');is('sold out: not under Brand New',(await cards()).includes('iPhone 16'),false);
 // One line switches a model off
 const rf=path.join(TMP,'src/data/request.json'),s=fs.readFileSync(rf,'utf8');fs.writeFileSync(rf,s.replace('"model":"iPhone 15","on":true','"model":"iPhone 15","on":false'));execFileSync(process.execPath,['build.mjs'],{cwd:TMP,stdio:'pipe'});await go('shop.html?category=iphone');is('one line switches a model off',[(await cards()).includes('iPhone 15'),(await cards()).includes('iPhone 17')],[false,true]);
}finally{fs.rmSync(TMP,{recursive:true,force:true})}}
is('no page errors, no network',errs,[]);console.log(`request ${part}: ${n-fails}/${n} passed`);await b.close();process.exitCode=fails?1:0;
