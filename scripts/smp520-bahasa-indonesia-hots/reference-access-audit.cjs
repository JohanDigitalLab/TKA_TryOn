'use strict';
// Audit terisolasi: hanya menulis artefak referensi baru, tidak menjalankan integrator/build.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = __dirname;
const evidence = path.join(root, 'reference-evidence-final');
const hash = b => crypto.createHash('sha256').update(b).digest('hex');
const rel = p => path.relative(root, p).replaceAll('\\', '/');
const inputs = fs.readdirSync(root).filter(n => /^(references[1-4].*|audit[1-4].*|part[1-4]-audit|final-review[1-4].*|web3-access)\.json$/.test(n));
const urls = new Map();
const local = [];
function walk(v, file, pointer = '') {
  if (typeof v === 'string' && /^https?:\/\/\S+$/.test(v)) {
    try { const u = new URL(v).href; if (!urls.has(u)) urls.set(u, []); urls.get(u).push({file, pointer}); } catch {}
  } else if (Array.isArray(v)) v.forEach((x,i) => walk(x,file,pointer+'/'+i));
  else if (v && typeof v === 'object') for (const [k,x] of Object.entries(v)) walk(x,file,pointer+'/'+k);
}
const protectedPaths = fs.readdirSync(root).filter(n => fs.statSync(path.join(root,n)).isFile() && !/^reference-(access|review)/.test(n)).map(n => path.join(root,n));
protectedPaths.push(path.resolve(root,'../../AGENTS.md'), path.resolve(root,'../../docs/materi-topik.csv'));
for (const dir of [path.resolve(root,'../..'),path.resolve(root,'../../public/downloads')]) if(fs.existsSync(dir)) for(const n of fs.readdirSync(dir)) if(/\.xlsx$/.test(n)) protectedPaths.push(path.join(dir,n));
const before = Object.fromEntries(protectedPaths.map(p => [rel(p),hash(fs.readFileSync(p))]));
for (const n of inputs) {
 const bytes = fs.readFileSync(path.join(root,n)); const data = JSON.parse(bytes);
 local.push({file:n,sha256:hash(bytes),bytes:bytes.length,read_mode:'Seluruh berkas diparsing; klaim referensi dan batas audit ditelaah, bukan audit ulang seluruh soal.'});
 walk(data,n);
}
function text(html) {
 return html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,'').replace(/<[^>]*>/g,' ').replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(+n)).replace(/&#x([a-f\d]+);/gi,(_,n)=>String.fromCodePoint(parseInt(n,16))).replace(/&nbsp;/g,' ').replace(/&/g,'&').replace(/"/g,'"').replace(/&[a-z]+;/gi,' ').replace(/\s+/g,' ').trim();
}
(async () => {
 fs.mkdirSync(evidence,{recursive:true});
 const started = new Date().toISOString(); const results=[];
 await Promise.all([...urls].map(async ([url,provenance],i) => {
  const id = String(i+1).padStart(2,'0'); const start = new Date().toISOString();
  const r={id,url,provenance,requested_at:start,method:'Node fetch GET, redirect follow, timeout 45 detik; tanpa bypass TLS',http_status:null,success:false,examples_read:false};
  try {
   const response=await fetch(url,{signal:AbortSignal.timeout(45000),redirect:'follow'});
   r.http_status=response.status; r.status_text=response.statusText;r.final_url=response.url;r.redirected=response.redirected;r.headers=Object.fromEntries(response.headers);r.success=response.ok;
   const body=Buffer.from(await response.arrayBuffer());
   const ext=(r.headers['content-type']||'').includes('json')?'json':'html';
   const raw=path.join(evidence,id+'-body.'+ext);fs.writeFileSync(raw,body,{flag:'wx'});
   r.body={artifact:rel(raw),bytes:body.length,sha256:hash(body)};
   let html=body.toString('utf8');
   try {const j=JSON.parse(html);if(j.content?.rendered){html=j.content.rendered;r.post_id=j.id;r.title=text(j.title?.rendered||'');}}catch{}
   const readable=text(html); const file=path.join(evidence,id+'-text.txt');fs.writeFileSync(file,readable+'\n',{flag:'wx'});
   r.extracted_text={artifact:rel(file),sha256:hash(fs.readFileSync(file)),characters:readable.length};
   r.candidate_passages=[];
   if(response.ok) for(const needle of ['Manakah pernyataan yang merupakan fakta','Si gadis kecil adalah','Seorang pengamat nutrisi','Mengapa segumpal tanah liat','Si anak laki-laki telah','Waktu dekomposisi popok']) {const at=readable.indexOf(needle);if(at>=0)r.candidate_passages.push({needle,offset:at,text:readable.slice(Math.max(0,at-100),at+2000)});}
  } catch(e) {r.error={name:e.name,message:e.message,cause:e.cause?String(e.cause):null};}
  r.completed_at=new Date().toISOString();const meta=path.join(evidence,id+'-request.json');fs.writeFileSync(meta,JSON.stringify(r,null,2)+'\n',{flag:'wx'});r.request_artifact=rel(meta);r.request_sha256=hash(fs.readFileSync(meta));results.push(r);
 }));
 results.sort((a,b)=>a.id.localeCompare(b.id));
 const integrity=Object.entries(before).map(([file,sha256])=>({file,before_sha256:sha256,after_sha256:hash(fs.readFileSync(path.resolve(root,file))),unchanged:sha256===hash(fs.readFileSync(path.resolve(root,file)))}));
 const out={audit_date:'2026-12-01',started_at:started,completed_at:new Date().toISOString(),scope:'Audit akses referensi SMP520 saja; build utama terpisah.',local_inputs:local,results,integrity,limitations:['Akses baru tidak membuktikan akses sebelum penulisan historis.','Gambar dan sumber primer yang ditautkan belum diunduh/dibaca.','examples_read tetap false sampai pembacaan isi aktual oleh reviewer.'],operational_failures:['Satu perintah inventaris awal gagal karena quoting cmd.exe (> was unexpected at this time); bukan kegagalan jaringan.']};
 fs.writeFileSync(path.join(evidence,'access-run.json'),JSON.stringify(out,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({urls:results.map(r=>({id:r.id,url:r.url,status:r.http_status,error:r.error,passages:r.candidate_passages})),integrity_unchanged:integrity.every(x=>x.unchanged)},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
