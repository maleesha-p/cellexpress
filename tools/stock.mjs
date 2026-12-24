// Reads the shop's private lists from the folder above this repository. Used by import-stock.mjs and check-catalog.mjs.
import fs from 'node:fs';import path from 'node:path';
export const HOME=path.resolve(import.meta.dirname,'../..'),FILES=['cellexpress-pos-phones.csv','cellexpress-pos-accessories.csv','cellexpress-names.json','cellexpress-pos-tempered-glass.csv'];
export const need=()=>{const no=FILES.filter(f=>!fs.existsSync(path.join(HOME,f)));if(no.length){console.error('This needs the shop\'s private files in the folder above the website: '+no.join(', ')+'. They are not part of this repository.');process.exit(2)}};
export const names=()=>JSON.parse(fs.readFileSync(path.join(HOME,FILES[2]),'utf8'));
export const csv=f=>{const t=fs.readFileSync(path.join(HOME,f),'utf8').replace(/^\uFEFF/,''),out=[];let row=[],c='',q=false;for(let i=0;i<t.length;i++){const h=t[i];if(q){if(h==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=h}else if(h==='"')q=true;else if(h===','){row.push(c);c=''}else if(h==='\n'){row.push(c.replace(/\r$/,''));out.push(row);row=[];c=''}else c+=h}if(c||row.length){row.push(c);out.push(row)}
 const [head,...body]=out;return body.filter(r=>r.some(Boolean)).map(r=>Object.fromEntries(head.map((k,i)=>[k.trim(),(r[i]||'').trim()])))};
