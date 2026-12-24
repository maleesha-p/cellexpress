// node tools/test-box.mjs [width] [folder for pictures]  the box choice of used phones: product, bag, checkout, order text, budget
// WhatsApp links are caught here. Nothing is sent.
import fs from 'node:fs';import {pathToFileURL} from 'node:url';import {launch,ROOT} from './lib.mjs';
const W=+process.argv[2]||390,pics=process.argv[3],base=pathToFileURL(ROOT+'/site/').href,b=await launch(),p=await b.newPage();let n=0,fails=0,sent=[];const errs=[];
await p.setViewport({width:W,height:W<600?800:900});p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>['error','warn'].includes(m.type())&&errs.push(m.text()));
await p.setRequestInterception(true);p.on('request',r=>{const u=r.url();if(u.startsWith('https://wa.me/')){sent.push(u);return r.respond({status:200,contentType:'text/html',body:'<title>caught</title>'})}if(/^https?:/.test(u))errs.push('network '+u);r.continue()});
const is=(name,got,want)=>{n++;const g=JSON.stringify(got),w=JSON.stringify(want);if(g!==w){fails++;console.log(`FAIL ${name}: got ${g}, want ${w}`)}};
const go=u=>p.goto(base+u),t=s=>p.$eval(s,e=>e.textContent.replace(/\s+/g,' ').trim()),shown=s=>p.$$eval(s,a=>a.some(e=>e.getClientRects().length>0));
const pick=(name,v)=>p.evaluate((a,b)=>document.querySelector(`input[name="${a}"][value="${b}"]`).click(),name,v);
const order=async f=>{sent=[];const w=p.waitForNavigation();await f();await w;return decodeURIComponent(sent.at(-1).split('?text=')[1])};
const fits=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('.picks.box span')].every(e=>e.scrollWidth<=e.clientWidth+1||!e.clientWidth));
const shot=async(name,s)=>{if(!pics)return;fs.mkdirSync(pics,{recursive:true});await p.$eval(s,e=>e.scrollIntoView({block:'center'}));await new Promise(r=>setTimeout(r,700));await p.screenshot({path:`${pics}/${name}-${W}.png`})};
const buy=async()=>[await t('#price'),await t('#koko')],state=async()=>[await shown('#box-pick'),await shown('#box-fixed'),await shown('#box-own')];
const FEE=await go('index.html').then(()=>p.evaluate(()=>CE.D.config.fullSetBoxPrice)),rs=x=>'Rs '+x.toLocaleString('en-US');is('fee',FEE,1500);

