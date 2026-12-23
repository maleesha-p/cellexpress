import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import puppeteer from 'puppeteer-core';
export const ROOT=path.resolve(import.meta.dirname,'..');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json'};
export const serve=(dir=ROOT)=>new Promise(r=>{const s=http.createServer((q,a)=>{const f=path.join(dir,decodeURIComponent(new URL(q.url,'http://x').pathname));if(!f.startsWith(dir)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){a.writeHead(404).end();return}a.writeHead(200,{'content-type':types[path.extname(f)]||'text/plain'});fs.createReadStream(f).pipe(a)}).listen(0,'127.0.0.1',()=>r({s,url:`http://127.0.0.1:${s.address().port}`}))});
export const launch=(args=[])=>puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args});
