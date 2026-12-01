'use strict';
// Audit editorial baru; tidak menggunakan putusan audit lama untuk membentuk ulasan.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const dir = __dirname;
const output = path.join(dir, 'final-review3-puisi.json');
assert(!fs.existsSync(output), 'Keluaran sudah ada; jangan timpa audit lain.');
const protectedFiles = fs.readdirSync(dir).filter(n => /\.(json|cjs)$/.test(n) && n !== path.basename(output)).map(n => path.join(dir,n));
protectedFiles.push(path.resolve(dir, '../../AGENTS.md'), path.resolve(dir, '../../docs/materi-topik.csv'), path.resolve(dir, '../../bank-soal-tka-20261130.xlsx'));
const hash = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const beforeHashes = Object.fromEntries(protectedFiles.map(f => [f,hash(f)]));
const original = JSON.parse(fs.readFileSync(path.join(dir, 'group3.json'), 'utf8')).slice(40,80);
const questions = structuredClone(original);
const notes = [];
const letters = ['A','B','C','D'];
// Bukti ditulis per opsi setelah pembacaan stimulus, bukan disalin dari option_review lama.
const easy = [
 ['C2: jahitan dan pesan belajar sudah memberi konteks langsung bagi kehangatan; tidak ada kebutuhan mengadili tafsir yang sama kuat.', ["Ibu menjahit bagian seragam yang robek dan menyelipkan pesan agar berani bertanya; dua perhatian itu tetap dikenang saat aku di kelas.","Puisi menyebut menjahit, bukan menyetrika; tidak ada saku terbakar yang dapat menjadi sumber panas literal.","Yang kubawa sampai kelas ialah kesan perhatian setelah ibu menjahit, bukan anggota tubuh yang dilepaskan dan dimasukkan ke tas.","Latar pagi dan kelas tidak disertai keterangan temperatur; kehangatan melekat pada tangan ibu dan tindak perawatannya."]],
 ['C2: urutan koyak, mengambil lembar baru, mencoba lagi merupakan rangkuman langsung; kias kecewa singgah tidak menaikkan tuntutan menjadi HOTS.', ["Batu menyebabkan ujung perahu koyak, tetapi respons aku justru melipat lembar baru, bukan menuduh batu atas kegagalan lain.","Kuangkat, kulipat lembar yang baru diikuti mencoba lagi; tindakan ulang setelah perahu koyak tepat diringkas sebagai mencoba setelah gagal.","Lembar yang baru tersedia dan sore itu aku mencoba lagi; alasan kehabisan kertas serta tindakan berhenti bertentangan dengan keduanya.","Penutup hanya menyatakan percobaan ulang; belum ada hasil perahu kedua, terlebih jaminan bahwa perahu tidak mungkin rusak."]],
 ['C2: setetes jatuh meski tidak dipakai dan ulir dirapatkan langsung menjelaskan keran menangis sebagai kebocoran.', ["Predikat menangis diberikan pada keran; penjaga dipanggil untuk urusan perbaikan, tanpa larik tentang kesedihannya.","Bak pada akhir puisi menampung air; pengosongan bak secara sengaja tidak disebut dan tidak menjelaskan tetesan saat keran tidak dipakai.","Air menetes meski keran tidak dipakai lalu ulir dirapatkan; kombinasi gejala dan perbaikan menegaskan kebocoran.","Menangis meminjam tindakan manusia untuk melukiskan tetesan keran; tidak ada proses perubahan air menjadi air mata manusia."]],
 ['C2: tanda tubuh saat nama dipanggil cukup untuk memahami kegugupan sebelum membaca; tidak menuntut analisis motif kompleks.', ["Nama dipanggil dari panggung tanpa disebut salah; lutut dan kertas bergetar tidak ditautkan pada kemarahan.","Aku perlu menarik napas sebelum baris pertama; tidak ada riwayat sering tampil yang mendukung rasa bosan.","Tidak ada pembaca sebelumnya dalam stimulus; objek iri dan perbandingan prestasi sama sekali tidak disediakan.","Lutut seperti daun tertiup angin dan kertas ikut bergetar muncul tepat sebelum membaca; tarikan napas merupakan usaha mengatasi kegugupan itu."]],
 ['C2: pertengkaran, diam, lalu percakapan pertama secara langsung memberi makna penghalang komunikasi.', ["Sejak pertengkaran keduanya diam; peminjaman penghapus dan senyum baru membuka percakapan pertama, sehingga gunung menunjuk renggangnya hubungan.","Gunung dihubungkan dengan diam dan percakapan yang menuruni lereng; ini rangkaian kias komunikasi, bukan pertumbuhan bentang alam di kelas.","Tidak ada tugas atau pekerjaan tertunda; sebab jarak yang disebut justru pertengkaran saat piket.","Diam menandai tidak adanya percakapan, sedangkan penutup baru memulai percakapan; bukan peningkatan volume pertengkaran."]],
 ['C2: larik rindu membuat sore panjang menjelaskan perbandingan siput secara eksplisit.', ["Siput membandingkan gerak hari-hari, sedangkan benda yang disiapkan untuk kakak ialah cangkir; bukan daftar oleh-oleh kepulangannya.","Tanggal dilingkari dan cangkir disiapkan sambil merindu; sore yang terasa panjang menjelaskan pengalaman menunggu waktu berjalan lambat.","Aku dapat melingkari tanggal kepulangan pada kalender, sehingga kalender justru mempunyai penanda tanggal.","Membetulkan foto dan menyiapkan cangkir adalah penyambutan; tidak ada usaha mengubah jadwal agar kakak terlambat pulang."]],
 ['C2: perawatan harian dan penggambaran tunas dapat dipahami langsung; dua jawaban tidak otomatis berarti HOTS.', ["Kusiram tiap pagi menyatakan keteraturan perawatan setelah biji ditanam, bukan satu kali penyiraman saja.","Aku masih memakai pot dan menambalnya dengan tanah liat; dua tindakan itu membantah pembuangan langsung.","Tunas diberi tindakan mengangkat topi tanah; tanah yang terangkat saat tumbuh dilukiskan seperti topi yang diangkat.","Hijau pertama baru muncul dari tunas kecil di halaman sempit; itu tidak cocok dengan halaman yang sejak awal penuh pohon besar."]],
 ['C2: situasi hujan dan berbagi dijelaskan langsung melalui ajakan serta bahu basah; tetap non-HOTS.', ["Larik aku menepi, tak membawa payung secara eksplisit menjelaskan posisi aku ketika hujan.","Hujan menjahit halaman menghubungkan benang air dengan garis-garis jatuhan hujan, bukan benang jahit sungguhan.","Teman mengajak berjalan searah dan separuh bahunya basah saat langkah tetap bersama; perlindungan dibagi meski ia menanggung bagian hujan.","Ajakan mari dan langkah kami tetap bersama berlawanan dengan meninggalkan aku sendirian tanpa perlindungan."]],
 ['C2: makna sepatu mengunyah debu serta urutan beres latihan dapat dicocokkan langsung; format kategori tetap pemahaman.', ["Sepatu mengunyah debu disandingkan dengan mengejar bola di lapangan; gerak pemain di lapangan berdebu merupakan makna kontekstualnya.","Sebelum pulang mereka menata bola kembali; tidak meninggalkan peralatan dalam keadaan berserakan.","Lelah menggantung di kedua bahu secara tegas melukiskan kelelahan sesudah mengejar bola hingga peluit berbunyi.","Urutannya peluit, menata bola, lalu pulang setelah gerbang dikunci; puisi tidak menempatkan penguncian sebelum latihan."]],
 ['C2: kegiatan menyulam, bimbingan nenek, dan kias cahaya cukup dipahami dalam konteks eksplisit.', ["Aku belajar menyilang benang saat nenek menyulam; bentuk daun yang terbentuk menegaskan kegiatan belajar sulam.","Cahaya diberi tindakan menari di atas kain putih; gerak manusia itu dipakai secara kias untuk melukiskan cahaya.","Jarumku tersesat langsung diikuti nenek membimbing hingga bentuk daun jadi; bantuan terjadi ketika aku kesulitan menyulam.","Jarum tersesat berada dalam kegiatan menyilang benang dan diatasi dengan bimbingan; tidak ada gerak jarum keluar rumah."]]
];
easy.forEach(([hots,evidence], i) => notes[i] = {hots,evidence, issue:'Dipertahankan utuh: konteks cukup, kunci tunggal/jamak/kategori konsisten, dan tuntutan memang pemahaman mudah.'});
function edit(n, data) {
 const q = questions[n-1];
 const {options,evidence,hots,issue,stimulus,pertanyaan,clue} = data;
 assert.equal(options.length,4); assert.equal(evidence.length,4);
 q.options=options;
 if(stimulus) q.stimulus=stimulus;
 if(pertanyaan) q.pertanyaan=pertanyaan;
 q.clue=clue || 'Bandingkan dasar tiap tafsir dengan rangkaian bukti dalam puisi, bukan satu kata yang sama.';
 q.option_review=evidence;
 q.telaah_hots=hots;
 q.bukti_hots=hots;
 const trueIndices = q.question_type==='PGK_KATEGORI' ? letters.map((l,j)=>q.kunci[l]===q.categories[0]?j:-1).filter(j=>j>=0) : String(q.kunci).split(',').map(l=>letters.indexOf(l));
 q.pembahasan=trueIndices.map(j=>letters[j]+': '+evidence[j]).join(' ')+' Batas simpulan: '+issue;
 notes[n-1]={hots,evidence,issue};
}
edit(11,{
 options:[
 'Pujian itu sudah mencakup persoalan puisi, karena dua kursi hangat menunjukkan teladan yang hendak dipertahankan tanpa perubahan pembagian jaga.',
 'Pujian itu belum mencakup ironi milik bersama yang ditanggung dua orang; kolom persetujuan menawarkan pembagian tanggung jawab melalui kesepakatan.',
 'Pujian itu salah sasaran, karena kolom persetujuan dimaksudkan menggantikan dua penjaga dengan warga yang dipilih aku.',
 'Pujian itu belum lengkap karena daftar dua nama membuktikan warga lain telah menolak jadwal yang disepakati dalam rapat.'
 ],
 evidence:[
 'Dua kursi hangat memang dapat memberi kesan rajin, tetapi daftar berhenti di dua nama dikontraskan dengan semua mengaku memiliki kampung; jadwal baru menunjukkan keadaan itu hendak diubah.',
 'Ucapan semua saat rapat berlawanan dengan dua kursi pada malam hari. Kolom persetujuan, bukan nama pilihan aku, menghubungkan kritik ketimpangan dengan cara berbagi tanggung jawab.',
 'Larik bukan sekadar daftar nama yang kupilih sendiri justru menolak pemilihan sepihak; tidak ada penggantian dua penjaga sebagai tujuan jadwal.',
 'Puisi memperlihatkan ketidakhadiran, tetapi tidak mencatat penolakan atau jadwal lama yang disepakati. Menyamakan absen dengan menolak kesepakatan menambahkan riwayat yang tidak tersedia.'
 ],hots:'C4 setelah penguatan pengecoh: menghubungkan ironi slogan kepemilikan, partisipasi nyata, dan bentuk persetujuan; perlu membedakan ketimpangan yang terbukti dari riwayat penolakan yang tidak terbukti.',issue:'Pujian parsial tidak salah seluruhnya; ketidakhadiran warga belum membuktikan motif atau penolakan resmi.'
});
edit(12,{
 stimulus:'Puisi asli: Pagar Kebun\nPagar baru berdiri setinggi dada.\nKemarin kambing memakan bibit cabai;\nhari ini pintu kecil tetap tak kukunci.\nDi sisinya kutulis: silakan masuk,\ntolong tutup kembali agar tunas sempat tumbuh.',
 pertanyaan:'Pembaca I menafsirkan pagar sebagai pemutusan hubungan dengan tetangga; pembaca II menafsirkannya sebagai batas yang menjaga sesuatu tanpa menutup hubungan. Penilaian mana paling kuat berdasarkan hubungan antarlarik?',
 options:[
 'I lebih kuat: kerusakan bibit dan pagar baru menunjukkan kekecewaan kepada tetangga meskipun undangan masih terpasang.',
 'I lebih kuat: pintu tidak terkunci hanya menjelaskan cara masuk, sedangkan syarat menutup pintu membatalkan undangan.',
 'II lebih kuat: undangan dan pintu tak terkunci membuka hubungan, sedangkan syarat menutup pintu menjawab kerusakan bibit.',
 'II lebih kuat: ukuran setinggi dada menunjukkan pagar dibangun untuk hiasan, sehingga peristiwa kambing bukan dasar penafsirannya.'
 ],evidence:[
 'Bibit dimakan kambing, bukan dirusak tetangga menurut teks. Pintu tak terkunci dan silakan masuk menjadi bukti hubungan yang masih dibuka, bukan sekadar sisa kekecewaan.',
 'Syaratnya menutup kembali agar tunas tumbuh; syarat ini mengatur perlindungan tanaman setelah orang masuk, sehingga tidak membatalkan undangan kepada orang.',
 'Pintu tidak terkunci dan silakan masuk mendukung keterbukaan; sebab kemarin kambing memakan bibit menjelaskan fungsi pagar dan permintaan menutup pintu. II mempertahankan kedua sisi bukti.',
 'Setinggi dada hanya ukuran fisik. Menganggapnya hiasan mengabaikan kambing, bibit, dan tujuan agar tunas tumbuh yang memberi fungsi perlindungan.'
 ],hots:'C4 substantif setelah menghapus penyangkalan langsung mengusir tetangga: siswa mengadili dua fungsi batas dengan mengaitkan kerusakan, akses, dan syarat penggunaan, bukan mengambil satu bukti literal.',issue:'Pagar tidak otomatis bermakna penolakan maupun dekorasi; fungsi simbol ditentukan hubungan kerusakan dan undangan.'
});
edit(13,{
 options:[
 'Memeriksa catatan kehadiran dan penjelasan teman sebelum menilai kedisiplinannya dari foto yang memperlihatkannya di luar gerbang.',
 'Mengganti foto gerbang dengan foto teman menerima penghargaan, lalu menjadikannya dasar bahwa keterlambatan kali ini beralasan.',
 'Menunda komentar publik tentang foto gerbang, tetapi menetapkan dalam catatan kelas bahwa teman terlambat tanpa memeriksa waktu pengambilan foto.',
 'Menerima alasan teman dari satu pesan pribadi, lalu mengabaikan catatan waktu yang berbeda agar penilaian tidak merugikannya.'
 ],evidence:[
 'Raka dituduh tak setia dari bingkai yang tidak memuat penjagaan ibunya. Memeriksa waktu dan penjelasan mempertahankan prinsip memperluas konteks sebelum putusan, bukan mengganti prasangka negatif dengan positif.',
 'Foto penghargaan tetap potongan lain yang tidak menjelaskan waktu di gerbang. Foto kedua dalam puisi menambah konteks ketidakhadiran, bukan prestasi yang tidak berkaitan.',
 'Menunda komentar publik tidak memperbaiki dasar keputusan internal; catatan terlambat masih berasal dari satu bingkai yang belum diuji waktunya, sama dengan kesalahan komentar terhadap Raka.',
 'Puisi mengingatkan keterbatasan bingkai, bukan memihak satu versi tanpa uji. Mengabaikan catatan waktu menutup konteks relevan sebagaimana komentar awal mengabaikan alasan Raka.'
 ],hots:'C4: transfer memerlukan pemetaan hubungan potongan bukti dan putusan ke data waktu, serta menolak tiga bentuk kehati-hatian semu yang tetap tidak memeriksa konteks.',issue:'Pemeriksaan konteks tidak identik dengan pembelaan otomatis atau larangan menilai.'
});
edit(14,{
 options:[
 'Ya, sebab kewajiban sebelum pasar lebih penting daripada kesalahan baut; tanggung jawab dinilai dari memenuhi tenggat semula.',
 'Ya, sebab memilih pesanan yang ditunda memindahkan seluruh risiko kepada pelanggan meskipun mereka diberi kabar.',
 'Tidak, sebab usul memberi kabar sudah membuktikan pemilik pesanan menyetujui penundaan dan risiko keterlambatan selesai.',
 'Tidak harus; usul memeriksa pesanan yang dapat ditunda dan mengabari pemilik menimbang mutu kerja serta kewajiban waktu secara terbuka.'
 ],evidence:[
 'Tiga pesanan sebelum pasar memang tenggat, tetapi tangan mulai salah memasang baut adalah bukti mutu kerja menurun. Mengabaikannya menyempitkan tanggung jawab menjadi tenggat saja.',
 'Buku pesanan dipakai memilih yang bisa ditunda dan pemilik akan dikabari; itu tidak membuktikan seluruh risiko dipindahkan, melainkan usaha mengelola kewajiban dengan komunikasi.',
 'Penutup berupa ajakan mari kita kabari, bukan jawaban pelanggan. Persetujuan dan selesainya risiko belum terjadi dalam teks.',
 'Kesalahan baut memberi alasan mempertimbangkan jeda; buku pesanan membatasi penundaan pada yang memungkinkan dan kabar menjaga keterbukaan kepada pemilik. Bentuk usul ini masih dapat bertanggung jawab.'
 ],hots:'C5: menilai tanggung jawab dengan dua kriteria yang bersaing, tenggat dan ketepatan kerja, serta membedakan kelayakan usul dari hasil negosiasi yang belum ada.',issue:'Komunikasi masih diusulkan; tidak boleh dianggap sebagai persetujuan pelanggan yang sudah diperoleh.'
});
edit(15,{
 pertanyaan:'Dua pembaca sepakat peta itu indah, tetapi berbeda pendapat tentang kegunaannya setelah jembatan runtuh. Putusan mana paling dapat dipertanggungjawabkan?',
 options:[
 'Peta tidak lagi berguna untuk perjalanan itu karena satu jembatan yang keliru membuat seluruh petunjuk di dalamnya tak dapat dipercaya.',
 'Peta tetap cukup untuk memilih penyeberangan karena warna sungai memberi gambaran medan, sedangkan runtuhnya jembatan hanya perubahan sementara.',
 'Peta dapat tetap menjadi petunjuk terbatas, tetapi keputusan menyeberang perlu informasi terkini karena gambar jembatan tidak sesuai kenyataan.',
 'Peta telah kembali andal setelah kami menandai tanggal, sebab penandaan itu memperbarui keadaan jembatan di dalam gambar.'
 ],evidence:[
 'Satu ketidakcocokan yang dinyatakan ialah jembatan masih utuh di kertas. Tidak ada pemeriksaan semua petunjuk; menandai tanggal dan bertanya justru menunjukkan pemakaian dengan verifikasi, bukan pembuangan total.',
 'Pita biru menggambarkan sungai, tetapi tidak memberi tempat menyeberang yang aman. Jembatan runtuh tetap relevan bagi keputusan sekarang walaupun suatu saat dapat diperbaiki.',
 'Kontras utuh di kertas dan runtuh di kenyataan membatasi keandalan peta. Bertanya kepada warga sebelum menyeberang menambah informasi mutakhir untuk keputusan spesifik.',
 'Tanggal hanya memberi penanda waktu pada peta; tidak mengubah gambar jembatan atau membuktikan perbaikan fisiknya. Karena itu pemeriksaan kepada warga masih dilakukan.'
 ],hots:'C4: membedakan penolakan menyeluruh, kepercayaan estetis, dan penggunaan informasi bersyarat dengan menghubungkan kontradiksi gambar serta tindakan verifikasi.',issue:'Satu rincian salah cukup membatasi penggunaan untuk menyeberang, bukan membuktikan setiap informasi peta salah.'
});
edit(16,{
 options:[
 'Memeriksa pekerjaan tiap siswa, lalu menyesuaikan latihan dengan kesulitan yang ditemukan dan meninjau hasilnya pada pertemuan berikutnya.',
 'Membagi latihan menurut kelompok nilai terakhir, lalu mempertahankan pembagian itu tanpa memeriksa kesulitan pada materi berikutnya.',
 'Memberikan jumlah latihan sama setelah menemukan kesulitan berbeda agar setiap siswa memperoleh perlakuan yang tampak setara.',
 'Membebaskan siswa yang kesulitan dari latihan lanjutan karena daun yang menguning menandakan perawatan sebaiknya dihentikan.'
 ],evidence:[
 'Cara baru meraba tanah masing-masing sebelum membagi air mendasarkan bantuan pada keadaan aktual, bukan satu kalender. Pemeriksaan pekerjaan dan peninjauan menjaga hubungan diagnosis dengan bantuan.',
 'Nilai lama dapat memberi petunjuk, tetapi pembagian permanen tanpa pemeriksaan aktual mengulang satu kalender yang dahulu dipakai untuk dua keadaan berbeda.',
 'Dua jenis pohon dan daun menguning menunjukkan keseragaman cara belum tentu tepat. Menemukan kebutuhan berbeda lalu tetap menyamakan bantuan mempertahankan masalah lama.',
 'Aku tetap membagi air setelah meraba tanah, bukan berhenti menyiram pohon yang menguning. Kesulitan menjadi alasan menyesuaikan bantuan, bukan mencabutnya.'
 ],hots:'C4: memetakan tanah dan air ke diagnosis kesulitan serta latihan; pengecoh berbasis nilai lama menguji beda data yang pernah relevan dengan pemeriksaan kebutuhan saat ini.',issue:'Puisi tidak menjamin satu dosis bantuan atau kategori siswa berlaku tetap.'
});
edit(17,{
 stimulus:'Puisi asli: Tepuk di Aula\nTepuk tangan bergulung setelah pidatoku,\ntetapi seorang kawan menunggu di pintu.\n\'Angka dalam contohmu tertukar,\' katanya pelan.\nKuperiksa catatan, ia benar;\nbesok kukirim koreksi kepada peserta.\nRekaman tepuk kusimpan di samping naskah bertanda.',
 options:[
 'Menyimpan rekaman menunjukkan penilaian hadirin menjadi dasar utama; koreksi angka cukup dianggap urusan pribadi pembicara.',
 'Naskah bertanda menunjukkan keberhasilan pidato dibatalkan oleh kekeliruan, sedangkan rekaman hanya disimpan sebagai peringatan kegagalan.',
 'Koreksi kepada peserta lebih ditujukan menjaga citra daripada ketepatan isi, sebab pembicara masih menyimpan tepuk tangan.',
 'Rekaman dan naskah bertanda mempertahankan penghargaan sekaligus pemeriksaan; koreksi kepada peserta memisahkan penerimaan pujian dari pembiaran salah.'
 ],evidence:[
 'Koreksi akan dikirim kepada peserta, sehingga kesalahan bukan hanya urusan pribadi. Catatan yang membenarkan kawan menjadi dasar perubahan, bukan suara tepuk.',
 'Tidak ada larik yang membatalkan seluruh keberhasilan atau menyebut rekaman sebagai peringatan gagal. Penyimpanan dua benda berdampingan lebih mendukung keberadaan apresiasi dan koreksi bersama.',
 'Aku memeriksa catatan dan mengirim koreksi kepada orang yang menerima informasi salah. Menyimpan rekaman tidak menjadi bukti tujuan menjaga citra; motif itu mengabaikan arah koreksi yang relevan.',
 'Kawan benar setelah catatan diperiksa dan koreksi ditujukan kepada peserta. Rekaman yang tetap disimpan di samping naskah bertanda menggabungkan penghargaan dan tanggung jawab atas isi tanpa meniadakan salah satunya.'
 ],hots:'C4 setelah penutup moral diganti citraan benda: menafsirkan hubungan rekaman dan naskah melalui tindakan koreksi publik; jawaban tidak lagi sekadar parafrasa larik salah tak kusembunyikan.',issue:'Menyimpan apresiasi tidak membuktikan motif pencitraan ataupun penolakan koreksi.'
});
edit(18,{
 options:[
 'Tinta yang pudar tetapi surat masih disimpan menunjukkan pesan ayah tetap memengaruhi setiap keputusan aku.',
 'Pesan mendengar sebelum memutuskan berpadanan dengan menunda marah dan menanyai yang hadir, sehingga pengaruhnya tampak pada prosedur menghadapi tuduhan.',
 'Ditemukannya kucing sebagai penyebab membuktikan bahwa surat mengajarkan untuk memercayai adik daripada saksi lain.',
 'Surat dalam laci dan kucing di jendela membentuk pertentangan benda diam dengan hewan bergerak, sehingga itulah bukti utama perubahan sikap aku.'
 ],evidence:[
 'Penyimpanan dan tinta pudar menunjukkan benda bertahan, tetapi tidak membuktikan pengaruh pada setiap keputusan. Bukti tindakan yang relevan justru cara menghadapi tuduhan saat gelas pecah.',
 'Dengarkan orang sebelum memutuskan di surat dijalankan dengan kutunda marah dan kutanya semua yang hadir. Kesesuaian prinsip dan prosedur ini membantah sekadar kenangan.',
 'Aku menanyai semua yang hadir, bukan langsung memercayai adik. Terungkapnya kucing merupakan hasil pemeriksaan, bukan aturan memihak adik dalam pesan ayah.',
 'Laci dan jendela adalah latar benda, tetapi tidak menjelaskan keputusan menunda marah. Hubungan yang relevan ialah isi pesan dengan tindakan bertanya, bukan oposisi diam dan bergerak.'
 ],hots:'C4: memilih hubungan bukti yang menjelaskan pengaruh pesan pada prosedur keputusan, sambil menolak bukti penyimpanan, hasil akhir, dan kemiripan citraan yang tidak membuktikan relasi itu.',issue:'Pengaruh ditopang contoh keputusan ini; tidak diperluas menjadi kepatuhan pada semua keputusan.'
});
edit(19,{
 options:[
 'Jalan Memutar sebagai Pilihan Terbaik untuk Setiap Pengantaran Obat.',
 'Mengorbankan Ketepatan Waktu demi Menghindari Papan Rapuh.',
 'Menimbang Kondisi Rute agar Obat Tiba Aman dalam Batas Waktu.',
 'Menaklukkan Rasa Takut dengan Menolak Panggilan Jalan Pintas.'
 ],evidence:[
 'Puisi memberi kondisi papan rapuh pada satu rute, bukan perbandingan seluruh pengantaran. Menjadikannya pilihan terbaik untuk setiap perjalanan mengabaikan kondisi yang mendasari keputusan.',
 'Obat sampai sebelum jadwal minum; jadi ketepatan waktu tidak dikorbankan. Jalan lebih panjang dipilih sambil tetap memenuhi tenggat.',
 'Papan rapuh menjadi alasan menolak jalan pintas, obat tetap kering menunjukkan perlindungan barang, dan sebelum jadwal minum memberi ukuran waktu. Judul ini mempertahankan tiga bukti tanpa menjadikannya hukum rute.',
 'Personifikasi jalan memanggil tidak disertai rasa takut dalam diri aku. Fokus tindakan ialah kondisi papan dan tujuan pengantaran, bukan keberhasilan mengatasi emosi yang dinyatakan.'
 ],hots:'C5: menilai judul berdasarkan kecocokan alasan, hasil, dan batas generalisasi; opsi salah kini menawarkan penekanan yang dekat tetapi mengubah waktu, cakupan, atau motif.',issue:'Memutar tepat dalam kondisi yang diceritakan; bukan anjuran rute terpanjang untuk semua pengantaran.'
});
edit(20,{
 options:[
 'Tidak; rencana lampu tetap ia sampaikan, sedangkan jeda mengubah pembagian kesempatan sehingga catatan Nina dapat masuk ke rapat.',
 'Ya; penghematan dari usul Nina menunjukkan aku mengganti keyakinan pada rencana sendiri dengan bergantung pada orang lain.',
 'Tidak; keberhasilan usul Nina membuktikan pembagian seluruh keputusan kepada Nina lebih efektif daripada diskusi.',
 'Ya; suara yang tidak lagi memenuhi ruangan berarti pendapat aku kehilangan pengaruh meskipun rencana lampu disebut.'
 ],evidence:[
 'Aku tetap menyampaikan rencana lampu, sehingga partisipasinya tidak hilang. Jeda selepas bertanya diikuti Nina membuka catatan mengaitkan perubahan dengan terbukanya kesempatan bicara.',
 'Usul Nina menghemat biaya panggung, tetapi aku tetap membawa rencana lampu. Tidak ada bukti ketergantungan atau penarikan keyakinan pada seluruh gagasannya.',
 'Puisi tidak menyerahkan keputusan kepada Nina; aku masih berpendapat. Hasil baik satu usul tidak membuktikan model keputusan tunggal lebih efektif.',
 'Tidak memenuhi seluruh ruangan mengoreksi citraan sungai deras yang mendominasi. Tidak ada bukti rencana lampu ditolak atau pengaruhnya hilang hanya karena kesempatan dibagi.'
 ],hots:'C4: membedakan berkurangnya dominasi dari hilangnya keberanian/pengaruh dengan menghubungkan metafora awal, munculnya catatan Nina, dan kelanjutan usul aku.',issue:'Dampak usul Nina tidak menentukan benar-salah rencana lampu atau siapa pemegang seluruh keputusan.'
});
edit(21,{
 stimulus:'Puisi asli: Kaca Etalase\nPiala berkilau di balik kaca,\nnamun foto tim kuberi tempat di sebelahnya.\nPada dasar piala tertulis namaku,\ndi ingatan ada pengumpan, penjaga, pelatih.\nSaat ditanya rahasia kemenangan,\nkuceritakan umpan mereka, lalu gol penentuku.',
 options:[
 'nama pada piala menunjukkan kontribusi pribadi lebih penting, sehingga foto tim hanya pelengkap tampilan etalase.',
 'penyebutan pengumpan dan penjaga berarti aku membagi pengakuan gol penentu secara sama rata kepada seluruh anggota.',
 'urutan bercerita menunjukkan aku enggan mengakui gol sendiri dan hanya menyebutnya karena ditanya orang lain.',
 'gol penentu tetap diakui, tetapi ditempatkan setelah umpan dan di samping foto tim sehingga prestasi pribadi dipahami melalui kerja bersama.'
 ],evidence:[
 'Nama memang tertulis pada piala, tetapi aku sengaja memberi foto tim tempat di sebelahnya dan mengingat peran lain. Menjadikan foto dekorasi mengabaikan dukungan rangkaian pengakuan itu.',
 'Pengakuan peran pengumpan, penjaga, pelatih tidak memberikan data gol sama rata. Gol penentuku tetap membedakan kontribusi spesifik aku dari kontribusi tim.',
 'Tidak ada keengganan yang dinyatakan. Cerita berakhir dengan gol penentuku, sehingga urutan dari umpan ke gol lebih cocok dengan hubungan kontribusi daripada penyangkalan.',
 'Foto ditempatkan di samping piala bernama aku, dan umpan diceritakan sebelum gol penentuku. Dua susunan sejajar itu menempatkan kontribusi pribadi dalam rangkaian tim, bukan menghapusnya.'
 ],hots:'C4: menggabungkan susunan benda dan urutan umpan-gol untuk membedakan pengakuan relasional dari penyamaan kontribusi dan penyangkalan diri; bukan mencari kata sebelum sebagai kunci langsung.',issue:'Penghargaan kolektif tidak menetapkan kontribusi identik atau meniadakan prestasi individu.'
});
edit(22,{
 options:[
 'Perubahan dari kertas ke angka menunjukkan larangan tidak lagi diperlukan setelah keran diperbaiki.',
 'Janji bocor mengkritik jarak antara ajakan dan keadaan; perbaikan serta pencatatan menghubungkan ajakan yang tetap ada dengan tindakan yang dapat diperiksa.',
 'Meter yang menurun membuktikan penggantian sambungan menjadi penyebab tunggal perubahan pemakaian air.',
 'Tulisan yang tetap di sana menunjukkan pesan awal sebenarnya sudah efektif, sedangkan laporan dan pemeriksaan hanya mendokumentasikan keberhasilannya.'
 ],evidence:[
 'Tulisan tetap di sana secara eksplisit mempertahankan ajakan, bukan menggantinya dengan angka. Perbaikan menutup kebocoran tetapi tidak membuktikan ajakan hemat menjadi tidak perlu.',
 'Keran di bawah tulisan masih bocor membentuk ironi janji. Penggantian sambungan retak dan giliran memeriksa meter memberi tindakan serta indikator hasil sambil tulisan dipertahankan.',
 'Ada penggantian sambungan dan giliran pemeriksaan; puisi tidak memisahkan pengaruh tiap tindakan atau perilaku pemakai. Penurunan yang menyertai rangkaian itu belum menetapkan satu sebab tunggal.',
 'Pada awalnya air terus mengucur meski larangan penuh di dinding. Laporan dan penggantian sambungan bukan dokumentasi pasif, melainkan respons terhadap ketidakselarasan awal.'
 ],hots:'C4: menautkan personifikasi janji bocor dengan perubahan tindakan dan indikator; perlu membedakan kelengkapan program dari pembuktian sebab tunggal atau penghapusan pesan.',issue:'Perbaikan eksplisit dari group3 dipertahankan; tidak menghitung revisi integrator lama sebagai perubahan baru.'
});
edit(23,{
 options:[
 'Alih fungsi jaring dan pencatatan asal plastik mengubah citra hasil tangkap menjadi pembacaan masalah yang perlu ditangani, bukan sekadar barang yang diangkat.',
 'Foto setelah penimbangan sudah memadai untuk menilai pencegahan sampah, sebab urutannya memastikan sumber plastik ikut berkurang.',
 'Karung yang ditimbang memberi bukti hasil kegiatan, sedangkan catatan asal dan rencana bertemu penjual membuka tindak lanjut pada sumber yang belum terbukti selesai.',
 'Menemui penjual menjadikan foto bersih sekadar pencitraan, sehingga pemilahan tidak lagi mendukung tujuan puisi.'
 ],evidence:[
 'Jaring bukan untuk ikan tetapi menjerat plastik; asal yang terbaca dicatat. Hubungan alat dan catatan mengalihkan perhatian dari hasil tangkap ke pengenalan masalah sampah.',
 'Penimbangan mengukur karung yang sudah dikumpulkan, bukan laju masuknya plastik baru. Rencana menemui penjual besok menunjukkan sumber masih menjadi pekerjaan lanjutan.',
 'Foto dibuat setelah karung ditimbang, sehingga ada kerja terukur di balik tampilan bersih. Pencatatan asal menghubungkan hasil hari ini dengan pertemuan esok, tanpa mengklaim sumber sudah berhenti.',
 'Pertemuan esok mengikuti pemilahan dan catatan asal; tahap lanjut itu menggunakan hasil kerja hari ini. Tidak ada bukti bahwa foto dibuat untuk menipu atau pemilahan kehilangan nilai.'
 ],hots:'C4 setelah opsi A tidak lagi menjadi salinan bukan menangkap ikan: menafsirkan alih fungsi alat bersama pencatatan dan membedakan ukuran hasil pembersihan dari bukti pencegahan.',issue:'Pertemuan dengan penjual masih rencana; tidak menyatakan mereka terbukti penyebab tunggal atau sudah mengubah kemasan.'
});
edit(24,{
 options:[
 'Biola mahal yang masih menghasilkan nada sumbang cukup membantah jaminan otomatis, tetapi belum menentukan besarnya pengaruh kualitas alat.',
 'Menandai tekanan jari setelah mendengar rekaman memberi dasar mencoba koreksi teknik sebelum mengeluarkan biaya tambahan.',
 'Mengulang perlahan lebih dapat dipertanggungjawabkan sebagai langkah awal daripada langsung mengganti senar, karena ada masalah cara bermain yang telah dikenali.',
 'Guru yang tidak menyalahkan kayu telah menyingkirkan kemungkinan masalah pada senar, sehingga pembelian senar dapat dinyatakan tidak diperlukan.'
 ],evidence:[
 'Harga mahal dan nada ketiga sumbang terjadi pada alat yang sama, cukup menjadi contoh tandingan bagi otomatis baik. Tidak ada perbandingan beberapa kualitas alat untuk mengukur pengaruhnya.',
 'Guru meminta rekaman, lalu aku menandai tekanan jari terlalu keras. Urutan bukti dan diagnosis itu mendasari percobaan perbaikan, bukan belanja tanpa memeriksa cara bermain.',
 'Aku mengulang perlahan sebelum membeli senar lagi setelah tekanan jari ditemukan. Ini prioritas langkah awal berdasarkan masalah yang teramati, bukan jaminan bahwa senar sama sekali tidak bermasalah.',
 'Kayu bukan senar. Tidak menyalahkan kayu dan menemukan tekanan jari tidak sama dengan menguji semua komponen senar; menunda pembelian belum menetapkan bahwa senar tak perlu diganti.'
 ],hots:'C5: menilai daya bantah contoh tunggal dan prioritas tindakan berdasarkan diagnosis terbatas; pengecoh memindahkan kesimpulan tentang kayu ke senar sehingga harus diuji secara isi.',issue:'Koreksi teknik merupakan langkah awal beralasan, bukan diagnosis lengkap kondisi seluruh alat.'
});
edit(25,{
 options:[
 'Membuka pendaftaran daring untuk semua lalu menyatakan layanan inklusif berdasarkan jumlah kunjungan halaman, tanpa menguji formulir dengan peserta yang memakai teknologi bantu.',
 'Menguji formulir dengan pengguna pembaca layar, memperbaiki tombol yang tidak terbaca, lalu memeriksa kembali apakah pendaftaran dapat diselesaikan.',
 'Memindahkan loket ke ruang lebih besar tetapi menilai akses hanya dari lebar ruang, tanpa memeriksa jalur menuju loket.',
 'Menelusuri jalur masuk dan ruang bergerak bersama pengguna, mengatasi hambatan yang ditemukan, lalu mencoba kembali sebelum menyatakan fasilitas siap dipakai.'
 ],evidence:[
 'Pintu ruang baca sudah terbuka tetapi undakan masih menghentikan kursi roda Dini. Jumlah kunjungan seperti keterbukaan pintu belum menunjukkan formulir bisa diselesaikan oleh calon pengguna.',
 'Papan landai diuji kuat dan rak dipindah agar perjalanan Dini dapat berlangsung. Uji pembaca layar, perbaikan tombol, dan uji ulang mempertahankan hubungan hambatan spesifik dengan penggunaan nyata.',
 'Puisi menangani baik undakan maupun lorong. Ruang loket yang lebar saja mengabaikan rantai akses menuju ruang, seperti rak dipindah tanpa mengatasi anak tangga.',
 'Dini terhenti sebelum masuk; papan dan perpindahan rak menangani jalur serta ruang gerak. Menelusuri, memperbaiki, dan mencoba kembali lebih kuat daripada pemeriksaan tanpa tindak lanjut.'
 ],hots:'C4: transfer menuntut pemetaan rantai akses, pengujian pengguna, dan penanganan hambatan; opsi D diperjelas agar bukan sekadar memeriksa tanpa memastikan hambatan teratasi.',issue:'Klaim akses harus dibatasi pada pengguna dan fungsi yang diuji; contoh tidak membuktikan seluruh kebutuhan akses sudah tercakup.'
});
edit(26,{
 options:[
 'Membentangkan potongan mengubah dasar pembicaraan dari tuduhan kepada orang menjadi pemeriksaan perbedaan rancangan yang bisa dibandingkan.',
 'Pola berbeda sejak awal menunjukkan perlunya koordinasi ukuran, sehingga pencarian pemilik gunting saja tidak cukup menjelaskan kegagalan kerja bersama.',
 'Contoh yang diletakkan di meja bersama memungkinkan kesepakatan ukuran menjadi acuan terbuka, bukan hanya ingatan masing-masing anggota.',
 'Kesepakatan ukuran membuktikan perbedaan pola merupakan satu-satunya penyebab kain robek dan kesalahan pemotongan tidak perlu ditelusuri lagi.'
 ],evidence:[
 'Saling menunjuk gunting digantikan dengan membentangkan sisa potongan; dari bahan itulah pola berbeda terlihat. Jadi dasar diagnosis berubah dari tuduhan ke bukti material.',
 'Ternyata pola berbeda sejak awal mengungkap ketidakselarasan rencana yang direspons dengan kesepakatan ukuran. Pemilik gunting tidak menyelesaikan beda rancangan tersebut.',
 'Satu contoh sengaja disisakan di meja bersama setelah ukuran disepakati. Lokasinya dan fungsi contoh memungkinkan anggota membandingkan pekerjaan dengan acuan yang sama.',
 'Teks menemukan perbedaan pola tetapi tidak merekonstruksi seluruh penyebab robek. Solusi koordinasi tidak membuktikan gunting atau pelaksanaan pemotongan bebas dari masalah.'
 ],hots:'C4: menghubungkan perubahan jenis bukti, diagnosis koordinasi, dan fungsi acuan, serta membedakan temuan penyebab relevan dari kepastian sebab tunggal.',issue:'Pola berbeda menjelaskan masalah koordinasi, tidak otomatis membebaskan tanggung jawab pelaksanaan.'
});
edit(27,{
 stimulus:'Puisi asli: Bayang Menara\nMenara kota membentangkan bayang panjang,\norang memotretnya sebagai tanda kemajuan.\nDi gang belakang, ibu mengantre air bersih.\nKubawa foto menara ke rapat anggaran,\ndi sebelahnya kubentangkan peta gang\ndan daftar keran yang tak mengalir.',
 options:[
 'Foto dan daftar keran memakai ukuran berbeda: kemegahan terlihat, tetapi kemajuan juga perlu diuji dari terpenuhinya layanan dasar.',
 'Membawa foto menara bersama peta gang mengarahkan kritik pada perluasan hal yang dibahas dalam anggaran, bukan penghilangan semua pembangunan yang sudah tampak.',
 'Daftar keran membuktikan biaya menara telah diambil dari anggaran air, sehingga sebab kekurangan air sudah dapat ditetapkan.',
 'Foto yang tetap dibawa berarti kebutuhan air cukup diperlakukan sebagai pelengkap citra kota, bukan persoalan tersendiri.'
 ],evidence:[
 'Menara difoto sebagai tanda kemajuan, tetapi ibu masih mengantre dan keran tak mengalir didaftar. Kontras indikator citra dan layanan mendukung ukuran kemajuan yang lebih luas.',
 'Aku membawa baik foto maupun peta dan daftar ke rapat anggaran, tidak membuang foto. Penempatan bersama membuka pengakuan pembangunan sekaligus kebutuhan gang dalam pembahasan.',
 'Tidak ada data sumber dana menara atau pemindahan anggaran. Ketimpangan hasil layanan tidak dengan sendirinya membuktikan mekanisme pembiayaan sebagai sebab.',
 'Peta dan daftar keran memberi rincian masalah air ke forum anggaran, bukan dekorasi foto. Kehadiran foto tidak menurunkan kebutuhan air menjadi pelengkap citra.'
 ],hots:'C4 setelah penutup satu-satunya ukuran dihapus: mengintegrasikan dua perangkat representasi dalam forum anggaran; kategori salah menguji atribusi sebab dan pembacaan dekoratif, bukan negasi literal.',issue:'Kritik ketimpangan indikator tidak membuktikan menara menyebabkan kekurangan air atau harus diruntuhkan.'
});
edit(28,{
 stimulus:'Puisi asli: Sepatu Warisan\nSepatu kakak seperti kapal yang pernah jauh,\nsolnya aus, talinya masih kuat.\nTukang menambal bagian bawahnya;\ndi halaman kucoba berbelok dan berhenti.\nKeesokan pagi sepatu itu kubawa ke sekolah,\npada hujan pertama kuperiksa lagi pijakannya.',
 options:[
 'Pemakaian sepatu didasarkan pada kondisi bagian-bagiannya, perbaikan, dan uji yang dapat diperbarui saat keadaan berubah.',
 'Kias kapal menjadi dasar utama kelayakan karena pengalaman pemakai terdahulu cukup menggantikan pengujian pijakan sekarang.',
 'Tali yang masih kuat membenarkan pemakaian tanpa penambalan, sebab kondisi satu bagian mewakili ketahanan seluruh sepatu.',
 'Pemeriksaan saat hujan membatalkan alasan memakai sepatu sebelumnya, karena keputusan yang beralasan tidak memerlukan pengujian ulang.'
 ],evidence:[
 'Sol aus dibedakan dari tali kuat, lalu ada penambalan, uji berbelok-berhenti, dan pemeriksaan saat hujan. Rangkaian itu mendukung keputusan bersyarat yang menyesuaikan keadaan.',
 'Seperti kapal melukiskan riwayat pemakaian, tetapi aku tetap menambal dan menguji pijakan. Riwayat itu tidak diperlakukan sebagai pengganti uji sekarang.',
 'Sol aus justru ditambal walaupun tali kuat. Dua bagian dengan kondisi berbeda membantah anggapan satu bagian cukup mewakili seluruh kelayakan.',
 'Hujan membawa kondisi pijakan baru. Pemeriksaan ulang memperbarui dasar keputusan, bukan membuktikan uji di halaman sebelumnya tidak beralasan.'
 ],hots:'C4 setelah penguatan stimulus dan kategori: menganalisis keputusan bersyarat melalui perbedaan komponen dan perubahan kondisi; menolak penyamaan pengalaman, kondisi sebagian, dan kebutuhan uji ulang.',issue:'Puisi tidak mengutamakan lama atau baru; yang dinilai kelayakan dalam kondisi pemakaian tertentu.'
});
edit(29,{
 options:[
 'Perbedaan kelancaran dari dua jarak membuat dugaan malas perlu ditinjau, meskipun belum cukup untuk memastikan penyebab medis tertentu.',
 'Mengubah tempat duduk dapat dibenarkan sebagai respons terhadap hambatan yang teramati tanpa menunggu diagnosis akhir.',
 'Ajakan pemeriksaan tetap relevan setelah Edo membaca lancar dari dekat, karena kemampuan pada jarak dekat belum menjelaskan seluruh penyebab kesulitan dari belakang.',
 'Karena Edo lancar dari dekat, pemindahan tempat duduk dapat dianggap sudah membuktikan bahwa pemeriksaan penglihatan tidak diperlukan.'
 ],evidence:[
 'Huruf kabur dari belakang tetapi Edo lancar dari dekat. Perbandingan ini memberi alternatif terhadap kemalasan, sementara ajakan pemeriksaan menandai penyebab yang belum dipastikan.',
 'Hambatan terkait jarak sudah terlihat dari percobaan membaca. Mengubah posisi menanggapi hambatan itu secara praktis; teks tetap mengajak orang tua memeriksa penglihatan.',
 'Lancar pada satu jarak tidak menjelaskan mengapa jarak jauh kabur. Tindak lanjut pemeriksaan dalam penutup tepat sebagai pencarian penjelasan, bukan pengulangan tes yang pasti sia-sia.',
 'Pemindahan tempat duduk bukan hasil diagnosis dan teks justru melanjutkannya dengan ajakan pemeriksaan. Bukti kelancaran dari dekat membatasi dugaan, bukan menghapus kebutuhan tindak lanjut.'
 ],hots:'C5: mengevaluasi dugaan, respons praktis, dan kebutuhan pemeriksaan sebagai tiga tingkat kepastian berbeda; tidak menerima label diagnosis hanya dari hasil satu perbandingan jarak.',issue:'Respons praktis dipertahankan, bukan sementara; jangka waktu perubahan tempat duduk memang tidak diberikan.'
});
edit(30,{
 options:[
 'Pemulihan yang ditampilkan menggabungkan kembalinya transaksi dengan penataan tindakan untuk menghadapi banjir berikutnya.',
 'Senyum dan pembeli pertama cukup menunjukkan pemulihan ekonomi telah mencapai keadaan sebelum banjir.',
 'Garis lumpur memperoleh fungsi lebih dari sisa kotoran ketika dihubungkan dengan penyusunan jalur evakuasi di tengah transaksi.',
 'Jalur evakuasi menunjukkan kegiatan perdagangan ditunda sampai ingatan tentang banjir dapat dilepaskan.'
 ],evidence:[
 'Harga ditulis ulang dan pembeli pertama menandai kegiatan ekonomi kembali; di sela transaksi jalur evakuasi disusun. Keduanya mendukung pemulihan kegiatan sekaligus kesiapsiagaan.',
 'Senyum dan satu pembeli menandai awal kegiatan, bukan data omzet, modal, atau pemulihan seluruh kerugian sebelum banjir. Skala keadaan ekonomi belum tersedia.',
 'Garis lumpur menyisakan jejak tinggi banjir, lalu pedagang menyusun jalur evakuasi. Hubungan ingatan konkret dan tindakan memberi jejak itu fungsi pembelajaran risiko.',
 'Jalur disusun di sela transaksi, jadi perdagangan sudah berlangsung, bukan ditunda. Penutup pulih bukan berarti lupa juga tidak mensyaratkan pelepasan ingatan.'
 ],hots:'C4: menghubungkan citra pasar bangun, jejak lumpur, dan tindakan di sela transaksi; kategori menilai kecukupan bukti ekonomi serta hubungan kegiatan dengan ingatan risiko.',issue:'Kegiatan kembali tidak sama dengan kerugian seluruhnya terganti atau kondisi ekonomi pra-banjir tercapai.'
});
edit(31,{
 stimulus:'Puisi asli: Dua Termometer\nTermometer di beranda berkata: udara sejuk.\nDi kamar seng, adik mengipas lehernya.\nPaman mengusulkan menambah selimut untuk semua,\nsebab angka beranda turun sejak hujan.\nAku membawa alat kedua ke kamar,\nmencatat panas di tempat adik tidur.\nDua angka kutaruh di samping denah rumah.',
 options:[
 'Pengukuran kamar harus menggantikan pengukuran beranda untuk seluruh rumah, karena adik merupakan penghuni yang mengalami ketidaknyamanan.',
 'Pengukuran kamar menguji apakah data beranda mewakili sasaran usul; denah membuat perbedaan lokasi relevan tanpa harus menuduh alat pertama rusak.',
 'Usul selimut cukup diuji dengan merata-ratakan dua angka, sebab rata-rata dengan sendirinya mewakili kebutuhan semua penghuni.',
 'Membawa alat kedua sudah membuktikan alat pertama tidak akurat, sehingga perbedaan lokasi tidak perlu diperhitungkan.'
 ],evidence:[
 'Kamar dan beranda mempunyai lokasi berbeda; satu kamar juga tidak mewakili seluruh rumah. Mengganti generalisasi beranda dengan generalisasi kamar mengulang masalah keterwakilan.',
 'Usul untuk semua bertumpu pada angka beranda, sedangkan sasaran yang kepanasan tidur di kamar seng. Pengukuran di kamar dan dua angka di denah menguji cakupan data menurut lokasi tanpa bukti kerusakan alat.',
 'Rata-rata dua ruang dapat menyembunyikan kamar panas dan beranda sejuk. Tidak ada data semua ruang atau kriteria kebutuhan selimut yang membuat rata-rata otomatis tepat.',
 'Alat kedua digunakan di tempat lain, bukan untuk membandingkan akurasi kedua alat pada kondisi sama. Perbedaan tempat tetap penjelasan relevan dan kerusakan belum terbukti.'
 ],hots:'C5 setelah larik kesimpulan langsung diganti denah: menilai keterwakilan dan agregasi data untuk kebijakan seragam, sambil memisahkan perbedaan lokasi dari kesalahan alat.',issue:'Dua pengukuran belum merupakan survei seluruh rumah atau kalibrasi antartermometer.'
});
edit(32,{
 stimulus:'Puisi asli: Nama pada Batu\nNama penyumbang diukir besar pada taman,\nnama penyiram tidak muat di batu.\nSaat kemarau, rumput tetap hijau\nkarena Sari datang membawa air tiap subuh.\nKusalin tulisan batu ke lembar riwayat taman,\nlalu kutambahkan daftar perawatan di bawahnya;\ndi papan baru keduanya dapat dibaca.',
 options:[
 'I lebih kuat karena daftar perawatan ditempatkan belakangan sebagai koreksi yang menggugurkan penghargaan penyumbang.',
 'Keduanya sama kuat karena penempatan pada satu papan menyatakan besar sumbangan tanah dan kerja harian setara.',
 'II lebih kuat karena riwayat penyumbang tetap disalin dan daftar perawatan ditambahkan; kritiknya menambah kerja yang semula tidak terlihat.',
 'II lebih kuat karena menjaga rumput saat kemarau membuktikan taman tidak memerlukan sumbangan awal untuk bertahan.'
 ],evidence:[
 'Tulisan batu disalin sebelum daftar ditambahkan dan keduanya dapat dibaca. Urutan tambahan bukan penghapusan atau pengguguran pengakuan penyumbang seperti tafsir I.',
 'Satu papan menyediakan ruang pengakuan bagi dua kontribusi, tetapi tidak mengukur luas tanah, tenaga, atau nilai keduanya. Penyamaan besar kontribusi melampaui tindakan pencatatan.',
 'Nama penyumbang tetap hadir melalui salinan tulisan batu, sedangkan daftar membuat kerja Sari dan perawatan terlihat. Dua tindakan bersama mendukung perluasan penghargaan dalam tafsir II.',
 'Rumput hijau karena perawatan menunjukkan keberlangsungan memerlukan kerja, bukan bahwa asal taman tak diperlukan. Memisahkan keduanya justru bertentangan dengan riwayat dan daftar yang sama-sama dipasang.'
 ],hots:'C5: mengadili tafsir eksklusif versus perluasan melalui tindakan menyalin dan menambah; pengecoh terakhir mendukung tafsir benar dengan alasan salah sehingga pemilihan harus menguji alasan, bukan nomor tafsir saja.',issue:'Pengakuan bersama tidak menetapkan nilai sumbangan sama atau meniadakan hubungan asal dan pemeliharaan taman.'
});
edit(33,{
 options:[
 'Jawaban yang disalin menjelaskan masalah asal nilai; menemui guru dan menginginkan angka tanpa pinjaman mengarahkan perubahan pada kejujuran, walau hasil pertemuan belum diketahui.',
 'Menutup pajangan membuktikan aku menolak kemampuan sendiri; keinginan angka berikutnya menunjukkan satu-satunya masalah ialah malu dilihat orang.',
 'Pantulan wajah setelah memuji diri menunjukkan rasa bangga masih dominan, sehingga pertemuan dengan guru tidak dapat menjadi tanda perubahan etis.',
 'Menemui guru memastikan nilai salinan telah dibatalkan; ikan tanpa pinjaman membuktikan capaian mandiri berikutnya sudah diperoleh.'
 ],evidence:[
 'Aku menyebut jawaban kusalin dari teman tanpa menyebut namanya, lalu menemui guru dan ingin angka berikutnya tanpa pinjaman. Rangkaian asal masalah, tindakan, dan keinginan membedakan arah etis dari rendah diri tentang kemampuan.',
 'Pajangan ditutup setelah pengakuan jawaban salinan; masalah yang diberikan ialah kejujuran sumber jawaban, bukan bukti bahwa aku tak mampu. Kata tanpa pinjaman menolak pemaknaan hanya malu dipandang.',
 'Pantulan berada sebelum lalu kututup pajangan dan menemui guru. Menggunakan kebanggaan awal untuk meniadakan perubahan mengabaikan perkembangan urutan narasi.',
 'Pertemuan dan keinginan adalah tindakan/arah ke depan, bukan laporan koreksi nilai atau hasil ujian baru. Tidak ada nilai dibatalkan atau prestasi mandiri yang telah terwujud dalam penutup.'
 ],hots:'C4: membedakan motif dan arah perubahan dengan urutan metafora pajangan, pengakuan sumber nilai, tindakan menemui guru, dan orientasi masa depan; membatasi niat dari hasil administratif.',issue:'Pemulihan kejujuran baru arah yang didukung; pembatalan nilai dan hasil capaian berikutnya belum dinyatakan.'
});
edit(34,{
 options:[
 'Menyandingkan wawancara dan arsip dalam pameran, tetapi membiarkan tanggal yang bertentangan tanpa catatan agar kedua sumber tetap dihormati.',
 'Memakai tanggal arsip untuk seluruh cerita dan membuang keterangan warga tentang lokasi setelah menemukan satu ingatan tanggal keliru.',
 'Merata-ratakan dua tanggal yang berbeda untuk memperoleh satu tanggal kompromi, lalu menyimpan kedua versi sebagai dokumentasi.',
 'Menguji selisih tanggal dengan bukti tambahan, mencatat bagian yang perlu dikoreksi, dan tetap memanfaatkan rincian lokasi yang terkonfirmasi dari kesaksian.'
 ],evidence:[
 'Dalam puisi satu tanggal bertentangan justru dicek ke buku tani. Menyandingkan tanpa catatan membiarkan persoalan pembuktian yang seharusnya ditangani, meski tampak menghormati dua sumber.',
 'Ingatan bergeser sepekan tetapi letak tanah becek cocok dengan peta; rincian dapat memiliki status berbeda dalam satu sumber. Kesalahan tanggal tidak membenarkan membuang keterangan lokasi.',
 'Pemeriksaan buku tani menetapkan koreksi berbukti, bukan kompromi hitungan. Tanggal rata-rata tidak memperoleh dukungan hanya karena berada di antara dua versi.',
 'Buku tani dipakai memeriksa selisih spesifik, lalu informasi tanah yang cocok tetap diakui. Rancangan ini mempertahankan dua tepi sekaligus standar verifikasi per klaim.'
 ],hots:'C5: mengevaluasi rancangan integrasi sumber dengan membedakan penghormatan simbolis, penolakan sumber total, kompromi tanpa bukti, dan verifikasi per rincian.',issue:'Kedudukan dua sumber tidak berarti semua klaim sama benar; koreksi harus spesifik terhadap bukti.'
});
edit(35,{
 options:[
 'Karena bantuan kursi memberi bukti yang cukup untuk menerima keterangan foto tentang keramahan kota, meskipun akses bus belum dibahas.',
 'Karena memberi tempat duduk dan membantu naik tetap dilakukan, sedangkan surat menindaklanjuti hambatan yang tidak selesai oleh dua bantuan itu.',
 'Karena surat kepada pengelola mengubah makna bantuan sebelumnya menjadi tindakan yang tidak perlu diulangi setelah masalah dilaporkan.',
 'Karena yang dikritik hanya sudut pengambilan foto; bus bertangga tinggi tidak berhubungan dengan penilaian keramahan layanan.'
 ],evidence:[
 'Foto menangkap kursi tetapi meninggalkan kesulitan naik bus akibat tangga tinggi. Satu tindakan ramah tidak cukup membenarkan klaim keramahan kota secara utuh.',
 'Aku menggeser tas dan membantu tangan sebelum menulis kepada pengelola. Urutan itu mempertahankan bantuan langsung sambil memperluas tanggung jawab ke hambatan akses yang tetap ada.',
 'Mengirim surat belum memperbaiki tangga atau menghilangkan kebutuhan bantuan orang tua. Tidak ada larik yang membatalkan nilai atau kebutuhan bantuan langsung setelah laporan.',
 'Di luar gambar tangga bus masih menghambat, dan surat dialamatkan kepada pengelola. Jadi bingkai foto dikritik karena menyembunyikan persoalan layanan, bukan karena komposisi visual semata.'
 ],hots:'C5: menilai kecukupan bingkai representasi dan dikotomi bantuan pribadi-sistem; siswa harus menguji apa yang diselesaikan tiap tindakan dan apa yang masih tersisa.',issue:'Surat adalah tindak lanjut, belum bukti bahwa bus berubah atau bantuan personal tidak dibutuhkan lagi.'
});
edit(36,{
 options:[
 'A lebih berhasil untuk tujuan ketahanan kebun karena kerimbunan awal memberi bukti yang lebih langsung daripada panen kecil B saat kemarau.',
 'B lebih berhasil secara keseluruhan karena panen tiap pekan sudah cukup membuktikan total hasil per luas petaknya lebih tinggi daripada A.',
 'A memberi bukti kerimbunan awal dan B memberi bukti hasil yang berlanjut; keberhasilan perlu dinyatakan menurut indikator dan waktu tanpa menganggap data produktivitas lengkap tersedia.',
 'A dan B menunjukkan metode tanam yang setara karena hujan pertama sama-sama memungkinkan tanaman tumbuh; rusaknya selang tidak relevan untuk ulasan keberhasilan.'
 ],evidence:[
 'Kerimbunan A terlihat sebelum kemarau, kemudian selang rusak dan kebun ditinggalkan. Untuk ketahanan, perkembangan setelah foto lebih relevan daripada tampilan awal saja.',
 'Panen B tiap pekan memberi kesinambungan, tetapi tidak ada berat total panen, lama pembandingan yang sama, atau luas terukur. Produktivitas per luas belum dapat dihitung.',
 'Puisi membedakan foto sebelum kemarau dari panen saat kemarau serta menyebut gangguan perawatan A. Ulasan ini mengakui dua bukti pada indikator berbeda dan membatasi klaim angka hasil.',
 'Rusaknya selang dan kebun ditinggalkan justru memengaruhi keberlanjutan. Kesamaan tumbuh pada awal hujan tidak menjadikan pola perawatan atau hasil kedua kebun setara.'
 ],hots:'C5: mengevaluasi indikator, waktu observasi, keberlanjutan perawatan, dan kecukupan data per luas; tidak cukup memilih kebun yang berkesan positif.',issue:'B mendukung keberlangsungan hasil, bukan kepastian total produktivitas lebih tinggi atau hukum jumlah benih terbaik.'
});
edit(37,{
 options:[
 'Mencantumkan Mei sebagai informasi yang tercatat, menyertakan foto Juni beserta keterbatasannya, dan menandai tanggal penyelesaian sebagai belum terverifikasi.',
 'Memeriksa apakah arsip, foto, dan ingatan kakek menunjuk tahap pembangunan yang sama, lalu mencari berita serta bukti bahan sebelum menetapkan tanggal.',
 'Mengganti Mei dengan Juni karena foto merupakan bukti visual, sambil menyimpan catatan Mei hanya dalam arsip internal.',
 'Mencatat peresmian setelah panen sebagai tanggal selesai fisik, sebab ingatan peristiwa lebih rinci daripada bulan yang tertulis di buku.'
 ],evidence:[
 'Mei tercatat dipertahankan tetapi penyelesaian perlu diperiksa ditulis terang. Foto papan sementara pada Juni memperlihatkan ketidakselarasan, tidak otomatis menetapkan tanggal selesai baru.',
 'Arsip mengatakan selesai, foto memperlihatkan papan sementara, dan kakek mengingat peresmian. Memeriksa kesamaan tahap adalah hipotesis yang relevan sebelum menilai kontradiksi, sejalan pencarian berita dan kuitansi.',
 'Bukti visual menunjukkan keadaan pada saat foto, bukan saat pekerjaan akhirnya selesai. Mengganti tanggal dan menyembunyikan Mei memberi kepastian editorial yang tidak didukung.',
 'Peresmian tidak harus sama dengan selesai fisik, dan setelah panen tidak memberi tanggal kalender pasti. Kerincian peristiwa tidak otomatis menjadikan ingatan tanggal lebih akurat daripada buku.'
 ],hots:'C5: menilai transparansi ketidakpastian dan kesepadanan objek bukti sebelum memilih tanggal; mempertahankan kemungkinan beda tahap sebagai pertanyaan, bukan jawaban yang sudah terbukti.',issue:'Belum ada tanggal selesai final yang dapat ditetapkan; foto dan kuitansi pun harus diperiksa konteks tahap pekerjaannya.'
});
edit(38,{
 stimulus:'Puisi asli: Mahkota di Lapangan\nKapten diberi mahkota dari sorak,\nlalu ia mengira lapangan milik suaranya.\nDua umpan baik terlewat karena perintahnya sendiri.\nSaat jeda, ia meminta rekaman diputar,\nmengakui keputusan yang menutup ruang teman.\nBabak kedua: daftar tugas tetap di tangannya,\nsebelum peluit ia meminta isyarat dari kedua sayap;\nmahkota dari sorak tertinggal di bangku.',
 options:[
 'Mahkota yang ditinggal dan daftar tugas yang tetap dibawa membedakan pelepasan pemujaan dari pengabaian fungsi kapten.',
 'Rekaman, pengakuan dua peluang terlewat, dan permintaan isyarat dari sayap memberi dasar bahwa perubahan menyentuh proses mengambil keputusan.',
 'Meminta isyarat sebelum peluit mengoreksi anggapan lapangan milik satu suara tanpa menghapus pengaturan tugas oleh kapten.',
 'Dua umpan yang terlewat cukup membuktikan bahwa pembagian tugas kapten pada babak kedua tidak lagi layak dipertahankan.'
 ],evidence:[
 'Mahkota berasal dari sorak, bukan jabatan formal, sedangkan daftar tugas tetap di tangannya pada babak kedua. Perbedaan benda dan tindakan menunjukkan pengakuan sosial dilepas tanpa meninggalkan fungsi.',
 'Rekaman digunakan menghadapi dua umpan yang terlewat dan ia mengakui keputusan yang menutup ruang. Meminta isyarat sayap menambahkan perubahan prosedur, sehingga bukan hanya simbol mahkota dipindah.',
 'Awalnya lapangan dianggap milik suaranya; kemudian ia meminta informasi dari kedua sayap tetapi daftar tugas masih dipegang. Dua bukti ini mendukung kepemimpinan yang lebih terbuka, bukan pengunduran diri.',
 'Dua peluang terlewat membuktikan keputusan tertentu perlu dikoreksi. Teks tidak memperlihatkan pembagian tugas babak kedua gagal, dan justru menampilkan prosedur baru yang mempertimbangkan isyarat rekan.'
 ],hots:'C5 setelah penguatan tindakan babak kedua: menilai kesesuaian simbol dengan perubahan prosedur yang nyata dan kelanjutan fungsi, serta menguji cukup-tidaknya kesalahan lama untuk putusan tentang kelayakan baru.',issue:'Perbaikan proses mulai tampak, tetapi hasil pertandingan atau keberhasilan seluruh keputusan babak kedua belum diberikan.'
});
edit(39,{
 stimulus:'Puisi asli: Sunyi Dua Rumah\nRumah pertama: televisi dipadamkan,\nsemua duduk mendengar anak bercerita.\nSunyi menjadi mangkuk yang menampung suaranya.\nRumah kedua: pertanyaan anak dibiarkan di meja,\norang dewasa berpaling pada layar masing-masing.\nSunyi menjadi pintu tanpa gagang.',
 options:[
 'Sunyi bernilai berbeda dalam dua rumah karena respons terhadap anak berbeda; ketiadaan keramaian saja tidak menentukan keterbukaan hubungan.',
 'Mangkuk dan pintu tanpa gagang memberi arah berlawanan pada suara anak: diterima untuk ditampung atau tidak mendapat jalan tanggapan.',
 'Karena pintu tanpa gagang melukiskan penutupan, puisi menunjukkan anak rumah kedua telah memilih berhenti ingin berbicara.',
 'Televisi yang dipadamkan cukup menjadi sebab tunggal keterbukaan rumah pertama; tindakan mendengar tidak menambahkan penjelasan yang diperlukan.'
 ],evidence:[
 'Semua mendengar cerita di rumah pertama, sedangkan pertanyaan dibiarkan saat orang dewasa berpaling di rumah kedua. Perbedaan respons itu membuat kata sunyi yang sama memiliki fungsi relasional berbeda.',
 'Mangkuk menampung suaranya berpadanan dengan mendengar cerita; pintu tanpa gagang mengikuti pertanyaan yang diabaikan. Dua metafora memberi arah menerima dan menghalangi komunikasi.',
 'Anak rumah kedua justru sudah mengajukan pertanyaan yang dibiarkan. Penutupan berasal dari respons orang dewasa dalam adegan, bukan bukti pilihan anak untuk tidak ingin bicara lagi.',
 'Televisi dipadamkan bersamaan dengan semua duduk mendengar. Puisi tidak mengisolasi penyebab tunggal; tindakan aktif mendengar merupakan bukti langsung keterbukaan yang tidak dapat dihapus dari penjelasan.'
 ],hots:'C4 setelah larik ringkasan hanya satu jalan masuk dihapus: membandingkan nilai simbol melalui dua adegan dan menolak pemindahan pelaku penutupan serta sebab tunggal dari tindakan pada layar.',issue:'Adegan bukan pengukuran desibel, diagnosis keadaan anak, atau larangan universal penggunaan layar.'
});
edit(40,{
 options:[
 'Rumah yang kering belum cukup menjadi ukuran keberhasilan jika kemungkinan dampak pada kebun hilir belum ikut dinilai.',
 'Jejak pada peta sudah cukup memilih pembongkaran segera sebagai tindakan teknis, meski belum diperiksa bagaimana aliran berubah.',
 'Pemeriksaan bersama dapat dibenarkan sebagai tahap pengambilan keputusan karena ada bukti dampak, tetapi pilihan tindakan teknis belum ditetapkan.',
 'Keinginan agar selamat di sini tidak dibayar tenggelam di sana menuntut penilaian perlindungan dari lebih dari satu pihak, bukan hanya pemilik rumah.'
 ],evidence:[
 'Sorak rumah kering diikuti kebun hilir terkena belokan air. Kontras manfaat dan dampak mengharuskan penilaian melampaui keberhasilan warga sendiri.',
 'Puisi secara tegas tidak langsung membongkar dan meminta pemeriksaan aliran bersama. Peta serta jejak memberi alasan menyelidiki, tetapi belum memilih pembongkaran sebagai solusi tepat.',
 'Petani menunjukkan jejak pada peta, lalu warga meminta pemeriksaan. Urutan bukti-awal dan pemeriksaan mendukung kehati-hatian sebelum menentukan rancangan atau pembongkaran.',
 'Selamat di sini dibandingkan dengan tenggelam di sana mengaitkan rumah dan kebun; tujuan penutup tidak puas pada satu pihak aman dengan pihak lain menanggung kerugian.'
 ],hots:'C5: mengevaluasi keberhasilan lintas pihak dan ambang bukti untuk tindakan teknis; pengecoh kini membahas tanggul yang sama, bukan klaim mudah ditolak tentang semua tanggul.',issue:'Hubungan dampak patut diperiksa; tidak ada kajian teknis yang menetapkan solusi final atau hukum tentang setiap tanggul.'
});
assert.equal(notes.length,40);
// Sepuluh mudah tetap byte-semantik identik dengan sumber; ulasan baru berada di reviews.
const substantiveFields = new Set(['stimulus','pertanyaan','options','kunci','categories','clue','pembahasan']);
const reviews=questions.map((q,i)=>{
 const changes=Object.keys(original[i]).filter(k=>JSON.stringify(original[i][k])!==JSON.stringify(q[k])).map(field=>({
  field,before:original[i][field],after:q[field],
  reason: substantiveFields.has(field) ? ({options:'Mengganti pengecoh yang dapat ditolak dari keanehan/kemutlakan dengan tafsir dekat yang harus diuji pada bukti; memperjelas batas jawaban benar.',stimulus:'Mengurangi kesimpulan yang diberikan langsung atau menambah tindakan konkret agar analisis hubungan tidak berhenti pada parafrasa.',pertanyaan:'Memusatkan tuntutan pada hubungan bukti dan perbandingan tafsir, bukan pencocokan larik.',clue:'Mengurangi petunjuk jawaban langsung; tetap memberi strategi memeriksa hubungan bukti.',pembahasan:'Menyinkronkan alasan jawaban dan batas inferensi dengan isi revisi.'}[field] || notes[i].issue)+' '+notes[i].issue : 'Catatan analisis/editorial diselaraskan dengan telaah individual baru; bukan perubahan isi soal yang dihitung sebagai HOTS.',
  kind:substantiveFields.has(field)?'substantive':'metadata'
 }));
 return {source_index:321+i,telaah_hots:notes[i].hots,ulasan_opsi:q.options.map((opsi,j)=>({opsi,putusan:q.question_type==='PGK_KATEGORI'?q.kunci[letters[j]]:String(q.kunci).split(',').includes(letters[j])?'Benar':'Salah',bukti:notes[i].evidence[j]})),decision:changes.some(c=>c.kind==='substantive')?'REVISI_SUBSTANTIF: '+notes[i].issue:'PERTAHANKAN: '+notes[i].issue,changes};
});
const stats={questions:40,options:160,reviews:40,hots_editorial:30,non_hots_mudah:10,soal_berubah_substantif:reviews.filter(r=>r.changes.some(c=>c.kind==='substantive')).length,soal_berubah_metadata:reviews.filter(r=>r.changes.some(c=>c.kind==='metadata')).length,soal_hanya_metadata:reviews.filter(r=>r.changes.length&&r.changes.every(c=>c.kind==='metadata')).length,field_substantive:reviews.flatMap(r=>r.changes).filter(c=>c.kind==='substantive').length,field_metadata:reviews.flatMap(r=>r.changes).filter(c=>c.kind==='metadata').length,opsi_berubah:questions.reduce((n,q,i)=>n+q.options.filter((o,j)=>o!==original[i].options[j]).length,0),kunci_berubah:questions.filter((q,i)=>JSON.stringify(q.kunci)!==JSON.stringify(original[i].kunci)).length};
const result={questions,reviews,limitations:{cakupan:'Posisi 41–80 group3; source_index global 321–360. Pembacaan editorial baru 40 soal/160 opsi; penilaian HOTS tidak diambil otomatis dari label/audit terdahulu.',sumber_dibaca:['TKA_TryOn/AGENTS.md','TKA_TryOn/docs/materi-topik.csv baris 53–55, khusus baris 54','group3.json posisi 41–80','audit3-puisi.json seluruhnya','audit3.json ringkasan, skema, revisi integrator dan audit individual posisi 41–80','part3-puisi.json seluruhnya','references3-puisi.json seluruhnya'],temuan_audit_lama:'Audit lama mengakui pengecoh absolut mudah ditolak tetapi tetap meluluskan 30 HOTS. Audit baru memperkuat semua 30 soal menengah/sulit; sepuluh C2 dipertahankan. Perbaikan keran pada posisi 62 dan respons praktis pada posisi 69 sudah ada di group3 dan tidak dihitung ulang.',batas_validitas:['Penilaian editorial berbantuan model, bukan audit pakar manusia independen.','HOTS ditentukan dari kebutuhan menghubungkan/menguji bukti dalam isi final; validasi program hanya menjamin struktur dan konsistensi pencatatan, bukan membuktikan kualitas psikometrik.','Kesulitan MUDAH/SEDANG/SULIT belum dikalibrasi dengan respons siswa; perlu uji daya beda, keterbacaan, dan fungsi pengecoh.','Tidak melakukan penelusuran internet baru; references3-puisi merupakan riwayat akses terdahulu, bukan verifikasi baru atas sumber daring atau bukti orisinalitas global.','Tidak mengubah workbook atau mengintegrasikan keluaran ke input.'],klasifikasi_perubahan:{substantive:[...substantiveFields],metadata:['cognitive_level','bukti_hots','option_review','telaah_hots','estimate_minutes','difficulty','theme','topic','question_type'],aturan:'Hitungan field memakai beda nilai JSON terhadap group3 asli, satu field array dihitung satu perubahan field; jumlah opsi berubah dihitung terpisah. Pembahasan dan clue dihitung substantif secara konservatif karena dapat memengaruhi pemahaman/dukungan jawaban. Catatan option_review dan label bukan peningkatan HOTS substantif.'},validation:stats,integritas:{algoritme:'SHA-256',berkas_dilindungi:protectedFiles.length,hash_group3:beforeHashes[path.join(dir,'group3.json')],hash_workbook:beforeHashes[path.resolve(dir,'../../bank-soal-tka-20261130.xlsx')],input_tidak_berubah:true}}};
function validate(x){
 assert.deepEqual(Object.keys(x).sort(),['limitations','questions','reviews']);
 assert.equal(x.questions.length,40); assert.equal(x.reviews.length,40);
 const fields=Object.keys(original[0]).sort();
 for(let i=0;i<40;i++){
  const q=x.questions[i],r=x.reviews[i];
  assert.deepEqual(Object.keys(q).sort(),fields);assert.equal(fields.length,16);
  assert.equal(q.topic,'Bahasa kias dan puisi');assert.equal(q.theme,'Menyimpulkan isi bacaan');
  assert.equal(r.source_index,321+i);assert.equal(q.options.length,4);assert.equal(new Set(q.options).size,4);assert.equal(r.ulasan_opsi.length,4);
  assert(q.clue.split(/\s+/).length<100);assert(q.estimate_minutes>0);
  if(i<10){assert.deepEqual(q,original[i]);assert.equal(q.cognitive_level,'C2');assert.equal(q.difficulty,'MUDAH');}
  else {assert(['C4','C5'].includes(q.cognitive_level));assert.equal(r.changes.some(c=>c.kind==='substantive'),true);assert.deepEqual(q.option_review,r.ulasan_opsi.map(o=>o.bukti));}
  if(q.question_type==='PG_TUNGGAL'){assert(/^[ABCD]$/.test(q.kunci));assert.deepEqual(q.categories,[]);}
  else if(q.question_type==='PGK_MA'){assert(/^[ABCD](,[ABCD]){1,2}$/.test(q.kunci));assert.equal(new Set(q.kunci.split(',')).size,q.kunci.split(',').length);assert.deepEqual(q.categories,[]);}
  else {assert.equal(q.question_type,'PGK_KATEGORI');assert.equal(q.categories.length,2);assert.deepEqual(Object.keys(q.kunci),letters);letters.forEach(l=>assert(q.categories.includes(q.kunci[l])));}
  r.ulasan_opsi.forEach((o,j)=>{assert.equal(o.opsi,q.options[j]);assert(o.bukti.length>60);const expected=q.question_type==='PGK_KATEGORI'?q.kunci[letters[j]]:q.kunci.split(',').includes(letters[j])?'Benar':'Salah';assert.equal(o.putusan,expected);});
  const actualDiff=fields.filter(k=>JSON.stringify(original[i][k])!==JSON.stringify(q[k]));assert.deepEqual(r.changes.map(c=>c.field).sort(),actualDiff.sort());
  r.changes.forEach(c=>{assert.deepEqual(c.before,original[i][c.field]);assert.deepEqual(c.after,q[c.field]);assert.notDeepEqual(c.before,c.after);assert.equal(c.kind,substantiveFields.has(c.field)?'substantive':'metadata');});
 }
 assert.equal(new Set(x.questions.map(q=>q.stimulus)).size,40);
 assert.equal(new Set(x.questions.map(q=>q.pertanyaan)).size,40);
 assert.equal(new Set(x.reviews.flatMap(r=>r.ulasan_opsi.map(o=>o.bukti))).size,160);
 assert.equal(stats.soal_berubah_substantif,30);
 for(const f of protectedFiles)assert.equal(hash(f),beforeHashes[f], 'Input berubah: '+f);
}
validate(result);
fs.writeFileSync(output,JSON.stringify(result,null,2)+'\n','utf8');
validate(JSON.parse(fs.readFileSync(output,'utf8')));
console.log(JSON.stringify({status:'LULUS',output:path.relative(process.cwd(),output),...stats,protected_files_unchanged:protectedFiles.length},null,2));
