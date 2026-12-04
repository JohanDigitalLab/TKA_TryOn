// Behavioral tests with explicitly labeled dependency doubles; no network/DB/SQL.
import test from "node:test";
import assert from "node:assert/strict";
import * as XLSX from "xlsx";
import { readFileSync } from "node:fs";
import { parseTqbsWorkbook, buildTqbsPayload, tqbsWorkbookMatrices, workbookFromTqbsMatrices } from "../src/lib/import/tqbs-workbook.js";
import { readSpreadsheet } from "../src/lib/import/spreadsheet.js";
import { createTqbsPost, TQBS_BODY_LIMIT } from "../src/lib/server/tqbs-import.js";

function matrices(type = "PG_TUNGGAL") {
  return {
    MATA_PELAJARAN: [["mapel_id", "jenjang", "kelas", "satuan_pendidikan", "mata_pelajaran", "kategori_mapel"], ["MAT", "MI", "6", "MI", "Matematika", "WAJIB"]],
    STIMULUS: [["stimulus_id", "jenis_stimulus", "konten_teks", "file_url", "hak_penggunaan"], ["S1", "TEKS", "Bacaan", "", "ORISINAL"]],
    SOAL: [["id_soal", "mapel_id", "jenjang", "kelas", "mata_pelajaran", "struktur_soal", "jenis_soal", "pertanyaan", "hak_penggunaan", "stimulus_id", "tema", "topik", "petunjuk", "estimasi_menit"], ["Q1", "MAT", "MI", "6", "Matematika", "SOAL_GRUP", type, "1 + 1?", "ORISINAL", "S1", " Bilangan ", " Penjumlahan ", " Hitung ", "2"]],
    RESPON_KUNCI: type === "PGK_KATEGORI"
      ? [["id_soal", "nomor_pernyataan", "teks_respon", "kategori_respon", "kunci_kategori", "pembahasan_umum"], ["Q1", "1", "1 + 1 = 2", "BENAR/SALAH", "BENAR", "Pembahasan"]]
      : [["id_soal", "kode_respon", "teks_respon", "is_correct", "pembahasan_umum"], ["Q1", "A", "2", "YA", "Pembahasan"], ["Q1", "B", "3", type === "PGK_MA" ? "YA" : "TIDAK", ""]],
  };
}
const parse = sheets => parseTqbsWorkbook(workbookFromTqbsMatrices(sheets), "soal.xlsx");
const body = (sheets = matrices(), mode = "draft") => ({ fileName: "soal.xlsx", sheets, mode, rightsConfirmed: mode === "publish", confirmation: mode === "publish" ? "TERBITKAN SEMUA" : "" });
function request(value = body(), headers = {}) {
  return new Request("http://offline.invalid/api/import/tqbs", { method: "POST", headers: { "content-type": "application/json", ...headers }, body: typeof value === "string" ? value : JSON.stringify(value) });
}
function doubles({ denied, backend, status = 403 } = {}) {
  const calls = [];
  const guard = async (_request, permission) => {
    calls.push(permission);
    return permission === denied ? { allowed: false, status, message: "Akses ditolak oleh dependency double." } : { allowed: true, user: { id: "actor-a" } };
  };
  const handler = createTqbsPost({ requireAdminPermission: guard, backend });
  return { calls, handler };
}
function success({ payload, mode }) {
  return { success: true, batch_id: "fixture-batch", import_mode: mode, questions_imported: payload.sheets.SOAL.length, questions_failed: 0,
    questions_published: mode === "publish" ? payload.sheets.SOAL.length : 0, publication_status: mode === "publish" ? "PUBLISHED" : "DRAFT" };
}

