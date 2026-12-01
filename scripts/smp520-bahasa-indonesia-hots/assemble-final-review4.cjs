'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { isDeepStrictEqual: equal } = require('node:util');
const dir = __dirname;
const root = path.resolve(dir, '../..');
const output = path.join(dir, 'final-review4.json');
const load = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const hash = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const relative = file => path.relative(root, file).replaceAll('\\', '/');
const protectedFiles = fs.readdirSync(dir).map(n => path.join(dir, n)).filter(f => f !== output && fs.statSync(f).isFile());
for (const name of ['AGENTS.md', 'docs/materi-topik.csv']) protectedFiles.push(path.join(root, name));
function workbooks(folder) {
  for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
    if (['node_modules', '.next', '.git'].includes(entry.name)) continue;
    const file = path.join(folder, entry.name);
    if (entry.isDirectory()) workbooks(file);
    else if (/\.xlsx?$/i.test(entry.name)) protectedFiles.push(file);
  }
}
workbooks(root);
const files = [...new Set(protectedFiles)];
const before = Object.fromEntries(files.map(f => [relative(f), hash(f)]));
const topics = ['judul', 'banding', 'terap'];
const parts = topics.map(t => load(path.join(dir, `final-review4-${t}.json`)));
const baseline = load(path.join(dir, 'group4.json'));
assert.equal(baseline.length, 120);
const substantive = new Set(['stimulus', 'pertanyaan', 'options', 'kunci', 'categories']);
const questions = parts.flatMap(p => p.questions).sort((a, b) => a.source_index - b.source_index);
const reviews = parts.flatMap(p => p.reviews).sort((a, b) => a.source_index - b.source_index);
assert.equal(questions.length, 120);
assert.equal(reviews.length, 120);
const stats = () => ({ questions: 0, options_reviewed: 0, specific_evidence: 0, substantive_items: 0, metadata_only_items: 0, unchanged_items: 0, items_with_metadata_changes: 0, substantive_fields: 0, metadata_fields: 0, total_changed_fields: 0, changed_option_elements: 0, changed_keys: 0, hots_C4_C5: 0, non_hots: 0, levels: {}, substantive_indices: [], metadata_only_indices: [], unchanged_indices: [], field_counts: {} });
const summary = stats();
const perPart = topics.map(topic => ({ topic, ...stats() }));
for (let i = 0; i < 120; i++) {
  const q = questions[i], r = reviews[i], b = baseline[i], index = 401 + i;
  assert.equal(q.source_index, index);
  assert.equal(r.source_index, index);
  assert.equal(Object.keys(b).length, 16);
  assert.deepEqual(Object.keys(q).sort(), [...Object.keys(b), 'source_index'].sort());
  assert.equal(q.options.length, 4);
  assert.equal(new Set(q.options).size, 4);
  assert.equal(q.option_review.length, 4);
  assert.ok(r.telaah_hots && r.decision);
  assert.equal(r.ulasan_opsi.length, 4);
  if (q.question_type === 'PGK_KATEGORI') {
    assert.deepEqual(Object.keys(q.kunci).sort(), ['A', 'B', 'C', 'D']);
    assert.ok(q.categories.length >= 2);
    for (const value of Object.values(q.kunci)) assert.ok(q.categories.includes(value));
  } else {
    assert.ok(['PG_TUNGGAL', 'PGK_MA'].includes(q.question_type));
    assert.equal(typeof q.kunci, 'string');
    const keys = q.kunci.split(',');
    assert.ok(keys.every(k => /^[ABCD]$/.test(k)));
    assert.equal(new Set(keys).size, keys.length);
    if (q.question_type === 'PG_TUNGGAL') assert.equal(keys.length, 1);
    else assert.ok(keys.length >= 2);
  }
  r.ulasan_opsi = r.ulasan_opsi.map((v, j) => {
    const label = v.label ?? v.opsi;
    const teks = v.teks ?? v.opsi;
    const putusan = v.putusan ?? v.hasil;
    const bukti_spesifik = v.bukti_spesifik ?? v.bukti;
    const alasan = v.alasan ?? q.option_review[j];
    assert.equal(label, 'ABCD'[j]);
    assert.equal(teks, q.options[j]);
    assert.ok(typeof bukti_spesifik === 'string' && bukti_spesifik.trim().length > 10);
    assert.ok(typeof alasan === 'string' && alasan.trim().length > 0);
    const expected = q.question_type === 'PGK_KATEGORI' ? q.kunci[label] : (q.kunci.split(',').includes(label) ? 'Benar' : 'Salah');
    assert.equal(putusan, expected, `Putusan ${index}/${label}`);
    return { label, teks, putusan, bukti_spesifik, alasan };
  });
  const previousChanges = r.changes ?? [];
  const diff = Object.keys(b).filter(f => !equal(b[f], q[f]));
  r.changes = diff.map(field => {
    const prior = previousChanges.find(c => c.field === field);
    return { field, before: b[field], after: q[field], kind: substantive.has(field) ? 'substantive' : 'metadata', reason: prior?.reason ?? `Perbedaan aktual baseline-final; ${substantive.has(field) ? 'materi yang dikerjakan peserta' : 'metadata/penjelasan pendukung, bukan revisi isi'}.` };
  });
  const hasSub = r.changes.some(c => c.kind === 'substantive');
  const hasMeta = r.changes.some(c => c.kind === 'metadata');
  r.change_classification = hasSub ? 'substantive' : (diff.length ? 'metadata_only' : 'unchanged');
  for (const s of [summary, perPart[Math.floor(i / 40)]]) {
    s.questions++; s.options_reviewed += 4; s.specific_evidence += 4;
    s.levels[q.cognitive_level] = (s.levels[q.cognitive_level] ?? 0) + 1;
    assert.ok(/^C[1-5]$/.test(q.cognitive_level));
    s[['C4', 'C5'].includes(q.cognitive_level) ? 'hots_C4_C5' : 'non_hots']++;
    if (hasSub) { s.substantive_items++; s.substantive_indices.push(index); }
    else if (diff.length) { s.metadata_only_items++; s.metadata_only_indices.push(index); }
    else { s.unchanged_items++; s.unchanged_indices.push(index); }
    if (hasMeta) s.items_with_metadata_changes++;
    for (const c of r.changes) {
      assert.deepEqual(c.before, b[c.field]); assert.deepEqual(c.after, q[c.field]);
      s[c.kind === 'substantive' ? 'substantive_fields' : 'metadata_fields']++;
      s.total_changed_fields++;
      s.field_counts[c.field] = (s.field_counts[c.field] ?? 0) + 1;
    }
    s.changed_option_elements += q.options.filter((o, j) => o !== b.options[j]).length;
    if (!equal(q.kunci, b.kunci)) s.changed_keys++;
  }
}
assert.equal(summary.substantive_items, 35);
assert.deepEqual(perPart.map(p => p.substantive_items), [12, 11, 12]);
assert.equal(summary.hots_C4_C5, 90);
assert.equal(summary.non_hots, 30);
assert.equal(summary.specific_evidence, 480);
assert.equal(summary.substantive_items + summary.metadata_only_items + summary.unchanged_items, 120);
const after = Object.fromEntries(files.map(f => [relative(f), hash(f)]));
assert.deepEqual(after, before, 'Input/workbook berubah');
const validation = {
  status: 'LULUS', questions: 120, reviews: 120, source_index_range: [401, 520], original_fields_per_question: 16, provenance_fields_per_question: 1,
  specific_option_evidence: 480, keys_valid: true, all_before_after_match_baseline_final: true,
  all_actual_field_differences_recorded: true, source_index_excluded_from_change_counts: true,
  input_and_workbook_unchanged: true, protected_file_count: files.length,
  sha256_before: before, sha256_after: after,
};
const result = {
  scope: { baseline: 'group4.json', source_index: [401, 520], parts: topics },
  summary: { ...summary, parts: perPart }, questions, reviews,
  limitations: {
    metode: 'Penggabungan tiga subaudit editorial lengkap, masing-masing 40 soal. Materi final dan telaah individual dipertahankan; normalisasi skema ulasan tidak menghapus bukti spesifik. Validasi struktural dan konsistensi bukan audit pakar independen atau kalibrasi empiris.',
    aturan_penghitungan: 'Rekonstruksi changes dari seluruh perbedaan 16 field asli group4 terhadap soal final. HANYA stimulus, pertanyaan, options, kunci, categories substantive. Pembahasan, option_review, clue, bukti_hots, telaah_hots, cognitive_level, estimate_minutes dan field lainnya metadata pendukung. source_index provenance tidak dihitung. Satu field array/objek dihitung satu field; elemen opsi berubah dilaporkan terpisah. Kelas butir substantive, metadata-only, unchanged saling lepas; metadata pada butir substantive tetap masuk jumlah field metadata.',
    normalisasi: 'Varian opsi/label dipetakan ke label; teks/opsi ke teks; putusan/hasil ke putusan; bukti_spesifik/bukti ke bukti_spesifik. Alasan asli dipertahankan, atau diambil dari option_review final bila tidak tersedia. Telaah HOTS dan decision asli tidak ditimpa.',
    koreksi_klasifikasi_subaudit: 'Limitations dan ringkasan asli disimpan utuh sebagai riwayat. Khusus terap, klasifikasi lama option_review sebagai substantive tidak dipakai untuk hitungan final; seluruh option_review adalah metadata pendukung. Angka historis bukan hitungan final.',
    batas: ['90 C4/C5 merupakan penilaian editorial berdasarkan materi final, bukan bukti psikometrik atau jaminan proses berpikir semua siswa.', 'Penggabung tidak menjalankan integrator dan tidak menulis input, workbook, aplikasi atau basis data. Hash sebelum/sesudah mencakup seluruh berkas direktori audit, dokumen acuan dan workbook di proyek.'],
    rincian_subaudit: parts.map((p, i) => ({ bagian: topics[i], limitations: p.limitations, informasi_asli_lainnya: Object.fromEntries(Object.entries(p).filter(([k]) => !['questions', 'reviews', 'limitations'].includes(k))) })),
  }, validation,
};
fs.writeFileSync(output, JSON.stringify(result, null, 2) + '\n');
assert.deepEqual(load(output), result);
for (const file of files) assert.equal(hash(file), before[relative(file)], relative(file));
console.log(JSON.stringify({ status: 'LULUS', output: relative(output), summary: result.summary, protected_files: files.length, output_sha256: hash(output), bytes: fs.statSync(output).size }, null, 2));