// A normal used phone
const PRO='iphone-15-pro',BLACK='black-titanium+128-gb+used+ask-the-shop';
await go(`product-${PRO}.html?v=${BLACK}`);is('starts at device only',[...await buy(),await t('#box-name'),...await state()],['Rs 228,000','Rs 86,640 x 3','Device only',true,false,false]);is('price on the choice',await t('#box-pick label:last-child'),'Full set box + Rs 1,500');
is('no old wording',await p.$eval('#options',e=>/ask the shop/i.test(e.innerText)),false);is('fits',await fits(),true);
await pick('box','full');is('full set box',[...await buy(),await t('#box-name')],['Rs 229,500','Rs 87,210 x 3','Full set box']);is('address keeps it',p.url().endsWith('&box=full'),true);await shot('1-product-full-set-box','#box-pick');
await p.reload();is('kept after reload',await buy(),['Rs 229,500','Rs 87,210 x 3']);
let m=await order(()=>p.click('#wa'));is('WhatsApp from the product',m,'Hello CellExpress, I would like to order:\n\niPhone 15 Pro\nColour: Black Titanium\nStorage: 128 GB\nCondition: Used\nBox: Full set box (Rs 1,500, in the price below)\n1 x Rs 229,500 = Rs 229,500');
await go(`product-${PRO}.html?v=${BLACK}`);await p.focus('input[name=box]:checked');await p.keyboard.press('ArrowRight');is('arrow key picks the box',[await t('#price'),await p.evaluate(()=>document.activeElement.value)],['Rs 229,500','full']);await new Promise(r=>setTimeout(r,60));is('read out',(await t('#live')).includes('Full set box. Rs 229,500'),true);is('focus ring',await p.evaluate(()=>getComputedStyle(document.activeElement.nextElementSibling).outlineStyle),'solid');
await pick('o0','white-titanium');is('colour change keeps the box',await t('#price'),'Rs 214,500');
await pick('o0','blue-titanium');is('box included: fixed, no extra',[...await buy(),await t('#box-fixed'),...await state()],['Rs 208,000','Rs 79,040 x 3','Box: Full set box, included',false,true,false]);is('no box in the address',p.url().includes('box='),false);is('note leaves the box out',(await t('#changed')).includes('Box:'),false);await shot('2-product-box-included','#box-fixed');
for(const [id,v,price,text] of [['iphone-17-pro-max','','Rs 375,000','Box: Full set box, included'],['iphone-14','midnight+128-gb+used+full-set-with-box','Rs 130,000','Box: Full set box, included'],['iphone-16','pink+128-gb+used+box-with-the-same-imei','Rs 192,000','Box: Box with the same IMEI, included']]){await go(`product-${id}.html?v=${v}&box=full`);is(id+' included',[await t('#price'),await t('#box-fixed'),...await state()],[price,text,false,true,false])}
m=await order(()=>p.click('#wa'));is('included in the order',m.includes('Condition: Used\nBox: Box with the same IMEI, included\n1 x Rs 192,000'),true);
// iPhone 16, both conditions; the focus is never lost
await go('product-iphone-16.html?box=full');await pick('o2','brand-new');is('Brand New as before',[await t('#price'),await t('#o3-name'),...await state()],['Rs 270,000','Ask the shop',false,false,true]);
await p.focus('input[name=o3]:checked');await p.keyboard.press('ArrowLeft');is('own Box row leads to Used, focus kept',[await t('#price'),...await state(),await p.evaluate(()=>document.activeElement.value)],['Rs 192,000',false,true,false,'used']);
await pick('o2','brand-new');await pick('o2','used');is('and back',[await t('#price'),...await state()],['Rs 192,000',false,true,false]);
// Everything else
for(const id of ['iphone-air','anker-r50i-nc','silicone-case']){await go(`product-${id}.html?box=full`);is(id+' has no box',await p.$$eval('#box-pick,#box-fixed,#box-own',a=>a.length),0);await p.click('#add')}is('no box saved',(await p.evaluate(()=>localStorage.getItem('cellexpress-bag'))).includes('box'),false);
// Every phone choice, both ways, against the list
const all=await p.evaluate(()=>CE.D.products.filter(q=>q.category==='iphone').flatMap(q=>Object.entries(q.variants).map(([v,x])=>[q.id,v,x.price,!!x.from])));let normal=0;
for(const [id,v,price,from] of all){const can=/\+used(\+ask-the-shop)?$/.test(v);await go(`product-${id}.html?v=${v}`);const a=await t('#price'),s=await shown('#box-pick');if(can){normal++;await pick('box','full')}is(`${id} ${v}`,[a,s,await t('#price')],[(from?'From ':'')+rs(price),can,(from?'From ':'')+rs(price+(can?FEE:0))])}
is('phones with the choice',[all.length,normal],[59,53]);
// Cards and search stay at the device only price
await go('shop.html?category=iphone');is('cards',await p.$$eval('#grid .card[data-category=iphone]',a=>a.filter(x=>CE.choices(CE.byId[x.dataset.id]).length?!x.querySelector('.card-price').textContent.endsWith(CE.money(Math.min(...Object.values(CE.byId[x.dataset.id].variants).map(v=>v.price)))):x.querySelector('.card-price').textContent!=='Price on request').length),0);

