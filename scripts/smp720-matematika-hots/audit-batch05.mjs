import fs from 'node:fs';
import crypto from 'node:crypto';
import { evidence as transformasi } from './check-batch05-transformasi.mjs';
import { evidence as ruang } from './check-batch05-ruang.mjs';
import { evidence as luas, validate } from './check-batch05-luas.mjs';

validate();
const dir = new URL('./', import.meta.url);
const read = name => fs.readFileSync(new URL(name, dir), 'utf8');
const json = name => JSON.parse(read(name));
const hash = raw => crypto.createHash('sha256').update(raw).digest('hex');
const parts = ['transformasi', 'ruang', 'luas'].map(n => `batch05-${n}.json`);
// Hanya menggabungkan objek literal yang sudah ditulis; tidak membuat soal/variasi.
const questions = parts.flatMap(json);
const raw = JSON.stringify(questions, null, 2) + '\n';
if (process.argv.includes('--merge')) fs.writeFileSync(new URL('batch05.json', dir), raw);
const mergedRaw = read('batch05.json');
const merged = JSON.parse(mergedRaw);
const errors = [];
const check = (ok, message) => { if (!ok) errors.push(message); };
check(JSON.stringify(merged) === JSON.stringify(questions), 'Gabungan tidak sinkron dengan literal bagian');
const schema = Object.keys(json('batch01.json')[0]);
const csv = read('../../docs/materi-topik.csv').replace(/^\uFEFF/, '');
const topics = ['Transformasi geometri', 'Bangun ruang: jaring-jaring dan volume', 'Keliling dan luas'];
const groups = [transformasi, ruang, luas];
const evidence = groups.flat();
const refs = json('batch05-referensi.json');
check(refs.tanggal === '2026-12-01', 'Tanggal referensi');
check(refs.referensi.length === 5 && refs.referensi.filter(r => r.berhasil && r.status === 200).length === 3 && refs.referensi.filter(r => !r.berhasil && r.status === 404).length === 2, 'Rekam referensi harus jujur 3 sukses/2 HTTP404');
for (const r of refs.referensi) check(r.waktuAkses.startsWith('2026-12-01') && /^[a-f0-9]{64}$/.test(r.sha256), 'Metadata referensi '+r.url);
check(merged.length === 120 && evidence.length === 120, 'Jumlah soal/bukti');
check(new Set(evidence.map(e => e.kode)).size === 120, 'Kode bukti duplikat');
const normalize = text => text.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
for (const field of ['kode', 'signature', 'pertanyaan']) check(new Set(merged.map(q => typeof q[field] === 'string' ? normalize(q[field]) : q[field])).size === 120, 'Duplikat '+field);
const distribution = [];
for (const [t, topic] of topics.entries()) {
  check(csv.split(/\r?\n/).includes(`SMP,Kelas 9,Matematika,Geometri dan Pengukuran,${topic},Kurikulum Merdeka 2026`), 'CSV '+topic);
  check(groups[t].length === 40, 'Bukti per topik '+topic);
  for (const difficulty of ['Mudah','Sedang','Sulit']) {
    const arr = merged.filter(q => q.topik === topic && q.difficulty === difficulty);
    const n = difficulty === 'Sedang' ? 20 : 10;
    const types = Object.fromEntries(['PG','PGK','Kategori'].map(type => [type, arr.filter(q => q.type === type).length]));
    check(arr.length === n && types.PG === n*.6 && types.PGK === n*.2 && types.Kategori === n*.2, 'Distribusi '+topic+'/'+difficulty);
    distribution.push({topik:topic,difficulty,jumlah:arr.length,...types});
  }
}
const auditPerSoal = merged.map((q,i) => {
  const prefix = q.kode+': ';
  const e = evidence[i];
  check(q.kode === 1721+i && e?.kode === q.kode, prefix+'kode/urutan bukti');
  check(JSON.stringify(Object.keys(q)) === JSON.stringify(schema), prefix+'skema persis batch01');
  const local = i%40;
  check(q.topik === topics[Math.floor(i/40)] && q.tema === 'Geometri dan Pengukuran', prefix+'topik/tema');
  check(q.difficulty === (local<10?'Mudah':local<30?'Sedang':'Sulit'), prefix+'urutan difficulty');
  for (const field of ['pertanyaan','pembahasan','alasanHots','signature']) check(typeof q[field] === 'string' && q[field].trim().length>0, prefix+field);
  check(Array.isArray(q.opsi) && q.opsi.length === 4 && q.opsi.every(o => typeof o === 'string' && o.trim()) && new Set(q.opsi.map(normalize)).size === 4, prefix+'4 opsi unik');
  check(Array.isArray(q.auditOpsi) && q.auditOpsi.length === 4, prefix+'4 alasan audit');
  check(e && e.truth.length === 4 && e.truth.every(v => typeof v === 'boolean') && (e.bukti ?? e.proof)?.length>30, prefix+'bukti truth4');
  const expected = q.type === 'Kategori' ? e.truth.map(v => v?'Benar':'Salah') : e.truth.flatMap((v,j) => v?['ABCD'[j]]:[]);
  check(JSON.stringify(q.kunci) === JSON.stringify(expected), prefix+'kunci vs truth independen');
  check(['PG','PGK','Kategori'].includes(q.type), prefix+'tipe');
  check(q.type === 'PG' ? expected.length === 1 : q.type === 'PGK' ? [2,3].includes(expected.length) : expected.length === 4, prefix+'kardinalitas');
  check(q.difficulty === 'Mudah' ? ['C2','C3'].includes(q.level) : ['C4','C5'].includes(q.level) && q.alasanHots.length>30 && !q.alasanHots.includes('Bukan HOTS'), prefix+'level/alasan HOTS');
  const opsi = q.opsi.map((teks,j) => {
    const putusan = e.truth[j]?'Benar':'Salah';
    const reason = q.auditOpsi[j];
    // Persamaan/koordinat singkat dapat spesifik; panjang bukan pembuktian semantik.
    const isi = reason.slice(6).trim();
    check(reason.startsWith(putusan+':') && isi.length >= 5 && (isi.length>12 || /[0-9=]/.test(isi)), prefix+'alasan spesifik opsi '+j);
    return {label:'ABCD'[j],teks,truthIndependen:e.truth[j],putusan,kunciCocok:q.type==='Kategori'?q.kunci[j]===putusan:q.kunci.includes('ABCD'[j])===e.truth[j],alasan:reason,buktiIndependen:e.bukti??e.proof};
  });
  return {kode:q.kode,topik:q.topik,difficulty:q.difficulty,type:q.type,level:q.level,kunci:q.kunci,alasanHots:q.alasanHots,telaah:'Pertanyaan, empat opsi, pembahasan dan bukti ditelaah pada integrasi akhir; bukan penilaian editor independen.',evidence:e,opsi};
});
const counts = field => Object.fromEntries([...new Set(merged.map(q=>q[field]))].map(v=>[v,merged.filter(q=>q[field]===v).length]));
const hots = merged.filter(q=>['C4','C5'].includes(q.level)).length;
check(hots === 90, 'Jumlah HOTS bukan 90');
check(auditPerSoal.flatMap(q=>q.opsi).length === 480 && auditPerSoal.every(q=>q.opsi.every(o=>o.kunciCocok)), 'Cakupan 480 opsi');
const perbaikan = [
  {kode:1739,tindakan:'Perjelas pemisah koordinat pusat desimal (3;2,5).'},
  {kode:1744,tindakan:'Perkuat HOTS melalui evaluasi klaim luas negatif dan komposisi selalu membatalkan; truth dan kunci tetap.'},
  {kode:1775,tindakan:'Nyatakan rusuk yang diukur tidak tegak lurus bidang alas, sehingga komponen horizontal positif terjamin; cegah inferensi salah dari nondegenerasi saja.'},
  {kode:1784,tindakan:'Perkuat evaluasi kelayakan dan klaim batas jumlah dua dimensi; sinkron opsi, alasan, pembahasan, dan evidence. Truth/kunci tetap.'},
  {kode:1785,tindakan:'Perkuat evaluasi syarat perlu/cukup kesamaan tinggi dengan contoh penyangkal.'},
  {kode:1813,tindakan:'Perjelas bukti bahwa setiap saksi memiliki setidaknya satu sudut lancip; saksi pertama juga siku-siku, bukan seluruh sudut lancip.'}
];
const files = [...parts,'batch05.json','batch01.json','batch05-referensi.json','check-batch05-transformasi.mjs','check-batch05-ruang.mjs','check-batch05-luas.mjs','audit-batch05.mjs','../../docs/materi-topik.csv'];
const report = {tanggal:'2026-12-01',waktuAudit:new Date().toISOString(),status:errors.length?'GAGAL':'LULUS',jumlah:merged.length,jumlahOpsi:480,jumlahEvidence:evidence.length,jumlahTruthDibandingkan:480,hots,distribusi:distribution,totalTipe:counts('type'),totalLevel:counts('level'),sha256:hash(mergedRaw),hashBerkas:Object.fromEntries(files.map(f=>[f,hash(read(f))])),referensi:refs,metode:{integrasi:'Penggabungan tiga array literal tanpa generator soal, template, atau variasi parameter.',otomatis:'Skema persis batch01, CSV, urutan kode/topik/difficulty, distribusi, keunikan normalisasi teks, empat opsi, alasan audit, 120 evidence, dan 480 truth independen dibandingkan kunci. Rekalkulasi/assertion pada ketiga modul dijalankan.',telaah:'Seluruh 120 pertanyaan, 480 opsi, pembahasan dan bukti dibaca; 90 C4/C5 ditelaah tuntutan analisis/evaluasinya. Evidence tidak dihitung dari kunci, tetapi pemetaan teks opsi ke truth ditulis penyusun.'},perbaikan,evidence,auditPerSoal,batasan:['Bukan bukti mesin atas interpretasi bahasa alami pertanyaan, opsi, alasan, atau pembahasan. Sebagian truth konseptual merupakan putusan eksplisit penyusun disertai argumen, bukan hasil parser semantik.','Belum ada kalibrasi empiris difficulty atau tingkat Bloom; label HOTS tidak menjamin kesulitan nyata peserta.','Belum ditelaah editor atau penilai independen. Independensi evidence berarti tidak menggunakan kunci sebagai oracle, bukan independensi penulis.','Catatan fetch lama dipertahankan: 3 URL berhasil dan 2 HTTP404; audit tidak melakukan fetch ulang atau mengklaim timestamp filesystem membuktikan urutan penulisan.','Keunikan teks/signature bukan bukti bebas kemiripan semantik dengan semua bank soal lain.'],kesalahan:errors};
fs.writeFileSync(new URL('batch05-audit.json',dir),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({status:report.status,jumlah:report.jumlah,jumlahOpsi:480,evidence:evidence.length,hots,totalTipe:report.totalTipe,totalLevel:report.totalLevel,sha256:report.sha256,kesalahan:errors},null,2));
if(errors.length) process.exitCode=1;
