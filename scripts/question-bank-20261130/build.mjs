import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import * as XLSX from 'xlsx';
import { generateMath } from './math.mjs';
import { generateIndonesian } from './indonesian.mjs';
import { readSpreadsheet, readCsvRows } from '../../src/lib/import/spreadsheet.js';

const root = new URL('../../', import.meta.url);
const scopes = readCsvRows(readSpreadsheet(fs.readFileSync(new URL('docs/materi-topik.csv', root))));
assert.equal(scopes.length, 57);
const typeFor = i => [6, 7, 22, 23, 24, 25, 36, 37].includes(i) ? 'PGK_MA' : [8, 9, 26, 27, 28, 29, 38, 39].includes(i) ? 'PGK_KATEGORI' : 'PG_TUNGGAL';
const hash = s => createHash('sha256').update(s).digest('hex');
const norm = s => s.normalize('NFKC').toLocaleLowerCase('id').replace(/\s+/g, ' ').trim();
const questions = [], versions = [], options = [], categories = [], summary = [];
const counters = { SD: 0, SMP: 0 }, seen = new Set(), seenCodes = new Set();
const letters = ['A', 'B', 'C', 'D'];
let maxClueWords = 0;
for (const scope of scopes) {
  const counts = {};
  for (let i = 0; i < 40; i++) {
    const level = i < 10 ? 0 : i < 30 ? 1 : 2;
    const difficulty = ['MUDAH', 'SEDANG', 'SULIT'][level];
    const question_type = typeFor(i);
    const content = scope.Pelajaran === 'Matematika' ? generateMath(scope, i) : generateIndonesian(scope, i);
    const question_code = `AI-20261130-${scope.Jenjang}-${String(++counters[scope.Jenjang]).padStart(4, '0')}`;
    const key = `${difficulty}/${question_type}`;
    counts[key] = (counts[key] || 0) + 1;
    const canonical = norm(content.question_text);
    assert(!seen.has(canonical), `Teks berulang: ${question_code}`); seen.add(canonical);
    assert(!seenCodes.has(question_code)); seenCodes.add(question_code);
    const words = content.clue.trim().split(/\s+/).length;
    assert(words > 0 && words < 100); maxClueWords = Math.max(maxClueWords, words);
    const items = content.options || content.category_items;
    assert.equal(items.length, 4);
    assert.equal(new Set(items.map(o => norm(o.option_text || o.item_text))).size, 4);
    if (question_type === 'PGK_KATEGORI') {
      assert(content.category_items && !content.options);
      assert.equal(new Set(items.map(o => o.category_label)).size, 1);
      items.forEach(o => assert(o.category_label.split('/').map(s => s.trim()).includes(o.correct_category)));
    } else {
      assert(content.options && !content.category_items);
      const correct = items.filter(o => o.is_correct).length;
      assert(question_type === 'PG_TUNGGAL' ? correct === 1 : correct >= 1);
    }
    const instruction = question_type === 'PG_TUNGGAL' ? 'Pilih satu jawaban yang paling tepat.' : question_type === 'PGK_MA' ? 'Pilih semua jawaban yang benar; jawaban benar dapat lebih dari satu.' : 'Tentukan kategori Benar atau Salah untuk setiap pernyataan A–D.';
    const estimate_minutes = Number(((scope.Pelajaran === 'Matematika' ? [1.5, 2.5, 4][level] : [2, 3, 4][level]) + (question_type === 'PG_TUNGGAL' ? 0 : 0.5)).toFixed(1));
    const answer_key = question_type === 'PGK_KATEGORI' ? items.map((o, j) => `${letters[j]}=${o.correct_category}`).join('; ') : items.flatMap((o, j) => o.is_correct ? [letters[j]] : []).join(',');
    // Kode master berdasarkan nama/jenjang pada snapshot audit, bukan UUID rekaan.
    // Kode deployment terbaru perlu direkonsiliasi sebelum impor (lihat PETUNJUK).
    const subjectBase = scope.Pelajaran === 'Matematika' ? 'matematika' : 'bahasa-indonesia';
    const subject_code = subjectBase + (scope.Jenjang === 'SD' ? '' : '-smp');
    const row = {
      question_code, education_level_id: scope.Jenjang.toLowerCase(), grade: scope.Jenjang === 'SD' ? 6 : 9,
      school_type: scope.Jenjang, subject_code, subject_name: scope.Pelajaran, subject_category: 'WAJIB',
      theme: scope.Materi, topic: scope.Topik, material: scope.Materi, sub_material: scope.Topik,
      difficulty, question_type, question_status: 'PUBLISHED', source_type: 'GENERATED', source_reference: '20261130', usage_right: 'ORIGINAL', usage_rights: 'ORIGINAL',
      curriculum_reference: scope.Kurikulum, question_structure: 'SOAL_TUNGGAL', cognitive_level: ['PEMAHAMAN', 'APLIKASI', 'PENALARAN'][level],
      clue: content.clue, estimate_minutes, instruction, question_text: content.question_text,
      option_A: items[0].option_text || items[0].item_text, option_B: items[1].option_text || items[1].item_text,
      option_C: items[2].option_text || items[2].item_text, option_D: items[3].option_text || items[3].item_text,
      category_label: question_type === 'PGK_KATEGORI' ? items[0].category_label : '',
      answer_key, explanation: content.explanation, media_url: '',
    };
    for (const [field, value] of Object.entries(row)) if (!['category_label', 'media_url'].includes(field)) assert(String(value).trim(), `${question_code}/${field}`);
    assert(!/undefined|NaN|Infinity|\[object Object\]/.test(JSON.stringify(row)));
    questions.push(row);
    versions.push({ question_code, version_number: 1, instruction, question_text: content.question_text, clue: content.clue, estimate_minutes, explanation: content.explanation, version_status: 'PUBLISHED', is_current: true, content_hash: hash(JSON.stringify({ text: content.question_text, items })) });
    items.forEach((o, j) => {
      if (question_type === 'PGK_KATEGORI') categories.push({ question_code, version_number: 1, item_number: j + 1, item_text: o.item_text, category_label: o.category_label, correct_category: o.correct_category, explanation: o.explanation || content.explanation });
      else options.push({ question_code, version_number: 1, option_code: letters[j], option_text: o.option_text, option_order: j + 1, is_correct: o.is_correct });
    });
  }
  const expected = { 'MUDAH/PG_TUNGGAL': 6, 'MUDAH/PGK_MA': 2, 'MUDAH/PGK_KATEGORI': 2, 'SEDANG/PG_TUNGGAL': 12, 'SEDANG/PGK_MA': 4, 'SEDANG/PGK_KATEGORI': 4, 'SULIT/PG_TUNGGAL': 6, 'SULIT/PGK_MA': 2, 'SULIT/PGK_KATEGORI': 2 };
  assert.deepEqual(counts, expected);
  summary.push({ jenjang: scope.Jenjang, grade: scope.Jenjang === 'SD' ? 6 : 9, subject_name: scope.Pelajaran, theme: scope.Materi, topic: scope.Topik, mudah: 10, sedang: 20, sulit: 10, PG_TUNGGAL: 24, PGK_MA: 8, PGK_KATEGORI: 8, total: 40 });
}
assert.equal(questions.length, 2280);
assert.equal(options.length, 7296);
assert.equal(categories.length, 1824);
assert.deepEqual(counters, { SD: 1040, SMP: 1240 });
const countsBy = field => Object.fromEntries([...new Set(questions.map(q => q[field]))].map(value => [value, questions.filter(q => q[field] === value).length]));
const report = { status: 'PASS', total_scopes: scopes.length, total_questions: questions.length, per_level: counters, per_difficulty: countsBy('difficulty'), per_type: countsBy('question_type'), unique_normalized_texts: seen.size, unique_codes: seenCodes.size, max_clue_words: maxClueWords, option_rows: options.length, category_rows: categories.length, exact_ratio_per_scope_and_difficulty: true, media_required: false, metadata_source: 'docs/database/ADDENDUM_02_AUDIT.md section 8.1; subject_code requires deployment reconciliation', import_ready: false, human_editorial_review: 'Belum dilakukan; status PUBLISHED adalah nilai yang diminta, bukan bukti review.' };
const notes = [
  ['Isi', 'Keterangan'],
  ['Bank soal', '2.280 soal orisinal berbasis 57 baris cakupan materi-topik. Tidak menulis atau memublikasikan data ke database.'],
  ['Cakupan', 'SD kelas 6: 1.040 soal; SMP kelas 9: 1.240 soal. Matematika 1.240, Bahasa Indonesia 1.040.'],
  ['Proporsi setiap topik', 'MUDAH: 6/2/2; SEDANG: 12/4/4; SULIT: 6/2/2 (PG_TUNGGAL / PGK_MA / PGK_KATEGORI).'],
  ['QUESTIONS', 'Lembar utama 1 baris per soal: metadata, stimulus/pertanyaan, empat opsi/pernyataan, kunci, clue, estimasi, pembahasan. Filter tersedia di header.'],
  ['QUESTION_VERSIONS', 'Isi versi dipisahkan sesuai struktur aplikasi. question_code + version_number merupakan kunci pertukaran, bukan pengganti foreign key UUID langsung.'],
  ['QUESTION_OPTIONS', 'Empat opsi per soal PG_TUNGGAL/PGK_MA; is_correct boolean.'],
  ['QUESTION_CATEGORY_ITEMS', 'Empat pernyataan per kategori; nomor 1–4 sepadan dengan A–D. Label kategori identik dalam satu soal.'],
  ['RINGKASAN_TOPIK', 'Rekap 40 soal untuk setiap kombinasi jenjang/pelajaran/theme/topic.'],
  ['Keunikan', 'Tidak ditemukan teks pertanyaan identik setelah normalisasi Unicode, kapitalisasi, dan spasi. Sebagian soal menggunakan keluarga model/struktur dan konteks yang sama; bukan 2.280 format naratif berbeda.'],
  ['Media', 'Seluruh soal mandiri berupa teks, deskripsi geometri, atau tabel teks; tidak memerlukan gambar/media eksternal sehingga media_url kosong.'],
  ['Clue dan waktu', 'Clue kurang dari 100 kata. estimate_minutes adalah estimasi editorial, belum dikalibrasi melalui uji siswa.'],
  ['Metadata master', 'education_level_id sd/smp, school_type SD/SMP dan nama mata pelajaran berdasarkan CSV dan snapshot audit lokal bagian 8.1. Akses publik master dibatasi; metadata deployment terkini belum dapat diverifikasi.'],
  ['subject_code', 'Diisi pengenal mata pelajaran snapshot: matematika, matematika-smp, bahasa-indonesia, bahasa-indonesia-smp. Snapshot menyebutnya ID master; jika deployment memakai subject_code berbeda, lakukan lookup berdasarkan nama + jenjang sebelum impor.'],
  ['PENTING: bukan impor langsung', 'Workbook merupakan format pertukaran/penelaahan, bukan template TQBS atau v8.1. Jangan unggah dengan asumsi semua kolom otomatis dipetakan. Tidak ada perubahan constraint/schema yang dilakukan.'],
  ['Pemetaan hak', 'usage_right=ORIGINAL dipertahankan persis permintaan. Kolom aplikasi bernama usage_rights; alias juga disediakan. Skema lama memakai ORISINAL; rekonsiliasi enum bila diperlukan.'],
  ['Pemetaan sumber', 'source_type=GENERATED dipertahankan persis permintaan. Constraint snapshot lama hanya menerima AI/GURU/MITRA/IMPORT; pemetaan GENERATED ke AI atau perubahan constraint memerlukan persetujuan terpisah.'],
  ['Pemetaan materi', 'theme/topic dan alias material/sub_material berisi cakupan yang sama sesuai CSV. clue dan estimate_minutes ada pada lembar versi serta lembar utama.'],
  ['Status editorial', 'PUBLISHED diisi sesuai permintaan pada seluruh soal dan versi. Ini bukan klaim telah lolos review manusia. Telaah guru diperlukan sebelum penggunaan ujian, terutama tingkat kesulitan dan variasi semantik.'],
  ['Penomoran', 'AI-20261130-SD-0001 s.d. SD-1040; AI-20261130-SMP-0001 s.d. SMP-1240. Nomor berjalan per jenjang, lintas mata pelajaran.'],
  ['Relasi saat impor', 'Buat/petakan questions.id dari question_code, lalu question_versions.id dari question_id + version_number, kemudian hubungkan opsi/pernyataan melalui question_version_id. Jangan menggunakan question_code sebagai UUID.'],
];
const book = XLSX.utils.book_new();
function append(name, rows, aoa = false) {
  const sheet = aoa ? XLSX.utils.aoa_to_sheet(rows) : XLSX.utils.json_to_sheet(rows);
  const range = XLSX.utils.decode_range(sheet['!ref']);
  if (!aoa) sheet['!autofilter'] = { ref: sheet['!ref'] };
  sheet['!cols'] = Array.from({ length: range.e.c + 1 }, (_, c) => ({ wch: aoa ? c === 0 ? 28 : 110 : /text|clue|explanation|option_[ABCD]|instruction/.test(rows.length ? Object.keys(rows[0])[c] : '') ? 65 : 24 }));
  XLSX.utils.book_append_sheet(book, sheet, name);
}
append('PETUNJUK', notes, true);
append('QUESTIONS', questions);
append('QUESTION_VERSIONS', versions);
append('QUESTION_OPTIONS', options);
append('QUESTION_CATEGORY_ITEMS', categories);
append('RINGKASAN_TOPIK', summary);
append('VALIDASI', Object.entries(report).map(([check, value]) => ({ check, value: typeof value === 'object' ? JSON.stringify(value) : value })));
const outDir = new URL('public/downloads/', root);
fs.mkdirSync(outDir, { recursive: true });
const fileName = 'bank-soal-AI-20261130-2280-soal.xlsx';
const out = new URL(fileName, outDir);
fs.writeFileSync(out, XLSX.write(book, { type: 'buffer', compression: true, bookType: 'xlsx' }));
const buffer = fs.readFileSync(out);
const reread = readSpreadsheet(buffer);
for (const name of book.SheetNames) {
  assert.deepEqual(XLSX.utils.sheet_to_json(reread.Sheets[name], { header: 1, defval: '' }), XLSX.utils.sheet_to_json(book.Sheets[name], { header: 1, defval: '' }), `Round-trip ${name}`);
}
report.xlsx_bytes = buffer.length;
report.sha256 = hash(buffer);
report.roundtrip_all_sheets = true;
fs.writeFileSync(new URL('docs/bank-soal-AI-20261130-validasi.json', root), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ file: `public/downloads/${fileName}`, ...report }, null, 2));
