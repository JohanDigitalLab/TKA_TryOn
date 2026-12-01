import fs from 'node:fs';
import crypto from 'node:crypto';
const dir = new URL('./', import.meta.url);
const raw = fs.readFileSync(new URL('batch01.json', dir), 'utf8');
const soal = JSON.parse(raw);
const refs = JSON.parse(fs.readFileSync(new URL('batch01-referensi.json', dir), 'utf8'));
const errors = [];
const check = (ok, pesan) => { if (!ok) errors.push(pesan); };
const fields = ['kode','topik','tema','difficulty','type','pertanyaan','opsi','kunci','pembahasan','auditOpsi','level','alasanHots','signature'];
const topics = ['Bilangan real, pangkat, dan akar','Faktorisasi prima, KPK, dan FPB','Perbandingan, skala, dan laju'];
const distribusi = [];
check(soal.length === 120, 'Jumlah bukan 120');
check(new Set(soal.map(x => x.signature)).size === 120, 'Signature berulang');
check(new Set(soal.map(x => x.pertanyaan)).size === 120, 'Pertanyaan identik');
for (let i = 0; i < soal.length; i++) {
  const x = soal[i];
  const prefix = `${x.kode}: `;
  check(x.kode === 1241 + i, prefix + 'Kode tidak berurutan');
  check(fields.every(k => Object.hasOwn(x,k)) && Object.keys(x).length === fields.length, prefix + 'Skema tidak tepat');
  check(x.topik === topics[Math.floor(i/40)], prefix + 'Topik tidak berurutan');
  const j = i % 40;
  check(x.difficulty === (j < 10 ? 'Mudah' : j < 30 ? 'Sedang' : 'Sulit'), prefix + 'Urutan difficulty salah');
  check(x.tema === 'Bilangan', prefix + 'Tema tidak sesuai CSV');
  check(Array.isArray(x.opsi) && x.opsi.length === 4 && x.opsi.every(v => typeof v === 'string' && v.length > 0), prefix + 'Opsi tidak lengkap');
  check(new Set(x.opsi).size === 4, prefix + 'Opsi identik');
  check(x.auditOpsi.length === 4, prefix + 'Audit bukan empat');
  check(['C2','C3','C4','C5'].includes(x.level), prefix + 'Level tidak dikenal');
  if (x.difficulty !== 'Mudah') check(['C4','C5'].includes(x.level), prefix + 'Sedang/sulit bukan C4/C5');
  check(x.alasanHots.length > 30 && x.pembahasan.length > 20, prefix + 'Penjelasan terlalu kosong');
  if (x.type === 'Kategori') {
    check(x.kunci.length === 4 && x.kunci.every(v => ['Benar','Salah'].includes(v)), prefix + 'Kunci kategori tidak sah');
    x.auditOpsi.forEach((a,k) => check(a.startsWith(x.kunci[k] + ':'), prefix + 'Audit kategori tidak sesuai kunci opsi ' + k));
  } else {
    check(['PG','PGK'].includes(x.type), prefix + 'Tipe tidak sah');
    check(x.type === 'PG' ? x.kunci.length === 1 : [2,3].includes(x.kunci.length), prefix + 'Jumlah kunci salah');
    check(new Set(x.kunci).size === x.kunci.length && x.kunci.every(k => ['A','B','C','D'].includes(k)), prefix + 'Huruf kunci tidak sah');
    x.auditOpsi.forEach((a,k) => check(a.startsWith((x.kunci.includes('ABCD'[k]) ? 'Benar:' : 'Salah:')), prefix + 'Audit tidak sesuai kunci opsi ' + k));
  }
  check(!/perlu diperbaiki|akan dikoreksi|audit akan memperbaiki/i.test(x.pembahasan + x.alasanHots), prefix + 'Catatan draf tertinggal');
}
for (const topik of topics) for (const difficulty of ['Mudah','Sedang','Sulit']) {
  const arr = soal.filter(x => x.topik === topik && x.difficulty === difficulty);
  const expected = difficulty === 'Sedang' ? 20 : 10;
  const counts = Object.fromEntries(['PG','PGK','Kategori'].map(t => [t,arr.filter(x => x.type === t).length]));
  check(arr.length === expected && counts.PG === expected*0.6 && counts.PGK === expected*0.2 && counts.Kategori === expected*0.2, `${topik}/${difficulty}: distribusi salah`);
  distribusi.push({topik,difficulty,jumlah:arr.length,...counts});
}
const gcd = (a,b) => b ? gcd(b,a%b) : a;
const lcm = (a,b) => a*b/gcd(a,b);
const rekalkulasi = [
  {kode:1252,hasil:Math.ceil(4*Math.sqrt(50)),harapan:29},
  {kode:1256,hasil:6*Math.sqrt(12)/Math.sqrt(3),harapan:12},
  {kode:1257,hasil:(8e5/2e3)/(9e6/3e4),harapan:4/3},
  {kode:1262,hasil:4*4+4*3-2*3,harapan:22},
  {kode:1276,hasil:Array.from({length:100},(_,n)=>n).filter(n=>4*Math.sqrt(n)>20&&4*Math.sqrt(n)<24).length,harapan:10},
  {kode:1291,hasil:Array.from({length:49},(_,n)=>n).filter(n=>n>0&&48%n===0&&72%n===0&&48/n>=3).at(-1),harapan:12},
  {kode:1292,hasil:Array.from({length:100},(_,n)=>n).find(n=>n>=6&&n%12===0&&(n-6)%18===0),harapan:24},
  {kode:1311,hasil:Math.min(...Array.from({length:240},(_,i)=>i+1).flatMap(a=>Array.from({length:240},(_,i)=>i+1).filter(b=>gcd(a,b)===8&&lcm(a,b)===240).map(b=>a+b))),harapan:88},
  {kode:1312,hasil:Array.from({length:100},(_,n)=>n).find(n=>n>40&&n%9===0&&(n-3)%12===0),harapan:63},
  {kode:1313,hasil:Array.from({length:99},(_,i)=>i+101).find(n=>n%12===5&&n%18===5&&n%5===0),harapan:185},
  {kode:1314,hasil:Array.from({length:15},(_,i)=>i+1).filter(n=>72%n===0&&120%n===0&&192/n<=20).at(-1),harapan:12},
  {kode:1315,hasil:Array.from({length:180},(_,i)=>i+1).find(n=>gcd(n,60)===12&&n%18===0),harapan:36},
  {kode:1334,hasil:4+(10*12-10*4)/8,harapan:14},
  {kode:1336,hasil:7*48/12,harapan:28},
  {kode:1351,hasil:(3-12/6)*4,harapan:4},
  {kode:1353,hasil:(8*15-8*5)/8-8,harapan:2},
  {kode:1355,hasil:18000*2/3*11,harapan:132000},
  {kode:1358,hasil:6*20/(8-6),harapan:60},
  {kode:1359,hasil:(10*0.2+5*0.5)/15,harapan:0.3}
].map(v=>({...v,lulus:Math.abs(v.hasil-v.harapan)<1e-9}));
rekalkulasi.forEach(v=>check(v.lulus,`${v.kode}: rekalkulasi gagal`));
const report = {
  tanggal:'2026-12-01', waktuAudit:new Date().toISOString(), file:'batch01.json', sha256:crypto.createHash('sha256').update(raw).digest('hex'),
  status:errors.length ? 'GAGAL' : 'LULUS pemeriksaan struktur dan konsistensi; telaah pedagogis oleh penyusun',
  jumlah:soal.length, distribusi, totalTipe:Object.fromEntries(['PG','PGK','Kategori'].map(t=>[t,soal.filter(x=>x.type===t).length])),
  totalLevel:Object.fromEntries(['C2','C3','C4','C5'].map(t=>[t,soal.filter(x=>x.level===t).length])),
  metode:{otomatis:'Parse JSON,skema,kode,urutan,rasio tipe,keunikan teks dan signature,kardinalitas kunci,kesesuaian label audit,rekalkulasi kasus terpilih.',matematis:'Penyusun menelaah 480 opsi saat penulisan dan koreksi; alasan spesifik tersimpan pada auditOpsi tiap soal. Tidak seluruh alasan teks diverifikasi oleh mesin.',hots:'Telaah penyusun terhadap keputusan,diagnosis kesalahan,kendala majemuk,relasi,atau evaluasi argumen pada 90 butir Sedang/Sulit. Label Bloom merupakan penilaian pedagogis, bukan hasil tes empiris.',orisinalitas:'Ditulis sebagai 120 objek literal,tanpa generator parameter dan tanpa membaca workbook lama atau math.mjs. Referensi untuk konsep, bukan menyalin soal. Tidak ada pembandingan dengan seluruh bank soal di internet.'},
  perbaikan:[
    {kode:1313,temuan:'Draf syarat habis dibagi7 tidak memiliki solusi pada rentang yang diberikan.',tindakan:'Ubah syarat menjadi habis dibagi5,kunciC=185;perbaiki seluruh alasan.'},
    {kode:1317,temuan:'Draf mempunyai empat opsi benar,melampaui batas PGK.',tindakan:'Ganti opsiD menjadi60 dan100,yang FPBnya20;pertahankan tiga kunciA,B,C.'},
    {kode:1256,temuan:'Angka hasil pada stimulus tidak konsisten dengan prosedur salah yang diceritakan.',tindakan:'Hasil klaim di stimulus diperbaiki menjadi14√3;koreksi benar tetap12√3.'},
    {kode:1301,temuan:'Pola rak terlalu mirip dengan optimasi pembagi paket.',tindakan:'Ganti seluruh butir dengan analisis bilangan yang tepat mempunyai tiga faktor.'},
    {kode:1267,temuan:'Pola kesetaraan akar terlalu mirip butir lain.',tindakan:'Ganti dengan persegi panjang bersisi irasional dan evaluasi luas rasional.'},
    {kode:1257,temuan:'Draf validasi satu faktor pertumbuhan terlalu dekat hitung langsung.',tindakan:'Ganti dengan evaluasi pertumbuhan absolut versus relatif dua kultur.'},
    {kode:1272,temuan:'Draf rekonsiliasi bentuk akar kurang kuat untuk Sulit.',tindakan:'Tambahkan evaluasi kesalahan aturan penilai dan ubah tuntutan menjadi C5.'}
  ],
  kemiripanTersisa:'Beberapa konsep sengaja berulang dalam satu topik,misalnya jadwal berkala,paket identik,rata-rata laju,dan skala salinan. Variasi tuntutan meliputi fase awal,batas waktu,kendala aktif/tidak aktif,acuan waktu,serta validitas alasan. Keunikan signature bukan bukti otomatis tidak ada kemiripan struktural;penilaian tingkat keragaman tetap memerlukan editor manusia.',
  referensi:{berhasil:refs.referensi.filter(r=>r.berhasil).length,gagal:refs.referensi.filter(r=>!r.berhasil).length,catatan:'Satu HTTP404 dicatat dan diganti dengan dua akses berhasil;berkas bukti disimpan sebelum batch ditulis.'},
  rekalkulasi,
  auditPerSoal:soal.map(x=>({kode:x.kode,opsiDitelaah:4,type:x.type,kunci:x.kunci,level:x.level,alasanTuntutan:x.alasanHots,status:'Konsisten secara struktur dan label kunci;ditelaah oleh penyusun',buktiOpsi:x.auditOpsi})),
  batasan:['Belum ditelaah ahli independen.','Belum diuji coba siswa;difficulty merupakan perkiraan penyusun.','Tidak dilakukan uji plagiarisme seluruh internet.','Rekalkulasi otomatis hanya pada kasus terpilih;tidak mengklaim pembuktian formal atas seluruh isi.'],
  kesalahan:errors
};
fs.writeFileSync(new URL('batch01-audit.json',dir),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({status:report.status,jumlah:report.jumlah,totalTipe:report.totalTipe,totalLevel:report.totalLevel,rekalkulasi:rekalkulasi.length,kesalahan:errors,distribusi},null,2));
if(errors.length) process.exitCode=1;