for (const type of ["PG_TUNGGAL", "PGK_MA", "PGK_KATEGORI"]) test(`parser roundtrip metadata dan tipe ${type}, payload terpisah dari preview`, () => {
  const book = workbookFromTqbsMatrices(matrices(type));
  const buffer = XLSX.write(book, { type: "buffer", bookType: "xlsx" });
  const result = parseTqbsWorkbook(readSpreadsheet(buffer));
  assert.equal(result.counts.ERROR, 0);
  assert.equal(result.format, "TQBS_STANDARD");
  assert.deepEqual(tqbsWorkbookMatrices(book), matrices(type));
  const before = JSON.stringify(result);
  const payload = buildTqbsPayload(result);
  const data = payload.sheets.SOAL[0].data;
  assert.deepEqual([data.theme, data.topic, data.clue, data.estimate_minutes], ["Bilangan", "Penjumlahan", "Hitung", "2"]);
  data.theme = "changed";
  assert.equal(JSON.stringify(result), before);
});

test("empat sheet wajib, PETUNJUK opsional; aliases Inggris eksplisit dan kosong disengaja dipertahankan", () => {
  const sheets = matrices();
  sheets.SOAL[0].splice(10, 4, "theme", "topic", "clue", "estimate_minutes");
  sheets.SOAL[1].splice(10, 3, "", "", "");
  assert.equal(parse(sheets).counts.ERROR, 0);
  const book = workbookFromTqbsMatrices(sheets);
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([["Petunjuk"]]), "PETUNJUK");
  assert.equal(parseTqbsWorkbook(book).counts.ERROR, 0);
  delete book.Sheets.STIMULUS;
  assert.throws(() => parseTqbsWorkbook(book), /Sheet wajib/);
});
for (const estimate of ["", "0", "181", "1.5", "1e2", "0x10", "-1"]) test(`estimasi invalid ${JSON.stringify(estimate)} ditolak tanpa default`, () => {
  const sheets = matrices(); sheets.SOAL[1][13] = estimate;
  assert.ok(parse(sheets).issues.some(issue => issue.field === "estimate_minutes"));
});
for (const estimate of ["1", "180"]) test(`estimasi batas ${estimate}`, () => {
  const sheets = matrices(); sheets.SOAL[1][13] = estimate;
  assert.equal(parse(sheets).counts.ERROR, 0);
});
const badCases = {
  "header hilang": s => s.SOAL[0][10] = "other",
  "header kunci hilang": s => s.RESPON_KUNCI[0][3] = "other",
  "PGK tanpa kunci": s => { s.SOAL[1][6] = "PGK_MA"; s.RESPON_KUNCI[1][3] = "TIDAK"; },
  "alias ambigu": s => { s.SOAL[0].push("theme"); s.SOAL[1].push("x"); },
  "mapel orphan": s => s.SOAL[1][1] = "missing",
  "stimulus orphan": s => s.SOAL[1][9] = "missing",
  "response orphan": s => s.RESPON_KUNCI[1][0] = "missing",
  "duplicate mapel": s => s.MATA_PELAJARAN.push([...s.MATA_PELAJARAN[1]]),
  "duplicate soal": s => s.SOAL.push([...s.SOAL[1]]),
  "duplicate stimulus": s => s.STIMULUS.push([...s.STIMULUS[1]]),
  "duplicate opsi": s => s.RESPON_KUNCI[2][1] = "A",
  "kunci ganda PG": s => s.RESPON_KUNCI[2][3] = "YA",
  "kunci kosong PG": s => s.RESPON_KUNCI[1][3] = "TIDAK",
  "boolean invalid": s => s.RESPON_KUNCI[1][3] = "maybe",
  "kelas salah jenjang": s => s.MATA_PELAJARAN[1][2] = "10",
  "hak stimulus invalid": s => s.STIMULUS[1][4] = "UNKNOWN",
  "hak soal kosong": s => s.SOAL[1][8] = "",
  "jenis invalid": s => s.SOAL[1][6] = "ESSAY",
  "struktur invalid": s => s.SOAL[1][5] = "UNKNOWN",
};
for (const [label, edit] of Object.entries(badCases)) test(`validasi batch: ${label}`, () => {
  const sheets = matrices(); edit(sheets);
  const result = parse(sheets);
  assert.ok(result.counts.ERROR > 0); assert.equal(result.counts.VALID, 0);
  assert.throws(() => buildTqbsPayload(result));
});
test("kategori malformed, duplicate nomor/kategori dan key di luar kategori ditolak", () => {
  for (const edit of [s => s.RESPON_KUNCI[1][4] = "UNKNOWN", s => s.RESPON_KUNCI.push([...s.RESPON_KUNCI[1]]), s => s.RESPON_KUNCI[1][3] = "BENAR/BENAR"]) {
    const sheets = matrices("PGK_KATEGORI"); edit(sheets); assert.ok(parse(sheets).counts.ERROR > 0);
  }
});
test("malformed workbook, header berbahaya/duplikat, bentuk sel dan batas ditolak", () => {
  assert.throws(() => parseTqbsWorkbook({}));
  assert.throws(() => parseTqbsWorkbook(readSpreadsheet(new Uint8Array([0, 255, 12]))));
  const proprietary = workbookFromTqbsMatrices(matrices());
  XLSX.utils.book_append_sheet(proprietary, XLSX.utils.aoa_to_sheet([["ID Soal"]]), "SD_Matematika");
  assert.throws(() => parseTqbsWorkbook(proprietary), /proprietary/);
  for (const header of ["__proto__", "constructor", "id_soal"]) {
    const sheets = matrices(); sheets.SOAL[0].push(header); assert.throws(() => parse(sheets), /Header/);
  }
  for (const edit of [s => s.SOAL[1][0] = {}, s => s.SOAL[1][0] = "x".repeat(50001), s => s.SOAL.push(Array(101).fill("")), s => s.EXTRA = [], s => s.SOAL = Array(10001).fill([])]) {
    const sheets = matrices(); edit(sheets); assert.throws(() => parse(sheets));
  }
});

