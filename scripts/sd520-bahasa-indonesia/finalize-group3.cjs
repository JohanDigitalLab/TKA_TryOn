const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const base = __dirname;
const read = name => JSON.parse(fs.readFileSync(path.join(base, name), 'utf8'));
const write = (name, data) => fs.writeFileSync(path.join(base, name), JSON.stringify(data, null, 2) + '\n');
const questions = [1, 2, 3].flatMap(t => read(`topic${t}-group3.json`));
const audits = [1, 2, 3].flatMap(t => read(`audit-topic${t}-group3.json`));
const changes = [];
function revise(code, fields, note) {
  const i = code - 1881;
  const before = Object.fromEntries(Object.keys(fields).map(k => [k, questions[i][k]]));
  Object.assign(questions[i], fields);
  audits[i].finalization_corrections = audits[i].finalization_corrections || [];
  audits[i].finalization_corrections.push({ note, before, after: fields });
  changes.push({ code, fields: Object.keys(fields), note });
}
revise(1956, {
  stimulus: 'Simpul Tali Sepatu\n(1) Di garis awal, kutunggu aba-aba dengan gelisah.\n(2) Takut kalah mengikat kakiku lebih kuat daripada tali.\n(3) Setelah lomba dimulai, kulihat Nisa jatuh di tikungan pertama.\n(4) Kulepas hitungan peringkat, kuulurkan tangan.\n(5) Garis akhir terasa jauh, tetapi hatiku tidak tertinggal.'
}, 'Memperjelas perpindahan waktu dari menunggu aba-aba ke lomba yang telah dimulai; draf berpotensi terbaca seolah Nisa sudah jatuh sebelum aba-aba. Kunci B tetap.');
revise(1983, {
  stimulus: 'Catatan rekaan bazar mencatat 14 tas kain terjual dari meja kelas VI. Harga tiap tas Rp8.000 dan seluruh pembeli membayar penuh tanpa potongan. Ketua kelas berkata, ‘Desain kita paling keren.’ Ia juga mengusulkan bazar diadakan lagi bulan depan.',
  options: ['Uang penjualan 14 tas kain berjumlah Rp112.000.', 'Desain tas kelas VI paling keren.', 'Harga tiap tas Rp8.000.', 'Bazar sebaiknya diadakan lagi bulan depan.'],
  clue: 'Gabungkan jumlah tas dan harga satuan untuk memeriksa hasil penjualan; pisahkan dari pujian dan usulan.',
  pembahasan: 'A didukung perhitungan 14 × Rp8.000 = Rp112.000 karena semua tas dibayar penuh tanpa potongan. C sesuai harga satuan. B berisi penilaian desain; D berisi usulan waktu kegiatan berikutnya.',
  strategy: 'Gabungkan dua rincian transaksi, lalu bedakan hasil yang dapat diperiksa dari penilaian dan usulan.',
  check: 'A dan C benar; total penjualan diturunkan dari dua informasi dan ketentuan pembayaran, bukan ditulis langsung.'
}, 'Meningkatkan tuntutan butir SEDANG dari penyalinan dua rincian eksplisit menjadi integrasi jumlah dan harga tanpa mengubah rasio atau kunci A,C.');
audits[1983 - 1881].reasoning = questions[1983 - 1881].pembahasan;
audits[1983 - 1881].option_reviews[0].reason = '14 tas dikalikan Rp8.000 menghasilkan Rp112.000; pembayaran penuh tanpa potongan dinyatakan.';
audits[1983 - 1881].difficulty_review = 'SEDANG: mengintegrasikan jumlah, harga satuan, dan batas pembayaran untuk memperoleh satu fakta turunan, kemudian membedakannya dari opini dan usulan. Penetapan editorial, belum empiris.';
revise(1948, {
  stimulus: 'Gelas Retak\nKusenggol gelas, air tumpah, sisinya retak,\nsejenak kata-kataku bersembunyi.\n‘Aku yang menyenggolnya,’ ucapku,\nAyah mengajakku mengelap air di lantai.',
  options: ['Tokoh aku sempat ragu untuk berbicara.', 'Tokoh aku akhirnya mengakui tindakannya.', 'Ayah melibatkan aku dalam mengelap air yang tumpah.', 'Kata-kata bersembunyi berarti gelas disimpan di lemari.'],
  pembahasan: 'Kata-kata bersembunyi mengias keraguan berbicara. Pengakuan diucapkan jelas dan ayah mengajak mengelap air yang tumpah. Tidak ada tindakan menyimpan gelas di lemari.',
  check: 'Pola 3/1 tetap; kegiatan pemulihan hanya mengelap air, bukan menangani pecahan kaca.'
}, 'Memperjelas alasan membersihkan lantai dan membatasi tugas anak pada air tumpah; retakan saja pada draf belum menjelaskan apa yang dibersihkan.');
audits[1948 - 1881].reasoning = questions[1948 - 1881].pembahasan;
audits[1948 - 1881].option_reviews[2].reason = 'Ayah secara eksplisit mengajak aku mengelap air di lantai, bukan menangani pecahan.';
audits[1948 - 1881].ambiguity_review = 'Keraguan dibaca dari kias kata-kata bersembunyi sebelum pengakuan; air tumpah memberi rujukan jelas bagi kegiatan mengelap lantai. Kunci kategori tidak berubah.';
const tokens = text => new Set(text.toLowerCase().normalize('NFKC').match(/[\p{L}\p{N}]+/gu) || []);
const sets = questions.map(q => tokens(q.stimulus));
const pairs = [];
for (let i = 0; i < questions.length; i++) {
  for (let j = i + 1; j < questions.length; j++) {
    const common = [...sets[i]].filter(x => sets[j].has(x)).length;
    pairs.push({ codes: [1881 + i, 1881 + j], cross_topic: questions[i].topic !== questions[j].topic, jaccard: common / (sets[i].size + sets[j].size - common) });
  }
}
pairs.sort((a, b) => b.jaccard - a.jaccard);
const conceptualPairs = [
  { codes: [1891, 1911], review: 'Antrean sama-sama menjadi konteks; hambatan gerak mengambil kantong berbeda dari akses satu daftar dan perbandingan intervensi.' },
  { codes: [1883, 1906], review: 'Gangguan aba-aba berulang; pindah tempat berbeda dari tanda visual dengan fungsi musik dipertahankan.' },
  { codes: [1917, 1997], review: 'Keduanya membatasi atribusi sebab dari perubahan serentak. Radio membandingkan volume gagal dengan perlambatan/pengulangan; sampah menambah batas pagi/siang dan evaluasi paling hebat. Kemiripan kompetensi dicatat, bukan dinyatakan unik mutlak.' },
  { codes: [1919, 1998], review: 'Lokakarya anyaman berulang lintas topik; diagnosis gambar peralihan berbeda dari rekonsiliasi daftar hadir dan batas wawancara.' },
  { codes: [1913, 1959], review: 'Pemadaman saat kegiatan panggung berulang; informasi surat sebagai penghubung alur berbeda dari fungsi literal/simbolis lampu dan kerja bergiliran.' },
  { codes: [1938, 1946], review: 'Tanaman dalam wadah bekas beririsan; judul ruang hijau perkotaan berbeda dari pesan perubahan fungsi kaleng. Kemiripan konteks tidak dihapus atau disangkal.' },
  { codes: [1973, 1978, 1985], review: 'Pola klaim angka belum diverifikasi versus opini diulang. Sepeda mengklasifikasi dua ucapan; kolam memilih tanggapan teliti; bus mengevaluasi sekaligus memilih bukti. Variasi terbatas pada satu kompetensi dan diakui sebagai repetisi pola, bukan jaminan bebas templat.' },
  { codes: [1971, 1979, 1981], review: 'Pemilihan laporan faktual pengganti pujian berulang. Objek serta fungsi teks berbeda, tetapi tuntutan kognitif berdekatan; SEDANG adalah perkiraan editorial pada batas bawah, bukan tingkat terkalibrasi.' },
  { codes: [1991, 1992, 1997], review: 'Sebab alternatif/generalisasi berulang sebagai kompetensi evaluasi bukti; situasi dan bukti berbeda, dengan risiko repetisi pola yang tetap diungkapkan.' },
  { codes: [1993, 1996, 1998], review: 'Keterbatasan responden berulang; kriteria keterbacaan, komentar sukarela, serta dua dokumen kehadiran mempunyai bukti berbeda. Tidak menyatakan semua pola penalaran unik.' }
];
for (let i = 0; i < audits.length; i++) {
  const a = audits[i];
  a.global_index = i + 1;
  a.finalization_corrections = a.finalization_corrections || [];
  a.source_corrections = a.corrections;
  a.corrections = [...a.source_corrections, ...a.finalization_corrections.map(x => 'Finalisasi: ' + x.note)];
  const nearest = pairs.find(p => p.codes.includes(a.code));
  a.cross_topic_review = {
    scope: 'Seluruh 120 stimulus, pertanyaan, opsi, kunci, pembahasan, dan audit dibaca. Pembandingan hanya internal paket ini.',
    key_review: 'Kunci diperiksa terhadap isi stimulus serta keempat ulasan opsi; label kategori diperlakukan sebagai jawaban per posisi, bukan huruf.',
    difficulty_status: 'Editorial, belum diuji empiris. MUDAH terutama informasi lokal; SEDANG fungsi/tafsir/status bukti; SULIT integrasi bukti dan pembatas inferensi. Sebagian SEDANG berada pada batas bawah dan label bukan jaminan kesulitan bagi siswa.',
    nearest_lexical_pair: nearest,
    conceptual_overlap: conceptualPairs.filter(p => p.codes.includes(a.code)),
    external_uniqueness: 'Tidak diuji; bank lama dan generator lama tidak dibaca.'
  };
  a.similarity_review_source = a.similarity_review;
  a.similarity_review = 'Tinjauan final internal 120 butir: stimulus tidak identik setelah normalisasi. Kemiripan tema, kompetensi, dan sebagian pola soal tetap ada; lihat cross_topic_review dan validasi-group3.json. Tidak ada klaim bebas templat mutlak atau unik terhadap bank lama.';
  a.corrections.push('Audit final: klaim kemiripan diperluas ke 120 butir dan dibatasi secara jujur; tinjauan draf disimpan sebagai similarity_review_source, bukan jaminan final.');
}
const fields = ['topic', 'difficulty', 'question_type', 'stimulus', 'pertanyaan', 'options', 'categories', 'answers', 'clue', 'pembahasan', 'strategy', 'check'];
function validate(qs, as) {
  assert.equal(qs.length, 120);
  assert.equal(as.length, 120);
  const normalized = qs.map(q => q.stimulus.toLowerCase().normalize('NFKC').replace(/\s+/g, ' ').trim());
  assert.equal(new Set(normalized).size, 120);
  let reviews = 0;
  const composition = [];
  qs.forEach((q, i) => {
    assert.deepEqual(Object.keys(q), fields, `schema ${i + 1}`);
    for (const k of fields.filter(k => !['options', 'categories', 'answers'].includes(k))) assert.ok(typeof q[k] === 'string' && q[k].trim(), `${k} ${i + 1}`);
    assert.equal(q.options.length, 4);
    assert.equal(new Set(q.options).size, 4);
    q.options.forEach(x => assert.ok(typeof x === 'string' && x.trim() && !/[\r\n]/.test(x)));
    assert.ok(q.clue.trim().split(/\s+/).length < 100);
    assert.equal(as[i].code, 1881 + i);
    assert.equal(as[i].index, i % 40 + 1);
    assert.equal(as[i].global_index, i + 1);
    assert.ok(as[i].reasoning.trim());
    assert.equal(as[i].option_reviews.length, 4);
    reviews += as[i].option_reviews.length;
    assert.equal(q.difficulty, i % 40 < 10 ? 'MUDAH' : i % 40 < 30 ? 'SEDANG' : 'SULIT');
    const category = q.question_type === 'PGK_KATEGORI';
    if (category) {
      assert.equal(q.categories.length, 2);
      assert.equal(new Set(q.categories).size, 2);
      assert.equal(q.answers.length, 4);
      q.answers.forEach(x => assert.ok(q.categories.includes(x)));
    } else {
      assert.equal(q.categories.length, 0);
      assert.ok(['PG_TUNGGAL', 'PGK_MA'].includes(q.question_type));
      assert.ok(q.answers.length >= 1 && q.answers.length <= 4);
      if (q.question_type === 'PG_TUNGGAL') assert.equal(q.answers.length, 1);
      assert.equal(new Set(q.answers).size, q.answers.length);
      q.answers.forEach(x => assert.ok(['A', 'B', 'C', 'D'].includes(x)));
    }
    as[i].option_reviews.forEach((r, j) => {
      assert.equal(r.option, 'ABCD'[j]);
      assert.ok(r.reason.trim());
      assert.equal(r.verdict, category ? q.answers[j] : q.answers.includes('ABCD'[j]) ? 'Benar' : 'Salah', `verdict ${1881 + i} ${r.option}`);
    });
  });
  for (let t = 0; t < 3; t++) {
    const topicRows = qs.slice(t * 40, t * 40 + 40);
    assert.equal(new Set(topicRows.map(q => q.topic)).size, 1);
    for (const [difficulty, total] of [['MUDAH', 10], ['SEDANG', 20], ['SULIT', 10]]) {
      const rows = topicRows.filter(q => q.difficulty === difficulty);
      assert.equal(rows.length, total);
      const counts = Object.fromEntries(['PG_TUNGGAL', 'PGK_MA', 'PGK_KATEGORI'].map(type => [type, rows.filter(q => q.question_type === type).length]));
      assert.deepEqual(Object.values(counts), [total * 0.6, total * 0.2, total * 0.2]);
      composition.push({ topic: topicRows[0].topic, difficulty, total, counts });
    }
  }
  assert.equal(reviews, 480);
  return { composition, reviews, max_clue_words: Math.max(...qs.map(q => q.clue.trim().split(/\s+/).length)) };
}
const result = validate(questions, audits);
const reference = {
  group: 3,
  authorship: 'Seluruh soal merupakan karya baru dengan cerita rekaan atau data simulasi. Tidak mengambil fakta nama, angka, atau kalimat artikel. Tidak mengklaim unik terhadap bank lama yang tidak dibaca.',
  access_provenance: {
    finalizer_read: ['topic1-group3.json', 'topic2-group3.json', 'topic3-group3.json', 'audit-topic1-group3.json', 'audit-topic2-group3.json', 'audit-topic3-group3.json'],
    inherited_from_parent_and_user: ['reference-group1.json', 'reference-group1-article-body.txt', 'source3.txt', 'source4.txt'],
    limitation: 'Induk dilaporkan telah membaca keempat teks referensi. Finalisator tidak membaca ulang berkas referensi; pemanfaatan dicatat berdasarkan informasi pengguna, bukan diklaim sebagai pembacaan mandiri atau fetch baru.'
  },
  sources: [
    {
      url: 'https://badanbahasa.kemendikdasmen.go.id/kegiatan-detail/2043/presiden:-guru-berperan-penting-dalam-pendidikan-karakter-bangsa',
      role: 'Inspirasi konteks pendidikan karakter saja: guru, kejujuran, disiplin, gotong royong, dan kreativitas.',
      use: 'Tema umum tersebut dapat hadir dalam konteks rekaan. Bukan dasar kunci soal, tingkat kesulitan, atau kesesuaian standar resmi.',
      completeness: 'Salinan article-body lokal dilaporkan berakhir elipsis; artikel daring asli tidak diklaim telah dibaca lengkap.'
    },
    { source: 'source3.txt dan source4.txt', role: 'Beranda/navigasi, bukan dasar pedagogis atau standar asesmen.', limitation: 'Preview read_file induk pada baris panjang terpotong; tidak mengklaim teks utuh beranda telah ditinjau oleh finalisator.' },
    { source: 'Pusmendik TKA/AKM', access: 'Fetch dilaporkan gagal.', use: 'Tidak digunakan sebagai standar atau bukti kesesuaian resmi.' }
  ],
  difficulty: 'Penetapan kesulitan editorial berdasarkan tuntutan membaca; belum ada uji empiris, kalibrasi psikometrik, atau klaim kesesuaian standar resmi.',
  scope_exclusions: 'Tidak membaca generator lama, soal kelompok lama, atau materi matematika; tidak mengubah aplikasi, basis data, atau workbook.',
  audit_method: 'Pembacaan semua isi keenam sumber diikuti pemeriksaan kunci, empat opsi per butir, ambiguitas, tuntutan kesulitan, dan kemiripan internal 120 butir. Pemeriksaan otomatis hanya membuktikan aturan yang diuji; bukan jaminan pedagogis mutlak.'
};
write('group3.json', questions);
write('audit-group3.json', audits);
write('reference-group3.json', reference);
const saved = validate(read('group3.json'), read('audit-group3.json'));
write('validasi-group3.json', {
  status: 'PASS',
  scope: '120 butir kelompok 3, kode 1881–2000; tidak dibandingkan dengan bank eksternal.',
  checks: { count: 120, exact_fields: fields, option_reviews: saved.reviews, contiguous_codes: true, local_indexes_preserved: true, global_indexes: '1–120 pada audit saja', unique_normalized_stimuli: 120, options_per_item: 4, option_newlines: 0, category_labels: 2, category_answers: 4, minimum_MA_answers: 1, max_clue_words: saved.max_clue_words, answer_review_consistency: true, difficulty_order: '10 MUDAH, 20 SEDANG, 10 SULIT per topik', ratio: '60/20/20 per tingkat per topik' },
  composition: result.composition,
  substantive_review: { items_read: 120, option_reviews_read: 480, changed_question_codes: changes.map(x => x.code), changes, keys_changed: 0, findings: 'Kunci dipertahankan setelah peninjauan. Tiga butir direvisi pada kronologi, rujukan tindakan pemulihan, dan integrasi fakta turunan. Tinjauan kemiripan audit diperbaiki pada semua butir; koreksi sumber tetap tersimpan dan dibedakan dari koreksi finalisasi.', difficulty_caveat: 'Sebagian soal SEDANG berada dekat batas MUDAH; label tetap editorial, tidak empiris. Rasio administratif tidak membuktikan tingkat kesulitan nyata.' },
  similarity: { method: 'Seluruh 7140 pasangan stimulus dibandingkan menggunakan Jaccard himpunan token huruf/angka Unicode yang diubah huruf kecil dan NFKC, tanpa stopword removal. Nilai adalah irisan/union. Urutan dan frekuensi kata tidak dihitung; tidak mendeteksi parafrasa atau membuktikan plagiarisme. Pembacaan semantik dilakukan terpisah pada seluruh isi; pasangan tema/pola dicatat di bawah.', pairs_compared: pairs.length, exact_normalized_duplicates: 0, top_lexical_pairs: pairs.slice(0, 20), conceptual_overlap: conceptualPairs, conclusion: 'Tidak ditemukan stimulus identik internal. Ada kemiripan tema, kompetensi dan pola evaluasi bukti; tidak mengklaim semua pola unik, bebas parafrasa, atau berbeda dari bank lama.' },
  limitations: ['Tidak ada uji siswa atau validasi standar resmi.', 'Referensi digunakan jujur sesuai provenance, bukan klaim fetch berhasil atau artikel asli lengkap.', 'Berkas sumber per topik tidak ditimpa; perubahan final berada pada group3 dan audit-group3.', 'Hanya artefak kelompok 3 dan skrip finalisasi baru yang ditulis.']
});
console.log(JSON.stringify({ status: 'PASS', items: questions.length, reviews: saved.reviews, changes, top_pairs: pairs.slice(0, 10), max_clue_words: saved.max_clue_words }, null, 2));
