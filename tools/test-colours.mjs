// node tools/test-colours.mjs <taps [1/3]|layout 390 [folder for pictures]>  the price under each colour: real clicks over file://
// The thirds of taps and the widths of layout do not depend on each other: run them side by side.
// For every product with colours, from every choice (and with each box): the text under a colour equals the main price after a tap on it,
// "also" names what else changes, and a page with plain dots has no difference to tell. layout: nothing cut, uneven or too small to tap at that width.
import fs from 'node:fs';import {pathToFileURL} from 'node:url';import {launch,ROOT} from './lib.mjs';
const [part,arg='',pics]=process.argv.slice(2);if(!['taps','layout'].includes(part)||part==='layout'&&!+arg){console.error('Say which part: taps, or layout and a width');process.exit(2)}
const [nth,of]=(part==='taps'&&arg||'1/1').split('/').map(Number),base=pathToFileURL(ROOT+'/site/').href,b=await launch();let n=0,fails=0;const errs=[];
const is=(name,got,want)=>{n++;const g=JSON.stringify(got),w=JSON.stringify(want);if(g!==w){fails++;console.log(`FAIL ${name}: got ${g}, want ${w}`)}};
const open=async(w,h=900)=>{const p=await b.newPage();await p.setViewport({width:w,height:h});p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>['error','warn'].includes(m.type())&&errs.push(m.text()));await p.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);return p};
if(part==='taps'){const p=await open(1280);await p.goto(base+'shop.html');
const ids=await p.evaluate(()=>CE.D.products.filter(q=>q.options.some(o=>o.type==='swatch'&&o.values.length>1)).map(q=>q.id)).then(a=>a.filter((x,i)=>i%of===nth-1));let taps=0,starts=0;const priced=[];
for(const id of ids){await p.goto(`${base}product-${id}.html`);
 is(id+' the built page is already as the script draws it',await p.evaluate(async u=>{const get=d=>[...d.querySelectorAll('.swatches .dot')].map(l=>[l.hidden,l.querySelector('.cost').textContent,l.querySelector('.also').textContent]).concat(d.querySelector('.swatches').className,d.querySelector('#used-note')?.hidden??null);return JSON.stringify(get(new DOMParser().parseFromString(u,'text/html')))===JSON.stringify(get(document))},fs.readFileSync(`${ROOT}/site/product-${id}.html`,'utf8')),true);
 const r=await p.evaluate(()=>{const q=CE.byId[document.body.dataset.product],f=document.querySelector('#options'),set=f.querySelector('.swatches'),k=q.options.findIndex(o=>o.type==='swatch'),$=s=>document.querySelector(s),bad=[];let taps=0,starts=0,tiles=0;
  const fire=()=>f.dispatchEvent(new Event('change',{bubbles:true}));
  const start=(v,box)=>{v.split('+').forEach((x,i)=>{f['o'+i].value=x});if(f.box)f.box.value=box;fire()};
  for(const v of [...CE.choices(q),...CE.requests(q)])for(const box of f.box?['device','full']:['device']){start(v,box);starts++;
   const on=set.classList.contains('priced');if(on)tiles++;const main=$('#price').textContent;
   const rows=[...set.querySelectorAll('.dot')].filter(l=>l.getClientRects().length).map(l=>({l,id:l.querySelector('input').value,cost:l.querySelector('.cost').textContent,also:l.querySelector('.also').textContent,see:l.querySelector('.cost').getClientRects().length>0}));
   const used=new Set();
   for(const x of rows){start(v,box);const note=!!$('#used-note')&&!$('#used-note').hidden;x.l.querySelector('input').checked?x.l.querySelector('input').dispatchEvent(new Event('change',{bubbles:true})):x.l.click();taps++;
    const price=$('#price').textContent,msg=$('#changed').hidden?'':$('#changed').textContent.replace('Changed to match: ','').replace(/(, brought to order)?\.$/,'').split(', ').map(y=>y.replace(/^[^:]+: /,'')).join(', ');
    if($('#cond')?.textContent==='Used'&&!$('#cond').hidden)used.add(price);
    if(on?(x.cost!==price||x.also!==msg||!x.see):(price!==main||msg||x.cost||x.see))bad.push([v,box,x.id,x.cost,x.also,price,msg]);x.note=note}
   start(v,box);const isUsed=CE.condition(q,CE.resolve(q,v.split('+')))==='Used',want=isUsed&&used.size>1;if(rows[0].note!==want)bad.push([v,box,'note',want]);
   if(set.innerText.match(/bought|market/i))bad.push('internal words')}
  return {bad:bad.slice(0,5),taps,starts,tiles}});
 is(id+' every colour from every choice',r.bad,[]);taps+=r.taps;starts+=r.starts;if(r.tiles)priced.push(id)}
console.log(`  ${ids.length} products with colours, ${starts} starting choices, ${taps} taps. Prices under the colours on ${priced.length}: ${priced.join(', ')}`);

// The shop's own example, in full
const rows=x=>x.$$eval('.swatches .dot',a=>a.filter(l=>l.getClientRects().length).map(l=>['.nm','.cost','.also'].map(s=>l.querySelector(s).textContent).join('|')));
await p.goto(base+'product-iphone-12-pro.html');is('iPhone 12 Pro',await rows(p),['Pacific Blue|Rs 93,000|','Graphite|Rs 108,000|','Silver|From Rs 115,000|256 GB','Gold|Rs 106,000|256 GB']);
await p.click('.dot:has([value=silver])');is('after Silver',[await rows(p),await p.$eval('#changed',e=>[e.textContent,e.previousElementSibling.className.includes('swatches')])],[['Pacific Blue|Rs 93,000|128 GB','Graphite|Rs 108,000|','Silver|From Rs 115,000|','Gold|Rs 106,000|'],['Changed to match: Storage: 256 GB.',true]]);}

