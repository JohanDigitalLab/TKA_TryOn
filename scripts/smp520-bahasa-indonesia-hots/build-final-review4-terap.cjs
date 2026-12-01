'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const root = __dirname;
const load = name => JSON.parse(fs.readFileSync(path.join(root, name), 'utf8'));
const originals = load('group4.json').slice(80, 120);
const questions = structuredClone(originals).map((q, i) => ({ ...q, source_index: 481 + i }));
const evidence = [
['Label melarang mencampur benih antar-amplop; sisa benih Sari tetap dipisahkan.', 'Amplop Sari sudah dibuka sehingga kewajiban melipat dan menulis tanggal berlaku.', 'Merendam amplop tidak diperintahkan; ketentuan tempat kering justru menolak pembasahan.', 'Petunjuk menyediakan cara menyimpan sisa, bukan perintah membuang benih.'],
['Headset baru dipasang sesudah petugas menyalakan perangkat, bukan sesudah memilih rekaman.', 'Kartu menugaskan petugas, bukan Raka, untuk menyalakan perangkat.', 'Raka sudah mengambil nomor; tidak ada tahap mengambil nomor kedua.', 'Raka sudah memilih rekaman sejarah kota sehingga nomor dan kode sekarang diserahkan kepada petugas.'],
['Menyebut suara Bimo jelas lalu menyarankan akhir kalimat diperlambat cocok dengan dua hasil pengamatan Dina.', 'Kata selalu ceroboh menilai sifat Bimo, yang dilarang pelatih.', 'Jelek sekali tidak mengakui suara yang jelas dan bukan saran sopan tentang akhir kalimat.', 'Menolak memberi saran menghilangkan tahap tanggapan yang diminta pelatih.'],
['Besok pasti hujan merupakan ramalan, bukan pengamatan awan pukul 09.00.', 'Pengamatan bentuk berlapis tidak membuktikan jenis maupun tingkat bahaya awan.', 'Waktu 09.00 dan bentuk berlapis berasal dari pengamatan Nuri; ketidakpastian jenis dipertahankan.', 'Penilaian langit indah tidak menggantikan kewajiban mencatat waktu.'],
['Alamat lengkap hanya boleh ada di amplop untuk koordinator, bukan kartu pamer Lani.', 'Nama panggilan merupakan identitas depan kartu yang diperbolehkan pengumuman.', 'Nomor rumah seluruh peserta membuka informasi alamat yang tidak diperbolehkan pada papan pamer.', 'Menyalin alamat amplop ke kartu membatalkan pemisahan antara amplop privat dan pameran.'],
['Penggaris logam untuk mengikis termasuk cara dengan benda tajam yang dilarang.', 'Cat di atas debu menutup masalah, bukan membersihkan debu sesuai catatan perawatan.', 'Selokan dan pencucian seluruh papan tidak termasuk prosedur kain kering lembut.', 'Debu pada papan Arga tepat ditangani dengan kain kering lembut sebagaimana petunjuk.'],
['Izin harus mendahului rekaman; menekan tombol sesudah izin menjaga urutan itu.', 'Memotong jawaban mengurangi waktu menjawab yang harus diberikan kepada perajin.', 'Membiarkan pembuat anyaman menyelesaikan jawaban memenuhi hak giliran narasumber.', 'Tujuan jawaban alami tidak menggantikan izin sebelum merekam.'],
['Pensil diperlukan untuk rancangan pertama Fadil sebelum tinta digunakan.', 'Selebaran kelas kaligrafi mewajibkan alas meja; memasangnya memenuhi perlengkapan kerja Fadil sebelum memakai tinta.', 'Sudut belakang adalah lokasi nama yang ditetapkan untuk karya kaligrafi.', 'Tinta sebelum rancangan selesai membalik urutan yang dinyatakan selebaran.'],
['Kostum Rini bernomor 17 sehingga tas 17 memenuhi ketentuan nomor sama.', 'Pita buatan Rini sendiri adalah aksesori tambahan yang wajib dilepas.', 'Kancing lepas termasuk kerusakan yang wajib dilaporkan kepada petugas.', 'Tas 8 tidak sama dengan nomor kostum 17; penggantian tidak memenuhi kartu peminjaman.'],
['Melawan panah menyalahi arah tur yang harus diikuti Evan.', 'Titik bernomor memang tempat berhenti untuk mendengarkan rekaman.', 'Menyela rekaman bertentangan dengan waktu bertanya pada akhir tur.', 'Mengabaikan seluruh titik dengar menghilangkan kegiatan utama; pintu staf juga tidak ditetapkan sebagai rute tur.'],
['Satu-satunya penjaga laboratorium malam tetap menunjuk seorang tertentu walaupun nama dihapus.', 'Kerusakan keran lantai dua sudah diperiksa; melindungi pelapor tidak mengharuskan seluruh fakta dibuang.', 'Menghapus jabatan unik melindungi identitas sambil mempertahankan fakta keran rusak yang sudah diverifikasi.', 'Fakta keluhan benar tidak sama dengan izin tertulis; pelapor justru menolak namanya dimuat.'],
['Dua sesi setara dapat membagi 24 orang menjadi 12 per sesi, di bawah kapasitas 18, dengan akses kursi roda.', 'Material renovasi masih menghalangi jalur keluar aula sehingga pemakaian aula gagal syarat keselamatan.', 'Ruang atas hanya bertangga sehingga luasnya tidak mengatasi hambatan peserta berkursi roda.', '24 orang melampaui kapasitas ruang bawah 18; satu sesi bukan syarat wajib panduan.'],
[],
['Mengganti semua dengan pasti tetap mengubah satu sup dingin hampir tutup menjadi kepastian berlebihan.', 'Teman yang sudah tidak suka sup merupakan sampel tersaring berdasarkan selera, bukan pembeli lintas waktu.', 'Satu kejadian pada jam hampir tutup belum cukup untuk menghapus menu bagi semua pembeli.', 'Mencatat waktu kejadian mempertahankan keluhan faktual; tanggapan lintas waktu menguji apakah masalah meluas.'],
['Penjaga stasiun tetap harus memilih keselamatan orang lain dengan risiko terbukanya rahasia keluarga; struktur dilema terpelihara.', 'Membeli tiket tanpa hambatan menghapus pertentangan dua kepentingan pada naskah mercusuar.', 'Dialog mensyaratkan akibat keputusan tetap terbaca; menghapus akibat justru melanggarnya.', 'Properti laut hanya unsur latar; mempertahankannya tidak menggantikan konflik pilihan yang dihilangkan.'],
[],
['Titik-titik menghapus negasi tidak dan menghasilkan sikap menolak, berlawanan dengan ucapan asli.', 'Memulihkan tidak menolak dan syarat jalur pejalan kaki menjaga sikap bersyarat serta arsip asli.', 'Pedoman mengharuskan rekaman asli disimpan tanpa perubahan; draf pamer bukan penggantinya.', 'Tambahan emosi marah tidak bersumber dari ucapan; bagian tak terdengar pun harus ditandai, bukan ditebak.'],
['Menghapus seluruh kata baru mengabaikan dukungan pantulan cahaya untuk memahami berkilau.', 'Kamus tidak menggantikan penjelasan kontekstual istilah karantina yang menentukan larangan keluar.', 'Berkilau sudah diberi petunjuk makna; menghapus alasan tidak boleh keluar merusak hubungan kausal alur.', 'Pantulan cahaya menjelaskan berkilau, sedangkan karantina belum diberi konteks dan menjadi alasan tindakan tokoh.'],
[],
[],
['Kedekatan busa dengan bengkel tidak membuktikan aliran limbah bengkel sebagai sumbernya.', 'Foto membuktikan busa terlihat di sungai dekat bengkel, tetapi tanpa uji air atau catatan limbah penyebab belum pasti.', 'Tidak adanya uji air berarti belum ada kepastian keamanan, bukan sungai pasti aman.', 'Keberadaan busa merupakan pengamatan yang sah; dapat ditulis tanpa tuduhan sehingga tidak perlu dihapus.'],
['Pesan awal meminta Jo menunggu pembicaraan halaman; terima kasih sesudahnya tidak mengubah bukti persetujuan awal.', 'Persetujuan belajar satu jam sudah eksplisit dan tidak batal akibat masalah pekerjaan halaman.', 'Hasil halaman terlihat bukan kriteria kredit; hasil belajar diuji juga bukan syarat dalam catatan bank waktu.', 'Belajar satu jam disetujui sebelum kegiatan; pujian halaman mengapresiasi hasil tanpa membuktikan persetujuan awal dua jam.'],
[],
['Izin memakai pengalaman kehilangan pekerjaan bukan izin memuat alamat tepat dan ciri pengenal yang tidak relevan.', 'Alamat tepat dan satu-satunya pekerjaan di gang dapat mengenalkan tetangga; menyamarkannya menjaga privasi.', 'Ungkapan dan alur sendiri memenuhi syarat karya asli walaupun inspirasi pengalaman telah diizinkan.', 'Nama samaran tidak menutup alamat tepat yang tetap dapat menunjuk tetangga Lela.'],
[],
['Uji dua hari tidak mencakup hari hujan maupun pembagian rapor sehingga tidak membuktikan keberhasilan semua hari.', 'Status sementara dan penyebutan dua kondisi belum diamati membatasi simpulan sesuai cakupan uji.', 'Uji hari hujan dan rapor menanggapi celah bukti yang penting sebelum kebijakan setahun penuh.', 'Menghapus keterbatasan menyembunyikan fakta bahwa dua kondisi penting belum pernah diamati.'],
['Dua menit hilang karena mikrofon panitia, bukan karena kelompok menolak bicara; pemulihan diperlukan agar alasan bus dapat dijelaskan.', 'Jam selesai sesudah bus terakhir adalah dampak usul yang relevan; tuduhan tidak setia menyerang martabat kelompok.', 'Jatah tiga menit pada jam dinding hanya memberi kelompok keempat satu menit efektif, berbeda dari tiga kelompok lain.', 'Pemulihan kesempatan tidak mewajibkan penerimaan jadwal; alasan relevan dan dampak tetap harus dipertimbangkan.'],
['Nota 2000 mungkin milik foto lain karena amplop sering dipindah; tanggal cetak juga bukan otomatis tanggal pengambilan.', 'Dua ingatan, nota, dan spanduk dipertahankan sebagai petunjuk; arsip acara masih perlu memastikan tahun pemotretan.', 'Pertemuan kelima tidak dapat dihitung tahunan dari 1996 jika keteraturan pertemuan tidak diketahui.', 'Nota belum pasti terkait foto dan perbedaan ingatan tidak membuktikan paman sengaja berbohong.'],
[],
[],
['Larangan berlaku untuk dana utama; cadangan secara khusus membolehkan penyesuaian akses yang diperlukan.', 'Rp60.000 cukup ditutup cadangan Rp80.000; pencatatan menjaga Rp300.000 dana utama utuh untuk bahan bersama.', 'Membayar pegangan dari dana utama mengurangi bahan pokok dan melanggar sumber dana yang ditentukan.', 'Alat favorit ketua bukan kebutuhan agar peserta dapat berkegiatan; menghabiskan cadangan tidak sesuai tujuan pengecualian.'],
['80 pengguna aplikasi dan 12 warga tanpa telepon dijangkau dengan metode berbeda; penggabungan angka menyembunyikan cakupan yang hilang.', 'Persentase tidak membuat survei aplikasi dan wawancara tatap muka setara atau mewakili warga di luar keduanya.', 'Jumlah 12 yang lebih kecil tidak membuat kebutuhan warga tanpa telepon hilang dari pertimbangan akses loket.', 'Pelaporan terpisah menjaga batas bukti; loket sementara dan tanggapan tambahan menghindari penutupan sebelum kelompok tak terjangkau dilibatkan.'],
['Kalimat Aku akhirnya memilih kehilangan keputusan akhir; surat hanya menyebut pertimbangan pindah sehingga salinan harus berlabel kemungkinan.', 'Mempertimbangkan pindah dalam surat bukan bukti akhirnya pindah; menulisnya pada asli juga melanggar larangan mengisi dugaan.', 'Sponsor ingin akhir utuh tetapi pedoman tetap mewajibkan label rekonstruksi pada salinan.', 'Kalimat yang tersisa masih bukti asli; menghapusnya bertentangan dengan perbaikan seminimal mungkin.'],
[],
['Hadiah persahabatan tidak memuat kewajiban rahasia sehingga alasan penolakan tokoh hilang.', 'Catatan janji kerahasiaan memulihkan fungsi tanda ikatan serta alasan tokoh menolaknya.', 'Mengubah penolakan menjadi penerimaan mengubah sikap tokoh yang wajib dipertahankan penerjemah.', 'Menghapus penolakan beserta akibatnya memutus sebab-akibat, bukan menemukan padanan budaya.'],
['Protokol dipicu peringatan resmi untuk lokasi kemah, tidak menunggu petir terlihat.', 'Gedung A hanya berkapasitas 30, bukan 50; berdiri rapat tidak memenuhi kapasitasnya.', 'Gedung B berkapasitas 60 tetapi atap rusak belum diperiksa; kapasitas dan kelayakan berbeda.', 'Peserta masih di rumah sehingga pembatalan dan pemberitahuan dapat mencegah keberangkatan; tidak memindahkan mereka ke A atau B yang gagal syarat.'],
[],
[],
[],
['Turun 12 ke 4 kg bersamaan dengan peserta 120 ke 50 dan porsi diperkecil; angka mentah belum membuktikan pengaruh program bagi semua.', 'Pengukuran sebanding serta pemeriksaan porsi menanggapi dua perancu sambil menjaga kebutuhan makan peserta.', 'Porsi kecil bagi siapa pun mengabaikan peserta yang membutuhkan porsi lebih banyak, yang secara eksplisit dilindungi pedoman.', 'Kilogram adalah satuan yang sama, tetapi kelompok 120 dan 50 orang memiliki peluang menghasilkan sisa yang berbeda.']
];
const notes = [
'481: penerapan langsung petunjuk amplop terbuka; C3, bukan HOTS.',
'482: melanjutkan urutan layanan setelah pemilihan katalog; C3.',
'483: menerapkan format apresiasi lalu saran; C3, bahasa sopan tidak otomatis HOTS.',
'484: mengisi format jurnal dengan waktu dan bentuk teramati; C3. Perbaikan tebakan stratus sudah ada pada group4, tidak dihitung revisi baru.',
'485: memindahkan aturan nama panggilan ke kartu pamer; C3.',
'486: memilih alat sesuai prosedur debu; C3.',
'487: dua jawaban langsung dari izin rekam dan giliran menjawab; PGK tidak menaikkan level C3.',
'488: memilih perlengkapan dan urutan eksplisit; tiga jawaban tetap C3.',
'489: mengelompokkan nomor tas, aksesori, dan laporan kancing sesuai aturan langsung; C3.',
'490: klasifikasi arah, titik dengar, dan waktu bertanya secara langsung; C3.',
'491: C5 dipertahankan karena harus menyimpulkan kebocoran identitas melalui jabatan tunggal dan mempertahankan kepentingan publik yang sudah terverifikasi.',
'492: C5 dipertahankan: menolak asumsi ketua tentang satu sesi dan menguji kapasitas, akses, keselamatan serta kesetaraan pengulangan; penguatan ini sudah ada pada group4.',
'',
'494: C5 dipertahankan: menilai bias seleksi teman yang tidak suka sup dan bias jam hampir tutup sebelum keputusan menghapus menu.',
'495: C4 dipertahankan: memetakan konflik keselamatan versus rahasia keluarga ke stasiun; kesamaan laut tidak sama dengan kesamaan struktur konflik.',
'',
'497: C5 dipertahankan: penghilangan negasi membalik posisi narasumber, sedangkan pemotongan syarat menghapus sifat dukungannya; versi pamer dan arsip harus dibedakan.',
'498: C4 dipertahankan: membedakan hubungan petunjuk makna berkilau dan fungsi karantina sebagai sebab alur, bukan sekadar memilih kata asing.',
'',
'',
'501: C5 dipertahankan: menilai kekuatan bukti foto, menolak tuduhan sebab serta klaim aman yang sama-sama tidak ditopang data.',
'502: C4 dipertahankan: menafsirkan perbedaan fungsi pesan awal dan ucapan terima kasih; penguatan kronologi ini sudah ada pada group4 dan tidak dihitung revisi baru.',
'',
'504: C5 dipertahankan: izin inspirasi tidak sama dengan izin identitas dan tidak menggantikan orisinalitas; ciri unik dan alamat memerlukan penilaian identifikasi ulang.',
'',
'506: C5 dipertahankan: memeriksa kecukupan transfer hasil dua hari ke kebijakan tahunan dan memilih kondisi uji yang belum tercakup.',
'507: C4 dipertahankan: dua menit gangguan menyebabkan ketidaksetaraan efektif; pemulihan hak bicara tidak sama dengan kewajiban menerima usul. Penguatan sudah ada pada group4.',
'508: C5 dipertahankan: nota cetak dan nomor pertemuan tampak menguatkan 2000 tetapi masing-masing memiliki asumsi hubungan foto dan frekuensi; penguatan sudah ada pada group4.',
'',
'',
'511: C5 dipertahankan: membatasi pengecualian pada tujuan akses dan sumber cadangan tanpa menghapus larangan dana utama; bukan sekadar menghitung uang.',
'512: C5 dipertahankan: menguji ketidaksetaraan metode dan cakupan survei sekaligus dampak penutupan loket terhadap warga tanpa telepon.',
'513: C5 dipertahankan: membedakan pertimbangan dan keputusan, serta izin rekonstruksi pada salinan dari pelestarian bukti asli di bawah tekanan sponsor.',
'',
'515: C5 dipertahankan: menguji fungsi janji budaya yang menjelaskan penolakan; padanan mudah dibaca gagal kausal sehingga catatan lebih tepat.',
'516: C5 dipertahankan: kedua bangunan gagal pada syarat berbeda dan kebutuhan serentak menutup pembagian sesi; pembatalan aman didukung status peserta belum berangkat yang sudah ada pada group4.',
'',
'',
'',
'520: C5 dipertahankan: memisahkan penurunan angka, atribusi sebab dengan dua perancu, dan batas etis kecukupan porsi; satu indikator tidak menggantikan ketiganya.'
];
const reasons = {};
function revise(index, patch, why, proofs, note) {
  const i = index - 481;
  Object.assign(questions[i], patch);
  evidence[i] = proofs;
  notes[i] = note;
  reasons[index] = why;
}
revise(493, {
  stimulus: 'Esai pengelola kebun: Hemat air berarti memenuhi kebutuhan tanaman tanpa pemakaian sia-sia. Kondisi akar perlu diperhatikan, bukan kalender semata. Penampung hujan harus tertutup.\nKasus: Pada Jumat bebas penyiraman, permukaan dua bedeng tampak kering. Catatan pemeriksaan kedalaman akar menunjukkan bedeng P masih lembap dan daunnya tegak; bedeng Q kering sampai akar dan mulai layu. Tong air hujan terbuka berisi 20 liter. Uji kemarin menunjukkan Q pulih dengan 6 liter; menambah air setelah tanah cukup lembap hanya menghasilkan aliran keluar. Ketua mengusulkan membagi seluruh air sama rata agar adil.',
  pertanyaan: 'Penyesuaian mana paling kuat setelah menilai usul ketua dan bukti kondisi kedua bedeng?',
  options: ['Membagi masing-masing 10 liter karena jumlah sama membuktikan kebutuhan sama.', 'Mengairi Q bertahap dengan acuan uji 6 liter dan memeriksa kelembapannya, menunda P selama akar masih lembap, lalu menutup tong.', 'Memberi P dan Q masing-masing 6 liter karena hasil uji pada Q pasti berlaku pada setiap bedeng.', 'Menutup tong dan menunggu Sabtu untuk kedua bedeng karena permukaan tanah tidak dapat menjadi bukti apa pun.'],
  pembahasan: 'Kesamaan permukaan kering menyembunyikan perbedaan pada akar. Bukti Q mendukung penyiraman terarah dengan pemeriksaan ulang, bukan transfer tak bersyarat ke P atau pembagian rata seluruh persediaan. Tong tetap harus ditutup.',
  clue: 'Bandingkan bukti permukaan, kondisi akar, dan cakupan uji pemulihan.',
  bukti_hots: 'Mengevaluasi indikator kelembapan yang berbeda kedalaman, keterterapan hasil uji, dan asumsi adil berarti volume sama.',
  telaah_hots: 'C5: keputusan memerlukan penilaian kekuatan bukti dan batas transfer antarbedeng, bukan sekadar menjalankan larangan kalender.'
}, 'Butir awal hanya mencocokkan tanah kering dengan penyiraman dan tong terbuka dengan penutupan; ditambah bukti pembeda dan alternatif pembagian yang perlu dievaluasi.', [
'10 liter per bedeng mengabaikan akar P yang masih lembap dan risiko aliran keluar sesudah kebutuhan Q terpenuhi.', 'Akar Q kering dan daun layu mendukung tindakan; uji 6 liter menjadi acuan yang diperiksa ulang, sedangkan P belum membutuhkan dan tong harus ditutup.', 'Uji 6 liter hanya pada Q; kondisi akar P berbeda sehingga generalisasi volume tidak didukung.', 'Bukti bukan hanya permukaan: akar Q sudah kering dan daun layu; menunggu kalender mengabaikan dua bukti kebutuhan.'
], '493: C5 setelah revisi substantif; menilai indikator permukaan versus akar, transfer hasil uji Q, dan keadilan pembagian air.');
revise(496, {
  stimulus: 'Ringkasan panduan peta warga: Untuk perjalanan anak, keselamatan penyeberangan dan kemampuan seluruh anggota melintasi jalur harus dipenuhi. Data rute harus berlaku pada waktu perjalanan; jarak pendek bukan pengganti pemeriksaan.\nKasus: Kelompok berangkat pukul 09.00 dan seorang anggota memakai kruk. P sepanjang 400 meter memiliki pendamping penyeberangan mulai 10.00. Q sepanjang 600 meter memiliki pendamping mulai 08.00; papan lama menyatakan trotoarnya ditutup, tetapi berita acara pagi ini menyatakan trotoar sudah dibuka, rata, dan telah dicoba anggota berkruk. R sepanjang 800 meter tanpa penyeberangan tampak terbuka pada peta kemarin, tetapi laporan pengelola pagi ini menyebut jembatannya ditutup hingga siang. Ketua memilih R karena peta menunjukkan tidak perlu menyeberang.',
  pertanyaan: 'Rekomendasi mana paling dapat dipertanggungjawabkan untuk keberangkatan pukul 09.00?',
  options: ['P karena keberadaan pendamping pukul 10.00 membuktikan rute aman sejak pagi.', 'R karena informasi tidak ada penyeberangan lebih penting daripada penutupan jembatan terbaru.', 'Q karena pemeriksaan terbaru membuktikan akses kruk dan pendamping tersedia pada waktu perjalanan, sedangkan dasar pilihan R sudah tidak berlaku.', 'Menunda semua perjalanan hingga siang karena papan lama Q tetap harus mengalahkan berita acara pembukaan terbaru.'],
  pembahasan: 'Q memenuhi akses yang sudah diuji dan waktu pendamping. Informasi baru mengubah status Q dan R; P belum memiliki pendamping saat pukul 09.00. Tidak ada dasar menunda ketika alternatif yang memenuhi syarat tersedia.',
  clue: 'Uji kebaruan bukti dan kecocokan jam, bukan hanya ciri rute pada peta.',
  bukti_hots: 'Mengevaluasi pertentangan sumber lama dan terbaru serta cakupan waktu pendamping pada tiga rute.',
  telaah_hots: 'C5: harus memperbarui status rute berdasarkan bukti yang relevan dan menolak alasan ketua yang memakai satu kelebihan dari data usang.'
}, 'Pilihan awal R tersedia langsung sebagai satu-satunya rute lolos; revisi meminta evaluasi pembaruan bukti dan jangkauan waktu.', [
'P didampingi mulai 10.00, satu jam setelah keberangkatan; ketersediaan nanti tidak membuktikan keamanan pukul 09.00.', 'Jembatan R ditutup hingga siang menurut laporan terbaru, sehingga tidak menyeberang jalan saja tidak membuat rute dapat dilalui.', 'Berita acara pagi ini mengonfirmasi Q terbuka dan dicoba pengguna kruk; pendamping sejak 08.00 tersedia saat 09.00.', 'Papan lama Q telah dikoreksi berita acara dan uji akses; menunda semua mengabaikan alternatif yang sudah terbukti memenuhi syarat.'
], '496: C5 setelah revisi; siswa menyelesaikan konflik sumber dan waktu berlaku, bukan mencocokkan tiga deskripsi statis.');
revise(499, {
  stimulus: 'Memo donasi: Bantuan dinilai dari kebutuhan penerima yang benar-benar terpenuhi. Pengalihan barang layak yang tidak dibutuhkan memerlukan persetujuan penerima. Barang rusak belum dapat dihitung sebagai bantuan layak.\nKasus: Pos belajar membutuhkan dua lampu. Kiriman berisi novel layak dan dua lampu rusak. Pesan koordinator pos: “Novel boleh dialihkan ke perpustakaan jika mereka menukar dengan dua lampu yang sudah diuji menyala.” Perpustakaan bersedia menerima novel tetapi baru menjanjikan mencari lampu minggu depan. Teknisi menawarkan memeriksa kiriman rusak besok, tanpa menjamin dapat diperbaiki. Pengurus ingin melaporkan kebutuhan dua lampu sudah selesai hari ini.',
  pertanyaan: 'Langkah dan pelaporan mana paling dapat dipertanggungjawabkan?',
  options: ['Mengalihkan novel hari ini dan melaporkan dua lampu terpenuhi karena perpustakaan bersedia mencarinya.', 'Menahan novel selamanya karena pesan bersyarat tidak pernah dapat menjadi persetujuan yang sah.', 'Menunda pengalihan sampai syarat dua lampu teruji terpenuhi, memeriksa kemungkinan perbaikan, dan melaporkan kebutuhan lampu masih belum selesai.', 'Menghitung dua lampu rusak sebagai bantuan layak karena teknisi sudah bersedia memeriksanya.'],
  pembahasan: 'Persetujuan pengalihan ada tetapi bersyarat pada pertukaran nyata dua lampu teruji. Janji mencari dan tawaran pemeriksaan belum memenuhi kebutuhan. Pemeriksaan dapat diteruskan tanpa lebih dulu mengklaim perbaikan berhasil.',
  clue: 'Bedakan persetujuan bersyarat, janji tindakan, dan hasil yang sudah teruji.',
  bukti_hots: 'Mengevaluasi cakupan pesan persetujuan dan status bukti pemenuhan kebutuhan pada dua jalur perolehan lampu.',
  telaah_hots: 'C5: perlu menafsirkan syarat pesan dan membedakan kemungkinan pemulihan dari hasil aktual, bukan hanya memisahkan barang rusak.'
}, 'Kasus awal hanya menerapkan tiga aturan; ditambah izin bersyarat, janji pengadaan, dan pemeriksaan yang belum menjadi hasil.', [
'Pesan meminta pertukaran dengan lampu sudah diuji; kesediaan mencari minggu depan belum mengaktifkan izin maupun memenuhi kebutuhan hari ini.', 'Pesan memungkinkan pengalihan ketika dua lampu teruji tersedia; menahan selamanya mengubah syarat menjadi larangan mutlak.', 'Novel belum dialihkan di luar syarat; pemeriksaan lampu rusak tetap terbuka tanpa mengklaim kebutuhan dua lampu sudah terpenuhi.', 'Kesediaan teknisi memeriksa besok tidak membuktikan dua lampu rusak sudah berfungsi hari ini.'
], '499: C5 setelah revisi; menilai bukti hasil versus janji dan cakupan persetujuan bersyarat.');
revise(500, {
  stimulus: 'Petikan fabel: Pipit menawarkan terbang bersama untuk menyeberangi rawa, tetapi kura-kura tidak dapat mengikutinya. Mereka akhirnya membuat lintasan ranting yang dapat dipakai keduanya. Pipit menyadari bahwa cara yang nyaman bagi pemberi belum tentu membuka jalan bagi penerima.\nKasus: Kelompok membagikan audio berisi penjelasan langkah percobaan dan peringatan kapan pemanasan harus dihentikan. Anggota yang sulit mendengar menerima transkrip otomatis. Saat diuji, ia dapat membaca urutan, tetapi kata “jangan” pada peringatan hilang dari transkrip. Ketua berkata menyediakan dua format sudah sama dengan lintasan ranting dalam fabel. Audio asli memuat peringatan dengan jelas; waktu cukup untuk memeriksa seluruh transkrip sebelum percobaan.',
  pertanyaan: 'Tanggapan mana paling tepat terhadap analogi ketua?',
  options: ['Mempertahankan audio dan memeriksa serta memperbaiki transkrip agar makna peringatan dan urutan sama-sama dapat diakses sebelum percobaan.', 'Menerima analogi karena dua format selalu membuktikan kedua kelompok menerima makna yang setara.', 'Menghapus audio agar semua anggota bergantung pada transkrip otomatis yang sama.', 'Memeriksa ejaan nama tokoh pada transkrip saja karena kata yang hilang tidak mengubah jumlah format.'],
  pembahasan: 'Lintasan dalam fabel benar-benar bisa dilalui, bukan hanya tersedia. Hilangnya negasi mengubah makna peringatan sehingga akses belum setara walaupun ada dua format. Pemeriksaan transkrip mempertahankan dukungan audio dan memperbaiki hambatan baca.',
  clue: 'Bandingkan keberadaan sarana dengan keberhasilan menyampaikan makna.',
  bukti_hots: 'Menguji analogi fabel terhadap akses nominal versus fungsional dan akibat penghilangan negasi.',
  telaah_hots: 'C4: harus menghubungkan fungsi lintasan yang bisa dilalui dengan transkrip yang menyampaikan makna, bukan hanya memilih tambahan format.'
}, 'Analogi awal diikuti moral eksplisit dan solusi transkrip langsung; revisi menghadirkan dukungan nominal yang gagal secara semantik.', [
'Audio jelas tetap berguna; transkrip kehilangan jangan sehingga pemeriksaan dan perbaikan makna diperlukan sebelum percobaan.', 'Dua format sudah ada tetapi peringatan terbalik pada salah satunya; jumlah format bukan bukti akses makna.', 'Menghapus audio tidak mengembalikan negasi transkrip dan malah menghilangkan sumber peringatan yang benar.', 'Masalah yang teramati adalah negasi peringatan, bukan nama; perbaikan ejaan nama tidak memulihkan makna.'
], '500: C4 setelah revisi; menguji kesetaraan relasi fabel dan kasus serta membedakan sarana nominal dari akses bermakna.');
revise(503, {
  stimulus: 'Pedoman poster kesehatan: Anjuran perlu dapat dilakukan pembaca, tanpa menjanjikan hasil mutlak. Alternatif alat disebut setara jika peserta tanpa alat tetap dapat mengikuti kegiatan dan memperoleh pengakuan yang sama.\nKasus: Poster berbunyi “Aplikasi langkah pasti membuat semua siswa bugar; tersedia catatan kertas bagi yang tidak punya telepon.” Petunjuk kecil menyebut hanya unggahan aplikasi yang mendapat sertifikat. Uji coba pada sepuluh sukarelawan pengguna aplikasi menunjukkan mereka lebih sering berjalan selama tiga hari; kondisi siswa lain belum diuji. Tim ingin mempertahankan ajakan bergerak serta aplikasi sebagai pilihan.',
  pertanyaan: 'Pilih semua komponen revisi yang layak digabungkan setelah menilai isi utama, petunjuk kecil, dan bukti uji coba. Komponen tidak harus menjadi poster lengkap.',
  options: ['Mengganti jaminan kebugaran dengan ajakan bergerak sesuai kemampuan; hasil tiga hari pada sukarelawan belum membuktikan hasil semua siswa.', 'Mempertahankan syarat sertifikat hanya lewat aplikasi karena keberadaan formulir kertas sudah membuktikan kesetaraan.', 'Menerima catatan kertas untuk pengakuan keikutsertaan dengan kriteria yang sama seperti unggahan aplikasi.', 'Tetap menawarkan aplikasi sebagai pilihan, tetapi menghapus ketergantungan pengakuan pada kepemilikan telepon.'],
  pembahasan: 'A membatasi klaim pada kekuatan bukti. C dan D memperbaiki ketimpangan yang disembunyikan petunjuk sertifikat. B mempertahankan alternatif semu; tersedia kertas belum berarti hak peserta setara.',
  clue: 'Periksa hasil yang diukur dan apakah aturan pengakuan benar-benar setara.',
  bukti_hots: 'Mengevaluasi keterterapan uji sukarelawan dan kontradiksi antara akses yang diiklankan dengan syarat pengakuan.',
  telaah_hots: 'C5: opsi memerlukan penilaian cakupan bukti dan akses fungsional, bukan sekadar menghapus kata pasti.'
}, 'Komponen awal mengulang larangan janji dan alternatif kertas; revisi menuntut membaca kontradiksi petunjuk kecil dan keterbatasan uji.', [
'Uji hanya mengukur frekuensi jalan tiga hari pada sepuluh sukarelawan, bukan kebugaran semua siswa; ajakan tanpa jaminan lebih tepat.', 'Kertas tidak memberi sertifikat menurut petunjuk kecil; keberadaan formulir belum menghasilkan pengakuan setara.', 'Menerima catatan kertas dengan kriteria sama mengatasi pengecualian sertifikat bagi siswa tanpa telepon.', 'Aplikasi tetap dapat digunakan tanpa menjadikan telepon sebagai gerbang pengakuan, sesuai tujuan mempertahankan pilihan teknologi.'
], '503: C5 setelah revisi; menilai kontradiksi syarat sertifikat dan jangkauan bukti, bukan tiga penerapan aturan terpisah.');
revise(505, {
  stimulus: 'Artikel pengelolaan suara: Ruang tenang bukan berarti semua kegiatan dihentikan. Pemindahan atau penjadwalan harus menjaga akses nyata kedua kelompok, bukan sekadar mengirim pengumuman.\nKasus: Perkusi bersamaan dengan konsultasi yang telah dijanjikan. Aula kosong tersedia, tetapi uji kemarin menunjukkan bunyi dari aula masih terdengar jelas di ruang konsultasi melalui ventilasi bersama. Ruang studio berperedam juga tersedia pada jam itu, dapat diakses seluruh pemain, dan uji saat konsultasi menunjukkan bunyi latihan tidak terdengar di ruang konsultasi. Jadwal latihan alternatif dapat dipilih bila disepakati peserta tanpa mengubah janji konsultasi. Ketua menganggap setiap perpindahan ruang otomatis menyelesaikan gangguan.',
  pertanyaan: 'Pilih semua keputusan yang didukung bukti kasus dan prinsip artikel. Keputusan dapat menjadi alternatif, tidak harus dilaksanakan bersamaan.',
  options: ['Memindahkan latihan ke studio berperedam dan mengumumkan lokasi baru kepada seluruh peserta.', 'Memindahkan latihan ke aula tanpa pemeriksaan lain karena ruangan berbeda pasti memutus gangguan suara.', 'Menjaga konsultasi pada janji semula dan menolak klaim bahwa pemindahan ke aula saja sudah cukup.', 'Menawarkan jadwal latihan lain yang disepakati dan diberitahukan kepada peserta tanpa mengubah konsultasi.'],
  pembahasan: 'Uji ventilasi menunjukkan aula tidak menyelesaikan sebab gangguan. Studio telah terbukti memutus gangguan dan akses pemain tetap ada; penjadwalan lain juga sah dengan persetujuan serta pemberitahuan. Konsultasi tetap harus berjalan sesuai janji.',
  clue: 'Bedakan pindah lokasi dengan terputusnya jalur gangguan suara.',
  bukti_hots: 'Mengevaluasi efektivitas kausal perpindahan berdasarkan uji ruang dan membandingkannya dengan alternatif jadwal terkoordinasi.',
  telaah_hots: 'C5: klaim ketua harus diuji terhadap bukti lintasan suara; nama ruang berbeda tidak cukup.'
}, 'Aula kosong pada soal awal langsung memberi jawaban; revisi menguji efektivitas pemindahan dan memperjelas opsi sebagai alternatif.', [
'Studio tersedia, akses semua pemain terkonfirmasi, dan uji menunjukkan suara tidak mencapai konsultasi; pengumuman menjaga akses peserta.', 'Uji kemarin justru menunjukkan bunyi aula mencapai konsultasi melalui ventilasi; ruang berbeda bukan bukti gangguan terputus.', 'Janji konsultasi tetap berlaku dan bukti suara aula menolak klaim ketua bahwa perpindahan saja cukup.', 'Kasus membolehkan jadwal lain dengan kesepakatan peserta; pemberitahuan dan tidak mengubah konsultasi menjaga kedua akses.'
], '505: C5 setelah revisi; menilai apakah solusi memutus sebab gangguan, bukan sekadar memilih pindah atau jadwal ulang.');
revise(509, {
  stimulus: 'Ulasan layanan digital: Kecepatan dinilai bersama keberhasilan pengguna menyelesaikan urusan. Bantuan baru efektif jika menghasilkan pendaftaran sah, bukan hanya menerima keluhan.\nKasus: Dari 100 pengguna jaringan sekolah, 95 menyelesaikan formulir. Dari 20 warga berkoneksi lemah, empat selesai; enam belas dibantu meja layanan dan mendapat tanda terima. Pemeriksaan menunjukkan tanda terima itu hanya bukti pengaduan; data belum dimasukkan ke daftar peserta. Panitia mengumumkan “111 dari 120 warga sudah terdaftar” dengan menambahkan 95 dan 16, sementara empat pendaftar desa terlewat. Meja bantuan mampu memasukkan data dan menerbitkan bukti pendaftaran sah jika tugasnya diubah.',
  pertanyaan: 'Kategorikan keputusan sebagai Mendukung atau Tidak mendukung prinsip ulasan setelah menilai proses dan angka panitia.',
  options: ['Mengubah meja bantuan menjadi jalur pemasukan data dan bukti pendaftaran sah bagi enam belas warga yang belum selesai.', 'Menerima angka 111 sebagai pendaftar sah karena tanda terima pengaduan sama fungsinya dengan bukti pendaftaran.', 'Melaporkan 99 pendaftar sah saat ini serta memisahkan enam belas pengaduan yang belum selesai, lalu menguji penyelesaian pada koneksi lemah.', 'Menutup bantuan karena keberhasilan 95 dari 100 di sekolah membuktikan hambatan warga desa sudah teratasi.'],
  pembahasan: 'Pendaftar sah saat ini 95 ditambah empat, yaitu 99. Enam belas tanda pengaduan belum menghasilkan pendaftaran. A memperbaiki jalur bantuan, C memperbaiki indikator dan pengujian, sedangkan B dan D menyamakan proses yang berbeda atau menggeneralisasi jaringan sekolah.',
  clue: 'Telusuri apa yang dibuktikan setiap tanda terima, bukan hanya jumlahnya.',
  bukti_hots: 'Menganalisis kesalahan definisi indikator selesai dan mengevaluasi efektivitas bantuan serta generalisasi antarkoneksi.',
  telaah_hots: 'C5: perlu menilai status dokumen dan menghitung indikator yang tepat sebelum menilai kebijakan bantuan.'
}, 'Soal awal mengulang meja bantuan dan koneksi lemah secara eksplisit; revisi memerlukan audit makna tanda terima dan angka keberhasilan.', [
'Enam belas warga hanya tercatat mengadu; kemampuan memasukkan data dan menerbitkan bukti sah memungkinkan meja menjadi bantuan yang benar-benar menyelesaikan.', 'Tanda terima pengaduan belum memasukkan data ke daftar peserta; 95 ditambah 16 bukan jumlah pendaftar sah dan mengabaikan empat warga desa.', '95 pendaftar sekolah ditambah empat desa menghasilkan 99; enam belas pengaduan dipisahkan agar keberhasilan tidak dibesar-besarkan.', 'Keberhasilan jaringan sekolah tidak mengatasi enam belas kegagalan desa yang belum masuk daftar; menutup bantuan memutus jalur perbaikan.'
], '509: C5 setelah revisi; menguji indikator, fungsi bukti, dan dampak bantuan, bukan mencocokkan anjuran umum akses.');
revise(510, {
  stimulus: 'Puisi dinding:\nJangan cabut akar demi memetik bunga,\nrawat tanah agar esok tetap berwarna.\nPetik secukupnya untuk meja hari ini,\nsisakan tunas bagi tangan sesudah kita.\n\nKasus: Dua klub membutuhkan masing-masing 12 daun hias. Klub pertama bekerja hari ini, klub kedua besok. Tanaman dewasa tampak memiliki 40 daun, tetapi pengelola menandai hanya 18 yang boleh diambil minggu ini tanpa mengganggu pemulihan; tanaman muda tidak boleh dipetik. Persediaan enam daun hasil pangkas kemarin masih layak untuk kerajinan dan tidak dibutuhkan kebun. Ketua ingin mengambil 12 daun untuk klubnya karena belum melampaui batas 18, lalu menyerahkan urusan besok kepada klub kedua.',
  pertanyaan: 'Kategorikan usul sebagai Selaras atau Tidak selaras dengan prinsip puisi dan bukti kebutuhan dua klub.',
  options: ['Mengambil 12 daun hari ini dan menyatakan kebutuhan klub kedua pasti tetap terpenuhi karena tanaman memiliki 40 daun.', 'Membagi jatah petik sama rata 12 daun per klub tanpa menghitung batas pemulihan tanaman.', 'Menggabungkan enam daun pangkas dengan 18 daun yang boleh dipetik, lalu menyepakati pembagian masing-masing 12 tanpa menyentuh tanaman muda.', 'Menolak seluruh penggunaan daun pangkas dan mengambil 24 daun dewasa karena tidak ada akar yang dicabut.'],
  pembahasan: 'Prinsip puisi meliputi kelangsungan sumber dan kebutuhan tangan berikutnya, bukan hanya larangan mencabut akar. Kebutuhan total 24 dapat dipenuhi dari 18 daun aman dipetik dan enam daun pangkas. Jumlah 40 yang terlihat bukan batas pemanfaatan yang menjaga pemulihan.',
  clue: 'Hitung sumber yang boleh digunakan dan kebutuhan bersama, bukan seluruh daun yang terlihat.',
  bukti_hots: 'Mentransfer prinsip keberlanjutan puisi untuk mengevaluasi batas biologis, kebutuhan lintas waktu, dan pemanfaatan persediaan pangkas.',
  telaah_hots: 'C4: harus menghubungkan larik tangan sesudah kita dengan kekurangan jatah besok dan menemukan padanan pemanfaatan tanpa menguras sumber.'
}, 'Butir awal hampir memparafrasekan larik puisi; revisi menghadirkan usul yang tampak moderat tetapi gagal pada kebutuhan bersama.', [
'40 daun terlihat tidak berarti semuanya aman dipetik; sesudah mengambil 12 dari jatah 18 tersisa enam daun petik, bukan otomatis kebutuhan 12 klub kedua.', 'Dua jatah 12 berarti 24 daun petik, melebihi batas pemulihan 18 walaupun pembagiannya sama.', '18 daun aman ditambah enam pangkas layak menghasilkan 24, cukup 12 untuk masing-masing klub tanpa mengambil tanaman muda.', 'Mengambil 24 melampaui batas pemulihan 18; tidak mencabut akar saja belum memenuhi larik merawat tanah dan menyisakan tunas.'
], '510: C4 setelah revisi; analogi puisi diuji terhadap batas sumber dan kebutuhan esok, bukan pengulangan larik.');
revise(514, {
  stimulus: 'Kesepakatan perpustakaan alat: Peminjam pertama mendapat prioritas selama alat dipakai sesuai jadwal. Sesudah dua hari berturut-turut tidak dipakai, pengelola dapat menawarkan alih jadwal setelah menghubungi peminjam; pengambilan sepihak tetap dilarang. Pemakaian mencakup pengambilan gambar di luar maupun pengujian terjadwal di ruang alat yang dicatat petugas.\nKasus: Tim P memesan kamera Senin–Jumat. Buku keluar-masuk kosong pada Senin dan Selasa sehingga ketua Q menyebut dua hari tidak dipakai. Namun log pengujian bertanda tangan petugas mencatat P menguji kamera di ruang alat pada Selasa sesuai jadwal. Tim Q perlu kamera Rabu untuk acara tak berulang. P belum dihubungi; pengelola dapat meminta pertukaran sukarela, tetapi tidak memiliki bukti pemicu penawaran khusus dua hari tidak dipakai.',
  pertanyaan: 'Tindakan mana paling tepat setelah menilai dua catatan dan kewenangan pengelola?',
  options: ['Menyerahkan kamera langsung kepada Q karena buku keluar-masuk kosong dua hari membatalkan log pengujian.', 'Menolak menghubungi P sama sekali karena prioritas pertama melarang semua pertukaran sukarela.', 'Menolak klaim pemicu dua hari tidak dipakai, lalu menghubungi P untuk kemungkinan pertukaran sukarela tanpa menjanjikan kamera kepada Q sebelum ada kesepakatan.', 'Menggunakan aturan dua hari tidak dipakai untuk menetapkan alih jadwal sepihak setelah mengirim pesan kepada P.'],
  pembahasan: 'Buku keluar-masuk hanya merekam kamera keluar; log pengujian membuktikan pemakaian Selasa sesuai definisi. Karena pemicu khusus belum terpenuhi, urgensi Q tidak memberi kewenangan menyita. Menghubungi P tetap boleh untuk pertukaran sukarela, tanpa menjamin hasilnya.',
  clue: 'Periksa cakupan setiap catatan dan bedakan menawarkan kesepakatan dengan menetapkan sepihak.',
  bukti_hots: 'Mengevaluasi bukti negatif dari log terbatas melawan bukti pemakaian yang terverifikasi, serta cakupan kewenangan perubahan.',
  telaah_hots: 'C5: harus menolak inferensi kosong berarti tidak dipakai dan membedakan pemicu aturan khusus dari jalan kesepakatan biasa.'
}, 'Kasus semula langsung menyebut dua hari tidak dipakai dan tinggal memerintahkan kontak; revisi meminta evaluasi cakupan bukti sebelum menerapkan pengecualian.', [
'Buku kosong hanya membuktikan kamera tidak keluar; log pengujian petugas membuktikan pemakaian Selasa di ruang alat.', 'Prioritas tidak melarang pertukaran yang disepakati; kasus secara eksplisit membolehkan pengelola meminta pertukaran sukarela.', 'Pemakaian Selasa mematahkan dua hari beruntun tidak dipakai; kontak untuk kemungkinan sukarela tidak menghapus prioritas atau menjamin Q mendapat kamera.', 'Pemicu dua hari tidak dipakai tidak terbukti, dan mengirim pesan saja bukan kesepakatan serta tidak membolehkan penetapan sepihak.'
], '514: C5 setelah revisi; mengevaluasi cakupan dua log dan batas kewenangan, bukan menjalankan prosedur kontak yang sudah eksplisit.');
revise(517, {
  stimulus: 'Aturan publikasi data kebun: Identitas pemilik harus terlindungi. Bila ciri petak menunjuk satu pemilik, gabungan minimal lima petak digunakan sebagai pagar minimum, bukan jaminan anonim jika hasil masih dapat dihitung balik. Perbandingan hasil memerlukan lama pengamatan sama; jika berbeda, laporkan keterbatasan tanpa peringkat.\nKasus: Empat petak diamati empat minggu, petak kelima dua minggu dan cirinya menunjuk seorang warga. Hasil empat petak pertama sudah pernah diumumkan masing-masing 2, 3, 4, dan 5 kg. Tim ingin mengumumkan total lima petak 20 kg agar jumlah gabungan mencapai lima, lalu menyusun peringkat petak. Belum ada persetujuan mengungkap hasil petak kelima.',
  pertanyaan: 'Pilih semua penilaian yang tepat terhadap perlindungan identitas dan kelayakan perbandingan.',
  options: ['Nama samaran saja tidak cukup karena ciri petak kelima masih menunjuk pemilik.', 'Total 20 kg boleh dianggap aman otomatis dan peringkat sah karena semua memakai kilogram.', 'Total lima petak tetap dapat membuka hasil petak kelima melalui pengurangan data lama; ambang lima belum cukup melindungi rilis ini.', 'Menunda rilis total yang dapat dihitung balik, merancang pelaporan yang tidak membuka hasil individu, dan tidak membuat peringkat lintas durasi adalah perbaikan yang diperlukan.'],
  pembahasan: 'Data lama berjumlah 14 kg sehingga total 20 kg membuka hasil petak kelima 6 kg. Memenuhi jumlah lima saja tidak menutup pengungkapan lewat pengurangan. Selain itu, durasi dua dan empat minggu belum sebanding; perlindungan privasi dan validitas peringkat harus diperbaiki terpisah.',
  clue: 'Gabungkan usulan rilis dengan informasi yang sudah diketahui publik.',
  bukti_hots: 'Mengevaluasi serangan pengurangan terhadap agregat yang lolos ambang jumlah serta masalah durasi yang tidak diselesaikan agregasi.',
  telaah_hots: 'C5: membutuhkan penggabungan bukti lintas rilis dan evaluasi efektivitas perlindungan, bukan sekadar menerapkan angka minimum lima.'
}, 'Klaim awal bahwa agregasi lima dapat menangani privasi belum menguji pengungkapan residu; revisi memberi data publik yang membuat hasil dapat dihitung balik.', [
'Ciri petak dua minggu sudah dikenal sebagai milik satu warga; mengganti nama tidak memutus pengenalan itu.', 'Satuan kilogram tidak menyamakan dua dan empat minggu, sedangkan total 20 masih mengungkap hasil kelima lewat data lama.', '2+3+4+5=14 sehingga 20−14=6 kg dapat ditautkan ke pemilik petak kelima; jumlah lima bukan anonimitas efektif.', 'Menunda total mencegah rilis 6 kg secara tidak langsung; desain pelaporan perlu mencegah hitung balik dan peringkat tetap ditolak karena durasi berbeda.'
], '517: C5 setelah revisi; menguji residual disclosure dengan bukti lintas rilis dan memisahkannya dari kesetaraan durasi.');
revise(518, {
  stimulus: 'Pedoman redaksi: Peringatan faktual tentang bahaya langsung boleh terbit segera tanpa menyimpulkan pelaku. Sebelum kesimpulan kesalahan, pihak tertuduh mendapat hak jawab dan bukti diperiksa. Koreksi kesalahan harus tampak jelas.\nKasus: Redaksi kemarin memuat foto kabel terkelupas dengan judul “Petugas R Merusak Gerbang”. Pemeriksaan waktu unggahan menunjukkan foto diambil sebelum R mulai bertugas, tetapi belum menentukan siapa perusaknya. Kabel masih terbuka. R belum dihubungi. Editor menganggap mengganti judul menjadi “Kabel Berbahaya” diam-diam sudah menyelesaikan semua masalah.',
  pertanyaan: 'Pilih semua langkah yang tepat setelah menilai bukti waktu, bahaya yang masih ada, dan tindakan editor.',
  options: ['Tetap menyebut R pelaku karena foto membuktikan kabel rusak walaupun waktu pengambilan mendahului masa tugasnya.', 'Mempertahankan peringatan kabel dan pembatasan akses, sambil menerbitkan koreksi terlihat bahwa atribusi kepada R tidak didukung bukti.', 'Meminta tanggapan R dan memeriksa bukti lain sebelum menetapkan pelaku, tanpa menganggap informasi waktu otomatis membuktikan pelaku lain.', 'Mengganti judul diam-diam dan menyebut seluruh kewajiban selesai karena pembaca baru tidak melihat tuduhan awal.'],
  pembahasan: 'Foto membuktikan bahaya, bukan pelaku. Waktu foto melemahkan atribusi kepada R tetapi belum mengidentifikasi orang lain. Peringatan tetap diperlukan, koreksi tuduhan harus terlihat, dan pemeriksaan serta hak jawab tetap berlangsung.',
  clue: 'Pisahkan apa yang dibuktikan foto, waktu foto, dan perubahan judul.',
  bukti_hots: 'Mengevaluasi cakupan bukti waktu terhadap atribusi pelaku dan memulihkan publikasi yang telah salah tanpa menunda peringatan bahaya.',
  telaah_hots: 'C5: bukan sekadar mengulang pengecualian peringatan, tetapi menilai tiga kewajiban berbeda setelah publikasi keliru.'
}, 'Butir awal hanya memilih peringatan dan hak jawab sesuai kalimat pedoman; revisi menghadirkan publikasi terdahulu dan bukti waktu yang harus ditafsirkan.', [
'Foto membuktikan kabel terkelupas sebelum masa tugas R, bukan tindakan R; kerusakan tidak otomatis mengidentifikasi pelaku.', 'Kabel masih terbuka sehingga peringatan tetap perlu; tuduhan awal kepada R sudah terbit sehingga pencabutan atribusi harus terlihat.', 'R belum diberi hak jawab dan waktu foto belum menentukan perusak lain; pemeriksaan lanjutan mencegah tuduhan pengganti tanpa bukti.', 'Pembaca lama telah melihat judul menuduh R; perubahan diam-diam tidak memenuhi kewajiban koreksi yang tampak jelas.'
], '518: C5 setelah revisi; membatasi inferensi dari kronologi dan mengevaluasi pemulihan kesalahan yang sudah dipublikasikan.');
revise(519, {
  stimulus: 'Panduan buku klub: Kesesuaian usia dan akses semua anggota menjadi syarat sebelum suara mayoritas dipertimbangkan. Ketersediaan akses berarti isi yang diperlukan dalam kegiatan benar-benar dapat digunakan, bukan hanya berkasnya ada.\nKasus: P sesuai usia dan dipilih 18 dari 25 anggota. Penerbit telah mengirim berkas berlabel aksesibel, tetapi uji anggota dengan hambatan penglihatan menunjukkan diagram kunci untuk memahami akhir cerita tidak memiliki deskripsi sehingga alasan keputusan tokoh tidak dapat diikuti. Penerbit berjanji memperbaikinya bulan depan. Q sesuai usia, dipilih tujuh anggota, dan uji semua anggota menunjukkan seluruh bagian yang dibutuhkan diskusi dapat diakses.',
  pertanyaan: 'Kategorikan penilaian sebagai Sah atau Tidak sah berdasarkan bukti akses dan urutan pertimbangan panduan.',
  options: ['Menetapkan P sekarang karena label aksesibel dan 18 suara sudah mengatasi hasil uji diagram yang tidak dapat dipahami.', 'Memilih Q sekarang karena uji menunjukkan seluruh isi yang diperlukan dapat diakses, meskipun hanya didukung tujuh suara.', 'Mempertimbangkan P kembali setelah deskripsi diagram tersedia dan diuji memulihkan pemahaman bagian kunci.', 'Menganggap pengiriman berkas P sudah membuktikan akses efektif seluruh isi walaupun uji pengguna menunjukkan hambatan.'],
  pembahasan: 'Berkas berlabel aksesibel tidak sama dengan akses efektif diagram yang menjelaskan keputusan tokoh. P belum lolos syarat akses dan mayoritas belum relevan untuk mengesahkannya. Q sudah lolos; P dapat dievaluasi ulang setelah perbaikan nyata diuji.',
  clue: 'Tentukan apakah bukti ketersediaan berkas sejalan dengan bukti penggunaan isi.',
  bukti_hots: 'Mengevaluasi konflik label penyedia dengan hasil uji pemahaman pengguna sebelum menerapkan hierarki syarat dan preferensi.',
  telaah_hots: 'C5: harus menilai definisi akses secara fungsional serta kekuatan bukti, bukan mengulang perbedaan janji dan ketersediaan.'
}, 'Butir awal mengeja bahwa janji bukan ketersediaan; revisi menguji label aksesibel yang tampak memenuhi syarat tetapi gagal dalam penggunaan isi.', [
'18 suara hanya dipertimbangkan setelah akses terpenuhi; label berkas dibantah uji diagram kunci yang tidak memiliki deskripsi.', 'Q sesuai usia dan seluruh isi diskusi teruji dapat diakses; tujuh suara tidak menghalangi kelayakan saat P gagal syarat awal.', 'Perbaikan deskripsi dan uji pemahaman memberikan bukti baru yang dapat mengubah status akses P, bukan hanya janji penerbit.', 'Berkas sudah dikirim tetapi alasan keputusan tokoh tidak terbaca oleh satu anggota karena diagram tanpa deskripsi; keberadaan berkas bukan akses isi.'
], '519: C5 setelah revisi; menguji akses nominal versus akses fungsional berdasarkan konflik bukti penerbit dan pengguna.');
assert.equal(evidence.length, 40);
assert.equal(notes.length, 40);
const metadata = new Set(['cognitive_level', 'bukti_hots', 'telaah_hots', 'clue', 'estimate_minutes']);
const reviews = questions.map((q, i) => {
  assert.equal(evidence[i].length, 4);
  assert.ok(notes[i]);
  // Editorial option explanations are explicit per item above, never copied from prior audit.
  q.option_review = evidence[i];
  const changes = Object.keys(originals[i]).filter(k => JSON.stringify(originals[i][k]) !== JSON.stringify(q[k])).map(field => ({ field, before: originals[i][field], after: q[field], kind: metadata.has(field) ? 'metadata' : 'substantive' }));
  return {
    source_index: q.source_index,
    telaah_hots: notes[i],
    ulasan_opsi: q.options.map((opsi, j) => {
      const label = 'ABCD'[j];
      const hasil = q.question_type === 'PGK_KATEGORI' ? q.kunci[label] : q.kunci.split(',').includes(label) ? 'Benar' : 'Salah';
      return { label, opsi, hasil, bukti_spesifik: evidence[i][j] };
    }),
    decision: reasons[q.source_index] ? 'Revisi substantif stimulus/opsi untuk memperkuat penalaran. ' + reasons[q.source_index] : 'Isi dan kunci dipertahankan; ulasan keempat opsi diperinci berdasarkan teks. Tidak dihitung sebagai penguatan butir HOTS.',
    changes
  };
});
const inputs = ['group4.json', 'part4-terap.json', ...fs.readdirSync(root).filter(f => /^audit4.*\.json$/.test(f)), 'part4-audit.json'];
const digest = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const hashes = Object.fromEntries(inputs.map(f => [f, digest(path.join(root, f))]));
const workbook = path.resolve(root, '../../bank-soal-tka-20261130.xlsx');
const workbookHash = digest(workbook);
const summary = {
  questions: 40,
  options: 160,
  hots: questions.filter(q => ['C4', 'C5', 'C6'].includes(q.cognitive_level)).length,
  penguatan_butir_substantif: Object.keys(reasons).map(Number),
  jumlah_penguatan_butir_substantif: Object.keys(reasons).length,
  perubahan_field_substantive: reviews.flatMap(r => r.changes).filter(c => c.kind === 'substantive').length,
  perubahan_field_metadata: reviews.flatMap(r => r.changes).filter(c => c.kind === 'metadata').length,
  perincian_ulasan_opsi_saja: reviews.filter(r => !reasons[r.source_index]).length,
  metadata_only_items: reviews.filter(r => r.changes.length && r.changes.every(c => c.kind === 'metadata')).map(r => r.source_index)
};
const result = {
  questions,
  reviews,
  limitations: {
    metode: 'Audit editorial individual terhadap 40 soal dan 160 opsi; bukan uji psikometrik atau validasi resmi kisi-kisi. HOTS dinilai dari operasi isi, bukan jumlah syarat atau bentuk PGK saja.',
    acuan: ['TKA_TryOn/AGENTS.md', 'TKA_TryOn/docs/materi-topik.csv: SMP/Kelas 9/Bahasa Indonesia/Menilai dan menanggapi/Menerapkan isi bacaan', ...inputs],
    baseline: 'Perubahan before/after seluruhnya dibandingkan dengan group4.json posisi 81–120, diberi source_index global 481–520. Field source_index adalah tambahan identifikasi wajib dan tidak dihitung revisi.',
    beda_versi_audit: 'audit4-terap mencerminkan versi sebelum integrasi: antara lain tebakan stratus, bank waktu, forum, arsip foto dan konteks pembatalan cuaca telah berubah pada group4. Perbaikan terdahulu tidak diklaim sebagai revisi baru. part4-audit merupakan paket prosedural lain, bukan pengganti sumber 481–520.',
    hitungan_revisi: 'Penguatan substantif butir dihitung hanya jika stimulus/pertanyaan/opsi baru mengubah tuntutan penalaran. Perincian option_review diklasifikasikan substantive karena memuat alasan isi, tetapi dilaporkan terpisah agar 40 butir dengan ulasan baru tidak disalahartikan sebagai 40 penguatan HOTS. Clue, bukti_hots, telaah_hots dan level adalah metadata pedagogis.',
    batas: ['Kesulitan dan estimasi waktu belum diuji pada siswa.', 'Tidak dilakukan pencarian kemiripan semantik seluruh internet maupun verifikasi fakta eksternal; kasus diperlakukan sebagai informasi stimulus.', 'Tidak menjalankan integrator dan tidak mengubah input, aplikasi, database, atau workbook.'],
    validation: summary,
    input_sha256: hashes,
    workbook_sha256: workbookHash
  }
};
const out = path.join(root, 'final-review4-terap.json');
fs.writeFileSync(out, JSON.stringify(result, null, 2) + '\n');
const saved = JSON.parse(fs.readFileSync(out, 'utf8'));
assert.equal(saved.questions.length, 40);
assert.equal(saved.reviews.length, 40);
assert.equal(summary.hots, 30);
assert.equal(new Set(saved.questions.map(q => q.source_index)).size, 40);
for (let i = 0; i < 40; i++) {
  const q = saved.questions[i], r = saved.reviews[i];
  assert.equal(q.source_index, 481 + i);
  assert.equal(q.topic, 'Menerapkan isi bacaan');
  assert.equal(q.options.length, 4);
  assert.equal(r.ulasan_opsi.length, 4);
  assert.deepEqual(Object.keys(q).sort(), [...Object.keys(originals[i]), 'source_index'].sort());
  const reconstructed = structuredClone(originals[i]);
  for (const c of r.changes) {
    assert.deepEqual(c.before, originals[i][c.field]);
    assert.deepEqual(c.after, q[c.field]);
    assert.ok(['substantive', 'metadata'].includes(c.kind));
    reconstructed[c.field] = c.after;
  }
  assert.deepEqual({ ...reconstructed, source_index: 481 + i }, q);
  if (q.question_type === 'PGK_KATEGORI') {
    assert.equal(q.categories.length, 2);
    assert.deepEqual(Object.keys(q.kunci), ['A', 'B', 'C', 'D']);
    for (const v of Object.values(q.kunci)) assert.ok(q.categories.includes(v));
  } else {
    assert.ok(q.kunci.split(',').every(k => /^[A-D]$/.test(k)));
    assert.equal(q.kunci.split(',').length, new Set(q.kunci.split(',')).size);
    if (q.question_type === 'PG_TUNGGAL') assert.equal(q.kunci.length, 1);
    else assert.ok([2, 3].includes(q.kunci.split(',').length));
  }
  for (let j = 0; j < 4; j++) {
    assert.equal(r.ulasan_opsi[j].opsi, q.options[j]);
    assert.equal(r.ulasan_opsi[j].bukti_spesifik, q.option_review[j]);
    assert.ok(q.option_review[j].length > 50);
  }
}
for (const [f, hash] of Object.entries(hashes)) assert.equal(digest(path.join(root, f)), hash);
assert.equal(digest(workbook), workbookHash);
console.log(JSON.stringify({ status: 'LULUS', ...summary, input_dan_workbook_tidak_berubah: true }, null, 2));
