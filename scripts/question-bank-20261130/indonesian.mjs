/**
 * Korpus orisinal Bahasa Indonesia SD/SMP. Tidak mengakses jaringan/database.
 * Kontrak publik mengikuti math.mjs; metadata diurus pemanggil.
 * Jalankan langsung dengan Node untuk audit 26 scope × 40 butir.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const topics = ['Informasi tersurat', 'Makna kata dan istilah', 'Membaca tabel dan diagram', 'Urutan dan langkah', 'Ide pokok dan simpulan', 'Tokoh dan perasaan', 'Amanat dan nilai', 'Sebab-akibat dan alur', 'Bahasa kias dan puisi', 'Fakta dan opini', 'Kesesuaian judul dan isi', 'Membandingkan teks', 'Menerapkan isi bacaan'];
const materials = ['Menemukan informasi', 'Menyimpulkan isi bacaan', 'Menilai dan menanggapi'];
// Tiap entri merupakan peristiwa berbeda, bukan penggantian nama atau angka.
// Judul | objek | masalah | tindakan | hasil | batas bukti | istilah | makna |
// makna pengecoh | larik 1 / larik 2 | tafsir | nilai | empat tahap kerja.
const corpus = [
  ['Jendela untuk Bibit','bibit cabai','daun bibit di sudut kelas tampak pucat','memindahkan sebagian pot ke dekat jendela','daun pada pot yang dipindah menjadi lebih hijau','pot yang tetap di sudut belum diperiksa','adaptasi','penyesuaian terhadap keadaan baru','pemindahan hak milik','Daun kecil mengetuk cahaya / Pagi membukakan pintunya','tumbuhan memerlukan cahaya untuk tumbuh','kepedulian terhadap makhluk hidup',['periksa warna daun','pilih tempat bercahaya','pindahkan pot dengan hati-hati','catat perubahan warna daun']],
  ['Suara dari Rak Bawah','buku cerita bergambar','anak kelas awal sulit menjangkau rak tinggi','menaruh buku bergambar pada rak bawah','anak kelas awal dapat mengambil buku tanpa bantuan','koleksi pada rak atas tidak ikut dinilai','akses','kemudahan untuk menjangkau atau menggunakan sesuatu','larangan memakai barang','Rak rendah merentangkan tangan / Cerita berjalan menemui pembaca','penataan buku dapat mendekatkan bacaan kepada anak','mempertimbangkan kebutuhan orang lain',['pilah buku bergambar','kosongkan rak bawah','susun buku dengan sampul terlihat','uji jangkauan bersama pembaca kecil']],
  ['Jalan Pulang Air','selokan halaman','air menggenang setelah daun menutup lubang selokan','mengangkat daun dengan penjepit dan menaruhnya di keranjang','genangan di dekat lubang berkurang','bagian selokan di luar halaman belum diamati','sumbatan','benda yang menghalangi aliran','tempat menyimpan persediaan','Air mengantre di pintu sempit / Daun pergi, jalan pun pulang','aliran air kembali lancar setelah penghalangnya disingkirkan','tanggung jawab terhadap lingkungan',['kenakan sarung tangan','angkat daun dengan penjepit','masukkan daun ke keranjang','amati aliran dari tempat aman']],
  ['Peta bagi Tamu','petunjuk ruang pamer','tamu berulang kali bertanya letak ruang kerajinan','memasang peta sederhana di pintu masuk','tamu yang membaca peta menemukan ruang kerajinan sendiri','tamu yang tidak membaca peta belum diwawancarai','orientasi','pengenalan arah atau keadaan tempat','penutupan tempat untuk umum','Panah kecil menuntun langkah / Lorong asing menjadi ramah','petunjuk arah membantu orang mengenali tempat baru','membantu tanpa merendahkan',['gambar denah lorong','tandai ruang kerajinan','pasang denah di pintu masuk','minta tamu mencoba petunjuk']],
  ['Kantong untuk Pasar','kantong belanja kain','kantong plastik menumpuk setelah kegiatan pasar kelas','menyediakan peminjaman kantong kain dengan kartu pengembalian','sebagian pembeli mengembalikan kantong kain untuk dipakai lagi','jumlah sampah plastik sesudah kegiatan belum ditimbang','guna ulang','pemakaian kembali barang yang masih layak','penghancuran barang menjadi bahan baru','Kantong pulang membawa janji / Esok ia berjalan lagi','barang yang dirawat dapat digunakan berulang kali','hemat dan bertanggung jawab',['periksa jahitan kantong','catat peminjam pada kartu','serahkan kantong yang layak','periksa kantong saat dikembalikan']],
  ['Jeda di Lapangan','tempat istirahat olahraga','beberapa peserta kelelahan saat latihan di siang hari','memindahkan waktu istirahat ke tempat teduh dan menyediakan air minum','peserta yang beristirahat dapat melanjutkan latihan ringan','catatan ini bukan pemeriksaan kesehatan seluruh peserta','hidrasi','pemenuhan kebutuhan cairan tubuh','penambahan kecepatan gerak','Di bawah pohon napas berlabuh / Peluit menunggu tubuh pulih','istirahat memberi kesempatan tubuh memulihkan tenaga','menjaga kesehatan diri',['hentikan latihan saat lelah','berjalan ke tempat teduh','minum air secukupnya','lanjutkan latihan ringan bila sudah nyaman']],
  ['Huruf yang Terlihat','label tanaman','tulisan pada label tanaman memudar setelah hujan','menulis ulang label dengan tinta tahan air','nama tanaman pada label baru terbaca setelah disiram','ketahanan label selama satu musim belum diuji','identifikasi','penentuan atau pengenalan identitas sesuatu','penghapusan seluruh ciri pembeda','Huruf menjaga nama daun / Hujan lewat tanpa mencurinya','label yang awet mempertahankan informasi tentang tanaman','ketelitian menyampaikan informasi',['cocokkan tanaman dengan catatan','tulis nama pada label baru','pasang label di sisi pot','siram sedikit untuk menguji tulisan']],
  ['Roti Terakhir','pembagian kudapan','jumlah roti utuh lebih sedikit daripada jumlah anggota kelompok','meminta persetujuan lalu membagi setiap roti menjadi bagian yang sama','semua anggota memperoleh bagian meskipun tidak mendapat roti utuh','ukuran roti sebelum dibagi dianggap sama','proporsional','sebanding dengan dasar pembagian yang digunakan','selalu lebih banyak bagi orang yang datang dulu','Roti mengecil di telapak / Lingkar pertemanan justru meluas','berbagi dapat memperkuat kebersamaan meski bagian menjadi kecil','keadilan dalam berbagi',['hitung anggota kelompok','minta persetujuan pembagian','potong roti menjadi bagian setara','bagikan sesuai kesepakatan']],
  ['Payung di Serambi','tempat penitipan payung','air dari payung basah membuat lantai serambi licin','menempatkan penampung air di bawah rak payung','lantai di sekitar rak tidak lagi terkena tetesan langsung','kondisi lantai di pintu lain belum dicatat','antisipasi','tindakan untuk menghadapi kemungkinan sebelum merugikan','penyesalan sesudah semua kegiatan berakhir','Payung menutup sayap hujan / Serambi menyimpan langkah aman','penanganan air dari payung membantu menjaga keamanan lantai','mencegah bahaya bagi sesama',['beri tanda lantai basah','letakkan penampung di bawah rak','pindahkan payung ke rak','keringkan lantai yang masih basah']],
  ['Benang yang Tidak Putus','latihan menenun','benang sering putus ketika ditarik terlalu kuat','mengendurkan tarikan dan mencoba tenunan pada bingkai kecil','benang pada percobaan berikutnya tidak putus','kekuatan jenis benang lain belum dibandingkan','tegangan','gaya tarik pada suatu benda','panjang benda setelah diwarnai','Benang menolak tangan tergesa / Sabar menenun jalan warna','ketekunan dan pengaturan tenaga membantu menyelesaikan pekerjaan','kesabaran dalam belajar',['pasang benang pada bingkai kecil','atur tarikan agar tidak berlebihan','silangkan benang perlahan','periksa sambungan sebelum melanjutkan']],
  ['Sinyal dari Kolam','pengamatan ikan','ikan sering berkumpul di permukaan ketika air kolam tampak keruh','melapor kepada penjaga kolam untuk pemeriksaan air','penjaga mengambil sampel sebelum menentukan perawatan','penyebab perilaku ikan belum dipastikan','sampel','sebagian bahan yang diambil untuk diperiksa','seluruh bahan yang harus dibuang','Kolam mengirim pesan sunyi / Sirip menulis tanya di air','perubahan perilaku ikan dapat menjadi tanda yang perlu diperiksa','berhati-hati sebelum mengambil kesimpulan',['amati ikan dari tepi aman','catat waktu dan keadaan air','laporkan kepada penjaga','tunggu hasil pemeriksaan sebelum bertindak']],
  ['Panggung Tanpa Sorak','latihan pembacaan cerita','pembaca cerita kehilangan suara saat latihan','mengganti latihan bersuara dengan penandaan jeda pada naskah','latihan penghayatan tetap berlangsung tanpa memaksa suara','penampilan akhir belum dilaksanakan','intonasi','perubahan tinggi rendah nada dalam tuturan','jumlah paragraf dalam tulisan','Suara beristirahat di kertas / Jeda tetap merawat cerita','persiapan bercerita dapat berlangsung meski suara perlu diistirahatkan','mencari cara belajar yang aman',['baca naskah dalam hati','tandai bagian yang perlu jeda','bayangkan perubahan nada','latih suara setelah pulih']],
  ['Kotak Saran Terbuka','usulan kegiatan kelas','usulan hanya datang dari murid yang berani berbicara','membuka kotak saran tertulis tanpa nama','muncul usulan dari murid yang biasanya diam','belum semua murid mengirim saran','partisipasi','keikutsertaan dalam suatu kegiatan','kewajiban memenangkan perlombaan','Kertas kecil membuka suara / Diam pun mendapat jendela','saluran tertulis dapat memberi ruang bagi orang yang enggan berbicara','menghargai beragam cara berpendapat',['sediakan kertas saran','tulis usulan tanpa nama','masukkan ke kotak','bahas usulan tanpa menebak penulis']],
  ['Jam untuk Kupu-Kupu','catatan kupu-kupu','pengamat menghitung kupu-kupu pada waktu yang berbeda-beda','menyamakan jam pengamatan dan lama pencatatan','catatan antarhari menjadi lebih mudah dibandingkan','cuaca setiap hari masih mungkin berbeda','konsisten','tetap menggunakan cara atau aturan yang sama','berubah secara acak setiap saat','Sayap datang membawa waktu / Catatan belajar menunggu jam yang sama','cara pengamatan yang teratur membantu perbandingan','jujur dalam mengumpulkan data',['tentukan jam pengamatan','siapkan lembar catatan','amati selama waktu yang disepakati','tulis hasil beserta keadaan cuaca']],
  ['Kabar yang Ditahan','pesan tentang libur sekolah','pesan libur beredar tanpa nama pengirim resmi','memeriksa pengumuman sekolah sebelum meneruskan pesan','pengumuman resmi menyatakan kegiatan tetap berlangsung','asal mula pesan berantai belum diketahui','verifikasi','pemeriksaan kebenaran informasi','penyebaran informasi secepat mungkin','Jempol berhenti di tepi kabar / Kebenaran belum selesai berlayar','pesan perlu diperiksa sebelum disebarkan','tanggung jawab dalam berbagi informasi',['baca isi pesan dengan cermat','cari pengumuman sekolah','cocokkan isi kedua sumber','sampaikan hasil pemeriksaan tanpa menyebar pesan palsu']],
  ['Bunyi di Ujung Lorong','bel penanda pergantian kegiatan','bel tidak terdengar oleh peserta di ruang belakang','menambah kartu penanda yang diangkat petugas di depan ruang','peserta di ruang belakang mengenali pergantian kegiatan melalui kartu','peserta yang tidak melihat kartu belum ditanyai','alternatif','pilihan lain yang dapat digunakan','satu-satunya aturan yang dilarang berubah','Saat bunyi kehilangan jalan / Warna mengantar waktu ke pintu','tanda visual dapat menggantikan fungsi bunyi yang tidak terjangkau','memperhatikan perbedaan kebutuhan',['sepakati arti warna kartu','tunjuk petugas penanda','angkat kartu saat pergantian','periksa pemahaman peserta']],
  ['Jejak di Tanah Lunak','jalur kebun sekolah','pengunjung menginjak bedeng karena batas jalan tidak jelas','menandai jalur dengan batu yang diletakkan di tepi','pengunjung berikutnya berjalan mengikuti jalur bertanda','kunjungan pada malam hari belum diamati','batas','pemisah antara dua wilayah atau bagian','pusat tempat semua orang berkumpul','Batu kecil menjaga tepian / Akar tidur tanpa diinjak','penanda jalan melindungi tanaman dari langkah pengunjung','menghormati ruang hidup makhluk lain',['tentukan jalur yang aman','letakkan batu di tepian','pastikan jalur cukup lebar','amati langkah pengunjung']],
  ['Air untuk Kuas','pencucian kuas lukis','air keran terus mengalir saat murid menggosok kuas','menyiapkan wadah bilas dan menutup keran selama menggosok','keran hanya dibuka saat wadah perlu diisi','volume penghematan air belum diukur','efisien','menggunakan sumber daya tanpa pemborosan','menghabiskan persediaan agar cepat selesai','Keran belajar menahan kata / Setetes air membawa guna','penggunaan air yang terkendali mengurangi pemborosan','hemat sumber daya',['isi wadah bilas secukupnya','tutup keran','bilas kuas di dalam wadah','ganti air hanya ketika diperlukan']],
  ['Alamat untuk Surat','surat balasan sahabat pena','surat kembali karena alamat penerima tidak lengkap','meminta penerima mengonfirmasi alamat sebelum mengirim ulang','surat kiriman ulang diterima oleh sahabat pena','lama pengiriman pada musim lain belum diketahui','konfirmasi','penegasan kembali untuk memastikan sesuatu','penggantian semua isi tanpa bertanya','Surat lelah mengetuk jalan / Alamat lengkap membawanya pulang','informasi alamat yang tepat membantu surat mencapai tujuan','teliti dan mau memperbaiki kesalahan',['hubungi penerima','cocokkan alamat lengkap','tulis alamat pada amplop baru','kirim setelah diperiksa kembali']],
  ['Teman bagi Peserta Baru','penyambutan anggota klub','anggota baru duduk sendiri karena belum mengenal aturan permainan','mengajaknya mencoba permainan berpasangan sebelum bergabung dengan tim','anggota baru berani ikut permainan kelompok','kenyamanan semua anggota baru belum disurvei','inklusif','memberi kesempatan berbagai orang untuk terlibat','hanya menerima orang yang sudah mahir','Kursi kosong mendapat kawan / Pintu permainan terbuka pelan','pendampingan dapat membantu seseorang merasa diterima','keramahan kepada pendatang baru',['sapa anggota baru','jelaskan aturan dasar','coba permainan berpasangan','ajak bergabung setelah ia siap']],
  ['Arsip di Balik Foto','foto kegiatan kampung','foto lama tidak memiliki keterangan waktu dan tempat','mewawancarai pemilik foto lalu mencatat sumber keterangannya','sebagian foto memiliki keterangan yang dapat ditelusuri','ingatan narasumber masih perlu dicocokkan dengan sumber lain','arsip','rekaman kegiatan yang disimpan sebagai sumber informasi','hiasan yang tidak boleh diberi keterangan','Foto menyimpan bibir tertutup / Catatan meminjamkan suara masa lalu','keterangan membantu pembaca memahami rekaman masa lalu','menghargai sumber sejarah',['pilih foto yang belum berlabel','tanyakan keterangan kepada pemilik','catat keterangan dan sumbernya','simpan foto bersama catatan']],
  ['Kursi yang Bisa Bergerak','susunan kursi diskusi','peserta di baris belakang sulit melihat pembicara','menyusun kursi membentuk setengah lingkaran','peserta pada kursi belakang semula dapat melihat pembicara','susunan ini belum diuji untuk ruangan yang lebih sempit','tata ruang','pengaturan letak benda dalam suatu ruang','penggantian nama sebuah ruangan','Kursi melepas barisan panjang / Wajah bertemu tanpa penghalang','pengaturan tempat duduk dapat memperbaiki interaksi','bersedia mengubah kebiasaan demi kebutuhan bersama',['ukur ruang yang tersedia','sisakan jalan keluar','susun kursi setengah lingkaran','uji pandangan dari setiap kursi']],
  ['Makan Siang Tanpa Sisa','porsi makan kantin','banyak makanan tertinggal di piring setelah makan siang','menawarkan porsi awal kecil dengan kesempatan menambah','sisa makanan pada beberapa piring pengamatan berkurang','kecukupan gizi belum dinilai dalam pengamatan ini','porsi','takaran makanan yang disajikan','jadwal memasak sepanjang minggu','Piring tidak lagi memikul gunung / Lapar memilih ukurannya sendiri','porsi yang disesuaikan dapat mengurangi makanan terbuang','menghargai makanan',['tanyakan kebutuhan porsi','sajikan porsi awal yang dipilih','izinkan penambahan sesuai kebutuhan','catat sisa tanpa mempermalukan pembeli']],
  ['Lentera Saat Padam','penerangan ruang baca','listrik padam ketika kelompok sedang membaca','menggunakan lampu isi ulang dan memusatkan kegiatan di meja dekat lampu','kelompok melanjutkan membaca pada area yang terang','lama daya tahan lampu belum diuji sampai habis','cadangan','sesuatu yang disiapkan untuk dipakai bila diperlukan','sesuatu yang harus dibuang sebelum dipakai','Malam menutup sakelar / Lentera menyisakan pulau huruf','persiapan penerangan pengganti menjaga kegiatan tetap berlangsung','kesiapsiagaan',['pastikan lampu sudah terisi','letakkan lampu di meja stabil','jauhkan benda yang menutupi cahaya','gunakan area yang cukup terang']],
  ['Papan untuk Jadwal','jadwal penggunaan lapangan','dua kelompok datang pada jam yang sama karena jadwal hanya disampaikan lisan','menempelkan jadwal tertulis yang disepakati kedua kelompok','kelompok berikutnya datang sesuai giliran tertulis','kepatuhan selama satu bulan belum dievaluasi','koordinasi','pengaturan kegiatan agar saling sesuai','perlombaan untuk mendahului pihak lain','Jam berhenti saling bertabrakan / Papan kecil membagi lapangan','jadwal bersama membantu menghindari benturan kegiatan','menepati kesepakatan',['kumpulkan usulan waktu','sepakati giliran bersama','tulis jadwal di papan','perbarui hanya setelah disepakati']],
  ['Timbangan di Meja Panen','penimbangan hasil kebun','hasil penimbangan berbeda meski wadah yang dipakai sama','mengatur penunjuk ke nol sebelum meletakkan hasil panen','penimbangan ulang dengan cara yang sama memberi hasil tetap','alat belum dibandingkan dengan timbangan standar','kalibrasi','penyesuaian alat ukur terhadap acuan','pengemasan hasil ukur agar mudah dibawa','Jarum kembali ke pangkal / Panen memperoleh angka yang jujur','alat dan cara ukur perlu disiapkan agar hasilnya dapat dipercaya','ketelitian dan kejujuran',['letakkan timbangan di permukaan rata','atur penunjuk ke nol','letakkan wadah dengan cara yang disepakati','catat hasil setelah penunjuk stabil']],
  ['Ruang bagi Akar','pemindahan tanaman hias','akar keluar dari lubang pot yang sempit','memindahkan tanaman bersama tanahnya ke pot yang lebih besar','akar memiliki ruang tambahan di dalam pot baru','pertumbuhan jangka panjang belum diukur','media tanam','bahan tempat akar tanaman tumbuh','alat untuk memotret tanaman','Akar mengetuk dinding rumah / Pot baru meluaskan peluk','tanaman memerlukan ruang tumbuh yang memadai','merawat sesuai kebutuhan',['siapkan pot berlubang dan media tanam','keluarkan tanaman tanpa menarik batang','letakkan bersama tanahnya di pot baru','tambahkan media dan siram secukupnya']],
  ['Bahasa bagi Pengunjung','keterangan koleksi museum mini','pengunjung kecil tidak memahami istilah pada keterangan koleksi','menambahkan penjelasan dengan kata sehari-hari di bawah istilah asli','pengunjung kecil dapat menceritakan kembali fungsi benda','pemahaman istilah lain belum diperiksa','glosarium','daftar istilah beserta penjelasannya','daftar harga semua benda','Kata tinggi menurunkan tangga / Anak naik membawa pengertian','penjelasan sederhana menjembatani istilah yang sulit','berbagi pengetahuan dengan bahasa yang ramah',['pilih istilah yang sulit','cari penjelasan yang tepat','tulis ulang dengan kata sehari-hari','uji dengan meminta pengunjung menjelaskan kembali']],
  ['Satu Menit Mendengar','giliran bicara rapat','peserta saling menyela sehingga usulan tidak selesai disampaikan','memberi setiap pembicara waktu khusus tanpa sela','lebih banyak usulan terdengar sampai selesai','mutu keputusan akhir belum dievaluasi','dialog','percakapan timbal balik untuk bertukar pandangan','perintah satu arah yang tidak menerima tanggapan','Mulut menepi sejenak / Telinga membuka jalan bagi gagasan','kesediaan mendengarkan memberi ruang bagi pendapat orang lain','menghormati giliran berbicara',['sepakati lama giliran','tunjuk pembicara pertama','dengarkan tanpa menyela','beri tanggapan setelah giliran selesai']],
  ['Warna pada Tempat Sampah','pemilahan sampah kegiatan','sampah kertas bercampur dengan sisa makanan','menempelkan contoh benda pada tempat sampah yang sesuai','sebagian peserta mulai memisahkan kertas dari sisa makanan','belum semua tempat sampah diperiksa','klasifikasi','pengelompokan berdasarkan ciri tertentu','pencampuran semua benda tanpa pembeda','Dua wadah belajar bernama / Kertas menemukan jalannya sendiri','petunjuk yang jelas membantu pemilahan benda','tertib menjaga kebersihan',['tentukan kelompok sampah','pasang contoh pada wadah','masukkan benda sesuai contoh','periksa isi wadah dengan alat yang aman']],
  ['Bekal untuk Perjalanan','daftar perlengkapan kunjungan','peserta lupa membawa botol minum meskipun sudah diingatkan lisan','membagikan daftar periksa untuk dicentang sebelum berangkat','peserta yang memakai daftar membawa botol minum','kelengkapan peserta yang tidak memakai daftar belum dicatat','inventaris','daftar barang yang dimiliki atau diperlukan','cerita perjalanan tanpa rincian barang','Centang kecil menjaga bekal / Jalan jauh tidak menelan ingatan','daftar periksa membantu mengingat kebutuhan perjalanan','mempersiapkan diri dengan tertib',['baca daftar perlengkapan','letakkan barang yang diperlukan','centang barang yang sudah masuk tas','periksa ulang sebelum berangkat']],
  ['Dinding yang Mendengar','papan karya kelas','karya hanya dipajang tanpa tempat bagi tanggapan pembaca','menyediakan kartu tanggapan berisi bagian yang disukai dan saran perbaikan','penulis memakai beberapa saran untuk memperjelas karyanya','tidak semua saran harus diterapkan','umpan balik','tanggapan yang dapat dipakai untuk perbaikan','salinan persis karya orang lain','Dinding mengembalikan bisikan / Tulisan tumbuh dari telinga','tanggapan pembaca dapat membantu perkembangan karya','terbuka terhadap saran yang beralasan',['baca karya sampai selesai','sebut bagian yang ditanggapi','tulis saran beserta alasan','serahkan kartu tanpa menyerang penulis']],
  ['Pasir di Dalam Sepatu','jalur bermain dekat pantai','pasir terbawa ke ruang ganti melalui sepatu','menempatkan sikat sepatu sebelum pintu ruang ganti','pasir pada lantai dekat pintu berkurang','jumlah pasir di seluruh bangunan belum dihitung','residu','sisa bahan yang tertinggal','barang baru yang belum pernah dipakai','Butir pantai ikut bertamu / Sikat menahannya di ambang','pembersihan sebelum masuk membantu menjaga ruang tetap bersih','menjaga fasilitas bersama',['berhenti di alas dekat pintu','sikat bagian bawah sepatu','buang pasir pada penampung','masuk setelah sepatu lebih bersih']],
  ['Lagu yang Diperlambat','latihan lagu daerah','anggota paduan suara sulit menyanyikan penggalan yang cepat','melatih penggalan itu pada tempo lambat sebelum kembali ke tempo semula','anggota dapat mengucapkan penggalan dengan lebih jelas','hasil tampil di panggung belum dinilai','tempo','cepat lambatnya lagu dinyanyikan','keras lembutnya warna kostum','Nada menunggu kaki kata / Pelan menjadi jembatan menuju cepat','latihan bertahap membantu menguasai bagian yang sulit','tekun belajar secara bertahap',['pilih penggalan yang sulit','nyanyikan dengan tempo lambat','perjelas pengucapan kata','naikkan tempo setelah pengucapan dikuasai']],
  ['Garis untuk Antrean','antrean peminjaman alat','peminjam berkumpul di depan meja sehingga petugas sulit melayani','membuat garis antrean dan tempat pengembalian yang terpisah','petugas dapat melayani peminjaman tanpa terhalang pengembalian','waktu tunggu rata-rata belum dihitung','alur','rangkaian jalan atau tahap suatu kegiatan','warna yang menutupi permukaan meja','Langkah menemukan seutas garis / Meja bernapas di antara giliran','pengaturan arus orang membantu kelancaran pelayanan','tertib dan menghormati hak orang lain',['tentukan arah antrean','tandai tempat pengembalian terpisah','berdiri sesuai giliran','maju ketika petugas memanggil']],
  ['Cerita dari Dua Sisi','laporan pertandingan persahabatan','laporan awal hanya memuat pendapat tim pemenang','meminta tanggapan tim lawan dan mencatat hasil pertandingan','laporan baru memuat pengalaman kedua tim serta skor','penonton belum diwawancarai','berimbang','memberi ruang yang layak kepada pihak terkait','selalu menyatakan semua pihak menang','Dua bangku menghadap lapangan / Cerita utuh mencari kedua suara','mendengar lebih dari satu pihak memperluas pemahaman peristiwa','adil dalam menyampaikan kabar',['catat hasil pertandingan','wawancarai satu tim','minta tanggapan tim lain','susun laporan dengan sumber yang jelas']],
  ['Embun dalam Wadah','percobaan pengembunan','murid mengira air di luar gelas dingin merembes dari dalam','menaruh gelas dingin dan gelas bersuhu ruang sebagai pembanding','tetes air muncul pada sisi luar gelas dingin dalam pengamatan','percobaan hanya dilakukan pada satu keadaan ruangan','kondensasi','perubahan uap menjadi cairan','perubahan cairan langsung menjadi benda padat','Udara menitipkan manik bening / Dinding dingin menangkap pesannya','tetes air dapat terbentuk ketika uap menyentuh permukaan dingin','menguji dugaan dengan bukti',['siapkan dua gelas kering','isi satu dengan air dingin dan satu dengan air suhu ruang','letakkan keduanya berdampingan','catat keadaan sisi luar gelas']],
  ['Pintu bagi Kursi Roda','akses ruang kegiatan','meja pajangan mempersempit jalan menuju pintu','memindahkan meja agar jalur pintu lebih lebar','pengunjung berkursi roda dapat melewati jalur yang dibuka','akses ke lantai atas belum diperiksa','mobilitas','kemampuan atau kemudahan berpindah tempat','kewajiban tinggal di tempat yang sama','Pintu mengembangkan bahu / Roda lewat membawa senyum','ruang yang lapang memberi kesempatan bergerak bagi lebih banyak orang','kesetaraan kesempatan',['periksa jalur menuju pintu','pindahkan penghalang dengan bantuan','sisakan ruang lewat yang aman','minta pengguna mencoba jalur']],
  ['Malam Mengamati Langit','catatan bintang','pengamat sulit melihat bintang di dekat lampu halaman','memilih tempat aman yang terlindung dari sorot lampu','lebih banyak titik cahaya terlihat oleh kelompok','jenis titik cahaya belum seluruhnya dikenali','polusi cahaya','cahaya buatan berlebihan yang mengganggu keadaan gelap','hilangnya seluruh sumber cahaya alam','Lampu menepi dari pandangan / Langit membuka butiran rahasia','berkurangnya gangguan cahaya membantu pengamatan langit','rasa ingin tahu yang disertai kehati-hatian',['minta pendamping memilih lokasi aman','hindari sorot lampu langsung','tunggu mata menyesuaikan diri','catat yang terlihat tanpa menebak namanya']],
  ['Jahit untuk Saku Robek','perbaikan seragam','isi saku terjatuh karena jahitan di sudutnya lepas','menjahit ulang sudut saku dengan bantuan orang dewasa','benda kecil tidak lagi jatuh melalui sudut yang dijahit','kekuatan seluruh bagian seragam belum diuji','reparasi','perbaikan benda yang rusak','pembelian benda baru tanpa memeriksa yang lama','Jarum merapatkan jalan jatuh / Saku kembali menjaga titipan','perbaikan kecil dapat mengembalikan fungsi barang','merawat barang daripada terburu-buru membuangnya',['kosongkan saku','minta bantuan menyiapkan jarum dan benang','jahit bagian yang lepas','simpan jarum di tempat aman setelah selesai']],
];

function shuffle(values, seed) {
  const out = [...values]; let state = (seed + 1) >>> 0;
  for (let i = out.length - 1; i > 0; i--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = state % (i + 1); [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
const typeFor = i => [6, 7, 22, 23, 24, 25, 36, 37].includes(i) ? 'MA' : [8, 9, 26, 27, 28, 29, 38, 39].includes(i) ? 'CATEGORY' : 'SINGLE';
const levelFor = i => i < 10 ? 0 : i < 30 ? 1 : 2;
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const pair = (yes, no, evidence) => ({ yes, no, evidence });
const task = (prompt, facts) => ({ prompt, facts });

function context(scope, index) {
  if (!scope || scope.Pelajaran !== 'Bahasa Indonesia') throw new TypeError('Scope harus baris Bahasa Indonesia asli');
  if (!Number.isInteger(index) || index < 0 || index > 39) throw new RangeError('index harus bilangan bulat 0..39');
  const topic = topics.indexOf(scope.Topik), sd = scope.Jenjang === 'SD';
  const material = topic < 4 ? materials[0] : topic < 9 ? materials[1] : materials[2];
  if (topic < 0 || !['SD', 'SMP'].includes(scope.Jenjang) || scope.Kelas !== (sd ? 'Kelas 6' : 'Kelas 9') || (scope.Tema ?? scope.Materi) !== material || scope.Kurikulum !== 'Kurikulum Merdeka 2026') throw new TypeError('Scope tidak sesuai baris CSV');
  // Pergeseran antartopik membuat indeks yang sama tidak selalu memakai peristiwa sama.
  const ci = (index + topic * 7 + (sd ? 0 : 19)) % corpus.length;
  const [title, object, problem, action, outcome, limit, term, meaning, wrongMeaning, poem, interpretation, value, steps] = corpus[ci];
  const level = levelFor(index), seed = (topic + 1) * 1103 + index * 97 + (sd ? 0 : 65537);
  const actor = sd ? 'Rani' : 'tim redaksi siswa';
  const opening = `${cap(problem)}. ${cap(actor)} memilih ${action}. Sesudah tindakan itu, ${outcome}.`;
  const caution = sd ? `Catatan pengamat: ${limit}.` : `Catatan metodologis: ${limit}. Pengamatan ini tidak menggunakan kelompok pembanding yang dipilih secara acak. Karena itu, hasilnya merupakan petunjuk awal, bukan bukti bahwa tindakan tersebut selalu berhasil di semua tempat.`;
  const account = `${opening} ${caution}`;
  const hard = level === 2;
  let stimulus, clue, selected;
  switch (topic) {
    case 0: {
      stimulus = `Laporan kegiatan: ${title}\n${account}\n${sd ? 'Laporan dibuat setelah kegiatan selesai.' : 'Penyunting diminta mempertahankan cakupan informasi sumber, bukan memperluasnya menjadi klaim umum.'}`;
      clue = 'Temukan informasi yang benar-benar disebutkan. Bedakan hasil yang dilaporkan dengan hal yang belum diperiksa; kata semua dapat mengubah cakupan klaim.';
      selected = task(hard ? 'Manakah ringkasan yang menjaga hasil sekaligus batas informasi laporan?' : 'Manakah informasi yang sesuai dengan laporan kegiatan?', [
        pair(`Masalah awalnya ialah ${problem}.`, `Masalah awal baru muncul setelah pelaksanaan tindakan.`, `Kalimat pembuka menyebut: “${cap(problem)}.”`),
        pair(`Tindakan yang dipilih ialah ${action}.`, `Pelaksana membiarkan masalah tanpa melakukan tindakan.`, `Laporan secara langsung menyatakan tindakan “${action}”.`),
        pair(`Hasil yang dicatat ialah ${outcome}.`, `Laporan menyatakan tindakan tidak menghasilkan perubahan apa pun.`, `Hasil tertulis: “${cap(outcome)}.”`),
        pair(`Laporan mencatat bahwa ${outcome}, tetapi ${limit}.`, `Hasil tersebut sudah dipastikan berlaku untuk semua tempat dan semua waktu.`, `Gabungkan kalimat hasil dengan batas pengamatan: “${limit}”; generalisasi melampaui sumber.`),
      ]);
      break;
    }
    case 1: {
      stimulus = `Catatan bahasa: ${title}\n${account}\nDalam diskusi tentang ${object}, guru menggunakan istilah “${term}”. Guru menjelaskannya sebagai “${meaning}”. ${sd ? 'Murid diminta memakai istilah itu sesuai konteks.' : 'Penyunting akan memakai istilah itu dalam laporan lain, tetapi tidak boleh menganggap kemiripan kata sebagai kesamaan konsep.'}`;
      clue = 'Gunakan definisi di dalam bacaan dan konteks peristiwanya. Penerapan istilah harus mempertahankan makna, bukan hanya mengulang bunyinya.';
      selected = task(hard ? 'Manakah penggunaan atau penafsiran istilah yang paling dapat dipertanggungjawabkan?' : `Manakah penjelasan yang tepat tentang istilah “${term}” dalam catatan?`, [
        pair(`“${cap(term)}” berarti ${meaning}.`, `“${cap(term)}” berarti ${wrongMeaning}.`, `Guru mendefinisikan “${term}” sebagai “${meaning}”, bukan “${wrongMeaning}”.`),
        pair(`Penjelasan guru mengaitkan istilah dengan pembahasan tentang ${object}.`, `Istilah itu dibahas tanpa kaitan dengan peristiwa dalam catatan.`, `Kalimat “Dalam diskusi tentang ${object}” memberikan konteks penggunaan istilah.`),
        pair(`Mengganti makna “${term}” menjadi “${wrongMeaning}” akan mengubah pesan catatan.`, `Makna “${meaning}” dapat ditukar dengan “${wrongMeaning}” tanpa mengubah pesan.`, `Dua pengertian itu berbeda; definisi yang ditetapkan bacaan adalah “${meaning}”.`),
        pair(`Dalam laporan lain, “${term}” tepat dipakai jika peristiwanya melibatkan ${meaning}.`, `Dalam laporan lain, “${term}” tepat dipakai untuk semua peristiwa asalkan membahas ${object}.`, `Kecocokan istilah bergantung pada konsep “${meaning}”, bukan kesamaan objek pembicaraan saja.`),
      ]);
      break;
    }
    case 2: {
      const a = 7 + ci % 8, b = a + 3 + ci % 5, c = b - 2, total = a + b + c;
      const labels = sd ? ['Pagi', 'Siang', 'Sore'] : ['Sesi awal', 'Sesi tengah', 'Sesi akhir'];
      stimulus = `Tabel pemakaian panduan: ${title}\nPanitia menyusun panduan tentang ${object}. Tabel mencatat peserta yang membaca panduan pada tiga sesi terpisah. Setiap peserta hanya mengikuti satu sesi.\nSesi | Membaca panduan | Jumlah peserta\n${labels[0]} | ${a} | ${a + 6}\n${labels[1]} | ${b} | ${b + 6}\n${labels[2]} | ${c} | ${c + 6}\nTidak ada data tentang ketepatan peserta menjalankan panduan. ${sd ? 'Banyak pembaca tidak sama dengan banyak peserta yang berhasil.' : 'Keikutsertaan bersifat sukarela, sehingga jumlah pembaca tidak dapat dipakai sendirian untuk menyimpulkan efektivitas panduan.'}`;
      clue = 'Baca nama kolom dan satuannya. Jumlah pembaca, proporsi pembaca, dan keberhasilan kegiatan adalah informasi yang berbeda.';
      selected = task(hard ? 'Manakah penilaian terhadap data dan usulan tindak lanjut yang didukung tabel?' : 'Manakah pembacaan tabel yang tepat?', [
        pair(`Jumlah pembaca paling banyak terdapat pada ${labels[1].toLowerCase()}.`, `Jumlah pembaca paling banyak terdapat pada ${labels[0].toLowerCase()}.`, `${b} lebih besar daripada ${a} dan ${c}. Yang dibandingkan ialah kolom Membaca panduan.`),
        pair(`Jumlah pembaca seluruh sesi adalah ${total} peserta.`, `Jumlah pembaca seluruh sesi adalah ${total + 18} peserta.`, `Jumlah pembaca = ${a} + ${b} + ${c} = ${total}; ${total + 18} merupakan jumlah seluruh peserta.`),
        pair(`Ada enam peserta yang tidak membaca panduan pada setiap sesi.`, `Tidak ada peserta yang melewatkan membaca panduan.`, `Kurangi kolom Jumlah peserta dengan Membaca panduan: selisihnya selalu 6.`),
        pair(`Data keberhasilan menjalankan panduan perlu dikumpulkan sebelum menilai efektivitasnya.`, `${labels[1]} pasti paling berhasil menjalankan panduan karena pembacanya paling banyak.`, `Tabel hanya mencatat pembacaan, bukan keberhasilan. Jumlah pembaca tertinggi tidak membuktikan hasil kegiatan terbaik.`),
      ]);
      break;
    }
    case 3: {
      stimulus = `Prosedur kerja: ${title}\nTujuan: menangani keadaan ketika ${problem}.\n${steps.map((s, j) => `${j + 1}. ${cap(s)}.`).join('\n')}\n${sd ? 'Kerjakan tahap awal sebelum tahap akhir.' : 'Setiap tahap menyiapkan kondisi bagi tahap berikutnya; prosedur tidak memberi izin melewati pemeriksaan awal.'} Sesudah pelaksanaan, ${outcome}. Untuk percobaan berikutnya, tahap terakhir boleh ditunda bila syarat tahap sebelumnya belum terpenuhi.`;
      clue = 'Periksa urutan dan hubungan prasyarat. Tindakan yang tampak cepat belum tentu tepat jika melewati persiapan atau pemeriksaan.';
      selected = task(hard ? 'Jika tahap ketiga belum terlaksana, manakah keputusan yang mengikuti logika prosedur?' : 'Manakah pernyataan yang sesuai dengan urutan prosedur?', [
        pair(`Tahap pertama ialah ${steps[0]}.`, `Tahap pertama ialah ${steps[3]}.`, `Nomor 1 secara langsung memerintahkan “${steps[0]}”.`),
        pair(`Sesudah ${steps[1]}, tahap berikutnya ialah ${steps[2]}.`, `Sesudah ${steps[1]}, prosedur meminta langsung mengulang seluruh kegiatan tanpa tahap ketiga.`, `Nomor 2 diikuti nomor 3: “${steps[2]}”.`),
        pair(`Tahap ${steps[3]} ditempatkan sesudah ${steps[2]}.`, `Tahap ${steps[3]} harus dikerjakan sebelum seluruh persiapan.`, `Tahap keempat mengikuti tiga tahap sebelumnya, bukan mendahului persiapan.`),
        pair(`Tunda tahap terakhir dan selesaikan ${steps[2]} terlebih dahulu.`, `Langsung lakukan ${steps[3]} meskipun tahap ketiga belum terlaksana.`, `Kalimat penutup membolehkan penundaan bila syarat sebelumnya belum terpenuhi; urutan menempatkan “${steps[2]}” sebelum tahap akhir.`),
      ]);
      break;
    }
    case 4: {
      stimulus = `Bacaan refleksi: ${title}\n${account}\n${sd ? 'Kelompok menyadari bahwa masalah perlu dikenali sebelum memilih cara mengatasinya.' : 'Perubahan yang teramati memperlihatkan manfaat penyesuaian tindakan terhadap kebutuhan setempat. Namun, hasil terbatas tidak sama dengan jaminan keberhasilan universal.'}`;
      clue = 'Simpulan harus merangkum masalah, tindakan, dan hasil tanpa menambah kepastian yang tidak tersedia dalam bacaan.';
      selected = task(hard ? 'Manakah simpulan yang mengintegrasikan hasil dan keterbatasan bacaan?' : 'Manakah gagasan yang mewakili isi bacaan?', [
        pair(`Bacaan membahas penanganan masalah pada ${object}.`, `Bacaan terutama berisi daftar nama tempat wisata.`, `Masalah, tindakan, dan hasil semuanya berkaitan dengan ${object}.`),
        pair(`Tindakan dipilih untuk menanggapi masalah yang telah dikenali.`, `Tindakan dilakukan tanpa adanya masalah yang dijelaskan.`, `Kalimat awal menyajikan masalah; kalimat berikutnya menyajikan pilihan tindakan.`),
        pair(`Ada perubahan yang dicatat setelah tindakan, yaitu ${outcome}.`, `Bacaan tidak menyampaikan hasil apa pun dari kegiatan tersebut.`, `Hasil kegiatan disebutkan secara langsung dalam kalimat “${outcome}”.`),
        pair(`Penanganan itu memberi hasil awal yang berguna, tetapi penilaiannya harus memperhatikan bahwa ${limit}.`, `Hasil awal membuktikan semua masalah serupa pasti selesai dengan tindakan yang sama.`, `Simpulan memadukan hasil “${outcome}” dan batas “${limit}”; kepastian universal tidak didukung.`),
      ]);
      break;
    }
    case 5: {
      const name = sd ? 'Nala' : 'Damar';
      stimulus = `Cerita pendek: ${title}\n${name} melihat bahwa ${problem}. Ia meremas ujung catatannya dan berkata, “Aku takut cara kita justru menyulitkan orang lain.” Ia tidak meninggalkan tugas. Ia mengusulkan ${action}. Ketika mengetahui bahwa ${outcome}, bahunya mengendur. “Ada kemajuan, tetapi kita masih perlu memeriksa lagi,” katanya. ${caution} ${sd ? 'Ia menyimpan catatan untuk pertemuan berikutnya.' : 'Ia menolak menulis kata pasti berhasil pada laporan, meskipun teman-temannya ingin segera merayakan hasilnya.'}`;
      clue = 'Gunakan ucapan, gerak tubuh, dan pilihan tindakan sebagai bukti perasaan atau watak. Jangan menyamakan kehati-hatian dengan penolakan terhadap hasil.';
      selected = task(hard ? 'Manakah penafsiran yang memadukan perubahan perasaan dan sikap tokoh terhadap hasil?' : 'Manakah penafsiran tentang tokoh yang didukung cerita?', [
        pair(`${name} pada awalnya khawatir tindakannya menyulitkan orang lain.`, `${name} pada awalnya gembira karena ingin menyulitkan orang lain.`, `Ucapan “Aku takut cara kita justru menyulitkan orang lain” dan gerak meremas catatan menandai kekhawatiran.`),
        pair(`${name} tetap bertanggung jawab meskipun merasa khawatir.`, `${name} meninggalkan tugas segera setelah merasa khawatir.`, `Cerita menegaskan ia tidak meninggalkan tugas dan justru mengusulkan tindakan.`),
        pair(`Bahu yang mengendur menunjukkan rasa lega setelah melihat kemajuan.`, `Bahu yang mengendur membuktikan tokoh marah karena tidak ada kemajuan.`, `Gerak itu hadir sesudah hasil positif dan diikuti pengakuan “Ada kemajuan”.`),
        pair(`${name} merasa lebih lega, tetapi tetap berhati-hati dalam menilai keberhasilan.`, `${name} sudah tidak ragu sedikit pun dan menganggap pemeriksaan lanjutan tidak berguna.`, `Bahu mengendur menandai kelegaan; ucapan “masih perlu memeriksa lagi” menandai kehati-hatian. Kedua bukti perlu dibaca bersama.`),
      ]);
      break;
    }
    case 6: {
      stimulus = `Kisah kelompok: ${title}\nKetika ${problem}, seorang anggota mengusulkan agar persoalan itu disembunyikan. Anggota lain menolak. “Lebih baik kita mengakui keadaan dan memperbaikinya,” katanya. Mereka kemudian memilih ${action}. Setelah bekerja bersama, ${outcome}. Mereka juga menuliskan bahwa ${limit}. ${sd ? 'Tidak seorang pun diejek karena usul awalnya belum tepat.' : 'Mereka memasukkan keterbatasan ke dalam laporan, walaupun laporan yang terdengar sempurna mungkin lebih mudah mendapat pujian.'}`;
      clue = 'Amanat ditarik dari pilihan dan akibat tindakan tokoh, bukan dari kalimat nasihat yang tidak berkaitan dengan cerita.';
      selected = task(hard ? 'Manakah penilaian atas nilai dan penerapannya yang paling sejalan dengan kisah?' : 'Manakah nilai yang tampak dalam tindakan kelompok?', [
        pair(`Kelompok memilih mengakui masalah daripada menyembunyikannya.`, `Kelompok sepakat menyembunyikan semua masalah agar dipuji.`, `Penolakan terhadap usul menyembunyikan masalah diikuti upaya memperbaikinya.`),
        pair(`Tindakan kelompok mencerminkan ${value}.`, `Tindakan kelompok menunjukkan bahwa kebutuhan pihak lain tidak perlu dipertimbangkan.`, `Upaya “${action}” untuk menangani masalah mendukung nilai ${value}.`),
        pair(`Menuliskan keterbatasan merupakan bentuk kejujuran laporan.`, `Menuliskan keterbatasan berarti kelompok sengaja memalsukan hasil.`, `Pernyataan “${limit}” mengakui apa yang belum diketahui, bukan mengubah hasil.`),
        pair(`Pada kegiatan lain, kelompok sebaiknya melaporkan kemajuan sekaligus hal yang belum diketahui.`, `Pada kegiatan lain, kelompok sebaiknya menghapus semua keterbatasan agar tindakan tampak sempurna.`, `Kisah menampilkan pengakuan masalah, perbaikan, dan pencatatan batas. Penerapannya ialah jujur pada kemajuan dan ketidakpastian sekaligus.`),
      ]);
      break;
    }
    case 7: {
      stimulus = `Rangkaian peristiwa: ${title}\nMula-mula, ${problem}. Setelah membahas keadaan itu, kelompok memutuskan ${action}. Berikutnya, ${outcome}. ${caution} ${sd ? 'Kata setelah menunjukkan urutan, tetapi penyebab suatu perubahan tetap perlu diperiksa.' : 'Pada saat yang sama, keadaan sekitar juga dapat berubah. Kedekatan waktu antara tindakan dan hasil belum cukup untuk menyingkirkan seluruh penyebab lain.'}`;
      clue = 'Bedakan urutan waktu, dugaan hubungan sebab-akibat, dan kepastian sebab tunggal. Gunakan batas bukti yang dinyatakan dalam bacaan.';
      selected = task(hard ? 'Manakah penilaian hubungan sebab-akibat yang tidak melampaui bukti?' : 'Manakah hubungan peristiwa yang sesuai dengan bacaan?', [
        pair(`Masalah disampaikan sebelum kelompok memutuskan tindakan.`, `Kelompok baru mengetahui masalah setelah semua hasil dicatat.`, `Penanda “Mula-mula” mendahului keputusan tindakan dan hasil.`),
        pair(`Keadaan ketika ${problem} mendorong kelompok mencari penanganan.`, `Kelompok bertindak karena bacaan menyatakan tidak ada masalah.`, `Keputusan tindakan muncul setelah pembahasan masalah; itulah pendorong yang disajikan bacaan.`),
        pair(`Hasil ${outcome} dicatat setelah tindakan dilakukan.`, `Hasil kegiatan dicatat sebelum masalah muncul.`, `Kata “Berikutnya” menempatkan hasil sesudah keputusan dan pelaksanaan tindakan.`),
        pair(`Tindakan mungkin berkaitan dengan perubahan, tetapi data belum membuktikannya sebagai satu-satunya penyebab.`, `Urutan tindakan lalu perubahan membuktikan tidak mungkin ada penyebab lain.`, `Urutan waktu mendukung dugaan, bukan kepastian sebab tunggal; batas “${limit}” dan catatan penutup mengharuskan kehati-hatian.`),
      ]);
      break;
    }
    case 8: {
      stimulus = `Puisi orisinal: ${title}\n${poem.split(' / ').join('\n')}\nAku menyimpan tanya di saku pagi\nAgar esok tak kehilangan arah\n\nCatatan konteks penyair: puisi lahir ketika ${problem}. Kelompok lalu memilih ${action}; ${outcome}. ${sd ? '“Tanya” dalam larik ketiga berarti keinginan untuk memahami, bukan benda yang benar-benar dimasukkan ke saku.' : 'Citra benda dan gerak dipakai untuk menyampaikan pengalaman; catatan konteks membantu menafsirkan, tetapi tidak menjadikan larik sebagai laporan harfiah.'}`;
      clue = 'Hubungkan citraan dengan konteks puisi. Tafsir yang baik menjelaskan hubungan antarlirik, bukan memperlakukan semua ungkapan sebagai kejadian harfiah.';
      selected = task(hard ? 'Manakah tafsir yang menyatukan citraan utama dan dua larik penutup?' : 'Manakah penafsiran yang sesuai dengan puisi?', [
        pair(`Citra utama menyiratkan bahwa ${interpretation}.`, `Citra utama menyiratkan bahwa ${wrongMeaning}.`, `Dua larik pertama dikaitkan dengan konteks “${action}”; tafsirnya ialah ${interpretation}.`),
        pair(`“Menyimpan tanya di saku pagi” melukiskan keinginan untuk terus memahami.`, `“Menyimpan tanya di saku pagi” berarti memasukkan benda bernama tanya ke kantong pakaian.`, `Tanya ialah keinginan mengetahui; saku pagi menjadi citra penyimpanan niat, bukan tempat benda secara harfiah.`),
        pair(`“Agar esok tak kehilangan arah” menyiratkan harapan memperoleh pedoman untuk tindakan berikutnya.`, `“Agar esok tak kehilangan arah” hanya menyatakan penunjuk arah fisik telah hilang.`, `Kata “agar” menghubungkan keinginan memahami dengan harapan bertindak lebih terarah.`),
        pair(`Puisi mengaitkan pengalaman tentang ${object} dengan kemauan belajar agar langkah berikutnya lebih terarah.`, `Puisi menolak perlunya belajar dari pengalaman dan menganggap semua persoalan sudah pasti selesai.`, `Citra awal menyampaikan ${interpretation}; “tanya” dan “agar esok” menambahkan sikap belajar serta orientasi masa depan.`),
      ]);
      break;
    }
    case 9: {
      const opinion = `Menurut penulis, cara ini merupakan pilihan paling menarik untuk dicoba.`;
      stimulus = `Laporan dan tanggapan: ${title}\n(1) ${cap(problem)}.\n(2) Kelompok memilih ${action}.\n(3) Sesudah kegiatan, ${outcome}.\n(4) ${opinion}\n(5) Catatan: ${limit}.\n${sd ? 'Kalimat laporan menyebut peristiwa; kalimat tanggapan menyatakan penilaian penulis.' : 'Tidak tersedia perbandingan dengan seluruh cara lain. Pernyataan peristiwa dapat diperiksa melalui catatan, sedangkan predikat paling menarik bergantung pada penilaian.'}`;
      clue = 'Fakta berupa peristiwa yang dapat diperiksa; opini berupa penilaian. Adanya fakta pendukung tidak otomatis membuktikan kata paling.';
      selected = task(hard ? 'Manakah penilaian hubungan fakta dan opini yang paling tepat?' : 'Manakah pembedaan fakta dan opini yang tepat?', [
        pair(`Kalimat (2) merupakan pernyataan fakta tentang tindakan kelompok.`, `Kalimat (2) merupakan opini karena setiap tindakan selalu berupa penilaian selera.`, `Kalimat (2) menyatakan tindakan yang dapat diperiksa melalui catatan kegiatan, tanpa kata penilaian selera.`),
        pair(`Kalimat (4) merupakan opini karena menyebut pilihan paling menarik menurut penulis.`, `Kalimat (4) membuktikan secara objektif bahwa tidak ada pilihan lain yang lebih baik.`, `“Menurut penulis” dan “paling menarik” menandai penilaian; tidak ada pembandingan seluruh pilihan.`),
        pair(`Kalimat (3) menyampaikan hasil yang dapat diperiksa pada pengamatan tersebut.`, `Kalimat (3) hanya berisi selera penulis tanpa peristiwa yang dapat diperiksa.`, `Isi kalimat (3), “${outcome}”, ialah laporan hasil, bukan predikat selera.`),
        pair(`Hasil pada kalimat (3) dapat mendukung tanggapan, tetapi tidak membuktikan pilihan itu paling menarik bagi semua orang.`, `Karena ada hasil pada kalimat (3), opini pada kalimat (4) otomatis menjadi fakta universal.`, `Hasil pengamatan memiliki batas “${limit}”; ukuran “paling menarik” tetap bergantung penilaian dan tidak diuji untuk semua orang.`),
      ]);
      break;
    }
    case 10: {
      const accurate = `${cap(object)}: Masalah, Tindakan, dan Hasil Awal`;
      stimulus = `Naskah untuk diberi judul\n${account}\nPenyunting mempertimbangkan judul “${title}” sebagai judul kreatif. ${sd ? 'Judul informatif juga boleh dipakai, asalkan sesuai isi dan tidak berlebihan.' : 'Untuk katalog laporan, judul informatif perlu menjelaskan lingkup kegiatan tanpa mengubah hasil awal menjadi kepastian menyeluruh.'}`;
      clue = 'Judul perlu mencakup fokus bacaan dan menjaga kadar kepastian. Judul kreatif boleh memakai kiasan, tetapi tidak boleh bertentangan dengan isi.';
      selected = task(hard ? 'Manakah keputusan penyuntingan judul yang akurat terhadap isi dan cakupan bukti?' : 'Manakah penilaian judul yang sesuai dengan naskah?', [
        pair(`Judul “${accurate}” sesuai dengan fokus naskah.`, `Judul “Daftar Wisata dan Harga Tiket” paling mewakili fokus naskah.`, `Naskah memang membahas ${object}, masalah, tindakan, dan hasil pengamatan awal.`),
        pair(`Judul perlu berkaitan dengan penanganan ${object}.`, `Judul sebaiknya mengganti pokok bahasan dengan hal yang tidak disebut dalam naskah.`, `Fokus isi ialah ${object}, bukan topik yang sama sekali tidak disajikan.`),
        pair(`Kata “hasil awal” menjaga ruang bagi pemeriksaan lanjutan.`, `Kata “hasil awal” berarti naskah sama sekali tidak menyajikan hasil.`, `Ada hasil “${outcome}”, tetapi batas “${limit}” membuat kata “awal” tepat.`),
        pair(`Judul “${accurate}” lebih bertanggung jawab daripada “Satu Cara yang Pasti Berhasil di Mana Saja”.`, `Judul “Satu Cara yang Pasti Berhasil di Mana Saja” tepat karena satu pengamatan cukup untuk memastikan semua keadaan.`, `Judul yang tepat memuat fokus ${object} sekaligus batas hasil awal; kepastian di mana saja melampaui “${limit}”.`),
      ]);
      break;
    }
    case 11: {
      stimulus = `Dua teks tentang ${object}\nTeks A — Catatan kegiatan\n${account}\n\nTeks B — Ajakan\nMari mencoba ${action} ketika menghadapi masalah serupa. Mulailah dalam skala kecil dan catat hasilnya. Sesuaikan langkah dengan kebutuhan setempat; jangan menganggap hasil di satu tempat pasti terulang. ${sd ? 'Tanyakan bantuan pendamping jika perlu.' : 'Bandingkan catatan sebelum memperluas kegiatan dan jangan menghapus hasil yang tidak sesuai harapan.'}`;
      clue = 'Bandingkan fokus, tujuan, dan kekuatan klaim kedua teks. Ajakan mencoba bukan bukti bahwa cara itu selalu berhasil.';
      selected = task(hard ? 'Manakah sintesis kedua teks yang mempertahankan persamaan, perbedaan, dan batasnya?' : 'Manakah perbandingan kedua teks yang tepat?', [
        pair(`Kedua teks membicarakan penanganan masalah terkait ${object}.`, `Kedua teks membahas objek yang sama sekali tidak berkaitan.`, `Objek kegiatan dalam Teks A juga menjadi konteks ajakan Teks B.`),
        pair(`Teks A melaporkan kegiatan, sedangkan Teks B mengajak pembaca mencoba secara hati-hati.`, `Teks A berisi ajakan saja, sedangkan Teks B melaporkan hasil percobaan baru yang sudah dilakukan.`, `Teks A memakai bentuk laporan; “Mari mencoba” dalam Teks B menunjukkan ajakan, bukan hasil baru.`),
        pair(`Teks B menyarankan penyesuaian langkah dengan kebutuhan setempat.`, `Teks B meminta semua tempat memakai langkah tanpa penyesuaian.`, `Teks B secara langsung berkata “Sesuaikan langkah dengan kebutuhan setempat”.`),
        pair(`Hasil awal Teks A dapat menjadi alasan mencoba saran Teks B, bukan jaminan keberhasilan di tempat lain.`, `Ajakan Teks B menghapus keterbatasan Teks A dan membuktikan keberhasilan di semua tempat.`, `Teks A mencatat “${outcome}” dengan batas “${limit}”; Teks B meminta uji kecil dan penyesuaian, bukan generalisasi.`),
      ]);
      break;
    }
    case 12: {
      stimulus = `Panduan penerapan: ${title}\nContoh sebelumnya: ${account}\nPanduan: kenali masalah, pilih langkah yang sesuai, periksa keamanan bersama pendamping, coba dalam skala kecil, lalu catat hasil serta batasnya.\nSituasi baru: kelompok di tempat lain menghadapi masalah serupa pada ${object}, tetapi ruang dan perlengkapannya berbeda. Seorang anggota ingin langsung menyalin seluruh langkah dan mengumumkan keberhasilan sebelum mencoba. ${sd ? 'Kelompok belum memeriksa keamanan tempat baru.' : 'Kelompok juga belum memeriksa apakah kondisi awal serta kebutuhan pengguna sebanding dengan contoh sebelumnya.'}`;
      clue = 'Terapkan prinsip bacaan, bukan menyalin secara buta. Perbedaan kondisi, keamanan, dan hasil yang belum ada harus memengaruhi keputusan.';
      selected = task(hard ? 'Manakah rencana yang memadukan bukti contoh dan kebutuhan situasi baru?' : 'Manakah tindakan yang mengikuti panduan?', [
        pair(`Kelompok perlu mengenali masalah di tempat baru terlebih dahulu.`, `Kelompok perlu mengumumkan keberhasilan sebelum mengenali masalah.`, `Panduan dimulai dari “kenali masalah”; hasil situasi baru belum tersedia.`),
        pair(`Keamanan perlu diperiksa bersama pendamping sebelum percobaan.`, `Perbedaan perlengkapan membuat pemeriksaan keamanan tidak diperlukan.`, `Panduan secara langsung meminta pemeriksaan keamanan; situasi baru belum melakukannya.`),
        pair(`Hasil dan batas percobaan kecil perlu dicatat.`, `Hasil yang belum dicoba boleh ditulis sebagai keberhasilan pasti.`, `Panduan meminta mencoba lalu mencatat hasil serta batas, bukan mengumumkan hasil lebih dahulu.`),
        pair(`Sesuaikan langkah dengan ruang dan perlengkapan, periksa keamanan, lalu uji kecil sebelum menyimpulkan hasil.`, `Salin semua langkah tanpa penyesuaian dan pastikan hasilnya sama karena contoh terdahulu berhasil.`, `Kondisi ruang dan perlengkapan berbeda; contoh terbatas oleh “${limit}”. Panduan menuntut penyesuaian, pemeriksaan, dan bukti hasil baru.`),
      ]);
      break;
    }
    default: throw new Error('Topik belum diimplementasikan');
  }
  // Pada soal sulit, semua pernyataan menguji integrasi/penilaian, termasuk MA/kategori.
  // Fakta dasar masih tersedia sebagai bukti, tetapi bukan sasaran tunggal.
  if (hard) {
    const core = selected.facts[3];
    selected = task(selected.prompt, [
      core,
      pair(`Kesimpulan “${core.yes}” harus dibaca dalam konteks ${object}, bukan sebagai aturan tanpa batas.`, `Kesimpulan tentang ${object} boleh dilepaskan dari konteks dan diterapkan tanpa memeriksa keadaan.`, `Konteks stimulus membatasi tafsir. ${core.evidence}`),
      pair(`Pernyataan “${core.no}” tidak didukung oleh gabungan informasi stimulus.`, `Pernyataan “${core.no}” justru merupakan kesimpulan paling kuat dari stimulus.`, `Pernyataan yang dinilai berlawanan dengan integrasi bukti. ${core.evidence}`),
      pair(`Mempertimbangkan lebih dari satu bagian stimulus diperlukan untuk menilai ${object} secara tepat.`, `Satu kata atau satu angka dapat menggantikan seluruh konteks ketika menilai ${object}.`, `Sasaran sulit memerlukan integrasi konteks dan bukti penutup. ${core.evidence}`),
    ]);
  }
  return { stimulus, clue, ...selected, seed, type: typeFor(index), topic, ci, level };
}

/** scope adalah objek baris CSV asli; index bilangan bulat inklusif 0..39. */
export function generateIndonesian(scope, index) {
  const m = context(scope, index);
  const q = { question_text: m.stimulus, clue: m.clue, explanation: '' };
  if (m.type === 'SINGLE') {
    const target = m.level === 2 ? 0 : (index + m.topic) % 4;
    const f = m.facts[target];
    const other = m.facts.filter((_, j) => j !== target);
    const choices = [
      { text: f.yes, correct: true, work: f.evidence },
      { text: f.no, correct: false, work: f.evidence },
      ...shuffle(other, m.seed + 17).slice(0, 2).map(x => ({ text: x.no, correct: false, work: x.evidence })),
    ];
    q.question_text += `\n\n${m.prompt} Pilih satu jawaban yang tepat.`;
    q.options = shuffle(choices, m.seed).map(x => ({ option_text: x.text, is_correct: x.correct }));
    q.explanation = `Jawaban yang tepat: ${f.yes}\nBukti dan alasan: ${f.evidence}\nPengecoh tidak sesuai: ${choices.filter(x => !x.correct).map(x => `${x.text} ${x.work}`).join(' ')}`;
  } else {
    const trueCount = 2 + ((m.seed >>> 3) % 2);
    const truePositions = new Set(shuffle([0, 1, 2, 3], m.seed + 41).slice(0, trueCount));
    const statements = shuffle(m.facts.map((f, j) => ({ text: truePositions.has(j) ? f.yes : f.no, correct: truePositions.has(j), work: f.evidence })), m.seed + 7);
    q.question_text += `\n\n${m.prompt}\n${m.type === 'MA' ? 'Pilih semua pernyataan yang benar (jawaban dapat lebih dari satu).' : 'Tentukan Benar atau Salah untuk setiap pernyataan.'}`;
    q.explanation = statements.map(s => `${s.correct ? 'Benar' : 'Salah'}: ${s.text} ${s.work}`).join('\n');
    if (m.type === 'MA') q.options = statements.map(s => ({ option_text: s.text, is_correct: s.correct }));
    else q.category_items = statements.map(s => ({ item_text: s.text, category_label: 'Benar / Salah', correct_category: s.correct ? 'Benar' : 'Salah', explanation: `${s.correct ? 'Benar' : 'Salah'}. ${s.work}` }));
  }
  return q;
}

