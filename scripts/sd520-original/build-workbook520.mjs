import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import XLSX from 'xlsx';
const dir=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(dir,'../..');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const read=p=>JSON.parse(fs.readFileSync(path.join(dir,p),'utf8'));
const sources=[1,2,3,4].map(n=>({file:`group${n}.json`,sha256:sha(fs.readFileSync(path.join(dir,`group${n}.json`)))}));
const questions=sources.flatMap(s=>read(s.file));
const audit=read('audit-content.json');
const semantic=read('semantic-review-decisions.json');
assert.deepEqual(audit.sources,sources.map(s=>({...s,count:read(s.file).length})).map(({file,sha256,count})=>({file,count,sha256})));
assert.equal(audit.items.length,520);
for(const [i,item] of audit.items.entries()){assert.equal(item.question_code,`AI-20261130-SD-${1081+i}`);assert.deepEqual(item.source_question,questions[i]);assert.deepEqual(item.verified_answers,questions[i].answers);}
const refs=read('reference-evidence/manifest.json');
const csv=XLSX.read(fs.readFileSync(path.join(root,'docs/materi-topik.csv')),{type:'buffer',raw:true});
const table=XLSX.utils.sheet_to_json(csv.Sheets[csv.SheetNames[0]],{header:1});
const header=table[0].map(x=>String(x).replace(/^\uFEFF/,''));
const topics=table.slice(1,14).map(r=>({theme:r[header.indexOf('Tema')],topic:r[header.indexOf('Topik')]}));
assert.equal(topics.length,13);
const reviewNotes={fractions:'Dibaca: 1/4 + 1/4 = 2/4 = 1/2; penyebut tidak dijumlahkan; pecahan senilai menyatakan nilai sama.',percentage:'Dibaca: persen berarti per 100; 25% dari 80 = 20; 50% = 0,5 = 1/2.',gcf:'Dibaca: faktor bersama terbesar 12 dan 30 adalah 6; 12/30 disederhanakan menjadi 2/5.',geometry:'Dibaca: luas persegi panjang 5 × 3 = 15; luas segitiga 1/2 × 20 × 12 = 120.',units:'Dibaca: kilo berarti seribu; 1 m³ = 1.000 liter; volume memakai satuan kubik.',time:'Dibaca pada halaman sistem metrik yang sama: 1 jam = 60 menit = 3.600 detik; kecepatan jarak per waktu; 1 km/jam = 1/3,6 m/detik.',data:'Dibaca: mean adalah jumlah data dibagi banyak data; 6 + 11 + 7 = 24, lalu 24/3 = 8.'};
const refIds=[['fractions','percentage'],['gcf'],['fractions'],['fractions'],['percentage'],['units'],['time'],['geometry'],['units'],['geometry'],['geometry'],['data'],['data']];
const letters=['A','B','C','D'];
const rows=questions.map((q,i)=>{
 const ti=topics.findIndex(t=>t.topic===q.topic);assert(ti>=0,'Topik tidak dikenal '+q.topic);
 const category=q.question_type==='PGK_KATEGORI';
 return {question_code:`AI-20261130-SD-${1081+i}`,theme:topics[ti].theme,topic:q.topic,difficulty:q.difficulty,question_type:q.question_type,stimulus:q.stimulus,pilihan_jawaban:q.options.map((v,j)=>`${letters[j]}. ${v}`).join('\n'),pilihan_kategori:category?q.categories.join('\n'):'',kunci_jawaban:category?q.answers.map((a,j)=>`${letters[j]}=${a}`).join(';'):q.answers.join(';'),clue:q.clue,estimate_minutes:{MUDAH:2,SEDANG:3,SULIT:4}[q.difficulty],question_status:'PUBLISHED',source_type:'GENERATED',source_reference:'20261130',usage_right:'ORIGINAL',pertanyaan:q.pertanyaan,pembahasan:q.pembahasan,referensi_url:refIds[ti].map(id=>refs.find(r=>r.id===id).url).join('\n'),media_url:'',kelas:'Kelas 6',strategy:q.strategy,check:q.check};
});
assert.equal(rows.length,520);
const norm=s=>s.normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
assert.equal(new Set(rows.map(r=>r.question_code)).size,520);
assert.equal(new Set(rows.map(r=>norm(r.stimulus+' '+r.pertanyaan))).size,520,'Teks soal duplikat');
for(const [i,q] of questions.entries()){
 assert.equal(q.options.length,4);assert(q.options.every(v=>typeof v==='string'&&v.trim()));assert.equal(new Set(q.options.map(norm)).size,4);
 assert(q.clue.trim().split(/\s+/).length<100);assert(q.clue.trim());
 for(const key of ['stimulus','pertanyaan','pembahasan','strategy','check']) assert(q[key]?.trim(),`${i} ${key}`);
 assert(['MUDAH','SEDANG','SULIT'].includes(q.difficulty));
 assert(['PG_TUNGGAL','PGK_MA','PGK_KATEGORI'].includes(q.question_type));
 if(q.question_type==='PGK_KATEGORI'){assert.equal(q.categories.length,2);assert.equal(new Set(q.categories).size,2);assert.equal(q.answers.length,4);assert(q.answers.every(a=>q.categories.includes(a)));assert.match(rows[i].kunci_jawaban,/^A=.+;B=.+;C=.+;D=.+$/);}
 else {assert.equal(q.categories.length,0);assert.equal(rows[i].pilihan_kategori,'');assert(q.answers.every(a=>letters.includes(a)));assert.equal(new Set(q.answers).size,q.answers.length);assert(q.question_type==='PG_TUNGGAL'?q.answers.length===1:q.answers.length>=2&&q.answers.length<=4);}
 assert.equal(rows[i].pilihan_jawaban.split('\n').length,4);
}
const distribution=[];
for(const t of topics){const qs=questions.filter(q=>q.topic===t.topic);assert.equal(qs.length,40);for(const [difficulty,n] of [['MUDAH',10],['SEDANG',20],['SULIT',10]]){const subset=qs.filter(q=>q.difficulty===difficulty);assert.equal(subset.length,n);const counts=Object.fromEntries(['PG_TUNGGAL','PGK_MA','PGK_KATEGORI'].map((type,j)=>{const count=subset.filter(q=>q.question_type===type).length;assert.equal(count,n*[.6,.2,.2][j]);return[type,count];}));distribution.push({...t,difficulty,total:n,...counts});}}
const masked=rows.map(r=>norm(r.stimulus+' '+r.pertanyaan).replace(/\d+(?:[.,]\d+)*/g,'#').replace(/[^\p{L}\p{N}#]+/gu,' ').trim());
const groups=new Map();masked.forEach((s,i)=>groups.set(s,[...(groups.get(s)||[]),rows[i].question_code]));
const patternGroups=[...groups].filter(([,codes])=>codes.length>1).map(([pattern,codes])=>({pattern,codes}));
const tokens=masked.map(s=>new Set(s.split(' ')));
const candidates=[];
for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){const a=tokens[i],b=tokens[j];let intersection=0;for(const t of a)if(b.has(t))intersection++;const score=intersection/(a.size+b.size-intersection);if(score>=.65)candidates.push({a:rows[i].question_code,b:rows[j].question_code,score:Number(score.toFixed(4)),same_topic:rows[i].topic===rows[j].topic,masked_equal:masked[i]===masked[j],stimulus_a:rows[i].stimulus,question_a:rows[i].pertanyaan,stimulus_b:rows[j].stimulus,question_b:rows[j].pertanyaan});}
fs.writeFileSync(path.join(dir,'semantic-review-candidates.json'),JSON.stringify({method:'NFKC lowercase whitespace, digit masking, token-set Jaccard semua 134940 pasangan; ambang >=0.65',warning:'Kandidat untuk review manusia; bukan keputusan kesamaan semantik otomatis. Tidak menjamin semua duplikat semantik terdeteksi.',patternGroups,candidates:candidates.sort((a,b)=>b.score-a.score)},null,2));
const book=XLSX.utils.book_new();
const matrices={};
function sheet(name,objects){const ws=XLSX.utils.json_to_sheet(objects);ws['!cols']=Object.keys(objects[0]).map(k=>({wch:['stimulus','pertanyaan','pembahasan','pilihan_jawaban','check'].includes(k)?65:25}));XLSX.utils.book_append_sheet(book,ws,name);matrices[name]=XLSX.utils.sheet_to_json(ws,{header:1,defval:'',raw:true});}
sheet('SOAL',rows);
sheet('REFERENSI',refs.map(r=>({id:r.id,url:r.url,status:r.status,title:r.title,fetched_at:r.fetched_at,cuplikan:r.snippets.join('\n'),catatan_baca:reviewNotes[r.id],pemanfaatan:r.usage,html_lokal:r.html_path,text_lokal:r.text_path})));
sheet('PETUNJUK',[
 {bagian:'Status',keterangan:'PUBLISHED sesuai permintaan pengguna, bukan bukti telaah atau persetujuan guru.'},
 {bagian:'Database',keterangan:'Workbook ini tidak otomatis diimpor ke DB; tidak ada perubahan aplikasi atau database.'},
 {bagian:'Sumber',keterangan:`520 soal berasal dari group1 sampai group4 terkoreksi. Audit kini mencatat ${audit.summary.corrected_items} item dengan ${audit.corrections.length} koreksi field kumulatif dan ${audit.summary.changed_keys} perubahan kunci akibat penggantian soal. Riwayat 24 item/27 koreksi awal tersimpan. Referensi memeriksa konsep, bukan sumber salinan.`},
 {bagian:'Audit isi',keterangan:'Seluruh520 item dan2080 opsi tercakup dalam audit-content.json;120 item group1 memakai reasoning item bersama. Bukan pengesahan guru atau bukti kebenaran otomatis.'},
 {bagian:'Semantik',keterangan:'13 kandidat asli disimpan sebagai riwayat. Sembilan pasangan yang diminta diperbaiki dengan penggantian substantif soal kedua; redaksi1099 diselaraskan. Keputusan terdahulu bukan status isi baru. Tidak mengklaim520 strategi unik. Lihat SEMANTIK dan semantic-revision-report.json.'},
 {bagian:'Format',keterangan:'Pilihan A–D satu per baris. Kunci tunggal A; multi A;C; kategori A=Benar;B=Salah;C=Benar;D=Salah sesuai dua label kategori. Kolom kosong disimpan sebagai string kosong.'},
 {bagian:'Validasi',keterangan:'Validasi struktur dan distribusi bukan pembuktian kebenaran matematis setiap soal. strategy/check dipertahankan dari data; bukan hasil eksekusi verifikasi matematika universal.'},
 {bagian:'Review pola',keterangan:`Digit-masked groups: ${patternGroups.length}; kandidat Jaccard >=0.65: ${candidates.length}. Lihat semantic-review-candidates.json; perlu telaah manusia, bukan klaim otomatis semantik.`},
 {bagian:'Referensi gagal awal',keterangan:'Percobaan metric-units.html dan measure/time.html mendapat HTTP 404. Diganti halaman measure/metric-system.html yang berhasil 200 dan memuat satuan serta waktu; dua entri berbagi halaman yang sama.'}
]);
sheet('RINGKASAN',distribution);
sheet('AUDIT',audit.items.map(item=>({question_code:item.question_code,source_file:item.source_file,source_item_number:item.source_item_number,status:item.status,reasoning:item.reasoning,option_reviews:JSON.stringify(item.option_reviews),corrections:JSON.stringify(item.corrections),source_sha256:item.source_sha256})));
sheet('KOREKSI',audit.corrections.map(c=>({...c,before:typeof c.before==='string'?c.before:JSON.stringify(c.before),after:typeof c.after==='string'?c.after:JSON.stringify(c.after)})));
sheet('SEMANTIK',[...semantic.decisions.map(p=>({jenis:'kandidat_asli',a:p.a,b:p.b,decision:p.decision,reason:p.reason,action:p.action})),...semantic.additional_repetitions.map(p=>({jenis:'tambahan',a:p.a,b:p.b,decision:p.decision||'pengulangan_keterampilan',reason:p.reason,action:p.action})),...semantic.topic_reviews.map(t=>({jenis:'topik',a:t.range[0],b:t.range[1],decision:t.topic,reason:t.diversity+' '+t.repetition_warning,action:t.assessment}))]);
const out=path.join(root,'public/downloads/bank-soal-sd-matematika-520-20261130-audited.xlsx');
if(fs.existsSync(out)){
 assert(process.argv.includes('--rebuild-audited'),'Gunakan --rebuild-audited untuk rebuild final audited saja');
 const backup=path.join(dir,'history-before-semantic-revision',path.basename(out));
 if(!fs.existsSync(backup))fs.copyFileSync(out,backup);
}
fs.mkdirSync(path.dirname(out),{recursive:true});
fs.writeFileSync(out,XLSX.write(book,{type:'buffer',bookType:'xlsx',compression:true}));
const bytes=fs.readFileSync(out),back=XLSX.read(bytes,{type:'buffer'});assert.deepEqual(back.SheetNames,book.SheetNames);
let cellCount=0;
for(const name of book.SheetNames){const actual=XLSX.utils.sheet_to_json(back.Sheets[name],{header:1,defval:'',raw:true});assert.deepEqual(actual,matrices[name],`Roundtrip ${name}`);cellCount+=matrices[name].reduce((s,r)=>s+r.length,0);}
const report={created_at:new Date().toISOString(),sources,csv:{file:'docs/materi-topik.csv',sha256:sha(fs.readFileSync(path.join(root,'docs/materi-topik.csv'))),rows:'2–14',theme_header:'Tema'},output:path.relative(root,out).replaceAll('\\','/'),count:rows.length,code_range:[rows[0].question_code,rows.at(-1).question_code],structural_validation:'PASS',distribution,roundtrip:{status:'PASS',sheets:book.SheetNames,cells:cellCount,comparison:'Seluruh nilai sel, tipe nilai, baris, kolom, dan nama sheet sama setelah baca ulang; bukan perbandingan style.'},references:{successful:refs.length,unique_urls:new Set(refs.map(r=>r.url)).size,all_status_200:refs.every(r=>r.status===200),read_notes:reviewNotes,initial_failed_urls:['https://www.mathsisfun.com/metric-units.html','https://www.mathsisfun.com/measure/time.html']},semantic_review:{pattern_groups:patternGroups.length,candidates:candidates.length,file:'semantic-review-candidates.json',claim:'Kandidat untuk review, bukan kesimpulan semantik otomatis'},corrections:[],limits:['Tidak ada telaah guru yang diklaim','Validasi struktur bukan bukti semua kunci benar secara matematis'],bytes:bytes.length,sha256:sha(bytes)};
try{const url='http://localhost:3000/downloads/'+path.basename(out);const response=await fetch(url,{signal:AbortSignal.timeout(120000)});const downloaded=Buffer.from(await response.arrayBuffer());report.http={url,status:response.status,bytes:downloaded.length,sha256:sha(downloaded),byte_identical:bytes.equals(downloaded),server_restarted:false};assert.equal(response.status,200);assert(bytes.equals(downloaded));report.overall='PASS';}catch(e){report.overall='FAIL';report.http_error=String(e);process.exitCode=1;}
report.corrections=audit.corrections;
report.content_audit={summary:audit.summary,source_consistency_items:520,sha256:sha(fs.readFileSync(path.join(dir,'audit-content.json')))};
report.semantic_review.decisions_file='semantic-review-decisions.json';
report.semantic_review.original_pairs=semantic.decisions.length;
report.semantic_review.topic_reviews=semantic.topic_reviews.length;
const baseline=read('audit-baseline.json');
report.old_workbook_unchanged=sha(fs.readFileSync(path.join(root,'public/downloads',baseline.old_workbook.file)))===baseline.old_workbook.sha256;
assert(report.old_workbook_unchanged);
fs.writeFileSync(path.join(dir,'validation-workbook520-final.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));
