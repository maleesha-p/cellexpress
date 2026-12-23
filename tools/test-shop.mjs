// node tools/test-shop.mjs <browse|cart|checkout>  real clicks and keys over file://
// WhatsApp links are caught and answered with a blank page here. Nothing is sent.
import {pathToFileURL} from 'node:url';import {launch,ROOT} from './lib.mjs';
const part=process.argv[2],base=pathToFileURL(ROOT+'/site/').href,b=await launch();let n=0,fails=0;const errs=[];
const p=await b.newPage();await p.setViewport({width:1280,height:900});p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>['error','warn'].includes(m.type())&&errs.push(m.text()));
let sent=[];await p.setRequestInterception(true);p.on('request',r=>{const u=r.url();if(u.startsWith('https://wa.me/')){sent.push(u);return r.respond({status:200,contentType:'text/html',body:'<title>caught</title>'})}if(/^https?:/.test(u))errs.push('network '+u);r.continue()});
const msg=()=>sent.length?decodeURIComponent(sent.at(-1).split('?text=')[1]):'',order=async f=>{sent=[];await nav(f);return msg()};
const is=(name,got,want)=>{n++;const g=JSON.stringify(got),w=JSON.stringify(want);if(g!==w){fails++;console.log(`FAIL ${name}: got ${g}, want ${w}`)}};
const go=u=>p.goto(base+u),t=s=>p.$eval(s,e=>e.textContent.trim()),shown=s=>p.$eval(s,e=>e.getClientRects().length>0),val=s=>p.$eval(s,e=>e.value);
const pick=(name,v)=>p.evaluate((a,b)=>document.querySelector(`input[name="${a}"][value="${b}"]`).closest('label').click(),name,v);
const file=()=>p.url().split('/').pop().split('?')[0];const nav=async f=>{const w=p.waitForNavigation();await f();await w};
const fresh=async a=>{await go('warranty.html');await p.evaluate(x=>{sessionStorage.clear();x?localStorage.setItem('cellexpress-bag',x):localStorage.clear()},a&&(typeof a==='string'?a:JSON.stringify(a)))};
const cards=()=>p.$$eval('#grid .card',c=>c.filter(x=>x.getClientRects().length).map(x=>x.querySelector('.card-name').textContent.trim()));
const windows=()=>p.evaluate(()=>window.__opened);await p.evaluateOnNewDocument(()=>{window.__opened=0;window.open=()=>{window.__opened++;return null}});

