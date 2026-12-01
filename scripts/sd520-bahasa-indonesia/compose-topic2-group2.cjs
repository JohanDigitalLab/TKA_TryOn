'use strict';
// Hanya menyusun dua berkas mandiri; tidak mengimpor bank, aplikasi, DB, atau workbook.
const fs = require('node:fs');
const path = require('node:path');
const rows = [];
function add(type, stimulus, pertanyaan, options, answers, clue, pembahasan, strategy, check, reasons, difficultyReview, ambiguityReview, corrections = []) {
  rows.push({type, stimulus, pertanyaan, options, answers, clue, pembahasan, strategy, check, reasons, difficultyReview, ambiguityReview, corrections});
}
add('PG_TUNGGAL',
'Ketika istirahat, Nala membuka kotak bekalnya. Sendoknya tertinggal di rumah. Ia menatap nasi tanpa menyentuhnya. Sari mengambil sendok cadangan yang masih terbungkus dari tasnya. “Pakai ini saja, belum pernah kupakai,” katanya. Nala tersenyum. “Terima kasih, sekarang aku bisa makan.”',
'Perasaan Nala setelah menerima sendok Sari adalah ....',
['kecewa karena bekalnya tidak disukai','lega karena kesulitannya teratasi','malu karena dimarahi Sari','iri karena sendok Sari lebih bagus'],['B'],
'Perhatikan ucapan Nala setelah mendapat bantuan.',
'Nala semula tidak bisa makan karena tidak membawa sendok. Senyum dan ucapannya bahwa ia sekarang bisa makan menunjukkan kelegaan setelah masalahnya teratasi.',
'Bandingkan keadaan sebelum dan sesudah Sari memberikan sendok.',
'Pastikan pilihan menjelaskan perubahan yang benar-benar terjadi, bukan persoalan rasa atau bentuk sendok.',
['Tidak ada penolakan terhadap bekal; hambatannya adalah sendok yang tertinggal.','Sendok cadangan mengatasi hambatan makan; senyum Nala menguatkan rasa lega.','Sari menawarkan bantuan, bukan memarahi Nala.','Tidak ada perbandingan keindahan sendok atau tanda iri.'],
'MUDAH: emosi ditunjukkan oleh senyum dan penyelesaian masalah yang langsung.','Kata lega merujuk pada kesulitan makan yang teratasi; tidak disamakan dengan pujian terhadap bekal.');
add('PG_TUNGGAL',
'Bima bertugas mengembalikan bola kelas sebelum pulang. Di gerbang, ia melihat bola itu masih berada di dalam tasnya. Teman-temannya sudah berangkat. Bima berbalik ke ruang olahraga dan menyerahkan bola kepada penjaga, meskipun ia harus berjalan sendirian ke halte.',
'Sifat Bima yang paling tampak melalui tindakannya adalah ....',
['ingin selalu ditemani','mudah melupakan aturan','senang mencari pujian','bertanggung jawab terhadap tugas'],['D'],
'Hubungkan tugas Bima dengan keputusannya kembali ke sekolah.',
'Bima memperbaiki kelalaiannya dengan mengembalikan bola meski teman-temannya sudah pergi. Ia menuntaskan kewajiban tanpa harus ditunggu atau dipuji.',
'Temukan kewajiban tokoh, lalu lihat tindakan yang dilakukannya ketika sadar belum menuntaskannya.',
'Jangan menganggap lupa sesaat sebagai sifat utama apabila tokoh segera memperbaikinya.',
['Bima justru bersedia berjalan sendirian setelah mengembalikan bola.','Ia sempat lupa, tetapi keputusan utamanya menunjukkan kepatuhan pada tugas.','Tidak diceritakan ada penonton atau harapan mendapat pujian.','Kembali ke ruang olahraga merupakan bukti menuntaskan tanggung jawab.'],
'MUDAH: sifat disimpulkan dari satu tindakan nyata yang tegas.','Fokus pertanyaan pada tindakan mengembalikan, bukan dugaan kebiasaan Bima.');
add('PG_TUNGGAL',
'Di ruang tunggu puskesmas, Tio duduk sambil meremas ujung bajunya. Ketika perawat memanggil nama adiknya untuk pemeriksaan, Tio berbisik kepada Ibu, “Nanti sakitnya bertambah parah tidak, Bu?” Ibu menggenggam tangannya dan mengajaknya menunggu hasil pemeriksaan.',
'Perasaan Tio saat menunggu adiknya diperiksa adalah ....',
['khawatir akan keadaan adiknya','bangga pada pekerjaan perawat','kesal karena Ibu memegang tangannya','gembira mendapat giliran pemeriksaan'],['A'],
'Pertanyaan Tio kepada Ibu menyebut hal yang sedang ia pikirkan.',
'Tio mempertanyakan kemungkinan sakit adiknya bertambah parah. Gerak meremas baju mendukung rasa khawatir itu, bukan kegembiraan atau kebanggaan.',
'Gunakan dialog untuk menjelaskan arti gerak tubuh tokoh.',
'Yang diperiksa adalah adik Tio, bukan Tio sendiri.',
['Kekhawatiran akan sakit adik disebut langsung dalam pertanyaannya.','Tio tidak mengomentari pekerjaan atau prestasi perawat.','Tidak ada reaksi menolak genggaman Ibu.','Nama adiknya yang dipanggil dan Tio menunjukkan kegelisahan.'],
'MUDAH: dialog memberikan petunjuk emosi yang jelas.','Khawatir dipastikan melalui isi pertanyaan, bukan gerak tubuh saja.');
add('PG_TUNGGAL',
'Laras selesai membaca puisi di depan kelas. Biasanya suaranya hampir tidak terdengar, tetapi kali ini semua baris terdengar sampai bangku belakang. “Latihanmu setiap sore berhasil,” kata Bu Weni. Laras menegakkan bahu dan tersenyum sambil memeluk buku puisinya.',
'Mengapa Laras merasa bangga?',
['Ia mendapat buku puisi baru dari gurunya.','Ia tidak perlu berlatih lagi selamanya.','Usaha latihannya menghasilkan kemajuan.','Semua temannya gagal membaca puisi.'],['C'],
'Cari hubungan antara latihan sore dan penampilan Laras.',
'Keberhasilan Laras terdengar sampai bangku belakang merupakan kemajuan dari kebiasaannya bersuara lirih. Ucapan guru mengaitkan kemajuan itu dengan latihan, sehingga kebanggaannya beralasan.',
'Cari penyebab perasaan di kejadian sebelum senyum tokoh.',
'Bedakan keberhasilan pribadi dari mengalahkan orang lain.',
['Buku dipeluk, tetapi tidak disebut sebagai hadiah atau buku baru.','Keberhasilan kali ini tidak berarti latihan tidak diperlukan lagi.','Guru menyatakan latihan berhasil, dan perubahan volume suara membuktikannya.','Teks tidak menceritakan penampilan teman-teman Laras.'],
'MUDAH: penyebab emosi disebut dalam komentar guru.','Bangga diarahkan pada kemajuan latihan, tanpa mensyaratkan kemenangan lomba.');
add('PG_TUNGGAL',
'Reno menemukan penghapus bergambar kapal di bawah meja. “Ini milik siapa?” tanyanya kepada seluruh kelas. Ketika tidak ada yang mengaku, ia meletakkannya di kotak barang temuan, bukan di tempat pensilnya sendiri.',
'Tindakan Reno menunjukkan bahwa ia ....',
['takut memakai penghapus bergambar','jujur terhadap barang yang bukan miliknya','enggan berbicara kepada teman','ingin menukar penghapusnya sendiri'],['B'],
'Perhatikan tempat Reno menaruh barang temuan.',
'Reno mencari pemilik penghapus dan menyimpannya di tempat barang temuan. Ia tidak mengambilnya untuk diri sendiri; tindakan ini memperlihatkan kejujuran.',
'Nilai sifat dari perlakuan tokoh terhadap barang milik orang lain.',
'Pertanyaan yang Reno ajukan membantah anggapan bahwa ia enggan berbicara.',
['Tidak ada tanda ketakutan pada gambar kapal.','Mencari pemilik lalu menggunakan kotak temuan menjaga hak pemilik barang.','Reno justru bertanya kepada seluruh kelas.','Tidak ada penghapus milik Reno yang ditawarkan untuk ditukar.'],
'MUDAH: dua tindakan konkret sama-sama menunjukkan kejujuran.','Tidak menyimpulkan bahwa barang sudah dikembalikan kepada pemilik; pemiliknya belum diketahui.');
add('PG_TUNGGAL',
'Mira sudah menyiapkan topi untuk kunjungan ke kebun teh. Pagi itu, sekolah mengumumkan kunjungan ditunda karena jalan tertutup longsor. Mira menaruh kembali topinya ke lemari. “Padahal aku ingin sekali melihat pemetik teh hari ini,” gumamnya sambil menunduk.',
'Perasaan yang paling sesuai dengan keadaan Mira adalah ....',
['takut dimarahi pemetik teh','lega karena tidak jadi berangkat','bangga telah memiliki topi','kecewa karena rencananya tertunda'],['D'],
'Keinginan Mira bertentangan dengan kabar penundaan.',
'Mira sangat ingin berkunjung hari itu, tetapi perjalanan ditunda. Gumaman dan sikap menunduk menunjukkan kekecewaan karena harapannya belum terlaksana.',
'Bandingkan harapan tokoh dengan peristiwa yang diterimanya.',
'Penyebab penundaan tidak otomatis menjadi hal yang ditakuti tokoh.',
['Pemetik teh tidak berinteraksi dengan Mira atau memarahinya.','Ucapan ingin sekali berkunjung tidak mendukung rasa lega.','Topi adalah persiapan perjalanan, bukan sumber kebanggaan yang diceritakan.','Harapan berkunjung hari itu tidak terpenuhi dan Mira menunduk.'],
'MUDAH: pertentangan harapan dan kenyataan dinyatakan langsung.','Kecewa pada penundaan tidak berarti Mira menolak alasan keselamatan.');
add('PGK_MA',
'Raka melihat Ali sendirian saat kelompok lain mulai bermain bentengan. Ali baru pindah sekolah minggu itu. Raka menghampirinya. “Kamu mau ikut timku? Kalau belum tahu caranya, kujelaskan dulu.” Raka kemudian memperkenalkan Ali kepada anggota timnya.',
'Pilih semua tindakan Raka yang menunjukkan kepedulian kepada Ali.',
['Mengajak Ali bergabung dengan timnya.','Membiarkan Ali mempelajari aturan sendirian.','Menawarkan penjelasan cara bermain.','Mengenalkan Ali kepada anggota tim.'],['A','C','D'],
'Cari tindakan yang membantu anak baru merasa diterima.',
'Ajakan bergabung, tawaran menjelaskan aturan, dan perkenalan kepada tim membantu Ali masuk ke lingkungan baru. Membiarkan Ali belajar sendirian tidak dilakukan Raka.',
'Cocokkan setiap pilihan dengan tindakan yang benar-benar membantu Ali.',
'Ada tiga tindakan mendukung; jangan membatasi jawaban menjadi dua.',
['Ajakan memberi Ali kesempatan ikut bermain bersama.','Raka menawarkan penjelasan, kebalikan dari membiarkan Ali belajar sendiri.','Penjelasan aturan membantu Ali yang mungkin belum mengenal permainan.','Perkenalan membuka hubungan Ali dengan teman-teman lain.'],
'MUDAH: seluruh bukti tindakan tersurat dan mudah dilacak.','Instruksi pilih semua menegaskan lebih dari satu jawaban; tidak menyatakan Ali pasti belum tahu aturan.');
add('PGK_MA',
'Dina tidak sengaja menumpahkan air pada gambar milik Luki. Ia segera mengambil kain. “Maaf, aku terlalu dekat dengan mejamu. Bolehkah aku membantu menggambar ulang bagian yang luntur?” Luki mengangguk. Dina tetap tinggal setelah bel pulang sampai kertas pengganti selesai diberi warna.',
'Pilih semua pernyataan yang sesuai dengan sikap Dina.',
['Ia menyalahkan posisi meja Luki.','Ia mengakui kesalahannya.','Ia meninggalkan Luki setelah meminta maaf.','Ia berusaha memperbaiki akibat tindakannya.'],['B','D'],
'Permintaan maaf Dina diikuti bantuan nyata.',
'Dina mengakui bahwa dirinya terlalu dekat dengan meja dan membantu menggambar ulang. Ia tidak menyalahkan Luki serta tidak pulang sebelum bantuan selesai.',
'Pisahkan ucapan pengakuan dari tindakan perbaikan, lalu cek keduanya.',
'Meminta maaf saja berbeda dengan meninggalkan pekerjaan perbaikan.',
['Dina menyebut kelalaiannya sendiri, bukan menyalahkan letak meja.','Kalimat tentang terlalu dekat dengan meja mengakui penyebab tumpahan.','Dina tetap tinggal sesudah bel pulang.','Menggambar dan mewarnai ulang memperbaiki kerusakan yang ia sebabkan.'],
'MUDAH: sikap ditunjukkan lewat pengakuan dan bantuan eksplisit.','Tidak menilai tumpahan sebagai kesengajaan; teks menyatakan tidak sengaja.');
add('PGK_KATEGORI',
'Sita kehilangan gantungan kunci buatan kakaknya. Ia memeriksa saku berkali-kali dan berkata, “Kakak membuatnya khusus untukku.” Ketika petugas perpustakaan mengangkat gantungan itu dari bawah kursi, Sita mengembuskan napas panjang. “Syukurlah, ternyata tidak hilang,” katanya.',
'Tentukan apakah setiap pernyataan Sesuai atau Tidak sesuai dengan perasaan dan tindakan Sita.',
['Sita cemas ketika gantungan belum ditemukan.','Gantungan itu berharga bagi Sita karena dibuat kakaknya.','Sita merasa lega setelah gantungan ditemukan.','Sita marah karena petugas menemukan gantungannya.'],['Sesuai','Sesuai','Sesuai','Tidak sesuai'],
'Ikuti urutan sebelum dan sesudah penemuan barang.',
'Pemeriksaan saku berulang menunjukkan kecemasan. Penyebutan kakak menjelaskan nilai pribadi gantungan. Ucapan syukur setelah penemuan menunjukkan lega, bukan marah kepada petugas.',
'Nilai tiap pernyataan berdasarkan bagian waktu yang disebutnya.',
'Tiga pernyataan sesuai; tidak ada keharusan membagi kategori secara seimbang.',
['Mencari berulang dan menekankan arti barang mendukung kecemasan.','Ucapan dibuat khusus untuknya menjelaskan nilai kenangan dari kakak.','Syukurlah dan napas panjang muncul setelah kekhawatiran berakhir.','Tidak ada kemarahan; Sita justru bersyukur barang ditemukan.'],
'MUDAH: perubahan emosi memiliki penanda ucapan yang langsung.','Sesuai berarti didukung cerita, bukan dugaan tentang harga uang barang.');
add('PGK_KATEGORI',
'Hujan deras terdengar dari jendela sanggar. Fajar menunggu ayahnya yang belum datang menjemput. “Ayah tahu aku masih di sini, kan?” tanyanya kepada pelatih. Setelah telepon pelatih tersambung dan Ayah mengatakan sedang menuju sanggar, Fajar berhenti mondar-mandir lalu duduk menunggu.',
'Kelompokkan setiap pernyataan sebagai Sesuai atau Tidak sesuai dengan cerita.',
['Fajar kesal karena latihan belum dimulai.','Fajar lebih tenang setelah mendapat kabar Ayah.','Fajar takut pelatih akan mengambil tasnya.','Fajar pulang sendiri sebelum telepon tersambung.'],['Tidak sesuai','Sesuai','Tidak sesuai','Tidak sesuai'],
'Duduk setelah mondar-mandir menandai perubahan keadaan Fajar.',
'Fajar ingin memastikan Ayah mengetahui keberadaannya. Kabar bahwa Ayah sedang menuju sanggar membuatnya lebih tenang. Tidak ada masalah awal latihan, ancaman tas, atau kepulangan sendiri.',
'Cocokkan setiap klaim dengan sebab kegelisahan dan akhir cerita.',
'Hanya satu pernyataan didukung; tiga lainnya menambahkan kejadian yang tidak ada.',
['Cerita membahas penjemputan, bukan penundaan awal latihan.','Berhenti mondar-mandir sesudah kabar Ayah mendukung rasa lebih tenang.','Pelatih membantu menelepon; ancaman terhadap tas tidak diceritakan.','Fajar masih duduk menunggu setelah telepon berhasil tersambung.'],
'MUDAH: tindakan sebelum dan sesudah kabar memperlihatkan emosi secara sederhana.','Lebih tenang tidak dimaknai sudah bertemu Ayah; ia masih menunggu.');
add('PG_TUNGGAL',
'Untuk majalah dinding, Jihan menggambar pohon dengan daun ungu. “Daun biasanya hijau,” komentar Edo. Jihan menggulung kertasnya tanpa menjawab. Ketika Edo menambahkan, “Tapi ungu membuat gambar mimpimu menarik. Boleh kubantu memberi bingkai?”, Jihan membuka kembali gulungannya dan menggeser pensil warna ke arah Edo.',
'Mengapa Jihan bersedia melanjutkan pekerjaannya bersama Edo?',
['Ia akhirnya merasa gagasannya dihargai oleh Edo.','Ia ingin Edo mengganti semua daun menjadi hijau.','Ia menyadari bahwa menggambar pohon dilarang.','Ia tidak lagi membutuhkan pensil warna.'],['A'],
'Hubungkan komentar kedua Edo dengan respons Jihan.',
'Jihan sempat menutup gambar setelah komentar tentang warna daun. Ketika Edo menghargai keunikan gambar dan menawarkan bantuan, Jihan membukanya lagi. Perubahan itu menunjukkan ia merasa idenya diterima.',
'Bandingkan dua respons Jihan terhadap dua komentar Edo yang berbeda.',
'Tidak ada permintaan mengganti warna daun; bantuan yang ditawarkan adalah bingkai.',
['Pujian terhadap gambar mimpi diikuti keterbukaan untuk bekerja bersama.','Edo menawarkan bingkai, bukan perubahan warna seluruh daun.','Tidak ada aturan yang melarang pohon; pembicaraan tentang pilihan warna.','Pensil digeser agar dapat dipakai bersama, bukan dibuang karena tidak diperlukan.'],
'SEDANG: perlu menghubungkan komentar awal, komentar lanjutan, dan gerak Jihan.','Menggulung gambar dibaca dalam rangkaian interaksi, bukan dianggap bukti pasti kemarahan.');
add('PG_TUNGGAL',
'Sebelum pemilihan ketua regu, Yuda mengatakan bahwa ia ingin mendapat jabatan itu. Hasil suara justru memilih Intan. Yuda diam sebentar, lalu mengambil buku jadwal. “Kamu perlu daftar giliran piket? Catatanku boleh dipakai,” ujarnya kepada Intan. Ia tetap mengikuti rapat sampai selesai.',
'Simpulan paling tepat tentang Yuda adalah ....',
['Ia berpura-pura mengikuti rapat agar Intan kehilangan jabatan.','Ia sama sekali tidak pernah berharap menjadi ketua.','Ia dapat menerima hasil meskipun harapannya tidak terpenuhi.','Ia menyerahkan catatan karena ingin segera meninggalkan rapat.'],['C'],
'Bedakan harapan awal Yuda dengan sikapnya setelah hasil diumumkan.',
'Yuda ingin menjadi ketua, tetapi tetap mendukung Intan dengan menyediakan catatan dan mengikuti rapat. Ia menunjukkan penerimaan meskipun hasil berbeda dari keinginannya.',
'Nilai sikap akhir melalui tindakan, tanpa menghapus harapan awal.',
'Tidak terpilih bukan bukti niat membalas atau mengganggu ketua baru.',
['Tidak ada tindakan menghalangi Intan; Yuda justru menyediakan bantuan.','Keinginan mendapat jabatan disebut sebelum pemilihan.','Bantuan dan kehadiran sampai akhir menunjukkan penerimaan hasil.','Yuda tidak segera pergi; ia tetap mengikuti seluruh rapat.'],
'SEDANG: pembaca mempertahankan dua keadaan, berharap lalu menerima hasil.','Tidak menyatakan Yuda pasti tidak kecewa; penerimaan dapat hadir bersama kecewa.');
add('PG_TUNGGAL',
'Selama latihan paduan suara, suara Nuri beberapa kali tertinggal. Ia mundur ke barisan belakang. Selesai latihan, Wulan tidak menegurnya di depan kelompok. Ia mendekat dan berkata, “Bagian masuknya memang cepat. Mau kita hitung ketukannya berdua besok?” Nuri mengangguk dan mencatat waktu latihan tambahan.',
'Alasan Wulan berbicara secara pribadi paling masuk akal adalah ....',
['Ia ingin menyembunyikan jadwal latihan dari guru.','Ia ingin membantu tanpa membuat Nuri semakin malu.','Ia takut Nuri mengambil posisinya sebagai penyanyi utama.','Ia ingin menghentikan kegiatan paduan suara.'],['B'],
'Perhatikan cara Wulan memilih waktu dan menawarkan bantuan.',
'Nuri menarik diri setelah kesulitan bernyanyi. Wulan menunggu latihan selesai, tidak menegur di depan kelompok, lalu menawarkan latihan berdua. Cara itu membantu sambil menjaga perasaan Nuri.',
'Hubungkan keadaan teman dengan cara tokoh menyampaikan bantuan.',
'Gunakan alasan yang menjelaskan sekaligus percakapan pribadi dan tawaran latihan.',
['Tidak ada larangan guru mengetahui jadwal tambahan.','Pendekatan pribadi sesuai dengan keadaan Nuri yang sudah mundur dari barisan.','Tidak disebut ada perebutan peran penyanyi utama.','Tawaran latihan tambahan mendukung kelanjutan paduan suara.'],
'SEDANG: maksud tindakan pribadi disimpulkan dari situasi dan isi dialog.','Frasa paling masuk akal membatasi inferensi pada bukti; tidak mengklaim pikiran Wulan disebut langsung.');
add('PG_TUNGGAL',
'Paket bibit kelas datang saat Arga bertugas menyiram kebun. Ia hampir merobek pembungkusnya ketika membaca nama Bu Ratih di bagian penerima. Arga membawa paket itu ke ruang guru. “Saya penasaran isinya, Bu, tetapi belum minta izin membukanya.” Bu Ratih lalu mengajaknya membuka paket bersama.',
'Pertentangan dalam diri Arga sebelum menyerahkan paket adalah antara ....',
['keinginan menyiram dan ketakutan pada tanaman','keinginan pulang dan kewajiban membeli bibit','rasa marah dan keinginan menyalahkan pengirim','rasa ingin tahu dan kesadaran untuk meminta izin'],['D'],
'Cari keinginan yang ia tahan dan alasan ia menahannya.',
'Arga ingin mengetahui isi paket, tetapi menghentikan tindakan ketika melihat penerimanya orang lain. Ucapannya tentang belum meminta izin menegaskan pertentangan rasa ingin tahu dengan penghormatan pada izin.',
'Temukan dua dorongan yang bertemu tepat sebelum keputusan tokoh.',
'Jangan mengganti rasa penasaran dengan marah atau takut yang tidak disebut.',
['Tidak ada ketakutan pada tanaman; paketlah yang menarik perhatian Arga.','Tidak disebut jadwal pulang atau tugas membeli bibit.','Arga tidak menyalahkan pengirim dan tidak menunjukkan marah.','Penasaran disebut langsung, sedangkan penundaan membuka menunjukkan batas izin.'],
'SEDANG: mengidentifikasi konflik batin dari tindakan yang dihentikan dan dialog.','Paket bibit kelas tetap berlabel penerima guru, sehingga kebutuhan izin dijelaskan.');
add('PG_TUNGGAL',
'Pada latihan sepak takraw, Damar gagal menerima bola dan tertawa keras. “Memang aku paling hebat kalau membuat bola jatuh,” katanya. Namun, ketika teman-teman bubar, ia meminta pelatih mengulang latihan penerimaan bola. Damar mencoba berkali-kali sampai keringat membasahi lehernya.',
'Bagaimana sebaiknya ucapan bercanda Damar dipahami berdasarkan tindakannya sesudah itu?',
['Ia menutupi rasa tidak enak atas kegagalan, tetapi tetap ingin memperbaiki kemampuan.','Ia sungguh merasa menjatuhkan bola adalah tujuan latihan.','Ia menolak nasihat pelatih dan ingin semua orang pulang.','Ia tidak peduli pada permainan karena hanya ingin membuat lelucon.'],['A'],
'Jangan berhenti pada candaan; baca permintaan Damar kepada pelatih.',
'Candaan muncul setelah kegagalan, tetapi latihan berulang menunjukkan Damar menganggap keterampilan itu penting. Ucapan merendahkan diri lebih tepat dibaca sebagai cara menghadapi rasa tidak enak, bukan ketidakpedulian.',
'Uji makna ucapan dengan tindakan tokoh ketika perhatian teman-teman sudah beralih.',
'Latihan tambahan membantah penafsiran bahwa Damar sengaja ingin selalu gagal.',
['Candaan sesudah gagal dan usaha sungguh-sungguh mendukung penafsiran ini.','Permintaan memperbaiki penerimaan bola menunjukkan jatuhnya bola bukan tujuan.','Damar meminta bantuan pelatih, bukan menolak nasihatnya.','Usaha berkali-kali menunjukkan kepedulian pada kemampuan bermain.'],
'SEDANG: makna candaan perlu dibaca bersama tindakan berikutnya.','Rasa tidak enak lebih terbuka daripada menetapkan malu berat; bukti tidak mendukung tingkat emosi tertentu.');
add('PG_TUNGGAL',
'Ayah mengajak Seno memilih sepatu untuk mengganti sepatunya yang sempit. Seno menunjuk model sederhana, lalu melihat adiknya mengelus tas sekolah yang talinya hampir putus. “Sepatuku cukup yang ini, Yah. Boleh kita lihat tas untuk Rafi juga?” Ia menyerahkan kembali sepatu lain yang lebih mahal kepada penjaga toko.',
'Sifat Seno yang paling didukung cerita adalah ....',
['sulit mengambil keputusan karena semua sepatu sempit','ingin menguasai pilihan belanja adiknya','peka terhadap kebutuhan anggota keluarga','malas mencoba barang yang ditawarkan penjaga'],['C'],
'Perhatikan apa yang Seno lihat sebelum mengubah pilihan belanja.',
'Seno memperhatikan tas adiknya yang hampir putus, lalu memilih sepatu sederhana agar kebutuhan adik juga dipertimbangkan. Tindakan itu menunjukkan kepekaan terhadap keluarga, bukan keinginan menguasai adik.',
'Hubungkan pengamatan terhadap orang lain dengan keputusan tokoh.',
'Tidak perlu menduga jumlah uang keluarga; kepedulian tampak dari permintaannya.',
['Sepatu lama yang sempit; tidak disebut semua sepatu di toko sempit.','Seno mengusulkan melihat tas, bukan memaksa Rafi memilih model tertentu.','Kondisi tas Rafi memicu usul untuk memenuhi kebutuhan adik juga.','Tidak ada penolakan mencoba karena malas; keputusan berkaitan dengan tas adik.'],
'SEDANG: sifat disimpulkan melalui hubungan pengamatan dan pilihan.','Tidak menyatakan keluarga pasti kekurangan uang atau Seno batal membeli sepatu.');
add('PG_TUNGGAL',
'Pada papan pengumuman, nama Tari tercantum sebagai peserta pameran, tetapi nama Rendi yang membantu membuat rangka miniatur tidak tertulis. Tari membaca daftar itu, lalu mengetuk pintu ruang panitia. “Karyanya memang idemu,” kata panitia. Tari menjawab, “Tetapi rangkanya tidak akan berdiri tanpa bantuan Rendi. Tolong tambahkan namanya.”',
'Mengapa Tari meminta nama Rendi ditambahkan?',
['Ia ingin menghindari tanggung jawab atas miniaturnya.','Ia menganggap semua ide berasal dari panitia.','Ia merasa namanya sendiri salah ditulis.','Ia menghargai sumbangan kerja Rendi.'],['D'],
'Jawaban Tari menjelaskan bagian karya yang dikerjakan Rendi.',
'Tari mengakui bantuan Rendi pada rangka yang membuat miniatur bisa berdiri. Ia ingin penghargaan pada karya mencakup orang yang benar-benar berkontribusi.',
'Cari alasan eksplisit tokoh ketika ia meminta perubahan pengumuman.',
'Penambahan nama tidak sama dengan penghapusan nama Tari.',
['Tari tidak menolak perannya sebagai pemilik ide atau pembuat karya.','Panitia justru menyatakan ide karya milik Tari.','Tidak disebut ada kesalahan ejaan pada nama Tari.','Tari menyebut kontribusi rangka sebagai alasan nama Rendi perlu tercantum.'],
'SEDANG: memahami motif penghargaan di balik permintaan administratif.','Rendi dihargai atas rangka, bukan dinyatakan sebagai pencetus ide.');
add('PG_TUNGGAL',
'Bus wisata berhenti di museum. Semua anak turun cepat, kecuali Hana yang masih memeriksa kursinya. “Dompetmu hilang?” tanya guru. Hana menggeleng dan mengangkat kantong sampah kecil. “Tadi bungkus rotiku jatuh ke sela kursi. Aku tidak mau meninggalkannya untuk dibersihkan orang lain.” Setelah menemukannya, ia menyusul rombongan.',
'Sifat Hana yang paling jelas terlihat adalah ....',
['khawatir tertinggal karena kehilangan dompet','bertanggung jawab atas sampahnya sendiri','ingin mendapat giliran pertama masuk museum','senang memisahkan diri dari semua kegiatan'],['B'],
'Gunakan penjelasan Hana, bukan dugaan pertama gurunya.',
'Hana kembali memeriksa kursi untuk mengambil bungkus rotinya, bukan mencari dompet. Ia tidak ingin memindahkan kewajiban membersihkan sampahnya kepada orang lain.',
'Bedakan dugaan tokoh lain dengan alasan yang dikonfirmasi tokoh utama.',
'Hana menyusul rombongan setelah tugasnya selesai, sehingga bukan menghindari kunjungan.',
['Hana menggeleng ketika ditanya tentang dompet.','Ia mencari dan mengambil bungkus rotinya agar tidak dibersihkan orang lain.','Ia justru turun belakangan, bukan mengejar posisi pertama.','Ia menyusul kelompok setelah menemukan sampah.'],
'SEDANG: perlu menolak dugaan awal guru dan memakai penjelasan terkonfirmasi.','Tanggung jawab ditautkan pada sampah pribadi, bukan asumsi pekerjaan petugas bus.');
add('PG_TUNGGAL',
'Nadim menulis namanya untuk lomba bercerita, tetapi menjelang latihan ia berkali-kali meminta teman maju lebih dulu. “Nanti kalau aku lupa ceritanya, bagaimana?” bisiknya. Kakaknya membantu membuat kartu berisi kata kunci. Pada latihan berikutnya, Nadim masih menggenggam kartu itu, tetapi ia mengangkat tangan untuk mendapat giliran pertama.',
'Perubahan perasaan Nadim yang paling tepat adalah ....',
['dari ragu menjadi lebih berani mencoba','dari bangga menjadi ingin menyalahkan kakak','dari tenang menjadi menolak latihan','dari bosan menjadi takut pada kartu'],['A'],
'Perhatikan perbedaan sikap Nadim terhadap urutan tampil.',
'Awalnya Nadim menunda giliran karena takut lupa. Setelah mendapat alat bantu, ia mau tampil pertama meskipun masih memegang kartu. Ini menunjukkan keberanian bertambah, bukan hilangnya seluruh kegugupan.',
'Gunakan perubahan keputusan sebagai bukti perubahan emosi.',
'Lebih berani tidak berarti pasti sudah hafal sempurna atau bebas gugup.',
['Menunda giliran berubah menjadi menawarkan diri tampil pertama.','Tidak ada kebanggaan awal atau tuduhan terhadap kakak.','Nadim mengikuti latihan berikutnya dan meminta giliran.','Kartu membantu; tidak ada bukti ia takut pada benda itu.'],
'SEDANG: perubahan dinilai relatif, bukan menyamakan bantuan dengan keberanian mutlak.','Kata lebih menjaga ketepatan karena kartu masih digenggam.');
add('PG_TUNGGAL',
'Saat kerja kelompok, Bagas cepat-cepat menyelesaikan poster tanpa bertanya kepada anggota lain. Ketika hasilnya diperiksa, beberapa informasi penting belum tercantum. Bagas hendak membela diri, tetapi melihat catatan lengkap di tangan Aisyah. Ia meletakkan spidol. “Aku terlalu buru-buru. Sekarang kita susun dari catatan kalian.”',
'Apa yang berubah pada sikap Bagas?',
['Ia semakin yakin hanya pekerjaannya yang layak dipakai.','Ia memutuskan tidak akan ikut bekerja lagi.','Ia mulai mau mendengar dan memakai sumbangan teman.','Ia menyalahkan Aisyah karena menyimpan catatan.'],['C'],
'Bandingkan cara Bagas bekerja pada awal dan akhir cerita.',
'Awalnya Bagas bekerja sendiri tanpa meminta pendapat. Setelah melihat informasi yang terlewat dan catatan Aisyah, ia mengakui ketergesaan lalu mengajak memakai catatan teman. Sikapnya bergeser menjadi lebih terbuka.',
'Tandai kebiasaan awal, pemicu kesadaran, dan ajakan pada akhir.',
'Meletakkan spidol dalam konteks ini bukan bukti berhenti membantu selamanya.',
['Ajakan memakai catatan kalian bertentangan dengan mengutamakan hasil sendiri saja.','Bagas mengajak menyusun bersama, bukan meninggalkan kelompok.','Ia mengakui tergesa-gesa dan bersedia menyusun berdasarkan catatan teman.','Bagas mengakui kesalahan sendiri, tidak menuduh Aisyah.'],
'SEDANG: tiga tahap tindakan diperlukan untuk melihat perubahan sikap.','Makna meletakkan spidol diperjelas oleh ajakan menyusun bersama.');
add('PG_TUNGGAL',
'Sepulang sekolah, Mila melihat Bu Rukmi menutup kios lebih awal. Biasanya ia langsung membeli kue, tetapi hari itu ia melihat Bu Rukmi beberapa kali memijat pergelangan tangan. Mila menahan pertanyaan tentang kue kesukaannya. “Saya bantu masukkan bangku ini, Bu?” tanyanya. Ia mengangkat bangku kecil sesuai arahan Bu Rukmi.',
'Mengapa Mila tidak langsung menanyakan kue kesukaannya?',
['Ia lupa bahwa Bu Rukmi menjual kue.','Ia mendahulukan perhatian pada keadaan Bu Rukmi.','Ia ingin menggantikan Bu Rukmi sebagai pemilik kios.','Ia takut diminta membayar bangku kecil.'],['B'],
'Amati hal yang dilihat Mila sebelum ia menawarkan bantuan.',
'Gerakan memijat pergelangan tangan memberi petunjuk Bu Rukmi sedang tidak nyaman. Mila menunda keinginan membeli kue dan menawarkan bantuan yang sesuai, sehingga kepedulian menjadi alasan paling kuat.',
'Cari pengamatan yang mengubah kebiasaan tokoh.',
'Jangan menyimpulkan penyakit tertentu dari gerak memijat tangan.',
['Mila justru memiliki kue kesukaan di kios itu.','Ia melihat keadaan Bu Rukmi lalu beralih dari membeli kue menjadi membantu.','Bantuan memasukkan bangku tidak menunjukkan keinginan mengambil alih kios.','Tidak ada urusan pembayaran bangku atau ancaman dari Bu Rukmi.'],
'SEDANG: motif dipahami dari pengamatan dan penundaan keinginan pribadi.','Tidak menetapkan diagnosis; cukup menyimpulkan perhatian pada ketidaknyamanan.');
add('PG_TUNGGAL',
'Buku cerita yang dipinjamkan Salma kembali dengan sampul terlipat. Iwan segera berkata, “Adikku yang memegangnya kemarin.” Salma menarik napas lalu menunjuk rak kosong. “Aku meminjamkan ini kepadamu. Lain kali simpan di tempat yang tidak dijangkau adikmu, ya.” Ia menerima buku itu tanpa membentak.',
'Sikap Salma saat menanggapi Iwan adalah ....',
['membenarkan bahwa peminjam tidak perlu menjaga buku','menolak berbicara tentang kerusakan sampul','ingin menghukum adik Iwan di depan kelas','tegas mengingatkan tanggung jawab sambil tetap tenang'],['D'],
'Perhatikan isi teguran dan cara Salma menyampaikannya.',
'Salma tetap menegaskan bahwa Iwan adalah peminjam yang bertanggung jawab menjaga buku. Ia memberi saran penyimpanan tanpa membentak, sehingga sikapnya tegas sekaligus tenang.',
'Nilai isi ucapan dan cara penyampaian secara bersama.',
'Tenang tidak berarti setuju bahwa kerusakan boleh diabaikan.',
['Salma mengingatkan bahwa buku dipinjamkan kepada Iwan.','Ia langsung membicarakan cara menjaga buku pada peminjaman berikutnya.','Tidak ada hukuman terhadap adik atau adegan di depan kelas.','Ia menjelaskan tanggung jawab dan saran tanpa membentak.'],
'SEDANG: mengintegrasikan ketegasan isi dan ketenangan perilaku.','Tidak menuntut Salma pasti tidak kesal; yang dinilai adalah sikap tanggapannya.');
add('PGK_MA',
'Joko mengira Kirana sengaja tidak membalas salamnya di halaman. Ia hampir menegur dengan keras. Ketika mendekat, ia melihat Kirana memakai alat bantu dengar dan sedang mengganti baterainya bersama guru. Joko menunggu, lalu melambai di depan Kirana. “Tadi kukira kamu mengabaikanku. Maaf, aku belum tahu,” katanya.',
'Pilih semua simpulan yang didukung perubahan tindakan Joko.',
['Ia meninjau kembali dugaan awal setelah mendapat informasi baru.','Ia memutuskan Kirana harus selalu mendengar salam dari jauh.','Ia tetap yakin Kirana sengaja meremehkannya.','Ia memilih cara menyapa yang dapat dilihat Kirana.'],['A','D'],
'Bandingkan dugaan sebelum mendekat dengan ucapan sesudah melihat keadaan Kirana.',
'Joko membatalkan niat menegur ketika memahami situasi alat bantu dengar. Permintaan maaf mengoreksi dugaan awal, sedangkan lambaian menjadi cara menyapa yang terlihat.',
'Temukan informasi baru, lalu cek keputusan mana yang benar-benar berubah.',
'Jangan menjadikan alat bantu dengar dasar asumsi tentang seluruh kemampuan Kirana.',
['Ucapan tadinya mengira dan permintaan maaf menandai koreksi dugaan.','Tidak ada tuntutan agar Kirana mendengar salam dari jarak tertentu.','Permintaan maaf menunjukkan Joko tidak mempertahankan tuduhan awal.','Joko melambai di depan Kirana sehingga sapaan dapat dilihat.'],
'SEDANG: menautkan informasi baru dengan perubahan penilaian dan cara menyapa.','Tidak menggeneralisasi kondisi pendengaran; hanya situasi penggantian baterai yang digunakan.');
add('PGK_MA',
'Latihan tari akan dimulai, tetapi kain selendang Ayu belum ditemukan. Ayu memeriksa tas dengan tangan gemetar. Lani berkata, “Aku masih punya satu di lemari sanggar. Kita ambil bersama.” Setelah kain itu dipakai, Ayu dapat mengikuti hitungan. Usai latihan, ia melipat selendang Lani dengan hati-hati dan berjanji mengembalikannya setelah dicuci.',
'Pilih semua penafsiran yang sesuai dengan cerita.',
['Ayu gemetar karena ingin meninggalkan kelompok selamanya.','Lani membantu dengan menawarkan barang dan pendampingan.','Ayu menunjukkan penghargaan terhadap bantuan Lani.','Ayu langsung menganggap selendang pinjaman sebagai miliknya.'],['B','C'],
'Pisahkan keadaan saat kehilangan perlengkapan dari sikap setelah dibantu.',
'Lani menawarkan selendang sekaligus menemani mengambilnya. Ayu merawat barang pinjaman dan berjanji mengembalikannya bersih sebagai bentuk penghargaan. Tidak ada bukti ingin keluar dari kelompok atau mengambil hak milik.',
'Periksa bukti untuk penolong dan penerima bantuan secara terpisah.',
'Memakai barang untuk latihan tidak mengubah statusnya menjadi milik peminjam.',
['Gemetar muncul saat selendang hilang; tidak ada niat meninggalkan kelompok selamanya.','Tawaran kain dan ajakan mengambil bersama merupakan dua bentuk bantuan.','Melipat hati-hati dan rencana mencuci sebelum mengembalikan menunjukkan penghargaan.','Janji mengembalikan menegaskan Ayu tetap mengakui kepemilikan Lani.'],
'SEDANG: menghubungkan bantuan praktis dengan respons penghargaan sesudahnya.','Tidak menyatakan selendang sudah dicuci; itu masih janji Ayu.');
add('PGK_MA',
'Ketika percobaan penyaring air gagal, Ilham menatap botol keruh dan menutup buku catatannya. “Kita ulang minggu depan saja,” katanya. Siska menunjukkan lapisan pasir yang tertukar dengan kerikil. Ilham membuka buku lagi. “Kalau urutannya kita benahi sekarang, mungkin masih sempat diuji.” Ia mulai mencatat susunan baru.',
'Pilih semua bukti bahwa harapan Ilham untuk melanjutkan percobaan mulai tumbuh kembali.',
['Ia membuka lagi buku catatannya.','Ia melihat botol air yang masih keruh sebelum mendapat penjelasan.','Ia mengusulkan perbaikan susunan untuk diuji saat itu.','Ia mencatat susunan penyaring yang baru.'],['A','C','D'],
'Cari tindakan setelah Siska menunjukkan sumber kesalahan.',
'Membuka buku, mengusulkan perbaikan segera, dan mencatat susunan baru menunjukkan Ilham kembali mau mencoba. Menatap air keruh terjadi sebelum penjelasan dan justru disertai niat menunda.',
'Tentukan titik perubahan, lalu pilih bukti yang berada setelah titik itu.',
'Mulai berharap tidak sama dengan sudah berhasil menghasilkan air jernih.',
['Membuka kembali catatan membalik tindakan menutup buku saat ingin menunda.','Pengamatan air keruh mendahului penjelasan dan diikuti usul berhenti sementara.','Rencana membenahi sekarang menunjukkan kemauan mencoba lagi.','Catatan baru merupakan persiapan nyata untuk melanjutkan uji.'],
'SEDANG: memilih bukti perubahan berdasarkan urutan waktu.','Air belum dinyatakan jernih; penilaian dibatasi pada bangkitnya usaha.');
add('PGK_MA',
'Pada acara tukar cerita keluarga, Risa membawa foto neneknya yang baru meninggal. Ia terdiam ketika gilirannya tiba. Ketua kelas menawarkan untuk melewati gilirannya tanpa bertanya macam-macam. Risa mengusap mata, lalu berkata, “Aku mau bercerita, tapi tunggu sebentar.” Teman-temannya menunggu tanpa mendesak.',
'Pilih semua penilaian yang didukung cerita.',
['Risa menolak selamanya untuk menceritakan neneknya.','Diamnya teman-teman membuktikan mereka tidak peduli.','Ketua kelas sengaja memaksa Risa mengakhiri cerita.','Teman-teman memberi Risa waktu menghadapi perasaannya.'],['D'],
'Perhatikan permintaan tunggu sebentar dan respons teman-teman.',
'Risa masih ingin bercerita, tetapi membutuhkan waktu. Teman-teman menunggu tanpa mendesak, sehingga mereka menghormati kebutuhan emosinya. Diam dalam situasi ini bukan bukti tidak peduli.',
'Baca tindakan diam sesuai konteks permintaan tokoh, bukan sebagai sikap yang selalu buruk.',
'Bentuk MA dapat memiliki satu jawaban benar; periksa semua pilihan sebelum memutuskan.',
['Risa secara jelas mengatakan masih mau bercerita.','Mereka menunggu sesuai permintaan, sehingga diam tidak membuktikan ketidakpedulian.','Ketua kelas memberi pilihan melewati giliran, bukan memaksa menghentikan cerita.','Menunggu tanpa tekanan memberi ruang bagi Risa untuk siap berbicara.'],
'SEDANG: perlu memahami empati dalam tindakan tidak mendesak; MA memiliki satu kunci.','Tidak memberi diagnosis kesedihan atau menganggap Risa harus segera bercerita.');
add('PGK_KATEGORI',
'Saat peta buatan kelompok robek, Vino langsung menatap Cika yang duduk paling dekat. Cika diam dan menunjukkan ujung paku yang menonjol di papan. Vino memeriksa sobekan yang tersangkut di sana. Ia menunduk. “Aku terlalu cepat curiga. Maaf.” Setelah itu, ia mengajak Cika menambal peta.',
'Tentukan apakah setiap pernyataan Didukung atau Tidak didukung oleh cerita.',
['Vino mula-mula menduga Cika terkait dengan robeknya peta.','Vino mengubah penilaiannya setelah memeriksa bukti.','Cika mengaku merobek peta karena marah.','Permintaan maaf Vino menunjukkan ia menyadari kekeliruan sikapnya.'],['Didukung','Didukung','Tidak didukung','Didukung'],
'Paku dan sobekan menjadi informasi penting di tengah cerita.',
'Pandangan awal Vino disertai pengakuan terlalu cepat curiga menguatkan dugaan awalnya. Setelah melihat paku, ia meminta maaf dan mengajak memperbaiki. Cika tidak mengaku merobek atau menyatakan marah.',
'Pisahkan dugaan awal, pemeriksaan bukti, dan pengakuan setelahnya.',
'Duduk paling dekat tidak cukup untuk membuktikan Cika pelakunya.',
['Pengakuan terlalu cepat curiga menjelaskan makna tatapan awal kepada Cika.','Pemeriksaan paku diikuti perubahan sikap dan permintaan maaf.','Cika menunjukkan paku tanpa mengakui tindakan merobek.','Ucapan aku terlalu cepat curiga merupakan pengakuan kekeliruan.'],
'SEDANG: menguji perubahan prasangka setelah bukti konkret.','Didukung tidak berarti mengetahui seluruh penyebab peta robek; yang pasti adalah perubahan penilaian Vino.');
add('PGK_KATEGORI',
'Bu Diah mengumumkan bahwa cerpen Wira terpilih untuk dibacakan di radio sekolah. Wira tersenyum, tetapi segera menatap naskah yang penuh coretan dari Tami. Saat diwawancarai, ia berkata, “Tami membantu menemukan akhir yang lebih jelas. Aku ingin ia ikut menjelaskan prosesnya.” Wira menggeser kursi agar tersedia tempat di sampingnya.',
'Kelompokkan setiap tafsiran sebagai Didukung atau Tidak didukung.',
['Wira menganggap coretan Tami merusak cerpennya.','Wira menyesal cerpennya terpilih untuk radio.','Wira ingin menyingkirkan Tami dari proses wawancara.','Wira menghargai bantuan Tami dan ingin melibatkannya.'],['Tidak didukung','Tidak didukung','Tidak didukung','Didukung'],
'Ucapan Wira dan kursi yang digeser memberikan petunjuk yang sejalan.',
'Wira mengakui bantuan Tami dalam memperjelas akhir cerita dan menyediakan tempat untuknya. Senyum menunjukkan penerimaan kabar baik; coretan dilihat bersama pengakuan bantuan, bukan dianggap kerusakan.',
'Gunakan ucapan dan tindakan akhir untuk menguji arti pandangan pada naskah.',
'Jangan otomatis mengartikan coretan sebagai ejekan atau penolakan.',
['Wira menyebut hasil bantuan Tami secara positif, bukan kerusakan.','Ia tersenyum dan bersedia diwawancarai; penyesalan tidak dinyatakan.','Ia meminta Tami ikut dan menyediakan tempat di sisinya.','Pengakuan kontribusi dan ruang kursi sama-sama menunjukkan pelibatan.'],
'SEDANG: makna coretan ditentukan lewat penjelasan kontribusi dan tindakan pelibatan.','Tidak menyimpulkan hak kepengarangan bersama; hanya menghargai bantuan yang disebut.');
add('PGK_KATEGORI',
'Fina membayangkan akan mendapat peran utama dalam drama. Ketika diberi tugas membuat bunyi hujan di belakang panggung, ia berkata pelan, “Jadi penonton tidak akan melihatku?” Saat latihan, ia melihat adegan menjadi hidup ketika bunyi hujannya masuk tepat waktu. Sesudahnya, Fina meminta berlatih sekali lagi agar bunyinya lebih halus.',
'Tentukan apakah pernyataan berikut Didukung atau Tidak didukung.',
['Fina sejak awal lebih ingin tampil terlihat oleh penonton.','Fina meminta latihan ulang karena ingin mengacaukan adegan.','Fina mulai menekuni tugas setelah melihat pengaruhnya pada adegan.','Fina kemudian dipastikan memperoleh peran utama.'],['Didukung','Tidak didukung','Didukung','Tidak didukung'],
'Bandingkan harapan awal dengan alasan latihan ulang pada akhir.',
'Harapan peran utama dan pertanyaan tentang dilihat penonton menunjukkan keinginan tampil. Sesudah menyadari bunyi hujan menghidupkan adegan, Fina ingin memperhalus hasilnya. Tidak ada perubahan pembagian peran.',
'Ikuti perubahan penghargaan tokoh terhadap tugas yang semula kurang diinginkan.',
'Mulai menekuni tugas bukan berarti seluruh harapan awal hilang atau perannya berganti.',
['Harapan mendapat peran utama dan pertanyaan tentang penonton mendukung keinginan terlihat.','Tujuan bunyi lebih halus menunjukkan perbaikan, bukan kekacauan.','Pengaruh bunyi pada adegan disusul permintaan latihan ulang.','Teks tidak menyebut penetapan peran baru setelah latihan.'],
'SEDANG: menautkan harapan awal dengan penemuan arti tugas di balik panggung.','Penilaian dibatasi pada perilaku menekuni tugas, tidak mengklaim Fina pasti sepenuhnya puas.');
add('PGK_KATEGORI',
'Doni meminjam kompas milik pamannya untuk kegiatan pramuka. Ketika jarumnya tidak bergerak, Doni menyimpan kompas di tas dan berniat diam saja. Namun, malamnya ia menemui paman. “Aku takut Paman kecewa. Tadi kompasnya terjatuh saat kupakai.” Paman mengajaknya memeriksa kompas bersama, dan Doni mengambilnya dari tas.',
'Nilai setiap pernyataan sebagai Didukung atau Tidak didukung oleh cerita.',
['Doni sempat ingin menyembunyikan masalah kompas.','Doni akhirnya menceritakan kejadian meskipun merasa takut.','Paman langsung memutuskan Doni dilarang ikut pramuka.','Doni bersedia memperlihatkan kompas untuk diperiksa.'],['Didukung','Didukung','Tidak didukung','Didukung'],
'Keinginan awal Doni tidak sama dengan keputusan akhirnya.',
'Doni sempat berniat diam, lalu mengakui kompas terjatuh dan rasa takutnya. Mengambil kompas dari tas menindaklanjuti ajakan paman memeriksa. Tidak ada larangan mengikuti pramuka.',
'Pisahkan niat awal, pengakuan malam hari, dan tindakan sesudah respons paman.',
'Jarum tidak bergerak belum menjadi bukti kerusakan permanen.',
['Niat diam setelah menyimpan kompas menunjukkan upaya awal menyembunyikan masalah.','Ia mengakui kompas terjatuh sekaligus menyebut takut mengecewakan paman.','Respons paman adalah ajakan memeriksa bersama, bukan hukuman larangan.','Mengambil kompas menyiapkan benda itu untuk pemeriksaan.'],
'SEDANG: membaca perubahan keputusan sambil mempertahankan adanya rasa takut.','Tidak memastikan kompas rusak permanen atau paman tidak kecewa; keduanya belum diketahui.');
add('PG_TUNGGAL',
'Larasati berlatih menjadi pembawa acara, tetapi pada hari pentas ia diminta menggantikan petugas lampu yang sakit. “Berarti semua latihanku tidak terpakai,” katanya sambil menutup kartu acara. Dari meja lampu, ia melihat pembawa acara pengganti kebingungan ketika satu penampilan belum siap. Larasati menyorot kartu urutan yang disiapkannya dan memberi isyarat jeda. Acara kembali lancar. Seusai pentas, ketika guru meminta maaf karena tugasnya berubah, ia menjawab, “Kartuku ternyata tetap berguna. Besok ajari aku lampu yang bagian kiri, Bu.”',
'Pemahaman Larasati pada akhir cerita yang paling menjelaskan perubahan sikapnya adalah ....',
['Ia pasti akan menjadi pembawa acara utama pada pentas berikutnya.','Petugas lampu lebih penting daripada semua pengisi acara.','Persiapannya tetap bernilai meskipun ia berkontribusi dari peran berbeda.','Guru mengganti tugasnya karena latihan pembawa acaranya buruk.'],['C'],
'Hubungkan keluhan awal, penggunaan kartu, dan permintaan belajar lampu.',
'Larasati awalnya menganggap persiapan sia-sia karena kehilangan peran yang diharapkan. Penggunaan kartu untuk menyelamatkan alur acara membuktikan persiapannya tetap bermanfaat. Kesediaan belajar lampu menunjukkan ia mulai menerima nilai kontribusi dari peran baru.',
'Cari keyakinan awal yang dibantah pengalaman, lalu cocokkan dengan dialog penutup.',
'Kesediaan belajar tidak membuktikan janji jabatan berikutnya atau perbandingan derajat antarperan.',
['Tidak ada janji mengenai tugas pada pentas berikutnya.','Larasati mengakui kegunaan kontribusinya, bukan mengunggulkan satu peran atas semua peran lain.','Kartu latihan dipakai dari meja lampu dan ia lalu ingin mendalami tugas baru.','Pergantian disebabkan petugas lampu sakit, bukan penilaian buruk terhadap latihannya.'],
'SULIT: mengintegrasikan harapan, tindakan lintas peran, perubahan penilaian, dan dialog penutup.','Bukan menyatakan kecewa lenyap seluruhnya; yang terbukti ialah perubahan makna kontribusi.');
add('PG_TUNGGAL',
'Aku mengira Kakek tidak menyukai rekaman wawancaraku. Setiap kali kuminta mengulang cerita perjalanan merantaunya, ia menunduk dan membetulkan posisi cangkir. Aku hampir menghapus rekaman. Lalu Kakek menyentuh foto seorang lelaki di rak. “Dulu aku berangkat bersamanya. Kalau bercerita, aku ingat dia belum sempat pulang.” Aku mematikan alat perekam. “Kita tidak harus melanjutkan sekarang.” Kakek mengangguk, lalu meminta agar rekaman yang sudah ada jangan dihapus.',
'Perubahan pemahaman tokoh aku yang paling tepat adalah ....',
['Ia menyadari diam Kakek berkaitan dengan kenangan yang berat, bukan semata penolakan terhadap wawancaranya.','Ia mengetahui Kakek tidak pernah ingin kisahnya direkam dalam keadaan apa pun.','Ia menyimpulkan foto itu harus disembunyikan agar Kakek selalu gembira.','Ia menganggap Kakek marah karena posisi cangkir tidak rapi.'],['A'],
'Bandingkan dugaan aku dengan penjelasan Kakek dan permintaan terakhirnya.',
'Gerak menunduk semula ditafsirkan sebagai ketidaksukaan terhadap rekaman. Penjelasan tentang teman merantau memberi sebab emosional lain. Aku memberi jeda, sementara permintaan menyimpan rekaman membantah penolakan mutlak terhadap wawancara.',
'Pisahkan penafsiran narator dari informasi yang kemudian diberikan tokoh lain.',
'Jangan memastikan nasib lelaki dalam foto lebih jauh daripada keterangan belum sempat pulang.',
['Ucapan tentang teman yang belum pulang menjelaskan beratnya kenangan dan mengubah dugaan narator.','Permintaan tidak menghapus rekaman menunjukkan rekaman tetap bernilai bagi Kakek.','Tidak ada permintaan menyembunyikan foto atau bukti bahwa itu akan menghapus kesedihan.','Cangkir adalah gerak saat menahan cerita; isi dialog tidak membahas kerapian.'],
'SULIT: mengoreksi perspektif narator dengan penjelasan tokoh dan respons yang tampak bertentangan.','Tidak menyebut teman Kakek meninggal; teks hanya menyebut belum sempat pulang.');
add('PG_TUNGGAL',
'Saat seleksi tim kuis, Galih menjawab paling banyak soal. Ia terkejut ketika pelatih memilih Nessa sebagai kapten. “Kalau begitu, buat apa aku belajar keras?” tanyanya. Pada simulasi berikutnya, Galih menjawab sebelum teman selesai berbicara sehingga dua petunjuk terlewat. Nessa menghentikan perdebatan dan meminta setiap anggota menyampaikan satu petunjuk. Jawaban kelompok akhirnya benar. Galih mengembalikan kartu giliran yang tadi ia simpan sendiri. “Besok aku mau latihan mendengarkan juga,” katanya.',
'Mengapa Galih akhirnya ingin berlatih mendengarkan?',
['Ia tidak lagi ingin menguasai pengetahuan untuk kuis.','Ia ingin menghindari semua pertanyaan sulit dari pelatih.','Ia menyadari Nessa dipilih semata karena lebih lama bersekolah.','Ia mulai memahami bahwa kemampuan tim memerlukan ruang bagi sumbangan anggota lain.'],['D'],
'Perhatikan akibat cara Galih menjawab dan hasil cara Nessa memimpin.',
'Galih semula menilai kelayakan kapten hanya dari banyaknya jawaban pribadi. Simulasi memperlihatkan bahwa mendominasi membuat petunjuk hilang, sedangkan memberi giliran membantu tim. Mengembalikan kartu dan meminta latihan mendengar menandai perubahan ukuran keberhasilan.',
'Bandingkan dua cara bekerja dan konsekuensinya, lalu baca keputusan akhir.',
'Galih menambah kemampuan mendengar, bukan menyatakan akan berhenti belajar pengetahuan.',
['Tidak ada penolakan belajar; ia ingin menambah keterampilan mendengarkan.','Permintaan latihan tidak dikaitkan dengan menghindari soal sulit.','Lama bersekolah tidak disebut sebagai alasan pemilihan kapten.','Keberhasilan setelah semua memberi petunjuk menunjukkan pentingnya ruang bagi anggota lain.'],
'SULIT: mengintegrasikan kekecewaan pribadi, kegagalan interaksi, hasil strategi tim, dan perubahan tujuan.','Tidak memastikan seluruh alasan pelatih; simpulan hanya pemahaman yang didukung pengalaman Galih.');
add('PG_TUNGGAL',
'Lila kesal ketika sahabatnya, Amel, tidak mau ikut berjualan pada bazar bantuan buku. “Kamu tidak peduli, ya?” katanya. Amel hanya menggeleng. Sore itu Lila melihat Amel menempelkan label harga dalam ruang yang sepi. “Kalau ramai, suaraku sering macet. Tapi label ini bisa kuselesaikan,” kata Amel. Lila terdiam, lalu menyerahkan tumpukan label tanpa menarik Amel ke halaman. Saat guru bertanya tentang pembagian kerja, Lila menyebut Amel sebagai penyiap label, bukan sebagai teman yang absen.',
'Gabungan tindakan Lila pada akhir cerita menunjukkan bahwa ia ....',
['menganggap Amel harus bekerja sendirian sebagai hukuman','mengubah ukuran kepedulian dari kesediaan tampil menjadi kesediaan memberi kontribusi yang sesuai','berpura-pura menerima Amel agar guru tidak mengetahui bazar itu ramai','memutuskan kegiatan penjualan tidak lagi membutuhkan bantuan siapa pun'],['B'],
'Hubungkan penjelasan Amel dengan cara Lila memberi tugas dan melaporkannya.',
'Lila semula menyamakan kepedulian dengan ikut berjualan di keramaian. Setelah mengetahui kesulitan Amel dan melihat pekerjaan label, ia menerima bentuk sumbangan lain serta mengakuinya kepada guru. Perubahan tampak pada tindakan dan bahasa yang dipakai untuk menyebut peran Amel.',
'Cari ukuran penilaian awal, lalu uji apakah pilihan akhir masih memakai ukuran itu.',
'Bekerja di ruang sepi di sini adalah pilihan kontribusi yang cocok, bukan hukuman yang disebut teks.',
['Lila tidak menyatakan hukuman dan Amel sendiri menjelaskan mampu menyiapkan label.','Ia menerima pekerjaan di tempat sepi dan menyebutnya kontribusi, bukan ketidakhadiran.','Tidak ada upaya menyembunyikan keramaian dari guru.','Pembagian tugas tetap ada dan Lila menyerahkan label tambahan.'],
'SULIT: mengintegrasikan prasangka, keterbatasan yang dijelaskan tokoh, adaptasi tindakan, dan perubahan pelaporan.','Tidak memberi diagnosis pada kesulitan bicara Amel atau menilai semua keramaian pasti mustahil baginya.');
add('PG_TUNGGAL',
'Pak Jaya memuji ketelitian Dita saat menyalin cerita rakyat. Dita tersenyum, lalu menyadari dua paragraf terakhir disalin dari ringkasan Roni tanpa menyebut namanya. Ia menunggu sampai teman-teman keluar, kemudian mendekati meja guru. “Bagian akhir bukan susunanku sendiri, Pak.” Pak Jaya mengembalikan lembar tugas dan mengizinkannya memperbaiki keterangan sumber. Ketika Roni bertanya apakah ia masih mendapat pujian, Dita menjawab, “Belum tahu. Tapi sekarang aku bisa menyerahkan tugas ini tanpa menyembunyikan bagianmu.”',
'Perubahan perasaan Dita yang paling kuat didukung rangkaian cerita adalah ....',
['dari takut kepada Roni menjadi yakin dapat mengalahkannya','dari tidak peduli terhadap tugas menjadi bangga karena nilai sudah pasti tinggi','dari senang menerima pujian menuju tidak nyaman, lalu lebih tenteram setelah memilih jujur','dari marah kepada guru menjadi puas karena tidak perlu memperbaiki tugas'],['C'],
'Perhatikan perubahan setelah Dita menyadari asal dua paragraf dan isi jawaban akhirnya.',
'Senyum memperlihatkan kesenangan menerima pujian. Kesadaran bahwa kontribusi Roni disembunyikan mendorong pengakuan meskipun pujian belum pasti bertahan. Kalimat akhir menunjukkan ketenteraman karena tidak lagi menyembunyikan sumber, bukan kepastian nilai.',
'Rangkai pemicu emosi, keputusan yang berisiko kehilangan pujian, dan alasan tenang pada akhir.',
'Tidak nyaman disimpulkan dari pengakuan dan kontras akhir; nilai tugas belum diketahui.',
['Tidak ada persaingan atau ancaman Roni yang mendasari keputusan.','Dita justru peduli pada sumber; nilai tinggi belum dipastikan.','Senyum, pengakuan, dan rasa dapat menyerahkan tanpa menyembunyikan membentuk rangkaian ini.','Guru memberi kesempatan memperbaiki dan Dita tidak digambarkan marah.'],
'SULIT: menyimpulkan emosi berlapis dari kesadaran etis, risiko pengakuan, dan perspektif penutup.','Tidak menamai kondisi psikologis khusus atau memastikan nilai; ketenteraman dibatasi pada kejujuran sumber.');
add('PG_TUNGGAL',
'Menj elang lomba perahu mini, Saka menolak usul Dewi untuk memasang penyeimbang. “Modelku sudah menang tahun lalu,” katanya. Saat uji coba, perahu miring ketika membawa muatan baru. Dewi tidak menertawakan; ia meletakkan potongan gabus di dekat Saka. Saka mula-mula menyilangkan tangan, lalu bertanya, “Kalau gabusnya di sisi ini, muatannya masih cukup?” Mereka menguji bersama. Setelah perahu stabil, Saka menulis pada kartu karya: rancangan Saka, perbaikan keseimbangan bersama Dewi.',
'Makna perubahan sikap Saka yang paling tepat adalah ....',
['Ia tetap menghargai rancangan sendiri, tetapi mulai terbuka pada bantuan dan mengakui kontribusi Dewi.','Ia menganggap kemenangan lama sama sekali tidak berharga dan membuang seluruh rancangan.','Ia hanya mengikuti Dewi agar tidak perlu melakukan pengujian lagi.','Ia menerima bantuan sambil tetap menutupi peran Dewi pada kartu karya.'],['A'],
'Pertanyaan tentang gabus dan tulisan pada kartu sama-sama penting.',
'Saka semula menutup usul dengan alasan kemenangan lama. Kegagalan pada muatan baru dan bantuan Dewi membuatnya mulai mempertimbangkan penyeimbang. Pengujian bersama serta pencantuman kontribusi menunjukkan keterbukaan tanpa menghapus asal rancangan sendiri.',
'Bedakan mempertahankan identitas karya dari menolak semua masukan.',
'Menerima perbaikan bukan berarti membuang keseluruhan rancangan atau berhenti menguji.',
['Kartu tetap mengakui rancangan Saka sekaligus perbaikan bersama Dewi.','Rancangan tidak dibuang; bagian keseimbangannya diperbaiki.','Mereka justru menguji bersama setelah membahas gabus.','Peran Dewi tercantum jelas pada kartu karya.'],
'SULIT: memahami pergeseran dari kebanggaan defensif menjadi keterbukaan yang tetap mengakui diri dan orang lain.','Ejaan awal stimulus diperbaiki sebelum penyimpanan; tidak menganggap perubahan terjadi hanya karena perahu lebih panjang.', ['Memperbaiki salah ketik Menj elang menjadi Menjelang sebelum ekspor.']);
add('PGK_MA',
'Dalam rapat kelas, usul taman baca milik Ega tidak dipilih karena membutuhkan biaya besar. Ega melipat rancangan dan duduk diam. Seusai rapat, Faris menunjukkan rencana sudut baca dari peti bekas. Ega berkata, “Aku masih suka ide tamanku. Tapi tujuan kita agar teman mudah membaca, kan?” Besoknya ia membawa kain pelapis dan meminta Faris memilih bagian rancangan lamanya yang dapat dipakai. Saat ada yang mengejek gambar taman itu gagal total, Ega menjawab, “Belum cocok untuk sekarang, bukan berarti tidak berguna.”',
'Pilih semua simpulan yang didukung tindakan dan ucapan Ega.',
['Ega tidak mungkin masih kecewa karena ia sudah membantu Faris.','Ega dapat mendukung tujuan bersama tanpa harus menganggap ide awalnya tidak bernilai.','Ega mengubah penolakan terhadap usulnya menjadi kesempatan menyesuaikan kontribusi.','Ega membantu hanya setelah Faris berjanji mewujudkan seluruh taman baca.'],['B','C'],
'Pisahkan nilai ide awal, tujuan bersama, dan bentuk bantuan yang berubah.',
'Ega masih menyukai idenya, tetapi menerima bentuk kegiatan yang lebih memungkinkan. Kain pelapis dan bagian rancangan lama menjadi kontribusi yang disesuaikan. Bantuan tidak membuktikan kekecewaan hilang, dan tidak ada janji melaksanakan seluruh taman.',
'Uji simpulan dengan semua tahap: reaksi awal, pembicaraan tujuan, bantuan, dan pembelaan terhadap nilai ide.',
'Perhatikan kata mutlak tidak mungkin dan syarat hanya setelah yang tidak didukung cerita.',
['Bantuan dapat berjalan bersama sisa kecewa; emosi awal tidak otomatis hilang.','Ucapan tentang tujuan membaca dan pembelaan nilai rancangan mendukung keduanya sekaligus.','Ia membawa bahan dan menawarkan unsur rancangan agar dapat dipakai pada rencana baru.','Tidak ada janji Faris membangun seluruh taman sebagai syarat bantuan.'],
'SULIT: mengintegrasikan emosi tersisa, pemisahan tujuan dan cara, serta penyesuaian kontribusi.','Tidak memaksa dikotomi menerima sepenuhnya atau menolak sepenuhnya; keduanya dapat berlapis.');
add('PGK_MA',
'Nina ditunjuk menjelaskan hasil pengamatan kupu-kupu. Ia berkata kepada Bayu, “Kamu saja yang bicara. Kalau aku berhenti di tengah, semua akan menunggu.” Bayu menawarkan membacakan bagian pembuka, lalu memberi Nina waktu menjelaskan gambar. Saat presentasi, Nina sempat terdiam. Bayu tidak mengambil alih; ia menunjuk gambar yang berikutnya. Nina menarik napas dan melanjutkan sampai selesai. Setelah kelas bubar, Nina berkata, “Ternyata jeda tidak selalu berarti aku gagal. Besok bagian pembuka ingin kucoba juga.”',
'Pilih semua penafsiran yang sesuai dengan rangkaian cerita.',
['Nina semula memandang jeda bicara sebagai kemungkinan kegagalan.','Bayu memberi bantuan yang tetap menyisakan kesempatan Nina berbicara.','Keberhasilan melanjutkan membuat Nina berani menambah peran pada kesempatan berikutnya.','Nina sudah pasti tidak akan pernah gugup lagi setelah presentasi itu.'],['A','B','C'],
'Perhatikan bantuan yang tidak mengambil alih dan perubahan arti jeda bagi Nina.',
'Ketakutan awal Nina berpusat pada berhenti dan membuat orang menunggu. Bayu memberi penanda gambar tanpa merebut penjelasan. Pengalaman melanjutkan mengubah makna jeda dan menumbuhkan keinginan mencoba pembuka, tetapi tidak menjamin kegugupan hilang selamanya.',
'Bandingkan keyakinan awal dengan kalimat penutup, lalu nilai peran bantuan dalam perubahan itu.',
'Keinginan mencoba tugas lebih besar adalah bukti keberanian bertambah, bukan jaminan emosi masa depan.',
['Ucapan awal dan kesimpulan jeda tidak selalu berarti gagal saling menjelaskan perubahan keyakinan.','Pembuka dibantu, tetapi bagian gambar dan kelanjutan tetap diserahkan kepada Nina.','Permintaan mencoba pembuka muncul setelah Nina berhasil melanjutkan penjelasannya.','Cerita tidak memberi kepastian tentang seluruh presentasi pada masa depan.'],
'SULIT: menafsir ulang keyakinan tokoh melalui bantuan bertahap, pengalaman jeda, dan rencana baru.','Tidak menganggap bantuan Bayu menyelesaikan semua kesulitan atau menggantikan usaha Nina.');
add('PGK_KATEGORI',
'Reza yakin tetangganya, Bu Sani, tidak menyukai anak-anak karena selalu menutup jendela saat mereka berlatih angklung. Ia ingin memindahkan latihan jauh dari rumah itu. Suatu sore, Bu Sani datang membawa tikar. “Ibu menjaga bayi yang mudah terbangun. Kalau latihan setelah pukul empat, Ibu bisa membawa bayi ke taman.” Reza menatap jadwal, lalu menawarkan mulai pukul setengah lima. Minggu berikutnya, ia menaruh kursi untuk Bu Sani. Ketika teman menyebut Bu Sani pembenci musik, Reza berkata, “Kita dulu belum tahu keadaannya.”',
'Tentukan apakah setiap tafsiran Didukung atau Tidak didukung oleh keseluruhan cerita.',
['Reza memperbaiki penilaian awal setelah mengetahui alasan Bu Sani menutup jendela.','Usul jam baru menunjukkan Reza mempertimbangkan kebutuhan tetangga dan latihan sekaligus.','Bu Sani meminta semua kegiatan musik anak dihentikan selamanya.','Reza membela Bu Sani dengan menyadari keterbatasan informasi mereka sebelumnya.'],['Didukung','Didukung','Tidak didukung','Didukung'],
'Bandingkan dugaan tentang jendela dengan penjelasan, penyesuaian jadwal, dan pembelaan Reza.',
'Alasan menjaga tidur bayi mengoreksi dugaan bahwa Bu Sani membenci anak atau musik. Reza menyesuaikan jam tanpa membatalkan latihan, menyediakan kursi, dan mengingatkan teman bahwa dugaan lama dibuat tanpa informasi cukup.',
'Periksa apakah tiap tafsiran menjelaskan sekaligus perubahan penilaian dan tindakan penyesuaian.',
'Menutup jendela bukan bukti tunggal membenci musik; penjelasan Bu Sani harus diperhitungkan.',
['Dialog Bu Sani diikuti perubahan jadwal dan penilaian Reza terhadapnya.','Mulai setengah lima memberi kesempatan bayi dibawa ke taman sambil mempertahankan latihan.','Bu Sani memberi usul waktu yang memungkinkan, bukan larangan permanen.','Ucapan belum tahu keadaannya secara jelas mengakui keterbatasan informasi awal.'],
'SULIT: mengintegrasikan dua perspektif kebutuhan, koreksi prasangka, dan tindakan kompromi.','Tidak mengklaim Bu Sani pasti menyukai semua musik; yang terbukti adalah alasan dan kesediaan menyesuaikan.');
add('PGK_KATEGORI',
'Untuk pameran kelas, Mira membuat komik tentang anak yang belajar meminta bantuan. Ketika Yusuf mengusulkan mengganti akhir ceritanya, Mira menutup buku. “Kamu pikir aku tidak bisa menulis?” Yusuf menjelaskan bahwa tokoh komik tiba-tiba berhasil tanpa pernah mencoba meminta bantuan. Mira membaca halaman awal, lalu membuka halaman kosong. “Aku masih ingin akhir yang gembira. Bagaimana kalau sebelum berhasil, ia menemui temannya?” Pada kartu proses, Mira menulis bahwa masukan Yusuf membantunya menyambungkan awal dan akhir cerita.',
'Kelompokkan setiap simpulan sebagai Didukung atau Tidak didukung oleh cerita.',
['Mira sejak awal menerima kritik tanpa merasa kemampuan dirinya dipersoalkan.','Mira menghapus keinginannya membuat akhir yang gembira demi mengikuti semua usul Yusuf.','Yusuf menilai Mira tidak mampu menulis cerita dalam keadaan apa pun.','Mira akhirnya membedakan perbaikan karya dari serangan terhadap kemampuan dirinya.'],['Tidak didukung','Tidak didukung','Tidak didukung','Didukung'],
'Perhatikan pertanyaan defensif, penjelasan masalah alur, dan usul revisi Mira sendiri.',
'Mira awalnya mengartikan usul revisi sebagai penilaian terhadap kemampuan dirinya. Setelah mendengar masalah hubungan alur, ia mengusulkan perubahan sambil mempertahankan akhir gembira. Pengakuan pada kartu proses menunjukkan ia dapat memakai kritik sebagai bantuan terhadap karya, bukan serangan pribadi.',
'Pisahkan penilaian terhadap bagian karya dari penilaian terhadap diri penulis; cek tujuan yang tetap dipertahankan.',
'Jangan menukar pertanyaan Mira yang defensif menjadi pernyataan faktual Yusuf.',
['Menutup buku dan menanyakan kemampuan dirinya menunjukkan penerimaan awal tidak terbuka.','Mira secara jelas masih menginginkan akhir gembira dan mengusulkan caranya sendiri.','Yusuf menjelaskan masalah urutan alur, bukan ketidakmampuan Mira secara menyeluruh.','Usul revisi dan pengakuan manfaat masukan menunjukkan pemisahan karya dari harga diri.'],
'SULIT: membedakan perspektif defensif dan isi kritik sambil menilai otonomi tokoh dalam revisi.','Simpulan akhirnya dibatasi pada interaksi ini, bukan perubahan kepribadian permanen.');

