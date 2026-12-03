import test from "node:test";
import assert from "node:assert/strict";
import * as XLSX from "xlsx";
import { parseWyogapWorkbook } from "../src/lib/import/wyogap-archive.js";

function workbookBuffer() {
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.aoa_to_sheet([
      ["question_code", "theme", "theme"],
      ["WG-001", "Bilangan", "metadata duplikat header tetap tersimpan"],
      ["WG-002", null, "baris kedua"],
    ]),
    "SOAL"
  );
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.aoa_to_sheet([
      ["audit_id", "decision", "reason"],
      [1, "KEEP", "alasan audit"],
    ]),
    "SEMANTIK"
  );
  return XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
}

test("arsip mempertahankan semua sheet, header ganda, urutan dan nilai sel", () => {
  const archive = parseWyogapWorkbook(workbookBuffer(), {
    sourceFileName: "wyogap-test.xlsx",
  });

  assert.equal(archive.archiveFormat, "WYOGAP_WORKBOOK_ARCHIVE_V1");
  assert.deepEqual(archive.workbook.sheetNames, ["SOAL", "SEMANTIK"]);
  assert.deepEqual(archive.sheets[0].headers, ["question_code", "theme", "theme"]);
  assert.equal(archive.sheets[0].rows[0].sourceRowNumber, 2);
  assert.equal(archive.sheets[0].rows[0].values[2], "metadata duplikat header tetap tersimpan");
  assert.equal(archive.sheets[1].rows[0].values[2], "alasan audit");
  assert.match(archive.source.sha256, /^[a-f0-9]{64}$/);
  assert.equal(archive.source.fileName, "wyogap-test.xlsx");
});

test("arsip menolak workbook kosong dan file di atas batas", () => {
  assert.throws(() => parseWyogapWorkbook(null), /maksimal 10 MB/i);
  assert.throws(() => parseWyogapWorkbook(Buffer.alloc(10 * 1024 * 1024 + 1)), /maksimal 10 MB/i);
});
