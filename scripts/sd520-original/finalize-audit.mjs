import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url));
const read=f=>JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'));
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const write=(f,v)=>fs.writeFileSync(path.join(dir,f),JSON.stringify(v,null,2)+'\n');
const code=i=>`AI-20261130-SD-${1081+i}`;
const groups=[1,2,3,4].map(n=>read(`group${n}.json`));
assert.deepEqual(groups.map(g=>g.length),[120,120,120,160]);
const questions=groups.flat();
const snapshot='semantic-review-candidates-original.json';
if(!fs.existsSync(path.join(dir,snapshot)))fs.copyFileSync(path.join(dir,'semantic-review-candidates.json'),path.join(dir,snapshot));
const original=read(snapshot);assert.equal(original.candidates.length,13);
const oldPath=path.resolve(dir,'../../public/downloads/bank-soal-sd-matematika-520-20261130.xlsx');
const baselineFile='audit-baseline.json';
if(!fs.existsSync(path.join(dir,baselineFile)))write(baselineFile,{old_workbook:{file:path.basename(oldPath),sha256:hash(fs.readFileSync(oldPath))},candidate_snapshot_sha256:hash(fs.readFileSync(path.join(dir,snapshot)))});
const audits=[1,2,3,4].map(n=>read(`audit-group${n}.json`));
let offset=0;const items=[];const corrections=[];const identity=[];
for(let g=0;g<4;g++){
 const audit=audits[g];assert.equal(audit.items.length,groups[g].length);
 const mapping=new Map();
 for(let j=0;j<audit.items.length;j++){
  const item=audit.items[j],q=groups[g][j],idx=offset+j;
  if(item.global_index!==undefined)assert.equal(item.global_index,idx);
  if(item.source_item_number!==undefined)assert.equal(item.source_item_number,j+1);
  assert.equal(item.question_type,q.question_type);assert.deepEqual(item.verified_answers,q.answers);assert.deepEqual(item.original_answers,q.answers);
  const opts=item.option_review||item.option_reviews;assert.equal(opts.length,4);
  for(let k=0;k<4;k++){assert.equal(opts[k].label||opts[k].option,'ABCD'[k]);assert.equal(opts[k].text,q.options[k],`${code(idx)} option ${k}`);}
  for(const [field,review] of Object.entries(item.field_review||{}))if(Object.hasOwn(review,'value'))assert.deepEqual(review.value,q[field],`${code(idx)} ${field}`);
  for(const c of item.corrections||[])assert.deepEqual(q[c.field],c.after,`${code(idx)} correction ${c.field}`);
  assert(item.reasoning?.length>0);
  mapping.set(item.question_code||item.code,code(idx));
  identity.push({code:code(idx),global_index:idx,source_item_number:j+1,options_match:4,keys_match:true,field_values_checked:Object.keys(item.field_review||{}).length});
 }
 if(g===1){
  const replace=v=>typeof v==='string'?v.replace(/AI-20261130-SD-\d+/g,c=>mapping.get(c)||c):Array.isArray(v)?v.map(replace):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,replace(x)])):v;
  audits[g]=replace(audit);audits[g].index_convention='Indeks global berbasis nol 120..239; group1 1081–1200, group2 1201–1320, group3 1321–1440, group4 1441–1600. Kode 1081 + indeks global; pemetaan diverifikasi dengan 480 teks opsi, kunci, tipe, indeks dan nilai field sumber.';
  audits[g].numbering_repair={previous_range:[1321,1440],correct_range:[1201,1320],verified_items:120,verified_options:480};
  write('audit-group2.json',audits[g]);
 }
 for(let j=0;j<audits[g].items.length;j++){
  const item=audits[g].items[j],idx=offset+j,q=questions[idx];
  const opts=item.option_review||item.option_reviews;
  const normalized=opts.map((o,k)=>({label:'ABCD'[k],text:o.text,verdict:o.verdict??(o.verified?'memenuhi':'tidak_memenuhi'),reasoning:o.reasoning||item.reasoning,reasoning_scope:o.reasoning?'per_option':'item_reasoning_shared; verdict per opsi dipertahankan'}));
  const changes=(item.corrections||[]).map(c=>({question_code:code(idx),...c}));corrections.push(...changes);
  items.push({question_code:code(idx),global_index:idx,source_file:`group${g+1}.json`,source_item_number:j+1,topic:q.topic,status:item.status,reasoning:item.reasoning,option_reviews:normalized,original_answers:item.original_answers,verified_answers:item.verified_answers,corrections:changes,source_sha256:hash(Buffer.from(JSON.stringify(q))),source_question:q,original_audit:item});
 }
 offset+=groups[g].length;
}
assert.equal(items.length,520);assert.equal(items.reduce((s,i)=>s+i.option_reviews.length,0),2080);
const corrected=new Set(corrections.map(c=>c.question_code));assert.equal(corrected.size,24);
const pairNotes=[
 ['sama_keluarga_berbeda_langkah','Mengurutkan pecahan: 1165 penyebut sama perdelapan dan naik; 1176 penyebut campuran 4/5,7/10,3/4 dan turun, perlu penyamaan nilai. Keterampilan urutan berulang, bukan soal identik.'],
 ['sama_rumus_arah_berbeda','1409 menghitung volume 5×4×3=60 dan alas20; 1427 mencari tinggi 480/(12×8)=5 dan alas96. Produk tiga dimensi berulang tetapi variabel tak diketahui berbeda.'],
 ['strategi_sama','1108 P14,Q64,selisih50; 1228 P3/2,Q1,selisih1/2. Keduanya membandingkan ekspresi berkurung dan urutan operasi, bahkan pola kategori S,B,S,B sama. Pecahan menambah beban hitung, bukan strategi baru.'],
 ['berbeda','1108 urutan operasi; 1190 kesetaraan 9/12=15/20=3/4, hasil kali silang180. Kemiripan terutama bahasa kategori, bukan langkah matematika.'],
 ['strategi_inti_berulang','1187 dan1190 sama-sama penyederhanaan/kesetaraan pecahan. 1187 juga menguji ketidaksamaan8/10 dan2/3;1190 menguji miskonsepsi pembilang. Variasi cek tidak menghilangkan repetisi inti.'],
 ['analogi_bukan_identik','1383 persegi panjang8×3 dan6×4 luas24, keliling22/20;1425 balok10×6×4 dan8×5×6 volume240 dan invariansi orientasi. Membandingkan hasil kali sama berulang, tetapi dimensi dan besaran pembanding berbeda.'],
 ['strategi_sama','1229 dan1369 sama-sama L=p×l,K=2(p+l). Pecahan3/4,2/3 memberi1/2 dan17/6, bilangan6,4 memberi24 dan20. Pergantian domain angka bukan strategi berbeda.'],
 ['berbeda_dengan_tumpang_tindih','1369 luas/keliling bangun2D,1409 alas dan volume3D. Mengalikan panjang sama-sama muncul, tetapi target dan dimensi berbeda.'],
 ['pengulangan_kuat','1567 data2,3,3,4,8 menghasilkan mean4,median3,modus3;1583 data2,4,4,6,9 menghasilkan5,4,4. Lima data terurut dan kunci MA A,B,C sama. Distraktor mean harus anggota data menambah pemeriksaan, bukan strategi baru.'],
 ['berbeda','1090 empat operasi48 dan6;1190 pecahan senilai. Bahasa pernyataan/kategori mirip tetapi operasi dan pembuktian berbeda.'],
 ['berbeda_dengan_tumpang_tindih','1229 menghitung luas/keliling persegi panjang pecahan;1409 alas dan volume balok. Perkalian alas beririsan tetapi keliling dan faktor tinggi membedakan tugas.'],
 ['berbeda_arah_rumus','1369 langsung luas/keliling;1427 invers volume mencari tinggi. Sama-sama memakai hasil kali alas, namun pembagian untuk variabel hilang berbeda.'],
 ['konsep_berulang_komposisi_berbeda','1483 satu putaran90° searah jarum jam utara→timur;1497 timur→utara→selatan mengomposisi−90°+180°=90°. Orientasi berulang, komposisi menambah tahap.']
];
const decisions=original.candidates.map((p,i)=>({...p,decision:pairNotes[i][0],reason:pairNotes[i][1],a_full:questions[Number(p.a.split('-').at(-1))-1081],b_full:questions[Number(p.b.split('-').at(-1))-1081],action:'Dipertahankan sebagai variasi latihan; jangan diklaim strategi unik. Hindari memasangkan pengulangan kuat dalam satu tes pendek.'}));
const topicNotes=[
 ['Persediaan, pengelompokan, urutan operasi, estimasi dan model terbalik.','1081,1099,1108','Urutan operasi berulang lintas topik dengan1228;1099 menyisakan catatan redaksi estimasi, bukan salah kunci.'],
 ['Faktor, prima, pembagian kelompok, FPB dan jadwal KPK.','1121,1131,1138,1148,1158','Jadwal pertemuan KPK berulang pada1131/1138/1148/1158; batas waktu dan syarat berbeda bukan empat strategi sepenuhnya baru.'],
 ['Penyederhanaan, garis bilangan, pengurutan, kesetaraan dan miskonsepsi.','1165,1166,1176,1179,1187,1190','1166/1179 mengulang reduksi posisi pecahan;1187/1190 kesetaraan berulang.'],
 ['Penjumlahan bagian, operasi campuran, luas/keliling pecahan dan invers.','1201,1228,1229','1228 mengulang1108;1229 mengulang rumus1369 dengan aritmetika pecahan.'],
 ['Konversi representasi, persen bagian/keseluruhan, perubahan dan pengenceran.','1241,1274','Konversi pecahan-desimal-persen berulang wajar;1274 memerlukan model volume aditif yang kini eksplisit.'],
 ['Konversi panjang/berat/volume, kapasitas, perpindahan dan sisa ruang.','1281,1296,1311,1320','1296/1320 sama keluarga perpindahan air; konteks kapasitas menambah syarat, bukan konsep baru.'],
 ['Durasi, kejar/berpapasan, jeda dan laju rata-rata.','1335,1337,1353,1354,1356','1335/1353 sama strategi total jarak dibagi total waktu untuk dua ruas sama jarak;1356 membedakan laju dan perpindahan.'],
 ['Luas, keliling, komposit, kesamaan luas dan kendala bahan.','1369,1383,1386','Formula persegi panjang berulang dengan1229;komposit dan batas pita memberi variasi tambahan.'],
 ['Volume langsung/invers, kubus satuan, rongga, air dan perpindahan.','1409,1417,1427,1428,1431,1433','1405/1407 volume kubus berulang;1417/1428 pengurangan kubus sudut sama keluarga. Banyak penegasan orientasi bukan strategi baru.'],
 ['Identifikasi sifat, hierarki, jaring, rotasi dan proyeksi.','1451,1464,1477,1478','1451/1464 jaring kubus sama koordinat baris empat dan dua sayap indeks1 dengan label berbeda;strategi lipatan benar-benar berulang.'],
 ['Jenis sudut, sudut jam, arah putar dan komposisi rotasi.','1483,1497','Putaran90° berulang;komposisi menambah tahap tetapi tidak memberi konsep terpisah sepenuhnya.'],
 ['Baca tabel/diagram, jumlah, selisih, tren dan keterbatasan inferensi.','1521,1550,1560','1550/1560 sama inferensi perubahan neto tidak menentukan arus masuk/keluar, walau stok dan tabungan berbeda.'],
 ['Mean, median, modus, frekuensi, data hilang dan pengaruh perubahan.','1567,1577,1583,1595,1597','1567/1583 pengulangan kuat;1577/1597 mengganti nilai terbesar menjaga median/modus dan menaikkan mean.1595 seluruh domain punya8 dan10, opsi hanya8.']
];
const topics=topicNotes.map((n,i)=>({topic:questions[i*40].topic,count:40,range:[code(i*40),code(i*40+39)],diversity:n[0],example_codes:n[1].split(',').map(v=>`AI-20261130-SD-${v}`),repetition_warning:n[2],assessment:'Variasi isi ada, tetapi 40 soal bukan 40 strategi unik; kesulitan belum dikalibrasi empiris.'}));
const additional=[[1451,1464,'Jaring kubus sama tata letak, label dan cakupan opsi berbeda; pengulangan strategi lipatan.'],[1577,1597,'Penggantian nilai terbesar: median dan modus tetap, mean naik; strategi sama.'],[1550,1560,'Perubahan neto tidak menentukan arus masuk/keluar; inferensi sama.'],[1335,1353,'Ruas sama jarak dengan laju berbeda; jumlah jarak/jumlah waktu, bukan rata-rata aritmetika laju.'],[1166,1179,'Posisi pecahan pada garis bilangan lalu reduksi; keterampilan inti sama.'],[1417,1428,'Volume tersisa setelah mengambil kubus sudut; rumus pengurangan volume sama keluarga.']].map(([a,b,reason])=>({a:`AI-20261130-SD-${a}`,b:`AI-20261130-SD-${b}`,reason,action:'Dipertahankan, dicatat sebagai pengulangan; bukan duplikasi teks atau bukti semua pasangan telah ditemukan.'}));
write('semantic-review-decisions.json',{review_type:'Telaah substantif AI, bukan pengesahan guru atau bukti otomatis keunikan semantik.',candidate_snapshot:snapshot,candidate_snapshot_sha256:hash(fs.readFileSync(path.join(dir,snapshot))),original_pair_count:13,decisions,topic_reviews:topics,additional_repetitions:additional,limits:['Seluruh520 soal dibaca pada tahap review; heuristik Jaccard hanya pencari kandidat.','Tidak semua134940 pasangan ditelaah manual satu per satu; pengulangan lain masih mungkin.','Repetisi keterampilan dasar dipertahankan untuk latihan, bukan diklaim520 strategi unik.'],source_changes_in_final_stage:0});
const sources=groups.map((g,i)=>({file:`group${i+1}.json`,count:g.length,sha256:hash(fs.readFileSync(path.join(dir,`group${i+1}.json`)))}));
write('audit-content.json',{review_type:'Konsolidasi telaah AI independen per item dari empat subtask, diperiksa identitas sumber pada tahap final; bukan pengesahan guru.',sources,summary:{total_items:520,option_reviews:2080,corrected_items:corrected.size,unchanged_items:520-corrected.size,changed_keys:0,editorial_notes:1,group_counts:[120,120,120,160],correction_records:corrections.length},identity_verification:identity,corrections,findings:audits.flatMap(a=>a.findings||[]),group_summaries:audits.map(a=>a.summary),items,limits:['Perhitungan/penilaian dari subtask AI dipertahankan, bukan klaim pembuktian matematika universal.','120item group1 memakai reasoning item bersama untuk opsi; tidak diciptakan reasoning per opsi baru.','Label sulit/mudah belum dikalibrasi empiris; review guru tetap diperlukan.','Pengulangan keterampilan dicatat dalam semantic-review-decisions.json.']});
console.log(JSON.stringify({items:items.length,options:2080,corrected_items:corrected.size,correction_records:corrections.length,pairs:decisions.length,topics:topics.length,sources},null,2));
