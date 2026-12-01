const fs = require('node:fs');
const path = require('node:path');
const dir = __dirname;
const read = name => JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'));
const write = (name, value) => fs.writeFileSync(path.join(dir, name), JSON.stringify(value, null, 2) + '\n');
const topics = [1,2,3,4].map(t => read(`topic${t}-group1.json`));
const audits = [1,2,3,4].map(t => read(`audit-topic${t}-group1.json`));
const changes = new Map();
function edit(t,n,field,after,reason) {
 const q=topics[t-1][n-1]; const before=structuredClone(q[field]);
 if(JSON.stringify(before)===JSON.stringify(after)) return;
 const id=(t-1)*40+n;
 if(!changes.has(id)) changes.set(id,[]);
 changes.get(id).push({field,before,after,reason}); q[field]=after;
}
function replace(t,n,field,oldText,newText,reason) {
 const text=topics[t-1][n-1][field];
 if(!text.includes(oldText)) throw Error(`Teks koreksi tidak ditemukan ${t}/${n}/${field}`);
 edit(t,n,field,text.replace(oldText,newText),reason);
}
replace(3,17,'stimulus','setiap kotak mewakili 2 pendaftar','setiap huruf K atau L mewakili 2 pendaftar','Legenda harus merujuk simbol huruf yang benar-benar ditampilkan, bukan kotak.');
edit(4,2,'pertanyaan','Tindakan paling akhir dalam urutan mencuci tangan tersebut adalah ....','Membatasi urutan yang ditanya pada mencuci tangan, bukan kegiatan makan sesudahnya.');
edit(4,4,'pertanyaan','Kegiatan yang dilakukan tepat sehari setelah pembagian peran adalah ....','Memastikan hari berikutnya, bukan sembarang hari setelah pembagian peran.');
replace(4,30,'stimulus','tunggu sampai cat kering','tunggu beberapa waktu','Pemeriksaan menentukan kekeringan; petunjuk tidak boleh mengandaikan hasil pemeriksaan lebih dahulu.');
const drying=topics[3][29].options.slice(); drying[1]='Memeriksa cat uji setelah lukisan diletakkan di rak dan ditunggu beberapa waktu.';
edit(4,30,'options',drying,'Menyelaraskan opsi dengan tahap menunggu sebelum pemeriksaan kekeringan.');
edit(4,31,'clue','Sesudah perubahan letak, telusuri kembali tahap penomoran dan pemeriksaan sebelum pencetakan.','Yang diulang ialah penomoran dan pemeriksaan, bukan dua pemeriksaan.');
edit(4,8,'clue','Periksa setiap tindakan berdasarkan tahap yang diperlukan dalam petunjuk.','Menghilangkan pemberitahuan jumlah jawaban benar.');
edit(4,24,'clue','Pisahkan tahap yang sudah selesai dari tahap yang masih perlu dilakukan.','Menghilangkan pemberitahuan jumlah jawaban benar.');
let opts=topics[0][23].options.slice(); opts[1]='Kartu pengamatan diletakkan di pintu masuk.';
edit(1,24,'options',opts,'Memperbaiki desain pilihan majemuk agar terdapat lebih dari satu pernyataan benar.');
edit(1,24,'answers',['B','D'],'Opsi B yang diperbaiki dan D sama-sama didukung secara eksplisit.');
edit(1,24,'pembahasan','Kartu pengamatan berada di pintu masuk dan jahe ditanam pada petak utara, sehingga B dan D sesuai. Kunyit berada di selatan dan pengunjung dilarang memetik sendiri.','Menyelaraskan pembahasan dengan perbaikan opsi B.');
audits[0][23].option_reviews[1]={option:'B',verdict:'Benar',reasoning:'Kartu pengamatan di pintu masuk dinyatakan secara eksplisit dalam stimulus.'};
opts=topics[2][25].options.slice(); opts[2]='Jika hasil ditemukan, pengguna membaca arti dan contoh sebelum selesai.';
edit(3,26,'options',opts,'Mengganti pengecoh tidak masuk akal dengan pernyataan benar agar pilihan majemuk sungguh memiliki beberapa jawaban.');
edit(3,26,'answers',['C','D'],'Cabang ditemukan mendukung C dan cabang tidak ditemukan mendukung D.');
edit(3,26,'pembahasan','Jika hasil ditemukan, alur menuju membaca arti dan contoh lalu selesai. Jika hasil belum ditemukan, pengguna memeriksa ejaan sebelum mengetik ulang. Karena itu C dan D benar; A melompati pemeriksaan dan B membalik urutan.','Menyelaraskan uraian dengan kedua cabang dan kunci baru.');
audits[2][25].option_reviews[2]={option:'C',verdict:'Benar',reasoning:'Cabang Ya mengarah ke membaca arti dan contoh sebelum selesai.'};
const oldReview=audits[0][33].option_reviews[2].reasoning;
audits[0][33].option_reviews[2].reasoning='Opsi memberi batas poster 23 Juli, padahal poster tetap paling lambat 22 Juli. Mengirim puisi sebelum 20 Juli masih boleh; tanggal lebih awal itu sendiri bukan pelanggaran.';
const guides=[
 'Apakah setiap pilihanmu didukung rincian yang tertulis, tanpa menukar pelaku, waktu, tempat, atau ketentuan?',
 'Apakah arti pilihanmu cocok ketika dimasukkan kembali ke kalimat dan sesuai konteks, bukan hanya mirip bunyinya?',
 'Apakah pilihanmu sesuai judul, satuan, legenda, dan seluruh data yang relevan tanpa menambahkan dugaan penyebab?',
 'Apakah pilihanmu mempertahankan urutan, prasyarat, serta cabang kondisi yang berlaku pada tahap tersebut?'
];
// Seluruh check diseragamkan menjadi pemeriksaan mandiri tanpa kunci/jumlah jawaban.
for(let t=1;t<=4;t++) for(let n=1;n<=40;n++) {
 const q=topics[t-1][n-1];
 const suffix=q.question_type==='PGK_MA'?' Periksa setiap opsi secara terpisah.':q.question_type==='PGK_KATEGORI'?' Nilai setiap pernyataan secara mandiri; jangan menebak pola kategori.':'';
 edit(t,n,'check',guides[t-1]+suffix,'Penyuntingan pedagogis: pemeriksaan mandiri tanpa membocorkan huruf kunci, jumlah jawaban, atau pola kategori; bukan klaim seluruh check awal salah.');
}
const article=fs.readFileSync(path.join(dir,'reference-group1-article.txt'),'utf8');
const start=article.indexOf('Jakarta, Kemendikbud');
const end=article.indexOf('(Desliana Maulipaksi)',start);
if(start<0||end<0) throw Error('Batas isi artikel tidak ditemukan');
const body=article.slice(start,end+'(Desliana Maulipaksi)'.length);
fs.writeFileSync(path.join(dir,'reference-group1-article-body.txt'),body+'\n');
const refs=read('reference-group1.json');
const ref=refs.find(r=>r.local_text==='reference-group1-article.txt');
if(!ref) throw Error('Referensi artikel tidak ditemukan');
ref.excerpt=body.slice(0,1500);
ref.local_article_body='reference-group1-article-body.txt';
ref.conceptual_use={read_complete:true,concepts:['Pembiasaan jujur, disiplin, kerja keras, dan gotong royong di lingkungan belajar.','Kegiatan belajar kreatif dan peran guru dalam pendidikan karakter.'],application:'Digunakan sebagai penguat kesesuaian konteks sekolah, kerja sama, disiplin mengikuti petunjuk, dan kegiatan kreatif yang telah hadir dalam bank soal; bukan sumber salinan stimulus. Tidak mengambil nama acara, angka peserta, atau kalimat artikel menjadi soal.',limitations:'Artikel pendidikan karakter, bukan standar asesmen atau bukti empiris tingkat kesulitan. Navigasi, komentar, dan teks placeholder laman tidak dipakai.'};
write('reference-group1.json',refs);
const items=[];
const demand=[
 ['Menemukan rincian langsung.','Mencocokkan beberapa rincian dan batas informasi.','Mengintegrasikan ralat, syarat, atau beberapa rincian yang bersaing.'],
 ['Menafsirkan kata dengan petunjuk konteks dekat.','Membedakan makna kontekstual dan kecocokan pemakaian.','Menimbang nuansa konteks; sebagian petunjuk masih eksplisit sehingga label sulit perlu uji coba.'],
 ['Membaca sel atau simbol langsung.','Membandingkan data dan menerapkan satuan/legenda.','Menggabungkan representasi dan membatasi kesimpulan sesuai cakupan data.'],
 ['Menemukan posisi langkah langsung.','Menelusuri urutan dan kondisi sederhana.','Memadukan revisi, dependensi, atau pengulangan bersyarat.']
];
for(let t=1;t<=4;t++) for(let n=1;n<=40;n++) {
 const index=(t-1)*40+n,q=topics[t-1][n-1],a=audits[t-1][n-1];
 const corrections=changes.get(index)||[];
 if(t===1&&n===34) corrections.push({field:'audit.option_reviews.C.reasoning',before:oldReview,after:a.option_reviews[2].reasoning,reason:'Batas lebih awal untuk puisi masih diperbolehkan; kesalahan penentu opsi C adalah batas poster.'});
 items.push({index,topic_index:n,master_code:1600+index,topic:q.topic,difficulty:q.difficulty,question_type:q.question_type,option_reviews:a.option_reviews,reasoning:corrections.some(c=>['options','answers','pembahasan'].includes(c.field))?q.pembahasan:a.reasoning,semantic_review:{key_check:'Kunci dicocokkan dengan dukungan stimulus pada keempat opsi; rincian alasan terdapat pada option_reviews.',ambiguity_check:'Ditelaah cakupan pertanyaan, pembatas konteks, dan syarat; perubahan yang diperlukan dicatat dalam corrections.',difficulty_assessment:demand[t-1][n<=10?0:n<=30?1:2],difficulty_status:'Penilaian editorial, belum dikalibrasi melalui respons siswa.'},corrections});
}
const questions=topics.flat();
const errors=[];const assert=(ok,msg)=>{if(!ok)errors.push(msg);};
const fields='topic difficulty question_type stimulus pertanyaan options categories answers clue pembahasan strategy check'.split(' ');
const typeNames=['PG_TUNGGAL','PGK_MA','PGK_KATEGORI'];
const topicNames=['Informasi tersurat','Makna kata dan istilah','Membaca tabel dan diagram','Urutan dan langkah'];
const distributions=[];const patterns={};
assert(questions.length===160,'Jumlah soal bukan 160');
questions.forEach((q,i)=>{
 const tag=`Soal ${i+1}`;
 assert(JSON.stringify(Object.keys(q).sort())===JSON.stringify(fields.slice().sort()),tag+' field tidak tepat');
 for(const f of fields.filter(f=>!['options','categories','answers'].includes(f))) assert(typeof q[f]==='string'&&q[f].trim().length>0,tag+' teks '+f);
 assert(q.topic===topicNames[Math.floor(i/40)],tag+' urutan topik');
 assert(q.difficulty===((i%40)<10?'MUDAH':(i%40)<30?'SEDANG':'SULIT'),tag+' tingkat');
 assert(typeNames.includes(q.question_type),tag+' jenis');
 assert(Array.isArray(q.options)&&q.options.length===4&&q.options.every(x=>typeof x==='string'&&x.trim()&&!/[\r\n]/.test(x)),tag+' opsi');
 assert(new Set(q.options).size===4,tag+' opsi duplikat');
 assert(q.clue.trim().split(/\s+/).length<100,tag+' clue terlalu panjang');
 assert(Array.isArray(q.categories)&&[0,2].includes(q.categories.length),tag+' kategori');
 assert(Array.isArray(q.answers)&&q.answers.length>0,tag+' jawaban');
 if(q.question_type==='PGK_KATEGORI') {
  assert(q.categories.length===2&&new Set(q.categories).size===2,tag+' label kategori');
  assert(q.answers.length===4&&q.answers.every(x=>q.categories.includes(x)),tag+' jawaban kategori');
  const pattern=q.answers.map(x=>q.categories.indexOf(x)).join('');patterns[pattern]=(patterns[pattern]||0)+1;
 } else {
  assert(q.categories.length===0,tag+' kategori harus kosong');
  assert(q.answers.every(x=>/^[ABCD]$/.test(x))&&new Set(q.answers).size===q.answers.length,tag+' huruf kunci');
  if(q.question_type==='PG_TUNGGAL') assert(q.answers.length===1,tag+' kunci tunggal');
 }
 const a=items[i];
 assert(a.index===i+1&&a.master_code===1601+i&&a.topic_index===i%40+1,tag+' pemetaan audit');
 assert(a.option_reviews.length===4&&a.option_reviews.every((r,j)=>r.option==='ABCD'[j]&&typeof r.reasoning==='string'&&r.reasoning.length>0),tag+' ulasan opsi');
 a.option_reviews.forEach((r,j)=>{
  const expected=q.question_type==='PGK_KATEGORI'?q.answers[j]:q.answers.includes('ABCD'[j])?'Benar':'Salah';
  assert(r.verdict.toLowerCase()===expected.toLowerCase(),tag+' verdict '+r.option+' tidak selaras: '+r.verdict+'/'+expected);
 });
 assert(typeof a.reasoning==='string'&&a.reasoning.length>0&&Array.isArray(a.corrections),tag+' audit tidak lengkap');
});
for(let t=0;t<4;t++) for(const [difficulty,lo,hi,expected] of [['MUDAH',0,10,[6,2,2]],['SEDANG',10,30,[12,4,4]],['SULIT',30,40,[6,2,2]]]){
 const slice=topics[t].slice(lo,hi);const counts=Object.fromEntries(typeNames.map(k=>[k,slice.filter(q=>q.question_type===k).length]));
 assert(typeNames.every((k,i)=>counts[k]===expected[i]),`Distribusi ${t+1}/${difficulty}`);
 distributions.push({topic:topicNames[t],difficulty,total:slice.length,counts,ratio:'60/20/20'});
}
const unique=new Set(questions.map(q=>q.stimulus.normalize('NFKC').replace(/\s+/g,' ').trim())).size;
assert(unique===160,'Stimulus tidak unik');
assert(Object.keys(patterns).some(p=>p.split('').filter(x=>x==='0').length!==2),'Semua kategori berpola 2/2');
const audit={metadata:{scope:'Hanya folder sd520-bahasa-indonesia; tidak membaca generator indonesian.mjs atau matematika, tidak mengubah aplikasi, DB, workbook.',master_code_range:[1601,1760],method:'Pembacaan semantik seluruh 160 soal dan 640 opsi, mempertahankan alasan audit dasar yang masih tepat, koreksi terarah dengan before/after; validasi struktural dilakukan terpisah.',reference:ref.url,reference_use:ref.conceptual_use,limitations:['Kesulitan bersifat editorial, belum ada uji empiris atau kalibrasi psikometrik.','Konteks sekolah cukup dominan dan format pemeriksaan mandiri distandardisasi; 160 stimulus unik tidak berarti 160 genre berbeda.','Topik makna kata tingkat sulit masih memiliki petunjuk eksplisit dan beberapa pengecoh relatif mudah; label sulit tidak diklaim teruji.']},summary:{questions:160,options_reviewed:640,items_with_corrections:items.filter(x=>x.corrections.length).length,field_corrections:items.reduce((s,x)=>s+x.corrections.length,0),substantive_item_indices:items.filter(x=>x.corrections.some(c=>c.field!=='check')).map(x=>x.index),editorial_note:'Semua check disunting sebagai pemeriksaan mandiri; ini dipisahkan dari temuan substantif, bukan 160 kesalahan kunci.',variety_review:'Empat fokus kompetensi, variasi rincian eksplisit, makna kontekstual, tabel/diagram, alur/percabangan. Distribusi bentuk per tingkat diverifikasi; kategori tidak selalu 2/2.'},validation:{passed:errors.length===0,errors,total_questions:questions.length,total_option_reviews:items.reduce((s,a)=>s+a.option_reviews.length,0),unique_stimuli:unique,distributions,category_patterns:patterns,checks:['Field persis dan teks wajib','Empat opsi unik tanpa newline','Kategori dan format kunci','Clue kurang dari 100 kata','Urutan topik dan kesulitan','Rasio setiap tingkat setiap topik','Keunikan stimulus ternormalisasi','Pola kategori bervariasi','Pemetaan audit 1–160 dan 1601–1760','Empat ulasan dan keselarasan verdict/kunci']},items};
if(errors.length) {console.error(JSON.stringify(errors,null,2));process.exitCode=1;} else {
 topics.forEach((q,i)=>write(`topic${i+1}-group1.json`,q));
 write('group1.json',questions);write('audit-group1.json',audit);
 console.log(JSON.stringify(audit.summary,null,2));console.log(JSON.stringify(audit.validation,null,2));
}
