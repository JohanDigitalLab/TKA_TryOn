import test from "node:test";
import assert from "node:assert/strict";
import * as XLSX from "xlsx";
import { parseTqbsWorkbook, buildTqbsPayload } from "../src/lib/import/tqbs-workbook.js";
import { readSpreadsheet } from "../src/lib/import/spreadsheet.js";
import { importTqbsFile } from "../src/lib/server/tqbs-import.js";

function fixture(edit = () => {}, bookType = "xlsx") {
  const sheets = {
    PETUNJUK: [["Petunjuk TQBS"]],
    MATA_PELAJARAN: [["mapel_id", "jenjang", "kelas", "satuan_pendidikan", "mata_pelajaran", "kategori_mapel"], ["MAT", "MI", "6", "MI", "Matematika", "WAJIB"]],
    STIMULUS: [["stimulus_id", "jenis_stimulus", "konten_teks", "file_url", "hak_penggunaan"], ["S1", "TEKS", "Bacaan", "", "ORISINAL"]],
    SOAL: [["id_soal", "mapel_id", "jenjang", "kelas", "mata_pelajaran", "struktur_soal", "jenis_soal", "pertanyaan", "hak_penggunaan", "stimulus_id"], ["Q1", "MAT", "MI", "6", "Matematika", "SOAL_GRUP", "PG_TUNGGAL", "1 + 1?", "ORISINAL", "S1"]],
    RESPON_KUNCI: [["id_soal", "kode_respon", "teks_respon", "is_correct", "pembahasan_umum"], ["Q1", "A", "2", "YA", "Satu ditambah satu dua"], ["Q1", "B", "3", "TIDAK", ""]],
  };
  edit(sheets);
  const book = XLSX.utils.book_new();
  for (const [name, matrix] of Object.entries(sheets)) XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(matrix), name);
  return XLSX.write(book, { type: "buffer", bookType });
}
function request(buffer, name = "soal.xlsx") {
  const form = new FormData();
  form.append("file", new Blob([buffer]), name);
  return new Request("http://localhost/api/import/tqbs", { method: "POST", body: form });
}
for (const format of ["xlsx", "xls"]) {
  test(`TQBS ${format} menghasilkan payload RPC lengkap tanpa AI`, () => {
    const result = parseTqbsWorkbook(readSpreadsheet(fixture(() => {}, format)), `soal.${format}`);
    assert.equal(result.counts.ERROR, 0);
    assert.equal(result.counts.VALID, 1);
    const payload = buildTqbsPayload(result);
    assert.equal(payload.sheets.SOAL[0].data.jenjang, "SD");
    assert.equal(payload.sheets.SOAL[0].rowNumber, 2);
    assert.equal(payload.sheets.STIMULUS[0].data.konten_teks, "Bacaan");
    assert.equal(payload.sheets.RESPON_KUNCI[0].data.is_correct, "YA");
  });
}
for (const [label, edit] of [
  ["sheet hilang", s => { delete s.RESPON_KUNCI; }],
  ["header hilang pada sheet kosong", s => { s.STIMULUS = [["stimulus_id"]]; }],
  ["hak penggunaan kosong", s => { s.SOAL[1][8] = ""; }],
  ["kelas salah", s => { s.SOAL[1][3] = "12"; }],
  ["kunci ganda PG", s => { s.RESPON_KUNCI[2][3] = "YA"; }],
  ["ID soal duplikat", s => { s.SOAL.push([...s.SOAL[1]]); }],
  ["referensi stimulus salah", s => { s.SOAL[1][9] = "tidak-ada"; }],
  ["workbook kosong", s => { s.SOAL.splice(1); s.RESPON_KUNCI.splice(1); }],
]) {
  test(`server menolak ${label} tanpa memanggil database`, async () => {
    let called = false;
    const response = await importTqbsFile(request(fixture(edit)), { rpc: async () => { called = true; } }).catch(error => ({ status: error.status }));
    assert.ok([400, 422].includes(response.status));
    assert.equal(called, false);
  });
}
test("server menyimpan melalui RPC existing dan mengembalikan kode batch", async () => {
  let calls = 0;
  const response = await importTqbsFile(request(fixture()), { rpc: async (name, { p_payload }) => {
    calls++;
    assert.equal(name, "save_question_import_batch");
    assert.equal(p_payload.counts.ERROR, 0);
    assert.equal(p_payload.sheets.SOAL.length, 1);
    return { data: { success: true, batch_code: "IMP-TEST", questions_imported: 1, publication_status: "DRAFT" } };
  } });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).data.batch_code, "IMP-TEST");
  assert.equal(calls, 1);
});
test("duplikat database dilaporkan sebagai konflik, bukan sukses", async () => {
  await assert.rejects(importTqbsFile(request(fixture()), { rpc: async () => ({ error: { code: "P0001", message: "Ada ID soal yang sudah ada" } }) }), error => error.status === 409);
});
test("menolak ekstensi non-Excel dan payload melampaui batas", async () => {
  await assert.rejects(importTqbsFile(request(fixture(), "soal.csv"), {}), error => error.status === 400);
  await assert.rejects(importTqbsFile(new Request("http://localhost", { method: "POST", body: "x", headers: { "content-length": "999999999" } }), {}), error => error.status === 413);
});
test("kategori dan multi jawaban tetap didukung", () => {
  const multi = parseTqbsWorkbook(readSpreadsheet(fixture(s => { s.SOAL[1][6] = "PGK_MA"; s.RESPON_KUNCI[2][3] = "YA"; })));
  assert.equal(multi.counts.ERROR, 0);
  const category = parseTqbsWorkbook(readSpreadsheet(fixture(s => {
    s.SOAL[1][6] = "PGK_KATEGORI";
    s.RESPON_KUNCI = [["id_soal", "nomor_pernyataan", "teks_respon", "kategori_respon", "kunci_kategori"], ["Q1", "1", "Dua genap", "BENAR/SALAH", "BENAR"]];
  })));
  assert.equal(category.counts.ERROR, 0);
  assert.equal(buildTqbsPayload(category).sheets.RESPON_KUNCI[0].data.kunci_kategori, "BENAR");
});