if(part==='browse'){
 await go('shop.html');is('all products',(await cards()).length,22);is('count text',await t('#result-count'),'22 products');
 for(const [c,k] of [['iphone',6],['charging',6],['audio',6],['cases',3],['camera',1]]){await pick('category',c);is('filter '+c,(await cards()).length,k)}
 is('address keeps filter',p.url().includes('category=camera'),true);await pick('category','all');
 const prices=()=>p.$$eval('#grid .card',c=>c.map(x=>+x.dataset.price));
 await p.select('select[name=sort]','low');let a=await prices();is('sort low',a,[...a].sort((x,y)=>x-y));await p.select('select[name=sort]','high');a=await prices();is('sort high',a,[...a].sort((x,y)=>y-x));
 await p.select('select[name=sort]','name');const nm=await cards();is('sort name',nm,[...nm].sort((x,y)=>x.localeCompare(y)));await p.select('select[name=sort]','featured');is('sort shop order',(await cards())[0],'iPhone 18 Pro');
 await p.type('input[name=q]','wiwu');is('search',await cards(),['Wiwu Power Bank 10000mAh','Wiwu iPad Cover']);await p.type('input[name=q]','zzz');is('no result',await shown('#none'),true);await p.click('#clear');is('clear',(await cards()).length,22);
 await p.click('input[name=stock]');is('in stock only keeps items with a choice in stock',(await cards()).length,22);
 await go('shop.html?category=audio');is('category link',(await cards()).length,6);is('title follows',await t('h1'),'Audio');
 // phone choices
 await go('product-iphone-18-pro.html');is('start price',await t('#price'),'Rs 450,000');await pick('o1','1tb');is('1 TB price',await t('#price'),'Rs 550,000');is('cash',await t('#cash'),'Rs 539,000');is('monthly',await t('#monthly'),'Rs 45,834');
 const tint=()=>p.$eval('.stage',e=>e.style.getPropertyValue('--stage')),t0=await tint();await pick('o0','silver');is('finish name',await t('#o0-name'),'Silver');is('stage tint changes',await tint()!==t0,true);
 await p.waitForFunction(()=>document.querySelector('#shot').currentSrc.includes('_silver_'),{timeout:5000}).catch(()=>{});is('picture follows finish',(await p.$eval('#shot',i=>i.currentSrc)).includes('_silver_pair'),true);
 await p.click('.views button[data-view=detail]');await p.waitForFunction(()=>document.querySelector('#shot').currentSrc.includes('_detail'),{timeout:5000}).catch(()=>{});is('close view',(await p.$eval('#shot',i=>i.currentSrc)).includes('silver_detail'),true);
 is('address keeps choice',p.url().endsWith('?v=silver+1tb'),true);await go('product-iphone-18-pro.html?v=silver+1tb');is('shared link restores',[await t('#price'),await t('#o0-name')],['Rs 550,000','Silver']);await go('product-iphone-18-pro.html?v=nope');is('bad link falls back',await t('#price'),'Rs 450,000');
 await go('product-iphone-18-pro-max.html');await pick('o0','silver');await pick('o1','2tb');is('sample out of stock',[await t('#stock'),await p.$eval('#add',e=>e.disabled)],['Out of stock',true]);
 await go('product-wiwu-ipad-cover.html');for(const [v,m] of [['ipad-10-2-10-5','Rs 4,500'],['ipad-10-9-2022','Rs 3,500'],['ipad-air-10-9-11-2024','Rs 5,500'],['ipad-pro-11-2024','Rs 3,500'],['ipad-air-12-9','Rs 3,500']]){await pick('o0',v);is('cover '+v,await t('#price'),m)}
 // out of stock shop item
 await fresh();await go('product-anker-soundcore-r50i-nc.html');is('R50i black',[await t('#price'),await t('#stock')],['Rs 8,000','In stock']);await pick('o0','white');is('R50i white',[await t('#stock'),await p.$eval('#add',e=>e.disabled),await t('#wa')],['Out of stock',true,'Ask on WhatsApp']);await p.click('#add').catch(()=>{});is('white not added',await t('#bag-count'),'');
 is('stock question',await order(()=>p.click('#wa')),'Hello CellExpress, when will Anker Soundcore R50i NC (White) be back in stock?');
 await go('product-iphone-17.html');is('single order',await order(()=>p.click('#wa')),'Hello CellExpress, I would like to order:\n\niPhone 17\nFinish: Lavender\nStorage: 256 GB\n1 x Rs 300,000 = Rs 300,000\n\nPreview website: prices are samples, to be confirmed by the shop.');is('one WhatsApp address, same tab',[sent.length,sent[0].startsWith('https://wa.me/94766462523?text='),await windows()],[1,true,0]);await p.goBack();is('back to the product',file(),'product-iphone-17.html');
 await go('product-mossily-camera-lens.html');sent=[];await p.click('#wa');is('model needed before WhatsApp',[sent.length,await shown('#note-error')],[0,true]);await p.type('#note','iPhone 16 & 16+ #1');is('model in message',(await order(()=>p.click('#wa'))).includes('For: iPhone 16 & 16+ #1'),true);
 // contact details and sample labels
 for(const f of ['index.html','store.html']){await go(f);is(f+' contact links',await p.$$eval('main a[href]',a=>['tel:+94703893033','https://wa.me/94766462523','mailto:cellexpress.lk@gmail.com','https://www.google.com/maps/place/CellExpress/'].map(x=>a.some(e=>e.href.startsWith(x)))),[true,true,true,true]);is(f+' both numbers',await p.evaluate(()=>['070 389 3033','076 646 2523','71B, 743 New Kandy Rd','9:00 AM to 7:30 PM'].every(x=>document.querySelector('main').innerText.includes(x))),true)}
 await go('shop.html');is('every price is marked Sample',await p.$$eval('#grid .card',c=>c.filter(x=>!/Sample/.test(x.querySelector('.card-price').textContent)).length),0);is('stock marked too',await p.goto(base+'product-usb-c-c-cable-60w.html').then(()=>p.$eval('.price',e=>e.textContent.includes('Sample price and stock'))),true);
 // compare
 await go('compare.html');await p.select('#m0','iphone-duo');is('compare changes',await p.$eval('[data-col="0"][data-row="Display"]',e=>e.textContent.includes('7.6')),true);await go('compare.html?m=iphone-17e,iphone-duo,iphone-air');is('compare link',[await val('#m0'),await val('#m2')],['iphone-17e','iphone-air']);
 // home finish
 await go('index.html');await pick('hero-finish','burgundy');is('hero finish',[await t('#hero-finish'),await p.$eval('#hero-link',a=>a.getAttribute('href'))],['Burgundy','product-iphone-18-pro.html?v=burgundy+256gb']);
 // keyboard and phone menu
 await go('index.html');await p.keyboard.press('Tab');is('skip link first',await p.evaluate(()=>document.activeElement.getAttribute('href')?.startsWith('#')),true);
 let seen=0,ring=0;for(let i=0;i<25;i++){await p.keyboard.press('Tab');const r=await p.evaluate(()=>{const e=document.activeElement;if(e===document.body)return null;const s=getComputedStyle(e),q=e.closest('label')?getComputedStyle(e.closest('label')):s,k=e.nextElementSibling?getComputedStyle(e.nextElementSibling):s;return [s,q,k].some(x=>(x.outlineStyle!=='none'&&parseFloat(x.outlineWidth)>0)||x.boxShadow!=='none')});if(r!==null){seen++;if(r)ring++}}is('focus always visible',ring,seen);
 await go('product-iphone-17.html');await p.focus('input[name=o0]:checked');await p.keyboard.press('ArrowRight');is('arrow key changes finish',await t('#o0-name'),'Sage');
 await p.setViewport({width:390,height:844});await go('index.html');is('menu closed',await shown('#nav'),false);await p.click('#menu-button');is('menu open',[await shown('#nav'),await p.$eval('#menu-button',e=>e.getAttribute('aria-expanded'))],[true,'true']);await p.keyboard.press('Escape');is('menu Escape',await shown('#nav'),false);
 await p.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);await go('index.html');is('reduced motion',await p.evaluate(()=>document.getAnimations().filter(a=>a.playState==='running').length),0);
}
if(part==='cart'){
 const totals=async()=>[await t('#subtotal'),await t('#total')];
 await fresh();await go('cart.html');is('empty bag',[await shown('#empty'),await shown('#full')],[true,false]);
 await go('product-iphone-18-pro.html');await pick('o0','glacier');await pick('o1','512gb');await p.click('#add');is('added note',await shown('#added'),true);is('count 1',await t('#bag-count'),'1');
 await go('product-anker-soundcore-r50i-nc.html');await p.click('#add');await p.click('#add');is('count 3',await t('#bag-count'),'3');
 await go('product-mossily-camera-lens.html');await p.click('#add');is('model needed',[await shown('#note-error'),await t('#bag-count')],[true,'3']);await p.type('#note','iPhone 16 Pro');await p.click('#add');is('model given',await t('#bag-count'),'4');
 await go('cart.html');is('lines',(await p.$$('.line')).length,3);is('totals',await totals(),['Rs 518,500','Rs 518,500']);is('note shown',(await t('#lines')).includes('For iPhone 16 Pro'),true);
 const btn=async(i,k)=>{await (await (await p.$$('.line'))[i].$$('button'))[k].click()};
 await btn(1,1);is('plus',[await t('#bag-count'),...await totals()],['5','Rs 526,500','Rs 526,500']);await btn(1,0);await btn(1,0);is('minus twice',[await t('#bag-count'),(await totals())[1]],['3','Rs 510,500']);is('minus stops at 1',await p.$eval('.line:nth-child(2) .qty button',e=>e.disabled),true);
 for(let i=0;i<9;i++)await btn(1,1);is('stops at 10',[await p.$eval('.line:nth-child(2) output',e=>e.textContent),await p.$eval('.line:nth-child(2) .qty button:last-child',e=>e.disabled),(await totals())[1]],['10',true,'Rs 582,500']);
 await p.reload();is('kept after reload',(await totals())[1],'Rs 582,500');await btn(1,2);is('remove',[(await p.$$('.line')).length,(await totals())[1]],[2,'Rs 502,500']);await btn(0,2);await btn(0,2);is('remove all',[await shown('#empty'),await t('#bag-count')],[true,'']);
 await go('product-anker-soundcore-r50i-nc.html');for(let i=0;i<11;i++)await p.click('#add');is('add limit',[await t('#bag-count'),(await t('#added')).includes('already has 10')],['10',true]);
 await fresh([{id:'anker-soundcore-r50i-nc',v:'white',qty:1,note:''},{id:'gone',v:'',qty:1,note:''},{id:'wiwu-power-bank-10000mah',v:'',qty:1,note:'',price:1}]);await go('cart.html');is('unavailable lines not charged',await t('#total'),'Rs 6,500');is('checkout locked',await p.$eval('#to-checkout',e=>[e.hasAttribute('href'),e.getAttribute('aria-disabled')]),[false,'true']);await go('checkout.html');is('checkout page locked',[await shown('#blocked'),await shown('#checkout-body')],[true,false]);
 await fresh('{broken');await go('cart.html');is('damaged storage',await shown('#empty'),true);await fresh([{id:'wiwu-power-bank-10000mah',v:'',qty:-5},{id:'aspor-earbuds-a620-anc',qty:9999}]);await go('cart.html');is('silly quantities',await t('#total'),'Rs 51,500');
 await fresh([{id:'mossily-camera-lens',v:'',qty:1,note:'<img src=x onerror=alert(1)>'}]);await go('cart.html');is('typed code shown as text',await p.$$eval('#lines img',a=>a.length),1);
}
if(part==='checkout'){
 const bag=[{id:'iphone-18-pro',v:'glacier+512gb',note:'',qty:1},{id:'anker-soundcore-r50i-nc',v:'black',note:'',qty:2},{id:'mossily-camera-lens',v:'',note:'iPhone 16 Pro',qty:1}],who={name:'Sample Customer',phone:'077 000 0000',address:'1 Sample Road',city:'Colombo'};
 const fill=async(o=who)=>{for(const [k,v] of Object.entries(o))await p.$eval('#'+k,(e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))},v)},send=()=>order(()=>p.click('#place'));
 // missing and wrong fields
 await fresh(bag);await go('checkout.html');is('total',await t('#order-total'),'Rs 518,500');sent=[];await p.click('#place');is('empty form stops',[file(),sent.length,await t('#name-error'),await p.evaluate(()=>document.activeElement.id)],['checkout.html',0,'Enter your name.','name']);
 is('four messages',await p.$$eval('#checkout .field .error',a=>a.filter(x=>x.textContent).length),4);await p.type('#name','Sample Customer');await p.type('#phone','123');await p.type('#address','1 Sample Road');await p.type('#city','Colombo');await p.click('#place');is('phone checked',[sent.length,!!await t('#phone-error'),await t('#city-error')],[0,true,'']);
 is('asks only what is needed',await p.$$eval('#checkout input,#checkout textarea',a=>[...new Set(a.map(x=>x.name))]),['name','phone','method','address','city','notes']);
 // delivery, several items, full message
 await fill();const full='Hello CellExpress, I would like to order:\n\n1. iPhone 18 Pro\nFinish: Glacier\nStorage: 512 GB\n1 x Rs 500,000 = Rs 500,000\n\n2. Anker Soundcore R50i NC\nColour: Black\n2 x Rs 8,000 = Rs 16,000\n\n3. Mossily Camera Lens\nFor: iPhone 16 Pro\n1 x Rs 2,500 = Rs 2,500\n\nTotal: Rs 518,500\nDelivery fee: to be confirmed by the shop\nPreview website: prices are samples, to be confirmed by the shop.\n\nName: Sample Customer\nPhone: 077 000 0000\nDeliver to: 1 Sample Road, Colombo';
 is('delivery message',await send(),full);is('one tap, one address, same tab',[sent.length,sent[0].startsWith('https://wa.me/94766462523?text='),await windows(),p.url().startsWith('https://wa.me/')],[1,true,0,true]);
 // coming back
 await p.goBack();await p.waitForSelector('#again:not([hidden])',{timeout:3000}).catch(()=>{});is('Back keeps bag and form',[file(),await t('#bag-count'),await val('#name'),await val('#city'),await shown('#again')],['checkout.html','4','Sample Customer','Colombo',true]);is('never says ordered',await p.evaluate(()=>/order (is |was |has been )?(placed|received|confirmed)|thank you/i.test(document.body.innerText)),false);
 is('same message ready',[await val('#wa-text'),await p.$eval('#wa-again',a=>decodeURIComponent(a.href.split('?text=')[1])),await p.$eval('#again a[href^=tel]',a=>a.getAttribute('href'))],[full,full,'tel:+94703893033']);
 await p.click('#wa-copy');await p.waitForFunction(()=>/cop/i.test(document.querySelector('#wa-copy').textContent)&&document.querySelector('#wa-copy').textContent!=='Copy message',{timeout:3000}).catch(()=>{});is('copy message',await t('#wa-copy'),'Copied');is('open again',await order(()=>p.click('#wa-again')),full);await go('checkout.html');await p.type('#notes','x');is('panel goes when the order changes',await shown('#again'),false);await p.$eval('#notes',e=>{e.value='';e.dispatchEvent(new Event('input',{bubbles:true}))});is('and returns when it matches',await shown('#again'),true);
 await p.click('#wa-empty');is('empty bag',[await t('#bag-count'),await shown('#blocked'),await shown('#checkout-body')],['',true,false]);
 // one item, pickup
 await fresh([bag[1]]);await go('checkout.html');await pick('method','pickup');is('pickup hides address',[await shown('#address-fields'),await t('#get-value'),await shown('#fee-note')],[false,'No delivery fee',false]);await fill({name:who.name,phone:'+94 77 000 0000',notes:'After 5 PM'});
 is('pickup message',await send(),'Hello CellExpress, I would like to order:\n\n1. Anker Soundcore R50i NC\nColour: Black\n2 x Rs 8,000 = Rs 16,000\n\nTotal: Rs 16,000\nPreview website: prices are samples, to be confirmed by the shop.\n\nName: Sample Customer\nPhone: +94 77 000 0000\nStore pickup\nNote: After 5 PM');
 // letters and signs
 const odd={name:'නිමාලි "Nim" O\'Neil',phone:'0770000000',address:'#12/3 A&B Rd + 50% <b>',city:'கொழும்பு',notes:'එකයි & දෙකයි\nline two? = #3 😀'};await fresh([bag[0]]);await go('checkout.html');await fill(odd);const m=await send();for(const x of [`Name: ${odd.name}\n`,`Deliver to: ${odd.address}, ${odd.city}\n`,`Note: ${odd.notes}`])is('kept '+x.slice(0,12),m.includes(x),true);is('address has one query',[sent[0].split('?').length,sent[0].includes('#'),/[+&]/.test(sent[0].split('?text=')[1])],[2,false,false]);
 await p.goBack();await p.waitForSelector('#again:not([hidden])',{timeout:3000}).catch(()=>{});await fill({notes:'broken \ud83d'});is('half a character does not break the link',(await send()).includes('Note: broken'),true);
 // out of stock
 await fresh([{...bag[1],v:'white'}]);await go('checkout.html');is('out of stock cannot be ordered',[await shown('#blocked'),await shown('#checkout-body')],[true,false]);
 // very full bags
 await go('shop.html');const all=await p.evaluate(()=>CE.D.products.flatMap(q=>{let c=[[]];for(const o of q.options)c=c.flatMap(x=>o.values.map(v=>[...x,v.id]));return c.map(v=>({id:q.id,v:v.join('+'),qty:10,note:q.ask?'අයිෆෝන් 16 Pro':''}))}).filter(l=>!CE.isOut(CE.byId[l.id],l.v)));
 for(const size of [22,all.length]){await fresh(all.slice(0,size));await go('checkout.html');const lines=await p.evaluate(()=>CE.bag.lines().length),total=await t('#order-total');await fill({...who,notes:'ගෙදරට ගේන්න'});const x=await send(),short=sent[0].length<=8000;is(`bag of ${lines} lines`,[short,x.includes('Total: '+total),x.includes('Name: Sample Customer'),x.endsWith('ගෙදරට ගේන්න')],[true,true,true,true]);console.log(`  ${lines} lines: address of ${sent[0].length} characters${/and \d+ more/.test(x)?', list shortened':''}`);if(/more items/.test(x)){await p.goBack();await p.waitForSelector('#again:not([hidden])',{timeout:3000}).catch(()=>{});is('copy has the full list',(await val('#wa-text')).includes(`${lines}. `),true)}}
}
is('no page errors',[...new Set(errs)],[]);await b.close();console.log(`${part}: ${n-fails} of ${n} checks passed`);process.exitCode=fails?1:0;
