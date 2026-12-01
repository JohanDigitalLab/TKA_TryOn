'use strict';
const fs=require('node:fs');
const crypto=require('node:crypto');
const path=require('node:path');
const p=__dirname;
const sources=['group1.json','audit1.json'];
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(path.join(p,f))).digest('hex');
const before=Object.fromEntries(sources.map(f=>[f,hash(f)]));
const original=JSON.parse(fs.readFileSync(path.join(p,'group1.json'),'utf8')).slice(120,160);
const questions=structuredClone(original);
const notes={};
function patch(id,fields,reason){Object.assign(questions[id-121],fields);notes[id]=reason;}
patch(132,{
 stimulus:'Panduan antrean klinik sekolah: Siswa dengan surat rujukan langsung ke meja verifikasi. Siswa tanpa surat mendaftar dahulu untuk memperoleh nomor berkas, lalu ke meja verifikasi. Setelah verifikasi, semua siswa menunggu panggilan perawat. Nomor berkas tetap berlaku selama kunjungan yang sama. Catatan dua siswa: Lala tanpa surat sudah memperoleh nomor berkas, tetapi langsung menunggu perawat; Riko membawa surat dan sudah lolos verifikasi, tetapi diarahkan kembali ke pendaftaran karena tidak memiliki nomor berkas.',
 pertanyaan:'Perbaikan yang memulihkan kedua alur tanpa mengulang tahap yang sah adalah ....',
 options:['Lala ke verifikasi memakai nomor yang ada; Riko kembali menunggu perawat tanpa diwajibkan mendaftar.','Keduanya mendaftar ulang agar mempunyai nomor berkas yang baru.','Lala mencari surat rujukan; Riko mengulang verifikasi setelah mendaftar.','Keduanya langsung menunggu karena nomor berkas dan surat selalu menggantikan verifikasi.'],
 pembahasan:'Lala melewati simpul wajib verifikasi, tetapi nomor kunjungannya tetap sah. Riko sudah melalui simpul wajib melalui jalur rujukan; pendaftaran hanya diperlukan pada jalur tanpa surat. Jadi pemulihan keduanya berbeda, bukan pengulangan seragam.',
 option_review:['Memulihkan verifikasi Lala dan mempertahankan verifikasi sah Riko pada jalur rujukan.','Nomor baru tidak diperlukan untuk Lala; pendaftaran tidak diwajibkan untuk Riko.','Surat tidak wajib bagi Lala dan Riko tidak perlu mengulang verifikasi yang sudah lolos.','Nomor Lala bukan pengganti verifikasi; alasan yang menyamaratakan kedua siswa salah.'],
 clue:'Bandingkan tahap yang sudah sah pada masing-masing jalur, lalu cari simpul wajib bersama.',
 bukti_hots:'Mendiagnosis dua penyimpangan yang berlawanan: tahap wajib terlewat dan tahap cabang lain dipaksakan.'
},'Konten: mengganti diagnosis satu langkah Lala dengan perbandingan dua jalur Lala–Riko; memperjelas masa berlaku nomor; menyelaraskan pertanyaan, empat opsi, pembahasan, ulasan opsi dan petunjuk. Kunci A tetap.');
patch(134,{
 stimulus:'Panduan arsip surat: Catat pengirim dan tanggal terima, kemudian periksa kelengkapan lampiran. Jika lampiran kurang, simpan di baki tunda dan minta pelengkap. Nomor arsip hanya diberikan setelah lampiran lengkap. Surat di baki tunda dipindahkan ke arsip aktif sesudah kelengkapannya diperiksa dan nomor diberikan. Catatan Beni: surat P sudah dicatat, satu lampiran belum ada, tetapi sudah diberi nomor; surat Q sudah dicatat dan pelengkapnya baru diterima, tetapi belum diperiksa dan masih di baki tunda. Beni mengusulkan memindahkan keduanya ke arsip aktif karena P sudah bernomor dan Q sudah menerima pelengkap.',
 pertanyaan:'Penilaian paling tepat terhadap alasan Beni adalah ....',
 options:['P boleh dipindahkan karena nomor arsip membuktikan lampiran lengkap; Q harus dicatat dari awal.','P mendapat nomor sebelum syarat terpenuhi, sedangkan Q belum memiliki hasil pemeriksaan kelengkapan; keduanya belum layak dipindahkan.','Q boleh langsung dipindahkan karena penerimaan pelengkap selalu berarti seluruh lampiran lengkap; P cukup meminta pelengkap.','Keduanya harus diberi nomor baru tanpa pemeriksaan karena pengirim dan tanggal sudah dicatat.'],
 pembahasan:'Nomor P terbit saat satu lampiran belum ada sehingga tidak dapat menjadi bukti kelengkapan yang sah. Pada Q, penerimaan pelengkap belum sama dengan hasil pemeriksaan lengkap. Keduanya memerlukan pemenuhan dan pemeriksaan syarat sebelum penomoran yang sah serta pemindahan.',
 option_review:['Menjadikan keluaran prosedur yang prematur sebagai bukti syaratnya; pencatatan Q tidak perlu diulang.','Membedakan pelanggaran yang sudah terbukti pada P dari status kelengkapan Q yang belum diperiksa.','Penerimaan berkas tambahan tidak menjamin pemeriksaan seluruh lampiran akan lolos.','Penomoran baru tetap tidak boleh mendahului pemeriksaan kelengkapan.'],
 clue:'Bedakan nomor yang terlanjur diberikan, pelengkap yang diterima, dan kelengkapan yang sudah diperiksa.',
 bukti_hots:'Membandingkan dua status surat dan menguji inferensi terbalik dari nomor arsip serta penyamaan penerimaan dengan kelulusan pemeriksaan.'
},'Konten: memperkuat penerapan aturan tunggal menjadi diagnosis dua surat dengan bukti status berbeda; memperbarui seluruh komponen penilaian. Kunci B tetap.');
patch(137,{
 stimulus:'Panduan pengiriman benih: Periksa kekeringan benih. Benih lembap dijemur ulang, lalu diperiksa lagi; benih kering langsung ditimbang. Sesudah ditimbang, benih dimasukkan ke amplop dan amplop diberi berat bersih. Catatan kelompok: paket P dinyatakan lembap, dijemur, lalu ditimbang tanpa pemeriksaan ulang; paket Q dinyatakan kering pada pemeriksaan pertama lalu ditimbang tanpa dijemur. Ketua menilai kedua paket salah karena masing-masing melewati satu kegiatan.',
 pertanyaan:'Audit yang tepat terhadap penilaian ketua adalah ....',
 options:['Kedua paket salah karena setiap benih wajib dijemur sebelum ditimbang.','P benar karena sudah dijemur; Q salah karena belum melalui penjemuran.','Kedua paket benar karena penimbangan menghapus kebutuhan mengetahui kekeringan.','P melewati pemeriksaan hasil penjemuran yang wajib, sedangkan Q sah langsung ditimbang karena sudah dinyatakan kering.'],
 pembahasan:'Penjemuran adalah cabang pemulihan untuk benih lembap, bukan tahap universal. P harus kembali ke pemeriksaan dan hanya boleh ditimbang jika kering. Q telah memenuhi kondisi keluar pada pemeriksaan pertama, sehingga tidak memerlukan penjemuran.',
 option_review:['Menjadikan tahap bersyarat sebagai kewajiban semua paket.','Menyamakan selesai dijemur dengan terbukti kering dan menghukum Q atas tahap yang tidak wajib.','Penimbangan tidak menggantikan verifikasi kondisi kering.','Membedakan penghilangan simpul wajib pada P dari pelewatan cabang yang tidak berlaku pada Q.'],
 clue:'Tidak semua kegiatan berlaku bagi semua paket; tentukan kondisi yang mengaktifkan penjemuran.',
 bukti_hots:'Membandingkan dua jejak proses untuk membedakan pelompatan pemeriksaan wajib dari cabang perbaikan yang memang tidak diperlukan.'
},'Konten: mengganti pengambilan tahap ulang eksplisit dengan audit dua jejak P–Q dan kekeliruan penyamarataan prosedur. Seluruh opsi dan penjelasan disinkronkan; kunci D tetap.');
patch(141,{
 stimulus:'Protokol peminjaman alat ukur: Setelah alat dikembalikan, cocokkan nomor alat dan periksa kelengkapannya. Jika nomor cocok tetapi komponen kurang, catat kekurangan dan tahan penutupan sampai komponen diterima. Jika nomor tidak cocok, klarifikasi identitas alat dahulu; komponen lengkap tidak menggantikan klarifikasi. Penutupan hanya boleh dilakukan setelah identitas dan kelengkapan alat dipastikan. Arman mengembalikan alat bernomor cocok tanpa tutup pelindung; Bima mengembalikan alat dengan semua komponen tetapi nomornya berbeda. Petugas ingin menutup keduanya karena masing-masing sudah lolos satu pemeriksaan.',
 pertanyaan:'Tindak lanjut yang tepat berdasarkan perbedaan masalah kedua pengembalian adalah ....',
 options:['Klarifikasi identitas Arman saja dan tutup pengembalian Bima karena komponennya lengkap.','Tutup keduanya karena satu pemeriksaan yang lolos cukup menggantikan pemeriksaan lain.','Tukar nomor kedua alat agar catatan tampak cocok, lalu catat hanya kekurangan Arman.','Catat kekurangan Arman dan tunggu tutup diterima; klarifikasi identitas alat Bima; jangan tutup sebelum kedua syarat tiap alat dipastikan.'],
 pembahasan:'Pada Arman, identitas sudah cocok tetapi kelengkapan belum terpenuhi. Pada Bima, kelengkapan fisik tidak membuktikan identitas alat yang dipinjam. Kedua kasus perlu pemulihan berbeda dan tidak dapat ditutup hanya karena satu pemeriksaan lolos.',
 option_review:['Salah sasaran: nomor Arman cocok, sedangkan nomor Bima justru memerlukan klarifikasi.','Dua pemeriksaan merupakan syarat bersama, bukan alternatif yang saling menggantikan.','Mengubah catatan nomor bukan klarifikasi identitas dan tidak menyelesaikan kekurangan.','Menangani kekurangan Arman dan ketidakcocokan identitas Bima secara terpisah sambil mempertahankan syarat bersama.'],
 clue:'Petakan pemeriksaan yang lolos dan yang belum terpenuhi untuk setiap peminjam.',
 bukti_hots:'Mendiagnosis dua kombinasi kondisi berlawanan dan menolak substitusi hasil pemeriksaan lintas fungsi.'
},'Konten: memperluas pencocokan satu cabang menjadi diagnosis dua kombinasi identitas–kelengkapan; menyelaraskan seluruh opsi, pembahasan, dan petunjuk. Kunci D tetap.');
const q142=questions[21];
patch(142,{options:q142.options.map((x,i)=>i===1?'Periksa kesiapan ilustrasi sekarang; tulis simpulan final setelah verifikasi selesai, lalu rakit poster setelah simpulan dan ilustrasi siap.':x)},'Konten: memperbaiki opsi B yang berpotensi melingkar (menunda simpulan sampai simpulan selesai) menjadi urutan verifikasi → simpulan → perakitan yang eksplisit.');
patch(146,{stimulus:questions[25].stimulus.replace('hasil penyatuan membuat dialog tidak jelas.','dialog pada rekaman sebelum penyatuan terdengar jelas, tetapi setelah disatukan tertutup musik yang terlalu keras.')},'Konten: menambahkan bukti pembanding rekaman sebelum dan sesudah penyatuan serta penyebab musik terlalu keras; perbaikan tingkat musik kini tidak bergantung asumsi penyebab ketidakjelasan.');
const q147=questions[26];
patch(147,{
 stimulus:'Ketentuan peminjaman ruang diskusi: Periksa ketersediaan jadwal. Jika kosong, ajukan pemesanan dan tunggu konfirmasi penjaga. Jika penuh, pilih jadwal lain dan periksa ulang. Konfirmasi berlaku untuk ruang dan jam yang tertulis; perubahan ruang atau jam harus diperiksa dan diajukan kembali. Kunci hanya boleh diambil sesuai konfirmasi yang masih berlaku. Mila mendapat konfirmasi ruang A pukul 10.00, tetapi kemudian memindahkan diskusi ke ruang B pukul 11.00 yang tampak kosong. Ia sudah mengirim pengajuan baru, tetapi balasannya belum diterima.',
 options:['Mengambil kunci ruang B sekarang karena konfirmasi ruang A dan tampilan kosong ruang B bersama-sama cukup.','Menunggu konfirmasi ruang B pukul 11.00 sebelum mengambil kuncinya karena konfirmasi lama tidak mencakup perubahan tersebut.','Menganggap pengajuan baru memperluas cakupan konfirmasi lama ke semua ruang yang kosong.','Memakai ruang B dahulu karena konfirmasi lama masih membuktikan Mila pernah mendapat izin.'],
 pembahasan:'Konfirmasi terikat ruang A pukul 10.00. Perubahan ke ruang B pukul 11.00 mengaktifkan pemeriksaan dan pengajuan kembali, tetapi tampilan kosong serta pengajuan belum membentuk konfirmasi baru. Riwayat izin tidak memberi hak akses pada ruang dan jam berbeda.',
 option_review:['Menggabungkan dua bukti yang masing-masing tidak mengesahkan ruang B pukul 11.00.','Menjaga kesesuaian cakupan konfirmasi dengan versi pemesanan yang akan dipakai.','Pengajuan adalah permintaan baru, bukan perluasan izin yang disetujui penjaga.','Izin pernah diberikan tidak sama dengan izin yang berlaku bagi ruang dan jam baru.'],
 clue:'Periksa apakah objek dan waktu pada konfirmasi sama dengan rencana yang akan dijalankan.',
 bukti_hots:'Menganalisis cakupan izin lintas perubahan ruang dan jam serta ketidakcukupan gabungan bukti lama dan status kosong.'
},'Konten: memperkuat pengategorian satu aturan konfirmasi menjadi analisis validitas izin lintas versi pemesanan; memperbarui stimulus, opsi, pembahasan dan petunjuk. Pola kategori tetap.');
patch(148,{options:questions[27].options.map((x,i)=>i===2?'Mengajukan lagi hasil pengamatan tambahan dan menunggu identifikasi disetujui sebelum menulis label permanen.':x),option_review:questions[27].option_review.map((x,i)=>i===2?'Layak; pengajuan ulang harus diikuti persetujuan identifikasi, bukan langsung penulisan label.':x)},'Konten: memperjelas opsi C bahwa pengajuan ulang belum cukup; label permanen tetap menunggu persetujuan hasil identifikasi.');
const analyses=[
'Kata lalu menempatkan pelubangan tepat sesudah pengguntingan; ikatan pita berada paling akhir. C2 literal, layak untuk mudah dan tidak diklaim HOTS.',
'Pernyataan Raka sudah dicatat hanya memerlukan penerapan transisi pencatatan ke pengambilan helm. C3 rutin; mengambil helm belum berarti boleh membawa sepeda.',
'Angkat kertas, lalu tulis nama merupakan hubungan waktu langsung. C2; tidak ada diagnosis proses atau penilaian alternatif.',
'Lengan terlalu pendek dipadankan langsung dengan syarat ukuran tidak pas. C3 satu cabang eksplisit; non-HOTS tetap dapat dipertahankan pada mudah.',
'Dengarkan ulang mendahului kirim secara eksplisit, sedangkan balasan menunggu daftar putar. C2 pemahaman urutan, bukan evaluasi mutu rekaman.',
'Dina selesai menggambar sehingga tinggal mengikuti perintah mencocokkan kartu. C3 penerapan langsung; larangan menatap matahari bukan alasan menyebutnya HOTS.',
'Hubungan buka–potong serta lipat–rekat tertulis langsung. Memilih dua jawaban tidak menaikkan proses C2 menjadi analisis.',
'Tiga kegiatan B/C/D semuanya muncul setelah penulisan tujuan. C2 mengidentifikasi rentang urutan; banyaknya jawaban bukan bukti HOTS.',
'Urutan loker–lembar–pengarahan–koleksi cukup dibandingkan secara literal. C2 meski formatnya kategori.',
'Posisi Sari setelah mencuci langsung mengaktifkan membelah. C3 rutin; pengecoh melompati urutan yang tersedia.',
'Teks sudah ditata, tetapi persetujuan foto yang tertahan memblokir keterangan dan selanjutnya cetak. C4 karena perlu menelusuri dampak lintas dua cabang, bukan menganggap selesainya teks cukup.',
'Versi awal cukup memulihkan satu tahap eksplisit Lala sehingga klaim C4 lemah. Versi final membandingkan verifikasi yang hilang pada Lala dengan pendaftaran yang salah dipaksakan pada Riko; diagnosis tahap wajib versus tahap cabang memberi tuntutan C4.',
'Dalam jadwal usulan, kursi sudah mendahului pintu tetapi uji belum. Menilai pertukaran minimal sekaligus keberhasilan uji mempertahankan dua kendala; C5 terbatas pada evaluasi revisi, bukan kesulitan empiris.',
'Pada versi awal nomor terlalu dini dapat ditemukan dari satu larangan. Versi final menguji inferensi terbalik nomor→lengkap pada P dan penerimaan→lolos pada Q. Memisahkan dua status bukti menghasilkan analisis C4.',
'Satu dari empat penjelasan keliru menggagalkan syarat semua. Evaluasi C5 terletak pada alasan mengapa revisi dan pemeriksaan pemahaman mendahului angket, bukan sekadar pengenalan kata semua; pengecoh mengeluarkan pemain masih relatif lemah.',
'Izin rekam berlaku untuk tindakan merekam, bukan materi kutipan yang diterbitkan. C4 minimum berupa pembandingan objek dan cakupan dua persetujuan; beberapa pengecoh membalik urutan terlalu terang sehingga berpotensi memudahkan.',
'Versi awal menyebut pemeriksaan ulang secara langsung sehingga jawaban dapat diambil tanpa analisis. Versi final membandingkan P dan Q untuk menolak penyamaan semua langkah sebagai wajib; C4 membedakan penghilangan tahap sah dan pelanggaran.',
'Kotak memenuhi syarat khusus karya rapuh, sedangkan pencatatan berlaku pada semua karya. C4 sederhana melalui pembedaan dua lingkup kewajiban; bukan C5 hanya karena pertanyaan memakai kata analisis.',
'Revisi Rani menghapus baik pemeriksaan hasil maupun cabang gagal. C5 menilai dampak pemadatan redaksi terhadap kemungkinan hasil, bukan mengulang langkah cetak.',
'Volume memengaruhi keras rekaman, tetapi bukti suara bertumpuk menunjuk koordinasi pergantian. Menautkan sumber masalah, perbaikan tanda, dan bukti rekam baru mendukung C4; pengecoh masih mudah disingkirkan.',
'Versi awal hampir menyalin cabang nomor cocok–komponen kurang. Versi final menuntut pemetaan dua kombinasi berlawanan pada Arman dan Bima serta penolakan gagasan satu hasil lolos cukup; C4 substantif.',
'Ilustrasi adalah cabang bebas; simpulan terikat verifikasi dan produk akhir menunggu keduanya. C5 mengevaluasi pilihan memanfaatkan waktu tanpa mengubah ketergantungan. Opsi B diperjelas agar tidak menyuruh menunda simpulan sampai dirinya selesai.',
'Jaket perlu pemeriksaan hasil jahit; celana masih harus dikeringkan dan diperiksa kebersihan. C4 menggabungkan dua status pemulihan pada gerbang bersama, walau tiap cabang sendiri eksplisit.',
'Persetujuan foto tidak meliputi judul yang belum dibuat, dan judul terhambat pengecekan nama. C4 integrasi status cabang; opsi C sendiri literal sehingga tidak semua subkeputusan secara terpisah HOTS.',
'Menghapus pemeriksaan awal menghilangkan data pembanding dan pulang segera menghilangkan kendali pada selisih jumlah. C5 menilai dua konsekuensi prosedural yang fungsinya tidak sekadar disebut nomor tahap.',
'Stimulus awal hanya menyebut dialog tidak jelas tanpa memastikan musik penyebabnya. Bukti final membandingkan rekaman jelas sebelum penyatuan dengan musik terlalu keras sesudahnya; C4 diagnosis lokasi masalah dan penjagaan uji ulang sebelum ekspor.',
'Versi awal hanya mengulang tunggu konfirmasi dan belum kuat sebagai C4. Versi final menguji apakah izin ruang A pukul 10.00 masih berlaku bagi B pukul 11.00; analisis cakupan izin dan status pengajuan baru memberi C4.',
'Nomor sementara menautkan foto lama ke pengamatan tambahan; menggantinya tanpa jejak merusak keterlacakan. C5 mengevaluasi fungsi identitas dan gerbang persetujuan; opsi C kini menyatakan menunggu persetujuan, bukan cukup mengajukan.',
'Keterbacaan menentukan cabang, sedangkan tercatat dan belum dipakai menentukan kelanjutan. C4 sederhana dengan integrasi kondisi berlapis, tetapi opsi D literal dan dominasi opsi eksplisit membatasi kedalaman.',
'Ejaan rapi tidak memastikan isi lolos; belum diperiksa juga tidak sama dengan terbukti gagal. C4 melalui pembedaan status belum diketahui dan hasil negatif serta penolakan substitusi pemeriksaan.',
'Perubahan 72 menjadi 78 merambat ke grafik tetapi tidak ke narasi suasana tanpa angka. C5 memilih pemulihan selektif dan membedakan persetujuan komponen dari pemeriksaan versi gabungan.',
'Pergantian anggota sesudah undian membuka kewenangan panitia; verifikasi selesai belum menutup gerbang putusan. C5 menilai kegiatan paralel yang boleh berlanjut dan tindakan pertandingan yang masih tertahan.',
'Kegagalan uji akhir mengharuskan pelepasan pelat dan kembali ke menunggu kering, sehingga uji awal harus dilewati lagi. C4 melacak dua pelanggaran serta membatalkan kecukupan bukti sebelum rangka dimodifikasi.',
'Bukti buram sudah diganti, tetapi perbedaan waktu belum dinilai melalui penjelasan. C5 memilih pemulihan dua lompatan: keputusan prematur serta penutupan tanpa kesempatan tanggapan tiga hari.',
'Peta disetujui membuka cabang pengambilan gambar hari ini; narasi belum disetujui tetap menahan rekaman suara. C5 mengevaluasi penggunaan jendela cuaca tanpa menambahkan ketergantungan palsu atau menghapus peninjauan warga.',
'Revisi ikon menjawab kesalahan pertama, tetapi perubahan ruas baru berdampak terpisah pada garis. C4 mengintegrasikan dua perubahan lintas waktu dan mempertahankan uji versi lengkap tanpa mengukur semua fasilitas.',
'Koreksi menentukan versi kutipan, izin menentukan hak publikasi, anonimitas menentukan perlakuan identitas. C4 lebih tepat daripada C5 lama: opsi terutama menguji hubungan cakupan tiga ketentuan, belum membandingkan mutu strategi alternatif.',
'Gambar berubah menjadi video sehingga kelulusan format lama tidak dapat diwariskan. C4 melacak reset ke format dan pengulangan atribusi sebelum isi; memperbaiki belum sama dengan lolos.',
'Pentas baru 09.00–09.30 berada dalam 08.00–12.00 sehingga pemeriksaan ruang tidak terpicu, tetapi benturan tetap harus diperiksa. C4 seleksi dampak perubahan dan pembedaan permintaan dengan pengesahan; penambahan durasi audit lama sudah memadai.',
'Penolakan penulis memicu alur cadangan yang tetap anonim, disahkan, diizinkan lalu disunting. C4 lebih proporsional daripada C5 lama: sebagian besar opsi menguji pelompatan prasyarat eksplisit; tidak ada optimasi alternatif yang sungguh dibandingkan.'
];
// Bukti opsi ditulis independen; bukan salinan audit1 atau option_review sumber.
const evidence=[
['Ikatan pita baru setelah pita dimasukkan, bukan langsung setelah gunting.','Kata lalu menghubungkan gunting dengan melubangi.','Pola sudah dibuat sebelum pengguntingan; pola baru tidak diperintahkan.','Memasukkan pita memerlukan lubang yang dibuat lebih dahulu.'],
['Hak membawa sepeda menunggu tali helm terpasang.','Pemilihan ukuran sudah berada di hulu pencatatan.','Petunjuk hanya menyebut satu kali menunjukkan kartu.','Sesudah nomor dicatat, petugas memerintahkan ambil helm.'],
['Kalimat akhir mengurutkan angkat kertas lalu tulis nama.','Daun diletakkan sebelum penggosokan, jauh sebelum penamaan.','Saat mulai menggosok, cetakan belum selesai.','Tulang daun harus tampak sebelum kertas diangkat dan diberi nama.'],
['Bukti ditandatangani pada cabang ukuran pas, bukan lengan pendek.','Teks memilih penukaran melalui penjaga, bukan modifikasi sendiri.','Lengan pendek memenuhi kondisi tidak pas yang memicu penukaran.','Petunjuk meminta pengembalian kepada penjaga, bukan dibawa pulang.'],
['Daftar putar adalah urusan sesudah pesan dikirim.','Perintah dengarkan ulang diikuti kemudian kirim.','Balasan penyiar berada sesudah pesan masuk daftar putar.','Durasi satu menit melebihi maksimum dua puluh detik.'],
['Lokasi dicatat sebelum pengamatan, bukan sesudah menggambar.','Nama jenis masih merupakan kewajiban terakhir.','Pengamatan secara eksplisit melarang menatap matahari.','Di antara gambar dan nama jenis terdapat pencocokan kartu.'],
['Buku dibuka pada lembar sebelum kelebihan sampul dipotong.','Penamaan menunggu semua lipatan melekat, bukan sebelum dilipat.','Perintah lipat mendahului rekatkan dengan selotip.','Tepi dua jari harus tersisa; tidak dipotong seluruhnya.'],
['Menulis tujuan adalah batas awal yang sudah selesai, bukan langkah sesudahnya.','Panah dibuat setelah tulisan tujuan.','Kantong dipakai setelah tulisan serta panah dibuat.','Pemeriksaan dari jauh berada setelah penempelan pada papan.'],
['Loker disebut sebelum meja pemandu.','Ambil lembar mendahului ikuti pengarahan.','Selesainya pengarahan menjadi prasyarat masuk koleksi.','Opsi membalik hubungan loker dengan lembar.'],
['Peras harus didahului belah menurut resep.','Sari selesai cuci dan belum belah; inilah transisi langsung.','Es dinyatakan tahap paling akhir, bukan setelah mencuci.','Air dan aduk baru setelah sari jeruk diperas.'],
['Tata letak saja belum memenuhi syarat keterangan selesai.','Pemilihan foto boleh paralel saat teks diperiksa.','Persetujuan tertunda memblokir keterangan yang menjadi syarat cetak.','Persetujuan foto mendahului keterangan, bukan mengikuti cetak.'],
['Nomor Lala masih berlaku; Riko sudah verifikasi melalui jalur surat.','Pengulangan pendaftaran tidak memulihkan verifikasi Lala dan tidak wajib bagi Riko.','Jalur tanpa surat sah dan verifikasi Riko sudah lolos.','Lala belum verifikasi; nomor tidak menggantikan simpul wajib itu.'],
['Tukar kabel dan kursi masih meninggalkan pintu sebelum uji.','Sambungan kabel bukan bukti keberhasilan mikrofon.','Memindahkan kursi setelah pintu menambah pelanggaran kesiapan kursi.','Pertukaran membuat kabel–kursi–uji berhasil–pintu, memenuhi dua syarat pintu.'],
['Nomor P diberikan saat belum lengkap; pencatatan Q sudah sah.','P diketahui melanggar syarat; Q baru menerima berkas dan belum diperiksa.','Menerima pelengkap bukan hasil pemeriksaan semua lampiran lengkap.','Pengirim dan tanggal tidak menggantikan pemeriksaan lampiran.'],
['Syarat semua tidak dipenuhi tiga pemain dari empat.','Prosedur mewajibkan revisi dan latihan, bukan mengeluarkan peserta.','Menunda angket menjaga agar penilaian dilakukan setelah pemahaman seluruh pemain benar.','Teks secara eksplisit memerintahkan perbaikan redaksi saat ada penjelasan salah.'],
['Izin untuk merekam berbeda objek dengan persetujuan materi yang diterbitkan.','Pertanyaan boleh disusun sambil menunggu izin sebelum wawancara.','Terbit harus mengikuti persetujuan kutipan, bukan mendahuluinya.','Izin harus diperoleh sebelum perekaman dimulai.'],
['Penjemuran hanya berlaku jika lembap, bukan untuk Q yang kering.','P belum punya hasil pemeriksaan pascajemur; Q justru sudah dinyatakan kering.','Timbang berada di hilir kondisi kering dan tidak membuktikan kondisi itu.','P kehilangan gerbang verifikasi, sedangkan Q sah mengambil jalur langsung.'],
['Tidak ada ketentuan yang menyatakan kotak menggantikan meja penerimaan.','Model rapuh terlindung, tetapi kata semua tetap mewajibkan pencatatan sebelum pasang.','Karya rapuh justru wajib dilindungi dalam kotak.','Pencatatan berlaku semua karya, bukan hanya karya tidak rapuh.'],
['Panduan mengakui kemungkinan layar Gagal setelah Kirim.','Cetak hanya diperintahkan untuk Berhasil, bukan bukti gagal.','Revisi menghilangkan pembeda hasil serta perbaikan dan kirim ulang.','Data sebelum unggah sesuai draf; ini tidak mengkritik perubahan Rani.'],
['Mengurangi keras suara tidak mengubah waktu masuk dua pembaca yang bertumpuk.','Panduan meminta revisi pergantian, bukan menghapus seluruh jeda.','Rekaman lama yang masih bertumpuk bukan hasil pemulihan.','Kesepakatan pergantian tetap mendahului rekam, tidak bergantung volume.'],
['Arman tidak bermasalah identitas; Bima justru belum lolos identitas.','Penutupan membutuhkan kedua syarat, bukan salah satunya.','Menukar nomor catatan tidak memastikan alat yang sebenarnya dikembalikan.','Kekurangan Arman dan nomor Bima memerlukan dua tindak lanjut berbeda.'],
['Cabang ilustrasi boleh dikerjakan kapan saja sehingga penghentian semua berlebihan.','Pemeriksaan ilustrasi tetap berjalan, verifikasi mendahului simpulan, keduanya mendahului rakit.','Menyesuaikan data ke simpulan membalik dasar pembuktian.','Ilustrasi selesai tidak membatalkan kewajiban verifikasi data.'],
['Jaket selesai dijahit masih harus diperiksa kondisinya.','Penjahitan tidak otomatis dinyatakan berhasil oleh panduan.','Celana basah belum selesai pengeringan maupun pemeriksaan ulang kebersihan.','Keutuhan celana tidak menggantikan jalur cuci–kering–periksa.'],
['Unggah menunggu pemeriksaan judul dan foto, bukan foto saja.','Cek ejaan nama harus mendahului pembuatan judul.','Teks mengizinkan foto dipilih selama pemeriksaan nama.','Judul belum ada sehingga tidak termasuk objek persetujuan foto.'],
['Jumlah tetap tidak boleh diasumsikan; itulah alasan ada penghitungan ulang.','Tanpa jumlah berangkat, hasil akhir tidak memiliki pembanding dari kelas.','Pada jumlah tidak cocok, izin koordinator tetap wajib walau sudah di titik kumpul.','Pulang langsung menghilangkan penahanan kelompok saat ada ketidakcocokan.'],
['Dialog sebelum penyatuan jelas, sehingga tidak ada bukti kegagalan terjemahan.','Musik terlalu keras merupakan penyebab yang kini dinyatakan dalam catatan final.','Atur ulang musik diikuti cek lagi; tindakan revisi belum bukti berhasil.','Rekaman dan musik siap hanya membuka penyatuan, belum meluluskan pemeriksaan ekspor.'],
['Izin A pukul 10.00 dan status B kosong tidak membentuk izin B pukul 11.00.','Konfirmasi harus cocok ruang dan jam; pengajuan baru belum dijawab.','Mengirim permintaan tidak memperluas cakupan konfirmasi sebelumnya.','Riwayat izin untuk A bukan izin memakai B pada jam berbeda.'],
['Nomor bersama foto merupakan penghubung identitas sampel ke bukti baru.','Guru meminta data tambahan, belum menyetujui identifikasi.','Pengamatan diajukan ulang lalu harus disetujui sebelum label permanen.','Tanpa catatan relasi nomor baru, foto lama kehilangan tautan ke sampel.'],
['Pemicu meja bantuan adalah nomor tak terbaca, bukan noda semata.','Nomor Fajar terbaca sehingga bisa dicek di daftar.','Nomor tercatat dan belum dipakai justru memicu penandaan sebelum serah.','Penandaan terpakai mendahului penyerahan dalam cabang yang dipenuhi Fajar.'],
['Kerapian ejaan tidak memberi hasil penilaian isi.','Pemeriksaan tanggapan isi tidak dapat digantikan mutu ejaan.','Isi harus dinyatakan selesai sebelum memasuki pemeriksaan ejaan.','Kembali ke penulis baru dipicu hasil alur masih tidak konsisten, belum ada di kasus ini.'],
['Angka grafik tetap berubah meski narasi tidak menyebut peserta.','Narasi tanpa angka tidak wajib diulang, sementara persetujuan grafik baru justru wajib.','Memperbarui grafik sambil mempertahankan narasi tak terdampak memenuhi pemulihan selektif dan pemeriksaan gabungan.','Grafik versi baru serta gabungan tetap membutuhkan pemeriksaan sesuai tingkatnya.'],
['Latihan boleh berjalan; pertandingan menunggu panitia menentukan nasib undian.','Lawan bukan pemegang kewenangan keputusan pengundian.','Verifikasi ulang tidak memberi tim hak memutus undian sendiri.','Tidak ada kewajiban mengulang pendaftaran atau menghentikan latihan yang diizinkan.'],
['Kering wajib setelah perbaikan, walau uji lama pernah lulus.','Perubahan rangka membuat bukti uji lama tidak cukup.','Pelat harus dilepas sebelum perbaikan dan uji awal harus kembali lulus.','Kembali ke menunggu kering menuntut uji awal, pasang pelat, lalu uji akhir.'],
['Penggantian bukti buram justru diperintahkan sebelum pemeriksaan isi.','Kesempatan penjelasan memulihkan pra-keputusan, masa tanggapan memulihkan pra-penutupan.','Keputusan harus dikirim sebelum masa tanggapan dan penutupan, bukan sesudahnya.','Aduan baru bukan syarat pemulihan hak penjelasan Sasa pada kasus ini.'],
['Narasi belum disetujui dan peninjauan warga tetap wajib.','Peta sudah disetujui sehingga gambar tidak perlu menunggu narasi.','Menggunakan waktu hari ini pada cabang siap tetap menjaga prasyarat narasi dan tinjauan gabungan.','Kesamaan waktu selesai bukan alasan menghapus pemeriksaan sejarawan.'],
['Perubahan panjang ruas menuntut ukuran dan garis baru sambil mempertahankan ikon yang diperbaiki.','Diagnosis ikon pada uji pertama tidak mencakup perubahan fisik baru.','Belum diuji bukan berarti bebas kesalahan; cetak menunggu uji lulus.','Hapus ikon menghilangkan komponen wajib peta lengkap; ukur semua juga tidak terarah.'],
['Koreksi salah dengar harus masuk ke versi kutipan akhir.','Aturan menyatakan anonim tetap memerlukan izin publikasi.','Identitas tetap disimpan terpisah dan tidak dicetak pada kutipan anonim.','Pemeriksaan transkrip bukan izin publikasi seluruh rekaman.'],
['Penambahan atribusi tetap harus diperiksa dan perubahan jenis memicu reset.','Aturan eksplisit perubahan ke video mengulang pemeriksaan format.','Kelulusan gambar tidak meluluskan format video yang belum diperiksa.','Sesudah format video lolos, atribusi tetap gerbang sebelum penilaian isi.'],
['Perubahan jam selalu memicu ulang benturan, tidak bergantung status ruang.','09.00 ditambah 30 menit adalah 09.30, masih dalam 08.00–12.00.','Pemeriksaan yang lolos tetap harus diikuti pengesahan versi perubahan.','Meminta perubahan bukan mengesahkan versi setelah pemeriksaan ulang.'],
['Cadangan harus dinilai serta disahkan sebelum penulis dihubungi.','Izin merupakan syarat mulai penyuntingan, bukan hanya cetak.','Jalur cadangan tetap anonim lalu disahkan, dimintakan izin, dan disunting jika berizin.','Semua pada susunan akhir mencakup pengganti yang masih disunting.']
];
questions[36].cognitive_level='C4';
questions[36].bukti_hots='Menganalisis keterkaitan versi kutipan, cakupan izin publikasi dan perlindungan identitas; bukan evaluasi strategi yang bersaing.';
questions[39].cognitive_level='C4';
questions[39].bukti_hots='Menganalisis prasyarat pada jalur penggantian naskah dan syarat semua naskah akhir selesai; tidak diklaim C5 hanya karena mengategorikan usul.';
const letters='ABCD';
const reviews=questions.map((q,i)=>{
 const id=i+121;
 q.telaah_hots=analyses[i];
 const changes=[];
 if(notes[id])changes.push(notes[id]);
 if(id===157||id===160)changes.push('Metadata kognitif: C5 → C4; bukti_hots dikoreksi karena tugas dominan analisis hubungan prasyarat, bukan evaluasi strategi. Kesulitan SULIT dipertahankan sebagai perkiraan editorial.');
 changes.push('Metadata: telaah_hots diganti dengan pertimbangan independen berbukti spesifik, termasuk batas kedalaman tugas bila relevan.');
 return {id,telaah_hots:analyses[i],ulasan_opsi:q.options.map((teks,j)=>({opsi:letters[j],teks,bukti:evidence[i][j],putusan:q.question_type==='PGK_KATEGORI'?q.kunci[letters[j]]:q.kunci.split(',').includes(letters[j])?'Benar':'Salah'})),decision:notes[id]?'REVISI_KONTEN':id===157||id===160?'KOREKSI_METADATA_KOGNITIF':'PERTAHANKAN_KONTEN',changes};
});
const limitations=[
'Audit editorial independen atas semua field 40 soal index 120–159 dan 160 opsi, dibandingkan dengan audit1 urutan 121–160 serta ringkasan/catatan revisinya. Audit lama tidak dijadikan bukti bahwa suatu klaim HOTS benar.',
'Pemetaan sesuai materi-topik.csv: SMP, Kelas 9, Bahasa Indonesia, Menemukan informasi, Urutan dan langkah. Pedoman AGENTS.md dibaca; tidak ada perubahan kode aplikasi Next.js.',
'Tingkat C4/C5 dan kesulitan adalah putusan editorial, bukan hasil uji siswa, daya pembeda, reliabilitas, DIF, atau pengukuran waktu.',
'Sebagian pengecoh sedang/sulit masih ekstrem, opsi benar cenderung panjang, dan pola gerbang persetujuan/prosedur berulang. HOTS sederhana tidak otomatis berarti sulit secara empiris; subopsi literal dapat tetap ada dalam tugas integratif.',
'Revisi konten nyata pada 132, 134, 137, 141, 142, 146, 147, 148 (8 soal). Koreksi level kognitif saja pada 157 dan 160 (2 soal); pembaruan catatan telaah independen pada seluruh 40 soal bukan dihitung sebagai revisi konten.',
'Seluruh kunci dipertahankan setelah verifikasi semantik. Sepuluh mudah non-HOTS; 30 sedang/sulit dipertahankan sebagai HOTS editorial C4/C5 dengan penajaman lima tugas rutin. Tidak mengklaim semua subopsi secara terpisah HOTS.',
'Nomor 159 telah memuat durasi 30 menit hasil audit terdahulu; tidak dihitung sebagai revisi baru. Sumber group1.json, audit1.json dan workbook tidak diubah.',
'Jejak SHA-256 sumber sebelum dan sesudah eksekusi helper diperiksa sama: '+JSON.stringify(before)
];
const out={questions,reviews,limitations};
const assert=require('node:assert/strict');
assert.equal(questions.length,40);assert.equal(reviews.length,40);assert.equal(evidence.length,40);assert.equal(analyses.length,40);
questions.forEach((q,i)=>{
 assert.deepEqual(Object.keys(q).sort(),Object.keys(original[i]).sort());
 assert.equal(q.options.length,4);assert.equal(q.option_review.length,4);assert.equal(reviews[i].ulasan_opsi.length,4);assert.equal(reviews[i].id,121+i);
 assert.equal(q.theme,'Menemukan informasi');assert.equal(q.topic,'Urutan dan langkah');
 if(q.question_type==='PGK_KATEGORI'){assert.deepEqual(Object.keys(q.kunci),[...letters]);Object.values(q.kunci).forEach(x=>assert(q.categories.includes(x)));}
 else {assert.match(q.kunci,/^[A-D](,[A-D])*$/);assert.equal(new Set(q.kunci.split(',')).size,q.kunci.split(',').length);if(q.question_type==='PG_TUNGGAL')assert.equal(q.kunci.length,1);assert.equal(q.categories.length,0);}
 assert.deepEqual(q.kunci,original[i].kunci);
 if(q.difficulty!=='MUDAH')assert(['C4','C5'].includes(q.cognitive_level));
});
for(const f of sources)assert.equal(hash(f),before[f]);
fs.writeFileSync(path.join(p,'review1-partD.json'),JSON.stringify(out,null,2)+'\n');
const reread=JSON.parse(fs.readFileSync(path.join(p,'review1-partD.json'),'utf8'));assert.deepEqual(reread,out);
console.log(JSON.stringify({status:'LULUS',questions:questions.length,reviews:reviews.length,opsi:reviews.reduce((n,r)=>n+r.ulasan_opsi.length,0),revisi_konten:Object.keys(notes).map(Number),koreksi_level:[157,160],kunci_diubah:0,sumber_tetap:true,kognitif:questions.reduce((a,q)=>(a[q.cognitive_level]=(a[q.cognitive_level]||0)+1,a),{})},null,2));
