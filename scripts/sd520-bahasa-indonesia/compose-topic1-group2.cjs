const fs = require('node:fs');
const path = require('node:path');
// Seluruh stimulus, opsi, kunci, dan ulasan di bawah ditulis individual.
// Fungsi akhir hanya menyerialisasi isi, bukan menghasilkan variasi soal.
const rows = [
{
s: 'Setiap Jumat, murid kelas VI merapikan sudut baca. Mereka mengelompokkan buku menurut jenisnya, mengelap rak, dan memperbaiki label yang lepas. Kegiatan itu membuat sudut baca bersih dan buku mudah ditemukan.',
p: 'Apa ide pokok paragraf tersebut?',
o: ['Perawatan sudut baca oleh murid kelas VI.', 'Jenis buku yang paling disukai murid.', 'Cara membuat label dari kertas.', 'Jadwal meminjam buku setiap hari.'], a: ['A'],
c: 'Carilah gagasan yang mencakup kegiatan mengelompokkan, mengelap, dan memperbaiki.',
b: 'Semua kegiatan merupakan bentuk perawatan sudut baca. Jenis buku, rak, dan label merupakan rincian pendukung, bukan pembicaraan utama yang terpisah.',
t: 'Satukan tiga pekerjaan murid dalam satu gagasan umum.', k: 'Apakah gagasan pilihanmu mencakup semua kegiatan merawat sudut baca?',
r: ['Mencakup seluruh pekerjaan dan tujuan merawat sudut baca.', 'Tidak ada pembahasan tentang kesukaan murid.', 'Pembuatan label tidak dijelaskan; teks menyebut memperbaikinya.', 'Teks tidak membahas jadwal peminjaman harian.'],
d: 'MUDAH: gagasan umum langsung tampak melalui tiga tindakan yang sejenis.', u: 'Perawatan mencakup seluruh rincian; pilihan lain tidak menjadi pokok teks.', v: 'Konteks perawatan fasilitas baca, bukan soal jadwal layanan.'
},
{
s: 'Warga Gang Kenanga menaruh ember di bawah talang ketika hujan. Air yang terkumpul dipakai untuk menyiram halaman dan mencuci alat kebun. Dengan cara itu, mereka mengurangi penggunaan air keran untuk pekerjaan tersebut.',
p: 'Simpulan yang tepat dari paragraf tersebut adalah ...',
o: ['Air hujan hanya dapat digunakan untuk mencuci alat.', 'Menampung air hujan membantu warga menghemat air keran.', 'Warga tidak lagi membutuhkan air keran sama sekali.', 'Semua ember harus diletakkan di halaman sepanjang tahun.'], a: ['B'],
c: 'Hubungkan penampungan air dengan berkurangnya penggunaan air keran.',
b: 'Air hujan menggantikan sebagian penggunaan air keran untuk menyiram dan mencuci alat. Teks tidak menyatakan air keran tidak dibutuhkan lagi.',
t: 'Temukan tindakan warga, lalu rangkum manfaat yang dinyatakan.', k: 'Apakah simpulanmu tetap membatasi penghematan pada penggunaan yang disebutkan?',
r: ['Kata hanya salah karena air juga digunakan untuk menyiram.', 'Merangkum tindakan dan manfaat yang disebut dalam teks.', 'Mengubah pengurangan sebagian menjadi penghentian seluruh kebutuhan.', 'Aturan penempatan sepanjang tahun tidak disebutkan.'],
d: 'MUDAH: hubungan tindakan dan manfaat disampaikan secara jelas.', u: 'Penghematan tidak disamakan dengan penghapusan seluruh pemakaian air keran.', v: 'Pemanfaatan air hujan memiliki rantai sebab-akibat tersendiri.'
},
{
s: 'Kotak bekal sebaiknya dibersihkan segera setelah digunakan. Sisa makanan perlu dibuang, lalu kotak dicuci dengan sabun dan dibilas. Setelah itu, kotak dikeringkan sebelum ditutup agar tidak lembap.',
p: 'Paragraf tersebut terutama membahas ...',
o: ['Pilihan makanan untuk dibawa ke sekolah.', 'Manfaat membeli kotak bekal baru.', 'Cara membersihkan kotak bekal setelah digunakan.', 'Alasan kotak bekal mempunyai penutup.'], a: ['C'],
c: 'Perhatikan kesamaan tujuan dari membuang sisa, mencuci, dan mengeringkan.',
b: 'Urutan membuang sisa makanan, mencuci, membilas, dan mengeringkan menjelaskan cara membersihkan kotak bekal. Pembahasan bukan tentang menu atau membeli kotak.',
t: 'Baca rangkaian tindakan sebagai satu proses.', k: 'Apakah jawabanmu menyebut keseluruhan proses, bukan satu bagian kotak?',
r: ['Menu bekal tidak dijelaskan.', 'Tidak ada ajakan membeli kotak baru.', 'Mencakup seluruh urutan perawatan kebersihan kotak.', 'Penutup hanya disebut dalam langkah terakhir, bukan fokus paragraf.'],
d: 'MUDAH: isi berupa satu prosedur sederhana dengan tujuan yang jelas.', u: 'Pilihan C mencakup proses lengkap, sedangkan D hanya mengangkat rincian.', v: 'Stimulus prosedural tentang kebersihan benda pribadi.'
},
{
s: 'Doni semula sulit bangun pagi sehingga sering terburu-buru ke sekolah. Ia kemudian menyiapkan tas pada malam hari dan tidur lebih awal. Selama sepekan berikutnya, ia dapat berangkat dengan tenang sebelum bel masuk.',
p: 'Apa simpulan yang sesuai dengan pengalaman Doni?',
o: ['Doni selalu berangkat tanpa membawa tas.', 'Bel sekolah dibunyikan lebih siang selama sepekan.', 'Menyiapkan tas membuat Doni tidak perlu tidur.', 'Persiapan malam dan tidur lebih awal membantu Doni berangkat tepat waktu.'], a: ['D'],
c: 'Bandingkan kebiasaan Doni sebelum dan sesudah ia berubah.',
b: 'Doni mengubah persiapan dan waktu tidurnya, lalu dapat berangkat sebelum bel tanpa terburu-buru. Tidak ada keterangan perubahan jadwal sekolah.',
t: 'Pasangkan perubahan kebiasaan dengan hasil pada kalimat terakhir.', k: 'Apakah simpulanmu memakai perubahan yang benar-benar dilakukan Doni?',
r: ['Bertentangan dengan kegiatan menyiapkan tas.', 'Perubahan waktu bel tidak disebutkan.', 'Tidur lebih awal justru menjadi bagian perbaikannya.', 'Menghubungkan kedua kebiasaan baru dengan hasil yang dialami Doni.'],
d: 'MUDAH: perubahan dan hasil disajikan dalam urutan waktu langsung.', u: 'Simpulan dibatasi pada pengalaman Doni, bukan jaminan bagi setiap orang.', v: 'Narasi kebiasaan disiplin dengan perubahan keadaan yang eksplisit.'
},
{
s: 'Daun kering di kebun sekolah tidak lagi dibakar. Petugas kebun mengumpulkannya ke lubang kompos bersama sisa sayuran. Setelah diolah, bahan itu menjadi pupuk untuk tanaman di halaman sekolah.',
p: 'Ide pokok paragraf tersebut adalah ...',
o: ['Pengolahan daun kering dan sisa sayuran menjadi pupuk.', 'Kebiasaan membakar semua sampah sekolah.', 'Jenis sayuran yang ditanam di halaman.', 'Pembuatan lubang untuk menanam pohon besar.'], a: ['A'],
c: 'Ikuti perubahan bahan dari daun dan sisa sayur hingga hasil akhirnya.',
b: 'Paragraf menjelaskan pemanfaatan bahan organik menjadi pupuk. Lubang kompos adalah tempat proses itu, bukan lubang untuk pohon.',
t: 'Tentukan bahan awal, kegiatan, dan hasilnya untuk merumuskan ide pokok.', k: 'Apakah ide pokokmu mencakup pengumpulan dan pengolahan bahan menjadi pupuk?',
r: ['Mewakili bahan, proses, dan hasil utama paragraf.', 'Teks justru menyatakan daun tidak lagi dibakar.', 'Jenis sayuran tidak dirinci.', 'Lubang dipakai untuk kompos, bukan untuk menanam pohon.'],
d: 'MUDAH: satu proses pengolahan dengan hasil konkret.', u: 'Pengolahan menjadi pupuk merupakan cakupan utama, bukan sekadar pengumpulan daun.', v: 'Tema pengolahan bahan organik, berbeda dari penampungan air.'
},
{
s: 'Pada latihan membaca puisi pertama, suara Lala hampir tidak terdengar. Ia berlatih mengucapkan kata dengan jelas dan mengatur napas setiap sore. Pada latihan berikutnya, teman-temannya dapat mendengar puisinya sampai baris terakhir.',
p: 'Simpulan yang paling tepat adalah ...',
o: ['Lala memilih puisi yang tidak memiliki baris terakhir.', 'Latihan pengucapan dan pernapasan membantu memperjelas pembacaan puisi Lala.', 'Teman-teman Lala berhenti mendengarkan puisi.', 'Suara yang pelan tidak dapat diperbaiki melalui latihan.'], a: ['B'],
c: 'Cari perubahan hasil setelah Lala melakukan latihan.',
b: 'Suara Lala semula kurang terdengar, tetapi setelah latihan puisinya terdengar hingga selesai. Latihan yang disebut berkaitan dengan kejelasan pengucapan dan pengaturan napas.',
t: 'Rangkum masalah, usaha, dan hasil tanpa menambahkan kejadian baru.', k: 'Apakah hasil yang kamu simpulkan sesuai dengan keadaan pada latihan kedua?',
r: ['Tidak ada perubahan bentuk puisi yang dinyatakan.', 'Sesuai dengan usaha dan peningkatan yang dialami Lala.', 'Teman justru dapat mendengar sampai akhir.', 'Bertentangan dengan perbaikan setelah latihan.'],
d: 'MUDAH: simpulan ditarik dari satu perubahan kemampuan yang mudah dikenali.', u: 'Tidak menyimpulkan prestasi lomba atau bakat yang tidak disebutkan.', v: 'Konteks latihan seni lisan dengan fokus hasil latihan.'
},
{
s: 'Di kelas VI tersedia kotak kertas pakai ulang. Kertas yang masih kosong pada satu sisi dimasukkan ke kotak itu. Murid mengambilnya untuk membuat coretan hitungan atau rancangan gambar sehingga lebih sedikit kertas baru digunakan.',
p: 'Pilih semua pernyataan yang tepat sebagai ide pokok atau simpulan teks!',
o: ['Kertas yang kosong pada satu sisi masih dapat dimanfaatkan.', 'Semua pekerjaan sekolah harus ditulis di kertas bekas.', 'Pemakaian ulang kertas membantu mengurangi penggunaan kertas baru.', 'Kotak kertas hanya boleh digunakan untuk menyimpan gambar jadi.'], a: ['A', 'C'],
c: 'Pilih gagasan tentang pemanfaatan kertas dan akibatnya, bukan aturan tambahan.',
b: 'Kotak pakai ulang memudahkan pemanfaatan sisi kosong untuk coretan atau rancangan. Pemanfaatan itu mengurangi kebutuhan kertas baru, bukan mewajibkan semua tugas memakai kertas bekas.',
t: 'Uji setiap pilihan terhadap kegiatan dan manfaat dalam teks.', k: 'Apakah semua pilihan yang kamu tandai sesuai tanpa memakai kata mutlak yang tidak didukung?',
r: ['Menangkap gagasan pemanfaatan sisi kertas yang masih kosong.', 'Keharusan untuk semua pekerjaan tidak disebutkan.', 'Merangkum manfaat pemakaian ulang yang dinyatakan.', 'Kotak berisi kertas untuk dipakai, bukan khusus gambar jadi.'],
d: 'MUDAH: dua jawaban didukung informasi langsung tentang kegiatan dan manfaat.', u: 'Pilihan benar dibedakan dari aturan mutlak dan penyempitan fungsi kotak.', v: 'Mengukur pemilahan dua gagasan tentang pemakaian ulang kertas.'
},
{
s: 'Pasar desa menyediakan tas belanja pinjaman di pintu masuk. Pengunjung dapat memakai tas itu lalu mengembalikannya setelah memindahkan belanjaan ke wadah sendiri. Tas yang kembali dibersihkan agar siap dipakai pengunjung berikutnya.',
p: 'Pilih semua simpulan yang didukung teks!',
o: ['Tas pinjaman boleh dibawa pulang selamanya.', 'Tas dapat dipakai bergantian oleh para pengunjung.', 'Pembersihan tas mendukung penggunaan tas kembali.', 'Pasar hanya melayani pengunjung yang membeli tas baru.'], a: ['B', 'C'],
c: 'Perhatikan hubungan pengembalian, pembersihan, dan pemakaian berikutnya.',
b: 'Pengembalian dan pembersihan memungkinkan tas dipakai oleh pengunjung berikutnya. Teks tidak menetapkan pembelian tas baru atau kepemilikan permanen.',
t: 'Telusuri alur satu tas dari dipinjam sampai siap dipakai lagi.', k: 'Apakah simpulanmu sesuai dengan sifat tas sebagai barang pinjaman?',
r: ['Bertentangan dengan kewajiban mengembalikan.', 'Didukung pemakaian oleh pengunjung berikutnya.', 'Pembersihan dilakukan agar tas siap dipakai lagi.', 'Tidak ada syarat pembelian tas baru.'],
d: 'MUDAH: alur penggunaan bersama disebut secara berurutan.', u: 'Simpulan hanya mengenai sistem tas, tidak mengklaim seluruh sampah pasar berkurang.', v: 'Siklus barang pinjaman di pasar, bukan pemanfaatan kertas kelas.'
},
{
s: 'Siswa menanam bunga di depan kelas secara bergiliran. Kelompok pertama menyiapkan tanah, kelompok kedua menanam bibit, dan kelompok ketiga menyiramnya. Pembagian pekerjaan membuat kegiatan selesai sebelum pelajaran dimulai.',
p: 'Tentukan apakah setiap pernyataan merupakan simpulan yang sesuai atau tidak sesuai dengan teks!',
o: ['Pembagian pekerjaan membantu menyelesaikan kegiatan menanam.', 'Kelompok penyiram juga wajib membeli semua bibit.', 'Kegiatan menanam menyebabkan pelajaran dibatalkan.', 'Satu siswa mengerjakan seluruh kegiatan tanpa bantuan.'], a: ['Sesuai', 'Tidak sesuai', 'Tidak sesuai', 'Tidak sesuai'],
c: 'Bedakan simpulan tentang kerja bersama dari tugas tambahan yang tidak disebutkan.',
b: 'Tiga kelompok mengerjakan bagian berbeda sehingga penanaman selesai sebelum pelajaran. Pembelian bibit, pembatalan pelajaran, dan pekerjaan seorang diri tidak didukung.',
t: 'Bandingkan setiap pernyataan dengan pembagian tugas dan hasilnya.', k: 'Apakah penilaianmu mempertahankan adanya tiga kelompok yang bekerja?',
r: ['Sesuai dengan hubungan pembagian tugas dan waktu selesai.', 'Tidak ada kewajiban membeli bibit bagi kelompok penyiram.', 'Pelajaran belum dimulai; tidak dinyatakan dibatalkan.', 'Bertentangan dengan keterlibatan tiga kelompok.'],
d: 'MUDAH: satu simpulan langsung dan tiga penyimpangan yang jelas.', u: 'Label Sesuai berarti didukung bacaan, bukan sekadar mungkin terjadi.', v: 'Kategori dengan komposisi satu sesuai dan tiga tidak sesuai pada kerja kelompok.'
},
{
s: 'Sekolah memasang tanda panah menuju ruang pemeriksaan kesehatan. Petugas juga berdiri di persimpangan lorong untuk membantu pengunjung. Orang tua yang baru pertama datang dapat mencapai ruang tersebut tanpa berputar-putar.',
p: 'Nilailah kesesuaian setiap simpulan berikut dengan teks!',
o: ['Sekolah membantu pengunjung menemukan ruang pemeriksaan.', 'Penunjuk arah dan bantuan petugas memudahkan perjalanan pengunjung.', 'Orang tua yang baru datang terbantu oleh pengaturan arah tersebut.', 'Semua pengunjung sudah hafal letak ruang pemeriksaan.'], a: ['Sesuai', 'Sesuai', 'Sesuai', 'Tidak sesuai'],
c: 'Satukan fungsi tanda panah dan petugas, lalu periksa klaim tentang semua pengunjung.',
b: 'Tanda panah dan petugas sama-sama memudahkan pengunjung, termasuk orang tua yang baru datang. Kemudahan menemukan ruang tidak berarti semua pengunjung sudah hafal letaknya.',
t: 'Cocokkan simpulan dengan tujuan kedua bentuk bantuan.', k: 'Apakah kamu membedakan dibantu menemukan ruang dari sudah hafal ruang?',
r: ['Merangkum tujuan pengaturan arah di sekolah.', 'Kedua bantuan disebut dan hasilnya memudahkan pengunjung.', 'Orang tua yang pertama datang secara khusus disebut terbantu.', 'Hafalan semua pengunjung tidak dinyatakan.'],
d: 'MUDAH: tujuan bantuan dan hasilnya dinyatakan langsung.', u: 'Tiga simpulan benar beririsan tetapi masing-masing didukung; D melampaui teks.', v: 'Kategori tiga sesuai dan satu tidak sesuai tentang layanan arah.'
},
{
s: 'Dulu, alat olahraga sering terlambat dikembalikan sehingga kelas berikutnya harus menunggu. Kini setiap peminjam menulis nama, jenis alat, dan waktu pengembalian pada papan. Petugas mengingatkan peminjam berdasarkan catatan itu. Dalam dua pekan, kelas berikutnya lebih sering menerima alat tepat waktu.',
p: 'Ide pokok paragraf tersebut adalah ...',
o: ['Jenis olahraga yang digemari semua kelas.', 'Tugas petugas membeli alat olahraga baru.', 'Pencatatan peminjaman membantu menertibkan pengembalian alat olahraga.', 'Papan tulis hanya berguna di ruang olahraga.'], a: ['C'],
c: 'Jangan berhenti pada masalah awal; perhatikan cara mengatasi dan hasilnya.',
b: 'Masalah keterlambatan diatasi melalui pencatatan dan pengingat. Hasil dua pekan mendukung gagasan bahwa pencatatan membantu ketertiban pengembalian, bukan menjamin tidak pernah terlambat.',
t: 'Gabungkan masalah, langkah perbaikan, dan hasil menjadi satu gagasan.', k: 'Apakah jawabanmu menjelaskan fungsi pencatatan, bukan sekadar menyebut alat?',
r: ['Kesukaan kelas tidak dibahas.', 'Tidak ada pembelian alat oleh petugas.', 'Mencakup langkah pencatatan, pengingat, dan ketepatan pengembalian.', 'Mengubah fungsi papan dalam satu kegiatan menjadi klaim umum yang tidak didukung.'],
d: 'SEDANG: ide pokok merangkum hubungan masalah, tindakan, dan perubahan hasil.', u: 'Kata membantu sejalan dengan lebih sering, tanpa jaminan mutlak.', v: 'Administrasi peminjaman alat dan disiplin pengembalian.'
},
{
s: 'Di taman kota, beberapa pengunjung memberi roti kepada ikan kolam. Petugas kemudian memasang papan agar pengunjung tidak memberi makanan sembarangan karena sisa makanan dapat mengotori air. Pakan yang sesuai diberikan petugas dengan takaran tertentu setiap pagi.',
p: 'Simpulan yang paling tepat adalah ...',
o: ['Ikan kolam tidak membutuhkan makanan apa pun.', 'Pemberian pakan ikan perlu diatur agar kebutuhan ikan terpenuhi tanpa mengotori kolam.', 'Setiap pengunjung harus membawa roti lebih banyak.', 'Papan larangan dipasang karena petugas ingin menutup taman.'], a: ['B'],
c: 'Hubungkan larangan makanan sembarangan dengan pemberian pakan terukur.',
b: 'Larangan bukan berarti ikan tidak diberi makan. Petugas tetap menyediakan pakan sesuai dengan takaran tertentu; pengaturan ini menjaga pemberian makanan sekaligus mencegah sisa yang mengotori air.',
t: 'Temukan alasan larangan dan tindakan penggantinya, kemudian rangkum keduanya.', k: 'Apakah simpulanmu tetap mengakui bahwa ikan diberi pakan oleh petugas?',
r: ['Bertentangan dengan pemberian pakan setiap pagi.', 'Mengintegrasikan alasan larangan dan cara pemberian pakan yang teratur.', 'Berlawanan dengan larangan makanan sembarangan.', 'Penutupan taman tidak menjadi alasan pada teks.'],
d: 'SEDANG: perlu mengaitkan larangan dan tindakan pengganti, bukan menyalin satu rincian.', u: 'Kebutuhan ikan ditopang pakan sesuai; tidak mengklaim semua penyakit dapat dicegah.', v: 'Pengaturan tindakan pengunjung demi kebersihan kolam.'
},
{
s: 'Ketika hujan deras, jalan setapak menuju kebun warga menjadi licin. Warga memasang batu berpermukaan kasar pada bagian yang sering dilewati. Mereka juga membersihkan lumut secara berkala. Setelah perbaikan, pejalan kaki lebih mudah melewati jalan itu, meskipun tetap harus berhati-hati saat hujan.',
p: 'Apa ide pokok bacaan tersebut?',
o: ['Hujan deras selalu menghentikan kegiatan berkebun.', 'Semua jenis batu memiliki permukaan yang sama.', 'Lumut dapat dijadikan hiasan jalan setapak.', 'Warga berupaya membuat jalan setapak lebih aman dilalui.'], a: ['D'],
c: 'Cari tujuan yang sama dari pemasangan batu dan pembersihan lumut.',
b: 'Kedua tindakan ditujukan untuk mengurangi kelicinan jalan agar lebih aman dilalui. Kalimat terakhir tetap mengingatkan kehati-hatian, sehingga perbaikan tidak menjamin keselamatan mutlak.',
t: 'Kelompokkan tindakan berdasarkan tujuan, lalu periksa batas hasilnya.', k: 'Apakah ide pokokmu mencakup kedua perbaikan tanpa menyatakan jalan pasti aman?',
r: ['Tidak ada pernyataan semua kegiatan berkebun berhenti.', 'Teks justru memilih batu dengan sifat tertentu.', 'Lumut dibersihkan, bukan dipakai sebagai hiasan.', 'Mencakup masalah kelicinan, dua tindakan, dan manfaatnya.'],
d: 'SEDANG: tujuan bersama harus dirumuskan dari dua tindakan serta catatan kehati-hatian.', u: 'Lebih aman berbeda dari bebas risiko; pilihan D menggunakan bentuk upaya.', v: 'Perbaikan akses lingkungan dengan batas keberhasilan.'
},
{
s: 'Kelas VI membuat majalah dinding tentang jajanan sehat. Sebelum menempelkan tulisan, mereka memeriksa informasi pada buku perpustakaan dan bertanya kepada petugas kesehatan. Tulisan yang belum jelas sumbernya ditunda. Majalah dinding akhirnya memuat lebih sedikit artikel, tetapi setiap artikel memiliki sumber yang dapat ditelusuri.',
p: 'Simpulan utama yang tepat adalah ...',
o: ['Kelas VI lebih mengutamakan kejelasan sumber informasi daripada banyaknya artikel.', 'Majalah dinding yang baik harus selalu berisi sedikit artikel.', 'Buku perpustakaan tidak dapat dipakai sebagai sumber.', 'Tulisan tanpa sumber dipilih agar majalah dinding cepat penuh.'], a: ['A'],
c: 'Perhatikan pilihan murid ketika jumlah artikel dan kejelasan sumber tidak dapat dipenuhi sekaligus.',
b: 'Murid menunda tulisan yang sumbernya belum jelas walaupun jumlah artikel berkurang. Keputusan itu menunjukkan prioritas pada sumber yang dapat ditelusuri, bukan aturan bahwa majalah harus selalu sedikit isinya.',
t: 'Gunakan keputusan akhir sebagai petunjuk hal yang diutamakan.', k: 'Apakah simpulanmu terbatas pada keputusan kelas VI, bukan aturan jumlah artikel untuk semua majalah?',
r: ['Didukung penundaan tulisan dan hasil akhir yang bersumber jelas.', 'Menggeneralisasi jumlah artikel sebagai syarat semua majalah.', 'Buku justru dipakai untuk memeriksa informasi.', 'Berlawanan dengan penundaan tulisan tanpa sumber jelas.'],
d: 'SEDANG: menyimpulkan prioritas dari tindakan dan konsekuensinya.', u: 'Kejelasan sumber tidak dinyatakan sebagai bukti bahwa setiap informasi pasti benar.', v: 'Literasi informasi dan pilihan kualitas sumber dibanding jumlah tulisan.'
},
{
s: 'Beberapa murid kesulitan memahami petunjuk permainan tradisional yang hanya ditulis. Nara mengusulkan agar petunjuk disertai gambar urutan gerak. Setelah gambar ditambahkan, kelompok baru dapat mulai bermain dengan lebih sedikit pertanyaan. Petunjuk tertulis tetap dipasang di samping gambar.',
p: 'Ide pokok paragraf tersebut adalah ...',
o: ['Permainan tradisional tidak memerlukan aturan tertulis.', 'Nara meminta semua murid menggambar saat bermain.', 'Gambar urutan gerak melengkapi petunjuk tertulis agar permainan lebih mudah dipahami.', 'Kelompok baru selalu lebih pandai daripada kelompok lama.'], a: ['C'],
c: 'Perhatikan bahwa gambar ditambahkan, bukan menggantikan seluruh tulisan.',
b: 'Gambar membantu memperjelas urutan gerak dan mengurangi pertanyaan. Petunjuk tertulis tetap ada, sehingga gagasan utamanya ialah pelengkapan informasi, bukan penghapusan tulisan.',
t: 'Bandingkan bentuk petunjuk sebelum dan sesudah perubahan.', k: 'Apakah jawabanmu mempertahankan peran tulisan dan gambar secara bersama?',
r: ['Tulisan tetap dipasang, sehingga aturan tertulis masih digunakan.', 'Menggambar ketika bermain tidak menjadi tugas murid.', 'Mewakili tambahan gambar, fungsi pelengkap, dan hasil pemahaman.', 'Tidak ada perbandingan kepandaian antarkelompok.'],
d: 'SEDANG: perlu membedakan melengkapi dari mengganti berdasarkan dua bagian teks.', u: 'Lebih sedikit pertanyaan tidak berarti semua murid memahami tanpa bantuan sama sekali.', v: 'Perbaikan penyajian petunjuk melalui gabungan teks dan gambar.'
},
{
s: 'Perpustakaan keliling berhenti di dua dusun secara bergantian. Di Dusun Pucuk, banyak peminjam meminta cerita rakyat. Di Dusun Lembah, buku percobaan sederhana lebih sering dipilih. Petugas menyesuaikan sebagian isi rak dengan permintaan tiap dusun, sambil tetap membawa beberapa jenis bacaan lain.',
p: 'Simpulan yang sesuai dengan bacaan adalah ...',
o: ['Kedua dusun hanya boleh meminjam satu jenis buku.', 'Petugas menyesuaikan koleksi dengan minat setempat tanpa menghilangkan keragaman bacaan.', 'Semua warga Dusun Pucuk menolak buku percobaan.', 'Buku yang dibawa selalu sama persis di setiap dusun.'], a: ['B'],
c: 'Cermati kata sebagian dan tetap pada kalimat terakhir.',
b: 'Sebagian koleksi disesuaikan dengan perbedaan minat, tetapi jenis bacaan lain tetap dibawa. Jadi, penyesuaian tidak sama dengan membatasi dusun pada satu jenis bacaan.',
t: 'Satukan pola perbedaan permintaan dengan batas penyesuaian koleksi.', k: 'Apakah simpulanmu mengakui bahwa bacaan lain tetap tersedia?',
r: ['Tidak ada larangan memilih jenis buku lain.', 'Merangkum penyesuaian sebagian koleksi dan ketersediaan bacaan lain.', 'Banyak peminat cerita rakyat tidak berarti semua menolak percobaan.', 'Bertentangan dengan penyesuaian isi rak.'],
d: 'SEDANG: menyatukan perbedaan dua lokasi dengan kebijakan yang tidak mutlak.', u: 'Kata minat setempat merujuk pola peminjaman, bukan semua individu.', v: 'Penyesuaian layanan literasi menurut kebutuhan dua dusun.'
},
{
s: 'Setelah latihan sepak bola, beberapa botol minum sering tertukar. Pelatih meminta setiap pemain memberi tanda nama yang tahan air pada botolnya. Sepekan kemudian, botol lebih cepat dibagikan kembali. Pemain tetap diminta memeriksa nama sebelum membawanya pulang.',
p: 'Apa simpulan yang paling tepat?',
o: ['Semua botol harus diganti dengan warna yang sama.', 'Pemain tidak perlu lagi memeriksa botol setelah diberi nama.', 'Pelatih melarang pemain membawa minuman.', 'Tanda nama membantu mengenali botol, tetapi pemeriksaan tetap diperlukan.'], a: ['D'],
c: 'Simpulan harus mencakup manfaat tanda nama dan pesan pada kalimat terakhir.',
b: 'Nama membuat pengembalian botol lebih cepat. Namun, permintaan memeriksa nama tetap berlaku, sehingga penandaan membantu tanpa menggantikan kehati-hatian pemain.',
t: 'Gabungkan hasil perbaikan dengan kewajiban yang masih berlaku.', k: 'Apakah simpulanmu tidak menghapus pemeriksaan yang masih diminta pelatih?',
r: ['Tidak ada instruksi menyeragamkan warna.', 'Bertentangan dengan kalimat terakhir.', 'Membawa minuman tidak dilarang.', 'Mencakup manfaat penandaan dan batasnya secara tepat.'],
d: 'SEDANG: menggabungkan keberhasilan tindakan dengan kewaspadaan lanjutan.', u: 'Lebih cepat bukan berarti pertukaran pasti tidak akan terjadi lagi.', v: 'Identifikasi barang pribadi setelah kegiatan olahraga.'
},
{
s: 'Ibu Sari mengajari murid membuat anyaman dari kertas bekas. Ia mula-mula menunjukkan pola sederhana. Setelah murid memahami cara menyelipkan kertas, mereka diminta merancang perpaduan warna sendiri. Hasil anyaman berbeda-beda meskipun teknik dasarnya sama.',
p: 'Ide pokok bacaan tersebut adalah ...',
o: ['Pembelajaran teknik dasar anyaman memberi ruang bagi kreativitas murid.', 'Warna anyaman semua murid harus dibuat seragam.', 'Kertas bekas hanya berguna untuk latihan pertama.', 'Ibu Sari membuat seluruh hasil anyaman seorang diri.'], a: ['A'],
c: 'Cari hubungan antara contoh awal dan kebebasan yang diberikan setelahnya.',
b: 'Contoh sederhana membekali murid dengan teknik dasar, lalu pilihan warna memungkinkan hasil yang beragam. Fokus bacaan ialah belajar teknik sambil mengembangkan kreativitas.',
t: 'Rangkum tahap bimbingan dan tahap berkreasi sebagai satu proses belajar.', k: 'Apakah jawabanmu mencakup teknik yang sama dan hasil yang beragam?',
r: ['Mencakup bimbingan awal serta kebebasan merancang warna.', 'Bertentangan dengan hasil yang berbeda-beda.', 'Batas penggunaan kertas bekas tidak disebutkan.', 'Murid sendiri diminta merancang dan menghasilkan anyaman.'],
d: 'SEDANG: ide utama disarikan dari hubungan bimbingan dan kreativitas.', u: 'Kreativitas ditopang pilihan warna, tidak disamakan dengan kemampuan semua jenis kerajinan.', v: 'Konteks guru memberi contoh dan ruang kreasi, tanpa menyalin artikel referensi.'
},
{
s: 'Taman baca membuka sesi bercerita pada sore hari. Awalnya, pencerita terus berbicara sementara beberapa anak mulai kehilangan perhatian. Pada pertemuan berikutnya, cerita diselingi pertanyaan tentang tindakan tokoh. Lebih banyak anak kemudian ikut menanggapi dan menunggu kelanjutan cerita.',
p: 'Simpulan yang didukung bacaan adalah ...',
o: ['Semua cerita harus diganti dengan ujian tertulis.', 'Anak-anak tidak menyukai kegiatan bercerita.', 'Pertanyaan di sela cerita dapat membantu meningkatkan keterlibatan anak.', 'Pencerita tidak boleh lagi menceritakan kisah sampai selesai.'], a: ['C'],
c: 'Amati perubahan cara bercerita dan respons anak setelahnya.',
b: 'Selingan pertanyaan diikuti meningkatnya tanggapan dan perhatian terhadap kelanjutan cerita. Ini mendukung manfaat interaksi pada kegiatan itu, bukan larangan bercerita atau kewajiban ujian.',
t: 'Bandingkan respons pada dua pertemuan dan tentukan perubahan yang berkaitan.', k: 'Apakah kamu menyimpulkan peningkatan keterlibatan, bukan kesukaan semua anak secara mutlak?',
r: ['Ujian tertulis tidak menjadi tindakan dalam teks.', 'Anak justru menunggu kelanjutan cerita setelah perubahan.', 'Didukung peningkatan tanggapan dan perhatian anak.', 'Tidak ada larangan menyelesaikan kisah.'],
d: 'SEDANG: menyimpulkan fungsi interaksi dari perubahan respons peserta.', u: 'Kata dapat menjaga simpulan agar tidak menjadi jaminan bagi setiap anak.', v: 'Interaksi dalam kegiatan menyimak cerita, bukan latihan pembacaan puisi.'
},
{
s: 'Pohon di tepi lapangan menjadi tempat berteduh saat istirahat. Akar di sekitarnya mulai rusak karena sering diinjak. Sekolah lalu membuat jalur pijakan agak jauh dari pangkal pohon dan menempatkan bangku di sepanjang jalur itu. Murid masih dapat menikmati keteduhan tanpa berkumpul tepat di atas akar.',
p: 'Apa ide pokok paragraf tersebut?',
o: ['Pohon harus ditebang agar lapangan lebih luas.', 'Penataan tempat berteduh dilakukan untuk menjaga akar pohon tetap terlindungi.', 'Murid dilarang beristirahat di luar kelas.', 'Bangku baru membuat pohon tidak membutuhkan akar.'], a: ['B'],
c: 'Tentukan masalah yang diatasi oleh pemindahan jalur dan bangku.',
b: 'Jalur dan bangku ditata agar murid tetap mendapat tempat teduh tanpa menekan akar secara langsung. Penataan ini menggabungkan pemanfaatan tempat dengan perlindungan pohon.',
t: 'Hubungkan masalah akar dengan fungsi dua fasilitas baru.', k: 'Apakah gagasanmu mempertahankan manfaat keteduhan sekaligus perlindungan akar?',
r: ['Teks memilih melindungi akar, bukan menebang pohon.', 'Mencakup penataan fasilitas dan tujuan perlindungannya.', 'Istirahat di tempat teduh tetap dimungkinkan.', 'Bangku tidak menggantikan fungsi akar bagi pohon.'],
d: 'SEDANG: tujuan penataan harus disimpulkan dari masalah dan hasilnya.', u: 'Terlindungi merupakan tujuan penataan, bukan klaim seluruh kerusakan sudah pulih.', v: 'Pengelolaan ruang bersama yang mempertahankan manfaat dan mengurangi gangguan.'
},
{
s: 'Klub sains menanam kacang hijau dalam dua wadah. Wadah pertama disiram teratur, sedangkan wadah kedua sering terlupakan. Ketika daun wadah kedua layu, anggota klub hendak menambah pupuk. Pembina mengajak mereka memeriksa catatan penyiraman terlebih dahulu. Setelah jadwal penyiraman diperbaiki, daun baru tumbuh lebih segar.',
p: 'Simpulan paling tepat dari kegiatan tersebut adalah ...',
o: ['Setiap tanaman layu pasti kekurangan pupuk.', 'Catatan kegiatan tidak diperlukan dalam merawat tanaman.', 'Pupuk selalu merusak pertumbuhan kacang hijau.', 'Pemeriksaan catatan perawatan membantu menentukan perbaikan yang sesuai.'], a: ['D'],
c: 'Fokuskan pada alasan pembina memeriksa catatan sebelum menentukan tindakan.',
b: 'Catatan menunjukkan penyiraman yang tidak teratur. Perbaikan jadwal kemudian diikuti daun baru yang lebih segar. Jadi, memeriksa perawatan membantu memilih tindakan; teks tidak membuktikan semua penyebab layu.',
t: 'Bedakan dugaan awal anggota dari tindakan yang didukung catatan.', k: 'Apakah simpulanmu tidak mengubah satu kasus menjadi aturan untuk semua tanaman?',
r: ['Dugaan pupuk tidak didukung hasil pemeriksaan.', 'Catatan justru mengarahkan perbaikan penyiraman.', 'Dampak pupuk tidak diuji atau dilaporkan.', 'Mewakili penggunaan informasi perawatan untuk memilih tindakan.'],
d: 'SEDANG: perlu membedakan dugaan awal, bukti catatan, dan hasil perbaikan.', u: 'Tidak menyatakan penyiraman sebagai satu-satunya penyebab semua daun layu.', v: 'Penalaran berbasis catatan dalam kegiatan sains sederhana.'
},
{
s: 'Sekolah menerima sumbangan sepatu untuk murid yang membutuhkan. Panitia tidak langsung membagikannya. Mereka memeriksa kondisi, membersihkan sepatu, dan mengelompokkannya menurut ukuran. Saat pembagian, murid dapat mencoba sepatu sehingga pasangan yang dibawa pulang layak dipakai dan sesuai ukuran.',
p: 'Simpulan utama bacaan tersebut adalah ...',
o: ['Pengelolaan sumbangan perlu memperhatikan kelayakan barang dan kebutuhan penerima.', 'Semua sepatu sumbangan memiliki ukuran yang sama.', 'Barang sumbangan harus dibagikan tanpa diperiksa.', 'Murid harus menerima sepatu pertama yang ditemukan.'], a: ['A'],
c: 'Hubungkan pemeriksaan kondisi dengan kesempatan mencoba ukuran.',
b: 'Pemeriksaan dan pembersihan memperhatikan kelayakan, sedangkan pengelompokan serta percobaan ukuran memperhatikan kecocokan bagi penerima. Keduanya menjadi dasar simpulan utama.',
t: 'Kelompokkan langkah panitia menurut dua tujuan: layak dan cocok.', k: 'Apakah simpulanmu mencakup kondisi sepatu sekaligus kebutuhan ukuran penerima?',
r: ['Merangkum dua pertimbangan yang dijelaskan melalui langkah panitia.', 'Pengelompokan menurut ukuran justru menunjukkan perlunya membedakan ukuran.', 'Berlawanan dengan pemeriksaan sebelum pembagian.', 'Kesempatan mencoba bertujuan memperoleh sepatu yang sesuai, bukan menerima sembarang.'],
d: 'SEDANG: merangkum beberapa langkah menjadi dua prinsip pengelolaan bantuan.', u: 'Kebutuhan penerima dalam soal dibatasi pada kecocokan sepatu, bukan semua kebutuhan hidup.', v: 'Distribusi bantuan dengan pemeriksaan kelayakan dan kecocokan.'
},
{
s: 'Murid meneliti sampah seusai acara kelas. Mereka mendapati banyak gelas sekali pakai, meskipun tempat sampah sudah ditambah. Pada acara berikutnya, panitia menyediakan tempat isi ulang air dan meminta peserta membawa botol. Setelah acara, jumlah gelas sekali pakai yang terkumpul lebih sedikit.',
p: 'Pilih semua simpulan yang tepat!',
o: ['Mengurangi penggunaan gelas sekali pakai dapat dilakukan dari cara penyediaan minum.', 'Menambah tempat sampah saja belum mengurangi banyaknya gelas yang digunakan pada acara pertama.', 'Semua jenis sampah kelas sudah hilang pada acara kedua.', 'Botol pribadi pasti membuat setiap acara bebas sampah.'], a: ['A', 'B'],
c: 'Bedakan mengumpulkan sampah dengan mengurangi barang yang menjadi sampah.',
b: 'Tempat sampah tambahan tidak mencegah banyaknya gelas pada acara pertama. Perubahan penyediaan minum disertai penurunan gelas pada acara berikutnya. Hasil ini tidak mencakup seluruh jenis sampah.',
t: 'Bandingkan sasaran dua tindakan dan batasi simpulan pada gelas sekali pakai.', k: 'Apakah setiap pilihanmu didukung tanpa memperluas hasil menjadi bebas semua sampah?',
r: ['Isi ulang dan botol pribadi berkaitan dengan penurunan gelas sekali pakai.', 'Gelas masih banyak pada acara pertama meskipun tempat sampah ditambah.', 'Teks hanya melaporkan jumlah gelas lebih sedikit.', 'Klaim pasti dan setiap acara melampaui pengamatan.'],
d: 'SEDANG: membedakan penanganan sisa dengan pengurangan pemakaian dari perbandingan dua acara.', u: 'B dibatasi pada acara pertama, bukan klaim bahwa tempat sampah tidak berguna.', v: 'Evaluasi dua tindakan terhadap jenis sampah tertentu.'
},
{
s: 'Saat mempersiapkan pentas, kelompok Tari Awan hanya berlatih bagian yang sudah mereka kuasai. Perpindahan barisan masih sering keliru. Ketua kelompok kemudian membagi latihan: sebagian waktu untuk gerak utama dan sebagian untuk perpindahan. Pada latihan akhir, pergantian barisan menjadi lebih teratur, walaupun beberapa gerak masih perlu diperhalus.',
p: 'Pilih semua simpulan yang didukung bacaan!',
o: ['Kelompok sudah sempurna dan tidak perlu berlatih lagi.', 'Latihan pada bagian yang belum dikuasai membantu memperbaiki perpindahan barisan.', 'Perbaikan satu bagian belum berarti seluruh penampilan telah sempurna.', 'Pembagian waktu latihan disesuaikan dengan kebutuhan kelompok.'], a: ['B', 'C', 'D'],
c: 'Perhatikan bagian yang diperbaiki serta kekurangan yang masih tersisa.',
b: 'Ketua menambahkan waktu untuk perpindahan yang masih bermasalah dan hasilnya lebih teratur. Karena beberapa gerak belum halus, keberhasilan itu tidak sama dengan penampilan sempurna.',
t: 'Nilai tujuan pembagian latihan, hasilnya, dan batas keberhasilannya secara terpisah.', k: 'Apakah kamu mengakui kemajuan tanpa menghapus kekurangan yang disebut?',
r: ['Bertentangan dengan gerak yang masih perlu diperhalus.', 'Latihan perpindahan diikuti pergantian barisan yang lebih teratur.', 'Kekurangan gerak masih ada meskipun perpindahan membaik.', 'Waktu dibagi setelah diketahui perpindahan masih keliru.'],
d: 'SEDANG: tiga simpulan menggabungkan penyesuaian strategi dan kemajuan yang belum menyeluruh.', u: 'Tidak menyatakan pembagian waktu sama panjang karena teks hanya menyebut sebagian.', v: 'Evaluasi latihan kelompok tari dengan hasil yang belum sempurna.'
},
{
s: 'Di kampung pesisir, papan pengumuman kegiatan sering rusak terkena angin dan percikan air laut. Pengurus mengganti bingkai dengan bahan yang lebih tahan, tetapi tetap memeriksa kondisi papan setiap pekan. Lembar pengumuman juga diberi pelindung bening agar tulisan mudah dibaca lebih lama.',
p: 'Pilih semua pernyataan yang tepat merangkum gagasan bacaan!',
o: ['Bahan yang lebih tahan membuat pemeriksaan tidak diperlukan lagi.', 'Pelindung bening dipakai untuk menyembunyikan tulisan.', 'Pengurus memadukan perbaikan bahan dan perawatan agar pengumuman tetap dapat dibaca.', 'Semua papan di daerah lain pasti cepat rusak.'], a: ['C'],
c: 'Gabungkan penggantian bingkai, pemeriksaan, dan pelindung berdasarkan tujuannya.',
b: 'Ketiga tindakan mendukung keawetan dan keterbacaan pengumuman. Pemeriksaan masih dilakukan setelah bahan diganti; teks tidak memberikan keadaan semua daerah.',
t: 'Cari satu pilihan yang merangkum seluruh tindakan tanpa menghapus perawatan.', k: 'Apakah pilihanmu mempertahankan pemeriksaan rutin setelah penggantian bahan?',
r: ['Bertentangan dengan pemeriksaan setiap pekan yang tetap dilakukan.', 'Tujuannya menjaga tulisan mudah dibaca, bukan menyembunyikan.', 'Merangkum penguatan bahan, pemeriksaan, dan pelindung lembar.', 'Pengamatan terbatas pada kampung pesisir tersebut.'],
d: 'SEDANG: satu jawaban benar pada format MA menuntut evaluasi seluruh pilihan, bukan dugaan jumlah kunci.', u: 'Instruksi pilih semua tidak mengharuskan lebih dari satu jawaban; hanya C didukung.', v: 'Ketahanan sarana informasi di lingkungan pesisir; MA dengan satu kunci.'
},
{
s: 'Sebelum menulis kisah kampungnya, Rendi mewawancarai dua warga lanjut usia. Keduanya menyebut tempat pasar lama yang sama, tetapi berbeda mengingat tahun perpindahannya. Rendi menulis lokasi pasar lama sebagai informasi yang sama-sama mereka ingat. Untuk tahun perpindahan, ia mencatat bahwa keterangan narasumber belum seragam dan masih perlu diperiksa.',
p: 'Pilih semua simpulan yang sesuai!',
o: ['Informasi yang belum seragam sebaiknya tidak langsung dinyatakan pasti.', 'Perbedaan satu keterangan membuat semua hasil wawancara tidak berguna.', 'Lokasi pasar lama pasti berbeda karena tahun yang disebut berbeda.', 'Rendi membedakan informasi yang sejalan dari informasi yang masih perlu diperiksa.'], a: ['A', 'D'],
c: 'Cermati cara Rendi memperlakukan lokasi dan tahun secara berbeda.',
b: 'Rendi tidak menyamakan seluruh hasil wawancara. Lokasi yang sejalan ditulis, sementara tahun yang berbeda ditandai perlu pemeriksaan. Sikap ini menghindari kepastian yang belum didukung.',
t: 'Pisahkan dua unsur informasi, lalu lihat perlakuan penulis terhadap masing-masing.', k: 'Apakah simpulanmu tidak membuang informasi lokasi hanya karena tahun berbeda?',
r: ['Didukung keputusan menandai tahun sebagai belum seragam.', 'Lokasi yang sama tetap dimanfaatkan Rendi.', 'Kedua narasumber justru menyebut lokasi yang sama.', 'Tepat merangkum pembedaan lokasi dan tahun dalam tulisannya.'],
d: 'SEDANG: mengintegrasikan dua unsur wawancara dengan status kepastian berbeda.', u: 'Kesamaan ingatan lokasi tidak diklaim sebagai pembuktian sejarah yang final.', v: 'Kejujuran penulisan informasi lisan dengan perbedaan ingatan narasumber.'
},
{
s: 'Kantin mengganti rak terbuka dengan lemari berpenutup untuk menyimpan roti. Petugas tetap membersihkan lemari setiap hari dan memeriksa tanggal pada bungkus. Roti yang melewati batas tanggal penjualan tidak ditawarkan kepada pembeli. Lemari baru membantu melindungi roti, tetapi bukan alasan untuk mengabaikan pemeriksaan.',
p: 'Tentukan kesesuaian simpulan berikut dengan bacaan!',
o: ['Lemari berpenutup menggantikan seluruh tugas petugas kantin.', 'Penyimpanan yang terlindung perlu disertai kebersihan dan pemeriksaan roti.', 'Roti yang melewati batas tanggal penjualan tetap ditawarkan jika lemari bersih.', 'Penggunaan lemari baru tidak menghapus perlunya memeriksa roti.'], a: ['Tidak sesuai', 'Sesuai', 'Tidak sesuai', 'Sesuai'],
c: 'Pisahkan manfaat alat penyimpanan dari pekerjaan pemeriksaan yang tetap berlaku.',
b: 'Lemari melindungi roti, sedangkan pembersihan dan pemeriksaan tanggal tetap dilakukan. Roti melewati batas penjualan tidak ditawarkan, sehingga alat baru tidak menggantikan tanggung jawab petugas.',
t: 'Periksa apakah tiap simpulan mempertahankan seluruh lapisan perawatan.', k: 'Apakah penilaianmu tidak menganggap lemari sebagai pengganti pemeriksaan?',
r: ['Tugas membersihkan dan memeriksa tetap disebutkan.', 'Merangkum perlindungan fisik dan perawatan yang berlanjut.', 'Bertentangan dengan larangan menawarkan roti melewati batas.', 'Sesuai dengan kalimat penegas di akhir bacaan.'],
d: 'SEDANG: dua simpulan perlu menggabungkan fungsi lemari dan pemeriksaan.', u: 'Batas tanggal menggunakan istilah teks; tidak menambah penilaian medis tentang keamanan pangan.', v: 'Kategori dua sesuai dan dua tidak sesuai tentang penyimpanan dan kontrol rutin.'
},
{
s: 'Sebuah kelas membuka layanan teman belajar. Murid yang sudah memahami pecahan membantu temannya mengerjakan contoh. Guru mengingatkan agar pendamping menjelaskan langkah, bukan memberikan jawaban akhir saja. Setelah beberapa pertemuan, murid yang dibantu mulai dapat menjelaskan cara menyelesaikan soal serupa dengan kata-katanya sendiri.',
p: 'Kategorikan setiap simpulan sebagai sesuai atau tidak sesuai dengan teks!',
o: ['Teman belajar bertujuan membantu pemahaman melalui penjelasan langkah.', 'Pendampingan dapat mendorong murid menjelaskan cara penyelesaian secara mandiri.', 'Memberi jawaban akhir saja tidak menjadi cara yang dianjurkan guru.', 'Semua murid telah menguasai seluruh materi pelajaran setelah pendampingan.'], a: ['Sesuai', 'Sesuai', 'Sesuai', 'Tidak sesuai'],
c: 'Batasi hasil pada kemampuan menjelaskan soal serupa, bukan semua pelajaran.',
b: 'Guru mengarahkan bantuan pada penjelasan langkah dan murid kemudian mampu menjelaskan cara dengan kata sendiri. Hasil itu mendukung pemahaman pada soal serupa, bukan penguasaan seluruh materi oleh semua murid.',
t: 'Hubungkan cara pendampingan dengan kemampuan yang terlihat sesudahnya.', k: 'Apakah kamu menjaga batas hasil yang hanya dilaporkan pada soal serupa?',
r: ['Didukung arahan untuk menjelaskan langkah.', 'Didukung kemampuan menjelaskan dengan kata sendiri setelah beberapa pertemuan.', 'Guru secara jelas tidak menganjurkan pemberian jawaban akhir saja.', 'Memperluas hasil ke semua murid dan seluruh materi tanpa dasar.'],
d: 'SEDANG: menilai tiga simpulan tentang tujuan, proses, dan hasil dengan satu generalisasi berlebihan.', u: 'Soal tetap menguji simpulan bacaan; pengetahuan menghitung pecahan tidak dibutuhkan.', v: 'Kategori tiga sesuai dan satu tidak sesuai tentang pendampingan belajar, bukan soal matematika.'
},
{
s: 'Panitia lomba menggambar menerima karya tanpa mencantumkan nama di bagian depan. Setiap karya diberi nomor, sedangkan daftar nama disimpan petugas lain. Juri menilai berdasarkan kriteria yang diumumkan sebelum lomba. Identitas peserta baru dibuka setelah penilaian selesai.',
p: 'Nilailah apakah simpulan berikut sesuai dengan bacaan!',
o: ['Nomor karya dipakai untuk menentukan usia peserta.', 'Juri lebih dahulu memilih nama peserta yang dikenalnya.', 'Pengaturan identitas dan kriteria mendukung penilaian yang berfokus pada karya.', 'Daftar nama peserta dimusnahkan sebelum penilaian dimulai.'], a: ['Tidak sesuai', 'Tidak sesuai', 'Sesuai', 'Tidak sesuai'],
c: 'Tanyakan tujuan memisahkan nama dari karya dan menetapkan kriteria di awal.',
b: 'Nama dipisahkan dari karya selama penilaian dan juri memakai kriteria yang telah diumumkan. Kedua pengaturan mendukung fokus pada karya, bukan pada identitas peserta. Daftar nama disimpan, tidak dimusnahkan.',
t: 'Gabungkan fungsi kerahasiaan identitas dan kriteria penilaian.', k: 'Apakah simpulanmu sesuai dengan urutan pembukaan identitas setelah penilaian?',
r: ['Usia peserta tidak dihubungkan dengan nomor karya.', 'Nama belum dibuka saat penilaian berlangsung.', 'Mengintegrasikan dua pengaturan yang mengarahkan perhatian pada karya.', 'Daftar nama disimpan petugas lain dan dibuka kemudian.'],
d: 'SEDANG: tujuan pengaturan perlu diinferensikan dari dua langkah panitia.', u: 'Mendukung fokus tidak berarti membuktikan penilaian pasti bebas semua bias.', v: 'Kategori satu sesuai dan tiga tidak sesuai tentang prosedur penilaian karya.'
},
{
s: 'Warga membuat jadwal menjaga kebun bersama. Pada bulan pertama, jadwal hanya ditempel di balai sehingga beberapa penjaga tidak melihat gilirannya. Bulan berikutnya, jadwal tetap ditempel dan salinannya diberikan kepada setiap penjaga. Giliran yang terlewat berkurang, tetapi pengurus masih mengecek pelaksanaannya setiap pekan.',
p: 'Tentukan kesesuaian setiap simpulan dengan bacaan!',
o: ['Pembagian salinan jadwal membantu penjaga mengetahui gilirannya.', 'Pengurus menghentikan seluruh pemeriksaan karena tidak ada lagi giliran terlewat.', 'Penempelan jadwal di balai dihapus setelah salinan dibagikan.', 'Penyampaian jadwal melalui lebih dari satu cara disertai pemeriksaan pelaksanaan.'], a: ['Sesuai', 'Tidak sesuai', 'Tidak sesuai', 'Sesuai'],
c: 'Perhatikan apa yang ditambah, apa yang tetap dilakukan, dan bagaimana hasilnya dibatasi.',
b: 'Salinan menambah akses jadwal tanpa menghapus tempelan. Giliran terlewat berkurang, bukan dinyatakan hilang; pengecekan mingguan tetap dilaksanakan.',
t: 'Bandingkan cara penyampaian bulan pertama dan kedua serta tindak lanjutnya.', k: 'Apakah kamu membedakan berkurang dari tidak ada sama sekali?',
r: ['Pemberian salinan diikuti berkurangnya giliran terlewat.', 'Pengecekan tetap ada dan hasil hanya disebut berkurang.', 'Teks menyatakan jadwal tetap ditempel.', 'Menggabungkan tempelan, salinan, dan pengecekan mingguan.'],
d: 'SEDANG: perlu mempertahankan tiga rincian pembatas dalam menyimpulkan perbaikan.', u: 'Manfaat salinan dibatasi pada membantu, bukan membuktikan seluruh penjaga selalu membaca.', v: 'Kategori dua sesuai dan dua tidak sesuai tentang komunikasi jadwal kerja warga.'
},
{
s: 'Sekolah membuka taman saat istirahat agar murid mempunyai ruang tenang. Pada pekan pertama, banyak murid datang, tetapi sebagian mengeluh sulit membaca karena kelompok lain berbicara keras. Sekolah kemudian menetapkan satu bagian untuk berbincang dan satu bagian untuk kegiatan tenang. Jumlah pengunjung tidak bertambah, namun keluhan tentang suara menurun dan murid masih menggunakan kedua bagian taman.',
p: 'Simpulan paling kuat dari bacaan tersebut adalah ...',
o: ['Pembagian ruang bermanfaat meskipun keberhasilannya tidak terlihat dari kenaikan jumlah pengunjung.', 'Taman gagal berfungsi karena jumlah pengunjung tidak bertambah.', 'Semua bagian taman harus melarang percakapan agar berhasil.', 'Penurunan keluhan membuktikan tidak ada lagi suara di taman.'], a: ['A'],
c: 'Nilai tujuan ruang tenang dengan beberapa tanda hasil, bukan jumlah pengunjung saja.',
b: 'Jumlah pengunjung tetap, tetapi keluhan suara menurun dan kedua bagian masih digunakan. Hal itu mendukung manfaat pembagian ruang dalam menampung kebutuhan berbeda, walaupun tidak meningkatkan jumlah pengunjung.',
t: 'Pisahkan ukuran banyaknya pengguna dari ukuran kesesuaian penggunaan ruang.', k: 'Apakah simpulanmu mempertimbangkan keluhan dan pemakaian kedua bagian, bukan hanya jumlah pengunjung?',
r: ['Mengintegrasikan jumlah tetap, keluhan turun, dan keberlanjutan penggunaan ruang.', 'Mengabaikan berkurangnya keluhan yang relevan dengan tujuan ruang tenang.', 'Bertentangan dengan penyediaan bagian berbincang yang masih digunakan.', 'Keluhan menurun tidak berarti semua suara lenyap.'],
d: 'SULIT: menimbang beberapa indikator yang tidak bergerak searah untuk mengevaluasi manfaat kebijakan.', u: 'Tidak mengklaim kepuasan semua murid; manfaat dibatasi pada bukti yang dilaporkan.', v: 'Inferensi evaluatif atas tujuan dan ukuran keberhasilan yang berbeda.'
},
{
s: 'Dua kelompok menguji penutup tanah untuk menjaga kelembapan pot. Kelompok R memakai daun kering di tempat teduh, sedangkan kelompok S tidak memakai penutup dan meletakkan pot di tempat panas. Pot R tetap lembap lebih lama. Saat hendak menulis bahwa daun kering pasti menjadi penyebabnya, Mira mengingatkan bahwa letak pot juga berbeda. Mereka sepakat mengulang pengamatan di tempat yang sama.',
p: 'Simpulan yang paling dapat dipertanggungjawabkan adalah ...',
o: ['Daun kering sudah terbukti sebagai satu-satunya penyebab pot tetap lembap.', 'Tempat pot tidak mungkin memengaruhi kelembapan tanah.', 'Hasil awal belum cukup untuk memastikan pengaruh penutup karena letak pot juga berbeda.', 'Pengamatan harus dihentikan karena hasil kedua pot tidak sama.'], a: ['C'],
c: 'Perhatikan dua perbedaan yang terjadi bersamaan pada pot R dan S.',
b: 'Penutup dan letak pot sama-sama berbeda, sehingga hasil awal belum memisahkan pengaruh keduanya. Mengulang di tempat yang sama membantu memeriksa dugaan tentang penutup dengan lebih terarah.',
t: 'Pisahkan apa yang teramati dari kepastian penyebab yang hendak diklaim.', k: 'Apakah simpulanmu membedakan pot lebih lembap dari penyebab yang sudah pasti?',
r: ['Mengabaikan perbedaan letak yang juga dapat berkaitan dengan hasil.', 'Teks justru menjadikan perbedaan letak alasan mengulang pengamatan.', 'Mempertahankan hasil pengamatan sambil membatasi kepastian penyebab.', 'Mereka sepakat mengulang, bukan menghentikan.'],
d: 'SULIT: mengevaluasi inferensi sebab-akibat dengan dua kondisi yang berubah bersamaan.', u: 'Tidak menuntut istilah ilmiah; seluruh alasan pembatas tersedia dalam narasi.', v: 'Penalaran tentang batas simpulan pengamatan, berbeda dari perawatan tanaman pada nomor 21.'
},
{
s: 'Museum kecil meminjamkan rekaman penjelasan kepada pengunjung. Sesudah layanan dibuka, antrean bertanya kepada pemandu berkurang. Pengelola semula menganggap semua pengunjung telah memahami pameran. Namun, buku tanggapan memuat beberapa catatan bahwa istilah dalam rekaman sulit dipahami. Pengelola lalu menyiapkan penjelasan istilah sederhana dan tetap menyediakan pemandu.',
p: 'Apa simpulan utama yang paling tepat?',
o: ['Berkurangnya antrean membuktikan semua pengunjung memahami isi pameran.', 'Rekaman menggantikan seluruh kebutuhan bantuan pemandu.', 'Catatan beberapa pengunjung berarti rekaman tidak berguna bagi siapa pun.', 'Berkurangnya antrean belum cukup membuktikan pemahaman; tanggapan pengunjung membantu memperbaiki layanan.'], a: ['D'],
c: 'Bandingkan dugaan awal pengelola dengan informasi tambahan dalam buku tanggapan.',
b: 'Antrean yang berkurang hanya menunjukkan perubahan permintaan bertanya di tempat itu, bukan pemahaman setiap orang. Catatan istilah sulit memberi alasan untuk memperjelas rekaman sambil mempertahankan bantuan pemandu.',
t: 'Uji dugaan awal dengan bukti tambahan yang membatasi kesimpulannya.', k: 'Apakah kamu memakai kedua sumber informasi tanpa menganggap salah satunya menjelaskan semua pengunjung?',
r: ['Mengulangi dugaan awal yang dibatasi oleh buku tanggapan.', 'Pemandu tetap disediakan setelah layanan diperbaiki.', 'Kesulitan beberapa orang tidak membuktikan rekaman tidak bermanfaat bagi semua.', 'Menggabungkan batas indikator antrean dan fungsi umpan balik dalam perbaikan.'],
d: 'SULIT: menilai indikator tidak langsung dan mengintegrasikan bukti yang mengoreksi dugaan awal.', u: 'Tidak menyimpulkan seluruh antrean berkurang karena istilah sulit; alasan individu tidak diketahui.', v: 'Evaluasi layanan museum dengan ketidaksamaan antara antrean dan pemahaman.'
},
{
s: 'Tim buletin sekolah menemukan kisah tentang jembatan lama pada catatan seorang warga. Catatan itu menyebut jembatan dibangun bersama tanpa bantuan luar. Foto lama memperlihatkan warga bergotong royong, tetapi tidak menunjukkan dari mana bahan bangunan berasal. Tim menulis bahwa foto mendukung adanya kerja bersama, sedangkan asal seluruh bahan masih perlu ditelusuri.',
p: 'Simpulan yang paling tepat adalah ...',
o: ['Foto membuktikan seluruh bahan jembatan dibeli warga sendiri.', 'Bukti kerja bersama tidak otomatis membuktikan bahwa tidak ada bantuan dari luar.', 'Catatan warga harus dibuang karena foto tidak menjelaskan bahan.', 'Tidak ada satu pun informasi tentang pembangunan yang dapat ditulis.'], a: ['B'],
c: 'Bedakan bukti tentang kegiatan orang dari bukti tentang sumber bahan.',
b: 'Foto memperlihatkan gotong royong, tetapi tidak memberi informasi asal bahan. Karena itu, klaim kerja bersama dapat didukung tanpa sekaligus memastikan ketiadaan bantuan luar.',
t: 'Pisahkan klaim besar menjadi bagian kerja bersama dan bagian asal bantuan.', k: 'Apakah simpulanmu hanya memberi kepastian pada bagian yang benar-benar didukung foto?',
r: ['Sumber pembelian bahan tidak terlihat pada foto.', 'Membedakan bukti kegiatan dari klaim ketiadaan bantuan luar.', 'Catatan masih dapat ditelusuri; kekurangan bukti bukan alasan otomatis membuangnya.', 'Informasi kerja bersama justru didukung foto.'],
d: 'SULIT: memisahkan dua klaim yang tampak sejalan tetapi memerlukan bukti berbeda.', u: 'Tidak menyatakan ada bantuan luar; simpulan hanya bahwa ketiadaannya belum terbukti.', v: 'Audit kecukupan bukti sejarah lokal berdasarkan catatan dan foto.'
},
{
s: 'Kelompok drama memilih panggung paling tinggi agar semua penonton mudah melihat. Ketika mencoba, mereka menemukan tangga panggung itu menyulitkan seorang pemain yang menggunakan tongkat. Panggung lain lebih rendah, tetapi cukup terlihat jika kursi penonton ditata ulang. Kelompok memilih panggung kedua dan mengubah susunan kursi meskipun persiapannya bertambah.',
p: 'Simpulan utama yang tepat dari keputusan kelompok adalah ...',
o: ['Kelompok menyesuaikan tempat dan kursi agar kebutuhan pemain serta penonton sama-sama diperhatikan.', 'Panggung tertinggi selalu menjadi satu-satunya pilihan terbaik.', 'Kebutuhan penonton diabaikan ketika kelompok memilih panggung rendah.', 'Tambahan pekerjaan membuktikan pilihan panggung kedua keliru.'], a: ['A'],
c: 'Cari dua kebutuhan yang dipertimbangkan dan penyesuaian yang menghubungkannya.',
b: 'Panggung kedua memudahkan pemain, sedangkan penataan kursi menjaga pandangan penonton. Tambahan persiapan merupakan konsekuensi yang diterima untuk memenuhi kedua kebutuhan, bukan bukti keputusan salah.',
t: 'Petakan kebutuhan tiap pihak, lalu periksa bagaimana keputusan mengakomodasinya.', k: 'Apakah simpulanmu mengakui penyesuaian kursi sebagai bagian penting keputusan?',
r: ['Mengintegrasikan akses pemain, pandangan penonton, dan penataan ulang.', 'Panggung tertinggi ditinggalkan karena kendala tangganya.', 'Kebutuhan melihat tetap dijaga dengan susunan kursi baru.', 'Banyaknya kerja tidak sendirian menentukan tepat atau salahnya keputusan.'],
d: 'SULIT: menyimpulkan pertimbangan bersama dari pilihan dengan manfaat dan biaya persiapan.', u: 'Tidak menyatakan panggung kedua sempurna untuk semua kondisi; simpulan terbatas pada kasus.', v: 'Keputusan inklusif dengan penyesuaian dua kebutuhan yang berbeda.'
},
{
s: 'Pada pekan pertama, pojok tukar buku mencatat tiga puluh pertukaran. Pekan berikutnya hanya delapan belas. Panitia hampir menganggap minat membaca menurun. Setelah bertanya, mereka mengetahui beberapa murid masih membaca buku yang lebih tebal dan belum siap menukarnya. Panitia memutuskan mencatat juga kegiatan membaca sebelum menilai minat murid.',
p: 'Simpulan yang paling kuat adalah ...',
o: ['Buku tebal pasti menurunkan minat membaca semua murid.', 'Pertukaran buku yang lebih sedikit membuktikan murid berhenti membaca.', 'Jumlah pertukaran saja belum cukup untuk menilai minat membaca murid.', 'Panitia sebaiknya menghentikan pojok tukar buku karena jumlahnya turun.'], a: ['C'],
c: 'Pertimbangkan kemungkinan murid tetap membaca tanpa segera menukar buku.',
b: 'Turunnya pertukaran memiliki penjelasan lain: beberapa murid masih menyelesaikan bacaan. Karena jumlah pertukaran tidak langsung menggambarkan seluruh kegiatan membaca, panitia memerlukan informasi tambahan.',
t: 'Cari penjelasan alternatif terhadap angka yang menurun sebelum menetapkan simpulan.', k: 'Apakah simpulanmu membedakan frekuensi menukar dari keterlibatan membaca?',
r: ['Mengubah keterangan beberapa pembaca menjadi kepastian bagi semua murid.', 'Bertentangan dengan keterangan bahwa beberapa murid masih membaca.', 'Sesuai dengan penjelasan alternatif dan keputusan menambah catatan.', 'Penutupan tidak diputuskan dan tidak didukung data yang tersedia.'],
d: 'SULIT: mempertanyakan ukuran tidak langsung melalui penjelasan alternatif yang relevan.', u: 'Tidak menyatakan minat pasti tetap atau meningkat; statusnya belum cukup dinilai.', v: 'Inferensi tentang keterbatasan data pertukaran sebagai ukuran minat baca.'
},
{
s: 'Desa mencoba dua cara mengumumkan kerja bakti: pesan suara dan poster. Pesan suara didengar warga yang memiliki telepon, sedangkan poster dibaca warga yang melewati balai. Beberapa warga lanjut usia mengatakan tulisan poster terlalu kecil. Kehadiran meningkat setelah kedua cara dipakai, tetapi panitia belum mencatat dari mana setiap peserta mengetahui jadwal. Panitia akan memperbesar tulisan dan tetap memakai pesan suara.',
p: 'Pilih semua simpulan yang dapat dipertanggungjawabkan!',
o: ['Peningkatan kehadiran membuktikan poster saja yang berhasil.', 'Dua cara pengumuman menjangkau warga melalui jalur yang berbeda.', 'Tulisan lebih besar merupakan perbaikan yang sesuai dengan keluhan sebagian warga.', 'Data yang ada belum memisahkan pengaruh pesan suara dan poster terhadap kehadiran.'], a: ['B', 'C', 'D'],
c: 'Pisahkan informasi jangkauan, alasan perbaikan, dan batas data tentang penyebab kehadiran.',
b: 'Pesan suara dan poster memiliki jalur akses berbeda. Keluhan ukuran tulisan mendukung perbaikan poster. Karena sumber informasi peserta belum dicatat, peningkatan kehadiran belum dapat diatribusikan kepada satu cara saja.',
t: 'Uji setiap simpulan menurut jenis bukti yang diperlukan, bukan hanya hasil kehadiran.', k: 'Apakah kamu menghindari menyebut satu media sebagai satu-satunya penyebab?',
r: ['Tidak ada pencatatan yang memisahkan pengaruh masing-masing media.', 'Didukung perbedaan akses melalui telepon dan lintasan balai.', 'Langsung menjawab keluhan tulisan terlalu kecil.', 'Sesuai dengan tidak dicatatnya sumber informasi tiap peserta.'],
d: 'SULIT: tiga simpulan menuntut pemisahan jangkauan media, umpan balik, dan batas inferensi sebab.', u: 'D tidak menyatakan kedua cara sama efektif; besarnya pengaruh belum diketahui.', v: 'Evaluasi komunikasi publik multijalur dengan bukti dampak yang belum terpisah.'
},
{
s: 'Untuk menghemat listrik, kelas memasang pengingat mematikan lampu saat ruang kosong. Catatan menunjukkan pemakaian listrik turun pada bulan berikutnya. Namun, pada bulan itu kelas juga lebih sering belajar di luar ruangan. Pengurus kelas ingin melaporkan bahwa seluruh penurunan terjadi karena pengingat. Sekretaris mengusulkan laporan menyebut kedua perubahan dan melanjutkan pencatatan saat jadwal belajar kembali biasa.',
p: 'Pilih semua simpulan yang didukung teks!',
o: ['Penurunan pemakaian belum dapat seluruhnya dikaitkan dengan pengingat karena penggunaan ruang juga berubah.', 'Pengingat sudah terbukti tidak mempunyai manfaat apa pun.', 'Menyebut kedua perubahan membuat laporan lebih sesuai dengan informasi yang tersedia.', 'Pemakaian listrik pasti akan terus menurun setiap bulan.'], a: ['A', 'C'],
c: 'Bedakan hasil yang sudah tercatat dari kepastian tentang penyebab tunggal.',
b: 'Penurunan tercatat, tetapi dua perubahan berlangsung bersamaan: pengingat dan lebih sering belajar di luar. Laporan yang menyebut keduanya lebih jujur daripada memastikan seluruh hasil disebabkan satu tindakan.',
t: 'Pisahkan bukti penurunan, dugaan penyebab, dan usulan pemeriksaan lanjutan.', k: 'Apakah pilihanmu tidak menyamakan belum pasti berpengaruh dengan pasti tidak berguna?',
r: ['Mengakui perubahan penggunaan ruang sebagai alasan membatasi atribusi pada pengingat.', 'Ketiadaan kepastian pengaruh bukan bukti tidak bermanfaat.', 'Sesuai dengan usulan sekretaris untuk menyebut kedua perubahan.', 'Tidak ada data yang memastikan pola pada semua bulan mendatang.'],
d: 'SULIT: mengintegrasikan hasil nyata dengan perubahan lain dan menilai kejujuran pelaporan.', u: 'Tidak perlu menghitung listrik; yang dinilai ialah kecukupan alasan simpulan.', v: 'Penalaran sebab-akibat dan pelaporan, bukan soal hitung penghematan.'
},
{
s: 'Kelompok pengamat burung mencatat lebih sedikit burung di taman pada hari pembangunan selokan. Mereka menduga suara mesin membuat burung menjauh. Pembina mengingatkan bahwa pengamatan hari itu juga dilakukan lebih siang daripada biasanya. Kelompok menulis hasil hitungan apa adanya, tetapi menunda kepastian penyebab sampai tersedia pengamatan pada waktu yang sama dengan keadaan mesin berbeda.',
p: 'Tentukan kesesuaian setiap simpulan dengan informasi dalam bacaan!',
o: ['Jumlah burung yang tercatat lebih sedikit boleh dilaporkan tanpa memastikan penyebabnya.', 'Suara mesin telah terbukti sebagai satu-satunya penyebab berkurangnya burung.', 'Waktu pengamatan yang berbeda perlu diperhatikan saat membandingkan hasil.', 'Pengamatan lanjutan yang direncanakan membantu memeriksa dugaan tentang pengaruh mesin.'], a: ['Sesuai', 'Tidak sesuai', 'Sesuai', 'Sesuai'],
c: 'Pisahkan hasil hitungan, dugaan penyebab, dan cara pemeriksaan berikutnya.',
b: 'Hitungan yang lebih sedikit merupakan hasil pengamatan, tetapi suara mesin dan waktu sama-sama berbeda. Rencana menyamakan waktu sambil membandingkan keadaan mesin membantu memeriksa dugaan tanpa menjadikannya kepastian sekarang.',
t: 'Kelompokkan pernyataan menjadi hasil, klaim sebab, atau rencana pemeriksaan.', k: 'Apakah kamu mempertahankan perbedaan antara laporan hasil dan kepastian penyebab?',
r: ['Kelompok tetap menuliskan hitungan sambil menunda kepastian sebab.', 'Mengabaikan perbedaan waktu dan keputusan menunda kepastian.', 'Perbedaan waktu secara khusus menjadi peringatan pembina.', 'Rencana mengurangi perbedaan waktu relevan untuk memeriksa dugaan mesin.'],
d: 'SULIT: menilai empat simpulan dari hubungan observasi, penjelasan alternatif, dan rancangan tindak lanjut.', u: 'Rencana disebut membantu memeriksa, bukan pasti membuktikan mesin sebagai penyebab.', v: 'Kategori tiga sesuai dan satu tidak sesuai pada observasi satwa dan batas inferensi.'
},
{
s: 'Koperasi sekolah menyediakan dua jenis kantong: kantong kuat yang dapat dipakai ulang dengan uang jaminan dan kantong kertas tanpa jaminan. Selama percobaan, sampah kantong di halaman berkurang. Akan tetapi, beberapa murid tidak memilih kantong pakai ulang karena tidak membawa uang jaminan. Pengurus ingin mempertahankan pengurangan sampah sambil mencari cara peminjaman yang dapat diakses murid tersebut.',
p: 'Kategorikan simpulan berikut berdasarkan kesesuaiannya dengan bacaan!',
o: ['Berkurangnya sampah berarti semua murid telah mudah mengakses kantong pakai ulang.', 'Kebijakan sudah menunjukkan manfaat lingkungan, tetapi hambatan akses sebagian murid masih perlu diatasi.', 'Semua kantong kertas harus segera dilarang karena pasti menjadi sumber seluruh sampah sekolah.', 'Mencari cara peminjaman lain sejalan dengan upaya mempertahankan manfaat dan memperluas akses.'], a: ['Tidak sesuai', 'Sesuai', 'Tidak sesuai', 'Sesuai'],
c: 'Nilai manfaat yang sudah terlihat dan masalah yang belum selesai secara bersamaan.',
b: 'Sampah kantong menurun, tetapi sebagian murid terkendala uang jaminan. Dua fakta ini menunjukkan manfaat tidak otomatis berarti akses merata. Pencarian cara peminjaman menanggapi hambatan tanpa menghapus tujuan pengurangan sampah.',
t: 'Pisahkan hasil lingkungan dan kemudahan akses, lalu hubungkan keduanya dengan rencana pengurus.', k: 'Apakah penilaianmu tidak menghapus salah satu fakta hanya karena fakta lainnya positif?',
r: ['Mengabaikan murid yang tidak membawa uang jaminan.', 'Menggabungkan manfaat teramati dan hambatan yang dinyatakan.', 'Tidak ada bukti seluruh sampah berasal dari kantong kertas atau usulan larangan segera.', 'Sesuai dengan dua tujuan dalam rencana pengurus.'],
d: 'SULIT: menilai kebijakan dengan dua dimensi, manfaat lingkungan dan akses, yang hasilnya belum sama.', u: 'Tidak memastikan jenis kantong tertentu sebagai penyebab tunggal penurunan sampah.', v: 'Kategori dua sesuai dan dua tidak sesuai dengan integrasi manfaat serta pemerataan akses.'
}
];
const letters = ['A', 'B', 'C', 'D'];
const questions = rows.map((r, i) => {
  const category = [8,9,26,27,28,29,38,39].includes(i);
  const ma = [6,7,22,23,24,25,36,37].includes(i);
  return {
    topic: 'Ide pokok dan simpulan',
    difficulty: i < 10 ? 'MUDAH' : i < 30 ? 'SEDANG' : 'SULIT',
    question_type: category ? 'PGK_KATEGORI' : ma ? 'PGK_MA' : 'PG_TUNGGAL',
    stimulus: r.s,
    pertanyaan: r.p,
    options: r.o,
    categories: category ? ['Sesuai', 'Tidak sesuai'] : [],
    answers: r.a,
    clue: r.c,
    pembahasan: r.b,
    strategy: r.t,
    check: r.k
  };
});
const audit = rows.map((r, i) => ({
  kode_induk: 1761 + i,
  index: i + 1,
  reasoning: r.b,
  option_reviews: r.r.map((reason, j) => ({
    option: letters[j],
    verdict: questions[i].question_type === 'PGK_KATEGORI' ? r.a[j] : r.a.includes(letters[j]) ? 'Benar' : 'Salah',
    reason
  })),
  difficulty_review: r.d + ' Penilaian editorial berdasarkan tuntutan baca, bukan hasil uji empiris.',
  ambiguity_review: r.u,
  similarity_review: r.v + ' Pemeriksaan editorial internal kelompok ini; tidak mengklaim pemeriksaan kemiripan terhadap seluruh bank soal.',
  corrections: [],
  reference_note: 'Membaca reference-group1.json dan reference-group1-article-body.txt. Artikel lokal terpotong pada bagian akhir; hanya konteks karakter (jujur, disiplin, kerja sama, kreativitas), bukan standar asesmen. Entri Pusmendik gagal fetch; tidak dianggap rujukan standar yang terbaca. Stimulus ditulis orisinal, tidak disalin dari artikel.',
  audit_scope: 'Telaah editorial kunci dan empat opsi terhadap stimulus; tidak ada uji empiris. corrections kosong berarti tidak ada revisi pascapenulisan yang dicatat, bukan klaim tanpa kekurangan.'
}));
fs.writeFileSync(path.join(__dirname, 'topic1-group2.json'), JSON.stringify(questions, null, 2) + '\n', 'utf8');
fs.writeFileSync(path.join(__dirname, 'audit-topic1-group2.json'), JSON.stringify(audit, null, 2) + '\n', 'utf8');
console.log('Terserialisasi', questions.length, 'soal dan', audit.length, 'audit.');
