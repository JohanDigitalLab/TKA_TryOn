'use strict';
// Hanya membaca sumber dan menulis laporan audit; tidak menjalankan build.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const dir = __dirname;
const root = path.resolve(dir, '../..');
const read = name => JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'));
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const scan = read('semantic-audit-candidates.json');
const manual = read('semantic-audit-manual.json');
const integrity = scan.inputs.map(input => {
  const current = sha(fs.readFileSync(path.join(root, input.file)));
  assert.equal(current, input.sha256, `Sumber berubah sejak pemindaian: ${input.file}; audit ulang diperlukan`);
  return { ...input, current_sha256: current, unchanged: true };
});
assert.equal(scan.candidates.length, 19);
assert.equal(manual.decisions.length, scan.candidates.length);
const ids = new Set();
const totals = {};
const decisions = scan.candidates.map(candidate => {
  const matches = manual.decisions.filter(d => d.candidate_id === candidate.id);
  assert.equal(matches.length, 1, `Keputusan hilang/ganda: ${candidate.id}`);
  const decision = matches[0];
  assert.ok(decision.reason.length > 100 && decision.action.length > 10);
  assert.ok(['REKOMENDASI_REVISI', 'PERTAHANKAN_DENGAN_CATATAN', 'PERTAHANKAN'].includes(decision.decision));
  assert.ok(!ids.has(candidate.id));
  ids.add(candidate.id);
  totals[decision.decision] = (totals[decision.decision] || 0) + 1;
  return { ...candidate, ...decision, manual_review_completed: true };
});
const report = {
  audit: 'Audit semantik independen FINAL SMP520',
  finalized_at: new Date().toISOString(),
  scan_created_at: scan.created_at,
  reviewer: manual.reviewer,
  status: 'SELESAI_DENGAN_REKOMENDASI_REVISI_BUKAN_PENGESAHAN',
  scope: 'SMP lintastopik dan SMP terhadap SD520 comparison-only; pasangan dalam topik sama bukan cakupan pemindaian ini',
  coverage: {
    agents_read: 'AGENTS.md dibaca penuh',
    source_reading: 'Keempat final-review dibaca sampai akhir melalui pembaca independen terdelegasi; 520 soal, 2080 opsi, 520 review dan 2080 bukti opsi. Pembacaan penuh mencakup metadata serta limitations.',
    delegated_reader_task: '01a23126-920b-7672-8aaa-fad087eb9532',
    sd_reading: '520 baris SOAL diekstrak read-only untuk pemindaian; pembacaan manual penuh difokuskan pada kedua soal setiap kandidat, bukan klaim membaca manual semua 520 soal SD.',
    manual_candidates: 19,
    manual_fields: ['stimulus', 'pertanyaan', 'seluruh opsi', 'kunci', 'pembahasan'],
    decisions_authored: 'Alasan dan tindakan ditulis manual berbasis isi kedua soal; skrip finalisasi hanya menggabungkan dan memvalidasi, bukan menghasilkan keputusan otomatis.'
  },
  method: scan.method,
  counts: {
    ...scan.counts,
    total_pairs: scan.counts.internal_pairs + scan.counts.comparison_pairs,
    threshold_candidates: scan.candidates.filter(c => !c.selection).length,
    safeguard_candidates: scan.candidates.filter(c => c.selection).length,
    decisions: decisions.length,
    by_decision: totals
  },
  source_integrity: { verified_at: new Date().toISOString(), all_unchanged_since_scan: true, inputs: integrity },
  recommendations: [
    { id: 'SMP-11', file: 'final-review1.json', item: 11, candidate: 'C1' },
    { id: 'SMP-127', file: 'final-review1.json', item: 127, candidate: 'C5' },
    { id: 'SMP-130', file: 'final-review1.json', item: 130, candidate: 'C6' },
    { id: 'SMP-324', file: 'final-review3.json', item: 44, candidate: 'C7' },
    { id: 'SMP-501', file: 'final-review4.json', item: 101, candidate: 'C16' }
  ],
  limitations: [
    'Penyaringan leksikal dan 12 pengaman bukan jaminan menemukan seluruh parafrasa semantik; keputusan hanya mencakup 19 pasangan tersimpan.',
    'Pembacaan penuh menemukan keluarga penalaran berulang: unit kunjungan/orang, denominator, batas kausalitas, cakupan izin, akses parsial, ketidakpastian dan foto bukan bukti pelaku. Mempertahankan pasangan tidak berarti 520 mekanisme inferensi semuanya unik.',
    'Penandaan editorial mencakup 390 HOTS dan 130 non-HOTS; audit ini tidak mengklaim 520 soal seluruhnya HOTS atau kalibrasi psikometrik.',
    'SD hanya pembanding; rekomendasi revisi ditujukan pada SMP. Tidak ada soal direvisi dalam tugas audit ini.',
    'Tidak ada pengesahan guru, jaminan orisinalitas terhadap seluruh internet/bank lain, ataupun sertifikasi kelayakan pedagogis.',
    'Tidak menjalankan build, tidak mengubah sumber soal/workbook/aplikasi/DB, serta tidak memulai atau menghentikan server. Integrasi ditangani pihak lain.'
  ],
  decisions
};
const target = path.join(dir, 'semantic-audit-decisions.json');
fs.writeFileSync(target, JSON.stringify(report, null, 2) + '\n');
const saved = JSON.parse(fs.readFileSync(target, 'utf8'));
assert.equal(saved.decisions.length, 19);
for (const input of integrity) assert.equal(sha(fs.readFileSync(path.join(root, input.file))), input.sha256);
console.log(JSON.stringify({ output: path.relative(root, target), counts: saved.counts, source_hashes_verified: integrity.length, valid: true }, null, 2));
