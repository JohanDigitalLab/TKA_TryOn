'use strict';
// Seluruh isi butir dan alasan opsi ditulis individual; fungsi hanya menyerialisasi skema.
const fs = require('node:fs');
const path = require('node:path');
const rows = [];
function add(stimulus, pertanyaan, options, answers, clue, pembahasan, strategy, check, reasons, difficulty_review, ambiguity_review, similarity_review, categories = [], corrections = []) {
  rows.push({stimulus, pertanyaan, options, answers, clue, pembahasan, strategy, check, reasons, difficulty_review, ambiguity_review, similarity_review, categories, corrections});
}
// 1841–1850: enam PG, dua MA, dua kategori.
add(
'Ketika merapikan meja kelas, Nisa menemukan penghapus bergambar kelinci. Ia sudah lama ingin memiliki penghapus seperti itu. Namun, ia membawanya kepada guru agar diumumkan. Saat pulang, Dita mengambil penghapus itu sambil menunjukkan bekas namanya di bagian bawah. Nisa senang karena barang itu kembali kepada pemiliknya.',
'Amanat yang paling sesuai dengan tindakan Nisa adalah ....',
['Simpanlah barang temuan yang sangat kita sukai.','Kembalikan barang yang bukan hak kita kepada pemiliknya.','Tukarkan barang temuan dengan hadiah dari teman.','Umumkan barang hilang hanya ketika diminta guru.'], ['B'],
'Perhatikan pilihan Nisa saat keinginannya berbeda dengan hak pemilik barang.',
'Nisa ingin memiliki penghapus itu, tetapi memilih menyerahkannya agar pemilik dapat ditemukan. Pesannya ialah menghormati hak orang lain dengan mengembalikan barang temuan, bukan mencari imbalan.',
'Hubungkan keinginan Nisa, keputusan menyerahkan penghapus, dan kegembiraan saat barang kembali.',
'Apakah amanatmu menjelaskan mengapa Nisa tidak menyimpan penghapus itu?',
['Menyimpan barang justru berlawanan dengan penyerahan penghapus.','Pengembalian penghapus kepada Dita merupakan hasil tindakan Nisa.','Tidak ada pertukaran atau permintaan hadiah dalam cerita.','Nisa bertindak tanpa menunggu permintaan guru.'],
'MUDAH: amanat ditopang satu keputusan dan akibat langsung.', 'Frasa barang yang bukan hak kita dibatasi oleh konteks barang temuan; tidak ada perebutan kepemilikan.', 'Kejujuran melalui barang temuan; berbeda dari pengakuan kesalahan dan pelaporan data pada butir lain.');
add(
'Arga bertugas menyiram bibit di teras sekolah setiap Selasa. Pagi itu teman-temannya mengajak bermain sebelum bel masuk. Arga melihat tanah di pot mulai kering. Ia mengisi gembor dan menyiram bibit secukupnya, lalu bergabung dengan teman-temannya. Saat guru memeriksa, tidak ada bibit yang layu.',
'Nilai yang paling jelas ditunjukkan Arga adalah ....',
['Keberanian menantang teman.','Kepandaian memilih permainan.','Keinginan mendapat pujian.','Tanggung jawab terhadap tugas.'], ['D'],
'Cari kewajiban yang tetap dilakukan Arga meskipun ada ajakan bermain.',
'Arga menyelesaikan tugas menyiram sebelum bermain. Tindakan itu menunjukkan tanggung jawab; cerita tidak menyebut keinginan dipuji atau tantangan kepada teman.',
'Tandai tugas rutin Arga, lalu cocokkan pelaksanaannya dengan nama nilai.',
'Sudahkah alasanmu bertumpu pada penyiraman bibit, bukan sekadar kegiatan bermain?',
['Arga tidak menantang siapa pun.','Kemampuan bermain tidak dibahas.','Pujian bukan alasan yang dinyatakan dalam cerita.','Ia mendahulukan kewajiban menyiram bibit.'],
'MUDAH: nilai terlihat dari pelaksanaan kewajiban eksplisit.', 'Penyiraman secukupnya mencegah penafsiran bahwa ia mengabaikan perawatan.', 'Tanggung jawab rutin pada tanaman, bukan perbaikan pelanggaran janji.');
add(
'Mila belum berhasil memainkan bagian akhir lagu dengan seruling. Dua kali nadanya terputus. Ia meminta Bu Rani menunjukkan cara mengatur napas, lalu berlatih sedikit demi sedikit sepulang sekolah. Pekan berikutnya ia dapat memainkan lagu sampai selesai. Mila tetap menyimpan catatan latihan untuk lagu berikutnya.',
'Amanat cerita tersebut adalah ....',
['Teruslah berlatih dan bersedia belajar ketika mengalami kesulitan.','Pilihlah lagu yang tidak memerlukan latihan.','Berhentilah setelah gagal dua kali agar tidak kecewa.','Kemampuan akan meningkat tanpa bantuan dan usaha.'], ['A'],
'Bandingkan tindakan Mila setelah gagal dengan hasil pada pekan berikutnya.',
'Mila tidak menyerah. Ia meminta petunjuk dan berlatih bertahap hingga berhasil. Amanatnya menggabungkan ketekunan dengan kesediaan menerima bimbingan.',
'Urutkan kesulitan, usaha memperbaiki cara, dan keberhasilan Mila.',
'Apakah pilihanmu mencakup latihan dan belajar, dua usaha yang benar-benar dilakukan Mila?',
['Latihan bertahap dan petunjuk guru mendukung keberhasilannya.','Mila tidak mengganti lagu untuk menghindari latihan.','Ia melanjutkan usaha setelah dua kegagalan.','Peningkatan justru disertai bantuan serta usaha.'],
'MUDAH: hubungan usaha dan hasil tersaji berurutan.', 'Tidak menyatakan latihan pasti menjamin semua keberhasilan; amanat terbatas pada sikap menghadapi kesulitan.', 'Ketekunan keterampilan musik berbeda dari eksperimen kebun.');
add(
'Saat istirahat, Bekti melihat Ranu duduk sendiri karena bekalnya tertinggal. Bekti membawa dua potong ubi kukus. Ia menanyakan apakah Ranu mau menerimanya, lalu membagi satu potong. Mereka makan bersama di bangku taman. Bekti tidak menceritakan pemberiannya kepada teman lain untuk meminta pujian.',
'Nilai yang menonjol dalam perbuatan Bekti adalah ....',
['Persaingan dalam membawa bekal.','Kebanggaan memiliki makanan mahal.','Kepedulian terhadap kebutuhan teman.','Ketaatan pada aturan perlombaan.'], ['C'],
'Lihat kebutuhan Ranu dan tanggapan Bekti terhadap kebutuhan itu.',
'Ranu tidak membawa bekal, dan Bekti menawarkan sebagian makanannya dengan menghormati kesediaan Ranu. Itu merupakan kepedulian, bukan persaingan atau keinginan dipuji.',
'Identifikasi siapa yang membutuhkan bantuan dan tindakan nyata yang meringankannya.',
'Apakah nilai pilihanmu sesuai dengan berbagi ubi, bukan hal yang tidak disebutkan?',
['Tidak ada adu bekal antara kedua anak.','Harga makanan tidak dijadikan ukuran.','Berbagi menanggapi kebutuhan Ranu yang tidak membawa bekal.','Peristiwa tidak berkaitan dengan lomba.'],
'MUDAH: bantuan dan kebutuhan penerimanya dinyatakan langsung.', 'Tawaran dan persetujuan menghindari gambaran bantuan yang dipaksakan.', 'Kepedulian kebutuhan makan, berbeda dari akses kegiatan dan privasi bantuan.');
add(
'Gilang tidak sengaja menjatuhkan pot kecil saat mengambil bola di rumah nenek. Ia sempat ingin mengatakan bahwa pot itu sudah pecah sejak pagi. Namun, ia menemui Nenek dan menceritakan kejadian sebenarnya. Nenek mengajaknya membersihkan pecahan dengan alat yang aman dan memindahkan tanaman ke pot lain.',
'Amanat yang tepat untuk cerita Gilang adalah ....',
['Jangan bermain lagi setelah merusakkan sebuah benda.','Akui kesalahan dan ikut memperbaiki akibatnya.','Sembunyikan benda yang pecah agar orang lain tidak sedih.','Tunggulah orang lain mengaku sebelum berbicara.'], ['B'],
'Perhatikan dua hal yang dilakukan Gilang setelah pot pecah.',
'Gilang berkata jujur dan ikut menangani akibat kesalahannya bersama Nenek. Cerita tidak melarang seluruh permainan atau membenarkan penyembunyian kerusakan.',
'Pasangkan pengakuan Gilang dengan kegiatan membersihkan dan memindahkan tanaman.',
'Apakah amanat yang kamu pilih memuat pengakuan serta perbaikan, bukan hanya hukuman?',
['Larangan bermain selamanya tidak disampaikan dalam cerita.','Pengakuan diikuti usaha mengatasi kerusakan bersama Nenek.','Gilang memilih terbuka, bukan menyembunyikan pecahan.','Ia mengaku atas tindakannya sendiri tanpa menunggu orang lain.'],
'MUDAH: dua tindakan baik dinyatakan jelas dan berurutan.', 'Pembersihan dilakukan bersama orang dewasa dengan alat aman; bukan anjuran anak memegang pecahan.', 'Kejujuran setelah merusak barang, bukan pengembalian temuan.');
add(
'Rombongan kelas VI mengantre mengambil minuman setelah senam. Sena baru tiba ketika barisan sudah panjang. Temannya memanggil agar ia menyelip di depan. Sena menggeleng dan berdiri di belakang anak yang datang terakhir. Ketika gilirannya tiba, ia mengambil satu gelas seperti peserta lain.',
'Nilai yang ditunjukkan pilihan Sena adalah ....',
['Menghormati ketertiban dan hak orang lain.','Mengutamakan teman dekat dalam semua keadaan.','Mendahulukan orang yang paling kuat.','Mengejar keuntungan selama tidak terlihat guru.'], ['A'],
'Pikirkan hak anak-anak yang sudah lebih dahulu mengantre.',
'Sena menolak menyelip dan mengikuti urutan kedatangan. Ia menghargai aturan antrean serta hak peserta yang lebih dahulu datang.',
'Bandingkan ajakan teman dengan tempat yang akhirnya dipilih Sena.',
'Apakah pilihanmu tetap menghargai anak yang telah menunggu sebelum Sena?',
['Mengantre di belakang menjaga urutan dan hak peserta lain.','Sena menolak keuntungan yang ditawarkan teman dekatnya.','Kekuatan fisik tidak menentukan urutan.','Keputusan Sena tidak bergantung pada pengawasan guru.'],
'MUDAH: tindakan tertib langsung menunjuk nilai menghargai hak.', 'Tidak ada kondisi darurat atau prioritas khusus yang mengubah aturan antrean.', 'Keadilan urutan layanan, berbeda dari pembagian sumber daya terbatas.');
add(
'Tim kelas menyiapkan hiasan panggung dari kertas bekas. Lusi pandai menggambar, sedangkan Bayu baru belajar menggunting pola. Lusi memperagakan cara mengikuti garis dan memberi Bayu pola sederhana dahulu. Bayu berlatih, lalu membantu memotong sisanya. Mereka menempelkan hasil kerja semua anggota, bukan hanya gambar Lusi.',
'Pilih semua nilai yang didukung oleh perbuatan tokoh dalam cerita. Jawaban benar dapat lebih dari satu.',
['Kesediaan membimbing teman yang masih belajar.','Kebiasaan mengambil seluruh pekerjaan agar cepat terkenal.','Penghargaan terhadap sumbangan setiap anggota.','Kerja sama sesuai kemampuan yang dapat berkembang.'], ['A','C','D'],
'Amati cara Lusi membantu dan cara tim menampilkan hasil kerja.',
'Lusi membimbing Bayu, tim menghargai karya semua anggota, dan Bayu dapat meningkatkan perannya melalui latihan. Tidak ada tindakan mengambil semua pekerjaan demi ketenaran.',
'Periksa setiap nilai terhadap bukti pembimbingan, latihan Bayu, dan hasil bersama.',
'Apakah semua pilihanmu memiliki bukti, termasuk cara tim memperlakukan karya anggota?',
['Peragaan dan pola sederhana adalah bentuk bimbingan.','Lusi justru membagi pekerjaan serta pengakuan.','Seluruh hasil anggota ikut ditempel.','Bayu mulai dari pola sederhana lalu membantu memotong sisanya.'],
'MUDAH: tiga nilai ditunjukkan melalui tindakan konkret.', 'MA dinyatakan eksplisit; kemampuan yang berkembang merujuk latihan Bayu, bukan pembagian tetap.', 'Kerja sama dengan pendampingan keterampilan, tidak sama dengan sekadar pembagian giliran.');
add(
'Beni berjanji mengembalikan buku cerita Ayu pada Jumat. Kamis malam ia belum selesai membaca. Ia memasang penanda halaman, memasukkan buku ke tas, dan mengembalikannya keesokan hari. Setelah Ayu selesai memakai buku itu untuk tugas, Beni meminta izin meminjamnya lagi. Ayu menyetujuinya.',
'Pilih semua amanat yang sesuai dengan cerita. Jawaban benar dapat lebih dari satu.',
['Janji boleh diabaikan jika buku masih menarik.','Tepati kesepakatan meskipun keinginan pribadi belum terpenuhi.','Peminjam boleh memperpanjang pinjaman tanpa memberi kabar.','Hormati keperluan pemilik sebelum meminta pinjaman kembali.'], ['B','D'],
'Perhatikan tenggat yang disepakati dan alasan Beni menunggu sebelum meminjam lagi.',
'Beni mengembalikan buku tepat waktu walau belum tamat dan baru meminta pinjaman lagi setelah kebutuhan Ayu selesai. Kedua tindakan menunjukkan pemenuhan janji dan penghormatan hak pemilik.',
'Uji setiap amanat terhadap keputusan pada Jumat dan permintaan pinjaman berikutnya.',
'Apakah jawabanmu membedakan meminta izin dari memperpanjang pinjaman sendiri?',
['Beni tetap mengembalikan buku meskipun tertarik melanjutkan.','Pengembalian Jumat memenuhi janji saat bacaan belum selesai.','Perpanjangan sepihak tidak dilakukan Beni.','Ia menunggu kebutuhan Ayu selesai dan meminta izin kembali.'],
'MUDAH: dua amanat dapat dicocokkan dengan dua tindakan eksplisit.', 'Tidak mengandaikan semua pinjaman harus singkat; acuannya kesepakatan Jumat.', 'Menepati tenggat pinjaman, berbeda dari tanggung jawab merawat tanaman.');
add(
'Pada latihan membaca puisi, suara Tami beberapa kali terlalu pelan. Nando mendengarkan sampai selesai, lalu berkata, “Bagian akhirnya belum terdengar dari sini. Mau mencoba menghadap ke depan?” Tami mencoba saran itu. Nando mengangguk ketika suaranya lebih jelas. Anak-anak lain tetap mendapat kesempatan berlatih.',
'Tentukan apakah setiap tindakan berikut sesuai atau tidak sesuai dengan nilai saling menghargai dalam cerita.',
['Mendengarkan pembacaan Tami hingga selesai.','Memberikan saran yang menunjuk bagian yang perlu diperbaiki.','Mengakui kemajuan setelah Tami mencoba lagi.','Menertawakan suara pelan agar Tami merasa malu.'], ['Sesuai','Sesuai','Sesuai','Tidak sesuai'],
'Lihat apakah tindakan membantu orang belajar tanpa merendahkannya.',
'Mendengarkan, memberi saran khusus, dan mengakui kemajuan menjaga penghargaan kepada Tami. Menertawakan untuk mempermalukan bertentangan dengan cara Nando membantu.',
'Nilai tiap tindakan dari dampaknya terhadap kesempatan dan martabat pembaca puisi.',
'Apakah kamu menilai isi tindakan, bukan mengira semua kritik pasti tidak menghargai?',
['Kesempatan menyelesaikan bacaan dihormati.','Saran jelas dan disampaikan sebagai tawaran mencoba.','Anggukan menandai pengakuan perbaikan suara.','Mempermalukan tidak sama dengan memberi umpan balik yang membantu.'],
'MUDAH: kategori bertumpu pada tiga tindakan baik dan satu lawannya.', 'Label sesuai berarti selaras dengan nilai cerita, tidak harus kutipan kata demi kata.', 'Penghargaan melalui umpan balik penampilan lisan.', ['Sesuai','Tidak sesuai']);
add(
'Dalam perjalanan pulang, Yuni melihat keran taman sekolah masih mengalir padahal ember di bawahnya sudah penuh. Ia menutup keran dan melapor kepada penjaga bahwa gagangnya longgar. Ia tidak mencoba membongkarnya sendiri. Esok hari, keran telah diperbaiki dan tersedia tulisan pengingat untuk menutupnya setelah digunakan.',
'Kelompokkan pesan berikut berdasarkan dukungannya dalam cerita.',
['Keran rusak sebaiknya dibiarkan karena bukan milik pribadi.','Menghemat air dapat dimulai dengan menghentikan aliran yang tidak diperlukan.','Semua anak harus membongkar keran tanpa bantuan orang dewasa.','Pengingat tertulis membuat pemeriksaan keran tidak diperlukan lagi.'], ['Tidak didukung','Didukung','Tidak didukung','Tidak didukung'],
'Bedakan tindakan sederhana yang aman dari perbaikan yang memerlukan bantuan.',
'Yuni menghentikan pemborosan dan melaporkan kerusakan. Cerita mendukung penghematan air, bukan membiarkan fasilitas, membongkar sendiri, atau menghapus perlunya pemeriksaan.',
'Temukan tindakan Yuni terlebih dahulu, lalu tolak pesan yang melampaui tindakannya.',
'Apakah kamu menghindari anggapan bahwa adanya tulisan menjamin keran selalu tertutup?',
['Yuni peduli walaupun keran merupakan fasilitas bersama.','Menutup aliran pada ember penuh mencegah penggunaan sia-sia.','Yuni melapor dan tidak membongkar sendiri.','Tulisan pengingat tidak membuktikan pemeriksaan tidak diperlukan.'],
'MUDAH: satu pesan sesuai tindakan eksplisit, tiga pesan menyimpang.', 'Didukung tidak berarti semua tindakan wajib dilakukan anak; batas keselamatan dinyatakan.', 'Kepedulian fasilitas air dengan pelaporan aman.', ['Didukung','Tidak didukung']);
// 1851–1870: dua belas PG, empat MA, empat kategori.
add(
'Untuk pameran kelas, Edo membuat miniatur perahu. Ketika dipuji pengunjung, ia hampir mengatakan bahwa semuanya dibuat sendiri. Ia teringat Pak Harun, tetangganya, yang mengajarinya menyambung bagian lambung. Edo lalu menambahkan kartu kecil berisi ucapan terima kasih atas bimbingan Pak Harun. Ia tetap menjelaskan bagian-bagian yang dikerjakannya sendiri.',
'Amanat yang paling tepat disimpulkan dari perubahan sikap Edo adalah ....',
['Mengakui bantuan orang lain tidak menghapus usaha kita sendiri.','Karya hanya boleh dipamerkan jika seluruhnya dikerjakan tanpa bantuan.','Semua pujian harus diberikan kepada pembimbing, bukan pembuat karya.','Bantuan sebaiknya disembunyikan agar karya tampak lebih baik.'], ['A'],
'Perhatikan bahwa Edo mencantumkan bantuan sekaligus menjelaskan pekerjaannya sendiri.',
'Edo jujur mengakui bimbingan Pak Harun tanpa menyangkal hasil kerjanya. Amanatnya bukan menolak bantuan atau menyerahkan semua penghargaan kepada pembimbing.',
'Gabungkan kartu terima kasih dengan penjelasan bagian yang dikerjakan Edo.',
'Apakah simpulanmu memberi tempat yang adil bagi usaha Edo dan bimbingan Pak Harun?',
['Kartu penghargaan dan penjelasan pekerjaan pribadi mendukung keduanya.','Pameran tetap berlangsung walau Edo memperoleh bimbingan.','Edo masih menjelaskan sumbangannya sendiri.','Ia memilih mengungkap bantuan yang hampir disembunyikannya.'],
'SEDANG: menyimpulkan hubungan kejujuran atribusi dan pengakuan usaha pribadi.', 'Bimbingan bukan pengerjaan seluruh miniatur; cakupannya sambungan lambung.', 'Pengakuan kontribusi pembimbing pada karya pribadi.');
add(
'Kelompok Sari akan mewawancarai pembuat anyaman. Dua anggota ingin segera bertanya dari daftar mereka. Sari melihat narasumber sedang menjelaskan arti pola yang belum mereka pahami. Ia mengusulkan agar penjelasan itu didengarkan dahulu, lalu pertanyaan yang sudah terjawab dicoret. Wawancara selesai tepat waktu dan tidak banyak mengulang hal yang sama.',
'Nilai apa yang terutama tampak dari usulan Sari?',
['Kepatuhan pada daftar tanpa perubahan.','Keberanian menguasai seluruh percakapan.','Penghargaan kepada narasumber melalui kesediaan mendengarkan.','Persaingan untuk mengajukan pertanyaan terbanyak.'], ['C'],
'Hubungkan waktu mendengarkan dengan perubahan daftar pertanyaan.',
'Sari menghargai penjelasan narasumber dan menyesuaikan pertanyaan berdasarkan yang telah didengar. Efisiensi terjadi karena menyimak, bukan karena mendominasi atau mempertahankan daftar secara kaku.',
'Cari alasan pertanyaan dicoret dan akibatnya bagi percakapan.',
'Apakah pilihanmu menjelaskan mengapa mendengarkan penting bagi narasumber dan kelompok?',
['Daftar justru diubah sesuai informasi baru.','Sari meminta kelompok mendengarkan, bukan merebut percakapan.','Menyimak penjelasan menghargai narasumber dan mencegah pertanyaan berulang.','Jumlah pertanyaan terbanyak tidak menjadi tujuan kelompok.'],
'SEDANG: mengaitkan tindakan menyimak dengan penghargaan dan hasil wawancara.', 'Terutama dibatasi usulan Sari; bukan menilai seluruh keterampilan wawancara.', 'Penghargaan dalam percakapan dengan narasumber, bukan kritik karya teman.');
add(
'Dua regu bermain bentengan di halaman. Saat berlari, kaki Faris menyentuh garis batas luar, tetapi lawannya tidak melihat. Regu Faris hampir menang. Faris menghentikan langkah dan memberi tahu bahwa ia keluar batas. Regunya harus mengulang giliran. Beberapa teman mengeluh, tetapi permainan berikutnya berlangsung tanpa saling mencurigai.',
'Mengapa tindakan Faris mendukung amanat tentang sportivitas?',
['Karena mengulang giliran selalu membuat regunya menang.','Karena kejujuran dijaga meskipun merugikan peluang menang sesaat.','Karena aturan hanya berlaku ketika lawan melihat pelanggaran.','Karena keluhan teman membuktikan pengakuannya keliru.'], ['B'],
'Bandingkan kerugian giliran dengan keadaan permainan setelah pengakuan.',
'Faris mengutamakan kejujuran aturan ketika kemenangan dekat. Ia kehilangan keuntungan sesaat, tetapi membantu menjaga kepercayaan dalam permainan. Keberatan teman tidak mengubah nilai pengakuannya.',
'Timbang peluang menang yang dilepas dan kepercayaan yang terpelihara.',
'Apakah alasanmu tetap berlaku walaupun regu Faris belum tentu menang?',
['Tidak ada kepastian kemenangan setelah pengulangan.','Ia mengaku saat pelanggaran tidak dilihat dan keuntungan regu dipertaruhkan.','Faris menjalankan aturan tanpa bergantung pada pengawasan lawan.','Keluhan menunjukkan kekecewaan teman, bukan kesalahan nilai kejujuran.'],
'SEDANG: mengenali nilai melalui pertentangan hasil sesaat dan kepercayaan.', 'Tidak mengklaim semua kecurigaan pasti hilang selamanya; hasil hanya permainan berikutnya.', 'Sportivitas pengakuan pelanggaran dalam permainan.');
add(
'Di rumah baca, Kinan melihat buku dongeng berbahasa daerah jarang dipilih. Ia ingin menggantinya dengan komik kesukaannya. Setelah mendengar nenek seorang pengunjung membacakan dongeng itu, Kinan menemukan cerita yang menarik. Ia membuat penanda berisi ringkasan bahasa Indonesia dan mengajak teman membaca bersama. Buku lama tetap tersedia di rak.',
'Amanat yang paling sesuai dengan keputusan akhir Kinan adalah ....',
['Buku lama selalu lebih baik daripada seluruh buku baru.','Bahasa daerah hanya dapat dinikmati oleh orang yang sudah lanjut usia.','Pelestarian berarti melarang pembaca memilih komik.','Kenali warisan budaya dan carilah cara agar lebih mudah dinikmati.'], ['D'],
'Perhatikan cara Kinan membuka akses tanpa menyingkirkan bacaan lain.',
'Kinan berubah setelah mengenal isi dongeng. Ringkasan dan ajakan membaca membantu teman mengakses warisan bahasa daerah, bukan melarang komik atau menganggap semua buku lama lebih unggul.',
'Bandingkan rencana mengganti buku dengan tindakan membuat penanda ringkasan.',
'Apakah amanatmu menjaga budaya sambil memberi ruang bagi pilihan bacaan?',
['Cerita tidak membandingkan mutu seluruh buku lama dan baru.','Kinan dan teman anak-anak juga dapat menikmati dongeng.','Tidak ada larangan memilih komik.','Pengenalan isi diikuti bantuan ringkasan dan kegiatan membaca bersama.'],
'SEDANG: menyimpulkan pelestarian yang terbuka dari perubahan pandangan tokoh.', 'Ringkasan bahasa Indonesia merupakan bantuan akses, bukan penggantian seluruh teks asli.', 'Pelestarian bahasa melalui jembatan pemahaman, bukan sekadar pemajangan budaya.');
add(
'Laras datang terlambat ke latihan drama karena membantu ibunya mengantar adik berobat. Ia tidak sempat memberi kabar. Teman-temannya sudah menunggu untuk berlatih adegan bersama. Laras menjelaskan keadaannya, meminta maaf, dan mengusulkan waktu pengganti yang disetujui anggota. Ia juga menyimpan nomor ketua kelompok agar dapat mengabari jika ada hambatan lagi.',
'Pelajaran paling lengkap dari tindakan Laras adalah ....',
['Alasan keluarga membuat semua kesepakatan kelompok tidak berlaku.','Teman harus menerima perubahan jadwal tanpa diajak berbicara.','Keadaan mendesak perlu dijelaskan disertai usaha memulihkan kesepakatan.','Permintaan maaf sudah cukup sehingga latihan pengganti tidak diperlukan.'], ['C'],
'Jangan berhenti pada alasan terlambat; lihat langkah setelah penjelasannya.',
'Laras memiliki alasan penting, tetapi tetap memperhatikan waktu teman. Ia meminta maaf, menyepakati pengganti, dan menyiapkan cara memberi kabar. Amanatnya menggabungkan pengertian terhadap keadaan dengan tanggung jawab kepada kelompok.',
'Kelompokkan alasan keterlambatan, pemulihan saat ini, dan pencegahan pengulangan.',
'Apakah jawabanmu mengakui kebutuhan keluarga tanpa menghapus hak teman untuk diberi kabar?',
['Laras tetap berusaha memenuhi kembali kesepakatan.','Waktu pengganti disetujui anggota, tidak diputuskan sepihak.','Penjelasan diikuti maaf, pengganti, dan perbaikan komunikasi.','Ia menindaklanjuti permintaan maaf dengan latihan pengganti.'],
'SEDANG: menggabungkan alasan yang sah dan tanggung jawab memulihkan dampak.', 'Tidak menyalahkan bantuan kepada adik; yang diperbaiki adalah komunikasi dan kesepakatan.', 'Pemulihan janji kelompok dalam kebutuhan keluarga mendesak.');
add(
'Rafi yakin tanaman kacang akan tumbuh paling cepat jika disiram banyak setiap hari. Hasil pengamatan kelompok justru menunjukkan tanah yang terlalu basah membuat beberapa bibit membusuk. Rafi sempat enggan menulis hasil itu karena berbeda dari dugaannya. Akhirnya ia mencatat seluruh hasil dan mengusulkan percobaan baru dengan air secukupnya.',
'Nilai utama yang dapat dipelajari dari keputusan akhir Rafi adalah ....',
['Kejujuran terhadap hasil dan keterbukaan memperbaiki dugaan.','Kesetiaan pada dugaan pertama walaupun berbeda dari pengamatan.','Keberhasilan menyembunyikan bibit yang membusuk.','Keberanian mengganti catatan agar percobaan terlihat berhasil.'], ['A'],
'Bandingkan dugaan awal Rafi dengan data yang akhirnya ia tuliskan.',
'Rafi memilih mencatat hasil yang tidak mendukung keyakinannya lalu merencanakan perbaikan. Ia menunjukkan kejujuran dan keterbukaan belajar, bukan mempertahankan dugaan dengan mengubah data.',
'Pisahkan dugaan dari pengamatan, kemudian nilai tanggapan Rafi terhadap perbedaannya.',
'Apakah pilihanmu menghargai data yang mengecewakan sekaligus usaha belajar berikutnya?',
['Pencatatan seluruh hasil dan percobaan baru menunjukkan kedua nilai itu.','Ia tidak memaksakan dugaan awal setelah melihat hasil.','Bibit membusuk tetap masuk hasil, bukan disembunyikan.','Catatan tidak diubah untuk membuat gambaran keberhasilan palsu.'],
'SEDANG: menyimpulkan integritas belajar dari perubahan sikap terhadap bukti.', 'Yang diuji nilai tokoh, bukan pengetahuan ilmiah tentang takaran air.', 'Kejujuran hasil pengamatan berbeda dari sportivitas dan atribusi karya.');
add(
'Pak Wira menyediakan kotak saran tanpa nama di kelas. Setelah membaca saran agar papan tulis dibersihkan sebelum pelajaran, Damar merasa tersindir karena ia petugas hari itu. Ia hendak mencari penulisnya. Namun, ia melihat bekas tulisan kemarin masih sulit dibaca. Damar membasahi lap dan membersihkan papan. Keesokan hari ia mengingatkan pasangannya memeriksa papan bersama.',
'Amanat yang paling tepat berdasarkan perubahan Damar adalah ....',
['Setiap kritik harus dicari penulisnya sebelum dipertimbangkan.','Kritik tanpa nama pasti bertujuan mempermalukan.','Kesalahan petugas sebaiknya ditutupi oleh teman.','Nilailah isi masukan dan gunakan yang benar untuk memperbaiki pekerjaan.'], ['D'],
'Cari bukti yang membuat Damar beralih dari merasa tersindir menjadi bertindak.',
'Damar memeriksa keadaan papan dan menemukan masukan itu beralasan. Ia memperbaiki pekerjaannya serta mengajak pemeriksaan bersama. Pesannya ialah menilai isi kritik, bukan memburu penulis atau menolak semua kritik anonim.',
'Lacak perasaan awal, pemeriksaan fakta, dan perubahan kebiasaan Damar.',
'Apakah simpulanmu tetap memeriksa kebenaran masukan, bukan menerima semua kritik tanpa berpikir?',
['Damar memperbaiki papan tanpa mengetahui penulis saran.','Keadaan papan membuktikan masukan memiliki dasar.','Ia membersihkan bekas tulisan, bukan menyembunyikannya.','Pemeriksaan papan diikuti tindakan perbaikan yang relevan.'],
'SEDANG: menafsirkan perubahan emosi menuju penerimaan kritik berbasis bukti.', 'Pilihan benar mensyaratkan masukan yang benar, bukan kepatuhan mutlak pada kritik anonim.', 'Penerimaan kritik pada tugas sendiri, berbeda dari memberi saran kepada pembaca puisi.');
add(
'Sekolah mengadakan hari berbagi keterampilan. Hana ingin menampilkan cara membuat roti keluarganya. Temannya membawa permainan papan dari daerah asalnya, sedangkan yang lain memperagakan simpul tali. Hana semula merasa stan selain makanan tidak menarik. Setelah mencoba permainan dan belajar simpul, ia membantu menuliskan petunjuk untuk kedua stan itu.',
'Nilai yang paling kuat tampak dari perubahan Hana adalah ....',
['Kewajiban menyukai semua keterampilan dengan kadar yang sama.','Keterbukaan menghargai kemampuan yang berbeda dari kesukaannya.','Keinginan mengganti keterampilan teman dengan keterampilan sendiri.','Keyakinan bahwa keterampilan baru selalu lebih baik daripada tradisi keluarga.'], ['B'],
'Perhatikan apa yang dilakukan Hana setelah mengenal kegiatan di luar minat awalnya.',
'Hana belajar bahwa keterampilan yang berbeda juga bernilai dan membantu teman menjelaskannya. Menghargai tidak berarti wajib mempunyai kesukaan yang sama atau merendahkan tradisi keluarganya.',
'Bandingkan penilaian sebelum mencoba dengan bantuan setelah mencoba.',
'Apakah jawabanmu membedakan menghargai perbedaan dari kewajiban menyukai semuanya?',
['Cerita tidak mengukur tingkat kesukaan Hana pada setiap stan.','Ia mencoba, belajar, dan membantu keterampilan yang awalnya diremehkan.','Hana membantu petunjuk stan teman, bukan menggantinya.','Cara membuat roti keluarga tidak dinyatakan lebih rendah.'],
'SEDANG: membedakan penghargaan keberagaman dari penyeragaman selera.', 'Tidak menuntut pengetahuan asal permainan atau teknik simpul.', 'Keterbukaan lintas keterampilan pada kegiatan berbagi.');
add(
'Joko ingin membeli bola baru dari uang tabungannya. Ketika bola kelas bocor, beberapa teman meminta ia membayar seluruh pengganti karena tabungannya paling banyak. Joko menawarkan sebagian uang yang mampu ia sisihkan. Ia juga mengajak teman memperbaiki bola lama bersama penjaga sekolah sebelum memutuskan membeli. Teman-temannya setuju ikut menyumbang sesuai kemampuan.',
'Amanat yang paling sesuai dengan penyelesaian masalah tersebut adalah ....',
['Orang yang menabung paling banyak wajib membayar seluruh kebutuhan bersama.','Membantu berarti harus menghabiskan tabungan pribadi.','Kebutuhan bersama dapat diatasi lewat kerja sama tanpa membebani satu orang saja.','Barang bocor harus langsung dibuang tanpa diperiksa.'], ['C'],
'Lihat bagaimana beban dibagi dan pilihan perbaikan dipertimbangkan.',
'Joko bersedia membantu dengan batas yang mampu ia tanggung dan mengajak semua berperan. Mereka memeriksa kemungkinan memperbaiki sebelum membeli. Kerja sama bukan pemaksaan seluruh beban kepada pemilik tabungan terbanyak.',
'Identifikasi usulan awal yang timpang dan kesepakatan akhir yang membagi tanggung jawab.',
'Apakah amanatmu tetap memberi ruang bagi kemampuan pribadi serta kewajiban bersama?',
['Permintaan awal diubah menjadi sumbangan bersama.','Joko hanya menawarkan bagian yang mampu disisihkan.','Perbaikan dan sumbangan sesuai kemampuan melibatkan banyak pihak.','Bola akan diperiksa untuk diperbaiki terlebih dahulu.'],
'SEDANG: menyimpulkan kerja sama yang adil dari negosiasi beban.', 'Tidak menyatakan sumbangan uang wajib atau menyamakan semua kemampuan.', 'Batas bantuan pribadi dalam kebutuhan barang bersama.');
add(
'Dalam kerja bakti, Awan mengumpulkan daun kering dengan cepat lalu hendak pulang. Ia melihat kelompok lain masih mengangkut karung ke tempat kompos. Daerah yang ia bersihkan memang sudah rapi, tetapi jalur menuju kompos tertutup ranting. Awan memindahkan ranting bersama dua teman sehingga karung dapat lewat. Sesudah semua alat dikembalikan, mereka pulang bersama.',
'Apa amanat yang dapat disimpulkan dari keputusan Awan untuk tetap membantu?',
['Keberhasilan kerja bersama juga bergantung pada kelancaran tugas anggota lain.','Setiap orang harus mengambil alih seluruh tugas teman.','Bagian yang paling cepat selesai selalu paling penting.','Kerja bakti baru bernilai jika semua orang melakukan pekerjaan yang sama.'], ['A'],
'Perhatikan hubungan jalur yang dibersihkan dengan pekerjaan pengangkut karung.',
'Awan melihat hambatan yang memengaruhi penyelesaian kerja bersama, lalu membantu mengatasinya. Ia tidak mengambil semua tugas atau menyamakan seluruh pekerjaan; ia mendukung kelancaran bagian lain.',
'Hubungkan keadaan jalur, kebutuhan pengangkut, dan tindakan tambahan Awan.',
'Apakah pilihanmu menerangkan manfaat memindahkan ranting bagi anggota yang berbeda tugas?',
['Jalur yang lancar membantu pekerjaan pengangkutan selesai.','Awan mengatasi hambatan bersama, bukan mengerjakan seluruh peran.','Kecepatan bagiannya tidak dipakai sebagai ukuran terpenting.','Tugas tetap berbeda: mengumpulkan, membuka jalur, dan mengangkut.'],
'SEDANG: melihat saling ketergantungan antartugas dari tindakan sukarela.', 'Tidak mengharuskan anak mengangkat beban berat; tindakan Awan memindahkan ranting bersama teman.', 'Gotong royong mengatasi hambatan lintas bagian kerja.');
add(
'Wulan menulis cerita tentang tetangganya yang sering membetulkan sepeda anak-anak tanpa meminta bayaran. Ia ingin menambahkan adegan tetangga itu membagikan sepeda baru supaya ceritanya lebih mengharukan. Setelah membaca ulang catatan wawancara, Wulan menghapus adegan tambahan itu. Ia memperjelas cara tetangganya mengajari anak menambal ban, yang benar-benar pernah terjadi.',
'Nilai utama yang mendasari perbaikan tulisan Wulan adalah ....',
['Kebebasan menambahkan kejadian pada laporan nyata agar menarik.','Keharusan meniadakan semua bagian yang mengharukan.','Keinginan menyamakan setiap kisah tetangga.','Kejujuran menggambarkan kebaikan berdasarkan kejadian yang dapat dipertanggungjawabkan.'], ['D'],
'Cerita Wulan bersumber dari wawancara tentang orang nyata; bandingkan adegan rekaan dan catatan.',
'Wulan menghindari membesar-besarkan kebaikan dengan kejadian yang tidak tercatat. Ia tetap dapat membuat tulisan menarik lewat penjelasan tindakan nyata, yaitu mengajarkan tambal ban.',
'Tentukan fungsi catatan wawancara sebagai pembatas kejadian yang boleh dilaporkan.',
'Apakah jawabanmu menjaga fakta tanpa menganggap tulisan jujur harus membosankan?',
['Dalam kisah berdasarkan wawancara ini, tambahan kejadian tidak dapat dipertanggungjawabkan.','Bagian menyentuh tetap boleh ada jika sesuai fakta.','Tidak ada tuntutan menyamakan pengalaman semua tetangga.','Penghapusan adegan rekaan dan penguatan kejadian nyata menjaga kejujuran.'],
'SEDANG: menafsirkan integritas penulisan lewat pemilihan detail.', 'Konteks orang nyata dan wawancara membedakan tulisan ini dari dongeng fiksi bebas.', 'Kejujuran representasi narasumber, bukan data percobaan.');
add(
'Ketika latihan tari, Rika salah mengingat urutan gerakan. Seno ingin memutar ulang rekaman kesalahan itu di grup kelas sebagai lelucon. Intan menahannya dan mengajak Rika melihat rekaman hanya bersama pelatih untuk memperbaiki gerakan. Rika setuju. Pada latihan berikutnya, ia lebih lancar dan tetap berani tampil bersama kelompok.',
'Amanat yang paling sesuai dengan tindakan Intan adalah ....',
['Semua rekaman latihan harus dihapus walaupun dibutuhkan pelatih.','Gunakan kesalahan sebagai bahan belajar tanpa menjadikannya bahan mempermalukan.','Teman yang salah sebaiknya tidak ikut tampil lagi.','Lelucon selalu lebih penting daripada perasaan orang yang direkam.'], ['B'],
'Bandingkan dua tujuan penggunaan rekaman yang sama.',
'Intan tidak menolak kegunaan rekaman. Ia mengarahkannya untuk belajar dengan persetujuan Rika, bukan mengejek di grup. Cara itu membantu perbaikan tanpa merusak keberanian tampil.',
'Pisahkan penggunaan untuk lelucon publik dari peninjauan terbatas bersama pelatih.',
'Apakah amanatmu melindungi martabat Rika sekaligus memungkinkan perbaikan gerak?',
['Rekaman masih digunakan secara terbatas untuk belajar.','Intan menjaga perasaan dan mengarahkan rekaman menjadi alat perbaikan.','Rika tetap berlatih dan tampil bersama.','Tujuan mempermalukan ditolak demi pembelajaran yang menghargai Rika.'],
'SEDANG: membedakan kegunaan alat dari cara penggunaan yang merendahkan.', 'Persetujuan Rika dan pembatasan penonton dinyatakan; tidak melarang semua rekaman.', 'Etika rekaman kesalahan berbeda dari privasi penerima bantuan.');
add(
'Yasa menjadi pemandu kunjungan ke kebun sekolah. Ia belum mengetahui nama satu tanaman. Seorang tamu menunggu jawabannya. Yasa mengatakan bahwa ia perlu memeriksa label dan bertanya kepada pengelola kebun. Setelah mendapat jawaban, ia kembali menemui tamu itu. Sepulang kunjungan, ia menambahkan nama tanaman tersebut ke catatan panduannya.',
'Pilih semua simpulan nilai yang didukung cerita. Jawaban benar dapat lebih dari satu.',
['Mengakui batas pengetahuan merupakan bagian dari kejujuran.','Pemandu yang baik harus menjawab cepat meskipun mengarang.','Mencari informasi yang benar adalah bentuk tanggung jawab kepada tamu.','Pengalaman belum tahu dapat dipakai untuk memperbaiki persiapan.'], ['A','C','D'],
'Perhatikan pengakuan Yasa, caranya memastikan jawaban, dan catatan setelah kunjungan.',
'Yasa jujur tentang ketidaktahuannya, menuntaskan kebutuhan tamu melalui pemeriksaan, dan belajar untuk tugas berikutnya. Kecepatan tidak dipilih dengan mengorbankan kebenaran.',
'Uji tiga tahap: sikap saat belum tahu, usaha memperoleh jawaban, dan tindak lanjut belajar.',
'Apakah pilihanmu menilai tindakan mencari jawaban, bukan menganggap belum tahu sebagai kelalaian pasti?',
['Yasa menyatakan perlu memeriksa sebelum menjawab.','Ia tidak mengarang jawaban demi kecepatan.','Ia mencari kepastian dan kembali kepada penanya.','Catatan panduan ditambah untuk kunjungan selanjutnya.'],
'SEDANG: menghubungkan tiga tindakan dengan nilai yang saling melengkapi.', 'Tidak ada klaim bahwa semua ketidaktahuan dapat dimaklumi tanpa tindak lanjut.', 'Kerendahan hati intelektual dalam layanan pemanduan.');
add(
'Kelompok Nela memilih gambar untuk poster hemat listrik. Gambar buatan Nela paling disukai, tetapi tulisan pada gambarnya sulit dibaca dari jauh. Danu mengusulkan memakai gambar Nela dengan huruf rancangan Lala yang lebih jelas. Nela mula-mula kecewa, lalu mencoba perpaduan itu. Setelah diuji di ujung kelas, pesannya terbaca dan ketiga nama dicantumkan.',
'Pilih semua amanat yang sesuai. Jawaban benar dapat lebih dari satu.',
['Karya yang paling disukai tidak boleh diperbaiki oleh kelompok.','Utamakan tujuan bersama ketika menilai usulan perbaikan karya.','Menggabungkan kelebihan anggota dapat menghasilkan karya yang lebih berguna.','Orang yang gambarnya dipakai berhak menghapus nama penyumbang tulisan.'], ['B','C'],
'Gunakan tujuan poster dan pencantuman tiga nama sebagai dasar penilaian.',
'Tujuan poster ialah menyampaikan pesan yang terbaca. Perpaduan gambar dan huruf memenuhi tujuan itu dengan mengakui semua kontribusi. Popularitas gambar tidak meniadakan perlunya perbaikan.',
'Bandingkan rasa kecewa pribadi dengan hasil uji keterbacaan dan pembagian penghargaan.',
'Apakah amanatmu menempatkan keterbacaan dan penghargaan kontribusi di atas gengsi pembuat?',
['Gambar yang disukai tetap memiliki kelemahan tulisan.','Nela menerima perubahan demi pesan poster yang terbaca.','Gambar dan huruf dari anggota berbeda saling melengkapi.','Tiga nama dicantumkan, bukan dihapus.'],
'SEDANG: menimbang tujuan produk bersama dan penerimaan revisi.', 'Perbaikan tidak mengganti seluruh gambar Nela; sumbangannya tetap diakui.', 'Kolaborasi desain berdasarkan uji keterbacaan.');
add(
'Saat banjir kecil menggenangi gang, Fikri menawarkan membantu Pak Salim memindahkan buku dari lantai bawah. Pak Salim meminta buku foto keluarga ditaruh di kotak tertutup dan tidak dibuka. Fikri penasaran, tetapi mengikuti permintaan itu. Ia memindahkan kotak bersama kakaknya ke tempat kering, lalu memberi tahu Pak Salim lokasi penyimpanannya.',
'Pilih semua amanat yang didukung tindakan Fikri. Jawaban benar dapat lebih dari satu.',
['Bantuan memberi hak untuk memeriksa seluruh barang penerima.','Rasa ingin tahu selalu harus dipenuhi sebelum pekerjaan selesai.','Barang pribadi boleh dipamerkan jika berhasil diselamatkan.','Membantu orang lain tetap harus menghormati batas dan amanahnya.'], ['D'],
'Perhatikan permintaan tentang kotak tertutup dan cara Fikri menanggapinya.',
'Fikri menolong tanpa mengambil kebebasan membuka barang pribadi. Ia mengikuti amanah dan melaporkan lokasi kotak. Tiga pilihan lain justru menghapus batas yang diminta pemilik.',
'Jadikan izin pemilik sebagai ukuran, bukan besarnya rasa ingin tahu penolong.',
'Apakah pilihanmu tetap melindungi isi pribadi meskipun Fikri telah berjasa membantu?',
['Pak Salim membatasi bantuan dengan larangan membuka kotak.','Fikri menahan keingintahuan demi amanah.','Tidak ada izin memamerkan foto keluarga.','Kotak dipindahkan tertutup dan lokasinya dilaporkan.'],
'SEDANG: menyimpulkan batas etis dalam bantuan; MA satu kunci disengaja.', 'Banjir kecil dan pendampingan kakak tidak mengarahkan anak memasuki arus berbahaya.', 'Amanah barang pribadi dalam bantuan, berbeda dari bantuan uang dan publikasi foto.');
add(
'Kelas mengadakan pertukaran bibit. Adit membawa bibit cabai yang daunnya berlubang. Ia dapat menaruhnya di antara bibit sehat tanpa memberi tahu siapa pun. Sebaliknya, ia memasang keterangan kondisi daun dan meminta saran perawatan. Sinta, yang bersedia merawatnya, memilih bibit itu setelah membaca keterangan. Adit memberikan juga catatan penyiraman yang pernah ia lakukan.',
'Pilih semua nilai yang nyata didukung keputusan Adit. Jawaban benar dapat lebih dari satu.',
['Keterbukaan tentang keadaan barang yang diberikan.','Kepedulian agar penerima dapat mengambil keputusan dengan informasi cukup.','Keinginan memaksa semua peserta mengambil bibit rusak.','Usaha menutupi kekurangan melalui catatan palsu.'], ['A','B'],
'Hubungkan keterangan kondisi dengan kebebasan Sinta memilih.',
'Adit tidak menyembunyikan daun berlubang. Keterangan dan catatan perawatan membantu Sinta memilih secara sadar serta melanjutkan perawatan. Ia tidak memaksa atau membuat catatan palsu.',
'Periksa apa yang diungkapkan pemberi dan bagaimana penerima menentukan pilihannya.',
'Apakah jawabanmu membedakan memberi informasi dari menjamin bibit pasti pulih?',
['Kondisi daun ditulis terbuka pada bibit.','Sinta membaca keterangan sebelum bersedia merawat.','Sinta memilih dengan sukarela, bukan dipaksa.','Catatan berasal dari penyiraman yang pernah dilakukan, bukan pemalsuan.'],
'SEDANG: menghubungkan kejujuran informasi dan hak memilih penerima.', 'Tidak menafsirkan daun berlubang sebagai penyakit tertentu atau menjamin kesembuhan.', 'Transparansi kondisi barang dalam pertukaran bibit.');
add(
'Rombongan pramuka menemukan jalur taman dipenuhi bungkus makanan. Tio ingin menulis bahwa kelompok lain pasti penyebabnya karena tadi berada di sana. Prita mengingatkan bahwa mereka tidak melihat siapa yang membuang sampah. Mereka membersihkan jalur dengan sarung tangan dan melaporkan lokasi sampah kepada pembina tanpa menyebut pelaku yang belum diketahui.',
'Tentukan apakah pesan berikut didukung atau tidak didukung oleh penyelesaian cerita.',
['Kepedulian lingkungan dapat dilakukan tanpa menuduh pihak yang belum terbukti.','Orang yang berada dekat sampah pasti orang yang membuangnya.','Membersihkan sampah berarti harus merahasiakan kejadiannya dari pembina.','Kemarahan membolehkan kita menyebut siapa pun sebagai pelaku.'], ['Didukung','Tidak didukung','Tidak didukung','Tidak didukung'],
'Bedakan informasi tentang lokasi dengan kepastian tentang pelaku.',
'Kelompok membersihkan dan melapor, tetapi tidak menyatakan pelaku tanpa bukti. Kepedulian lingkungan berjalan bersama sikap adil terhadap orang lain.',
'Telusuri hal yang mereka ketahui, hal yang belum diketahui, dan tindakan yang tetap bisa dilakukan.',
'Apakah penilaianmu menahan tuduhan tanpa menghalangi pembersihan dan pelaporan?',
['Mereka membantu lingkungan sambil menghindari tuduhan tak berdasar.','Keberadaan di lokasi tidak membuktikan tindakan membuang.','Lokasi sampah justru dilaporkan kepada pembina.','Emosi tidak memberikan bukti identitas pelaku.'],
'SEDANG: memisahkan tindakan peduli dari penetapan kesalahan tanpa bukti.', 'Sampah dibatasi bungkus makanan dan ditangani dengan sarung tangan; bukan benda berbahaya.', 'Keadilan dalam dugaan pelaku pencemaran.', ['Didukung','Tidak didukung']);
add(
'Mira menjadi ketua diskusi buku. Deni belum berbicara karena teman lain selalu menyela. Mira mengusulkan satu orang berbicara sampai selesai, lalu memberikan giliran kepada Deni. Ketika pendapat Deni berbeda, Mira meminta contoh bagian buku yang mendukungnya. Pendapat itu dibahas bersama, bukan langsung disetujui hanya karena Deni belum mendapat giliran.',
'Kelompokkan tindakan berikut menurut kesesuaiannya dengan nilai musyawarah dalam cerita.',
['Memberi Deni kesempatan menyampaikan pendapat tanpa disela.','Meminta alasan dari pendapat yang berbeda.','Membahas pendapat berdasarkan contoh dalam buku.','Mewajibkan semua anggota setuju dengan Deni sebagai ganti keterlambatan gilirannya.'], ['Sesuai','Sesuai','Sesuai','Tidak sesuai'],
'Kesempatan bicara dan penerimaan isi pendapat merupakan dua hal yang berbeda.',
'Musyawarah memberi kesempatan yang adil dan mempertimbangkan alasan. Memberi giliran kepada Deni tidak berarti seluruh pendapatnya harus diterima tanpa pembahasan.',
'Pisahkan aturan berbicara dari cara kelompok menilai alasan.',
'Apakah labelmu menjaga hak berbicara tanpa menghilangkan pemeriksaan isi pendapat?',
['Aturan tanpa sela memulihkan kesempatan Deni.','Permintaan alasan membantu pembahasan yang bertanggung jawab.','Contoh teks menjadi dasar pertimbangan bersama.','Cerita menolak persetujuan otomatis sebagai ganti giliran.'],
'SEDANG: membedakan kesetaraan partisipasi dan persetujuan terhadap gagasan.', 'Sesuai berarti sejalan dengan musyawarah yang dicontohkan, bukan setiap orang harus sepakat.', 'Musyawarah berbasis alasan, berbeda dari seleksi peserta berkebutuhan akses.', ['Sesuai','Tidak sesuai']);
add(
'Sudah tiga sore Pak Darsa mengajari Iqbal membuat layang-layang. Pada percobaan pertama, rangkanya miring. Iqbal hampir membuangnya, tetapi Pak Darsa menunjukkan satu ikatan yang longgar. Iqbal memperbaiki ikatan, mencatat letaknya, dan mencoba lagi. Layang-layang belum terbang tinggi, tetapi tidak berputar seperti sebelumnya. Mereka sepakat memeriksa keseimbangannya esok hari.',
'Tentukan apakah simpulan berikut didukung atau tidak didukung cerita.',
['Belajar memerlukan kesediaan menerima petunjuk dan memperbaiki bagian yang keliru.','Kemajuan kecil dapat dihargai walaupun tujuan akhir belum tercapai.','Kegagalan pertama membuktikan Iqbal tidak mungkin mampu membuat layang-layang.','Mencatat perbaikan dapat membantu langkah belajar berikutnya.'], ['Didukung','Didukung','Tidak didukung','Didukung'],
'Bandingkan keadaan sebelum dan sesudah satu ikatan diperbaiki.',
'Iqbal menerima petunjuk, memperbaiki ikatan, dan memperoleh kemajuan terbatas. Catatan serta rencana memeriksa keseimbangan menunjukkan belajar berlanjut; kegagalan awal bukan bukti ketidakmampuan tetap.',
'Temukan bukti kemajuan lalu bedakan kemajuan itu dari keberhasilan penuh.',
'Apakah kamu menghargai layang-layang yang tidak lagi berputar tanpa menyatakan sudah sempurna?',
['Ia mengubah ikatan setelah menerima penjelasan Pak Darsa.','Belum tinggi, tetapi gerak yang berputar sudah teratasi.','Percobaan berikutnya membaik sehingga simpulan tidak mungkin mampu keliru.','Letak ikatan dicatat dalam proses perbaikan berlanjut.'],
'SEDANG: menafsirkan kemajuan parsial serta sikap terhadap bimbingan.', 'Tidak menyamakan belum terbang tinggi dengan keberhasilan penuh.', 'Ketekunan mengevaluasi kemajuan parsial pada kerajinan.', ['Didukung','Tidak didukung']);
add(
'Niken diminta mengantar pesan latihan kepada teman yang tidak masuk sekolah. Ia baru ingat setelah makan malam, ketika waktu kunjungan sudah terlalu larut. Niken meminta bantuan ibunya menghubungi orang tua temannya. Pesan tersampaikan, lalu Niken menyiapkan daftar pengingat agar tugas serupa tidak terlupa. Esok hari ia memberi tahu ketua kelompok bahwa pesan terlambat disampaikan.',
'Tentukan apakah setiap penilaian sesuai atau tidak sesuai dengan nilai tanggung jawab dalam cerita.',
['Niken sebaiknya berpura-pura sudah menyampaikan pesan sejak siang.','Mencari cara yang pantas untuk menyampaikan pesan merupakan usaha memperbaiki kelalaian.','Daftar pengingat menunjukkan upaya mencegah kelalaian terulang.','Pesan yang akhirnya sampai membuktikan keterlambatan tidak perlu diakui.'], ['Tidak sesuai','Sesuai','Sesuai','Tidak sesuai'],
'Lihat perbaikan saat malam dan pengakuan pada hari berikutnya.',
'Niken tetap menyampaikan pesan dengan bantuan orang tua, membuat pengingat, dan jujur tentang keterlambatannya. Tercapainya hasil tidak membenarkan kebohongan tentang proses.',
'Nilai secara terpisah penyelesaian tugas, pencegahan, dan keterbukaan tentang keterlambatan.',
'Apakah jawabanmu tidak menghapus kelalaian hanya karena pesan akhirnya diterima?',
['Berpura-pura menutupi keterlambatan yang nyata.','Bantuan ibu memungkinkan pesan tersampaikan tanpa kunjungan terlalu malam.','Pengingat ditujukan untuk tugas serupa berikutnya.','Niken justru memberi tahu ketua tentang keterlambatan.'],
'SEDANG: mengaitkan pemulihan kelalaian, pencegahan, dan kejujuran proses.', 'Saluran komunikasi melalui orang tua menjaga kepantasan waktu; tidak menganjurkan kunjungan malam.', 'Kelalaian penyampaian pesan dan pencegahan, bukan keterlambatan karena keadaan darurat.', ['Sesuai','Tidak sesuai']);
// 1871–1880: enam PG, dua MA, dua kategori; konflik nilai dan konsekuensi.
add(
'Panitia kelas hanya memiliki uang untuk mencetak satu paket buku cerita berhuruf besar atau membeli hiasan panggung. Hiasan akan membuat acara tampak meriah. Rena mengingatkan bahwa Arum, yang sulit membaca huruf kecil, belum dapat memakai buku yang tersedia. Ia mengusulkan mencetak paket huruf besar dan membuat hiasan sederhana dari bahan sisa. Panitia menyetujui setelah menghitung kebutuhan, dan Arum dapat ikut membaca dalam acara.',
'Amanat yang paling kuat dari penyelesaian konflik tersebut adalah ....',
['Kemegahan acara harus diutamakan agar semua peserta bangga.','Keadilan berarti setiap kebutuhan menerima biaya yang sama persis.','Dalam keterbatasan, dahulukan akses berpartisipasi sambil mencari cara memenuhi kebutuhan lain.','Kebutuhan hiasan tidak pernah mempunyai nilai dalam kegiatan bersama.'], ['C'],
'Pertimbangkan perbedaan antara membuat acara lebih meriah dan memungkinkan seseorang ikut membaca.',
'Panitia mendahulukan kebutuhan yang menentukan partisipasi Arum, tetapi tidak membuang tujuan keindahan: hiasan dibuat dari bahan sisa. Amanatnya menggabungkan prioritas akses dan kreativitas mengelola sumber terbatas.',
'Timbang akibat tiap penggunaan uang, lalu periksa bagaimana alternatif menjaga tujuan lain.',
'Apakah pilihanmu menjelaskan prioritas tanpa menganggap kebutuhan semua orang identik atau hiasan selalu sia-sia?',
['Kemegahan saja tidak mengatasi hambatan membaca Arum.','Pembagian uang sama persis belum tentu menyediakan paket yang dibutuhkan untuk akses.','Keputusan membuka partisipasi dan alternatif hiasan mempertahankan dua kepentingan.','Panitia tetap membuat hiasan, sehingga nilai keindahan tidak ditolak mutlak.'],
'SULIT: mengintegrasikan keadilan akses, kelangkaan dana, dan solusi yang menjaga tujuan kedua.', 'Hambatan baca huruf kecil dinyatakan; tidak perlu mendiagnosis kondisi Arum.', 'Konflik akses dan kemeriahan pada alokasi uang, bukan giliran antrean.');
add(
'Teman dekat Nara, Viko, menyalin bagian laporan dari situs tanpa mencantumkan sumber. Besok laporan kelompok akan dinilai. Viko meminta Nara diam agar kelompok tidak kehilangan nilai. Nara mengajaknya menemui anggota lain, menandai bagian salinan, dan meminta waktu kepada guru untuk memperbaikinya. Nilai tepat waktu mungkin berkurang, tetapi laporan akhir mencantumkan sumber dan penjelasan yang mereka pahami sendiri.',
'Mengapa tindakan Nara lebih mencerminkan kesetiaan yang bertanggung jawab daripada menuruti permintaan Viko?',
['Ia membantu teman memperbaiki kesalahan sambil menjaga kejujuran hasil bersama.','Ia memastikan kelompok bebas dari seluruh konsekuensi keterlambatan.','Ia menempatkan persahabatan sebagai alasan untuk menghapus aturan sumber.','Ia membuktikan bahwa teman yang bersalah harus dikeluarkan dari kelompok.'], ['A'],
'Kesetiaan dapat berupa bantuan memperbaiki kesalahan, bukan persetujuan atas setiap permintaan.',
'Nara tidak meninggalkan Viko, tetapi juga tidak melindungi penyalinan tanpa sumber. Ia melibatkan kelompok dan guru dalam perbaikan serta menerima kemungkinan konsekuensi. Inilah kesetiaan yang tidak mengorbankan integritas.',
'Bandingkan konsekuensi diam dengan konsekuensi membantu revisi secara terbuka.',
'Apakah alasanmu menjaga hubungan sekaligus kejujuran tanpa menjanjikan bebas pengurangan nilai?',
['Nara mendampingi perbaikan alih-alih membenarkan atau meninggalkan teman.','Cerita menyebut kemungkinan nilai tepat waktu berkurang.','Sumber akhirnya dicantumkan sehingga aturan justru dipulihkan.','Tidak ada pengeluaran Viko; perbaikan dilakukan bersama.'],
'SULIT: menginferensi kesetiaan etis dari benturan loyalitas, integritas, dan konsekuensi penilaian.', 'Menyalin tanpa sumber dinyatakan jelas; tidak menilai sekadar kemiripan kalimat.', 'Konflik loyalitas teman dan integritas karya kelompok.');
add(
'Kelas ingin mengunggah foto penyerahan bantuan kepada keluarga korban kebakaran. Menurut Sela, foto wajah penerima akan membuat lebih banyak orang menyumbang. Bu Ratri menyampaikan bahwa salah satu keluarga meminta wajah dan nama mereka tidak dipublikasikan. Sela kemudian mengusulkan laporan jumlah barang, foto paket, dan ajakan menyumbang tanpa identitas keluarga. Teman-temannya memilih cara itu meskipun tampilannya dianggap kurang mengharukan.',
'Amanat yang paling tepat dari keputusan tersebut adalah ....',
['Bantuan tidak perlu dilaporkan kepada siapa pun.','Niat baik membolehkan semua cara selama sumbangan meningkat.','Permintaan privasi hanya perlu dihormati jika tidak mengurangi daya tarik laporan.','Mengajak orang berbuat baik tetap harus menjaga martabat dan persetujuan penerima.'], ['D'],
'Pikirkan cara laporan tetap terbuka tanpa melanggar permintaan keluarga.',
'Kelompok tetap mengajak berdonasi dan melaporkan barang, tetapi menahan identitas yang tidak diizinkan. Tujuan baik tidak membenarkan pengorbanan martabat penerima demi daya tarik emosional.',
'Pisahkan kebutuhan pertanggungjawaban bantuan dari keinginan menampilkan wajah penerima.',
'Apakah simpulanmu menjaga pelaporan dan privasi sekaligus, bukan menghapus salah satunya?',
['Jumlah barang dan foto paket tetap dilaporkan.','Permintaan keluarga menjadi batas cara penggalangan bantuan.','Privasi tetap dihormati walaupun tampilan kurang mengharukan.','Alternatif menjaga tujuan bantuan tanpa publikasi identitas yang ditolak.'],
'SULIT: mengintegrasikan tujuan sosial, transparansi, privasi, dan biaya daya tarik publikasi.', 'Permintaan tidak dipublikasikan eksplisit; tidak mengasumsikan semua foto bantuan selalu dilarang.', 'Konflik penggalangan bantuan dengan privasi penerima.');
add(
'Dalam pemilihan peserta lomba mendongeng, suara Aji paling kuat, sedangkan Leman memiliki alur cerita yang lebih jelas tetapi berbicara pelan. Ketua kelas ingin langsung memilih Aji karena penonton tahun lalu sulit mendengar peserta. Diah mengusulkan uji singkat dengan pengeras suara yang memang akan dipakai saat lomba, memakai kriteria sama untuk semua calon. Hasilnya, suara keduanya terdengar jelas dan Leman terpilih berdasarkan penilaian keseluruhan.',
'Nilai yang paling tepat mendasari usulan Diah adalah ....',
['Membantu calon yang disukai dengan mengubah kriteria setelah hasil keluar.','Keadilan menilai kemampuan dalam kondisi yang relevan, bukan berpegang pada satu kesan awal.','Menghapus seluruh kriteria agar setiap calon menang.','Menganggap suara keras tidak pernah berguna dalam mendongeng.'], ['B'],
'Perhatikan kesesuaian alat uji dengan kondisi lomba dan kesamaan kriteria bagi calon.',
'Diah tidak menjamin kemenangan Leman. Ia mengusulkan penilaian setara dalam kondisi lomba yang nyata sehingga kekuatan suara tanpa alat bukan satu-satunya dasar. Keputusan akhir mempertimbangkan kemampuan keseluruhan.',
'Bandingkan dasar pemilihan awal dengan prosedur uji yang berlaku sama bagi semua.',
'Apakah alasanmu tetap benar jika hasil uji ternyata memenangkan Aji?',
['Kriteria sama ditetapkan untuk semua, bukan diubah demi calon tertentu.','Alat yang benar-benar digunakan dan kriteria setara membuat penilaian relevan.','Kriteria tetap ada dan hanya satu peserta terpilih.','Suara tetap dinilai, tetapi dengan kondisi alat yang sesuai lomba.'],
'SULIT: menilai keadilan prosedural dengan membedakan penyesuaian kondisi dan keberpihakan hasil.', 'Ketersediaan pengeras suara lomba dinyatakan, bukan diasumsikan sebagai fasilitas tambahan khusus.', 'Keadilan seleksi melalui prosedur relevan, berbeda dari pembiayaan akses baca.');
add(
'Panitia bazar menjanjikan keuntungan untuk memperbaiki rak rumah baca. Menjelang penutupan, sebagian kue masih tersisa. Rendi ingin mengganti label tanggal agar dapat dijual besok seolah baru dibuat, sebab uang perbaikan rak belum cukup. Wati menolak. Ia meminta guru membantu memeriksa kelayakan kue dan memberi keterangan jujur jika masih boleh dijual. Mereka juga mengumumkan kekurangan dana dan rencana bazar berikutnya.',
'Amanat paling kuat dari sikap Wati adalah ....',
['Tujuan baik perlu ditempuh dengan cara jujur dan tidak mengorbankan keselamatan pembeli.','Janji mengumpulkan dana membolehkan informasi produk disamarkan.','Kekurangan dana harus disembunyikan agar panitia terlihat berhasil.','Semua kue tersisa pasti berbahaya dan harus dinyatakan beracun.'], ['A'],
'Hubungkan tujuan perbaikan rak, informasi produk, dan pemeriksaan kelayakan.',
'Wati menjaga tujuan sosial tanpa menipu pembeli atau mengabaikan kelayakan pangan. Ia memilih pemeriksaan, keterangan benar, dan keterbukaan tentang dana. Kue tidak langsung dinyatakan aman maupun berbahaya tanpa pemeriksaan.',
'Petakan pihak yang memperoleh manfaat dan pihak yang dapat dirugikan oleh penggantian label.',
'Apakah jawabanmu tidak membenarkan penipuan demi amal dan tidak menebak keamanan kue?',
['Pemeriksaan dan keterangan jujur melindungi pembeli sekaligus melanjutkan usaha dana.','Tujuan dana tidak membenarkan tanggal yang menyesatkan.','Kekurangan dana justru diumumkan bersama rencana berikutnya.','Kelayakan belum diketahui dan akan diperiksa dengan bantuan guru.'],
'SULIT: menghubungkan tujuan sosial, kejujuran informasi, keselamatan, dan penerimaan target yang belum tercapai.', 'Tidak memberi saran teknis penyimpanan atau memastikan kue layak; guru memeriksa dahulu.', 'Konflik target amal dengan transparansi dan keamanan produk.');
add(
'Rosa berjanji menampilkan kisah neneknya dalam majalah sekolah. Setelah wawancara, Nenek meminta satu bagian tentang perselisihan keluarga tidak dimuat. Rosa merasa bagian itu paling menarik dan sudah terlanjur menjanjikan kisah lengkap kepada redaksi. Ia menjelaskan batas izin kepada redaksi dan menawarkan bagian tentang usaha Nenek membuka warung. Redaksi menerima revisi, walau judul yang lebih dramatis harus diganti.',
'Mengapa keputusan Rosa merupakan tanggung jawab, bukan sekadar mengingkari janji kepada redaksi?',
['Karena janji kepada redaksi tidak perlu dianggap serius.','Karena kisah keluarga selalu harus dihapus seluruhnya.','Karena ia menghormati batas izin sambil merundingkan pengganti agar tugas tetap terlaksana.','Karena judul yang tidak dramatis pasti lebih benar.'], ['C'],
'Perhatikan bahwa Rosa tidak diam-diam membatalkan tugas; ia menjelaskan dan mengusulkan revisi.',
'Rosa menghadapi dua kewajiban: menyelesaikan tulisan dan menghormati persetujuan narasumber. Ia membicarakan batas izin serta menyediakan materi pengganti yang diterima redaksi. Tanggung jawab ditempuh melalui perundingan, bukan pemaksaan publikasi.',
'Bandingkan mengabaikan tugas, melanggar izin, dan merundingkan revisi yang memenuhi batas.',
'Apakah alasanmu mencakup kewajiban kepada Nenek dan redaksi tanpa mengutamakan daya tarik judul?',
['Rosa tetap menjelaskan keadaan dan menyelesaikan revisi untuk redaksi.','Hanya satu bagian dibatasi, sedangkan usaha warung dapat ditulis.','Batas izin dihormati dan tugas dipenuhi melalui kesepakatan baru.','Tingkat drama judul tidak otomatis menentukan kebenaran tulisan.'],
'SULIT: mengintegrasikan janji publikasi, persetujuan narasumber, dan pemulihan komitmen lewat negosiasi.', 'Batas izin khusus satu bagian; bukan larangan menulis seluruh kisah keluarga.', 'Konflik komitmen redaksi dan izin narasumber, berbeda dari penambahan kejadian rekaan.');
add(
'Kelompok Dito mendapat jadwal membersihkan panggung, tetapi pada waktu yang sama seorang anggota harus mengikuti latihan akhir paduan suara yang sudah ditetapkan sekolah. Dito ingin menyebutnya malas. Rima memeriksa jadwal, lalu mengusulkan anggota itu menyiapkan kantong dan alat sebelum latihan, sedangkan yang lain membersihkan panggung. Seusai latihan, ia ikut mengembalikan alat. Pembagian baru disetujui semua anggota dan pekerjaan selesai.',
'Pilih semua simpulan yang didukung penyelesaian konflik nilai tersebut. Jawaban benar dapat lebih dari satu.',
['Tanggung jawab bersama dapat dibagi dalam bentuk berbeda sesuai kendala yang nyata.','Adil berarti setiap anggota harus hadir pada detik yang sama meskipun tugas sekolah berbenturan.','Sebelum menilai kemauan seseorang, periksa keadaan dan kontribusi yang dapat ia berikan.','Kesepakatan baru menghapus kebutuhan anggota itu untuk berkontribusi sama sekali.'], ['A','C'],
'Bandingkan tuduhan awal dengan jadwal yang diperiksa dan sumbangan sebelum serta sesudah latihan.',
'Rima memeriksa kendala yang sah dan merundingkan kontribusi berbeda waktu. Anggota tetap bertanggung jawab melalui persiapan serta pengembalian alat. Adil tidak selalu identik dengan hadir serentak, tetapi juga bukan bebas dari kewajiban.',
'Petakan dua tugas yang berbenturan, lalu telusuri apakah solusi tetap membagi kontribusi.',
'Apakah pilihanmu menghindari dua ekstrem: menuduh tanpa memeriksa dan membebaskan dari semua tugas?',
['Persiapan, pembersihan, dan pengembalian dibagi sesuai ketersediaan nyata.','Kehadiran serentak bukan satu-satunya bentuk tanggung jawab pada benturan jadwal resmi.','Pemeriksaan jadwal menggantikan tuduhan malas dengan fakta.','Anggota tetap menyiapkan dan mengembalikan alat.'],
'SULIT: menyatukan keadilan kontribusi, kendala resmi, dan bahaya penilaian watak terburu-buru.', 'Seluruh anggota menyetujui pembagian; bukan keputusan sepihak yang menambah beban tanpa izin.', 'Keadilan kontribusi lintas waktu pada benturan dua kewajiban sekolah.');
add(
'Saat menyiapkan pertunjukan, Lia melihat kabel pengeras suara terkelupas. Acara dimulai sebentar lagi dan adiknya akan tampil pertama kali. Seorang teman berkata bahwa menunda pemeriksaan akan menjaga acara tetap tepat waktu. Lia memberi tahu guru, meminta area kabel dijauhkan dari peserta, dan mengusulkan pembukaan tanpa pengeras suara sambil petugas memeriksanya. Penampilan adiknya mundur, tetapi acara tetap berjalan dengan susunan baru.',
'Pilih semua amanat yang didukung keputusan Lia. Jawaban benar dapat lebih dari satu.',
['Kepentingan keluarga membolehkan tanda bahaya diabaikan.','Mendahulukan keselamatan dapat disertai usaha menjaga tujuan kegiatan melalui penyesuaian.','Tepat waktu selalu lebih penting daripada kondisi alat.','Sikap peduli diwujudkan dengan melapor kepada pihak yang mampu menangani, bukan memperbaiki kabel sendiri.'], ['B','D'],
'Timbang risiko alat, kepentingan adik, dan alternatif agar acara tidak berhenti seluruhnya.',
'Lia menerima penundaan penampilan adik untuk mengutamakan keselamatan. Ia melapor dan mengusulkan susunan aman sementara pemeriksaan dilakukan petugas, bukan menangani kabel sendiri atau membatalkan semua tujuan acara.',
'Pisahkan tujuan waktu, kepentingan pribadi, dan keselamatan, lalu nilai alternatif yang ditawarkan.',
'Apakah amanatmu menjaga keselamatan tanpa menyuruh anak menyentuh atau membetulkan kabel?',
['Lia melaporkan bahaya walau adiknya harus menunggu.','Pembukaan tanpa alat menjaga sebagian kegiatan saat keselamatan diperiksa.','Kondisi alat menjadi alasan mengubah jadwal.','Guru diberi tahu dan pemeriksaan diserahkan kepada petugas.'],
'SULIT: menimbang keselamatan melawan ketepatan waktu dan kepentingan keluarga dengan solusi alternatif.', 'Tidak mengarahkan anak menyentuh kabel; menjauhkan peserta dan melapor merupakan batas tindakan.', 'Konflik keselamatan perangkat dan jadwal penampilan keluarga.');
add(
'Perpustakaan kelas menerima sepuluh buku baru. Ketua kelas ingin semua ditempatkan di lemari terkunci supaya awet. Sinta mengingatkan bahwa buku disumbangkan untuk dibaca. Mereka sepakat meminjamkan buku dengan pencatatan, memberi sampul pelindung, dan menyediakan panduan perawatan. Satu buku kemudian kembali dengan halaman terlepas. Petugas tidak menghentikan seluruh peminjaman, melainkan mengajak peminjam menjelaskan kejadian dan membantu perbaikan sesuai kemampuannya.',
'Tentukan apakah setiap simpulan selaras atau tidak selaras dengan penyelesaian konflik nilai dalam cerita.',
['Menjaga barang bersama perlu dipadukan dengan tujuan agar barang itu dapat dimanfaatkan.','Satu kerusakan membuktikan semua peminjam tidak dapat dipercaya.','Akses membaca dapat disertai aturan perawatan dan tanggung jawab ketika ada kerusakan.','Keawetan buku hanya dapat dicapai dengan melarang semua peminjaman selamanya.'], ['Selaras','Tidak selaras','Selaras','Tidak selaras'],
'Perhatikan dua tujuan perpustakaan dan tanggapan terhadap satu kejadian rusak.',
'Kesepakatan menyeimbangkan manfaat membaca dengan perlindungan buku. Kerusakan ditangani melalui penjelasan dan perbaikan, bukan kecurigaan terhadap semua orang atau pelarangan menyeluruh.',
'Uji tiap simpulan terhadap aturan awal dan tanggapan setelah halaman terlepas.',
'Apakah labelmu menghindari generalisasi dari satu kejadian sekaligus tetap menjaga tanggung jawab?',
['Peminjaman menjaga manfaat, sedangkan sampul dan panduan menjaga kondisi.','Satu buku rusak tidak membuktikan watak semua peminjam.','Pencatatan, panduan, dan perbaikan mengiringi akses.','Peminjaman justru diteruskan dengan pengelolaan kerusakan.'],
'SULIT: mengintegrasikan akses, pelestarian, proporsionalitas tanggapan, dan batas generalisasi.', 'Peminjam diminta menjelaskan lebih dahulu; penyebab kerusakan tidak diasumsikan sebagai kesengajaan.', 'Konflik keawetan barang bersama dengan manfaat akses baca.', ['Selaras','Tidak selaras']);
add(
'Dewi memimpin tim berita sekolah. Seorang teman mengirim kabar bahwa kantin akan ditutup karena petugasnya berbuat curang. Jika segera dimuat, berita itu mungkin paling banyak dibaca. Dewi belum menemukan pengumuman resmi. Ia menghubungi guru dan pengelola kantin. Ternyata kantin hanya tutup sehari untuk perbaikan saluran air. Dewi menulis jadwal penutupan yang sudah dipastikan, menjelaskan koreksi kabar kepada pengirim, dan tidak menuliskan tuduhan yang tidak terbukti.',
'Tentukan apakah pesan berikut didukung atau tidak didukung oleh keputusan Dewi.',
['Informasi yang paling menarik harus didahulukan walaupun merusak nama orang tanpa bukti.','Tanggung jawab menyampaikan kabar mencakup pemeriksaan fakta dan perhatian pada akibat tuduhan.','Mengoreksi teman secara jelas dapat berjalan bersama sikap tidak mempermalukannya di berita.','Menunda pemuatan kabar yang belum jelas dapat menjaga kepercayaan pembaca meskipun kehilangan kesempatan menjadi yang pertama.'], ['Tidak didukung','Didukung','Didukung','Didukung'],
'Bandingkan keuntungan menjadi yang pertama dengan akibat tuduhan dan hasil pemeriksaan.',
'Dewi memeriksa kabar, menyampaikan fakta penutupan, serta mengoreksi pengirim tanpa memuat tuduhan. Ia mendahulukan ketepatan dan kepercayaan daripada daya tarik berita cepat. Koreksi tetap dilakukan, bukan kesalahan dibiarkan.',
'Pisahkan fakta terkonfirmasi, tuduhan tanpa dasar, dan cara menyampaikan koreksi kepada pengirim.',
'Apakah penilaianmu menjaga kebenaran serta nama baik tanpa mengartikan sopan sebagai membiarkan kabar salah?',
['Dewi menolak daya tarik yang bertumpu pada tuduhan belum terbukti.','Pemeriksaan kepada guru dan pengelola mencegah tuduhan keliru tersebar.','Pengirim diberi koreksi, sedangkan berita tidak dijadikan tempat mempermalukannya.','Pemeriksaan sebelum pemuatan mengutamakan keandalan di atas kecepatan.'],
'SULIT: menyatukan verifikasi, reputasi, koreksi interpersonal, dan konsekuensi kehilangan kecepatan.', 'Pesan D berupa kemungkinan yang masuk akal, bukan klaim empiris bahwa kepercayaan pembaca telah diukur.', 'Konflik kecepatan berita dengan verifikasi dan nama baik; berbeda dari tuduhan sampah di lokasi.', ['Didukung','Tidak didukung']);

