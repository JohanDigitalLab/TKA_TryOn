'use strict';
// Integrasi lokal saja: tidak melakukan HTTP, impor aplikasi, atau akses basis data.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const root = __dirname;
const read = n => JSON.parse(fs.readFileSync(path.join(root, n), 'utf8'));
const hash = n => crypto.createHash('sha256').update(fs.readFileSync(path.join(root, n))).digest('hex');
const clone = x => JSON.parse(JSON.stringify(x));
const norm = s => s.normalize('NFKC').toLocaleLowerCase('id-ID').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const letters = ['A', 'B', 'C', 'D'];
const outputs = ['group4.json', 'references4.json', 'audit4.json'];
const protectedFiles = fs.readdirSync(root).filter(n => /\.(json|cjs)$/.test(n) && !outputs.includes(n));
const beforeHashes = Object.fromEntries(protectedFiles.map(n => [n, hash(n)]));
const schema = ['theme','topic','difficulty','question_type','stimulus','pertanyaan','options','kunci','categories','clue','estimate_minutes','cognitive_level','bukti_hots','pembahasan','option_review','telaah_hots'];
const prior = [1,2,3].flatMap(n => {
  const rows = read(`group${n}.json`);
  rows.forEach((q,i) => assert.deepEqual(Object.keys(q), schema, `group${n} nomor ${i+1}: schema`));
  return rows;
});
const csv = fs.readFileSync(path.join(root, '../../docs/materi-topik.csv'), 'utf8');
assert(fs.readFileSync(path.join(root, '../../AGENTS.md'), 'utf8').trim());
const topics = {judul:'Kesesuaian judul dan isi',banding:'Membandingkan teks',terap:'Menerapkan isi bacaan'};
const originals = Object.fromEntries(Object.keys(topics).map(t => [t,read(`part4-${t}.json`)]));
const parts = clone(originals);
const authorAudits = Object.fromEntries(Object.keys(topics).map(t => [t,read(`audit4-${t}.json`)]));
const revisions = [];
function edit(t,n,patch,reason) {
  const q = parts[t][n-1];
  const changes = Object.fromEntries(Object.entries(patch).filter(([k,v]) => JSON.stringify(q[k]) !== JSON.stringify(v)).map(([k,v]) => [k,{before:clone(q[k]),after:clone(v)}]));
  assert(Object.keys(changes).length);
  Object.assign(q,patch);
  revisions.push({paket:t,nomor:n,alasan:reason,perubahan:changes});
}
// Perbaikan faktual dan kejelasan; nomor sumber dipertahankan.
{
 const q=parts.banding[12]; const o=[...q.options];
 o[3]='Petak Berkompos Menghasilkan Panen Lebih Banyak, Pengaruh Air Belum Dipisahkan.';
 edit('banding',13,{options:o},'Memperbaiki kolokasi judul tanpa mengubah batas inferensi atau kunci.');
}
{
 const q=parts.terap[3]; const o=[...q.options],r=[...q.option_review];
 o[2]='Pukul 09.00 tampak awan berlapis; jenisnya belum dapat dipastikan.';
 r[2]='Mencatat waktu dan bentuk yang benar-benar diamati serta menyatakan ketidakpastian tanpa menambah tebakan jenis.';
 edit('terap',4,{options:o,option_review:r,pembahasan:'C mempertahankan waktu dan bentuk hasil pengamatan serta jujur bahwa jenis awan belum dikenali.'},'Menghapus tebakan stratus yang tidak diberikan dalam kasus; tingkat tetap C3.');
}
{
 const q=parts.terap[11];
 edit('terap',12,{stimulus:q.stimulus.replace('Ruang bawah muat 18 orang;', 'Ruang bawah memiliki jalur keluar bebas dan dapat diakses kursi roda, serta muat 18 orang;').replace('Dua sesi di ruang bawah dapat diadakan, masing-masing 12 orang, dengan materi yang sama.','Fasilitator tersedia dua kali pada hari yang sama; materi dapat diulang tanpa mengurangi hak peserta. Ketua menganggap seluruh peserta harus selalu berada dalam satu sesi.')},'Akses ruang bawah kini eksplisit; siswa harus mengevaluasi asumsi satu sesi dan menyusun solusi pembagian, bukan menyalin solusi yang sudah disebut.');
}
edit('terap',22,{
 stimulus:'Catatan pengelola bank waktu: Kredit adalah pengakuan bantuan yang disepakati penerima sebelum pekerjaan, bukan ukuran seluruh kebaikan seseorang. Satu jam bantuan yang memenuhi ketentuan bernilai satu kredit. Catatan harus dapat diperiksa; pujian penerima tidak selalu merupakan bukti persetujuan awal.\nKasus: Jo meminta tiga kredit: dua jam membersihkan halaman dan satu jam mengajar. Pesan sebelum kegiatan berbunyi: “Saya setuju belajar satu jam. Untuk halaman, tunggu saya pulang agar batas pekerjaan kita bicarakan.” Jo membersihkan halaman sebelum tetangganya pulang. Pesan setelah kegiatan berbunyi: “Terima kasih, halaman terlihat rapi.” Ketua menganggap ucapan terima kasih mengesahkan ketiga jam secara surut.',
 pertanyaan:'Tanggapan mana paling tepat setelah menilai hubungan dua pesan dan tujuan pencatatan?',
 options:['Mengesahkan tiga kredit karena ucapan terima kasih sesudah kegiatan membuktikan persetujuan sebelum kegiatan.','Menolak seluruh kredit karena keraguan pada halaman membatalkan persetujuan mengajar.','Memberi dua kredit halaman karena hasil terlihat, tetapi menunda kredit mengajar karena hasil belajar belum diuji.','Mencatat satu kredit mengajar; menjelaskan bahwa apresiasi halaman tidak membuktikan persetujuan awal, tanpa merendahkan manfaat sukarela Jo.'],
 option_review:['Menyamakan apresiasi hasil dengan persetujuan awal; pesan pertama justru meminta menunggu.','Menggeneralisasi masalah satu kegiatan kepada kegiatan lain yang memiliki bukti persetujuan.','Mengganti kriteria kesepakatan dengan keterlihatan hasil yang tidak ditentukan aturan.','Menghubungkan urutan pesan dengan syarat kredit dan memisahkan hak kredit dari nilai sosial bantuan.'],
 pembahasan:'Pesan pertama menyetujui mengajar, tetapi menangguhkan pembicaraan halaman. Pesan kedua mengapresiasi hasil, bukan membuktikan kesepakatan sebelumnya. D mempertahankan satu kredit yang terbukti dan nilai bantuan sukarela tanpa mengubah kronologi.',
 bukti_hots:'Menganalisis fungsi pragmatis dan urutan dua pesan untuk menilai klaim pengesahan surut; membedakan apresiasi, persetujuan, dan hak kredit.',
 telaah_hots:'Jawaban tidak tersedia sebagai satu aturan yang tinggal disalin: siswa harus menafsirkan bukti pesan dan menguji inferensi ketua. C4 dipertahankan setelah penguatan.',
 clue:'Bandingkan fungsi pesan sebelum dan sesudah pekerjaan; jangan samakan rasa terima kasih dengan persetujuan awal.'
},'Kasus awal hanya mencocokkan dua durasi dengan aturan eksplisit (risiko C3). Diganti analisis bukti pesan dan inferensi pengesahan surut.');
{
 const q=parts.terap[22];
 edit('terap',23,{pertanyaan:'Pilih semua komponen revisi yang layak digabungkan untuk memperbaiki draf dan menjaga ajakan bergerak. Setiap komponen boleh memperbaiki satu masalah; tidak harus sendirian menjadi poster lengkap.',pembahasan:'A, C, dan D merupakan komponen yang dapat digabungkan: A membatasi janji hasil, sedangkan C dan D menyediakan akses tanpa telepon serta menjadikan teknologi pilihan. B justru memperkuat janji mutlak.'},'Menghilangkan ambiguitas bahwa setiap opsi wajib sendirian memenuhi seluruh pedoman.');
}
edit('terap',27,{
 stimulus:'Esai pengelolaan forum: Kesetaraan bukan sekadar membagi jumlah menit. Peserta perlu dapat menyampaikan alasan yang relevan dan memperoleh tanggapan sebelum keputusan. Kritik menguji usul, bukan martabat pengusul.\nKasus: Forum memilih jadwal latihan. Tiga kelompok mendapat tiga menit untuk menjelaskan. Kelompok keempat diberi tiga menit, tetapi dua menit habis karena mikrofon panitia rusak. Dalam satu menit tersisa ia menyebut bus terakhir tanpa sempat menjelaskan jamnya. Ketua berkata semua sudah mendapat tiga menit sehingga pemungutan suara bisa dimulai. Jadwal usulan ternyata selesai sesudah bus terakhir kelompok tersebut.',
 pertanyaan:'Kategorikan penilaian terhadap tindak lanjut sebagai Tepat atau Tidak tepat berdasarkan hubungan esai dan kasus.',
 options:['Memulihkan waktu penjelasan yang hilang karena gangguan panitia sebelum menilai dampak jadwal.','Meminta forum menguji hubungan jam selesai dan bus terakhir, bukan menyebut kelompok itu tidak setia pada tim.','Menganggap pembagian tiga menit pada jam dinding sudah cukup membuktikan kesetaraan kesempatan nyata.','Membolehkan usul jadwal ditolak dengan alasan relevan setelah hambatan berbicara dipulihkan dan dampaknya dipertimbangkan.'],
 option_review:['Menyimpulkan kebutuhan pemulihan dari penyebab waktu hilang dan fungsi kesempatan, bukan sekadar jumlah menit.','Mentransfer kritik dari identitas kelompok menuju konsekuensi usul yang dapat diperiksa.','Kesamaan waktu nominal menutupi perbedaan kesempatan efektif akibat kerusakan mikrofon.','Kesempatan efektif tidak menjamin semua usul diterima; penolakan tetap perlu pertimbangan dampak.'],
 pembahasan:'A, B, dan D menilai kesempatan efektif dan mutu alasan. C keliru karena dua menit kelompok keempat hilang akibat gangguan panitia, sehingga kesamaan jatah nominal tidak menghasilkan kesempatan setara.',
 bukti_hots:'Menganalisis perbedaan kesetaraan nominal dan efektif, lalu menilai pemulihan prosedur serta relevansi alasan keputusan.',
 telaah_hots:'C4: perlu hubungan sebab gangguan, informasi yang belum tersampaikan, dan makna kesempatan; bukan pengulangan aturan semua kelompok harus bicara.',
 clue:'Bedakan jatah waktu di atas kertas dari kesempatan efektif menyampaikan alasan.'
},'Mengganti klasifikasi aturan langsung dengan analisis kesempatan nominal versus efektif.');
edit('terap',28,{
 stimulus:'Pedoman arsip keluarga: Keterangan foto harus menunjukkan seberapa kuat bukti mendukungnya. Catatan yang sezaman membantu, tetapi harus dipastikan merujuk foto yang sama; kesaksian juga dapat keliru.\nKasus: Paman mengingat foto pertemuan tahun 1998; bibi mengingat 2000. Ada nota cetak bertanggal 2000 dalam amplop yang kini menyimpan foto itu, tetapi keluarga sering memindahkan foto antar-amplop. Di belakang foto tampak spanduk “pertemuan ke-5”. Undangan yang terverifikasi menyebut pertemuan pertama pada 1996, tetapi tidak ada catatan apakah pertemuan berlangsung setiap tahun. Editor ingin segera mencetak tahun pasti.',
 pertanyaan:'Kategorikan usulan keterangan berdasarkan kecukupan hubungan antar-bukti sebagai Layak atau Tidak layak.',
 options:['Menetapkan 2000 sebagai tahun pemotretan karena nota cetak dalam amplop selalu membuktikan waktu pengambilan foto.','Mencatat dua ingatan beserta petunjuk nota dan spanduk, sambil menyatakan tahun pemotretan belum pasti dan menelusuri arsip acara.','Menetapkan 2000 dengan menghitung pertemuan kelima dari 1996 tanpa memeriksa keteraturan acara.','Menghapus ingatan 1998 karena bukti nota secara pasti membuktikan paman berbohong.'],
 option_review:['Tanggal cetak tidak otomatis tanggal pemotretan, dan hubungan amplop dengan foto belum pasti.','Mempertahankan petunjuk berbeda tanpa memaksakan kepastian serta mencari bukti yang menguji identitas acara.','Hitungan mengasumsikan pertemuan tahunan padahal frekuensinya tidak diketahui.','Ketidakpastian ingatan tidak membuktikan niat berbohong; nota pun belum terikat pasti pada foto.'],
 pembahasan:'Hanya B layak. Nota mungkin menunjukkan waktu cetak foto lain; spanduk hanya menunjukkan urutan acara, bukan frekuensinya. Kesepakatan angka 2000 dari dua jalur yang sama-sama mengandung asumsi belum menjadi verifikasi tahun pemotretan.',
 bukti_hots:'Mengevaluasi keterkaitan dan independensi petunjuk nota, urutan acara, dan ingatan untuk menolak kepastian yang bergantung pada asumsi tersembunyi.',
 telaah_hots:'C5 setelah penguatan: siswa harus menguji dua inferensi yang tampak saling menguatkan, bukan langsung menyalin aturan simpan kedua ingatan.',
 clue:'Periksa apa yang sebenarnya diberi tanggal dan apakah urutan acara berarti acara tahunan.'
},'Mengganti kasus dua ingatan sederhana dengan triangulasi bukti tidak langsung dan asumsi frekuensi.');
{
 const q=parts.terap[30];
 edit('terap',31,{stimulus:q.stimulus.replace('Alat pribadi tidak dibiayai.','Alat pribadi tidak dibiayai dari dana utama; penyesuaian akses memiliki ketentuan khusus dana cadangan berikut.')},'Memperjelas cakupan larangan agar tidak bertentangan dengan pengecualian akses.');
}
{
 const q=parts.terap[35];
 edit('terap',36,{stimulus:q.stimulus.replace('Transportasi pulang terkoordinasi tersedia.','Kasus ini dinilai sebelum peserta berangkat: semua peserta masih berada di rumah masing-masing, dan pembatalan serta pemberitahuan terkoordinasi dapat dilakukan.'),options:q.options.map((o,i)=>i===3?'Menghentikan rencana kegiatan luar, membatalkan agenda, dan memberi pemberitahuan terkoordinasi agar peserta tetap di rumah tanpa memakai gedung yang gagal syarat.':o),pembahasan:'A gagal kapasitas, B belum terbukti layak, dan pembagian sesi tidak memenuhi kebutuhan serentak. Karena peserta belum berangkat, pembatalan serta pemberitahuan agar tetap di rumah menghindari pemindahan atau perjalanan saat peringatan petir.',option_review:q.option_review.map((o,i)=>i===3?'Membatalkan sebelum keberangkatan dan memberi pemberitahuan; tidak menyuruh peserta melakukan evakuasi atau perjalanan di tengah petir.':o)},'Menghapus implikasi kepulangan di tengah petir; keputusan dinilai sebelum keberangkatan, bukan sebagai panduan evakuasi nyata.');
}
// Catatan independen integrator, berurutan nomor 11--40. Ini bukan hasil deteksi otomatis level Bloom.
const notes = {
 judul:[
 'Kenaikan/penurunan tugas perlu dibaca bersama pengingat dan sisa kasus; judul kausal absolut tidak sah.',
 'Keunggulan cahaya dan dialog harus ditimbang terhadap transisi terhenti; evaluasi keseluruhan tidak sama dengan mencari satu rincian.',
 'Manfaat ramp tidak mewakili akses kursi dan toilet; sintesis judul harus menjaga kemajuan dan batas.',
 'Satu kolam pada pagi cerah membatasi lokasi dan cuaca; frekuensi rendah bukan penghindaran universal.',
 'Pilihan membantu rival dan akhir tanpa piala mengubah pusat konflik dari kemenangan ke kepedulian.',
 'Survei yang disetujui berbeda tahap dari keputusan pembangunan; judul harus setia pada status prosedural.',
 'Erosi petak uji tidak membenarkan pencegahan seluruh bencana; nilai cakupan dan kepastian klaim.',
 'Riwayat atlet benar tetapi sampingan; fokus representatif ditentukan struktur profil kelas bahasa isyarat.',
 'Preferensi 25 dari 32 anggota tidak membuktikan kebulatan klub maupun populasi sekolah.',
 'Ilustrasi menarik tidak menghapus hambatan jargon; revisi judul harus menggabungkan dua dimensi ulasan.',
 'Latihan satu kalimat menunjukkan awal perkembangan, bukan keberhasilan panggung yang belum terjadi.',
 'Kelebihan media berbeda mendukung hubungan komplementer, bukan penggantian cetak secara total.',
 'Letak rak dan kemungkinan suhu menjadi alternatif sebab; pisahkan laporan selisih dan atribusi.',
 'Superlatif harga memerlukan pembanding, sedangkan struktur feature mengutamakan keberlanjutan keluarga.',
 'Fasilitas awal belum menyelesaikan pelabelan dan pengangkutan; baca struktur masalah dan solusi.',
 'Gudang 1932 dan foto sekolah 1955 memberi batas bukti, bukan tanggal konversi resmi.',
 'Citraan penantian harus dibaca bersama konteks perantauan; jangan mengubah ketidakhadiran menjadi kematian.',
 'Janji paket perlu diuji terhadap pengeluaran yang dikecualikan; judul kegiatan berbeda dari janji tanpa biaya.',
 'Relokasi rak bersamaan komik dan pameran menghalangi sebab tunggal, bukan membuktikan rak tanpa efek.',
 'Peta Landak dan tenaga Kijang bersama menyelesaikan hambatan; judul pemenang tunggal mendistorsi struktur fabel.',
 'Jumlah pelanggar, pengendara, dan cakupan gerbang berubah bersama; angka mentah tidak mengisolasi dampak.',
 'Representasi warga majemuk dan tuntutan satu keluarga harus dipertahankan, tidak digeneralisasi ke semua koleksi.',
 'Seleksi diri, olahraga, dan laporan mandiri membatasi klaim tidur kausal serta jaminan individual.',
 'Perspektif anak di awal dikoreksi informasi rumah sakit dan rekaman; nilai judul dari rekonstruksi akhir.',
 'Dukungan jalur dengan syarat keselamatan bukan gagal total; judul harus menjaga posisi editorial bernuansa.',
 'Data kantong tak kembali relevan bagi syarat manfaat penggunaan ulang; jangan dihapus demi judul positif.',
 'Festival, hitungan masuk, dan rasa aman adalah tiga konstruk berbeda; evaluasi tiga lompatan inferensi.',
 'Glosarium versus metafora dan sejarah versus kalimat pendek tidak cukup menentukan peringkat universal.',
 'Arsip banjir, memori, dan foto jembatan perlu diikat ke peristiwa sama sebelum tahun dipastikan.',
 'Keluhan lima siswa mendukung kajian, bukan bahaya terukur, sikap seluruh sekolah, atau keputusan mengganti.'
 ],
 banding:[
 'Porsi terjual harus dihubungkan dengan kupon dan warung tutup; indikator pembelian tidak identik preferensi universal.',
 'Perspektif lansia dan pengguna kursi roda saling melengkapi; keberatan akses bukan penolakan semua bangku.',
 'Panen dan penyiraman berbeda membuat sebab kompos belum terisolasi; kritik tidak membuktikan kompos tak berguna.',
 'Tindakan keluarga menantang tafsir egois tanpa memastikan satu motif tandingan.',
 'Hitungan masuk termasuk acara administratif dan masuk ulang; kebutuhan bukti harus menyasar olahragawan unik.',
 'Kecepatan laman, biaya cetak, dan ketimpangan akses menuntut solusi gabungan lintas sumber.',
 'Sukarelawan debat berpengalaman tidak mewakili seluruh remaja; nilai cakupan inferensi, bukan persentase saja.',
 'Konsesi dan kemungkinan dalam puisi melemahkan tafsir keberhasilan tuntas sumber kedua.',
 'Karung campuran, karung terpisah, ukuran, dan area berbeda membatasi simpulan total sampah.',
 'Target latihan dan bus terakhir harus dipertemukan tanpa menganggap kebutuhan satu anggota mewakili semua.',
 'Dua ulasan sependapat tentang efek sunyi tetapi berbeda preferensi tempo; pisahkan dimensi penilaian.',
 'Rekreasi Minggu tidak mengukur peralihan moda perjalanan kerja; ketepatan konstruk perlu diuji.',
 'Akses sejarah dan risiko alamat memerlukan mitigasi, bukan pemusnahan arsip atau publikasi tanpa seleksi.',
 'Seleksi diri, kegiatan lain, dan baseline hilang membatasi klaim aplikasi sebagai sebab tunggal.',
 'Urutan kegagalan mikrofon dan adaptasi melemahkan niat sabotase atau rencana sempurna tanpa bukti.',
 'Kompromi suara dan jam selesai mempertahankan pasar; pengunjung bukan ukuran transaksi semua kios.',
 'Formulir klub dan catatan peminjaman membatasi representasi serta pengalihan anggaran total.',
 'Kerapian label seragam tidak sama akses informasi setara; perspektif pengguna menguji konsep kesetaraan.',
 'Kejernihan adalah indikator visual, bukan bukti bebas bahaya konsumsi; kedua klaim tidak boleh disamakan.',
 'Kemudahan memindah alat tidak menjamin akses hadir semua siswa; nilai solusi dari dua kebutuhan.',
 'Kuis berubah dan variasi tidur melemahkan rantai jam masuk–tidur–nilai, meski ada pembanding.',
 'Urgensi keselamatan dan reversibilitas membuka alternatif di luar dikotomi bongkar versus diam.',
 'Generalisasi studi pertama dan tuduhan palsu studi kedua sama-sama perlu diuji pada kondisi sebanding.',
 'Pengamatan amplop berbeda dari inferensi pencurian; notula dan kuitansi memberi bukti tandingan, bukan niat bohong narator.',
 'Rasio 100 menjadi 120 liter perlu dibedakan dari total turun; keduanya belum mengidentifikasi efek perilaku poster.',
 'Pengujian identitas perlu objek tulisan setara dan pencegahan pengenalan ulang; distribusi pemenang saja tidak menguji mekanisme bias.',
 'Akses pelaporan, keberanian, dan kejadian lama memengaruhi jumlah laporan tanpa memastikan perubahan kejadian baru.',
 'Penerimaan kotor tanpa biaya perbaikan bukan model ekonomi lengkap; uji kuota menghasilkan bukti, bukan jaminan manfaat.',
 'Agregat membaik sementara selisih 30 menjadi 40 melebar; bedakan pemerataan dan atribusi kausal.',
 'Akses leksikal kata kapal tidak menjamin fungsi ritual tetap utuh; jangan membalik kritik menjadi penolakan semua kemudahan.'
 ],
 terap:[
 'Jabatan unik tetap mengidentifikasi meski nama dihapus; pertahankan fakta terverifikasi sambil menutup identitas tidak langsung.',
 'Solusi dua sesi harus diturunkan dari kapasitas, akses, dan kesetaraan materi, bukan asumsi satu sesi.',
 'Kondisi tanah dan tong terbuka menuntut penilaian dua tujuan, bukan kepatuhan slogan kalender.',
 'Satu kejadian dekat tutup dan pemilihan responden tidak cukup untuk keputusan menghapus menu; perlu bukti lintas kondisi.',
 'Adaptasi menjaga struktur dilema keselamatan versus rahasia keluarga, bukan sekadar latar laut.',
 'Rute terpendek tidak dapat mengompensasi kegagalan keselamatan atau akses; evaluasi batas bersama.',
 'Penghilangan negasi dan syarat mengubah sikap narasumber; fungsi arsip utuh berbeda versi pamer.',
 'Dukungan konteks dan fungsi alur menentukan perlakuan berbeda untuk berkilau serta karantina.',
 'Kelayakan lampu, kebutuhan penerima, dan izin pengalihan novel merupakan batas yang tidak saling menggantikan.',
 'Analogi bantuan fabel ditransfer ke akses baca dan dengar tanpa menghapus dukungan salah satu kelompok.',
 'Foto busa membuktikan tampilan, bukan sebab bengkel atau keamanan; publikasi harus menahan dua klaim berlebihan.',
 'Urutan pesan persetujuan dan apresiasi perlu ditafsirkan sebelum menilai pengesahan surut kredit.',
 'Komponen revisi dinilai menurut fungsi membatasi klaim dan membuka akses; tidak wajib setiap komponen menjadi poster lengkap.',
 'Izin inspirasi tidak mencakup identitas unik atau penyalinan karya; tiga kewajiban perlu dibedakan.',
 'Pemindahan perkusi dan informasi lokasi menjaga akses peserta tanpa menghapus konsultasi yang sudah dijanjikan.',
 'Dua hari pengamatan membatasi kebijakan setahun; usulan uji harus menutup kondisi yang belum teramati.',
 'Kerusakan mikrofon memisahkan jatah nominal dari kesempatan efektif; pemulihan hak proses bukan jaminan persetujuan usul.',
 'Nota cetak dan urutan pertemuan belum mengikat tahun pemotretan; dua inferensi bergantung asumsi bukan verifikasi independen.',
 'Rata-rata kecepatan kota tidak mengukur akses desa; uji koneksi lemah dan jalur bantuan diperlukan.',
 'Makna regenerasi dan hak penerus dalam puisi ditransfer ke keputusan sumber daya bersama, bukan identifikasi majas.',
 'Pengecualian akses dibatasi dana cadangan, pencatatan, dan bahan utama; larangan umum tidak boleh diperluas atau dihapus total.',
 'Metode survei dan populasi berbeda melarang agregasi naif; keputusan menutup akses memerlukan cakupan bukti lebih baik.',
 'Surat rencana bukan keputusan akhir; rekonstruksi salinan berlabel berbeda dari perubahan naskah asli.',
 'Prioritas pemesanan bersyarat tidak mutlak, tetapi kebutuhan mendesak juga tidak menghapus komunikasi.',
 'Padanan mudah harus diuji terhadap fungsi kewajiban budaya dan sebab penolakan tokoh, bukan keterbacaan saja.',
 'Kapasitas dan kelayakan wajib bersama; pembatalan sebelum berangkat menghindari pemaksaan gedung dan perjalanan saat peringatan.',
 'Agregasi privasi tidak menyetarakan durasi; penyamaran nama tidak menutup identitas petak unik.',
 'Urgensi peringatan faktual tidak memberi izin menetapkan pelaku tanpa bukti atau menyembunyikan koreksi.',
 'Mayoritas baru relevan setelah akses nyata terpenuhi; janji versi mendatang bukan pemenuhan saat ini.',
 'Sisa makanan mentah dipengaruhi peserta dan porsi; evaluasi perlu kondisi setara tanpa mengorbankan kecukupan makan.'
 ]
};
const validations=[];
function check(name,fn){fn();validations.push({nama:name,status:'LULUS'});}
const distribution={}; const items=[]; const passageChecks=[];
for(const [t,topic] of Object.entries(topics)){
 assert(csv.includes(`SMP,Kelas 9,Bahasa Indonesia,Menilai dan menanggapi,${topic},`));
 assert.equal(parts[t].length,40);assert.equal(notes[t].length,30);
 distribution[topic]={};
 const auditRows=authorAudits[t].item_review||authorAudits[t].telaah_individual||authorAudits[t].butir;
 assert.equal(auditRows.length,40);
 parts[t].forEach((q,i)=>{
  const id=`${t}-${i+1}`;
  assert.deepEqual(Object.keys(q),schema,id+' schema');
  assert.equal(q.theme,'Menilai dan menanggapi');assert.equal(q.topic,topic);
  const difficulty=i<10?'MUDAH':i<30?'SEDANG':'SULIT';assert.equal(q.difficulty,difficulty);
  for(const field of ['stimulus','pertanyaan','clue','bukti_hots','pembahasan','telaah_hots'])assert(typeof q[field]==='string'&&q[field].trim(),id+' '+field);
  assert(q.clue.trim().split(/\s+/u).length<100);
  assert(Number.isFinite(q.estimate_minutes)&&q.estimate_minutes>0);
  assert.equal(q.options.length,4);assert.equal(q.option_review.length,4);
  [...q.options,...q.option_review].forEach(s=>assert(typeof s==='string'&&s.trim()));
  assert.equal(new Set(q.options.map(norm)).size,4);
  const d=distribution[topic][difficulty]??={};d[q.question_type]=(d[q.question_type]||0)+1;
  if(q.question_type==='PG_TUNGGAL'){assert(/^[A-D]$/.test(q.kunci));assert.deepEqual(q.categories,[]);}
  else if(q.question_type==='PGK_MA'){
   assert(typeof q.kunci==='string'&&/^[A-D](,[A-D])+$/.test(q.kunci));
   const k=q.kunci.split(',');assert([2,3].includes(k.length));assert.deepEqual(k,[...new Set(k)].sort());assert.deepEqual(q.categories,[]);
  }else{
   assert.equal(q.question_type,'PGK_KATEGORI');assert.equal(q.categories.length,2);assert.equal(new Set(q.categories).size,2);
   q.categories.forEach(s=>assert(typeof s==='string'&&s.trim()));assert.deepEqual(Object.keys(q.kunci),letters);
   Object.values(q.kunci).forEach(v=>assert(q.categories.includes(v)));
   assert.equal(new Set(Object.values(q.kunci)).size,2);
  }
  const hots=i>=10;assert(hots?['C4','C5'].includes(q.cognitive_level):['C2','C3'].includes(q.cognitive_level));
  if(t==='banding'){
   const passages=q.stimulus.split(/BACAAN [AB]\s*[—–-]\s*/u).slice(1);
   assert.equal(passages.length,2,id+' dua bacaan');
   const words=passages.map(s=>s.trim().split(/\s+/u).length);
   words.forEach(n=>assert(n>=25,id+' bacaan terlalu pendek'));
   passageChecks.push({nomor:i+1,jumlah_bacaan:2,kata_per_bacaan:words,telaah:'Keduanya berkonteks dan berincian; hubungan lintas bacaan diperiksa editorial, jumlah kata hanya pagar mesin.'});
  }
  const changed=revisions.some(r=>r.paket===t&&r.nomor===i+1);
  items.push({id,nomor_global:items.length+1,paket:t,nomor_sumber:i+1,topic,difficulty,question_type:q.question_type,cognitive_level:q.cognitive_level,
   keputusan:changed?'LULUS setelah revisi integrator':'Dipertahankan setelah telaah isi',
   telaah_integrator:hots?notes[t][i-10]:'Bukan HOTS: memahami informasi atau menerapkan prosedur langsung; bentuk majemuk/kategori tidak menaikkan level.',
   uji_hots:hots?{lulus_editorial:true,operasi:q.cognitive_level,alasan_bukan_retrieval:notes[t][i-10],batas:'Keputusan editorial, bukan hasil tes kognitif empiris; pengecoh absolut dapat mempermudah eliminasi.'}:null,
   bukti_stimulus:q.stimulus,pertanyaan:q.pertanyaan,kunci_final:clone(q.kunci),pembahasan_final:q.pembahasan,
   opsi:q.options.map((text,j)=>({label:letters[j],teks:text,putusan:q.question_type==='PGK_KATEGORI'?q.kunci[letters[j]]:q.kunci.split(',').includes(letters[j])?'Benar':'Pengecoh',alasan:q.option_review[j],telaah_integrator:'Diperiksa terhadap stimulus, cakupan klaim, kunci, dan alasan final; bukan penentuan kunci melalui pola huruf.'})),
   audit_penyusun_asli:clone(auditRows[i]),revisi_integrator:revisions.filter(r=>r.paket===t&&r.nomor===i+1)});
 });
 for(const [d,expected] of Object.entries({MUDAH:[6,2,2],SEDANG:[12,4,4],SULIT:[6,2,2]}))assert.deepEqual(['PG_TUNGGAL','PGK_MA','PGK_KATEGORI'].map(k=>distribution[topic][d][k]||0),expected);
 const ma=parts[t].filter(q=>q.question_type==='PGK_MA');assert.deepEqual([...new Set(ma.map(q=>q.kunci.split(',').length))].sort(),[2,3]);
 const ratios=parts[t].filter(q=>q.question_type==='PGK_KATEGORI').map(q=>q.categories.map(c=>Object.values(q.kunci).filter(v=>v===c).length).join(':'));
 assert(ratios.includes('1:3')&&ratios.includes('3:1'));
}
const final=Object.values(parts).flat();
check('Schema aktual 16 field persis pada seluruh 400 soal acuan dan 120 soal final',()=>{assert.equal(prior.length,400);assert.equal(final.length,120);});
check('Distribusi per topik dan kesesuaian tiga baris kurikulum',()=>assert.equal(Object.keys(distribution).length,3));
check('480 opsi dan ulasan individual, 90 putusan HOTS, 40 pasangan bacaan',()=>{assert.equal(items.flatMap(x=>x.opsi).length,480);assert.equal(items.filter(x=>x.uji_hots).length,90);assert.equal(passageChecks.length,40);});
check('120 stimulus unik setelah normalisasi Unicode dan tanda baca',()=>assert.equal(new Set(final.map(q=>norm(q.stimulus))).size,120));
const priorSet=new Set(prior.map(q=>norm(q.stimulus)));
check('Tidak ada duplikasi stimulus persis dengan group1/2/3',()=>final.forEach(q=>assert(!priorSet.has(norm(q.stimulus)))));
const similarityCandidates=[];
const tokenSet=s=>new Set(norm(s).split(' '));
const previousSets=prior.map(q=>tokenSet(q.stimulus));
final.forEach((q,i)=>{
 const a=tokenSet(q.stimulus);
 [...previousSets,...final.slice(0,i).map(x=>tokenSet(x.stimulus))].forEach((b,j)=>{
  const intersection=[...a].filter(w=>b.has(w)).length;const score=intersection/(a.size+b.size-intersection);
  if(score>=0.65)similarityCandidates.push({final:i+1,pembanding:j<prior.length?`prior-${j+1}`:`final-${j-prior.length+1}`,jaccard:score});
 });
});
const counts={questions:final.length,options:items.flatMap(x=>x.opsi).length,option_reviews:final.reduce((n,q)=>n+q.option_review.length,0),hots:final.filter(q=>['C4','C5'].includes(q.cognitive_level)).length,unique_stimuli:new Set(final.map(q=>norm(q.stimulus))).size,comparison_pairs:passageChecks.length,revised_items:new Set(revisions.map(r=>r.paket+r.nomor)).size,cognitive_levels:{}};
final.forEach(q=>counts.cognitive_levels[q.cognitive_level]=(counts.cognitive_levels[q.cognitive_level]||0)+1);
const referenceRecords=Object.keys(topics).map(t=>({paket:t,file:`references4-${t}.json`,sha256:hash(`references4-${t}.json`),provenance:'Rekaman akses HTTP oleh penyusun; integrator hanya membaca berkas lokal, tidak mengambil ulang jaringan.',rekaman_asli:read(`references4-${t}.json`)}));
const references={tanggal_bukti_penyusun:'2026-12-01',integrator_fetch_sendiri:false,metode_integrator:'Pembacaan dan hashing rekaman lokal masing-masing penyusun; tidak ada permintaan HTTP oleh integrator.',sumber_unik:['https://www.ruangguru.com/blog/wp-json/wp/v2/posts/2842'],rekaman_penyusun:referenceRecords,
 batas:['Tiga paket memakai endpoint yang sama; tiga rekaman tidak berarti tiga sumber independen.','HTTP 200 dan kutipan merupakan bukti yang direkam penyusun, bukan verifikasi langsung jaringan saat integrasi.','SHA-256 rekaman lokal bukan hash badan respons HTTP asli yang tidak tersedia.','Judul: rekaman terstruktur pengambilan ulang dilakukan setelah penulisan; pengambilan awal dilaporkan penyusun.','Terap: status pengambilan kedua tidak dicetak; tidak diklaim sebagai bukti HTTP 200 terpisah.','Deskripsi 17 properti dalam salah satu rekaman penyusun keliru; data acuan aktual memiliki 16.','Stimulus adalah karangan edukatif, bukan laporan faktual yang disalin dari endpoint; gambar sumber tidak diperiksa.','Tidak merupakan pemeriksaan plagiarisme global atau kalibrasi psikometrik.']};
