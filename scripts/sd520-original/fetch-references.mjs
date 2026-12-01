import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const dir=path.join(path.dirname(fileURLToPath(import.meta.url)),'reference-evidence');
fs.mkdirSync(dir,{recursive:true});
const pages=[['fractions','https://www.mathsisfun.com/fractions.html','fraction|numerator|denominator'],['percentage','https://www.mathsisfun.com/percentage.html','100|percent'],['gcf','https://www.mathsisfun.com/greatest-common-factor.html','factor|common'],['geometry','https://www.mathsisfun.com/area.html','rectangle|area|square'],['units','https://www.mathsisfun.com/measure/metric-system.html','meter|litre|gram'],['time','https://www.mathsisfun.com/measure/metric-system.html','minute|hour|second'],['data','https://www.mathsisfun.com/mean.html','add|divide|mean']];
const records=[];
for(const [id,url,pattern] of pages){
 const res=await fetch(url,{signal:AbortSignal.timeout(60000)}); const html=await res.text();
 fs.writeFileSync(path.join(dir,id+'.html'),html);
 const text=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,' ').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,' ').replace(/<[^>]+>/g,' ').replace(/&nbsp;|&#160;/g,' ').replace(/&[a-z]+;/gi,' ').replace(/\s+/g,' ').trim();
 fs.writeFileSync(path.join(dir,id+'.txt'),text);
 const title=(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)||[])[1]||'';
 const snippets=[...text.matchAll(new RegExp('.{0,100}(?:'+pattern+').{0,300}','gi'))].slice(0,8).map(m=>m[0]);
 records.push({id,url,final_url:res.url,status:res.status,title,fetched_at:new Date().toISOString(),text_path:'reference-evidence/'+id+'.txt',html_path:'reference-evidence/'+id+'.html',snippets,usage:'Dibaca pascapenulisan group1..4.json untuk memeriksa konsep; bukan sumber salinan soal. Tidak membuktikan seluruh jawaban telah ditelaah guru.'});
 console.log(JSON.stringify(records.at(-1),null,2));
 if(!res.ok||!title||!snippets.length) throw Error('Referensi tidak valid '+url);
}
fs.writeFileSync(path.join(dir,'manifest.json'),JSON.stringify(records,null,2));
