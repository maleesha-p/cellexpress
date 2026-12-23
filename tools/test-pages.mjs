// node tools/test-pages.mjs <390|768|1440>  every page over file://: errors, links, pictures, overflow, names, contrast
import fs from 'node:fs';import {pathToFileURL,fileURLToPath} from 'node:url';import {launch,ROOT} from './lib.mjs';
const w=+process.argv[2],site=ROOT+'/site/',base=pathToFileURL(site).href,b=await launch();const bad=[];
const pages=fs.readdirSync(site).filter(f=>f.endsWith('.html'));const ids={};for(const f of pages)ids[f]=new Set([...fs.readFileSync(site+f,'utf8').matchAll(/ id="([^"]+)"/g)].map(m=>m[1]));let links=0,pics=0,outside=new Set();
const queue=[...pages];await Promise.all([0,1].map(async()=>{const c=await b.createBrowserContext(),p=await c.newPage();await p.setViewport({width:w,height:900});let cur='';
 p.on('console',m=>['error','warn'].includes(m.type())&&bad.push([cur,'console',m.text()]));p.on('pageerror',e=>bad.push([cur,'pageerror',e.message]));p.on('requestfailed',r=>bad.push([cur,'failed',r.url(),r.failure()?.errorText]));p.on('request',r=>/^https?:/.test(r.url())&&bad.push([cur,'network',r.url()]));
 let f;while(f=queue.shift()){cur=f;await p.goto(base+f);
 const r=await p.evaluate(async()=>{const o={bad:[]};for(let y=0;y<document.body.scrollHeight;y+=700){scrollTo(0,y);await new Promise(r=>setTimeout(r,25))}
  const t=Date.now(),vis=()=>[...document.images].filter(i=>i.getClientRects().length);while(vis().some(i=>!(i.complete&&i.naturalWidth))&&Date.now()-t<3000)await new Promise(r=>setTimeout(r,40));
  vis().filter(i=>!i.naturalWidth).forEach(i=>o.bad.push('picture '+i.src));o.pics=vis().length;vis().filter(i=>!i.hasAttribute('alt')).forEach(i=>o.bad.push('no alt '+i.src));
  if(document.documentElement.scrollWidth>innerWidth)o.bad.push('overflow '+document.documentElement.scrollWidth);
  if(document.querySelectorAll('h1').length<1||!document.title||!document.querySelector('meta[name=description]')?.content||!document.documentElement.lang)o.bad.push('seo basics');
  const dup=[...document.querySelectorAll('[id]')].map(x=>x.id);if(new Set(dup).size<dup.length)o.bad.push('duplicate id');
  document.querySelectorAll('input:not([type=hidden]),select,textarea').forEach(i=>{if(!i.labels?.length&&!i.ariaLabel&&!i.getAttribute('aria-labelledby'))o.bad.push('no label '+(i.name||i.id))});
  document.querySelectorAll('a,button').forEach(i=>{if(!(i.textContent.trim()||i.ariaLabel||i.querySelector('img[alt]:not([alt=""])')))o.bad.push('no name '+i.outerHTML.slice(0,90))});
  const cv=new OffscreenCanvas(1,1).getContext('2d',{willReadFrequently:true}),rgb=c=>{cv.clearRect(0,0,1,1);cv.fillStyle=c;cv.fillRect(0,0,1,1);return [...cv.getImageData(0,0,1,1).data]},L=c=>{const a=c.slice(0,3).map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*a[0]+.7152*a[1]+.0722*a[2]};
  const tw=document.createTreeWalker(document.body,4);o.min=99;for(let n;n=tw.nextNode();){const e=n.parentElement;if(!n.data.trim()||!e.getClientRects().length||e.closest('.sr,script,style,:disabled,[aria-disabled=true]'))continue;const s=getComputedStyle(e);let g=e,bg=[255,255,255];for(;g;g=g.parentElement){const c=rgb(getComputedStyle(g).backgroundColor);if(c[3]===255){bg=c;break}}
   const a=L(rgb(s.color)),d=L(bg),k=(Math.max(a,d)+.05)/(Math.min(a,d)+.05),big=parseFloat(s.fontSize)>=24;o.min=Math.min(o.min,k);if(k<(big?3:4.5))o.bad.push('contrast '+k.toFixed(2)+' '+n.data.trim().slice(0,40))}
  o.links=[...document.querySelectorAll('a[href]')].map(a=>a.href);return o});
 pics+=r.pics;r.bad.forEach(x=>bad.push([f,x]));for(const l of r.links){if(/^https?:/.test(l)){outside.add(l);continue}links++;const u=new URL(l),file=fileURLToPath(u.origin==='null'?'file://'+u.pathname:u);if(!fs.existsSync(file)||fs.statSync(file).isDirectory()){bad.push([f,'dead link',l]);continue}const h=u.hash.slice(1);if(h&&!ids[file.split(/[\\/]/).pop()]?.has(h))bad.push([f,'dead anchor',l])}}}));
await b.close();console.log(`${w}px: ${pages.length} pages, ${links} links, ${pics} pictures, ${bad.length} problems`);if(w===1440)console.log('outside links',[...outside]);for(const x of [...new Set(bad.map(String))].slice(0,25))console.log(' ',x);process.exitCode=bad.length?1:0;