const limits=['Telaah editorial dilakukan atas 120 butir/480 opsi; validasi mesin hanya memeriksa struktur, hitungan, kunci dan pagar kelengkapan, bukan membuktikan validitas HOTS.','Level C4/C5 adalah pertimbangan tuntutan tugas; tidak menjamin setiap siswa memakai strategi tersebut. Banyak pengecoh absolut berisiko mudah dieliminasi.','Kesulitan MUDAH/SEDANG/SULIT dan estimasi menit belum dikalibrasi; belum ada data daya beda, reliabilitas, IRT, DIF atau uji lapangan.','Kesamaan literal dan Jaccard lokal bukan pemeriksaan semantik menyeluruh atau plagiarisme internet.','Butir keselamatan merupakan skenario literasi, bukan pengganti protokol keselamatan profesional.','Audit tidak mengklaim penilaian panel manusia independen atau validasi psikometrik empiris.'];
const variations=Object.fromEntries(Object.keys(topics).map(t=>[t,{MA:parts[t].filter(q=>q.question_type==='PGK_MA').map(q=>q.kunci),kategori:parts[t].filter(q=>q.question_type==='PGK_KATEGORI').map(q=>({labels:q.categories,rasio:q.categories.map(c=>Object.values(q.kunci).filter(v=>v===c).length)}))}]));
function write(n,obj){fs.writeFileSync(path.join(root,n),JSON.stringify(obj,null,2)+'\n','utf8');}
write('group4.json',final);write('references4.json',references);
check('Round-trip group4 dan references4 serta perlindungan seluruh sumber/generator lokal',()=>{assert.deepEqual(read('group4.json'),final);assert.deepEqual(read('references4.json'),references);for(const[n,h]of Object.entries(beforeHashes))assert.equal(hash(n),h,n+' berubah');});
const audit={tanggal:'2026-12-01',status:'LULUS validasi mesin dan telaah editorial dengan pengecualian jumlah field permintaan',schema:{diminta:17,aktual:16,acuan:['group1.json','group2.json','group3.json'],jumlah_soal_acuan:prior.length,fields:schema,paritas_aktual:'LULUS',jumlah_17_literal:'TIDAK TERPENUHI: bertentangan dengan ketiga data acuan; tidak menambahkan field rekaan.'},counts,distribution,variations,validations,comparison_passages:passageChecks,revisions,individual_review:items,similarity_candidates:similarityCandidates,source_sha256:beforeHashes,output_sha256:{'group4.json':hash('group4.json'),'references4.json':hash('references4.json')},hash_audit:'Hash audit tidak ditanam dalam dirinya sendiri; dapat dihitung eksternal setelah penulisan.',provenance:'Bukti pengambilan sumber milik penyusun dipertahankan utuh di references4; integrator tidak melakukan fetch.',limitations:limits};
write('audit4.json',audit);
assert.deepEqual(read('audit4.json'),audit);
for(const[n,h]of Object.entries(beforeHashes))assert.equal(hash(n),h);
console.log(JSON.stringify({status:'LULUS',...counts,distribution,schema_actual:schema.length,schema_requested_17:'TIDAK SESUAI DATA ACUAN (16); dicatat terbuka',similarity_candidates:similarityCandidates.length,sha256:Object.fromEntries(outputs.map(n=>[n,hash(n)]))},null,2));
