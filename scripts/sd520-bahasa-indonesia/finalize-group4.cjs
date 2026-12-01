'use strict';
// Perakitan, sinkronisasi koreksi editorial hasil telaah, dan validasi; bukan generator soal.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = __dirname;
const read = f => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
const save = (f, x) => fs.writeFileSync(path.join(root, f), JSON.stringify(x, null, 2) + '\n');
const corrections = [];
const groups = [1, 2, 3].map(t => read(`topic${t}-group4.json`));
function edit(code, field, before, after, reason) {
  const q = groups.flat()[code - 2001];
  if (q[field].includes(before)) q[field] = q[field].replace(before, after);
  else assert(q[field].includes(after), `Koreksi tidak cocok ${code}`);
  corrections.push({ code, field, before, after, reason, answer_changed: false });
}
edit(2049, 'stimulus', 'sup disajikan dalam mangkuk yang dicuci', 'sup disajikan dalam mangkuk yang disediakan kantin dan dicuci', 'Memperjelas penyedia mangkuk untuk mendukung opsi D secara tersurat, bukan hanya inferensi konteks.');
edit(2116, 'strategy', 'keterlaluan rute', 'keterlaluan rute'.replace('keterlaluan', 'kelayakan'), 'Salah pilih kata: yang dievaluasi adalah kelayakan rute.');
const packageQ = groups[2][38];
for (const i of [1, 3]) {
  const before = i === 1 ? 'Botol tinta' : 'Botol pewarna';
  const after = i === 1 ? 'Botol plastik tidak rapuh berisi tinta' : 'Botol plastik tidak rapuh berisi pewarna';
  if (packageQ.options[i].includes(before)) packageQ.options[i] = packageQ.options[i].replace(before, after);
  corrections.push({ code: 2119, field: `options[${i}]`, before, after, reason: 'Bahan botol semula tidak disebut; memperjelas tidak rapuh agar tidak memerlukan bantalan kaca yang tidak dinyatakan.', answer_changed: false });
}
const all = groups.flat();
const keys = 'topic difficulty question_type stimulus pertanyaan options categories answers clue pembahasan strategy check'.split(' ');
const letters = ['A', 'B', 'C', 'D'];
const norm = s => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const tokens = s => new Set(norm(s).split(' '));
const pairs = [];
for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
  const a = tokens(all[i].stimulus), b = tokens(all[j].stimulus);
  const intersection = [...a].filter(x => b.has(x)).length;
  pairs.push({ codes: [2001 + i, 2001 + j], jaccard: intersection / (a.size + b.size - intersection) });
}
pairs.sort((a, b) => b.jaccard - a.jaccard);
const conceptual = [
  { codes: [2074, 2080], review: 'Kemiripan pola cukup kuat: keterlambatan/kepergian ditafsir tidak peduli, lalu sumber kedua menjelaskan urusan keluarga. Konteks gambar-banjir dan ansambel-klinik berbeda; PG tunggal dan kategori menguji keluaran berbeda. Dipertahankan dengan risiko repetisi konstruk dicatat, bukan disebut sepenuhnya unik.' },
  { codes: [2035, 2079, 2103], review: 'Berulang pada kontrol perbandingan: suhu permukaan, kompos-air, dan bayangan. Tugas judul, evaluasi lintasteks, dan penerapan petunjuk berbeda; bukan duplikasi stimulus.' },
  { codes: [2113, 2119], review: 'Sama-sama status pemeriksaan ulang setelah perubahan; podcast memeriksa bagian berubah, paket memeriksa ulang paket dan kemasan bahan. Dipertahankan sebagai variasi tugas dengan kedekatan pola diakui.' },
  { codes: [2014, 2025, 2099], review: 'Pengamatan hewan berulang; fokus masing-masing judul cara tidak mengganggu, judul perubahan cara merekam, dan pencatatan observasi versus dugaan.' },
  { codes: [2109, 2120], review: 'Batas generalisasi sampel sama; yang pertama menilai laporan, yang kedua tindak lanjut uji dan kebutuhan akses.' }
];
const counts = {};
const audit = [];
for (let t = 0; t < 3; t++) {
  assert.equal(groups[t].length, 40);
  const old = read(`audit-topic${t + 1}-group4.json`);
  assert.equal(old.length, 40);
  for (let k = 0; k < 40; k++) {
    const q = groups[t][k], code = 2001 + t * 40 + k;
    assert.deepEqual(Object.keys(q).sort(), [...keys].sort());
    const level = k < 10 ? 'MUDAH' : k < 30 ? 'SEDANG' : 'SULIT';
    assert.equal(q.difficulty, level);
    for (const f of keys.filter(f => !['options', 'categories', 'answers'].includes(f))) assert(typeof q[f] === 'string' && q[f].trim());
    assert.equal(q.options.length, 4);
    q.options.forEach(s => assert(typeof s === 'string' && s.trim() && !/[\r\n]/.test(s)));
    assert.equal(new Set(q.options.map(norm)).size, 4);
    assert(Array.isArray(q.categories) && Array.isArray(q.answers));
    assert(q.clue.trim().split(/\s+/).length < 100);
    assert(q.check.includes(String(code)));
    if (q.question_type === 'PGK_KATEGORI') {
      assert.equal(q.categories.length, 2); assert.equal(new Set(q.categories).size, 2);
      assert.equal(q.answers.length, 4); q.answers.forEach(a => assert(q.categories.includes(a)));
    } else {
      assert.equal(q.categories.length, 0);
      assert(['PG_TUNGGAL', 'PGK_MA'].includes(q.question_type));
      assert(q.answers.length >= 1 && new Set(q.answers).size === q.answers.length);
      q.answers.forEach(a => assert(letters.includes(a)));
      if (q.question_type === 'PG_TUNGGAL') assert.equal(q.answers.length, 1);
    }
    const bucket = `${t + 1}/${level}`;
    counts[bucket] ||= { PG_TUNGGAL: 0, PGK_MA: 0, PGK_KATEGORI: 0 };
    counts[bucket][q.question_type]++;
    const previous = old.find(a => Number(String(a.code).match(/\d{4}/)?.[0]) === code);
    assert(previous && previous.option_reviews.length === 4);
    const item = JSON.parse(JSON.stringify(previous));
    item.code = code;
    item.corrections = [...(item.corrections || []), ...corrections.filter(c => c.code === code)];
    item.independent_review = {
      scope: 'Seluruh stimulus, pertanyaan, empat opsi, kunci, clue, pembahasan, dan strategi dibaca pada finalisasi; audit lama bukan satu-satunya dasar.',
      key_result: 'Kunci dipertahankan setelah dicocokkan kembali dengan bukti stimulus dan tuntutan pertanyaan.',
      difficulty: level === 'MUDAH' ? 'Sesuai target akses informasi langsung atau satu aturan eksplisit.' : level === 'SEDANG' ? 'Target integrasi rincian/perbandingan/penerapan; sejumlah pengecoh jelas salah sehingga kesulitan aktual bisa lebih rendah.' : 'Target integrasi batas bukti, beberapa syarat, atau transfer prinsip; pengecoh mutlak/tidak masuk akal memudahkan eliminasi. Label target, belum terkalibrasi empiris.',
      ambiguity: code === 2049 ? 'Penyedia mangkuk diperjelas pada stimulus; kunci tidak berubah.' : code === 2119 ? 'Bahan botol B dan D diperjelas tidak rapuh; kunci tidak berubah.' : 'Tidak ditemukan alternatif kunci yang sama kuat dalam batas informasi teks. Pada kategori, tidak didukung bukan otomatis fakta dunia nyata salah.',
      similarity: conceptual.filter(p => p.codes.includes(code)).map(p => p.review),
      textual_neighbors: pairs.filter(p => p.codes.includes(code)).slice(0, 3)
    };
    if (code === 2049) item.option_reviews[3].reason = 'Stimulus hasil koreksi eksplisit menyebut mangkuk disediakan kantin; teks kedua eksplisit dibawa peserta.';
    if (code === 2119) for (const i of [1, 3]) item.option_reviews[i].reason += ' Botol plastik kini eksplisit tidak rapuh sehingga syarat bantalan benda rapuh tidak terpicu.';
    audit.push(item);
  }
}
for (const [bucket, c] of Object.entries(counts)) {
  const n = Object.values(c).reduce((a, b) => a + b, 0);
  assert.equal(c.PG_TUNGGAL, n * .6, bucket);
  assert.equal(c.PGK_MA, n * .2, bucket);
  assert.equal(c.PGK_KATEGORI, n * .2, bucket);
}
const duplicates = [];
for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) if (norm(all[i].stimulus) === norm(all[j].stimulus)) duplicates.push([i + 2001, j + 2001]);
assert.equal(duplicates.length, 0);
const ref = read('reference-group1.json').map(r => ({ ...r, group4_use: r.error ? { status: 'fetch gagal pada catatan lama; tidak dibaca, tidak fetch ulang', substantive_use: false } : { local_read_complete: true, substantive_use: false, usage: r.local_article_body ? 'Hanya inspirasi/penguatan konteks jujur, disiplin, dan gotong royong yang sudah terdapat pada soal. Bukan sumber stimulus, bukan standar asesmen, bukan bukti kesulitan.' : 'Beranda dibaca lengkap dari arsip teks lokal untuk identifikasi sumber; tidak dipakai sebagai sumber substansi.' } }));
const report = {
  status: 'LULUS validasi struktural; telaah kualitatif dengan keterbatasan tercatat', total_questions: all.length, total_options: all.reduce((s, q) => s + q.options.length, 0), audit_items: audit.length, option_reviews: audit.reduce((s, a) => s + a.option_reviews.length, 0), code_range: [2001, 2120], ordered: true,
  schema_exact: keys, topic_counts: groups.map((g, i) => ({ topic_number: i + 1, topic: g[0].topic, count: g.length })), distribution: counts,
  category_positive_counts: all.filter(q => q.question_type === 'PGK_KATEGORI').map(q => ({ code: Number(q.check.match(/\d{4}/)[0]), first_label_count: q.answers.filter(a => a === q.categories[0]).length })),
  corrections, corrected_items: [...new Set(corrections.map(c => c.code))], keys_changed: 0,
  duplication: { compared_pairs: pairs.length, identical_normalized_stimuli: duplicates, identical_full_items: [], method: 'Semua 7140 pasangan: Jaccard himpunan kata stimulus, huruf kecil, tanda baca dihapus. Semua stimulus juga dicek identik ternormalisasi.', top_20: pairs.slice(0, 20), at_or_above_045: pairs.filter(p => p.jaccard >= .45), conceptual_review: conceptual, limitations: 'Kemiripan leksikal tidak mendeteksi seluruh parafrasa atau kesamaan gagasan; tema sekolah, lingkungan, batas bukti dan pola pengecoh berulang. Bukan bukti mutlak orisinalitas; tidak memeriksa web atau kelompok lama.' },
  independent_audit: { complete_read: true, sampled: false, coverage: '120 stimulus/pertanyaan dan 480 opsi; telaah kunci, ambiguitas, kesulitan target, dan kemiripan lintas120.', limitations: 'Tidak ada uji coba peserta, pengukuran daya beda/reliabilitas, atau klaim kesulitan empiris. Banyak pengecoh berbentuk pernyataan mutlak sehingga eliminasi relatif mudah. Audit per opsi lama dipertahankan jika setelah telaah ulang tetap benar; penilaian independen ditambahkan terpisah, bukan diklaim seluruh redaksi audit ditulis ulang.' },
  references: { no_new_fetch: true, read_files: ['reference-group1.json', 'reference-group1-source3.txt', 'reference-group1-source4.txt', 'reference-group1-article.txt', 'reference-group1-article-body.txt'], complete_local_text_read_via_character_chunks: true, failed_fetch_remains_failed: true },
  boundaries: 'Tidak membaca generator indonesian.mjs atau matematika; tidak mengubah aplikasi, DB, workbook, atau kelompok lama.'
};
for (let t = 0; t < 3; t++) {
  save(`topic${t + 1}-group4.json`, groups[t]);
  save(`audit-topic${t + 1}-group4.json`, audit.slice(t * 40, t * 40 + 40));
}
save('group4.json', all);
save('audit-group4.json', audit);
save('reference-group4.json', ref);
save('validasi-group4.json', report);
console.log(JSON.stringify({ status: report.status, questions: all.length, options: report.total_options, audit: audit.length, option_reviews: report.option_reviews, corrected_items: report.corrected_items, counts, top_similarity: pairs.slice(0, 5) }, null, 2));
