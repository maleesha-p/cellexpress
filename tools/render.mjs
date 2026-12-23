// node tools/render.mjs [filter] [outDir]  -> renders every finish to WebP
import fs from 'node:fs';import {serve,launch,ROOT} from './lib.mjs';
const all=JSON.parse(fs.readFileSync(ROOT+'/src/data/products.json')).products;const [,,filter='',out=ROOT+'/src/assets/img',max='999']=process.argv;fs.mkdirSync(out,{recursive:true});
const {s,url}=await serve();const b=await launch(['--ignore-gpu-blocklist','--enable-gpu']);const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()=='error'&&console.log(m.text()));
await p.goto(url+'/tools/render/index.html');await p.waitForFunction('window.ready',{timeout:20000});console.log(await p.evaluate('gpu()'));let n=0,t=Date.now();
const jobs=[];for(const p of all){const o=p.options.find(o=>o.pic);for(const c of o?o.values:[{id:'default'}])for(const v of [...(p.category=='iphone'?['pair','detail']:['pair']),...(p.id=='iphone-17-pro-max'?['hero']:[])])jobs.push([p.id+'_'+c.id+'_'+v,{...p.art,...c.art,whiteFace:p.art.white?.includes(c.id)},c.hex||p.art.tone,v])}
for(const [name,o,hex,v] of jobs){if(!new RegExp(filter).test(name)||n>=+max)continue;const S=v=='hero'?1800:1200;
 const d=await p.evaluate((...a)=>render(...a),o.kind,o,hex,v,S,S);fs.writeFileSync(`${out}/${name}.webp`,Buffer.from(d.split(',')[1],'base64'));const sm=await p.evaluate(async(d,w)=>{const i=new Image();i.src=d;await i.decode();const c=document.createElement('canvas');c.width=c.height=w;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(i,0,0,w,w);return c.toDataURL('image/webp',.84)},d,v=='hero'?900:600);fs.writeFileSync(`${out}/${name}-s.webp`,Buffer.from(sm.split(',')[1],'base64'));n++}
console.log(n,'images',((Date.now()-t)/1000).toFixed(1)+'s');await b.close();s.close();
