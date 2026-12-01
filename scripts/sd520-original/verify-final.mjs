import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import XLSX from 'xlsx';
import {fileURLToPath} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(dir,'../..');
const read=f=>JSON.parse(fs.readFileSync(path.join(dir,f),'utf8')),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const a=read('audit-content.json'),v=read('validation-workbook520-final.json'),s=read('semantic-review-decisions.json'),revision=read('semantic-revision-report.json');
const questions=[1,2,3,4].flatMap(n=>read(`group${n}.json`));
const bytes=fs.readFileSync(path.join(root,v.output)),w=XLSX.read(bytes,{type:'buffer'}),rows=XLSX.utils.sheet_to_json(w.Sheets.SOAL,{defval:''});
assert.equal(rows.length,520);assert.equal(a.items.length,520);
for(let i=0;i<520;i++){
 const r=rows[i],t=a.items[i],q=questions[i];assert.deepEqual(t.source_question,q);assert.deepEqual(t.verified_answers,q.answers);assert.equal(t.source_sha256,sha(JSON.stringify(q)));assert.equal(r.question_code,t.question_code);
 for(const k of ['topic','difficulty','question_type','stimulus','pertanyaan','pembahasan','clue','strategy','check'])assert.equal(r[k],q[k]);
 assert.equal(r.pilihan_jawaban,q.options.map((x,j)=>'ABCD'[j]+'. '+x).join('\n'));
 assert.equal(r.kunci_jawaban,q.question_type==='PGK_KATEGORI'?q.answers.map((x,j)=>'ABCD'[j]+'='+x).join(';'):q.answers.join(';'));
 assert.equal(r.pilihan_kategori,q.question_type==='PGK_KATEGORI'?q.categories.join('\n'):'');
 assert.deepEqual(t.option_reviews.map(o=>o.text),q.options);
 if(q.question_type==='PGK_KATEGORI'){assert.equal(q.answers.filter(x=>x==='Benar').length,2);assert.equal(q.answers.filter(x=>x==='Salah').length,2);}
 for(const c of t.corrections.filter(c=>c.stage==='revisi_semantik'))assert.deepEqual(c.after,q[c.field]);
}
const old=[1,2,3,4].flatMap(n=>read(`history-before-semantic-revision/group${n}.json`));
const changed=questions.map((q,i)=>JSON.stringify(q)!==JSON.stringify(old[i])?1081+i:null).filter(Boolean);
assert.deepEqual(changed,[1099,1179,1228,1353,1369,1428,1464,1560,1583,1597]);
for(const n of changed)for(const k of ['topic','difficulty','question_type','categories'])assert.deepEqual(questions[n-1081][k],old[n-1081][k]);
const expected={1179:['C'],1228:['Benar','Salah','Benar','Salah'],1353:['A'],1369:['Benar','Benar','Salah','Salah'],1428:['Salah','Benar','Benar','Salah'],1464:['A','B'],1560:['Salah','Benar','Salah','Benar'],1583:['A','B','C'],1597:['A','B','C'],1099:['B']};
for(const [n,answers] of Object.entries(expected))assert.deepEqual(questions[n-1081].answers,answers);
// Pemeriksaan numerik independen atas derivasi baru.
assert.equal((3/4)/(1/8),6);assert.equal(3/4-2/8,1/2);assert.equal(6*4-2*5,14);
assert.equal((3*8+2*3)/5,6);assert.equal(54/3.6*28-120,300);assert.equal(12*3/4,18/2);assert.equal(8*4*3/2**3,12);
let feasible=0;for(let x=0;x<=24;x++)for(let y=x;y<=24;y++)for(let z=4;z<=24;z++){const last=24-x-y-2-4-z;if(y<=2&&last>=z){feasible++;assert(z+last>=14);assert(last>=7);}}
assert(feasible>0);
const graph={A:['B','D','E'],B:['A','C','F'],C:['B','D','G'],D:['A','C','H'],E:['A','F','H'],F:['B','E','G'],G:['C','F','H'],H:['D','E','G']};const queue=[['A',0]],seen=new Set();let distance;while(queue.length){const [p,n]=queue.shift();if(seen.has(p))continue;seen.add(p);if(p==='G'){distance=n;break;}for(const next of graph[p])queue.push([next,n+1]);}assert.equal(distance,3);
assert.deepEqual([12+18,15+14,10+21],[30,29,31]);
assert.equal(XLSX.utils.sheet_to_json(w.Sheets.AUDIT).length,520);assert.equal(XLSX.utils.sheet_to_json(w.Sheets.KOREKSI).length,a.corrections.length);assert.equal(s.resolved_pairs.length,9);assert.equal(v.overall,'PASS');assert.equal(sha(bytes),v.sha256);
const response=await fetch(v.http.url,{signal:AbortSignal.timeout(120000)}),downloaded=Buffer.from(await response.arrayBuffer());assert.equal(response.status,200);assert(bytes.equals(downloaded));
const result={status:'PASS',workbook_rows_compared:520,audit_rows:520,option_reviews:2080,correction_rows:a.corrections.length,revised_codes:changed,resolved_pairs:9,category_2B2S:'PASS seluruh kategori',new_key_checks:'PASS; derivasi per opsi, numerik, enumerasi kendala1597, BFS kerangka1464',old_workbook_unchanged:v.old_workbook_unchanged,http:{status:response.status,bytes:downloaded.length,byte_identical:true,sha256:sha(downloaded)},roundtrip:v.roundtrip};
fs.writeFileSync(path.join(dir,'verification-final.json'),JSON.stringify(result,null,2)+'\n');revision.status='PASS';revision.final_verification=result;fs.writeFileSync(path.join(dir,'semantic-revision-report.json'),JSON.stringify(revision,null,2)+'\n');
const lines=['# Laporan final audit 520 soal matematika SD — revisi keragaman','','## Status kini',`- 520 soal, 2080 penilaian opsi, 13 topik ×40; distribusi tingkat kesulitan dan tipe tetap.`,`- Kumulatif ${a.summary.corrected_items} item terkoreksi, ${a.corrections.length} perubahan field, ${a.summary.changed_keys} item berubah kunci. Tahap ini: 9 penggantian substantif dan 1 perbaikan redaksi1099.`,`- Semua kategori diperiksa: 2 Benar dan 2 Salah. Seluruh520 sumber, audit dan baris workbook cocok.`,`- Riwayat awal 24 item/27 koreksi/0 perubahan kunci tidak dihapus; lihat [laporan sebelumnya](history-before-semantic-revision/audit-summary.md).`,'','## Penggantian substantif'];
for(const p of s.resolved_pairs)lines.push(`- ${p.a} / ${p.b}: soal kedua diganti dari “${p.old_strategy}” menjadi “${p.new_strategy}”.`);
lines.push('- 1099: larangan menghitung tepat dihapus; instruksi kini meminta estimasi lalu pemeriksaan eksak. Kunci B tetap.','- Rancangan awal1464 yang terlalu dekat1473 ditolak; final memakai pencarian jarak minimum pada graf kerangka, bukan bidang potong.','','## Verifikasi',`- HTTP ${response.status}; ${bytes.length} byte identik; SHA256 ${sha(bytes)}. Server tidak direstart.`,`- Roundtrip PASS: ${v.roundtrip.cells} sel; nilai, tipe, baris, kolom dan nama seluruh sheet cocok.`,`- Sheet: ${w.SheetNames.join(', ')}.`,`- Workbook lama tidak berubah: ${v.old_workbook_unchanged}. Tidak ada perubahan aplikasi atau DB.`,`- Heuristik terkini: ${v.semantic_review.pattern_groups} kelompok pola digit-masked dan ${v.semantic_review.candidates} kandidat Jaccard. Ini pencari kandidat, bukan bukti keunikan semantik.`,'','## Artefak','- [Workbook audited](../../public/downloads/bank-soal-sd-matematika-520-20261130-audited.xlsx)','- [Audit isi](audit-content.json)','- [Keputusan semantik](semantic-review-decisions.json)','- [Laporan revisi dan pemeriksaan opsi](semantic-revision-report.json)','- [Validasi build/roundtrip](validation-workbook520-final.json)','- [Verifikasi terpisah](verification-final.json)','','## Riwayat dan batasan','- Sumber dan laporan sebelum revisi tersimpan di folder history-before-semantic-revision; 13 kandidat asli tetap tersimpan. Audit per-group/original_audit adalah bukti historis, bukan review opsi pengganti.','- Sembilan pasangan yang diminta tidak lagi dipertahankan sebagai variasi angka. Riwayat keputusan lama dibedakan dari keputusan kini.','- Review AI bukan pengesahan guru; kesulitan belum dikalibrasi empiris. Tidak mengklaim520 strategi unik atau telaah manual seluruh134940 pasangan.','- Pada item group1 yang tidak direvisi, reasoning item bersama tetap dinyatakan sebagai demikian.','','## Koreksi kumulatif');
for(const c of a.corrections)lines.push(`- ${c.question_code} — ${c.field}: ${c.reason} Sebelum: ${JSON.stringify(c.before)} Sesudah: ${JSON.stringify(c.after)}`);
fs.writeFileSync(path.join(dir,'audit-summary.md'),lines.join('\n')+'\n');console.log(JSON.stringify(result,null,2));
