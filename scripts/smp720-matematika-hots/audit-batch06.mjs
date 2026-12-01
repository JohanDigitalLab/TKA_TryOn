import fs from 'node:fs';
import crypto from 'node:crypto';
import { evidence as penyajian, validate as v1 } from './check-batch06-penyajian.mjs';
import { evidence as pemusatan, validate as v2 } from './check-batch06-pemusatan.mjs';
import { evidence as peluang, validate as v3 } from './check-batch06-peluang.mjs';

v1(); v2(); v3();
const read = name => fs.readFileSync(new URL(name, import.meta.url), 'utf8');
const json = name => JSON.parse(read(name));
const hash = raw => crypto.createHash('sha256').update(raw).digest('hex');
const parts = ['penyajian','pemusatan','peluang'].map(t => `batch06-${t}.json`);
// Hanya menggabungkan objek literal yang telah ditulis; bukan generator soal.
const literals = parts.flatMap(json);
if (process.argv.includes('--merge')) fs.writeFileSync(new URL('batch06.json',import.meta.url),JSON.stringify(literals,null,2)+'\n');
const raw = read('batch06.json'), questions = JSON.parse(raw);
const evidence = [...penyajian,...pemusatan,...peluang].map(e=>({...e,truth:e.truth??e.truth4}));
const errors = [], check = (ok,m) => {if(!ok) errors.push(m);};
const topics = ['Penyajian data','Ukuran pemusatan dan penyebaran','Peluang'];
const schema = Object.keys(json('batch01.json')[0]);
const csv = read('../../docs/materi-topik.csv').replace(/^\uFEFF/,'');
const refs = json('batch06-referensi.json');
check(refs.tanggal==='2026-12-01'&&refs.referensi.length===3,'Referensi tanggal/jumlah');
for(const r of refs.referensi) check(r.berhasil&&r.status===200&&r.waktuAkses.startsWith('2026-12-01')&&/^[a-f0-9]{64}$/.test(r.sha256),'Fetch '+r.url);
check(JSON.stringify(questions)===JSON.stringify(literals),'Gabungan literal tidak sinkron');
check(questions.length===120&&evidence.length===120,'Jumlah soal/evidence');
const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
for(const f of ['kode','signature','pertanyaan']) check(new Set(questions.map(q=>typeof q[f]==='string'?normalize(q[f]):q[f])).size===120,'Duplikat '+f);
const distribusi=[];
for(const topik of topics){
 check(csv.includes(`SMP,Kelas 9,Matematika,Data dan Peluang,${topik},Kurikulum Merdeka 2026`),'CSV '+topik);
 for(const difficulty of ['Mudah','Sedang','Sulit']){
  const arr=questions.filter(q=>q.topik===topik&&q.difficulty===difficulty),n=difficulty==='Sedang'?20:10;
  const types=Object.fromEntries(['PG','PGK','Kategori'].map(t=>[t,arr.filter(q=>q.type===t).length]));
  check(arr.length===n&&types.PG===n*.6&&types.PGK===n*.2&&types.Kategori===n*.2,'Distribusi '+topik+'/'+difficulty);
  distribusi.push({topik,difficulty,jumlah:arr.length,...types});
 }
}
const auditPerSoal=questions.map((q,i)=>{
 const e=evidence[i],p=q.kode+': ',local=i%40;
 check(q.kode===1841+i&&e.kode===q.kode,p+'kode/urutan');
 check(JSON.stringify(Object.keys(q))===JSON.stringify(schema),p+'schema batch01');
 check(q.topik===topics[Math.floor(i/40)]&&q.tema==='Data dan Peluang',p+'topik/tema');
 check(q.difficulty===(local<10?'Mudah':local<30?'Sedang':'Sulit'),p+'difficulty');
 check(q.opsi.length===4&&new Set(q.opsi.map(normalize)).size===4&&q.auditOpsi.length===4,p+'empat opsi/audit');
 check(e.truth.length===4&&e.truth.every(t=>typeof t==='boolean')&&e.bukti.length>25,p+'bukti rekalkulasi');
 const expected=q.type==='Kategori'?e.truth.map(t=>t?'Benar':'Salah'):e.truth.flatMap((t,j)=>t?['ABCD'[j]]:[]);
 check(JSON.stringify(q.kunci)===JSON.stringify(expected),p+'kunci vs rekalkulasi');
 check(q.type==='PG'?expected.length===1:q.type==='PGK'?[2,3].includes(expected.length):q.type==='Kategori'&&expected.length===4,p+'kardinalitas kunci');
 check(q.difficulty==='Mudah'?['C2','C3'].includes(q.level):['C4','C5'].includes(q.level)&&q.alasanHots.length>30&&!q.alasanHots.includes('Bukan HOTS'),p+'level/alasan');
 const opsi=q.opsi.map((teks,j)=>{
  const putusan=e.truth[j]?'Benar':'Salah';
  // Bukti singkat seperti 3/6 = 1/2 tetap spesifik; panjang bukan validitas matematis.
  const isi=q.auditOpsi[j].slice(6).trim();
  check(q.auditOpsi[j].startsWith(putusan+':')&&isi.length>=5&&(isi.length>12||/[0-9=]/.test(isi)),p+'audit opsi '+j);
  return {label:'ABCD'[j],teks,truthRekalkulasi:e.truth[j],putusan,alasan:q.auditOpsi[j],buktiRekalkulasi:e.bukti,kunciCocok:q.type==='Kategori'?q.kunci[j]===putusan:q.kunci.includes('ABCD'[j])===e.truth[j]};
 });
 return {kode:q.kode,topik:q.topik,difficulty:q.difficulty,type:q.type,level:q.level,kunci:q.kunci,alasanHots:q.alasanHots,evidence:e,opsi};
});
const hots=questions.filter(q=>['C4','C5'].includes(q.level)).length;
check(hots===90,'90 HOTS');
check(auditPerSoal.flatMap(q=>q.opsi).length===480&&auditPerSoal.every(q=>q.opsi.every(o=>o.kunciCocok)),'480 opsi');
const counts=f=>Object.fromEntries([...new Set(questions.map(q=>q[f]))].map(v=>[v,questions.filter(q=>q[f]===v).length]));
const files=[...parts,'batch06.json','batch06-referensi.json','audit-batch06.mjs',...['penyajian','pemusatan','peluang'].map(t=>`check-batch06-${t}.mjs`),'batch01.json','../../docs/materi-topik.csv'];
const report={tanggal:'2026-12-01',waktuAudit:new Date().toISOString(),status:errors.length?'GAGAL':'LULUS',jumlah:questions.length,jumlahOpsi:480,hots,distribusi,totalTipe:counts('type'),totalLevel:counts('level'),sha256:hash(raw),hashBerkas:Object.fromEntries(files.map(f=>[f,hash(read(f))])),referensi:refs,metode:{penulisan:'120 objek individual literal; skrip integrasi hanya menggabungkan tiga array literal tanpa membuat soal atau variasi parameter.',rekalkulasi:'Tiga modul menjalankan predikat empat opsi dari data persoalan, enumerasi ruang sampel, batas kendala, contoh penyangkal, serta argumen konseptual; hasil dibandingkan kunci, bukan dihitung dari kunci.',cakupan:'120 soal dan 480 opsi; schema batch01, CSV16–18, kode1841–1960, urutan difficulty, distribusi60/20/20, keunikan dan 90 level C4/C5.'},auditPerSoal,batasan:['Rekalkulasi independen dari kunci, bukan penulis independen. Pemetaan bahasa alami ke predikat konseptual merupakan telaah penyusun, bukan pembuktian semantik otomatis.','HOTS dan difficulty merupakan penilaian desain; belum dikalibrasi empiris atau dinilai editor independen.','Keunikan pertanyaan/signature tidak membuktikan bebas kemiripan terhadap semua bank eksternal.','Fetch dilakukan sebelum penulisan soal pada sesi ini; timestamp dan hash mencatat hasil akses, bukan sertifikasi waktu pihak ketiga.'],kesalahan:errors};
fs.writeFileSync(new URL('batch06-audit.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({status:report.status,jumlah:report.jumlah,jumlahOpsi:480,hots,totalTipe:report.totalTipe,totalLevel:report.totalLevel,kesalahan:errors},null,2));
if(errors.length)process.exitCode=1;
