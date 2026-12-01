'use strict';
// Only this new helper and the three aggregate outputs may be written.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const root = __dirname;
const topics = ['ide', 'tokoh', 'amanat'];
const read = n => JSON.parse(fs.readFileSync(path.join(root, n), 'utf8'));
const eq = (a,b) => JSON.stringify(a) === JSON.stringify(b);
const clone = x => structuredClone(x);
const hash = n => crypto.createHash('sha256').update(fs.readFileSync(path.join(root,n))).digest('hex');
const protectedFiles = fs.readdirSync(root).filter(n => /\.(json|cjs)$/.test(n) && !['group2.json','references2.json','audit2.json','integrate-group2-final.cjs'].includes(n));
const beforeHash = Object.fromEntries(protectedFiles.map(n=>[n,hash(n)]));
const sources = Object.fromEntries(topics.map(t=>[t,Object.fromEntries(['group2','final2','finalaudit2','audit2','references2','integrator-review2'].map(k=>[k,read(`${k}-${t}.json`)]))]));
const group1 = read('group1.json');
const schema = Object.keys(group1[0]).sort();
const output = [], individual = [], options = [], hots = [], patchLog = [], reconciliation = [];
const targets = {ide:[14],tokoh:[29],amanat:[12,15,21]};
function diffs(a,b) { return Object.keys(b).filter(k=>!eq(a[k],b[k])).map(field=>({field,before:clone(a[field]),after:clone(b[field])})); }
function get(o,p) { return p.replace(/\[(\d+)\]/g,'.$1').split('.').reduce((a,k)=>a[k],o); }
function set(o,p,v) { const ks=p.replace(/\[(\d+)\]/g,'.$1').split('.');const last=ks.pop();ks.reduce((a,k)=>a[k],o)[last]=clone(v); }
const redesign = {
 'ide:14': {
 stimulus: 'Surat pembaca: Jalur sepeda baru membuat perjalanan saya lebih nyaman di ruas utara, tetapi terputus di depan pasar. Catatan uji sekolah: 18 pesepeda yang mencoba ruas utara tidak perlu masuk arus mobil; enam di antaranya melanjutkan melewati pasar dan semuanya harus bergabung dengan mobil. Tidak dicatat keadaan sebelum pembangunan maupun jumlah kecelakaan. Redaksi menerima dua judul: “Jalur baru mengamankan perjalanan sekolah” dan “Jalur baru tidak berguna”.',
 pertanyaan: 'Redaksi ingin mempertahankan ide pokok surat sekaligus memakai catatan uji secara bertanggung jawab. Penilaian mana paling kuat terhadap dua judul itu?',
 options: ['Judul pertama lebih tepat karena 18 pengalaman di utara mengalahkan enam pengalaman di pasar dalam menentukan keamanan rute.', 'Kedua judul perlu ditolak: manfaat setempat didukung, tetapi sambungan membatasi keamanan rute utuh; data belum mengukur perubahan kecelakaan.', 'Judul kedua lebih tepat karena kegagalan sambungan membuktikan pembangunan tidak memperbaiki bagian perjalanan mana pun.', 'Kedua judul dapat digabung menjadi simpulan bahwa jalur menurunkan kecelakaan di utara tetapi menaikkannya di pasar.'],
 kunci:'B',
 option_review:['Jumlah penguji tidak mengatasi perbedaan cakupan ruas dan rute; keenam pelanjut menghadapi titik sambungan yang sama.', 'Pengalaman utara mendukung manfaat lokal dan catatan pasar membatasi klaim menyeluruh; tanpa data sebelum dan kecelakaan, perubahan risiko empiris belum terukur.', 'Kegagalan satu sambungan tidak menghapus bukti manfaat ruas utara; judul menyapu seluruh manfaat.', 'Kebutuhan masuk arus mobil bukan data perubahan jumlah kecelakaan; kedua arah perubahan ditambahkan tanpa bukti.']
 },
 'tokoh:29': {
 stimulus:'Catatan Dewa: Di halte aku memanggil Salma dari seberang jalan. Ia tidak menoleh; aku hampir menghapus namanya dari kelompok. Sore itu ia membalas pesanku dengan rancangan tugas, tetapi tidak menjawab pertanyaan tentang halte. Rani mengatakan kacamata Salma pecah pagi itu; aku belum bertanya kepada Salma. Esoknya Salma mengenaliku ketika aku berdiri dekat dan menanyakan pembagian tugas. Aku menyimpan rancangan pengganti anggota dan mengajak Salma berbicara setelah pelajaran.',
 pertanyaan:'Nilai setiap simpulan dengan menguji hipotesis penolakan pribadi dan hambatan mengenali wajah terhadap seluruh rangkaian bukti; gunakan kategori yang tersedia.',
 options:['Diamnya Salma tentang halte lebih kuat membuktikan penolakan kerja sama daripada rancangan tugas dan pertanyaan pembagian tugas membuktikan keterlibatan.', 'Kabar kacamata dan pengenalan dari dekat memperkuat kemungkinan hambatan mengenali wajah, tetapi belum memastikan penyebab tidak menoleh saat dipanggil.', 'Balasan rancangan tugas cukup meniadakan kemungkinan ketegangan pribadi sehingga percakapan tentang halte tidak lagi memberi informasi penting.', 'Menyimpan rancangan pengganti sambil mengajak bicara menunjukkan Dewa menguji prasangka sebelum bertindak; ini belum membuktikan prasangkanya telah hilang.'],
 kunci:{A:'Tidak sesuai',B:'Sesuai',C:'Tidak sesuai',D:'Sesuai'},
 option_review:['Diam tentang satu pertanyaan tidak mengalahkan dua tindakan keterlibatan; rancangan dan pertanyaan tugas melemahkan hipotesis penolakan kerja sama.', 'Dua petunjuk yang saling mendukung menguatkan hipotesis penglihatan, tetapi kabar belum dikonfirmasi dan tidak ada bukti Salma mendengar panggilan.', 'Keterlibatan tugas dapat berjalan bersama ketegangan pribadi; balasan tidak menguji seluruh penyebab kejadian halte.', 'Rencana mengganti anggota belum dijalankan dan percakapan dipilih untuk memeriksa; penyimpanan rencana menunjukkan keputusan belum sama dengan penghapusan seluruh prasangka.']
 },
 'amanat:12': {
 stimulus:'Panitia bantuan memublikasikan rincian belanja dan foto barang, sedangkan daftar keluarga hanya diperiksa petugas. Beberapa keluarga menolak wajah anaknya dipasang. Dalam evaluasi, ditemukan satu kuitansi asli dipakai untuk dua pencatatan distribusi. Pemeriksa mengingatkan bahwa kuitansi membuktikan pembelian, bukan penerimaan oleh keluarga. Penyumbang menuntut bukti penyaluran; keluarga tetap ingin bantuan tercatat tanpa menjadi tontonan.',
 pertanyaan:'Berdasarkan kelemahan bukti yang baru ditemukan, perbaikan mana paling dapat dipertanggungjawabkan sebagai penerapan amanat keterbukaan yang menghormati penerima?',
 options:['Mempertahankan rincian belanja, menambahkan foto wajah tanpa nama, lalu meminta publik menghitung penerima sebagai pemeriksaan utama.', 'Mengaudit ulang kuitansi pembelian dan menerbitkan hasilnya, tetapi menganggap catatan penerimaan tidak perlu karena jumlah pembelian sudah benar.', 'Mengganti nama dengan kode dan memublikasikan alamat lengkap agar penyumbang dapat mencocokkan penerima secara mandiri.', 'Mencocokkan bukti penerimaan berkode dengan daftar terbatas melalui pemeriksa berwenang, mengoreksi pencatatan ganda, dan membuka rekap serta cara pemeriksaannya tanpa identitas.'],
 kunci:'D',
 option_review:['Wajah tetap dapat mengidentifikasi anak dan tidak dengan sendirinya menghubungkan transaksi dengan penerimaan; dua masalah tidak selesai.', 'Kuitansi sah belum membuktikan penyaluran, tepat kelemahan yang ditemukan pemeriksa; audit pembelian saja tidak cukup.', 'Kode tidak melindungi identitas jika alamat lengkap dibuka; pemeriksaan tidak harus mengorbankan batas privasi.', 'Pencocokan penerimaan menguji lubang bukti distribusi, koreksi menanggapi temuan ganda, dan rekap beserta metode memungkinkan pertanggungjawaban tanpa publikasi identitas.']
 },
 'amanat:15': {
 stimulus:'Bu Lastri tidak datang kerja bakti karena membawa anak ke klinik. Ketua memeriksa kabar itu, membagi pekerjaan pagi yang mendesak, lalu menawarkan pencatatan sore setelah Bu Lastri bersedia. Pada kegiatan berikutnya, Arif absen karena bergiliran menjaga orang tua. Ia bersedia menyusun daftar alat dari rumah, tetapi daftar itu baru selesai besok, sedangkan alat harus dibagikan siang ini. Warga mengusulkan memakai penyelesaian kasus Bu Lastri sebagai pedoman.',
 pertanyaan:'Penilaian mana paling tepat terhadap penerapan amanat kasus Bu Lastri pada keadaan Arif yang berbeda?',
 options:['Menerima daftar besok tanpa mengatur kebutuhan siang ini sudah adil karena kesediaan Arif menggantikan seluruh kepentingan bersama.', 'Memeriksa keterbatasan Arif, membagi kebutuhan alat siang ini, lalu menyepakati kontribusi lain yang dapat ia lakukan; meniru prinsip tidak harus meniru jenis atau waktu tugas.', 'Menetapkan pencatatan sore persis seperti Bu Lastri paling adil, sebab perubahan bentuk tugas akan mengurangi kesetaraan perlakuan.', 'Menghapus kewajiban Arif pada semua kegiatan berikutnya merupakan konsekuensi empati yang sama dengan memberi kelonggaran pada satu kegiatan.'],
 kunci:'B',
 option_review:['Kesediaan membantu tidak memenuhi tenggat pembagian alat; kasus awal tetap menyelesaikan kebutuhan mendesak.', 'Mengintegrasikan pemeriksaan keadaan, keberlanjutan kerja bersama, dan kontribusi yang disepakati, sambil menyesuaikan tenggat serta keterbatasan baru.', 'Kesamaan prinsip bukan keseragaman cara; pencatatan sore tidak menyelesaikan kebutuhan alat siang ini dan belum disepakati Arif.', 'Kelonggaran pada hambatan tertentu tidak menjadi pembebasan permanen; kasus Bu Lastri tetap mempertahankan kontribusi sesuai kemampuan.']
 },
 'amanat:21': {
 stimulus:'Kelompok Ina menang lomba poster lalu mengetahui gambar utama disalin tanpa izin. Ina meminta juri diberi tahu, menerima penilaian ulang, dan tetap mendampingi anggota membuat karya baru. Sebelum laporan dikirim, ilustrator mengizinkan penggunaan gambar mulai hari itu, dengan syarat namanya dicantumkan. Aturan lomba menilai keaslian karya saat pengumpulan; juri belum mengetahui penyalinan. Seorang anggota berkata izin baru membuat pelaporan tidak lagi diperlukan.',
 pertanyaan:'Evaluasi mana paling kuat terhadap pendapat anggota itu berdasarkan amanat keputusan Ina dan perubahan keadaan?',
 options:['Pendapat itu tepat bila nama ilustrator ditambahkan, sebab izin penggunaan sekarang sekaligus membuktikan keaslian saat pengumpulan.', 'Pendapat itu keliru sehingga anggota penyalin harus dikeluarkan; izin baru tidak dapat memberi alasan untuk mendampinginya memperbaiki karya.', 'Pendapat itu dapat diterima bila penghargaan dikembalikan diam-diam, sebab perubahan hasil menghilangkan kebutuhan mengoreksi informasi juri.', 'Pendapat itu keliru: izin baru menanggapi hak penggunaan sekarang, bukan keaslian saat pengumpulan; laporkan perubahan kepada juri sambil tetap mendampingi perbaikan.'],
 kunci:'D',
 option_review:['Izin penggunaan dan atribusi tidak mengubah fakta keaslian pada waktu pengumpulan; dua kriteria tidak boleh disamakan.', 'Kewajiban melapor tetap ada, tetapi pengucilan tidak mengikuti amanat pendampingan dan perbaikan yang dipertahankan Ina.', 'Pengembalian diam-diam tidak memperbaiki informasi penilaian juri; akuntabilitas bukan sekadar hilangnya hadiah.', 'Membedakan waktu serta fungsi izin dari kriteria lomba, mempertahankan koreksi informasi dan kesempatan memperbaiki diri tanpa menganggap izin baru menghapus pelanggaran lama.']
 }
};
for(const t of topics) {
 const s=sources[t];const qs=clone(s.final2);const applied=[];
 for(const p of s['integrator-review2'].patches) {
  const q=qs[p.source_index-1];assert.deepEqual(get(q,p.field),p.before,`exact-before ${t}:${p.source_index}:${p.field}`);
  if(targets[t].includes(p.source_index)) {patchLog.push({topic:t,...p,status:'DIGANTI_DESAIN_HOTS_AKTUAL'});continue;}
  set(q,p.field,p.after);applied.push(p);patchLog.push({topic:t,...p,status:'DITERAPKAN'});
 }
 for(const i of targets[t]) {
  const q=qs[i-1], r=redesign[`${t}:${i}`];assert(q.question_type==='PG_TUNGGAL'||t==='tokoh');
  for(const k of Object.keys(r))assert.deepEqual(q[k],s.final2[i-1][k],`redesign exact-before ${t}:${i}:${k}`);
  Object.assign(q,r,{cognitive_level:'C4',estimate_minutes:3,clue:'Bandingkan bukti yang mendukung dan membatasi setiap tafsir; bedakan kriteria, cakupan, serta waktu kejadian.'});
  q.bukti_hots=t==='ide'?'Menganalisis cakupan bukti ruas terhadap klaim rute dan membedakan pengamatan akses dari data perubahan kecelakaan.':t==='tokoh'?'Menguji dua hipotesis melalui petunjuk penglihatan, keterlibatan tugas, serta keputusan Dewa yang belum final.':'Menganalisis transfer nilai pada bukti atau keadaan baru; membedakan pemenuhan satu kriteria dari terpenuhinya seluruh batas amanat.';
  q.telaah_hots=`C4: ${q.bukti_hots} Jawaban tidak tersedia sebagai pengulangan keputusan akhir: peserta harus menguji konsekuensi bukti baru dan menolak inferensi yang melampaui dukungan. Penetapan ini editorial AI, bukan hasil uji strategi siswa.`;
  q.pembahasan=q.option_review.map((x,j)=>`${'ABCD'[j]}: ${x}`).join(' ');
 }
 const actual=s.group2.flatMap((q,i)=>diffs(q,s.final2[i]).map(d=>({source_index:i+1,...d})));
 const records=[];
 function scan(x,location='') {
  if(!x||typeof x!=='object')return;
  if(!Array.isArray(x)&&('before'in x||'sebelum'in x)&&('after'in x||'sesudah'in x))records.push({location,record:x});
  for(const [k,v]of Object.entries(x))scan(v,location?`${location}.${k}`:k);
 }
 scan(s.finalaudit2);
 const matched=records.map(({location,record:r})=>{
  const b=r.before??r.sebelum,a=r.after??r.sesudah;
  const hits=actual.filter(d=>eq(d.before,b)&&eq(d.after,a));
  return {location,record:r,actual_matches:hits.map(d=>({source_index:d.source_index,field:d.field})),verified:hits.length>0};
 });
 reconciliation.push({topic:t,group2_to_final2:{fields:actual.length,items:new Set(actual.map(d=>d.source_index)).size,changes:actual},source_revision_records:matched,historical_author_audit:{status:'Nilai sebelum draf historis tidak tersedia; tidak diklaim terverifikasi. Audit penyusun disimpan lengkap.',embedded:s.audit2}});
 qs.forEach((q,i)=>{
  const index=output.length+1;assert.deepEqual(Object.keys(q).sort(),schema);assert(!Object.keys(q).some(k=>/kode|bank_code/.test(k)));
  const changesFinal=diffs(s.final2[i],q),changesAuthor=diffs(s.group2[i],q);
  const rev=s['integrator-review2'].individual[i];assert(rev);const checks=rev.option_checks||rev.opsi||[];
  const item={index,topic:t,source_index:i+1,cognitive_level:q.cognitive_level,kunci:clone(q.kunci),status:'LULUS_EDITORIAL_DENGAN_BATAS_AI',redesigned:targets[t].includes(i+1),source_review:clone(rev),changes_from_final2:changesFinal,changes_from_author:changesAuthor,option_checks:[]};
  q.options.forEach((text,j)=>{
   const letter='ABCD'[j];const verdict=q.question_type==='PGK_KATEGORI'?q.kunci[letter]:q.kunci.split(',').includes(letter)?'BENAR':'SALAH';
   const check={index,topic:t,source_index:i+1,letter,text,verdict,evidence:q.option_review[j],audit_basis:targets[t].includes(i+1)?'Audit ulang desain baru: bukti per opsi ditulis untuk stimulus dan opsi final.':applied.some(p=>p.source_index===i+1)?'Telaah independen sumber dan patch presisi tervalidasi; ulasan final dicocokkan dengan opsi.':'Telaah independen integrator-review2; tidak mengklaim audit manusia baru.',source_check:checks[j]||null};
   options.push(check);item.option_checks.push(check);
  });
  individual.push(item);output.push(q);if(['C4','C5'].includes(q.cognitive_level))hots.push({index,topic:t,source_index:i+1,cognitive_level:q.cognitive_level,bukti_hots:q.bukti_hots,telaah_hots:q.telaah_hots,redesigned:item.redesigned});
 });
}
// Validate actual outputs, not the assertions in predecessor reports.
assert.equal(output.length,120);assert.equal(individual.length,120);assert.equal(options.length,480);assert.equal(hots.length,90);
const quotas={}, ma={}, categoryMappings=[];
for(const t of topics){const a=output.filter((_,i)=>individual[i].topic===t);const counts={};ma[t]=[];
 for(const q of a){assert.equal(q.options.length,4);assert.equal(q.option_review.length,4);assert(q.options.every(x=>typeof x==='string'&&x.trim()));assert(q.option_review.every(x=>typeof x==='string'&&x.trim()));assert(q.clue.trim().split(/\s+/).length<100);assert.equal(q.theme,'Menyimpulkan isi bacaan');
 const k=`${q.difficulty}/${q.question_type}`;counts[k]=(counts[k]||0)+1;
 if(q.question_type==='PG_TUNGGAL')assert(/^[ABCD]$/.test(q.kunci));
 else if(q.question_type==='PGK_MA'){const keys=q.kunci.split(',');assert([2,3].includes(keys.length));assert.equal(new Set(keys).size,keys.length);assert(keys.every(x=>'ABCD'.includes(x)));ma[t].push(q.kunci);assert.equal(q.categories.length,0);}
 else {assert.equal(q.question_type,'PGK_KATEGORI');assert.equal(new Set(q.categories).size,2);assert.deepEqual(Object.keys(q.kunci),['A','B','C','D']);assert(Object.values(q.kunci).every(x=>q.categories.includes(x)));categoryMappings.push({topic:t,mapping:q.kunci});}
 }
 for(const [d,ns]of Object.entries({MUDAH:[6,2,2],SEDANG:[12,4,4],SULIT:[6,2,2]}))['PG_TUNGGAL','PGK_MA','PGK_KATEGORI'].forEach((type,j)=>assert.equal(counts[`${d}/${type}`],ns[j]));
 assert(ma[t].some(x=>x.split(',').length===2)&&ma[t].some(x=>x.split(',').length===3));quotas[t]=counts;
}
const norm=s=>s.normalize('NFKC').toLocaleLowerCase('id-ID').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const tokens=s=>new Set(norm(s).split(' '));
const jaccard=(a,b)=>{let n=0;for(const x of a)if(b.has(x))n++;return n/(a.size+b.size-n||1);};
const sets=output.map(q=>tokens(q.stimulus)), oldsets=group1.map(q=>tokens(q.stimulus));
const exact=[],near=[],thematic=[];let maxInternal={score:0},maxCross={score:0},pairsInternal=0,pairsCross=0;
function compare(i,j,cross){const b=cross?group1[j]:output[j],score=jaccard(sets[i],cross?oldsets[j]:sets[j]);const pair={a:i+1,b:j+1,scope:cross?'group2-vs-group1':'internal',score};if(norm(output[i].stimulus)===norm(b.stimulus))exact.push(pair);if(score>=0.65)near.push(pair);else if(score>=0.3)thematic.push({...pair,status:'KEMIRIPAN_LEKSIKAL_TEMA_BUKAN_OTOMATIS_DUPLIKAT'});if(score>(cross?maxCross:maxInternal).score){if(cross)maxCross=pair;else maxInternal=pair;}}
for(let i=0;i<output.length;i++){for(let j=i+1;j<output.length;j++){compare(i,j,false);pairsInternal++;}for(let j=0;j<group1.length;j++){compare(i,j,true);pairsCross++;}}
assert.equal(exact.length,0);assert.equal(near.length,0,'Near duplicates need explicit editorial resolution');
// Theme review is separate from lexical thresholds; a low Jaccard score is not proof of different themes.
const themePairs = [
 {a:66,b:101,scope:'internal',theme:'Ilustrasi poster disalin tanpa izin',finding:'Tema dekat, bukan stimulus duplikat: Kinan menafsirkan sikap diam dan tindak lanjut; Ina menguji perubahan izin penggunaan terhadap aturan keaslian saat pengumpulan.'},
 {a:57,b:92,scope:'internal',theme:'Publikasi foto dan privasi',finding:'Dito meminta pemotongan nomor telepon dalam unggahan; panitia bantuan menghadapi bukti distribusi ganda dan privasi penerima. Kejadian dan bukti berbeda.'},
 {a:11,b:85,scope:'group2-vs-group1',theme:'Perpustakaan keliling',finding:'Group2 membandingkan efek pengumuman dan jam kerja antardusun; group1 memuat jadwal lokasi dan jam layanan. Tema layanan sama, stimulus dan operasi bukti berbeda.'},
 {a:20,b:80,scope:'group2-vs-group1',theme:'Foto lama sebagai bukti sejarah',finding:'Group2 mengintegrasikan perubahan fungsi bangunan lintas waktu; group1 membedakan autentisitas cetakan dan akurasi keterangan yang ditulis belakangan.'}
].map(p=>({...p,score:jaccard(sets[p.a-1],p.scope==='internal'?sets[p.b-1]:oldsets[p.b-1]),verdict:'TEMA_MIRIP_BUKAN_DUPLIKAT'}));
for(const r of reconciliation) {
 const records=[];
 function historical(x,location='') {if(!x||typeof x!=='object')return;if(('before'in x||'sebelum'in x)&&('after'in x||'sesudah'in x))records.push({location,record:x});for(const [k,v]of Object.entries(x))historical(v,`${location}.${k}`);}
 historical(sources[r.topic].audit2);
 r.historical_author_audit.records=records.map(({location,record})=>{
  const after=record.after??record.sesudah,before=record.before??record.sebelum;
  const matches=[];
  function find(x,p='') {if(eq(x,after))matches.push(p);if(x&&typeof x==='object')for(const [k,v]of Object.entries(x))find(v,`${p}.${k}`);}
  find(sources[r.topic].group2);
  return {location,record,before,after,after_matches_author_paths:matches,after_verified:matches.length>0,before_verified:false,reason:'Draf sebelum revisi penyusun tidak tersedia; nilai after dicocokkan langsung ke group2 penyusun, bukan dianggap diff group2-final2.'};
 });
 assert(r.source_revision_records.every(x=>x.verified),'Every source revision record must match an actual diff');
 const matched=new Set(r.source_revision_records.flatMap(x=>x.actual_matches.map(y=>`${y.source_index}:${y.field}`)));
 assert(r.group2_to_final2.changes.every(x=>matched.has(`${x.source_index}:${x.field}`)),'Every actual source diff must be logged');
}
const afterHash=Object.fromEntries(protectedFiles.map(n=>[n,hash(n)]));assert.deepEqual(afterHash,beforeHash);
const summary={questions:120,options:480,hots:90,non_hots:30,redesigned_questions:5,applied_patches:patchLog.filter(p=>p.status==='DITERAPKAN').length,replaced_downgrade_patches:patchLog.filter(p=>p.status!=='DITERAPKAN').length,changes_from_final2:{fields:individual.reduce((n,x)=>n+x.changes_from_final2.length,0),items:individual.filter(x=>x.changes_from_final2.length).length},changes_from_author:{fields:individual.reduce((n,x)=>n+x.changes_from_author.length,0),items:individual.filter(x=>x.changes_from_author.length).length},source_group2_to_final2:{fields:reconciliation.reduce((n,x)=>n+x.group2_to_final2.fields,0),items:reconciliation.reduce((n,x)=>n+x.group2_to_final2.items,0)},source_revision_records_found:reconciliation.reduce((n,x)=>n+x.source_revision_records.length,0),source_revision_records_matched:reconciliation.reduce((n,x)=>n+x.source_revision_records.filter(y=>y.verified).length,0)};
const references={tanggal:'2026-12-01',scope:'Integrasi final group2; tidak ada fetch independen pada sesi integrator.',provenance:[{kind:'LAPORAN_PARENT_EKSTERNAL_BUKAN_BUKTI_FETCH_LOKAL_INTEGRATOR',date:'2026-12-01',url:'https://www.ruangguru.com/blog/wp-json/wp/v2/posts/2842',http_status:200,artifact:'cmd-1796095279714.txt',before_authoring:'2026-12-01T03:21:22.993Z',parent_report:'Parent melaporkan fetch HTTP200 dan membaca contoh nyata sebelum authoring.',examples:['Si gadis kecil adalah orang yang sangat penting dalam cerita ini. Jelaskan mengapa dia penting di dalam semua kejadian cerita itu?','Evaluasi slogan “Sehat cerdas dan pintar karena makan ikan”: berlebihan karena ikan bukan satu-satunya faktor.'],integrator_read_artifact_directly:false},{kind:'LAPORAN_SUBTASK_EKSTERNAL',http_status:503,message:'no healthy upstream',success:false},{kind:'LAPORAN_PENYUSUN_IDE',http_status:200,independent_author_fetch:true,integrator_independent_fetch:false,evidence:'Detail asli lengkap pada embedded_sources.ide.references2; integrator hanya membaca rekaman lokal.'}],local_direct_evidence:{files_read:protectedFiles,sha256:beforeHash,agents:'../../AGENTS.md',curriculum:'../../docs/materi-topik.csv baris 50–52',scope:'Berkas lokal dibaca langsung oleh proses. Isi laporan web tetap laporan eksternal, bukan observasi HTTP integrator.'},embedded_sources:Object.fromEntries(topics.map(t=>[t,{references2:sources[t].references2}])),authoring:'Stimulus asesmen rekaan; tidak menyalin stimulus group1. Contoh eksternal adalah acuan tuntutan penalaran, bukan sumber jawaban.',limits:'Audit editorial berbantuan AI, bukan psikometrik, panel pakar manusia, atau pemeriksaan plagiarisme internet.'};
const audit={tanggal:'2026-12-01',status:'LULUS_VALIDATOR_STRUKTUR_DAN_REKONSILIASI; penilaian semantik editorial AI',summary,individual,options,hots,patches:patchLog,reconciliation,validation:{schema_parity_all_group1_fields:true,bank_codes_absent:true,quotas,question_type_aliases:{PG_KOMPLEKS_MA:'PGK_MA',PG_KOMPLEKS_KATEGORI:'PGK_KATEGORI'},ma_combinations:ma,categoryMappings,category_ratio_not_forced:true,clue_under_100_words:true,duplicates:{method:'NFKC, lowercase id-ID, tanda baca menjadi spasi; exact normalized, lalu Jaccard himpunan kata. Near >=0.65; kandidat tema 0.30–<0.65. Tidak mengklaim deteksi semantik berbasis embedding.',pairsInternal,pairsCross,exact,near,thematic,maxInternal,maxCross},source_hashes_before:beforeHash,source_hashes_after:afterHash,sources_unchanged:true},embedded_sources:sources,limits:['Audit individual nonrevisi mengintegrasikan telaah independen yang tersedia; tidak diklaim sebagai pembacaan manusia baru. Lima desain baru memiliki audit ulang 20 opsi aktual.','Setiap diff field memuat nilai before/after lengkap terhadap final2 maupun group2 penyusun. Rekaman historis yang draf before-nya tidak tersedia tidak disahkan sebagai perubahan terbukti.','Kesulitan, HOTS dan kemiripan tema bersifat editorial AI, bukan pengukuran psikometrik atau jaminan bebas semua duplikasi semantik.']};
audit.validation.duplicates.theme_pairs_editorial=themePairs;
audit.validation.source_revision_coverage_complete=true;
audit.validation.group1_scope='Hanya baca struktur dan perbandingan duplikasi/tema; tidak digunakan untuk authoring ulang.';
for(const [n,x]of Object.entries({'group2.json':output,'references2.json':references,'audit2.json':audit}))fs.writeFileSync(path.join(root,n),JSON.stringify(x,null,2)+'\n');
assert.deepEqual(Object.fromEntries(protectedFiles.map(n=>[n,hash(n)])),beforeHash);
for(const n of ['group2.json','references2.json','audit2.json'])assert.deepEqual(read(n),({'group2.json':output,'references2.json':references,'audit2.json':audit})[n]);
console.log(JSON.stringify({status:'PASS',summary,duplicates:audit.validation.duplicates,quotas},null,2));
