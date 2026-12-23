// compares products.json with the imported accessory list it was typed from (web-catalog-from-pos.csv beside this folder, never committed). It checks typing only: the list is a sample, not CellExpress stock; every mismatch is printed
import fs from 'node:fs';const R=import.meta.dirname+'/../';
if(!fs.existsSync(R+'../web-catalog-from-pos.csv')){console.error('This check needs the imported accessory list web-catalog-from-pos.csv in the folder above the website. It is not part of this repository.');process.exit(2)}
const parse=l=>{const o=[];let c='',q=0;for(let i=0;i<l.length;i++){const h=l[i];if(h=='"'){if(q&&l[i+1]=='"'){c+='"';i++}else q=!q}else if(h==','&&!q){o.push(c);c=''}else c+=h}o.push(c);return o};
const rows=fs.readFileSync(R+'../web-catalog-from-pos.csv','utf8').replace(/^\uFEFF/,'').trim().split(/\r?\n/).slice(1).map(parse);
const P=JSON.parse(fs.readFileSync(R+'src/data/products.json')).products.filter(p=>!p.sample);const kept=new Set(rows.filter(r=>r[0]=='include').map(r=>r[2]));let bad=0,seen=new Set();const err=(...a)=>{bad++;console.log('MISMATCH',...a)};
for(const [st,cat,name,brand,variant,price,stock] of rows){
 const p=P.find(p=>p.name==name);
 if(st!='include'){if(p&&(!kept.has(name)||p.price==+price||variant&&p.options.some(o=>o.values.some(v=>v.name==variant))))err('must not be on site',name,variant);continue}
 if(!p){err('missing',name);continue}seen.add(p.id);if(p.brand!=brand)err('brand',name);
 if(p.category!={Charging:'charging',Audio:'audio',Cases:'cases','Camera protection':'camera'}[cat])err('category',name);
 const vals=p.options[0]?.values||[],v=vals.find(v=>v.name==variant);if((v?.price??p.price)!=+price)err('price',name,variant,price);
 for(const part of variant.replace(' (per POS)','').split(' / ').filter(Boolean)){if(p.ask)continue;const full=vals.some(v=>v.name==part||v.name=='iPhone '+part||v.name==variant);if(!full)err('variant',name,part)}
 const out=!!v&&p.outOfStock.includes(v.id);if(out!=(stock=='no'))err('stock',name,variant)}
for(const p of P)if(!seen.has(p.id))err('not in the list',p.name);
console.log(`${rows.filter(r=>r[0]=='include').length} include rows, ${P.length} shop products, ${bad} mismatches`);process.exitCode=bad?1:0;