if(part==='layout'){const w=+arg,x=await open(w,w<600?800:900);await x.goto(base+'shop.html');const priced=await x.evaluate(()=>CE.D.products.filter(q=>CE.colours(q,CE.first(q).split('+'),false)).map(q=>q.id));console.log(`  ${priced.length} pages with prices under the colours`);for(const id of [...priced,'iphone-18-pro']){await x.goto(`${base}product-${id}.html`);
  const look=()=>x.evaluate(()=>{const d=[...document.querySelectorAll('.swatches .dot')].filter(l=>l.getClientRects().length),bad=[];if(document.documentElement.scrollWidth>innerWidth)bad.push('page overflow');const row={};
   for(const l of d){const r=l.getBoundingClientRect();if(r.width<44||r.height<44)bad.push('small '+l.innerText);(row[Math.round(r.top)]??=[]).push(Math.round(r.height)+'x'+Math.round(r.width));for(const s of l.querySelectorAll('.nm,.cost,.also')){if(!l.closest('.priced')||!s.getClientRects().length)continue;const t=document.createRange();t.selectNodeContents(s);const q=t.getBoundingClientRect();if(q.right>r.right-4||q.bottom>r.bottom-4||q.left<r.left)bad.push('cut '+s.textContent);if(s.className==='cost'&&q.height>24)bad.push('price on two lines '+s.textContent)}}
   for(const a of Object.values(row))if(new Set(a).size>1)bad.push('uneven '+a);return bad});
  is(`${id} ${w} layout`,await look(),[]);
  if(pics&&['iphone-12-pro','iphone-13','iphone-14','iphone-18-pro','silicone-case'].includes(id)){fs.mkdirSync(pics,{recursive:true});const snap=async f=>{await x.$eval('.swatches',e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-(innerWidth<600?230:420)));await new Promise(r=>setTimeout(r,500));await x.screenshot({path:`${pics}/${f}-${w}.png`})};await snap(id);if(id==='iphone-12-pro'){await x.click('.dot:has([value=silver])');is(`${id} ${w} after Silver`,await look(),[]);await x.mouse.move(0,0);await snap(id+'-silver')}}}}
is('page errors',errs,[]);await b.close();console.log(`${n-fails} of ${n} checks passed`);process.exit(fails?1:0);
