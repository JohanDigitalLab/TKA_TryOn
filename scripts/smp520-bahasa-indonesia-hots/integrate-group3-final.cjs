'use strict';
// Integrasi data saja. Tidak melakukan HTTP, impor basis data, atau perubahan aplikasi.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const root = __dirname;
const read = name => JSON.parse(fs.readFileSync(path.join(root, name), 'utf8'));
const digest = name => crypto.createHash('sha256').update(fs.readFileSync(path.join(root, name))).digest('hex');
const clone = x => JSON.parse(JSON.stringify(x));
const letters = ['A', 'B', 'C', 'D'];
const outputNames = ['group3.json', 'references3.json', 'audit3.json'];
const protectedFiles = fs.readdirSync(root).filter(n => /\.(json|cjs)$/.test(n) && !outputNames.includes(n));
const beforeHashes = Object.fromEntries(protectedFiles.map(n => [n, digest(n)]));
const previous = ['group1.json', 'group2.json'].flatMap(file => read(file).map((q, i) => ({ file, nomor: i + 1, q })));
const schema = Object.keys(previous[0].q).sort();
assert.equal(schema.length, 16, 'Skema referensi berubah; jangan diam-diam menambah kolom.');
for (const { q } of previous) assert.deepEqual(Object.keys(q).sort(), schema);
const specifications = [
  ['sebab', 'Sebab-akibat dan alur', 'Menyimpulkan isi bacaan'],
  ['puisi', 'Bahasa kias dan puisi', 'Menyimpulkan isi bacaan'],
  ['fakta', 'Fakta dan opini', 'Menilai dan menanggapi'],
];
// Catatan ini merupakan keputusan editorial integrator, bukan hasil pengukuran psikometrik.
// Indeks 0..29 berpadanan dengan nomor sumber 11..40.
const reasoning = {
  sebab: [
    'Rekonstruksi miniatur menghubungkan adegan kini dengan petunjuk kilas balik, bukan mengikuti urutan paragraf.',
    'Harga parkir dan penutupan jembatan berubah bersama; penurunan tidak mengisolasi satu sebab.',
    'Permintaan sebelum permainan menguji tuduhan kerusakan melalui waktu serta akses tokoh.',
    'Penyuntingan dan jumlah halaman memiliki ketergantungan prasyarat; membaliknya merusak alur kerja.',
    'Intervensi pada wadah bocor menjadi pembanding bagi tuduhan terhadap kura-kura.',
    'Keterlambatan kurir harus dipisahkan dari jahitan yang memang belum selesai.',
    'Waktu yang salah mengubah penilaian medali; urutan penyajian bukan urutan kejadian.',
    'Transfer formulir tanggal ke studio menuntut pemetaan struktur kesalahan, bukan kesamaan benda.',
    'Surat marah, longsor, dan kereta harus ditempatkan pada waktu berbeda sebelum menetapkan motif.',
    'Penampil luring dan kamera menjawab kendala berbeda; pengganti harus cocok dengan hambatan.',
    'Sirene dapat menjadi respons terhadap bahaya, bukan penyebabnya; arah hubungan harus diuji.',
    'Pot sudah pecah sebelum pelanggan berlumpur datang sehingga urutan membatasi atribusi.',
    'Warna poster dan pengiriman gratis berubah bersamaan; alternatif sebab membatasi klaim tunggal.',
    'Kilas balik senter harus dipadukan dengan waktu lewatnya kelelawar untuk menilai sebab.',
    'Papan sampah dan pengambilan dari rumah adalah dua perubahan yang mengacaukan isolasi sebab.',
    'Sensor lembap dan jalur pipa memberikan rantai mekanisme, bukan sekadar kebersamaan waktu.',
    'Kilas balik latihan kapal berfungsi sebagai prasyarat keterampilan dalam kejadian kemudian.',
    'Mikrofon sesudah penilaian tidak menjelaskan nilai sebelumnya; waktu menguji tuduhan.',
    'Pencabutan kayu dan bel setelah air surut harus dibedakan sebagai tindakan kausal dan penanda.',
    'Listrik dan pelindung terbuka memerlukan pemisahan sumber energi dan kondisi keselamatan.',
    'Pembatalan tempat, persiapan alat, akses gerbang, dan pengujian membentuk beberapa prasyarat.',
    'Penyemprotan, pemangkasan, dan hujan berbeda sehingga kelompok kebun bukan pembanding setara.',
    'Permintaan maaf terkait tas harus dibedakan dari perbaikan bel melalui urutan dan motif.',
    'Rekaman tersedia tetapi perutean siaran gagal; kabel yang diganti belum menyelesaikan mekanisme.',
    'Dua cerita membedakan bantuan rute dari izin pelepasan obat sebagai jenis prasyarat berbeda.',
    'Perjalanan rumah sakit dan kepulangan ke konser menjelaskan dua keputusan, bukan satu motif umum.',
    'SMS evakuasi dipengaruhi seleksi penerima dan akses; waktu serta keterjangkauan membatasi transfer.',
    'Revisi harus menghubungkan selesainya cadangan dengan penggunaan; pemulihan tidak membuktikan pencuri.',
    'Definisi awal waktu antre berubah bersamaan dengan formulir; hambatan lansia tidak seluruhnya tercatat.',
    'Keputusan Kamis mendahului surat Jumat; kunci Minggu memungkinkan pelaksanaan tanpa membuktikan maaf penuh.',
  ],
  puisi: [
    'Jam pos dan tindakan menjaga tugas membedakan tanggung jawab dari kebutuhan pujian.',
    'Pagar dan undangan harus dibaca bersama; batas perlindungan tidak identik dengan penolakan semua orang.',
    'Foto yang diputar memerlukan penyelidikan konteks; transfer dinilai pada cara memahami, bukan kemiripan foto.',
    'Lampu bengkel, lelah, dan penjadwalan mengaitkan tanggung jawab dengan batas kemampuan.',
    'Peta indah tanpa jembatan mengontraskan tampilan dengan kecocokan informasi untuk perjalanan.',
    'Akar dua pohon menjadi analogi kebutuhan berbeda; bantuan setara tidak harus seragam.',
    'Tepuk dan koreksi saling melengkapi; penghargaan tidak menghapus kebutuhan memperbaiki.',
    'Surat menjadi penuntun pertanyaan, bukan pengganti pemeriksaan keadaan sekarang.',
    'Jalan memutar memadukan keamanan dan waktu, bukan menilai panjang rute saja.',
    'Kursi pendengar mengubah dominasi; berkurangnya bicara tidak otomatis kehilangan keberanian.',
    'Kaca etalase memperluas pengakuan tim tanpa menghapus kontribusi diri.',
    'Ironi janji bocor dijawab tindakan dan pemantauan; penutup tidak menjadikan slogan sebab tunggal.',
    'Jaring di pantai harus dikaitkan dengan sumber sampah; pembersihan hilir berbeda dari pencegahan.',
    'Harga biola dan teknik latihan bersaing sebagai penjelasan; alat mahal bukan jaminan mutu.',
    'Undangan ruang baca diuji terhadap undakan kursi roda; akses nyata berbeda dari pesan terbuka.',
    'Benang putus menguji koordinasi pola, bukan hanya kekuatan masing-masing bahan.',
    'Bayang menara membandingkan pembangunan dengan kebutuhan warga yang belum terjawab.',
    'Sepatu warisan dapat digunakan secara bersyarat; nilai kenangan tidak menghapus kebutuhan kecocokan.',
    'Kelancaran dekat melemahkan tuduhan malas; penyesuaian praktis bukan diagnosis medis pasti.',
    'Pulihnya pasar dan kesiapsiagaan adalah dimensi berbeda; pulih tidak menghapus risiko.',
    'Dua termometer menguji keterwakilan pengukuran, bukan memilih angka yang menyenangkan.',
    'Nama pada batu memperluas pengakuan pekerja yang hilang tanpa meniadakan pihak lain.',
    'Prestasi dari salinan menuntut perbaikan etis; niat mengaku belum membuktikan koreksi resmi selesai.',
    'Jembatan kata menimbang arsip dan kesaksian lisan, bukan memutlakkan salah satu sumber.',
    'Bantuan personal di ruang tunggu harus dipadukan dengan penyelesaian hambatan sistemik.',
    'Dua kebun membedakan penampilan awal dari keberlanjutan sehingga ukuran evaluasi harus dipilih.',
    'Arsip berlubang membatasi kepastian tanggal; bukti parsial tidak boleh mengisi celah secara spekulatif.',
    'Mahkota kepemimpinan dinilai dari kesediaan menerima koreksi dan tindakan, bukan simbol jabatan.',
    'Kesunyian dua rumah memiliki fungsi sosial berlawanan; kata sama bukan makna sama.',
    'Tanggul memindahkan risiko ke hilir; manfaat lokal perlu dievaluasi bersama dampak pada pihak lain.',
  ],
  fakta: [
    'Tujuh dari delapan responden bukan representasi otomatis 420 siswa; penyebut dan pemilihan sampel relevan.',
    'Keunggulan eksklusif botol memerlukan pembanding, bukan hanya pengamatan satu produk.',
    '180 dalam 20 hari dan 90 dalam 10 hari perlu dinormalisasi sebelum menyimpulkan intensitas.',
    'Waktu 08.07 harus dibandingkan dengan batas 08.00 untuk menguji pernyataan universal.',
    'Kewajiban meminjam bukan ukuran membaca; indikator dan konstruk dibedakan.',
    'Pengukuran taman siang hari tidak mewakili pengalaman keluarga sore secara otomatis.',
    'Pembatasan motor tidak melarang pejalan kaki; lingkup aturan dan waktu berlakunya harus diperiksa.',
    'Pengalaman login tidak cukup menilai seluruh fitur aplikasi; cakupan bukti dibatasi.',
    'Berkurangnya sampah mendukung manfaat, tetapi peringkat paling berguna memerlukan ukuran dan pembanding.',
    'Skor tetap atau turun menguji dan menggugurkan klaim semua peserta meningkat.',
    'Persentase kelas berbeda memerlukan pemisahan populasi sebelum membandingkan klaim.',
    'Lux mengukur pencahayaan, bukan langsung keamanan; proksi tidak sama dengan hasil.',
    'Omzet perlu dikurangi biaya untuk menguji laba bersih; dua ukuran ekonomi tidak boleh disamakan.',
    'Komentar pendengar radio tidak otomatis mewakili warga; saluran partisipasi menyeleksi suara.',
    'Jas hujan diuji dalam cuaca dan durasi berbeda sehingga perbandingan produk belum setara.',
    'Riwayat alumni tidak cukup menetapkan sebab disiplin atau hasil universal.',
    'Tiket terjual, kapasitas, dan jenis tiket harus dipadukan sebelum menilai klaim keterisian.',
    '28 dari 30 dan ketiadaan tindak lanjut membatasi generalisasi hasil memo kesehatan.',
    'Perubahan bus bersamaan perbaikan jalan menimbulkan sebab alternatif.',
    'Satu malam sibuk tidak mendukung kata selalu; ruang lingkup waktu membatasi klaim.',
    'Larangan ponsel mengubah pencatatan serta pengawasan; ukuran pelanggaran tidak langsung konsentrasi.',
    'Kepuasan wisatawan dipengaruhi moda survei, redaksi, dan nonrespons; selisih persentase bukan kausalitas.',
    'Relawan ruang tenang berbeda dari sasaran sekolah lain; seleksi serta kondisi membatasi transfer.',
    'Bau pagi dan pemberian pakan sore tidak membuktikan keamanan kolam; waktu serta konstruk berbeda.',
    'Keadilan daring dan luring memerlukan kriteria akses serta prosedur, bukan satu definisi sepihak.',
    'Total kecelakaan turun tetapi paparan perjalanan turun lebih besar; rasio dan periode harus disetarakan.',
    'Perubahan kanal keluhan mengubah siapa dapat melapor; lebih sedikit laporan bukan pasti lebih sedikit masalah.',
    'Hasil akhir dan kenaikan memberi peringkat berbeda pada kelompok tak setara; keduanya belum mengisolasi metode.',
    'Inklusivitas multidimensi memerlukan kriteria dan pembanding; dua fitur tidak menghapus hambatan tercatat.',
    'Kesukaan desain dan rasa panas mengukur aspek berbeda; responden tumpang tindih tidak dapat dijumlahkan unik.',
  ],
};
const questions = [], individual = [], revisions = [], distribution = {};
for (const [tag, topic, theme] of specifications) {
  const sourceName = `part3-${tag}.json`;
  const source = read(sourceName);
  const author = read(`audit3-${tag}.json`);
  assert.equal(source.length, 40);
  assert.equal(author.audit_individual.length, 40);
  const counters = {}, ma = new Set(), ratios = new Set();
  source.forEach((original, i) => {
    const q = clone(original), changes = [];
    const replace = (field, oldText, newText, reason) => {
      const before = clone(q[field]);
      if (Array.isArray(q[field])) q[field] = q[field].map(s => s.replace(oldText, newText));
      else { assert.ok(q[field].includes(oldText)); q[field] = q[field].replace(oldText, newText); }
      assert.notDeepEqual(before, q[field]);
      const change = { source: sourceName, nomor: i + 1, field, sebelum: before, sesudah: clone(q[field]), alasan: reason };
      changes.push(change); revisions.push(change);
    };
    if (tag === 'puisi' && i === 21) {
      replace('stimulus', 'Kami melaporkan sambungan rusak,\nlalu membagi giliran memeriksa meter.', 'Kami melaporkan sambungan rusak,\npetugas mengganti sambungan yang retak;\nlalu kami membagi giliran memeriksa meter.', 'Pembahasan dan opsi B menyatakan perbaikan; laporan saja belum membuktikan perbaikan terlaksana.');
      replace('option_review', 'Memadukan laporan kerusakan, giliran pemeriksaan, dan penurunan angka.', 'Memadukan laporan, penggantian sambungan retak, giliran pemeriksaan, dan penurunan angka.', 'Sinkronkan dukungan opsi dengan perbaikan yang kini eksplisit.');
    }
    if (tag === 'puisi' && i === 28) {
      replace('options', 'Perubahan tempat duduk merupakan respons sementara terhadap hambatan yang terlihat.', 'Perubahan tempat duduk merupakan respons praktis terhadap hambatan yang terlihat.', 'Durasi sementara tidak dinyatakan; respons praktis cukup didukung tanpa menambah kepastian durasi.');
    }
    assert.deepEqual(Object.keys(q).sort(), schema);
    assert.equal(q.topic, topic); assert.equal(q.theme, theme);
    const difficulty = i < 10 ? 'MUDAH' : i < 30 ? 'SEDANG' : 'SULIT';
    assert.equal(q.difficulty, difficulty);
    const pos = i < 10 ? i : i < 30 ? i - 10 : i - 30;
    const single = difficulty === 'SEDANG' ? 12 : 6;
    const multi = difficulty === 'SEDANG' ? 4 : 2;
    const type = pos < single ? 'PG_TUNGGAL' : pos < single + multi ? 'PGK_MA' : 'PGK_KATEGORI';
    assert.equal(q.question_type, type);
    for (const field of schema.filter(k => !['options', 'option_review', 'categories', 'kunci', 'estimate_minutes'].includes(k))) assert.ok(typeof q[field] === 'string' && q[field].trim(), `${tag}/${i + 1}/${field}`);
    assert.ok(Number.isFinite(q.estimate_minutes) && q.estimate_minutes > 0);
    for (const field of ['options', 'option_review']) {
      assert.ok(Array.isArray(q[field])); assert.equal(q[field].length, 4);
      q[field].forEach(s => assert.ok(typeof s === 'string' && s.trim()));
    }
    assert.equal(new Set(q.options).size, 4);
    assert.ok(q.clue.trim().split(/\s+/u).length < 100);
    assert.ok(Array.isArray(q.categories));
    if (type === 'PGK_KATEGORI') {
      assert.equal(q.categories.length, 2); assert.equal(new Set(q.categories).size, 2);
      q.categories.forEach(s => assert.ok(typeof s === 'string' && s.trim()));
      assert.deepEqual(Object.keys(q.kunci).sort(), letters);
      Object.values(q.kunci).forEach(v => assert.ok(q.categories.includes(v)));
      const first = Object.values(q.kunci).filter(v => v === q.categories[0]).length;
      assert.ok(first > 0 && first < 4); ratios.add(`${first}:${4 - first}`);
    } else {
      assert.deepEqual(q.categories, []);
      assert.equal(typeof q.kunci, 'string');
      if (type === 'PG_TUNGGAL') assert.match(q.kunci, /^[A-D]$/);
      else {
        assert.match(q.kunci, /^[A-D](,[A-D]){1,2}$/);
        const keys = q.kunci.split(','); assert.equal(new Set(keys).size, keys.length);
        assert.deepEqual(keys, [...keys].sort()); ma.add(keys.length);
      }
    }
    assert.ok((i < 10 ? ['C2', 'C3'] : ['C4', 'C5']).includes(q.cognitive_level));
    if (tag === 'puisi') assert.ok(q.stimulus.startsWith('Puisi asli:'));
    counters[difficulty] ??= { PG_TUNGGAL: 0, PGK_MA: 0, PGK_KATEGORI: 0 };
    counters[difficulty][type]++;
    const authorItem = author.audit_individual[i];
    assert.equal(authorItem.audit_opsi.length, 4);
    const authorKey = authorItem.kunci_terverifikasi ?? authorItem.kunci_diperiksa;
    if (authorKey !== undefined) assert.deepEqual(authorKey, original.kunci);
    const id = questions.length + 1;
    individual.push({ nomor_global: id, sumber: sourceName, nomor_sumber: i + 1, topic, difficulty, question_type: type,
      jenis_telaah: 'Editorial integrator berbasis pembacaan; bukan audit manusia independen atau uji peserta',
      keputusan: changes.length ? 'DIREVISI_DAN_DITELAAH' : 'DIPERTAHANKAN_SETELAH_TELAAH',
      kunci_final: clone(q.kunci), cognitive_level: q.cognitive_level,
      hots_editorial: i >= 10,
      alasan_integrator: i >= 10 ? reasoning[tag][i - 10] : 'Pemahaman/penerapan langsung; tidak dihitung sebagai HOTS. ' + q.bukti_hots,
      bukti_dan_batas: q.pembahasan, telaah_operasi: q.telaah_hots,
      kualitas_distraktor: 'Dukungan tiap opsi dicatat di bawah. Beberapa distraktor menggunakan absolutisme yang mudah ditolak; daya pembeda belum diuji.',
      audit_opsi: letters.map((huruf, j) => ({ huruf, opsi: q.options[j], putusan: type === 'PGK_KATEGORI' ? q.kunci[huruf] : q.kunci.split(',').includes(huruf) ? 'Benar' : 'Salah', alasan: q.option_review[j], status: 'DITELAAH_EDITORIAL_BUKAN_EMPIRIS' })),
      revisi_integrator: changes,
      audit_penyusun_asli: authorItem,
    });
    questions.push(q);
  });
  assert.deepEqual([...ma].sort(), [2, 3]);
  for (const ratio of ['1:3', '3:1', '2:2']) assert.ok(ratios.has(ratio));
  assert.deepEqual(counters, { MUDAH: { PG_TUNGGAL: 6, PGK_MA: 2, PGK_KATEGORI: 2 }, SEDANG: { PG_TUNGGAL: 12, PGK_MA: 4, PGK_KATEGORI: 4 }, SULIT: { PG_TUNGGAL: 6, PGK_MA: 2, PGK_KATEGORI: 2 } });
  distribution[tag] = { topic, counters, variasi_ma: [...ma].sort(), rasio_kategori: [...ratios].sort() };
}
const norm = s => s.normalize('NFKC').toLocaleLowerCase('id-ID').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const tokens = s => new Set(norm(s).split(' '));
const jaccard = (a, b) => { let n = 0; for (const x of a) if (b.has(x)) n++; return n / (a.size + b.size - n || 1); };
const duplicate = { metode: 'NFKC, huruf kecil, tanda baca dibuang; exact dan kandidat Jaccard >=0.65. Seluruh pasangan dibandingkan. Bukan bukti ketiadaan parafrasa semantis.', exact_stimulus: [], exact_pertanyaan: [], kandidat_mirip: [] };
const current = questions.map((q, i) => ({ file: 'group3.json', nomor: i + 1, q }));
let comparisons = 0;
current.forEach((a, i) => {
  for (const b of [...current.slice(0, i), ...previous]) {
    comparisons++;
    for (const field of ['stimulus', 'pertanyaan']) {
      const pair = { a: `${a.file}#${a.nomor}`, b: `${b.file}#${b.nomor}`, field };
      if (norm(a.q[field]) === norm(b.q[field])) duplicate[`exact_${field}`].push({ ...pair, teks: a.q[field], putusan: field === 'pertanyaan' ? 'Batang pertanyaan sama; tidak otomatis duplikat soal karena stimulus dan opsi perlu dibandingkan.' : 'Stimulus identik; perlu perbaikan.' });
      else {
        const score = jaccard(tokens(a.q[field]), tokens(b.q[field]));
        if (score >= 0.65) duplicate.kandidat_mirip.push({ ...pair, jaccard: Number(score.toFixed(4)), teks_a: a.q[field], teks_b: b.q[field], status: 'Kandidat leksikal; bukan vonis duplikasi semantis.' });
      }
    }
  }
});
assert.equal(duplicate.exact_stimulus.length, 0, 'Stimulus identik harus diselesaikan.');
duplicate.jumlah_pasangan = comparisons;
duplicate.catatan_editorial_tema = [
  'Sebab #9 dan puisi #12 sama-sama memakai pagar/kebun, tetapi yang satu membahas sebab masuknya kambing dan yang lain batas perlindungan versus keterbukaan; bukan stimulus identik.',
  'Tema akses ruang baca, pengakuan kontribusi, serta sebab alternatif berulang. Pengulangan tema/kompetensi bukan bukti soal sama; pemeriksaan leksikal tidak menjamin tidak ada kemiripan semantis lain.',
];
const web = read('web3-access.json');
assert.equal(web.status, 200); assert.equal(web.tanggal, '2026-12-01');
const body = JSON.parse(web.body);
const plain = body.content.rendered.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
const excerpt = term => { const i = plain.indexOf(term); assert.ok(i >= 0, term); return plain.slice(Math.max(0, i - 160), i + 1100); };
const references = {
  group: 3, tanggal_bukti: '2026-12-01',
  provenance_integrator: 'Integrator hanya membaca bukti lokal parent dan catatan penyusun. Tidak menjalankan fetch HTTP sendiri. Tanggal akses merujuk rekaman sumber, bukan waktu fetch integrator.',
  parent: { file: 'web3-access.json', sha256: digest('web3-access.json'), tanggal: web.tanggal, accessed_at: web.accessed_at, url: web.url, status: web.status, post_id: body.id,
    cuplikan_dibaca_dari_body_lokal: [excerpt('tidak terdapat informasi bahwa ikan'), excerpt('Si gadis kecil')],
    pemanfaatan: ['Membatasi slogan ikan yang mengklaim faktor tunggal; evaluasi harus menimbang faktor lain.', 'Peran gadis kecil bersifat kausal terhadap perubahan tanah liat menjadi berguna; bukan hanya tokoh yang disebut.'],
    batas: 'Isi gambar dan referensi Kemendikbud yang ditautkan tidak diakses oleh integrator. Klaim faktual belum terbukti tidak otomatis menjadi opini.' },
  catatan_penyusun: Object.fromEntries(specifications.map(([tag]) => [tag, { file: `references3-${tag}.json`, sha256: digest(`references3-${tag}.json`), rekaman_asli: read(`references3-${tag}.json`), status: 'Catatan akses penyusun, bukan akses baru integrator; artefak terminal historis tidak difetch ulang.' }])),
  rujukan_lokal: ['../../AGENTS.md', '../../docs/materi-topik.csv', 'group1.json', 'group2.json'],
  orisinalitas: 'Puisi dinyatakan asli oleh penyusun; integrator menelaah konteks dan mengecek kemiripan lokal. Tidak ada pemeriksaan plagiarisme internet menyeluruh.',
};
assert.equal(questions.length, 120);
assert.equal(individual.reduce((n, x) => n + x.audit_opsi.length, 0), 480);
assert.equal(individual.filter(x => x.hots_editorial).length, 90);
const audit = {
  group: 3, tanggal_telaah: '2026-12-01',
  ringkasan: { soal: 120, opsi_ditelaah: 480, hots_editorial_C4_C5: 90, non_hots: 30, butir_direvisi_integrator: new Set(revisions.map(x => `${x.source}#${x.nomor}`)).size, perubahan_field: revisions.length },
  schema: { jumlah_diminta: 19, jumlah_aktual_referensi: schema.length, fields: schema, status: 'SESUAI_SKEMA_AKTUAL_16_BUKAN_19', catatan: 'Semua objek group1/group2 memiliki 16 field. Final mempertahankan exact parity; syarat literal 19 field tidak dipenuhi, dan tidak diklaim lulus. Tidak menebak tiga field tambahan.' },
  validasi_otomatis: { status: 'LULUS_STRUKTURAL_SKEMA_AKTUAL', cakupan: ['120 objek dan 480 opsi/review', 'Exact key parity seluruh group1/group2', 'Tema/topik sesuai pemetaan kurikulum', 'Kuota dan urutan tipe per tingkat', 'Kunci sah tiap tipe', 'Clue kurang dari 100 kata', 'Variasi MA 2/3 dan kategori 1:3, 3:1, 2:2 per topik', 'Perbandingan stimulus dan pertanyaan terhadap seluruh group1/group2 serta internal', 'Baca ulang hasil tertulis dan checksum berkas sumber'], bukan_cakupan: ['Kalibrasi kesulitan', 'Daya beda distraktor', 'Reliabilitas atau validitas empiris', 'Verifikasi independen 90 level kognitif', 'Plagiarisme internet menyeluruh'] },
  metode_editorial: 'Pembacaan 120 butir dan 480 ulasan opsi; catatan integrator untuk 90 butir analisis/evaluasi. Bukti program hanya memeriksa struktur dan konsistensi; penerimaan level C4/C5 adalah penilaian editorial, bukan keluaran penguji otomatis. Audit penyusun tetap dilabeli sebagai self-review.',
  distribution, revisi_integrator: revisions,
  riwayat_penyusun: specifications.map(([tag]) => { const a = read(`audit3-${tag}.json`); return { sumber: `audit3-${tag}.json`, revisi_top_level: a.revisi_nyata ?? a.ringkasan?.revisi_nyata ?? [], revisi_individual: a.audit_individual.filter(x => x.revisi?.dilakukan).map(x => ({ nomor: x.nomor, revisi: x.revisi })), batas: 'Riwayat sebelum integrasi berasal dari penyusun. Draf sebelum tidak tersedia untuk pembuktian independen; rekaman asli dipertahankan, bukan dihitung sebagai revisi integrator.' }; }),
  duplicate, audit_individual: individual,
  integritas: { ruang_lingkup: 'Seluruh JSON/CJS yang sudah ada pada direktori ini selain tiga keluaran; integrator tidak menulis di luar direktori.', sha256_sebelum: beforeHashes, perubahan_sumber: false },
};
for (const name of protectedFiles) assert.equal(digest(name), beforeHashes[name], `Berkas dilindungi berubah: ${name}`);
for (const [name, value] of [['group3.json', questions], ['references3.json', references], ['audit3.json', audit]]) {
  fs.writeFileSync(path.join(root, name), JSON.stringify(value, null, 2) + '\n');
  assert.deepEqual(read(name), value);
}
for (const name of protectedFiles) assert.equal(digest(name), beforeHashes[name]);
console.log(JSON.stringify({ status: 'LULUS_STRUKTURAL_16_FIELD; SELISIH_PERMINTAAN_19_DICATAT', ...audit.ringkasan, exact_stimulus: duplicate.exact_stimulus.length, exact_pertanyaan: duplicate.exact_pertanyaan.length, kandidat_mirip: duplicate.kandidat_mirip.length, pasangan_diperiksa: comparisons, distribution, keluaran: outputNames }, null, 2));