const letters = ['A','B','C','D'];
const referenceNote = {
  files_read: ['reference-group1.json', 'reference-group1-article-body.txt'],
  official_article: 'Presiden: Guru Berperan Penting dalam Pendidikan Karakter Bangsa',
  use: 'Konteks pembiasaan kejujuran, disiplin, kerja keras, kreativitas, dan gotong royong; bukan standar asesmen dan bukan sumber salinan stimulus.',
  limitations: 'Manifest lokal mencatat dua rujukan Pusmendik gagal diakses. Excerpt pada manifest terpotong; badan artikel lokal dibaca seluruh yang tersedia, tetapi teks sumber itu sendiri berakhir pada frasa sekolah satu ... sehingga kelengkapan artikel asli tidak diklaim. Penanda read_complete pada manifest tidak dipakai untuk mengklaim sumber asli utuh. Kesulitan adalah telaah kualitatif, bukan hasil uji empiris.'
};
const questions = rows.map((r, i) => {
  const local = i < 10 ? i : i < 30 ? i - 10 : i - 30;
  const pgCount = i < 10 ? 6 : i < 30 ? 12 : 6;
  const maCount = i < 10 ? 2 : i < 30 ? 4 : 2;
  return {
    topic: 'Amanat dan nilai',
    difficulty: i < 10 ? 'MUDAH' : i < 30 ? 'SEDANG' : 'SULIT',
    question_type: local < pgCount ? 'PG_TUNGGAL' : local < pgCount + maCount ? 'PGK_MA' : 'PGK_KATEGORI',
    stimulus: r.stimulus, pertanyaan: r.pertanyaan, options: r.options, categories: r.categories,
    answers: r.answers, clue: r.clue, pembahasan: r.pembahasan, strategy: r.strategy, check: r.check
  };
});
const audit = rows.map((r, i) => ({
  kode_induk: 1841 + i,
  index: i + 1,
  reasoning: r.pembahasan,
  option_reviews: r.options.map((_, j) => ({option: letters[j], verdict: r.categories.length ? r.answers[j] : r.answers.includes(letters[j]) ? 'Benar' : 'Salah', reason: r.reasons[j]})),
  difficulty_review: r.difficulty_review,
  ambiguity_review: r.ambiguity_review,
  similarity_review: r.similarity_review + ' Telaah ini bersifat kualitatif dalam paket; bukan pemeriksaan kemiripan seluruh publikasi atau bukti bebas kemiripan global.',
  corrections: r.corrections,
  ...(i === 0 ? {reference_review: referenceNote, audit_scope: '40 butir dan 160 opsi ditelaah editorial oleh penyusun; bukan audit independen atau uji empiris. Corrections kosong berarti tidak ada revisi pascapenyusunan yang dicatat, bukan jaminan tanpa kekurangan. Kode soal dipetakan berdasarkan urutan array agar skema soal tetap persis.'} : {})
}));
if (rows.length !== 40) throw Error('Jumlah butir tidak 40');
fs.writeFileSync(path.join(__dirname, 'topic3-group2.json'), JSON.stringify(questions, null, 2) + '\n');
fs.writeFileSync(path.join(__dirname, 'audit-topic3-group2.json'), JSON.stringify(audit, null, 2) + '\n');
console.log('Ditulis: 40 soal, 40 entri audit, 160 ulasan opsi; kode 1841–1880.');
