// node tools/test-shop.mjs <browse|cart|checkout>  real clicks and keys over file://
import {pathToFileURL} from 'node:url';import {launch,ROOT} from './lib.mjs';
const part=process.argv[2],base=pathToFileURL(ROOT+'/site/').href,b=await launch();let n=0,fails=0;const errs=[];
const p=await b.newPage();await p.setViewport({width:1280,height:900});p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>['error','warn'].includes(m.type())&&errs.push(m.text()));p.on('request',r=>/^https?:/.test(r.url())&&errs.push('network '+r.url()));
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
 await p.click('#wa');is('stock question',(await val('#chat-text')).includes('back in stock'),true);await p.keyboard.press('Escape');is('Escape closes message',await shown('#chat'),false);
 await go('product-iphone-17.html');await p.click('#wa');is('WhatsApp text',(await val('#chat-text')).includes('iPhone 17 (Lavender, 256 GB): Rs 300,000 (sample price)'),true);is('no window opened',await windows(),0);is('page unchanged',file(),'product-iphone-17.html');
 is('no WhatsApp link anywhere',await p.evaluate(()=>document.documentElement.outerHTML.includes('wa.me')),false);await go('store.html');await p.click('main [data-chat]');is('store button shows text',await shown('#chat'),true);is('store opens nothing',await windows(),0);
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
 const bag=[{id:'iphone-18-pro',v:'glacier+512gb',note:'',qty:1},{id:'anker-soundcore-r50i-nc',v:'black',note:'',qty:2}],who={first:'Sample',last:'Customer',email:'sample@example.com',phone:'077 000 0000',address:'1 Sample Road',city:'Colombo'};
 const fill=async(o=who)=>{for(const [k,v] of Object.entries(o)){await p.$eval('#'+k,e=>{e.value=''});await p.type('#'+k,v)}};
 await fresh(bag);await go('checkout.html');is('total',await t('#order-total'),'Rs 516,000');await p.click('#place');is('empty form stops',[file(),await t('#first-error'),await p.evaluate(()=>document.activeElement.id)],['checkout.html','Enter your first name.','first']);
 is('six messages',await p.$$eval('#checkout .field .error',a=>a.filter(x=>x.textContent).length),6);await fill({...who,email:'nope',phone:'123'});await p.click('#place');is('email and phone checked',[file(),!!await t('#email-error'),!!await t('#phone-error'),await t('#city-error')],['checkout.html',true,true,'']);
 const noCard=()=>p.evaluate(()=>[...document.querySelectorAll('input')].some(i=>/card|cvv|cvc|expiry/i.test(i.name+i.id+i.autocomplete)&&i.type!=='radio'));is('no card fields',await noCard(),false);
 await fill();await nav(()=>p.click('#place'));is('demo page',[file(),await t('#pay-total'),(await p.$$('#pay input')).length],['payment-demo.html','Rs 516,000',0]);
 await nav(()=>p.click('#decline'));is('declined',[file(),await shown('#declined'),await t('#bag-count'),await val('#first')],['checkout.html',true,'3','Sample']);
 await nav(()=>p.click('#place'));await nav(()=>p.click('#approve'));is('approved',[file(),await t('#done h1'),await t('#bag-count'),await t('#order-total'),await t('#done-pay')],['confirmation.html','Thank you, Sample.','','Rs 516,000','Card (demo)']);is('says no money',(await t('#done-text')).includes('No money was taken'),true);is('delivery shown',await t('#done-how'),'Delivery to 1 Sample Road, Colombo');
 await go('payment-demo.html');is('paid order cannot be paid again',await shown('#no-order'),true);
 await fresh(bag);await go('checkout.html');await pick('method','pickup');is('pickup hides address',[await shown('#address-fields'),await t('#get-value'),await shown('#fee-note')],[false,'No delivery fee',false]);await pick('payment','whatsapp');is('button text',await t('#place'),'Prepare WhatsApp order');
 const {address,city,...me}=who;await fill(me);await nav(()=>p.click('#place'));const m=await val('#wa-text');is('WhatsApp path',[file(),await t('#done h1'),await t('#bag-count')],['confirmation.html','Your order message is ready.','3']);
 for(const x of ['1 x iPhone 18 Pro (Glacier, 512 GB): Rs 500,000 (sample price)','2 x Anker Soundcore R50i NC (Black): Rs 16,000','Total: Rs 516,000\n','Store pickup'])is('message has '+x.trim(),m.includes(x),true);
 await p.click('#wa-send');is('opens no chat',[await windows(),await shown('#chat')],[0,true]);await p.keyboard.press('Escape');await p.click('#wa-empty');is('empty bag',await t('#bag-count'),'');
 await fresh(bag);await go('checkout.html');await pick('payment','whatsapp');await fill();await nav(()=>p.click('#place'));is('delivery message',[(await val('#wa-text')).includes('delivery fee not included'),(await val('#wa-text')).includes('Deliver to: 1 Sample Road, Colombo')],[true,true]);
 await fresh();for(const f of ['payment-demo.html','confirmation.html']){await go(f);is(f+' without order',await shown('#no-order'),true)}
}
is('no page errors',[...new Set(errs)],[]);await b.close();console.log(`${part}: ${n-fails} of ${n} checks passed`);process.exitCode=fails?1:0;
