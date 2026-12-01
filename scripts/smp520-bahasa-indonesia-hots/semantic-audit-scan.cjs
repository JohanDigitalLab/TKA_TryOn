'use strict';
// Audit read-only terhadap sumber; hanya menulis artefak semantic-audit-*.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),XLSX=require('xlsx');
const dir=__dirname,root=path.resolve(dir,'../..');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const inputs=[],smp=[];
for(let g=1;g<=4;g++) {const file=`scripts/smp520-bahasa-indonesia-hots/final-review${g}.json`,bytes=fs.readFileSync(path.join(root,file)),data=JSON.parse(bytes);inputs.push({file,sha256:hash(bytes),questions:data.questions.length}); for(const [i,q] of data.questions.entries())smp.push({id:`SMP-${smp.length+1}`,file,item:i+1,...q});}
const file='public/downloads/bank-soal-sd-bahasa-indonesia-520-20261130.xlsx',bytes=fs.readFileSync(path.join(root,file)),book=XLSX.read(bytes,{type:'buffer'});
inputs.push({file,sha256:hash(bytes),role:'comparison_only'});
const sd=XLSX.utils.sheet_to_json(book.Sheets.SOAL).map((q,i)=>({id:q.question_code,file,sheet:'SOAL',row:i+2,...q,options:q.pilihan_jawaban,kunci:q.kunci_jawaban}));
const stop=new Set('yang dan di ke dari pada untuk dengan itu ini dalam adalah sebagai oleh atau karena tetapi tidak hanya setiap semua lebih sudah belum akan dapat harus juga tersebut satu dua sebuah para saat setelah sebelum maka agar ialah'.split(' '));
function tokens(s){return new Set(String(s).normalize('NFKC').toLowerCase().replace(/\d+/g,' angka ').replace(/[^\p{L}\s]/gu,' ').split(/\s+/).filter(w=>w.length>2&&!stop.has(w)));}
function jac(a,b){let n=0;for(const t of a)if(b.has(t))n++;return n/(a.size+b.size-n)||0;}
const all=[...smp,...sd],sets=all.map(q=>tokens(q.stimulus)),tasks=all.map(q=>tokens(q.pertanyaan)),candidates=[],nearest=new Map();
let internal=0,cross=0;
for(let a=0;a<smp.length;a++)for(let b=a+1;b<all.length;b++){
 const comparison=b>=smp.length;if(!comparison&&all[a].topic===all[b].topic)continue;
 if(comparison)cross++;else internal++;
 const stimulus=jac(sets[a],sets[b]),task=jac(tasks[a],tasks[b]);
 if(!comparison){const key=[all[a].topic,all[b].topic].sort().join('|');if(!nearest.has(key)||nearest.get(key).stimulus_score<stimulus)nearest.set(key,{scope:'SMP_LINTASTOPIK',stimulus_score:stimulus,task_score:task,a:all[a],b:all[b]});}
 if(stimulus>=0.28 || (stimulus>=0.20&&task>=0.55))candidates.push({id:`C${candidates.length+1}`,scope:comparison?'SMP_SD':'SMP_LINTASTOPIK',stimulus_score:stimulus,task_score:task,a:all[a],b:all[b]});
}
const result={created_at:new Date().toISOString(),inputs,counts:{smp:smp.length,sd:sd.length,internal_pairs:internal,comparison_pairs:cross,candidates:candidates.length},method:{normalization:'NFKC, lowercase, angka dimask, token huruf >2, stopword dasar',metric:'Jaccard stimulus dan pertanyaan; tanpa pembahasan/boilerplate audit',threshold:'stimulus >=0.28 OR (stimulus >=0.20 AND pertanyaan >=0.55)',scope:'Seluruh pasangan SMP berbeda topik serta seluruh SMP–SD; SD hanya comparison; bukan bukti kelengkapan deteksi parafrasa'},candidates};
for(const c of [...nearest.values()].sort((a,b)=>b.stimulus_score-a.stimulus_score).slice(0,12))if(!candidates.some(x=>x.a.id===c.a.id&&x.b.id===c.b.id))candidates.push({id:`C${candidates.length+1}`,selection:'12 pasangan topik terdekat sebagai pengaman',...c});
result.counts.candidates=candidates.length;
result.method.safeguard='12 pasangan terdekat dari pasangan topik berbeda, ditelaah meskipun di bawah ambang';
fs.writeFileSync(path.join(dir,'semantic-audit-candidates.json'),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result.counts));
if(process.argv.includes('--sources'))for(let g=1;g<=4;g++){const data=JSON.parse(fs.readFileSync(path.join(dir,`final-review${g}.json`)));console.log(JSON.stringify(data));}
if(process.argv.includes('--candidates'))for(const c of candidates)console.log(JSON.stringify(c));