for (const status of [401, 403, 500]) test(`guard import ${status} sebelum body dibaca (anon/nonaktif/error doubles)`, async () => {
  const { handler } = doubles({ denied: "bank_soal.import", status });
  const req = { headers: { get: () => assert.fail("headers/body tidak boleh dibaca") }, get body() { assert.fail("body dibaca"); } };
  assert.equal((await handler(req)).status, status);
});
for (const mode of ["draft", "publish"]) test(`adapter dependency double ${mode}: satu pemanggilan, metadata utuh; BUKAN live success`, async () => {
  let count = 0;
  const { handler, calls } = doubles({ backend: async input => {
    count++;
    assert.equal(input.payload.format, "TQBS_STANDARD");
    assert.equal(input.payload.sheets.SOAL[0].data.clue, "Hitung");
    assert.equal(input.confirmation, mode === "publish" ? "TERBITKAN SEMUA" : "");
    return success(input);
  } });
  assert.equal((await handler(request(body(matrices(), mode)))).status, 200);
  assert.equal(count, 1);
  assert.deepEqual(calls, mode === "publish" ? ["bank_soal.import", "bank_soal.view", "bank_soal.review", "bank_soal.moderate", "bank_soal.publish"] : ["bank_soal.import"]);
});
for (const denied of ["bank_soal.view", "bank_soal.review", "bank_soal.moderate", "bank_soal.publish"]) test(`publish fail closed tanpa ${denied}`, async () => {
  const { handler } = doubles({ denied, backend: () => assert.fail("mutasi") });
  assert.equal((await handler(request(body(matrices(), "publish")))).status, 403);
});
test("produksi valid draft/publish ditolak actionable 503 tanpa RPC rekaan", async () => {
  const { handler } = doubles();
  for (const mode of ["draft", "publish"]) {
    const response = await handler(request(body(matrices(), mode)));
    assert.equal(response.status, 503); assert.match((await response.json()).message, /engine.*metadata/);
  }
});
test("strict JSON/media/size/schema termasuk stream tanpa Content-Length", async () => {
  const { handler } = doubles({ backend: () => assert.fail("mutasi") });
  assert.equal((await handler(request("{"))).status, 400);
  assert.equal((await handler(request(body(), { "content-type": "text/plain" }))).status, 415);
  assert.equal((await handler(request(body(), { "content-length": String(TQBS_BODY_LIMIT + 1) }))).status, 413);
  const large = new Request("http://offline.invalid", { method: "POST", headers: { "content-type": "application/json" }, body: new ReadableStream({ start(c) { c.enqueue(new Uint8Array(TQBS_BODY_LIMIT + 1)); c.close(); } }), duplex: "half" });
  assert.equal((await handler(large)).status, 413);
  for (const edit of [b => b.extra = true, b => delete b.mode, b => b.mode = "auto", b => b.fileName = "../x.xlsx", b => b.rightsConfirmed = "yes", b => b.sheets.SOAL[1][0] = 42]) {
    const value = body(); edit(value); assert.equal((await handler(request(value))).status, 400);
  }
});
test("publish exige rights dan explicit confirmation; draft tidak pernah auto publish", async () => {
  const { handler } = doubles({ backend: () => assert.fail("mutasi") });
  for (const edit of [b => b.rightsConfirmed = false, b => b.confirmation = "ya", b => { b.mode = "draft"; }]) {
    const value = body(matrices(), "publish"); edit(value); assert.equal((await handler(request(value))).status, 400);
  }
});
test("server revalidasi sheets, tidak percaya preview/count, tidak mutate payload", async () => {
  const { handler } = doubles({ backend: () => assert.fail("mutasi") });
  const sheets = matrices(); sheets.SOAL[1][8] = "UNKNOWN";
  const before = JSON.stringify(sheets);
  assert.equal((await handler(request(body(sheets)))).status, 422);
  assert.equal(JSON.stringify(sheets), before);
});
test("respons parsial, status salah, error dan timeout ambigu tidak retry", async () => {
  for (const backend of [() => null, input => ({ ...success(input), questions_imported: 0 }), input => ({ ...success(input), publication_status: "PUBLISHED" }), input => ({ ...success(input), questions_failed: 1 }), () => { throw new Error("unknown"); }]) {
    let count = 0;
    const { handler } = doubles({ backend: input => { count++; return backend(input); } });
    assert.ok((await handler(request())).status >= 500); assert.equal(count, 1);
  }
});
test("identity berubah pada publish dan exception guard fail closed", async () => {
  const handler = createTqbsPost({ requireAdminPermission: async (_req, permission) => ({ allowed: true, user: { id: permission === "bank_soal.import" ? "a" : "b" } }), backend: () => assert.fail("mutasi") });
  assert.equal((await handler(request(body(matrices(), "publish")))).status, 403);
  const failed = createTqbsPost({ requireAdminPermission: async () => { throw new Error("denied"); }, backend: () => assert.fail("mutasi") });
  assert.equal((await failed(request())).status, 500);
});
test("timeout dependency double dipanggil sekali tanpa klaim rollback aktual", async () => {
  let count = 0;
  const { handler } = doubles({ backend: () => { count++; throw new DOMException("timeout", "TimeoutError"); } });
  assert.equal((await handler(request())).status, 504);
  assert.equal(count, 1);
});
test("wiring produksi tidak menyuplai backend; namespace legacy dan doc/AI tetap ada", () => {
  const route = readFileSync(new URL("../src/app/api/import/tqbs/route.js", import.meta.url), "utf8");
  assert.match(route, /createTqbsPost\(\{ requireAdminPermission \}\)/);
  const page = readFileSync(new URL("../src/app/admin/import/page.js", import.meta.url), "utf8");
  for (const expected of ["TRYON_V8_1", "save_ai_question_draft_batch", "/api/import/extract", "/api/import/structure", "TqbsPreview"]) assert.ok(page.includes(expected));
});