// Bag: one phone, both ways, on two lines
const fresh=x=>p.evaluate(x=>{localStorage.clear();sessionStorage.clear();if(x)localStorage.setItem('cellexpress-bag',JSON.stringify(x))},x);
await fresh();await go(`product-${PRO}.html?v=${BLACK}`);await p.click('#add');await pick('box','full');await p.click('#add');await p.click('#add');await go('cart.html');
const lines=()=>p.$$eval('.line',a=>a.map(x=>[x.querySelector('.line-text p').textContent,x.querySelector('output').textContent,x.querySelector('.line-price').textContent]));
is('two lines',await lines(),[['Black Titanium, 128 GB, Device only','1','Rs 228,000'],['Black Titanium, 128 GB, Full set box','2','Rs 459,000']]);is('total',await t('#total'),'Rs 687,000');is('bag fits',await fits(),true);await shot('3-bag-both-ways','#lines');
await p.click('.line:nth-child(2) .qty button');is('minus',await t('#total'),'Rs 457,500');is('link back',await p.$$eval('.line h2 a',a=>a.map(x=>x.href.includes('&box=full'))),[false,true]);await p.reload();is('kept',(await lines()).length,2);
await go('checkout.html');is('checkout',[await p.$$eval('#order-lines small',a=>a.map(x=>x.textContent)),await t('#order-total')],[['Black Titanium, 128 GB, Device only','Black Titanium, 128 GB, Full set box'],'Rs 457,500']);await shot('4-checkout','.summary');
for(const [k,v] of [['name','Sample Customer'],['phone','0770000000'],['address','1 Sample Road'],['city','Colombo']])await p.type('#'+k,v);m=await order(()=>p.click('#place'));
is('order text',m.split('\n\nTotal')[0],'Hello CellExpress, I would like to order:\n\n1. iPhone 15 Pro\nColour: Black Titanium\nStorage: 128 GB\nCondition: Used\nBox: Device only\n1 x Rs 228,000 = Rs 228,000\n\n2. iPhone 15 Pro\nColour: Black Titanium\nStorage: 128 GB\nCondition: Used\nBox: Full set box (Rs 1,500, in the price below)\n1 x Rs 229,500 = Rs 229,500');is('order total',m.includes('Total: Rs 457,500\n'),true);
await go('cart.html');await p.evaluate(()=>document.querySelectorAll('.line .text-button')[0].click());is('remove takes the right one',await lines(),[['Black Titanium, 128 GB, Full set box','1','Rs 229,500']]);
// Bags saved before, and bags someone changed
await fresh([{id:PRO,v:BLACK,note:'',qty:1},{id:'iphone-13',v:'pink+128-gb+used',qty:1},{id:'iphone-17-pro-max',v:'cosmic-orange+256-gb+used+full-set-with-box',qty:1},{id:'iphone-16',v:'black+256-gb+brand-new+ask-the-shop',qty:1}]);await go('cart.html');is('old bag',[(await lines()).map(x=>x[0]),await t('#total')],[['Black Titanium, 128 GB, Device only','Pink, 128 GB, Device only','Cosmic Orange, 256 GB, Full set box included','Black, 256 GB, Box: ask the shop'],rs(228000+104000+375000+270000)]);
await go(`product-${PRO}.html?v=${BLACK}`);await p.click('#add');await go('cart.html');is('joins the old line',[(await lines()).length,(await lines())[0][1]],[4,'2']);
await fresh([{id:'iphone-air',v:'cloud-white+256-gb+brand-new',qty:1,box:true},{id:'iphone-17-pro-max',v:'cosmic-orange+256-gb+used+full-set-with-box',qty:1,box:true},{id:'anker-r50i-nc',v:'',qty:1,box:true},{id:'iphone-13',v:'pink+128-gb+used',qty:1,box:'x'}]);await go('cart.html');is('no charge where there is no choice',await t('#total'),rs(305000+375000+8500+104000));
// A very full bag stays one link that fits
await p.evaluate(()=>localStorage.setItem('cellexpress-bag',JSON.stringify(CE.D.products.filter(q=>q.category==='iphone').flatMap(q=>CE.choices(q).map(v=>({id:q.id,v,qty:1,box:true}))))));await go('checkout.html');await p.evaluate(()=>{for(const [k,v] of [['name','Sample'],['phone','0770000000'],['address','1 Road'],['city','Colombo']])document.querySelector('#'+k).value=v});m=await order(()=>p.click('#place'));is('full bag',[sent[0].length<=8000,m.includes('Full set box'),m.includes('Total: From '+rs(all.reduce((a,x)=>a+x[2],0)+normal*FEE))],[true,true,true]);

