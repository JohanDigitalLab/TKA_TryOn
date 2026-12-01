const fs = require('node:fs');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const path = require('node:path');
const dir = __dirname;
const load = name => JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'));
const hash = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const protectedFiles = fs.readdirSync(dir).filter(n => n !== 'final-review3.json').map(n => path.join(dir, n));
protectedFiles.push(path.resolve(dir, '../../bank-soal-tka-20261130.xlsx'));
const hashes = Object.fromEntries(protectedFiles.map(f => [f, hash(f)]));
const parts = ['sebab', 'puisi', 'fakta'].map(t => load(`final-review3-${t}.json`));
const questions = parts.flatMap(d => d.questions);
const reviews = parts.flatMap(d => d.reviews);
const original = load('group3.json');
assert.equal(questions.length, 120);
assert.equal(reviews.length, 120);
const substantiveFields = new Set(['stimulus', 'pertanyaan', 'options', 'kunci', 'categories', 'pembahasan', 'option_review', 'clue']);
const stats = {soal:120, opsi:480, hots_editorial:0, non_hots:0, butir_revisi_substantif:0, butir_metadata_saja:0, field_substantif:0, field_metadata:0, opsi_berubah:0, kunci_berubah:0, indeks_revisi_substantif:[]};
for (let i=0; i<120; i++) {
  const q=questions[i], r=reviews[i], o=original[i];
  assert.equal(r.source_index,281+i);
  assert.deepEqual(Object.keys(q).sort(),Object.keys(o).sort());
  assert.equal(q.options.length,4);
  assert.equal(q.option_review.length,4);
  assert.equal(r.ulasan_opsi.length,4);
  assert.ok(r.telaah_hots && r.decision);
  if (typeof r.telaah_hots === 'string') {
    const analisis = r.telaah_hots;
    const match = analisis.match(/C([1-6])/);
    assert.ok(match, `Level telaah ${281+i}`);
    r.telaah_hots = {hots:Number(match[1])>=4, level:`C${match[1]}`, analisis};
  }
  const hot = r.telaah_hots.hots;
  assert.equal(typeof hot,'boolean');
  stats[hot?'hots_editorial':'non_hots']++;
  const diff=Object.keys(o).filter(k=>JSON.stringify(o[k])!==JSON.stringify(q[k]));
  assert.equal(r.changes.length,diff.length,`Jumlah diff ${281+i}`);
  const changedFields=r.changes.map(c=>c.field);
  assert.deepEqual([...changedFields].sort(),[...diff].sort(),`Field diff ${281+i}`);
  for(const c of r.changes){
    assert.deepEqual(c.before,o[c.field]);
    assert.deepEqual(c.after,q[c.field]);
    assert.ok(c.reason);
    c.kind=substantiveFields.has(c.field)?'substantive':'metadata';
    stats[c.kind==='substantive'?'field_substantif':'field_metadata']++;
  }
  const sub=r.changes.some(c=>c.kind==='substantive');
  if(sub){stats.butir_revisi_substantif++;stats.indeks_revisi_substantif.push(281+i);}
  else if(diff.length) stats.butir_metadata_saja++;
  q.options.forEach((opt,j)=>{
    if(opt!==o.options[j]) stats.opsi_berubah++;
    const v=r.ulasan_opsi[j];
    assert.ok(JSON.stringify(v).includes(opt),`Teks opsi ${281+i}/${j}`);
    assert.ok(v.bukti && v.bukti.length>20,`Bukti ${281+i}/${j}`);
    const letter='ABCD'[j];
    const expected=q.question_type==='PGK_KATEGORI'?q.kunci[letter]:(q.kunci.split(',').includes(letter)?'Benar':'Salah');
    assert.equal(v.putusan,expected,`Putusan ${281+i}/${letter}`);
  });
  if(JSON.stringify(q.kunci)!==JSON.stringify(o.kunci)) stats.kunci_berubah++;
  if(q.difficulty==='MUDAH'){assert.equal(hot,false);assert.deepEqual(q,o);}
}
assert.equal(stats.hots_editorial,90);
assert.equal(stats.non_hots,30);
const result={questions,reviews,limitations:{metode:'Telaah editorial individual per topik: sebab-akibat dan alur, bahasa kias dan puisi, fakta dan opini. Audit terdahulu digunakan sebagai riwayat, bukan pengganti penilaian isi. Penggabungan memvalidasi kelengkapan serta konsistensi, bukan menetapkan HOTS secara otomatis.',rentang_global:[281,400],statistik:stats,aturan_penghitungan:'Selisih dibanding group3.json asli; stimulus, pertanyaan, opsi, kunci, kategori, pembahasan, ulasan opsi, dan clue dihitung sebagai isi substantif. Level, bukti/telaah HOTS dan waktu dihitung metadata. Satu field array dihitung satu perubahan field; opsi berubah dihitung per elemen. Revisi metadata tidak dijadikan bukti peningkatan HOTS.',batas:['HOTS adalah penilaian editorial berbasis tuntutan analisis/evaluasi pada isi final, bukan kalibrasi empiris siswa.','Tidak mengklaim audit pakar manusia independen, reliabilitas, daya beda distraktor, atau verifikasi plagiarisme internet menyeluruh.','Skema asli berisi 16 field per soal; tidak menambah field rekaan.','Input dan workbook tidak ditulis ulang.'],rincian_topik:parts.map((d,i)=>({topik:['Sebab-akibat dan alur','Bahasa kias dan puisi','Fakta dan opini'][i],limitations:d.limitations})),validasi:{status:'LULUS',cakupan:['120 soal lengkap dan120 reviews','Indeks global281..400 unik berurutan','480 bukti opsi individual, putusan sesuai kunci','Catatan before/after cocok seluruh diff aktual','90 HOTS editorial dan30 mudah non-HOTS','30 soal mudah identik dengan sumber','Integritas seluruh berkas terlindungi dan workbook'],sha256_group3:hash(path.join(dir,'group3.json')),sha256_workbook:hash(path.resolve(dir,'../../bank-soal-tka-20261130.xlsx'))}}};
const output=path.join(dir,'final-review3.json');
fs.writeFileSync(output,JSON.stringify(result,null,2)+'\n');
assert.deepEqual(load('final-review3.json'),result);
for(const [f,h] of Object.entries(hashes)) assert.equal(hash(f),h,`Integritas ${f}`);
console.log(JSON.stringify({status:'LULUS',output,stats,protected_files:protectedFiles.length,bytes:fs.statSync(output).size},null,2));
