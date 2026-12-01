'use strict';
// Audit editorial khusus posisi 81..120. Tidak menulis sumber atau workbook.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const dir = __dirname;
const out = path.join(dir, 'final-review3-fakta.json');
assert(!fs.existsSync(out), 'Target sudah ada; hindari menimpa hasil lain.');
const read = name => JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'));
const protectedFiles = fs.readdirSync(dir).filter(n => fs.statSync(path.join(dir, n)).isFile() && n !== path.basename(__filename));
const workbook = path.resolve(dir, '../../bank-soal-tka-20261130.xlsx');
const hash = p => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const snapshots = Object.fromEntries([...protectedFiles.map(n => path.join(dir,n)), workbook].map(p => [p,hash(p)]));
const original = read('group3.json').slice(80,120);
const questions = structuredClone(original);
const audit = read('audit3-fakta.json');
const integrated = read('audit3.json').audit_individual.slice(80,120);
assert.equal(audit.audit_individual.length,40);
assert.equal(integrated.length,40);
const notes = {};
const reasons = {};
function edit(n, fields, reason, assessment) {
  Object.assign(questions[n-1], fields);
  reasons[n] = reason;
  notes[n] = assessment;
}
function opts(n, replacements, reason, assessment) {
  const q = questions[n-1];
  for (const [letter,[text,evidence]] of Object.entries(replacements)) {
    const i = 'ABCD'.indexOf(letter);
    q.options[i] = text;
    q.option_review[i] = evidence;
  }
  reasons[n] = reason;
  notes[n] = assessment;
}
// Sepuluh mudah sengaja tidak diubah: pengenalan fakta/opini dan prosedur rutin.
opts(11, {
 A: ['Sekitar 87,5% dari 420 siswa menyukai menu, mengikuti persentase hasil wawancara.', 'Tujuh dari delapan adalah 87,5% narasumber klub, bukan estimasi yang dapat langsung diterapkan kepada 420 siswa karena pemilihannya hanya saat pembukaan.'],
 C: ['Tujuh siswa menyukai menu dan satu siswa tidak menyukainya; berita cukup menyebut mayoritas narasumber puas.', 'Satu dari delapan belum mencoba, bukan menyatakan tidak suka; suka menu juga tidak otomatis mencakup seluruh aspek kepuasan kantin.'],
 D: ['Sebagian besar anggota klub kuliner menyukai menu; kesimpulan dibatasi pada klub agar tidak mewakili sekolah.', 'Jumlah seluruh anggota klub tidak diberikan; delapan yang datang saat pembukaan tidak mewakili mayoritas seluruh klub.']
}, 'Distraktor lama memakai kemustahilan atau absolutisme; ganti dengan kesalahan penyebut, salah kode nonrespons, dan generalisasi dalam subkelompok.', 'C4 layak setelah perbaikan: siswa harus menjaga unit analisis, membedakan 7 respons suka dan 1 belum mencoba, serta menolak tiga pembatasan klaim yang tampak hati-hati tetapi masih keliru.');
edit(12, {
 stimulus: 'Iklan botol P berbunyi, “Satu-satunya botol yang membuat air tetap dingin enam jam.” Dalam uji, air pada tiga botol P bersuhu awal 5°C dan setelah enam jam pada ruang 25°C menjadi 9°C; batas dingin ditetapkan paling tinggi 10°C. Satu botol Q diuji dengan suhu awal 12°C dan setelah enam jam menjadi 16°C. Redaksi hendak memuat hasil tanpa melebihkan perbandingan.',
 pertanyaan: 'Suntingan beserta alasan mana yang paling sesuai dengan hasil dan rancangan uji tersebut?',
 options: [
  'P lebih unggul daripada Q; suhu akhir P lebih rendah sehingga perbedaan suhu awal tidak perlu diperhitungkan.',
  'P dan Q sama baik menjaga air dingin enam jam; kenaikan suhu keduanya sama-sama 4°C.',
  'P satu-satunya yang menjaga air dingin; pengulangan pada tiga botol sudah cukup menggantikan pengujian merek lain.',
  'Tiga botol P memenuhi batas dingin dalam uji itu; klaim satu-satunya belum didukung oleh pembanding bersuhu awal setara dan cakupan merek yang memadai.'
 ],
 option_review: [
  'P mulai 5°C dan Q mulai 12°C; selisih suhu akhir 9°C dan 16°C tidak memisahkan kemampuan botol dari keadaan awal.',
  'Kenaikan sama 4°C tidak berarti keduanya memenuhi batas 10°C: Q sudah mulai di atas batas dan berakhir 16°C.',
  'Tiga pengulangan P memberi informasi tentang P, bukan meniadakan kemampuan merek lain; Q pun diuji pada awal berbeda.',
  'P berakhir 9°C, di bawah batas 10°C; satu Q bersuhu awal berbeda tidak menopang eksklusivitas atas seluruh botol.'
 ],
 pembahasan: 'Ketiga P memenuhi batas 10°C pada kondisi uji yang dilaporkan. Suhu awal Q tidak setara, sehingga suhu akhir saja belum membuktikan keunggulan P; tiga pengulangan pada P juga bukan pembuktian eksklusivitas seluruh pasar.',
 clue: 'Bandingkan batas dingin, suhu awal, serta cakupan pengulangan dan pembanding.',
 bukti_hots: 'Menganalisis batas operasional dingin, ketidaksetaraan suhu awal, dan perbedaan replikasi satu produk dengan bukti eksklusivitas.',
 telaah_hots: 'C4: mengintegrasikan angka dan kondisi uji untuk memilih penyuntingan; bukan sekadar mengambil rincian eksplisit atau menemukan kata satu-satunya.'
}, 'Soal lama dapat dijawab dengan mengenali satu opsi klaim versus tiga rincian literal. Ganti dengan empat suntingan inferensial dan pembanding yang perlu ditelaah.', 'Semula rentan C2/C3 karena tiga distraktor hanya kutipan rancangan. Final C4: evaluasi suhu awal dan akhir harus dihubungkan dengan kriteria 10°C dan cakupan klaim.');
opts(13, {
 B: ['Rata-rata peminjam per hari sama, sehingga mutu layanan dapat dinyatakan tetap.', '180/20 dan 90/10 sama-sama 9, tetapi kestabilan penggunaan tidak mengukur antrean atau keluhan; mutu belum dinyatakan tetap.'],
 C: ['Total peminjam turun 50%, sehingga penilaian memburuk tepat meskipun jumlah hari buka berubah.', 'Hari buka juga turun 50%; total tidak membedakan penurunan kesempatan buka dari penurunan penggunaan per hari.'],
 D: ['Penurunan total cukup dijelaskan oleh libur, sehingga tidak diperlukan pemeriksaan mutu layanan lagi.', 'Libur menjelaskan perbedaan paparan waktu, bukan membuktikan tidak ada perubahan mutu; data antrean dan keluhan tetap belum ada.']
}, 'Perkuat distraktor dengan penyamaan indikator penggunaan dan mutu, pengabaian paparan, serta penutupan evaluasi terlalu dini.', 'C4 dipertahankan: normalisasi 180/20 dan 90/10 hanyalah tahap awal; siswa harus menolak kesimpulan mutu tetap maupun memburuk dari ukuran penggunaan saja.');
edit(14, {
 stimulus: 'Pengelola lomba menyatakan, “Tidak ada peserta yang terlambat; itu pendapat saya.” Aturan mewajibkan peserta hadir di gerbang paling lambat 08.00 tanpa toleransi. Daftar meja registrasi mencatat Raka pukul 08.07. Rekaman gerbang bertanda waktu yang telah dicocokkan dengan jam resmi menunjukkan Raka tiba 07.58 dan mengantre di dalam sebelum registrasi. Tidak tersedia rekaman peserta lain.',
 pertanyaan: 'Penilaian mana yang tepat terhadap jenis klaim dan kecukupan bantahannya?',
 options: [
  'Catatan 08.07 sudah membantah klaim, sebab waktu registrasi dapat dipakai sebagai waktu tiba meskipun ada rekaman gerbang.',
  'Rekaman Raka 07.58 membuktikan tidak ada peserta terlambat, sebab contoh yang dipersoalkan sudah terjawab.',
  'Ucapan itu tetap klaim faktual; catatan registrasi Raka belum membantahnya menurut aturan gerbang, tetapi satu rekaman Raka juga belum membuktikan keadaan semua peserta.',
  'Karena dua catatan berbeda, keterangan tentang kedatangan Raka sebaiknya diperlakukan sebagai opini yang tidak dapat diperiksa.'
 ],
 option_review: [
  'Aturan memakai kedatangan di gerbang, bukan selesai antre di meja; rekaman terkalibrasi 07.58 menjelaskan registrasi 08.07 tanpa keterlambatan Raka.',
  'Satu peserta datang tepat waktu tidak membuktikan semua peserta tepat waktu; peserta lain tidak tercakup rekaman yang tersedia.',
  'Ada aturan waktu objektif, sehingga sebutan pendapat tidak mengubah jenis klaim. Bukti Raka sesuai batas gerbang tetapi tidak menguji universalitas semua peserta.',
  'Dua catatan mencatat kejadian berbeda: tiba di gerbang 07.58 dan registrasi 08.07. Keduanya dapat diuji dan tidak otomatis menjadi opini.'
 ],
 pembahasan: 'Kedatangan harus dibandingkan dengan aturan gerbang. Raka tiba 07.58 sehingga registrasi 08.07 tidak menjadi contoh peserta terlambat. Namun, hanya Raka yang terekam: klaim tidak ada peserta terlambat tetap belum terverifikasi untuk seluruh peserta, dan tetap merupakan klaim faktual.',
 clue: 'Periksa peristiwa yang diukur setiap jam sebelum memakai satu kasus untuk menguji semua peserta.',
 bukti_hots: 'Menganalisis definisi kedatangan, dua catatan yang tampak bertentangan, dan asimetri pembuktian klaim universal.',
 telaah_hots: 'C4: perlu menghubungkan aturan gerbang, rekaman terkalibrasi, registrasi sesudah antre, serta keterbatasan cakupan peserta; bukan menerapkan batas jam secara rutin.'
}, 'Kunci lama cukup penerapan langsung 08.07 > 08.00. Tambahkan konflik indikator yang bermakna dan bedakan gagal membantah dari berhasil membuktikan.', 'Semula rentan C3: satu aturan dan satu jam. Final C4 melalui rekonsiliasi gerbang/registrasi dan pembatasan inferensi universal, tanpa melabeli klaim teruji sebagai opini.');
opts(15, {
 A: ['Jumlah peminjaman per siswa sebelum dan sesudah program, tanpa membedakan buku tugas dan buku pilihan.', 'Membagi per siswa tidak menghilangkan kewajiban dua buku yang mulai bersamaan; yang diukur tetap peminjaman, bukan membaca.'],
 C: ['Persentase siswa yang menuntaskan dua buku wajib sesudah program, tanpa catatan sebelum program.', 'Penyelesaian lebih dekat dengan membaca, tetapi hanya tugas wajib pascaprogram tidak menguji perubahan kebiasaan sukarela sebelum-sesudah.'],
 D: ['Survei apakah siswa menyukai program pada minggu pertama, tanpa catatan frekuensi atau penyelesaian bacaan.', 'Kesukaan program dapat diteliti, tetapi bukan perilaku rajin membaca; belum ada pembanding sebelum dan pemisahan tugas wajib.']
}, 'Ganti opsi warna dan rak yang tidak relevan dengan tiga indikator membaca yang relevan namun belum memadai.', 'C5: memilih indikator bukan cukup melihat kata membaca; pembanding waktu, perilaku nyata, dan pengaruh dua buku wajib harus ditimbang bersama.');
opts(16, {
 A: ['Cukup didukung: penggunaan rata-rata 15 orang menunjukkan ruang bermain keluarga tidak diperlukan.', 'Tiga hari kerja pukul 12.00–13.00 tidak mengukur kebutuhan keluarga pada sore dan akhir pekan sesuai proposal.'],
 B: ['Belum layak disebut gagal karena tiga hari pengamatan membuktikan taman berhasil menarik keluarga.', 'Menolak kegagalan tidak membuktikan keberhasilan; tidak ada identitas keluarga atau pengukuran pada waktu sasaran.'],
 C: ['Cukup didukung untuk seluruh pekan karena penghitung pintu mengurangi kesalahan mencatat pengunjung.', 'Ketepatan alat pada jam yang diukur tidak memperluas cakupan tiga siang hari kerja menjadi sore dan akhir pekan.']
}, 'Hilangkan larangan evaluasi dan kepastian kosong; distraktor kini menguji representativitas waktu dan perbedaan ketepatan alat dengan cakupan sampel.', 'C5: bandingkan tujuan keluarga sore/akhir pekan dengan pengukuran siang hari kerja; penolakan bukti kegagalan tidak boleh dibalik menjadi bukti keberhasilan.');
opts(17, {
 B: ['Bantahan lemah terutama karena foto diambil sesudah pengumuman, sehingga kedua sumber tidak membahas masa larangan yang sama.', 'Unggahan pertama menyatakan larangan masih berlaku Selasa, tepat hari foto; masalah utama bukan beda masa melainkan jenis pengguna.'],
 C: ['Foto membantah penutupan karena istilah ditutup harus ditafsirkan sebagai larangan bagi setiap pengguna jembatan.', 'Frasa bagi kendaraan bermotor membatasi arti penutupan; pejalan kaki tidak termasuk larangan yang dinyatakan.'],
 D: ['Foto cukup menjadi alasan mencabut berita pertama karena bukti visual lebih langsung daripada pengumuman tertulis.', 'Kekuatan media tidak menggantikan relevansi: foto pejalan kaki tidak menunjukkan kendaraan bermotor melintas atau status larangannya dicabut.']
}, 'Ganti absurditas dengan kekeliruan cakupan waktu, tafsir penutupan total, dan hierarki media yang masuk akal tetapi tidak relevan.', 'C4: masa larangan sengaja sama sehingga siswa harus mengurai rujukan kendaraan bermotor versus pejalan kaki, bukan memilih foto/tulisan atau urutan hari.');
opts(18, {
 A: ['Saya kesulitan masuk, sehingga fitur latihan belum layak dipakai meskipun saya belum mencobanya.', 'Kesulitan akses relevan, tetapi tidak memberi hasil penilaian fitur latihan yang belum diuji pengulas.'],
 B: ['Fitur latihan berjalan dalam pengujian, sehingga kesulitan masuk saya dapat disimpulkan akibat kata sandi yang salah.', 'Catatan keberhasilan fitur tidak mendiagnosis kegagalan masuk pengulas; kebenaran kata sandinya belum dijelaskan.'],
 D: ['Saya hanya melaporkan fitur latihan berjalan, karena pengalaman masuk perlu dihapus bila berbeda dari hasil pengujian.', 'Pengujian setelah masuk dan kesulitan masuk adalah peristiwa berbeda yang dapat sama-sama terjadi; pengalaman pengulas tidak perlu dihapus.']
}, 'Distraktor sekarang berupa suntingan ulasan dengan loncatan diagnosis, penilaian fitur tak diuji, dan penghapusan pengalaman, bukan kepastian ekstrem.', 'C5: menilai keadilan suntingan terhadap pengalaman negatif dan pengujian positif yang cakupannya berbeda.');
opts(19, {
 A: ['Pemilahan dapat dinyatakan paling bermanfaat dengan memakai pengurangan sampah sebagai satu-satunya ukuran untuk semua kegiatan.', 'Belum ada kesepakatan kriteria atau pengukuran kegiatan lain dengan ukuran sama; memilih satu ukuran sepihak belum menetapkan peringkat.'],
 C: ['Data 12 kilogram cukup untuk menyebut kegiatan bermanfaat hanya jika seluruh siswa menyetujui pendapat kepala regu.', 'Alasan manfaat pengurangan sampah dapat dinilai tanpa persetujuan bulat; masalah klaim paling ialah kriteria dan pembanding, bukan jumlah penyetuju.'],
 D: ['Tidak adanya data kegiatan lain menunjukkan pemilahan memiliki manfaat terukur yang lebih besar daripada kegiatan lain.', 'Ketiadaan pengukuran pembanding bukan hasil pengukuran nol; selisih manfaat antarkegiatan belum diketahui.']
}, 'Perkuat kesalahan indikator tunggal, konsensus, dan pengubahan data tidak tersedia menjadi nol.', 'C4: siswa membedakan bukti satu manfaat 12 kilogram dari peringkat lintas kegiatan, sekaligus menolak patokan persetujuan sebagai pembuktian manfaat.');
edit(20, {
 stimulus: 'Selebaran kursus menulis, “Setiap peserta pasti naik nilai karena metode kami.” Tiga testimoni dipilih dari peserta yang meningkat. Daftar lengkap menunjukkan 25 peserta: 14 naik, 8 tetap, dan 3 turun pada tes berskala sebanding. Tidak ada kelompok pembanding atau catatan kegiatan belajar lain selama kursus.',
 pertanyaan: 'Revisi dan alasan mana yang paling dapat dipertanggungjawabkan?',
 options: [
  'Metode terbukti menaikkan nilai mayoritas peserta; 14 dari 25 cukup membuktikan pengaruh metode walau bukan jaminan bagi semua.',
  'Metode terbukti tidak efektif; sebelas peserta yang tidak naik cukup membuktikan tidak adanya manfaat pada peserta lain.',
  'Metode menaikkan nilai setiap peserta yang cocok dengannya; tiga testimoni dapat dipakai untuk menentukan kecocokan tersebut.',
  'Empat belas peserta mengalami kenaikan dan sebelas tidak; data membantah jaminan setiap peserta, tetapi belum mengisolasi pengaruh metode.'
 ],
 option_review: [
  '14/25 memang mayoritas naik, tetapi urutan mengikuti kursus lalu naik belum memisahkan pengaruh metode dari belajar lain tanpa pembanding.',
  'Delapan tetap dan tiga turun membantah jaminan semua, bukan membuktikan kursus tidak memberi manfaat pada empat belas yang naik.',
  'Kecocokan tidak diukur; mendefinisikan cocok dari hasil yang naik membuat klaim kebal uji dan testimoni terpilih tidak menguji semua peserta.',
  '14 naik dan 8+3=11 tidak naik sesuai daftar lengkap; tanpa pembanding, pola hasil tidak menetapkan sebab kenaikan.'
 ],
 pembahasan: 'Daftar lengkap menggugurkan jaminan universal karena sebelas peserta tidak naik. Ia tetap memuat empat belas kenaikan yang boleh dilaporkan. Namun, tidak ada pembanding atau kontrol kegiatan lain, sehingga kenaikan tidak otomatis disebabkan metode dan pengecualian juga tidak membuktikan metode sama sekali tidak bermanfaat.',
 clue: 'Pisahkan cakupan jaminan, perubahan yang diamati, dan penyebab perubahan.',
 bukti_hots: 'Menganalisis distribusi hasil, seleksi testimoni, serta perbedaan bantahan universal dan atribusi sebab.',
 telaah_hots: 'C4: memilih revisi dengan dua batas inferensi sekaligus; bukan hanya mengambil delapan tetap dan tiga turun yang sudah tertulis.'
}, 'Semula jawaban hanya menyalin kelompok tidak naik. Ubah menjadi evaluasi empat revisi dengan kekeliruan sebab dan penyelamatan klaim melalui kecocokan.', 'Semula rentan retrieval/C3 karena pertanyaan menyebut langsung bukti penyangkal. Final C4: integrasi daftar lengkap dan keterbatasan atribusi metode diperlukan.');
opts(21, {
 B: ['Gunakan 70% sebagai hasil sekolah karena persentasenya lebih besar dan dapat menampung hasil 40% sebagai variasi.', 'Kelas A dan B adalah kelompok berbeda; 70% bukan cakupan yang memuat 40%, dan ukuran masing-masing kelas tidak diberikan untuk estimasi sekolah.'],
 C: ['Gabungkan menjadi 55% siswa sekolah menyukai musik karena rata-rata dua persentase mewakili kedua kelas.', 'Rata-rata tak tertimbang 70% dan 40% hanya berlaku untuk gabungan jika jumlah responden sama; belum diketahui dan kedua kelas belum tentu seluruh sekolah.'],
 D: ['Periksa kelas B saja karena pertanyaan yang sama semestinya menghasilkan angka yang mendekati kelas A.', 'Pertanyaan sama tidak membuat preferensi dua kelompok harus dekat; tidak ada alasan khusus menuduh B lebih salah.']
}, 'Ganti distraktor sederhana dengan agregasi tanpa bobot dan pemeriksaan asimetris; tetap tidak menambahkan asumsi ukuran kelas.', 'C4: membedakan variasi populasi dari kontradiksi serta menolak penyatuan 55% tanpa bobot. Kunci tidak menganggap laporan pasti benar.');
opts(22, {
 A: ['Kenaikan cahaya 2,5 kali cukup untuk menyimpulkan tingkat keamanan sekolah meningkat 2,5 kali.', '100/40 mengukur perubahan lux, bukan rasio keselamatan; tidak ada hubungan kuantitatif demikian dalam stimulus.'],
 B: ['Karena lorong lebih terang, jumlah kejadian jatuh sebelum dan sesudah tidak lagi diperlukan untuk menilai keamanan.', 'Pencahayaan adalah indikator antara; kejadian dan pengalaman pengguna tetap relevan untuk menguji hasil keamanan yang diklaim.'],
 D: ['Klaim keamanan perlu ditolak sebagai keliru karena sekolah belum memiliki catatan kejadian jatuh.', 'Data hasil yang belum tersedia membuat klaim belum cukup didukung, bukan sudah terbukti salah.']
}, 'Distraktor direvisi menjadi pemindahan rasio indikator, penutupan evaluasi hasil, dan pembalikan belum terbukti menjadi salah.', 'C5: menilai jarak indikator 40→100 lux dan hasil keselamatan, serta mengalibrasi kepastian kesimpulan.');
opts(23, {
 B: ['Keuntungan meningkat Rp1 juta karena itulah selisih omzet kedua tahun, sementara biaya cukup dilaporkan terpisah.', 'Omzet naik Rp1 juta tetapi biaya naik Rp1,5 juta; memisahkan biaya dari penilaian keuntungan salah memilih indikator.'],
 D: ['Penilaian ketua dapat dipertahankan karena kedua tahun sama-sama menghasilkan keuntungan positif.', 'Positif tidak berarti meningkat: Rp2−Rp1=Rp1 juta dan Rp3−Rp2,5=Rp0,5 juta; klaim makin menguntungkan menyatakan perbandingan.']
}, 'Ganti penolakan biaya yang terlalu kentara dengan kekeliruan perubahan omzet dan pergeseran meningkat menjadi tetap positif.', 'C4: integrasi dua sumber keuangan untuk menguji arti makin menguntungkan, bukan pengurangan tanpa konteks argumen.');
// Hindari menganggap warga tanpa kuantor sebagai klaim eksplisit semua warga.
edit(24, {stimulus: questions[23].stimulus.replace('Warga menolak jalur sepeda.', 'Seluruh warga wilayah ini menolak jalur sepeda.')}, 'Perjelas kuantor seluruh agar kritik pengecualian tidak bergantung tafsir judul kolektif.', 'C5: cek domisili dan seleksi diri; komentar positif membatasi gambaran komentar, tetapi belum membuktikan ada warga pendukung karena domisili tidak diperiksa.');
opts(24, {
 B: ['Enam komentar positif membantah gambaran bahwa seluruh komentar yang diterima berisi penolakan, meskipun domisili pengirim belum diketahui.', 'Enam dari 24 komentar positif adalah pengecualian di himpunan komentar, bukan bukti pasti enam warga mendukung karena domisili belum diperiksa.'],
 C: ['Setelah akun pengirim yang berasal dari luar wilayah dibuang, perbandingan 18 dan 6 sudah cukup mewakili seluruh warga.', 'Verifikasi domisili tidak menghapus pemilihan diri; warga yang tidak berkomentar tetap tidak terwakili dan jumlah 18/6 dapat berubah setelah penyaringan.']
}, 'Perjelas universalitas dan batasi bukti positif pada komentar; ganti distraktor dukungan universal dengan anggapan verifikasi domisili cukup mengatasi bias.', 'C5: perlu memisahkan domisili, seleksi diri, dan isi komentar. Respons positif bukan otomatis bukti warga positif; penyesuaian laporan A/B/D tetap sah.');
questions[23].pembahasan = 'Delapan belas komentar negatif dan enam positif menggambarkan komentar yang diterima, bukan seluruh warga. Domisili tidak terverifikasi dan pemberi komentar memilih sendiri untuk merespons. Enam komentar positif membantah keseragaman komentar, tetapi belum membuktikan pendapat enam warga tertentu. Pelaporan perlu menjelaskan sumber dan batas cakupan.';
opts(25, {
 A: ['Menyimpulkan P lebih tahan air karena tetap kering, sambil membatasi kesimpulan hanya pada dua pengujian yang berlangsung itu.', 'Membatasi waktu klaim tidak menghilangkan kondisi 10 menit ringan versus 30 menit deras; peringkat ketahanan masih tidak terisolasi.'],
 D: ['Menyamakan durasi kedua uji berikutnya sudah cukup, meskipun P tetap diuji pada hujan ringan dan Q pada hujan deras.', 'Durasi setara saja belum menyamakan intensitas; kedua faktor beban uji yang disebut harus ditangani.']
}, 'Gunakan distraktor pembatasan klaim semu dan pengendalian hanya satu faktor agar pilihan menuntut telaah kondisi uji.', 'C5: memilih pembatasan laporan B dan pembanding C, bukan menerima suntingan yang tampak hati-hati tetapi tetap mengklaim keunggulan dari beban berbeda.');
opts(26, {
 C: ['Arsip cukup dibandingkan memakai jumlah siswa terlambat tiap tahun, tanpa memperhitungkan perubahan jumlah seluruh siswa.', 'Lima keterlambatan pada satu pagi tidak sebanding dengan total tahunan; perubahan jumlah siswa juga memerlukan penyebut dan ukuran disiplin konsisten.']
}, 'Distraktor otoritas alumni terlalu mudah; ganti dengan rancangan perbandingan historis yang tampak berbasis arsip namun tidak menormalkan ukuran.', 'C4: A mengakui observasi lokal, B/D membatasi peringkat sejarah, sedangkan C salah memilih dasar pembanding ketika jumlah siswa berbeda.');
opts(27, {
 B: ['Pentas seni memiliki proporsi keterisian lebih tinggi karena 240 tiket melebihi 180 dan 210.', 'Proporsi pentas 240/400=60%, dua acara lain 180/180 dan 210/210=100%; total tidak dapat menggantikan proporsi.'],
 D: ['Dua acara yang habis tiketnya dapat dinyatakan lebih diminati secara keseluruhan dengan mengabaikan harga dan sasaran penonton.', 'Keterisian 100% mendukung minat menurut satu indikator, tetapi harga dan sasaran berbeda; mengganti total dengan proporsi saja belum menetapkan minat keseluruhan.']
}, 'Distraktor kini mencakup dua arah kekeliruan: total sebagai proporsi dan proporsi sebagai peringkat minat menyeluruh.', 'C5: siswa menimbang validitas indikator; tidak sekadar menghitung 60% tetapi menolak dua peringkat keseluruhan yang bertentangan.');
edit(28, {
 stimulus: 'Memo klinik sekolah berbunyi, “Seluruh siswa kelas IX sudah diperiksa giginya di klinik sekolah.” Daftar 30 siswa memuat 28 tanda pemeriksaan pada Senin; dua siswa tidak hadir. Di lampiran Selasa, satu siswa absen tercatat sudah diperiksa di klinik sekolah sebelum memo terbit, sedangkan satu lagi hanya membawa surat pemeriksaan dari dokter luar. Petugas menegaskan tidak ada pemeriksaan lain di klinik sekolah sampai memo terbit.',
 options: [
  'Kedua lampiran melengkapi cakupan menjadi 30, sehingga memo sudah tepat menyebut pemeriksaan di klinik sekolah.',
  'Satu lampiran mengubah cakupan menjadi 29 siswa yang diperiksa di klinik sekolah; satu surat dokter luar belum memenuhi lokasi yang dinyatakan memo.',
  'Karena ada siswa yang absen pada Senin, angka 28 tidak dapat diperbaiki dengan pemeriksaan susulan sebelum memo terbit.',
  'Mengganti isi menjadi seluruh siswa telah diperiksa di klinik sekolah atau dokter luar otomatis dapat dilakukan tanpa mengubah makna klaim memo.'
 ],
 option_review: [
  '28 pemeriksaan Senin ditambah satu susulan klinik menjadi 29 di lokasi yang diklaim, bukan 30; surat dokter luar berbeda lokasi.',
  'Satu siswa susulan sebelum memo menambah 28 menjadi 29. Siswa dengan surat dokter luar tetap pengecualian terhadap klaim semua diperiksa di klinik sekolah.',
  'Klaim memo menyangkut status saat terbit, bukan hanya Senin; susulan Selasa sebelum memo relevan untuk memperbarui cakupan.',
  'Pemeriksaan di dokter luar memperluas lokasi yang semula terbatas klinik sekolah; revisi demikian mengubah isi klaim, bukan hanya menyamakan redaksi.'
 ],
 pembahasan: 'Status saat penerbitan perlu memakai daftar Senin dan lampiran Selasa. Cakupan pemeriksaan di klinik sekolah adalah 28+1=29. Surat dokter luar dapat mendukung pemeriksaan di lokasi lain, tetapi bukan lokasi dalam memo. Memperluas klaim ke semua lokasi merupakan koreksi substansi yang harus dinyatakan, bukan perubahan kata tanpa perubahan makna.',
 clue: 'Cocokkan batas waktu dan lokasi pada memo dengan setiap lampiran.',
 bukti_hots: 'Menganalisis pembaruan data, batas waktu penerbitan, dan perubahan cakupan lokasi dalam klaim universal.',
 telaah_hots: 'C4: integrasi daftar dan dua lampiran berbeda status; bukan hanya membaca dua ketidakhadiran untuk membantah kata seluruh.'
}, 'Semula penerapan universal langsung dengan distraktor motif dan pemalsuan yang jauh. Tambahkan lampiran yang harus diintegrasikan menurut lokasi dan waktu.', 'Semula rentan C3, final C4: siswa wajib memperbarui 28 menjadi 29 namun tidak memasukkan pemeriksaan dokter luar ke klaim lokasi klinik sekolah.');
opts(29, {
 C: ['Kesamaan rute dan jam keberangkatan sudah membuat kondisi cukup setara untuk menetapkan bus sebagai penyebab selisih tujuh menit.', 'Rute dan jam tetap tidak mengendalikan permukaan jalan yang diperbaiki bersamaan; faktor jalan masih alternatif bagi 35→28 menit.']
}, 'Ganti mustahilnya pengaruh jalan dengan asumsi kontrol parsial sudah cukup membuktikan sebab.', 'C5: perlu menilai variabel yang dikendalikan dan yang masih berubah, bukan sekadar menandai kata penyebab tunggal.');
opts(30, {
 A: ['Rekaman malam sebelum sekolah cukup untuk menilai kecepatan layanan harian karena situasi ramai paling memperlihatkan kemampuan toko.', 'Malam puncak bisa menguji kapasitas saat ramai, tetapi tidak mewakili selalu atau mengukur waktu layanan setiap pembeli.'],
 D: ['Mengukur panjang antrean pada beberapa malam ramai sudah memadai untuk menyimpulkan pelayanan selalu lambat tanpa mengukur waktu per pembeli.', 'Pengulangan hanya pada malam ramai tetap tidak mewakili hari biasa; panjang antrean juga dipengaruhi laju kedatangan, bukan hanya kecepatan layanan.']
}, 'Hilangkan distraktor popularitas video; gunakan rancangan observasi berulang yang masih salah indikator dan cakupan.', 'C4: uraikan panjang antrean sebagai hasil kedatangan dan pelayanan; replikasi malam ramai belum mengatasi salah indikator serta klaim selalu.');
opts(31, {
 A: ['Catatan pelanggaran turun 70%, sehingga editorial cukup mengganti semua siswa menjadi sebagian besar siswa agar bukti konsentrasi tepat.', '20→6 memang turun 70% pada catatan, tetapi definisi berubah dan konsentrasi tidak diukur; mengganti kuantor tidak memperbaiki salah konstruk.'],
 B: ['Setelah istilah pelanggaran disamakan, penurunan catatan sudah cukup diatribusikan pada larangan tanpa meninjau pengawasan.', 'Penyamaan definisi memperbaiki satu masalah, bukan faktor pengawasan yang bertambah; konsentrasi juga tetap belum diukur.'],
 D: ['Penurunan boleh disebut bukti meningkatnya konsentrasi selama editorial menyebut penambahan pengawas sebagai catatan kaki.', 'Catatan kaki tidak menghasilkan pengukuran konsentrasi atau pembanding; keterbatasan perlu membatasi klaim utama, bukan hanya ditambahkan sesudah klaim sebab.']
}, 'Distraktor sulit harus berupa koreksi parsial yang tampak wajar; ganti kepastian ekstrem dan pembuangan catatan.', 'C5: menimbang tiga masalah independen: perubahan definisi, pengawasan, dan konstruk konsentrasi; koreksi satu saja belum membenarkan editorial.');
opts(32, {
 B: ['Menyamakan jumlah responden dengan mengambil 100 jawaban daring secara acak, kemudian langsung membandingkan persentase kedua tahun.', 'Mengurangi 500 menjadi 100 tidak menyamakan pemandu saja versus pemandu dan parkir, cara respons, atau nonrespons.'],
 C: ['Menghapus jawaban yang mengeluhkan parkir dari survei tahun ini lalu memakai sisanya untuk menyimpulkan perubahan mutu pemandu.', 'Membuang responden berdasarkan keluhannya menyeleksi hasil; diperlukan pertanyaan aspek pemandu yang sama, bukan menghapus penilai negatif.'],
 D: ['Memakai seluruh 500 respons tahun ini sebagai acuan penurunan mutu, dengan mencantumkan perbedaan formulir hanya pada lampiran.', 'Jumlah besar tidak membuat instrumen setara. Menyebut perbedaan di lampiran tanpa membatasi simpulan tetap memperbandingkan konstruk dan responden yang tidak sebanding.']
}, 'Ganti tiga strategi ekstrem dengan penyeimbangan ukuran sampel, penyaringan hasil, dan pengungkapan tanpa koreksi inferensi.', 'C5: memilih pemeriksaan yang menangani objek layanan, cara respons, dan nonrespons bersama; opsi lain memperbaiki tampilan statistik tanpa kesetaraan pengukuran.');
opts(33, {
 A: ['Mewajibkan ruang hening selama satu minggu bagi seluruh siswa SMP M karena durasinya sama dengan uji SMP L.', 'Menyamakan satu minggu tidak mengatasi seleksi 12 penyuka sunyi, kebutuhan kelompok SMP M, atau tiadanya pengukuran pembanding.'],
 B: ['Mengulang survei kenyamanan hanya pada relawan SMP M yang menyukai sunyi, lalu memakai hasilnya untuk menetapkan pilihan terbaik bagi semua.', 'Lokasi lokal memperbaiki transfer sekolah, tetapi pemilihan hanya penyuka sunyi tetap tidak mewakili kebutuhan berbeda atau perbandingan ruang biasa.'],
 C: ['Membandingkan kenyamanan relawan di ruang hening dengan nilai ujian siswa ruang biasa untuk menentukan jenis ruang yang paling baik.', 'Kenyamanan dan nilai ujian bukan ukuran hasil yang sama; kelompok relawan dan pengguna biasa juga tidak disetarakan.']
}, 'Buat distraktor berupa uji lokal yang masih bias dan rancangan pembanding tidak setara, bukan penutupan total atau penolakan bukti.', 'C5: validitas transfer tidak cukup diatasi dengan pindah lokasi; seleksi kebutuhan, pembanding, dan kesamaan ukuran hasil perlu ditimbang.');
opts(34, {
 A: ['Tiga pemeriksaan Tim A lebih banyak daripada dua Tim B, sehingga hasil tidak berbau patut menggantikan catatan sore.', 'Jumlah 3 versus 2 tidak menghapus perbedaan pagi dan sore setelah pakan; hasil tidak sedang mengukur kondisi yang identik.'],
 C: ['Kedua tim perlu disatukan menjadi lima pemeriksaan, lalu mayoritas hasil tidak berbau menjadi dasar kelayakan semua keperluan.', 'Menggabungkan waktu berbeda menghilangkan kondisi penting; mayoritas 3 dari 5 observasi bau tetap tidak mengukur keamanan kimia/mikrobiologi.'],
 D: ['Bila kedua tim mengulang pemeriksaan bau pada jam yang sama, hasilnya sudah memadai untuk menentukan keamanan air minum.', 'Jam sama dapat membantu keterbandingan bau, tetapi tidak mendeteksi seluruh bahaya air minum tanpa pemeriksaan kimia dan mikrobiologi.']
}, 'Ganti tuduhan bohong dan skeptisisme total dengan pembobotan jumlah, agregasi, dan koreksi prosedur yang masih salah konstruk.', 'C4: rekonsiliasi observasi bersyarat dan batas indikator inderawi; mayoritas pengamatan dan jam setara tidak otomatis menjadi uji kelayakan.');
opts(35, {
 A: ['Memilih X karena semua 60 memiliki ponsel, lalu mengatasi 15 keluhan biaya data saja tanpa memeriksa waktu akses perangkat.', 'Delapan belas siswa berbagi perangkat; bantuan data belum menjamin ketersediaan ponsel pada jam kelas, dan kriteria adil belum disepakati.'],
 B: ['Memilih Y karena 15 keluhan internet lebih banyak daripada sembilan keluhan perjalanan, tanpa membandingkan besarnya beban atau tumpang tindih siswa.', 'Jumlah keluhan berbeda jenis tidak menetapkan bobot biaya, ketersediaan waktu, atau siapa menanggung kedua kendala; keadilan bukan sekadar menghitung dua total.'],
 D: ['Menggabungkan semua kendala menjadi 42 siswa terdampak, lalu memilih bentuk kelas yang dikeluhkan kelompok terbesar.', '18 berbagi ponsel, 15 biaya data, dan 9 jauh bisa tumpang tindih; 42 bukan jumlah orang unik dan kategori beban belum memiliki bobot keadilan.']
}, 'Ganti salah kaprah ekstrem dengan keputusan berbasis perbaikan parsial dan hitungan beban yang tampak berbasis data.', 'C5: menilai pilihan normatif dengan distribusi beban, tumpang tindih, intensitas dan kriteria; bukan menyamakan kepemilikan dengan akses atau jumlah keluhan dengan keadilan.');
opts(36, {
 B: ['Program berhasil menurut risiko perjalanan karena kecelakaan turun 50%, meskipun jumlah perjalanan turun lebih besar.', 'Perjalanan harian turun dari 1.200 ke 400, yakni menjadi sepertiga; kejadian menjadi setengah. Untuk hari sama, rasio kejadian per perjalanan justru 1,5 kali.'],
 C: ['Kenaikan rasio kejadian per perjalanan cukup membuktikan program menyebabkan kondisi lebih berbahaya daripada tanpa program.', 'Rasio naik menggugat simpulan dari total saja, tetapi tanpa pembanding tidak mengisolasi program dari renovasi dan faktor lain atau menunjukkan keadaan tanpa program.'],
 D: ['Definisi dan jumlah hari yang sama sudah membuat perbandingan 12 dan 6 memadai untuk menyimpulkan penurunan risiko perjalanan.', 'Definisi/hari setara belum menyamakan paparan: total perjalanan masing-masing 1.200×d dan 400×d; penyebut berbeda harus diperhitungkan.']
}, 'Perkuat distraktor dengan interpretasi statistik dan sebab tandingan; hindari hanya kata pasti.', 'C5: rasio 1,5 dipakai menguji narasi keberhasilan dan membatasi atribusi sebab, bukan sekadar melakukan pembagian.');
opts(37, {
 A: ['Memakai jumlah keluhan kertas per kunjungan sebagai ukuran seluruh keluhan, karena penyebut kunjungan relatif tetap.', 'Penyebut tetap tidak memperbaiki kanal yang tidak lengkap; keluhan fitur bantuan belum dibuka dan akses kotak berubah.'],
 C: ['Menjumlahkan seluruh entri fitur bantuan dan lima keluhan kertas sebagai jumlah pasien tidak puas, tanpa memeriksa pengirim atau isi keluhan.', 'Satu pasien dapat mengirim ke dua kanal atau beberapa kali; entri tidak otomatis orang unik, dan keluhan tercatat bukan seluruh ketidakpuasan.']
}, 'Ganti atribusi perburukan ekstrem dengan kesalahan unit entri/orang serta normalisasi penyebut yang tidak memperbaiki pembilang.', 'C5: perlu menilai kelengkapan kanal, duplikasi, unit pasien dan hambatan melapor; penurunan catatan tidak identik hilangnya ketidakpuasan.');
opts(38, {
 C: ['Membandingkan kenaikan 12 poin pada L dengan 2 poin pada K sudah mengatasi perbedaan awal dan membuktikan L lebih efektif bagi kedua kelompok.', 'Selisih perubahan memang 10 poin, tetapi pemilihan kelompok berbeda kemampuan awal tanpa acak tetap membuka pengaruh tingkat awal dan faktor pendampingan; bukan bukti sebab yang terisolasi.']
}, 'Distraktor baru mengoreksi kelemahan hasil akhir namun terlalu jauh menyimpulkan dari gain; lebih layak untuk soal sulit.', 'C5: menolak bukti akhir K maupun klaim kausal gain L tanpa pembanding setara; ini menguji dua arah inferensi, bukan angka 88 saja.');
opts(39, {
 D: ['Museum cukup membandingkan jumlah bahasa dan keberadaan takarir dengan pameran lain untuk menetapkan peringkat inklusivitas keseluruhan.', 'Pembandingan hanya dua fitur belum mencakup hambatan pembaca layar dan tinggi tombol yang nyata tercatat; kriteria inklusivitas keseluruhan perlu mencakup dimensi akses yang relevan.']
}, 'Ganti penyangkalan semua hambatan dengan rancangan pemeringkatan yang kelihatan objektif tetapi menyempitkan konsep inklusivitas.', 'C5: A/B/C bersama menimbang dukungan, hambatan dan pembanding; D salah bukan karena teknologi negatif, melainkan ukuran keseluruhan direduksi menjadi dua fitur.');
opts(40, {
 B: ['Kedua laporan dapat digabung menjadi 110 dukungan atau keluhan dari 150 siswa unik karena pertanyaannya berbeda.', '80 suka dan 30 mengeluh adalah respons pada aspek berbeda; sebagian peserta sama sehingga 100+50 bukan 150 siswa unik, dan dua respons tidak menjadi satu ukuran sikap.'],
 D: ['Persentase 80% suka desain dapat mengalahkan 60% keluhan panas untuk menyatakan seragam lebih nyaman daripada tidak nyaman.', '80/100 mengukur desain, 30/50 mengukur panas setelah berlari; penyebut, aspek dan keterlibatan berbeda sehingga kedua persentase tidak dapat dipertandingkan sebagai ukuran kenyamanan.']
}, 'Distraktor direvisi menjadi agregasi lintas konstruk dan perbandingan persentase yang tampak lebih teliti tetapi tetap tidak sah.', 'C4: menganalisis dua konstruk, penyebut berbeda dan tumpang tindih responden; menghitung 80% dan 60% bukan penyelesaian argumen.');