function parseCSV(text) {
  const rows = []; let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (quoted && text[i + 1] === '"') { field += '"'; i++; } else quoted = !quoted;
    } else if (!quoted && (ch === ',' || ch === '\n')) {
      row.push(field.replace(/\r$/, '')); field = '';
      if (ch === '\n') { rows.push(row); row = []; }
    } else field += ch;
  }
  if (field || row.length) { row.push(field.replace(/\r$/, '')); rows.push(row); }
  assert.equal(quoted, false);
  const headers = rows.shift().map(s => s.replace(/^\uFEFF/, ''));
  return rows.filter(r => r.some(Boolean)).map(r => Object.fromEntries(headers.map((h, j) => [h, r[j]])));
}

function selfTest() {
  const scopes = parseCSV(readFileSync(new URL('../../docs/materi-topik.csv', import.meta.url), 'utf8')).filter(s => s.Pelajaran === 'Bahasa Indonesia');
  assert.equal(corpus.length, 40);
  assert.equal(new Set(corpus.map(r => r[0])).size, 40);
  assert.equal(scopes.length, 26);
  for (const jenjang of ['SD', 'SMP']) {
    const rows = scopes.filter(s => s.Jenjang === jenjang);
    assert.equal(rows.length, 13);
    assert.deepEqual(new Set(rows.map(s => s.Topik)), new Set(topics));
  }
  const exact = new Set(), normalized = new Set(), stimuli = new Set(), masks = new Set();
  const singlePositions = new Set(), counts = { SINGLE: 0, MA: 0, CATEGORY: 0 };
  const levels = { MUDAH: 0, SEDANG: 0, SULIT: 0 };
  let maxClue = 0, keyChecks = 0;
  const norm = s => s.toLocaleLowerCase('id').replace(/\s+/g, ' ').trim();
  for (const scope of scopes) for (let i = 0; i < 40; i++) {
    const q = generateIndonesian(scope, i), m = context(scope, i);
    const where = `${scope.Jenjang}/${scope.Topik}/${i}`;
    assert.deepEqual(q, generateIndonesian({ ...scope }, i), `Determinisme ${where}`);
    assert.deepEqual(Object.keys(q).sort(), ['question_text', 'clue', 'explanation', m.type === 'CATEGORY' ? 'category_items' : 'options'].sort());
    for (const key of ['question_text', 'clue', 'explanation']) assert.ok(typeof q[key] === 'string' && q[key].trim(), `${key}: ${where}`);
    assert.ok(!/undefined|NaN|Infinity|\[object Object\]/.test(JSON.stringify(q)), where);
    maxClue = Math.max(maxClue, q.clue.split(/\s+/).length);
    assert.ok(q.clue.split(/\s+/).length < 100, where);
    assert.ok(m.stimulus.length > 200, `Stimulus mandiri ${where}`);
    assert.ok(!exact.has(q.question_text), `Duplikat ${where}`); exact.add(q.question_text);
    assert.ok(!normalized.has(norm(q.question_text)), `Duplikat normal ${where}`); normalized.add(norm(q.question_text));
    assert.ok(!stimuli.has(norm(m.stimulus)), `Stimulus identik ${where}`); stimuli.add(norm(m.stimulus));
    counts[m.type]++; levels[i < 10 ? 'MUDAH' : i < 30 ? 'SEDANG' : 'SULIT']++;
    const items = q.options || q.category_items;
    const texts = items.map(s => s.option_text ?? s.item_text);
    assert.equal(items.length, 4, where); assert.equal(new Set(texts).size, 4, where);
    const correct = items.map(s => s.is_correct ?? s.correct_category === 'Benar');
    if (m.type === 'SINGLE') {
      assert.equal(correct.filter(Boolean).length, 1, where);
      const target = m.level === 2 ? 0 : (i + m.topic) % 4;
      assert.equal(texts[correct.indexOf(true)], m.facts[target].yes, where);
      singlePositions.add(correct.indexOf(true));
    } else {
      assert.ok([2, 3].includes(correct.filter(Boolean).length), where);
      masks.add(correct.map(Number).join(''));
    }
    // Oracle struktur: tiap teks harus tepat salah satu sisi pasangan editorial,
    // bukan hanya mempercayai label boolean yang diserahkan generator.
    for (let j = 0; j < items.length; j++) {
      const fact = m.facts.find(f => f.yes === texts[j] || f.no === texts[j]);
      assert.ok(fact && fact.evidence.length > 20, where);
      assert.equal(correct[j], fact.yes === texts[j], `Kunci ${where}`); keyChecks++;
      assert.ok(q.explanation.includes(fact.evidence), `Bukti ${where}`);
      if (m.type === 'CATEGORY') {
        assert.equal(items[j].category_label, 'Benar / Salah');
        assert.ok(['Benar', 'Salah'].includes(items[j].correct_category));
        assert.ok(items[j].explanation.includes(fact.evidence));
      } else assert.equal(typeof items[j].is_correct, 'boolean');
    }
    // Oracle independen untuk data tabel (tidak memakai pasangan kunci).
    if (m.topic === 2) {
      const table = m.stimulus.split('\n').filter(s => /^(Pagi|Siang|Sore|Sesi awal|Sesi tengah|Sesi akhir) \|/.test(s)).map(s => s.split(' | '));
      assert.equal(table.length, 3);
      assert.ok(Number(table[1][1]) > Number(table[0][1]) && Number(table[1][1]) > Number(table[2][1]));
      table.forEach(r => assert.equal(Number(r[2]) - Number(r[1]), 6));
      if (m.level < 2) assert.ok(m.facts[1].yes.includes(String(table.reduce((n, r) => n + Number(r[1]), 0))));
    }
  }
  assert.equal(exact.size, 1040); assert.equal(normalized.size, 1040); assert.equal(stimuli.size, 1040);
  assert.deepEqual(counts, { SINGLE: 624, MA: 208, CATEGORY: 208 });
  assert.deepEqual(levels, { MUDAH: 260, SEDANG: 520, SULIT: 260 });
  assert.equal(singlePositions.size, 4); assert.ok(masks.size >= 8);
  for (const i of [-1, 40, 1.5, NaN, '0']) assert.throws(() => generateIndonesian(scopes[0], i));
  for (const [key, value] of [['Jenjang', 'SMA'], ['Kelas', 'Kelas 1'], ['Pelajaran', 'IPA'], ['Topik', 'Tidak ada'], [Object.hasOwn(scopes[0], 'Tema') ? 'Tema' : 'Materi', 'Lain'], ['Kurikulum', 'Lain']]) assert.throws(() => generateIndonesian({ ...scopes[0], [key]: value }, 0));
  console.log(JSON.stringify({ status: 'PASS', scopes: scopes.length, questions: exact.size, unique_normalized: normalized.size, unique_stimuli: stimuli.size, counts, levels, key_checks: keyChecks, answer_positions: singlePositions.size, multi_answer_patterns: masks.size, max_clue_words: maxClue }, null, 2));
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) selfTest();
