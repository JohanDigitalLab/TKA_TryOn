const fs = require('node:fs');
const path = require('node:path');
const dir = __dirname;
const clean = s => s.replace(/<script\b[\s\S]*?<\/script>/gi, '').replace(/<style\b[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g,' ').replace(/&/g,'&').replace(/"/g,'"').replace(/'/g,"'").replace(/\s+/g,' ').trim();
(async () => {
 const url = 'https://badanbahasa.kemendikdasmen.go.id/';
 const r = await fetch(url, {signal:AbortSignal.timeout(60000)}); const html = await r.text();
 const links = [...html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)].map(m=>({url:new URL(m[1],r.url).href,title:clean(m[2])}));
 const relevant = [...new Map(links.filter(x=>/literasi|baca|pendidikan/i.test(x.title+' '+x.url)&&/badanbahasa\.kemendikdasmen\.go\.id/.test(x.url)).map(x=>[x.url,x])).values()];
 fs.writeFileSync(path.join(dir,'reference-group1-article-links.json'),JSON.stringify(relevant,null,2)+'\n');
 console.log(JSON.stringify(relevant,null,2));
 if(process.argv[2]) {
 const target = relevant.find(x=>x.url===process.argv[2]); if(!target) throw Error('URL bukan hasil beranda');
 const ar=await fetch(target.url,{signal:AbortSignal.timeout(60000)}); const ah=await ar.text(); const text=clean(ah);
 fs.writeFileSync(path.join(dir,'reference-group1-article.html'),ah);
 fs.writeFileSync(path.join(dir,'reference-group1-article.txt'),text+'\n');
 const refs=JSON.parse(fs.readFileSync(path.join(dir,'reference-group1.json'),'utf8'));
 refs.push({url:target.url,discovered_from:url,title:target.title,final_url:ar.url,status:ar.status,local_text:'reference-group1-article.txt',local_html:'reference-group1-article.html',excerpt:text.slice(0,1800),fetched_at:new Date().toISOString()});
 fs.writeFileSync(path.join(dir,'reference-group1.json'),JSON.stringify(refs,null,2)+'\n'); console.log('ARTICLE SAVED',ar.status,text.length);
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