// Budget page
await go('index.html');await fresh();const set=async()=>[await t('#set-total'),await t('#left-label'),await t('#set-left')],key=v=>`${PRO}|${v}`,budget=async x=>{await go('store.html');await go('budget.html#'+x);await p.waitForSelector('#phones input')};
await budget(230000);is('no choice before a phone',[await shown('#set-box'),await shown('#set-box-fixed')],[false,false]);is('phones at the device only price',await p.$eval(`input[value="${key(BLACK)}"]`,e=>e.closest('label').querySelector('.pick-price').textContent),'Rs 228,000');
await pick('phone',key(BLACK));is('phone picked',[await shown('#set-box'),await t('#set-box-name'),await shown('#set-box-over'),...await set()],[true,'Device only',false,'Rs 228,000','Left from your budget','Rs 2,000']);
await pick('set-box','full');is('box in the total',[await t('#set-box-name'),...await set(),(await t('#set-list li')).includes('Full set box')],['Full set box','Rs 229,500','Left from your budget','Rs 500',true]);is('names the phone',await t('#set-box legend'),'Box for iPhone 15 Pro: Full set box');is('budget fits',await fits(),true);await shot('5-budget','#set-box');
await p.reload();is('budget kept after reload',[await t('#set-total'),await p.$eval('#set-box input[value=full]',e=>e.checked)],['Rs 229,500',true]);
await p.click('#set-add');await go('cart.html');is('set in the bag',await lines(),[['Black Titanium, 128 GB, Full set box','1','Rs 229,500']]);
await go('budget.html');await p.waitForSelector('#phones input');await p.click('#set-add');is('not added twice',await t('#set-done p'),'1 item already in your bag.');
await pick('set-box','device');await p.click('#set-add');is('device only is another item',(await t('#set-done p')).startsWith('1 item added to your bag.'),true);
await pick('set-box','full');await pick('phone',key('white-titanium+128-gb+used+ask-the-shop'));is('another phone starts at device only',[await t('#set-total'),await t('#set-box-name')],['Rs 213,000','Device only']);
await pick('phone',key('blue-titanium+128-gb+used+full-set-with-box'));is('included on the budget page',[await shown('#set-box'),await t('#set-box-fixed'),await t('#set-total')],[false,'Box for iPhone 15 Pro: Full set box, included','Rs 208,000']);
await fresh();await budget(228500);await pick('phone',key(BLACK));is('says how much over before it is picked',[await shown('#set-box-over'),await t('#set-box-over')],[true,'Rs 1,000 over']);await pick('set-box','full');is('over budget is shown',await set(),['Rs 229,500','Over your budget','Rs 1,000']);await shot('6-budget-over','#set-box');
await p.focus('#set-box input:checked');await p.keyboard.press('ArrowLeft');is('budget by keyboard',[await t('#set-total'),await p.evaluate(()=>document.activeElement.value)],['Rs 228,000','device']);
await budget(300000);await pick('phone','iphone-16|black+256-gb+brand-new+ask-the-shop');is('Brand New has none',[await shown('#set-box'),await shown('#set-box-fixed'),await t('#set-total')],[false,false,'Rs 270,000']);
is('no page errors',[...new Set(errs)],[]);await b.close();console.log(`box at ${W}: ${n-fails} of ${n} checks passed`);process.exitCode=fails?1:0;