// Koreksi redaksional eksplisit; tidak membuat stimulus dari pola parameter.
rows[35].stimulus = rows[35].stimulus.replace('Menj elang', 'Menjelang');
const letters = ['A','B','C','D'];
const questions = rows.map((r, i) => ({
  kode_induk: 1801 + i,
  topic: 'Tokoh dan perasaan',
  difficulty: i < 10 ? 'MUDAH' : i < 30 ? 'SEDANG' : 'SULIT',
  question_type: r.type,
  stimulus: r.stimulus,
  pertanyaan: r.pertanyaan,
  options: r.options,
  categories: r.type === 'PGK_KATEGORI' ? (i < 10 ? ['Sesuai','Tidak sesuai'] : ['Didukung','Tidak didukung']) : [],
  answers: r.answers,
  clue: r.clue,
  pembahasan: r.pembahasan,
  strategy: r.strategy,
  check: r.check
}));
const audit = rows.map((r, i) => ({
  kode_induk: 1801 + i,
  index: i + 1,
  reasoning: r.pembahasan,
  option_reviews: r.reasons.map((reason, j) => ({
    option: letters[j],
    verdict: r.type === 'PGK_KATEGORI' ? r.answers[j] : r.answers.includes(letters[j]) ? 'Benar' : 'Salah',
    reason
  })),
  difficulty_review: r.difficultyReview + ' Penilaian kualitatif berbasis tuntutan bacaan, bukan hasil uji empiris.',
  ambiguity_review: r.ambiguityReview,
  similarity_review: {
    scope: 'Perbandingan internal 40 soal pada kelompok ini; tidak membaca bank kelompok lain. Dua referensi lokal dipakai hanya sebagai konteks karakter; artikel terpotong bukan standar asesmen.',
    distinctive_evidence: r.stimulus + ' Fokus pertanyaan: ' + r.pertanyaan,
    finding: 'Narasi dan fokus soal ditulis individual. Tema bantuan, tanggung jawab, atau koreksi dugaan dapat berulang secara konseptual; tidak dinyatakan bebas kemiripan terhadap sumber di luar lingkup pemeriksaan.'
  },
  corrections: r.corrections.length ? r.corrections : ['Tidak ada revisi pascapenulisan yang dicatat untuk butir ini; pemeriksaan editorial menilai kunci dan pembatasan inferensi sudah didukung teks.']
}));
function assert(ok, msg) { if (!ok) throw new Error(msg); }
assert(questions.length === 40 && audit.length === 40, 'Jumlah bukan 40');
const expected = ['kode_induk','topic','difficulty','question_type','stimulus','pertanyaan','options','categories','answers','clue','pembahasan','strategy','check'];
questions.forEach((q,i) => {
  assert(JSON.stringify(Object.keys(q)) === JSON.stringify(expected), 'Field tidak sesuai '+q.kode_induk);
  assert(q.kode_induk === 1801+i && q.topic === 'Tokoh dan perasaan', 'Identitas tidak sesuai');
  for (const k of ['stimulus','pertanyaan','clue','pembahasan','strategy','check']) assert(typeof q[k] === 'string' && q[k].trim(), 'Teks kosong '+k);
  assert(q.clue.trim().split(/\s+/u).length < 100, 'Clue terlalu panjang');
  assert(q.options.length === 4 && q.options.every(x=>typeof x==='string' && x.trim() && !/[\r\n]/u.test(x)), 'Opsi tidak sah');
  assert(new Set(q.options).size === 4, 'Opsi duplikat');
  assert(['PG_TUNGGAL','PGK_MA','PGK_KATEGORI'].includes(q.question_type), 'Tipe tidak sah');
  if (q.question_type === 'PGK_KATEGORI') {
    assert(q.categories.length === 2 && new Set(q.categories).size === 2, 'Kategori tidak sah');
    assert(q.answers.length === 4 && q.answers.every(x=>q.categories.includes(x)), 'Jawaban kategori tidak sah');
  } else {
    assert(q.categories.length === 0, 'Kategori nonkategori harus kosong');
    assert(q.answers.length >= 1 && q.answers.length <= 4 && new Set(q.answers).size === q.answers.length && q.answers.every(x=>letters.includes(x)), 'Kunci tidak sah');
    if (q.question_type === 'PG_TUNGGAL') assert(q.answers.length === 1, 'PG harus satu jawaban');
  }
  const a = audit[i];
  assert(a.kode_induk === q.kode_induk && a.index === i+1, 'Pemetaan audit salah');
  assert(a.option_reviews.length === 4 && a.option_reviews.every((v,j)=>v.option === letters[j] && v.reason.trim() && v.verdict === (q.question_type === 'PGK_KATEGORI' ? q.answers[j] : q.answers.includes(letters[j]) ? 'Benar' : 'Salah')), 'Audit opsi salah');
});
const distribution = {};
for (const [start,end,level,counts] of [[0,10,'MUDAH',[6,2,2]],[10,30,'SEDANG',[12,4,4]],[30,40,'SULIT',[6,2,2]]]) {
  const block = questions.slice(start,end);
  assert(block.every(q=>q.difficulty === level), 'Urutan kesulitan salah');
  const actual = ['PG_TUNGGAL','PGK_MA','PGK_KATEGORI'].map(t=>block.filter(q=>q.question_type===t).length);
  assert(JSON.stringify(actual)===JSON.stringify(counts), 'Distribusi salah '+level);
  distribution[level] = {PG_TUNGGAL:actual[0],PGK_MA:actual[1],PGK_KATEGORI:actual[2]};
}
for (const k of ['stimulus','pertanyaan','pembahasan']) assert(new Set(questions.map(q=>q[k])).size === 40, 'Duplikasi persis '+k);
assert(new Set(audit.flatMap(a=>a.option_reviews.map(o=>o.reason))).size === 160, 'Alasan opsi harus spesifik');
for (const [name,value] of [['topic2-group2.json',questions],['audit-topic2-group2.json',audit]]) {
  fs.writeFileSync(path.join(__dirname,name), JSON.stringify(value,null,2)+'\n','utf8');
  assert(JSON.parse(fs.readFileSync(path.join(__dirname,name),'utf8')).length===40,'Validasi baca ulang gagal');
}
console.log(JSON.stringify({questions:questions.length,audit_entries:audit.length,option_reviews:audit.reduce((n,a)=>n+a.option_reviews.length,0),codes:[questions[0].kode_induk,questions.at(-1).kode_induk],distribution,PG_keys:questions.filter(q=>q.question_type==='PG_TUNGGAL').reduce((a,q)=>(a[q.answers[0]]=(a[q.answers[0]]||0)+1,a),{}),MA_keys:questions.filter(q=>q.question_type==='PGK_MA').map(q=>q.answers.join('')),category_patterns:questions.filter(q=>q.question_type==='PGK_KATEGORI').map(q=>q.answers.map(x=>q.categories.indexOf(x)).join('')),empirical_testing:false},null,2));
