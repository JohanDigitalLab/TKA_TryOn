// Helper integrasi/validasi saja; seluruh revisi konten di bawah ditulis manual.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const dir = __dirname;
const read = name => JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'));
const parts = [1,2,3,4].map(n => read(`part${n}.json`));
const prior = [1,2,3,4].map(n => read(`part${n}-audit.json`));
const hashes = [1,2,3,4].flatMap(n => [`part${n}.json`, `part${n}-audit.json`]).map(name => ({name, sha256:require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(dir,name))).digest('hex')}));
const group = parts.flat();
const revisions = [];
function revise(n, fields, reason) {
  const q = group[n-1];
  const before = Object.fromEntries(Object.keys(fields).map(k => [k,q[k]]));
  Object.assign(q, fields);
  revisions.push({urutan:n, temuan:reason, sebelum:before, sesudah:fields});
}
revise(19, {
 stimulus:"Transkrip rapat radio sekolah:\nKetua: 'Episode Senin berisi wawancara alumni, direkam Jumat.'\nEditor: 'Jumat studio dipakai. Saya dapat merekam Sabtu, tetapi alumni hanya tersedia Jumat melalui panggilan suara.'\nKetua: 'Gunakan cara yang sesuai ketersediaan alumni tanpa memakai studio Jumat. Hari berikutnya khusus untuk penyuntingan. Jadwal tayang tidak berubah.'",
 pembahasan:"Alumni hanya tersedia Jumat melalui panggilan suara, sehingga usul merekam Sabtu tidak dapat dipilih. Hari sesudah perekaman adalah Sabtu untuk penyuntingan, sedangkan jadwal tayang awal tetap Senin.",
 telaah_hots:"Keputusan akhir tidak lagi menyajikan jadwal lengkap yang dapat disalin. Siswa harus menghubungkan kendala alumni, larangan penggunaan studio, acuan hari berikutnya, dan jadwal tayang awal untuk membedakan usul dari keputusan. Ini analisis C4."
}, "Versi awal memuat seluruh jawaban B dalam satu ujaran terakhir sehingga dapat dijawab dengan retrieval; keputusan diubah menjadi rujukan antarinformasi yang harus direkonstruksi.");
revise(56, {
 stimulus:"Papan kawasan satwa: Tim menanam kembali pohon pakan di lahan bekas kebakaran. Di zona lain, tim mendampingi perkembangbiakan satwa yang jumlahnya menurun. Pengelola memasukkan kedua pekerjaan itu ke program konservasi. Pengunjung dilarang memberi makan satwa; kandang perawatan hanya dipakai sementara sebelum satwa yang siap dilepasliarkan kembali.",
 pertanyaan:"Penyunting merangkum konservasi sebagai 'menyimpan satwa di kandang'. Ringkasan pengganti mana yang mencakup hubungan tujuan kedua pekerjaan tim tanpa menyamakan sarana sementara dengan keseluruhan program?",
 bukti_hots:"Menganalisis fungsi penanaman pohon pakan, pendampingan perkembangbiakan, dan kandang sementara untuk menyusun cakupan konservasi; definisi jawaban tidak diberikan langsung.",
 pembahasan:"Penanaman pohon pakan memulihkan tempat hidup satwa, sedangkan pendampingan perkembangbiakan membantu pemulihan jumlahnya. Kandang hanyalah sarana sementara. C mencakup dua tujuan itu tanpa menyempitkan konservasi menjadi penyimpanan satwa.",
 option_review:["Kandang sementara tidak mencakup pemulihan lahan dan perkembangbiakan; jumlah hewan dalam kandang bukan tujuan yang dinyatakan.","Pekerjaan tim justru melibatkan manusia; larangan memberi makan tidak berarti menghentikan semua kegiatan di semua tempat.","Menautkan penanaman pohon pakan pada tempat hidup dan perkembangbiakan pada pemulihan jumlah satwa.","Memberi makan dilarang dan tidak mewakili pemulihan lahan maupun perkembangbiakan."],
 telaah_hots:"C4 substantif: dua kegiatan konkret harus dipetakan ke dua lingkup tujuan, lalu dibedakan dari sarana kandang yang sementara. Jawaban bukan lagi parafrasa definisi eksplisit."
}, "Definisi konservasi pada versi awal hampir sama dengan opsi C; diganti bukti kegiatan yang harus dianalisis untuk menentukan cakupan istilah.");
revise(60, {
 stimulus:"Dua catatan pembaca tentang novel yang sama. Rini: 'Tokoh menyebut dirinya berani, tetapi selalu mengganti topik ketika ayahnya dibicarakan; sebelum mengetuk pintu rumah, ia tiga kali merapikan tali tas.' Damar: 'Ringkasan tokoh pada sampul hanya berbunyi seorang anak pemberani. Bagiku, penggambaran dalam cerita jauh lebih hidup daripada ringkasan itu.'",
 pertanyaan:"Alasan manakah yang paling kuat mempertahankan arti hidup pada penilaian Damar setelah kedua catatan dibandingkan?",
 options:["bernapas, karena setiap tokoh pasti manusia nyata","ramai, karena novel harus memiliki banyak tokoh","terasa nyata, karena pertentangan pengakuan berani dengan perilaku menghindar dan gerakan berulang memperlihatkan keraguan yang tidak tercakup label pada sampul","berumur panjang, karena cerita bergerak lambat"],
 pembahasan:"Ucapan berani tidak sepenuhnya sejalan dengan pengalihan topik dan tindakan merapikan tas berulang. Pertentangan serta rincian perilaku memberi lapisan batin yang tidak ditampilkan label pemberani pada sampul. Hidup berarti terasa nyata, bukan hidup biologis.",
 option_review:["Catatan membandingkan cara penggambaran tokoh fiksi, bukan membuktikan manusia nyata yang bernapas.","Tidak ada informasi banyaknya tokoh; keramaian tidak menjelaskan rincian perilaku dan label sampul.","Menautkan bukti ucapan, perilaku, dan perbandingan ringkasan untuk menjelaskan kesan tokoh yang berlapis dan terasa nyata.","Tidak ada informasi umur tokoh atau kelambatan alur pada kedua catatan."],
 bukti_hots:"Menganalisis pertentangan pengakuan dan perilaku serta membandingkannya dengan label satu dimensi untuk menguji makna evaluatif hidup.",
 telaah_hots:"Siswa harus membandingkan dua representasi tokoh dan menghubungkan beberapa detail yang berlawanan. Arti hidup dijustifikasi oleh struktur penggambaran, bukan sekadar sinonim kiasan yang sudah dijelaskan. C4."
}, "Versi awal memberi penjelasan langsung kesan batin tokoh; bukti diubah menjadi detail yang perlu dibandingkan dengan ringkasan satu dimensi.");
revise(159, {
 stimulus:group[158].stimulus.replace('ruang sudah dipesan pukul 08.00–12.00.', 'durasi pentas tari tetap tiga puluh menit dan ruang sudah dipesan pukul 08.00–12.00.'),
 pembahasan:"Perubahan jam memicu pemeriksaan benturan. Pentas baru berlangsung 09.00–09.30, seluruhnya dalam pemesanan 08.00–12.00, sehingga pemeriksaan ruang tidak wajib diulang. Permintaan perubahan tetap bukan pengesahan versi akhir."
}, "Jam mulai saja tidak memastikan seluruh pemakaian berada dalam rentang pesanan; durasi ditambahkan agar opsi B tidak bergantung asumsi.");
// Validasi tidak menulis/menghasilkan soal baru.
const required = ['theme','topic','difficulty','question_type','stimulus','pertanyaan','options','kunci','categories','clue','estimate_minutes','cognitive_level','bukti_hots','pembahasan','option_review','telaah_hots'];
const letters = ['A','B','C','D'];
const count = (items,key) => items.reduce((r,q)=>(r[q[key]]=(r[q[key]]||0)+1,r),{});
assert.equal(group.length,160);
const seen = new Set();
for (const [i,q] of group.entries()) {
 for(const f of required) assert.ok(Object.hasOwn(q,f), `${i+1}: ${f}`);
 assert.deepEqual(Object.keys(q).sort(), [...required].sort());
 assert.equal(q.theme,'Menemukan informasi');
 for(const f of ['topic','stimulus','pertanyaan','clue','bukti_hots','pembahasan','telaah_hots']) assert.ok(typeof q[f]==='string'&&q[f].trim());
 assert.equal(q.options.length,4); assert.equal(q.option_review.length,4);
 assert.equal(new Set(q.options).size,4);
 for(const s of [...q.options,...q.option_review]) assert.ok(typeof s==='string'&&s.trim());
 for(const s of q.options) assert.ok(!/^\s*[A-D][.)]\s/.test(s));
 assert.ok(q.clue.trim().split(/\s+/).length<100);
 assert.ok(Number.isFinite(q.estimate_minutes)&&q.estimate_minutes>0);
 assert.ok((q.difficulty==='MUDAH'?['C2','C3']:['C4','C5']).includes(q.cognitive_level));
 assert.ok(['MUDAH','SEDANG','SULIT'].includes(q.difficulty));
 assert.ok(['PG_TUNGGAL','PGK_MA','PGK_KATEGORI'].includes(q.question_type));
 if(q.question_type==='PGK_KATEGORI') {
  assert.equal(q.categories.length,2); assert.equal(new Set(q.categories).size,2);
  assert.deepEqual(Object.keys(q.kunci).sort(),letters);
  for(const v of Object.values(q.kunci)) assert.ok(q.categories.includes(v));
 } else {
  assert.deepEqual(q.categories,[]);
  assert.ok((q.question_type==='PG_TUNGGAL'?/^[A-D]$/:/^[A-D](,[A-D]){1,3}$/).test(q.kunci));
  assert.equal(new Set(q.kunci.split(',')).size,q.kunci.split(',').length);
 }
 const norm=q.stimulus.normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
 assert.ok(!seen.has(norm),`Stimulus duplikat ${i+1}`); seen.add(norm);
}
const topics = [...new Set(group.map(q=>q.topic))]; assert.equal(topics.length,4);
const distribution = {};
for(const topic of topics) {
 const qs=group.filter(q=>q.topic===topic); assert.equal(qs.length,40);
 distribution[topic]={jumlah:40,kesulitan:count(qs,'difficulty'),jenis:count(qs,'question_type'),kognitif:count(qs,'cognitive_level'),kuota:{}};
 for(const [d,expected] of Object.entries({MUDAH:[6,2,2],SEDANG:[12,4,4],SULIT:[6,2,2]})) {
 const actual=['PG_TUNGGAL','PGK_MA','PGK_KATEGORI'].map(t=>qs.filter(q=>q.difficulty===d&&q.question_type===t).length);
 assert.deepEqual(actual,expected); distribution[topic].kuota[d]=Object.fromEntries(['PG_TUNGGAL','PGK_MA','PGK_KATEGORI'].map((t,i)=>[t,actual[i]]));
 }
}
const ma = group.filter(q=>q.question_type==='PGK_MA');
const maLengths = ma.reduce((r,q)=>(r[q.kunci.split(',').length]=(r[q.kunci.split(',').length]||0)+1,r),{});
assert.ok(Object.keys(maLengths).length>1);
const categoryPatterns = group.filter(q=>q.question_type==='PGK_KATEGORI').reduce((r,q)=>{const n=Object.values(q.kunci).filter(v=>v===q.categories[0]).length;const k=`${n}:${4-n}`;r[k]=(r[k]||0)+1;return r;},{});
assert.ok(Object.keys(categoryPatterns).length>1);
const individual = group.map((q,i)=>({
 urutan:i+1, sumber:`part${Math.floor(i/40)+1}.json`, urutan_sumber:i%40+1,
 topic:q.topic,difficulty:q.difficulty,question_type:q.question_type,kunci_diverifikasi:q.kunci,
 bukti_verifikasi:q.pembahasan,
 audit_opsi:q.options.map((text,j)=>({opsi:letters[j],teks:text,hasil:q.question_type==='PGK_KATEGORI'?q.kunci[letters[j]]:(q.kunci.split(',').includes(letters[j])?'Benar':'Salah'),alasan_spesifik:q.option_review[j]})),
 audit_kognitif:{level:q.cognitive_level,hots:q.difficulty!=='MUDAH',operasi:q.bukti_hots,telaah:q.telaah_hots},
 ambiguitas: i===158?'Durasi tiga puluh menit ditambahkan; seluruh rentang pentas kini diketahui.':'Tidak ditemukan konflik kunci atau jawaban alternatif yang setara berdasarkan batas stimulus; keputusan editorial, bukan hasil uji peserta.',
 revisi_final:revisions.filter(r=>r.urutan===i+1).map(r=>r.temuan),
 putusan:'Lulus audit editorial final'
}));
assert.equal(individual.length,160);assert.equal(individual.flatMap(x=>x.audit_opsi).length,640);
const audit = {
 tanggal:'2026-12-01',metode:'Seluruh stimulus, pertanyaan, 640 opsi, kunci, pembahasan, option_review, bukti_hots dan telaah_hots dibaca independen dari empat part sebelum memeriksa audit sebelumnya. Revisi konten ditulis manual, helper hanya menerapkan revisi eksplisit, menggabungkan, memvalidasi dan menserialisasi catatan. Bukti dan alasan spesifik final disertakan per opsi; pengulangan alasan dari keluaran soal merupakan dokumentasi hasil cek, bukan uji otomatis kebenaran semantik.',
 lingkup:'Hanya part1..4.json dan part1..4-audit.json; references1.json tidak diperlukan. Tidak membaca generator lama, bank SD, aplikasi, DB atau workbook. Part sumber tidak diubah.',
 ringkasan:{soal:160,opsi:640,audit_individual:160,opsi_diaudit:640,stimulus_unik:seen.size,revisi_soal:revisions.length,kunci_diubah:0,hots_editorial:120,non_hots:40,kesulitan:count(group,'difficulty'),jenis:count(group,'question_type'),kognitif:count(group,'cognitive_level'),jumlah_kunci_ma:maLengths,pola_kategori:categoryPatterns},
 distribusi_per_topik:distribution,
 hasil_validasi_mekanis:{status:'LULUS',jumlah_dan_urutan:true,fields_tepat_tanpa_kode_id:true,empat_opsi_string_tanpa_label:true,empat_alasan_spesifik:true,format_kunci:true,categories:true,clue_kurang_100_kata:true,estimasi_positif:true,kuota_seluruh_topik:true,kognitif_sesuai_kesulitan:true,stimulus_unik_normalisasi_lintas_topik:true,kunci_ma_bervariasi:true,kategori_tidak_selalu_dua_dua:true,audit_mencakup_640_opsi:true},
 audit_substantif:{kunci:'Tidak ditemukan kunci salah setelah membaca isi; tidak ada kunci yang diubah.',kognitif:'40 mudah C2/C3 non-HOTS secara jujur. 120 sedang/sulit dinilai C4/C5 editorial; nomor 19, 56, 60 diperkuat agar tidak cukup menyalin ujaran atau definisi langsung.',genre:'Ada pengumuman, poster, wawancara, dialog/drama/cerita, resensi, editorial, laporan, tabel, piktogram, diagram batang, alur dan prosedur. Teks fungsional informatif dan prosedural dominan; ini bukan pemerataan genre sastra.',keunikan:'160 stimulus berbeda secara tekstual. Ada kemiripan motif lintas topik (arsip, antologi, izin publikasi, aksesibilitas, kunjungan versus orang unik, laporan berlebihan). Bukti, angka, pelaku dan tugas berbeda; tidak diklaim bebas kemiripan konseptual.',ambiguity:'Nomor 159 ditambah durasi pentas. Kategori tidak didukung dibaca sebagai ketidakcukupan bukti, bukan otomatis salah faktual. Tidak ditemukan opsi alternatif setara dalam pembacaan final.',kualitas_distraktor:'Setiap opsi dicek terhadap stimulus. Sebagian pengecoh mudah sengaja literal; sejumlah pengecoh sedang/sulit ekstrem dan opsi benar lebih panjang sehingga berpotensi memberi petunjuk bentuk.'},
 catatan_revisi:revisions,
 jejak_sumber:hashes,
 audit_parts_dibaca:prior.map((a,i)=>({berkas:`part${i+1}-audit.json`,fields:Object.keys(a)})),
 keterbatasan:['Belum empiris: belum ada uji coba siswa, indeks kesukaran, daya pembeda, reliabilitas, waktu pengerjaan nyata, atau analisis fungsi pengecoh.','Label sedang/sulit dan C4/C5 adalah penilaian editorial; soal C4 sederhana tetap dapat lebih mudah daripada perkiraan.','Sebagian besar konteks sekolah, administrasi, literasi data dan prosedur; variasi genre dan konteks belum seimbang.','Kemiripan pola argumentasi batas bukti/gerbang izin berulang meskipun stimulus tidak duplikat.','Sejumlah soal tabel menggunakan rasio dan agregasi; beban numerasi perlu diuji pada sasaran SMP.','Audit bukan penilaian panel ahli eksternal atau pengujian bias/DIF.'],
 audit_individual:individual
};
fs.writeFileSync(path.join(dir,'group1.json'),JSON.stringify(group,null,2)+'\n');
fs.writeFileSync(path.join(dir,'audit1.json'),JSON.stringify(audit,null,2)+'\n');
assert.deepEqual(read('group1.json'),group);assert.equal(read('audit1.json').audit_individual.length,160);
for(const h of hashes) assert.equal(require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(dir,h.name))).digest('hex'),h.sha256);
console.log(JSON.stringify({status:'LULUS',...audit.ringkasan,distribusi_per_topik:distribution,sumber_tidak_diubah:true},null,2));
