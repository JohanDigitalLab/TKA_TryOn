import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import XLSX from 'xlsx';
import { readSpreadsheet } from '../../src/lib/import/spreadsheet.js';

const dir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(dir, '../..');
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const read = f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
const write = (f, value) => fs.writeFileSync(path.join(dir, f), JSON.stringify(value, null, 2) + '\n');
const text = value => typeof value === 'string' ? value : JSON.stringify(value);
const norm = value => value.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
const letters = ['A', 'B', 'C', 'D'];
const out = path.join(root, 'public/downloads/bank-soal-smp-bahasa-indonesia-hots-520-20261130.xlsx');
const provenance = [];
const protectedFiles = new Map();
function load(f) {
  const bytes = fs.readFileSync(path.join(dir, f));
  protectedFiles.set(f, sha(bytes));
  const value = JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, ''));
  provenance.push({ file: f, bytes: bytes.length, sha256: sha(bytes) });
  return value;
}
const groups = [], finals = [];
for (let n = 1; n <= 4; n++) {
  groups.push(load(`group${n}.json`));
  finals.push(load(`final-review${n}.json`));
  load(`audit${n}.json`);
  load(`references${n}.json`);
}
// Parse every nested value, not just a prefix of the source files.
let sourceValues = 0;
function visit(v) { sourceValues++; if (v && typeof v === 'object') Object.values(v).forEach(visit); }
[...groups, ...finals].forEach(visit);
const infrastructure = ['AGENTS.md', 'docs/materi-topik.csv', 'scripts/sd520-bahasa-indonesia/build-final.mjs', 'scripts/smp720-matematika-hots/build-final.mjs', 'src/lib/import/spreadsheet.js'];
const infrastructureRead = infrastructure.map(file => { const b = fs.readFileSync(path.join(root, file)); return { file, bytes: b.length, sha256: sha(b) }; });
const snapshot = load('existing-workbooks-snapshot.json');
assert.equal(snapshot.length, 8);
const overrides = load('integration-overrides-final.json');
const references = load('reference-access-final.json');
const referenceReview = fs.readFileSync(path.join(dir, 'reference-review-final.md'), 'utf8');
assert(referenceReview.length > 100);
for (const r of references.results) {
  for (const evidence of [r.body, r.extracted_text]) {
    assert.equal(sha(fs.readFileSync(path.join(dir, evidence.artifact))), evidence.sha256);
  }
}
for (const s of overrides.source_integrity) assert.equal(protectedFiles.get(s.file), s.sha256);
const substantiveFields = ['stimulus', 'pertanyaan', 'options', 'kunci', 'categories', 'pembahasan'];
function diff(a, b) { return substantiveFields.filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k])); }
const revisionDiff = finals.map((f, n) => {
  assert.equal(f.questions.length, groups[n].length);
  assert.equal(f.questions.length, n === 0 ? 160 : 120);
  assert.equal(f.reviews.length, f.questions.length);
  const changes = f.questions.map((q, i) => ({ item: i + 1, fields: diff(groups[n][i], q) })).filter(x => x.fields.length);
  return { group: n + 1, claimed: [41, 14, 68, 35][n], measured: changes.length, matchesClaim: changes.length === [41, 14, 68, 35][n], changes };
});
assert.equal(overrides.overrides.length, 5);
const applied = [];
for (const o of overrides.overrides) {
  assert.equal(protectedFiles.get(o.source_file), o.source_sha256);
  const n = Number(/final-review(\d)/.exec(o.source_file)[1]) - 1;
  const f = finals[n], i = o.source_item - 1;
  for (const k of ['theme', 'topic', 'difficulty', 'question_type']) assert.equal(f.questions[i][k], o.question[k]);
  assert(diff(f.questions[i], o.question).length > 0);
  const before = sha(JSON.stringify(f.questions[i]));
  f.questions[i] = structuredClone(o.question);
  f.reviews[i] = structuredClone(o.review);
  applied.push({ id: o.id, candidate: o.candidate, source_file: o.source_file, source_item: o.source_item, before_sha256: before, after_sha256: sha(JSON.stringify(o.question)), question_code: `AI-20261130-SMP-${1960 + Number(o.id.split('-')[1])}` });
}
const questions = finals.flatMap(f => f.questions), reviews = finals.flatMap(f => f.reviews);
assert.equal(questions.length, 520);
const csv = XLSX.read(fs.readFileSync(path.join(root, 'docs/materi-topik.csv'), 'utf8'), { type: 'string' });
const topics = XLSX.utils.sheet_to_json(csv.Sheets[csv.SheetNames[0]], { header: 1 }).filter(r => r[0] === 'SMP' && r[1] === 'Kelas 9' && r[2] === 'Bahasa Indonesia').map(r => ({ theme: r[3], topic: r[4] }));
assert.equal(topics.length, 13);
const distribution = [];
for (const t of topics) {
  const qs = questions.filter(q => q.topic === t.topic && q.theme === t.theme);
  assert.equal(qs.length, 40, t.topic);
  for (const [difficulty, count] of [['MUDAH', 10], ['SEDANG', 20], ['SULIT', 10]]) {
    const subset = qs.filter(q => q.difficulty === difficulty);
    assert.equal(subset.length, count);
    const types = {};
    ['PG_TUNGGAL', 'PGK_MA', 'PGK_KATEGORI'].forEach((type, i) => { types[type] = subset.filter(q => q.question_type === type).length; assert.equal(types[type], count * [0.6, 0.2, 0.2][i]); });
    distribution.push({ ...t, difficulty, total: count, ...types });
  }
}
const collisions = [], existing = [];
function checkExisting(scan = false) {
  const result = [];
  for (const f of snapshot) {
    const file = path.relative(root, f.path);
    assert(!file.startsWith('..'));
    const bytes = fs.readFileSync(path.join(root, file));
    assert.equal(bytes.length, f.bytes);
    assert.equal(sha(bytes), f.sha256.toLowerCase(), file);
    let codes = 0;
    if (scan) {
      const w = XLSX.read(bytes, { type: 'buffer' });
      for (const name of w.SheetNames) {
        const matrix = XLSX.utils.sheet_to_json(w.Sheets[name], { header: 1, defval: '' });
        for (const row of matrix) for (const value of row) {
          if (typeof value !== 'string') continue;
          const matches = value.match(/AI-20261130-[A-Z]+-\d+/g) || [];
          for (const code of matches) { codes++; const m = /^AI-20261130-SMP-(\d+)$/.exec(code); if (m && +m[1] >= 1961 && +m[1] <= 2480) collisions.push({ file, sheet: name, code }); }
        }
      }
    }
    result.push({ file: file.replaceAll('\\', '/'), bytes: bytes.length, sha256: sha(bytes), unchanged: true, ...(scan ? { code_occurrences_scanned: codes } : {}) });
  }
  return result;
}
existing.push(...checkExisting(true));
assert.equal(collisions.length, 0);
const stimuli = new Set(), fullTexts = new Set(), auditRows = [];
const rows = questions.map((q, i) => {
  const code = `AI-20261130-SMP-${1961 + i}`, r = reviews[i];
  for (const k of ['stimulus', 'pertanyaan', 'pembahasan', 'clue', 'bukti_hots']) assert(typeof q[k] === 'string' && q[k].trim(), `${code} ${k}`);
  assert(q.clue.trim().split(/\s+/).length < 100);
  assert(Number.isFinite(q.estimate_minutes) && q.estimate_minutes > 0);
  assert.equal(q.options.length, 4);
  assert.equal(new Set(q.options.map(norm)).size, 4);
  assert(q.options.every(s => typeof s === 'string' && s.trim() && !/[\r\n]/.test(s)));
  assert(!stimuli.has(norm(q.stimulus)), `Stimulus duplikat ${code}`); stimuli.add(norm(q.stimulus));
  const full = norm(q.stimulus + ' ' + q.pertanyaan + ' ' + q.options.join(' '));
  assert(!fullTexts.has(full)); fullTexts.add(full);
  let answers;
  if (q.question_type === 'PGK_KATEGORI') {
    assert.equal(q.categories.length, 2); assert.equal(new Set(q.categories).size, 2);
    assert.deepEqual(Object.keys(q.kunci).sort(), letters);
    answers = letters.map(l => q.kunci[l]); assert(answers.every(a => q.categories.includes(a)));
    assert.equal(new Set(answers).size, 2);
  } else {
    assert.equal(q.categories.length, 0);
    answers = q.kunci.split(',').map(s => s.trim());
    assert.equal(new Set(answers).size, answers.length); assert(answers.every(a => letters.includes(a)));
    assert(q.question_type === 'PG_TUNGGAL' ? answers.length === 1 : q.question_type === 'PGK_MA' && answers.length >= 2 && answers.length <= 3);
  }
  assert.equal(q.option_review.length, 4);
  assert.equal(r.ulasan_opsi.length, 4);
  assert.equal(r.id ?? r.source_index, i + 1);
  r.ulasan_opsi.forEach((o, j) => {
    const label = o.letter ?? o.label ?? o.huruf ?? (/^[ABCD](?:\.|$)/.test(o.opsi || '') ? o.opsi : letters[j]);
    assert.equal(label[0], letters[j]);
    const optionText = o.text ?? o.teks ?? (label.length > 2 ? label.slice(3) : o.opsi && !/^[ABCD](?:\.|$)/.test(o.opsi) ? o.opsi : undefined);
    if (optionText !== undefined) assert.equal(optionText, q.options[j]);
    const verdict = o.verdict ?? o.putusan;
    const expected = q.question_type === 'PGK_KATEGORI' ? answers[j] : answers.includes(letters[j]) ? 'Benar' : 'Salah';
    assert.equal(norm(verdict), norm(expected), `${code} opsi ${letters[j]}`);
    const evidence = o.evidence ?? o.bukti ?? o.bukti_spesifik ?? o.alasan;
    assert(typeof evidence === 'string' && evidence.trim());
    assert(typeof q.option_review[j] === 'string' && q.option_review[j].trim());
    auditRows.push({ question_code: code, cognitive_level: q.cognitive_level, telaah_hots: text(r.telaah_hots), opsi: letters[j], teks: q.options[j], putusan: verdict, bukti: evidence, ulasan_penyusun: q.option_review[j], review_lengkap: text(o) });
  });
  return { question_code: code, theme: q.theme, topic: q.topic, difficulty: q.difficulty, question_type: q.question_type, stimulus: q.stimulus, pilihan_jawaban: q.options.map((s, j) => `${letters[j]}. ${s}`).join('\n'), pilihan_kategori: q.categories.join('\n'), kunci_jawaban: q.question_type === 'PGK_KATEGORI' ? letters.map(l => `${l}: ${q.kunci[l]}`).join('\n') : q.kunci, clue: q.clue, estimate_minutes: q.estimate_minutes, question_status: 'PUBLISHED', source_type: 'GENERATED', source_reference: '20261130', usage_right: 'ORIGINAL', pertanyaan: q.pertanyaan, pembahasan: q.pembahasan, kelas: 9, jenjang: 'SMP', referensi_url: references.results.filter(r => r.success).map(r => r.url).join('\n'), media_url: '', cognitive_level: q.cognitive_level, bukti_hots: q.bukti_hots, telaah_hots: text(r.telaah_hots), ulasan_opsi: text(r.ulasan_opsi) };
});
const tally = key => Object.fromEntries([...new Set(rows.map(r => r[key]))].map(v => [v, rows.filter(r => r[key] === v).length]));
const levels = tally('cognitive_level');
const hots = rows.filter(r => /^C[456]$/.test(r.cognitive_level)).length;
const limitations = ['Audit dan telaah berbantuan AI, bukan pengesahan guru.', 'Kesulitan, estimasi waktu dan level kognitif editorial; belum diuji empiris/psikometrik.', 'PUBLISHED diminta pengguna sebagai metadata workbook; belum diimpor ke DB.', `${520 - hots} butir non-HOTS dipertahankan dan diberi level jujur; bukan 520 butir seluruhnya HOTS.`, 'Keunikan literal bukan jaminan bebas parafrasa; audit semantik terbatas pada kandidat tersimpan, tidak mengklaim seluruh mekanisme inferensi unik.', 'Referensi hanya format/penalaran; akses gagal tetap dicatat. Bukan validasi resmi kisi-kisi TKA.', 'Enam sheet merupakan artefak bank, bukan template impor TQBS/v8.1 lengkap; memerlukan adapter. App, DB, dan server tidak diubah.'];
const book = XLSX.utils.book_new(), matrices = {};
function sheet(name, objects) {
  const ws = XLSX.utils.json_to_sheet(objects);
  const matrix = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: true });
  assert(matrix.length <= 10000); assert(matrix[0].length <= 100);
  for (const row of matrix) for (const cell of row) if (typeof cell === 'string') assert(cell.length <= 32767, `${name} maxcell`);
  matrices[name] = matrix; XLSX.utils.book_append_sheet(book, ws, name);
}
sheet('SOAL', rows);
sheet('PETUNJUK', limitations.map((catatan, i) => ({ nomor: i + 1, catatan })));
sheet('REFERENSI', references.results.map(r => ({ url: r.url, http_status: r.http_status, berhasil: r.success ? 'YA' : 'TIDAK', dibaca: r.examples_read ? 'YA' : 'TIDAK', waktu: r.requested_at, body_artifact: r.body.artifact, body_sha256: r.body.sha256, scope: r.read_scope, outcome: r.outcome, contoh_ditelaah: text(r.reviewed_examples) })));
sheet('RINGKASAN', distribution);
sheet('AUDIT_HOTS', auditRows);
sheet('VALIDASI', [{ pemeriksaan: 'Kuota', hasil: '13 topik x 40; 312/104/104; 10/20/10 per topik' }, { pemeriksaan: 'Level', hasil: text(levels) }, { pemeriksaan: 'Revisi substantif sebelum override', hasil: text(revisionDiff.map(({ group, measured, claimed, matchesClaim }) => ({ group, measured, claimed, matchesClaim }))) }, { pemeriksaan: 'Override', hasil: text(applied) }, ...limitations.map(hasil => ({ pemeriksaan: 'Batas', hasil }))]);
assert.equal(book.SheetNames.length, 6);
let cells = 0;
for (const matrix of Object.values(matrices)) cells += matrix.length * matrix[0].length;
assert(cells <= 250000);
fs.writeFileSync(out, XLSX.write(book, { type: 'buffer', bookType: 'xlsx', compression: true }));
const bytes = fs.readFileSync(out);
const back = XLSX.read(bytes, { type: 'buffer' });
readSpreadsheet(bytes);
assert.deepEqual(back.SheetNames, book.SheetNames);
const sheetStats = [];
for (const name of book.SheetNames) {
  const a = book.Sheets[name], b = back.Sheets[name];
  assert.equal(a['!ref'], b['!ref']);
  assert.deepEqual(XLSX.utils.sheet_to_json(b, { header: 1, defval: '', raw: true }), matrices[name]);
  const keys = Object.keys(a).filter(k => !k.startsWith('!')).sort();
  assert.deepEqual(Object.keys(b).filter(k => !k.startsWith('!')).sort(), keys);
  for (const k of keys) { assert.equal(a[k].v, b[k].v); assert.equal(a[k].t, b[k].t); assert(!b[k].f); }
  sheetStats.push({ name, rows: matrices[name].length, columns: matrices[name][0].length, populated_cells: keys.length });
}
const checks = [];
for (const [name, args] of [['node-check', ['--check', fileURLToPath(import.meta.url)]], ['lint', [path.join(root, 'node_modules/eslint/bin/eslint.js'), fileURLToPath(import.meta.url)]]]) {
  const p = spawnSync(process.execPath, args, { cwd: root, encoding: 'utf8' });
  const log = `${name}: exit=${p.status}\n${p.stdout || ''}${p.stderr || ''}`;
  fs.writeFileSync(path.join(dir, `${name}-final.log`), log);
  checks.push({ name, exit: p.status, log: `${name}-final.log`, sha256: sha(log) });
  assert.equal(p.status, 0, log);
}
const response = await fetch('http://localhost:3000/downloads/' + path.basename(out), { signal: AbortSignal.timeout(120000) });
const downloaded = Buffer.from(await response.arrayBuffer());
fs.writeFileSync(path.join(dir, 'http-download-final.xlsx'), downloaded);
const http = { url: response.url, status: response.status, headers: Object.fromEntries(response.headers), bytes: downloaded.length, sha256: sha(downloaded), byteIdentical: bytes.equals(downloaded), evidence: 'http-download-final.xlsx', serverRestarted: false };
write('http-response-final.json', http);
assert.equal(response.status, 200); assert(bytes.equals(downloaded));
const after = checkExisting();
for (const [file, hash] of protectedFiles) assert.equal(sha(fs.readFileSync(path.join(dir, file))), hash);
const semantic = read('semantic-audit-decisions.json');
const integration = { at: new Date().toISOString(), status: 'TERINTEGRASI_DAN_TERVERIFIKASI', workbook: path.relative(root, out).replaceAll('\\', '/'), workbook_sha256: sha(bytes), overrides: applied, source_files_unchanged: true, build_run: true, workbook_created: true, http_verified: true, global_semantic_rescan: false };
semantic.integration_final = integration;
semantic.follow_up_history.push(integration);
for (const target of semantic.recommendations || []) if (applied.some(a => a.id === target.id)) { target.status = integration.status; target.follow_up_history = [...(target.follow_up_history || []), integration]; }
write('semantic-audit-decisions.json', semantic);
const validation = { status: 'LULUS_TEKNIS_DENGAN_BATAS_AUDIT', questions: 520, options: 2080, codes: [rows[0].question_code, rows.at(-1).question_code], distribution, types: tally('question_type'), difficulty: tally('difficulty'), levels, hots, non_hots: 520 - hots, revisionDiff, applied, sourceValues, provenance, infrastructureRead, collisions, existing_before: existing, existing_after: after, source_unchanged: true, roundtrip: { all_sheets: true, cells, sheets: sheetStats, comparison: 'Nama/rentang/koordinat/tipe/nilai/matriks seluruh sel; tanpa formula; bukan style' }, importer_limits_passed: true, checks, limitations };
write('validation-final.json', validation);
const verification = { status: 'LULUS', at: new Date().toISOString(), output: path.relative(root, out).replaceAll('\\', '/'), bytes: bytes.length, sha256: sha(bytes), http, checks, existing_unchanged: after, snapshot_unchanged: true, sources_unchanged: true, app_changed: false, db_imported: false, server_restarted: false, validation_sha256: sha(fs.readFileSync(path.join(dir, 'validation-final.json'))) };
write('verification-final.json', verification);
fs.writeFileSync(path.join(dir, 'laporan-final.md'), ['# FINAL SMP520 Bahasa Indonesia', '', `- Artefak: [workbook](../../public/downloads/${path.basename(out)}).`, `- Ukuran ${bytes.length} byte; SHA256 ${sha(bytes)}.`, `- HTTP ${http.status}; unduhan byte-identik, bukti [respons](http-response-final.json) dan [unduhan](http-download-final.xlsx). Server tidak direstart.`, '- 520 soal / 2080 opsi, kode AI-20261130-SMP-1961 sampai 2480; 13 topik/tema persis CSV.', '- Kuota tiap topik: mudah 10, sedang 20, sulit 10; tipe per tingkat 6/2/2, 12/4/4, 6/2/2. Total PG_TUNGGAL 312, PGK_MA 104, PGK_KATEGORI 104.', `- Level: ${text(levels)}; HOTS ${hots}, non-HOTS ${520 - hots}.`, `- Revisi substantif terukur sebelum override: ${revisionDiff.map(r => `group${r.group}=${r.measured} (klaim ${r.claimed}, cocok=${r.matchesClaim})`).join('; ')}.`, '- Metode diff substantif: stimulus, pertanyaan, options, kunci, categories, pembahasan; perubahan label level/ulasan saja tidak dihitung. Rincian per butir tersimpan pada validasi.', `- Lima pengganti utuh diterapkan tanpa mengubah sumber: ${applied.map(a => a.id).join(', ')}. Tidak menjumlahkannya secara naif dengan revisi sebelumnya karena dapat bertumpang tindih.`, `- Roundtrip keenam sheet: ${cells} sel rentang, seluruh nilai/tipe/koordinat/matriks cocok; batas importer lulus.`, '- Delapan workbook snapshot dibuka hanya-baca, seluruh sel dipindai kode; bentrok rentang target nol. Hash dan ukuran sebelum/sesudah cocok snapshot. Tidak memeriksa collision DB.', '- Pemeriksaan sintaks dan lint build lulus; log disimpan. Lint ini khusus build final, bukan klaim lint seluruh aplikasi.', '- Bukti akses referensi dibaca dan hash badan/teks diverifikasi, termasuk HTTP 404; tidak mengklaim fetch referensi ulang pada build.', '', '## Batas', ...limitations.map(s => '- ' + s), '', '## Bukti', '- [Validasi](validation-final.json), [verifikasi](verification-final.json), [audit semantik dan status integrasi](semantic-audit-decisions.json), [audit referensi](reference-review-final.md).', ''].join('\n'));
console.log(JSON.stringify({ bytes: bytes.length, sha256: sha(bytes), http: http.status, types: validation.types, levels, revisions: revisionDiff.map(r => r.measured), sheets: sheetStats, checks, existing_unchanged: after.length }, null, 2));
