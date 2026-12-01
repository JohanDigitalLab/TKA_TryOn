import test from "node:test";
import { readFileSync } from "node:fs";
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
function request(buffer, name = "soal.xlsx", fields = {}) {
  const form = new FormData();
  form.append("file", new Blob([buffer]), name);
  for (const [key, value] of Object.entries(fields)) form.append(key, value);
  return new Request("http://localhost/api/import/tqbs", { method: "POST", body: form });
}
for (const mode of ["draft", "publish"]) {
  test(`mode eksplisit ${mode} menggunakan satu transaksi RPC`, async () => {
    const calls = [];
    const response = await importTqbsFile(request(fixture(), "soal.xlsx", { mode, confirmation: "TERBITKAN SEMUA" }), {
      rpc: async (name, args) => {
        calls.push([name, args]);
        if (name === "admin_has_permission") return { data: true };
        assert.equal(name, "import_tqbs_batch");
        assert.equal(args.p_mode, mode);
        assert.equal(args.p_confirmation, mode === "publish" ? "TERBITKAN SEMUA" : "");
        return { data: { success: true, questions_imported: 1, publication_status: mode === "publish" ? "PUBLISHED" : "DRAFT" } };
      },
    });
    assert.equal(response.status, 200);
    assert.equal(calls.filter(([name]) => name === "import_tqbs_batch").length, 1);
    assert.deepEqual(calls.filter(([name]) => name === "admin_has_permission").map(([, args]) => args.p_permission_code),
      mode === "publish" ? ["bank_soal.view", "bank_soal.review", "bank_soal.moderate", "bank_soal.publish"] : []);
  });
}
for (const fields of [{ mode: "invalid" }, { mode: "" }, { mode: "PUBLISH" }, { mode: "publish" }, { mode: "publish", confirmation: "ya" }]) {
  test(`menolak mode/konfirmasi tidak valid ${JSON.stringify(fields)}`, async () => {
    await assert.rejects(importTqbsFile(request(fixture(), "soal.xlsx", fields), { rpc: async () => assert.fail("database tidak boleh dipanggil") }), error => error.status === 400);
  });
}
for (const denied of ["bank_soal.view", "bank_soal.review", "bank_soal.moderate", "bank_soal.publish"]) {
  test(`publikasi ditolak tanpa ${denied}`, async () => {
    await assert.rejects(importTqbsFile(request(fixture(), "soal.xlsx", { mode: "publish", confirmation: "TERBITKAN SEMUA" }), {
      rpc: async (name, args) => {
        assert.equal(name, "admin_has_permission");
        return { data: args.p_permission_code !== denied };
      },
    }), error => error.status === 403);
  });
}
test("izin gagal diverifikasi dan penolakan otorisasi database fail closed", async () => {
  await assert.rejects(importTqbsFile(request(fixture(), "soal.xlsx", { mode: "publish", confirmation: "TERBITKAN SEMUA" }), {
    rpc: async () => ({ error: { code: "network" } }),
  }), error => error.status === 403);
  await assert.rejects(importTqbsFile(request(fixture()), { rpc: async () => ({ error: { code: "42501" } }) }), error => error.status === 403);
});
test("hasil parsial atau status publikasi salah tidak dilaporkan sukses", async () => {
  for (const data of [{ success: true, questions_imported: 0, publication_status: "DRAFT" }, { success: true, questions_imported: 1, publication_status: "PUBLISHED" }]) {
    await assert.rejects(importTqbsFile(request(fixture()), { rpc: async () => ({ data }) }), error => error.status === 500);
  }
});
test("kontrak SQL menjaga transaksi, otorisasi, kelayakan, dan audit workflow", () => {
  const sql = readFileSync(new URL("../docs/database/migration-tqbs-import-modes.sql", import.meta.url), "utf8");
  assert.match(sql, /BEGIN;[\s\S]*COMMIT;/);
  assert.match(sql, /SECURITY DEFINER[\s\S]*SET search_path TO 'pg_catalog'/);
  for (const permission of ["import", "view", "review", "moderate", "publish"]) assert.ok(sql.includes(`bank_soal.${permission}`));
  assert.match(sql, /p_confirmation IS DISTINCT FROM 'TERBITKAN SEMUA'/);
  assert.match(sql, /format' IS DISTINCT FROM 'TQBS_STANDARD'/);
  assert.match(sql, /public\.save_question_import_batch\(p_payload\)/);
  assert.match(sql, /ARRAY\['REVIEW','APPROVE','PUBLISH'\]/);
  assert.match(sql, /public\.review_question_version\(item.question_id,item.version_id,action,note\)/);
  assert.match(sql, /processed <> expected/);
  assert.match(sql, /v\.version_status='PUBLISHED' AND v\.is_current/);
  assert.match(sql, /REVOKE ALL[\s\S]*FROM PUBLIC, anon/);
  assert.doesNotMatch(sql, /EXCEPTION\s+WHEN|UPDATE public\.question_versions SET/);
});
test("UI mempertahankan default draft, konfirmasi, AI draft dan penanda produksi v8.1", () => {
  const ui = readFileSync(new URL("../src/app/admin/import/page.js", import.meta.url), "utf8");
  assert.match(ui, /\[tqbsMode, setTqbsMode\] = useState\("draft"\)/);
  assert.match(ui, /Konfirmasi publikasi massal/);
  assert.match(ui, /save_ai_question_draft_batch/);
  assert.match(ui, /TRYOUT_V8_1/);
  assert.doesNotMatch(ui, /TRYON_V8_1/);
});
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
  const response = await importTqbsFile(request(fixture()), { rpc: async (name, { p_payload, p_mode, p_confirmation }) => {
    calls++;
    assert.equal(name, "import_tqbs_batch");
    assert.equal(p_mode, "draft");
    assert.equal(p_confirmation, "");
    assert.equal(p_payload.format, "TQBS_STANDARD");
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