// Ulasan 160 opsi final: opsi diubah memakai bukti baru; opsi dipertahankan ditelaah
// melalui kecocokan stimulus dan catatan individual, bukan keputusan label audit lama.
const metadata = new Set(['cognitive_level','bukti_hots','telaah_hots','estimate_minutes']);
const substantiveFields = new Set(['stimulus','pertanyaan','options','kunci','categories','clue','pembahasan','option_review','theme','topic','difficulty','question_type']);
const reviews = questions.map((q,i) => {
 const n=i+1, before=original[i];
 assert.equal(integrated[i].topic, 'Fakta dan opini');
 assert.equal(audit.audit_individual[i].nomor,n);
 const changes=Object.keys(before).filter(f=>JSON.stringify(before[f])!==JSON.stringify(q[f])).map(field=>({
  field, before:before[field], after:q[field], reason: reasons[n] + (metadata.has(field)?' Metadata diselaraskan dengan operasi pada butir final; tidak dihitung sebagai peningkatan substansi.':''), kind:metadata.has(field)?'metadata':'substantive'
 }));
 return {
  source_index:361+i,
  telaah_hots:{
   hots:n>10,
   level_final:q.cognitive_level,
   assessment:notes[n] || audit.audit_individual[i].penilaian_hots.telaah,
   operasi_final:q.bukti_hots,
   kelemahan_awal:n<=10?'Pengenalan atau penerapan rutin memang disengaja; tidak dinaikkan menjadi HOTS.':([12,14,20,28].includes(n)?'Tuntutan awal rentan retrieval/penerapan satu aturan; final mengubah tugas dan bukti.':'Operasi analitis/evaluatif tersedia, tetapi distraktor awal terlalu absolut, jauh dari konteks, atau memberi petunjuk eliminasi dangkal.'),
   batas:'Putusan editorial berbasis isi, bukan hasil penghitungan label dan bukan validasi empiris proses berpikir peserta.'
  },
  ulasan_opsi:q.options.map((opsi,j)=>({
   opsi, huruf:'ABCD'[j],
   putusan:q.question_type==='PGK_KATEGORI'?q.kunci['ABCD'[j]]:(q.kunci.split(',').includes('ABCD'[j])?'Benar':'Salah'),
   bukti:q.option_review[j],
   tindakan:opsi===before.options[j]?'Dipertahankan setelah telaah individual':'Direvisi substantif',
   opsi_asal:before.options[j]
  })),
  decision:changes.length?'REVISI_SUBSTANTIF':'PERTAHANKAN_MUDAH_NON_HOTS',
  changes
 };
});
const statistics={
 pembanding:'group3.json posisi 81..120, global 361..400; bukan part3-fakta atau riwayat revisi penyusun',
 jumlah_soal:40, jumlah_opsi:160,
 soal_dengan_perubahan_substantif:reviews.filter(r=>r.changes.some(c=>c.kind==='substantive')).length,
 field_substantif:reviews.flatMap(r=>r.changes).filter(c=>c.kind==='substantive').length,
 soal_dengan_perubahan_metadata:reviews.filter(r=>r.changes.some(c=>c.kind==='metadata')).length,
 field_metadata:reviews.flatMap(r=>r.changes).filter(c=>c.kind==='metadata').length,
 opsi_berubah:questions.reduce((sum,q,i)=>sum+q.options.filter((s,j)=>s!==original[i].options[j]).length,0),
 stimulus_berubah:questions.filter((q,i)=>q.stimulus!==original[i].stimulus).length,
 pertanyaan_berubah:questions.filter((q,i)=>q.pertanyaan!==original[i].pertanyaan).length,
 kunci_berubah:questions.filter((q,i)=>JSON.stringify(q.kunci)!==JSON.stringify(original[i].kunci)).length,
 butir_rekonstruksi_tugas:[372,374,380,388],
 hots_editorial:30, non_hots_mudah:10,
 catatan_hitung:'Satu field options dihitung satu perubahan field meskipun beberapa elemen berubah; opsi_berubah menghitung elemen. Pembahasan/ulasan/clue yang maknanya berubah adalah substantif. Cognitive level, bukti/telaah HOTS dan estimasi waktu adalah metadata; perubahan metadata tidak dipakai sebagai bukti peningkatan HOTS.'
};
const checks=[];
function check(name,fn){fn();checks.push(name);}
check('40 soal lengkap, setiap objek tepat 16 field dengan key parity sumber',()=>{
 assert.equal(questions.length,40);
 const keys=Object.keys(original[0]).sort(); assert.equal(keys.length,16);
 questions.forEach(q=>assert.deepEqual(Object.keys(q).sort(),keys));
});
check('40 review berurutan global361..400; 160 ulasan opsi dan before/after sesuai diff nyata',()=>{
 assert.equal(reviews.length,40);
 reviews.forEach((r,i)=>{
  assert.equal(r.source_index,361+i);assert.equal(r.ulasan_opsi.length,4);
  assert.deepEqual(r.changes.map(c=>c.field).sort(),Object.keys(original[i]).filter(f=>JSON.stringify(original[i][f])!==JSON.stringify(questions[i][f])).sort());
  r.changes.forEach(c=>{assert.deepEqual(c.before,original[i][c.field]);assert.deepEqual(c.after,questions[i][c.field]);assert(metadata.has(c.field)||substantiveFields.has(c.field));});
 });
});
check('Kunci sah dan putusan setiap opsi konsisten; teks opsi unik dan bukti individual tidak kosong',()=>questions.forEach((q,i)=>{
 assert.equal(q.options.length,4);assert.equal(new Set(q.options).size,4);assert.equal(q.option_review.length,4);
 if(q.question_type==='PGK_KATEGORI'){
  assert.deepEqual(Object.keys(q.kunci).sort(),['A','B','C','D']);assert.equal(q.categories.length,2);
  Object.values(q.kunci).forEach(k=>assert(q.categories.includes(k)));
 }else{
  assert.deepEqual(q.categories,[]);const keys=q.kunci.split(',');assert(keys.every(k=>/^[ABCD]$/.test(k)));assert.equal(new Set(keys).size,keys.length);
  if(q.question_type==='PG_TUNGGAL')assert.equal(keys.length,1);else assert([2,3].includes(keys.length));
 }
 reviews[i].ulasan_opsi.forEach((r,j)=>{assert.equal(r.opsi,q.options[j]);assert.equal(r.bukti,q.option_review[j]);assert(r.bukti.length>20);});
}));
check('10 mudah nonHOTS dipertahankan identik; 30 lain dinilai individual berbasis isi',()=>{
 assert.deepEqual(questions.slice(0,10),original.slice(0,10));
 assert.equal(reviews.filter(r=>r.telaah_hots.hots).length,30);
 assert(reviews.slice(10).every(r=>r.changes.some(c=>c.kind==='substantive')));
});
check('Tema/topik CSV dan distribusi tingkat/tipe tetap; variasi MA/kategori tetap',()=>{
 const csv=fs.readFileSync(path.resolve(dir,'../../docs/materi-topik.csv'),'utf8');
 assert(csv.includes('SMP,Kelas 9,Bahasa Indonesia,Menilai dan menanggapi,Fakta dan opini'));
 const dist=arr=>arr.reduce((a,q)=>{const k=q.difficulty+'/'+q.question_type;a[k]=(a[k]||0)+1;return a;},{});
 assert.deepEqual(dist(questions),dist(original));
 questions.forEach((q,i)=>{assert.equal(q.theme,'Menilai dan menanggapi');assert.equal(q.topic,'Fakta dan opini');assert.deepEqual(q.kunci,original[i].kunci);assert(q.clue.split(/\s+/).length<100);assert(q.estimate_minutes>0);});
});
check('Tidak ada stimulus/pertanyaan duplikat dalam final atau sama persis dengan group1/group2',()=>{
 const earlier=[...read('group1.json'),...read('group2.json')];
 for(const field of ['stimulus','pertanyaan']){
  assert.equal(new Set(questions.map(q=>q[field])).size,40);
  questions.forEach(q=>assert(!earlier.some(e=>e[field]===q[field])));
 }
});
const limitations={
 metode:'Audit editorial internal per butir dan per opsi oleh asisten; bukan telaah manusia independen. Sepuluh butir mudah tetap rutin; tiga puluh butir lain ditelaah operasi inferensinya secara individual, bukan dihitung HOTS hanya karena label C4/C5.',
 sumber_dibaca:['TKA_TryOn/AGENTS.md','TKA_TryOn/docs/materi-topik.csv baris55','group3.json posisi81..120','seluruh audit3-fakta.json','audit3.json ringkasan, skema, distribusi fakta, riwayat/revisi dan audit_individual81..120','part3-fakta.json seluruh40','references3-fakta.json seluruhnya'],
 penomoran:'nomor_global81..120 dalam audit3.json adalah posisi dalam group3; source_index hasil ini memakai global bank361..400 sesuai permintaan.',
 sumber_internet:'Catatan references3-fakta dibaca kritis sebagai riwayat penyusun. Tidak melakukan akses ulang situs atau mengklaim verifikasi HTTP baru. Fakta skenario rekaan dinilai konsistensinya, bukan kejadian empiris.',
 kelemahan_audit_lama:'Audit penyusun meluluskan seluruh butir; integrator mengakui distraktor absolut mudah ditolak namun belum memperbaikinya. Audit final tidak mengambil status lulus itu sebagai bukti HOTS. Empat tugas rentan rutin direkonstruksi dan distraktor 30 butir HOTS diperbaiki secara individual.',
 empiris:'Kesulitan MUDAH/SEDANG/SULIT tetap kuota editorial, belum terkalibrasi pada siswa. Tidak mengklaim daya beda, reliabilitas, persentase keberhasilan, atau bukti peserta menggunakan proses HOTS. Tidak ada pemeriksaan plagiarisme internet menyeluruh.',
 klasifikasi:'Klaim dapat diuji tidak otomatis terverifikasi; opini dapat didukung data. Belum didukung tidak sama dengan terbukti salah. Indikator perantara, sampel, penyebut dan kriteria normatif diperiksa sesuai isi masing-masing stimulus.',
 statistik_perubahan:statistics,
 validasi:{status:'LULUS_STRUKTURAL_DAN_KONSISTENSI_INTERNAL',checks,batas:'Validasi program tidak membuktikan mutu pedagogis atau level kognitif secara empiris.'},
 integritas:{status:'SUMBER_TIDAK_DIUBAH',sha256_sebelum:Object.fromEntries(Object.entries(snapshots).map(([p,h])=>[path.relative(path.resolve(dir,'../../..'),p).replaceAll('\\','/'),h]))}
};
for(const [p,h] of Object.entries(snapshots))assert.equal(hash(p),h,'Sumber berubah: '+p);
const result={questions,reviews,limitations};
fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
const reread=JSON.parse(fs.readFileSync(out,'utf8'));
assert.deepEqual(reread,result);
for(const [p,h] of Object.entries(snapshots))assert.equal(hash(p),h,'Sumber berubah setelah penulisan: '+p);
console.log(JSON.stringify({output:path.basename(out),...statistics,checks:checks.length,readback:'identik',protected_files:Object.keys(snapshots).length},null,2));
