import { createHash } from "node:crypto";
import * as XLSX from "xlsx";

const MAX_WORKBOOK_BYTES = 10 * 1024 * 1024;
const MAX_SHEETS = 50;
const MAX_ROWS = 10_000;
const MAX_COLUMNS = 100;
const MAX_CELLS = 250_000;

/**
 * Read-only, loss-minimizing archive reader for the original Wyogap workbooks.
 *
 * This module deliberately does NOT map fields into the operational question
 * schema and does NOT connect to Supabase. It preserves every worksheet as a
 * positional matrix so unknown sheets/columns and duplicate headers are not
 * silently discarded.
 */
export function parseWyogapWorkbook(buffer, { sourceFileName = "unknown.xlsx" } = {}) {
  if (!buffer || !buffer.byteLength || buffer.byteLength > MAX_WORKBOOK_BYTES) {
    throw new Error("Workbook harus berisi data dan berukuran maksimal 10 MB.");
  }

  const workbook = XLSX.read(buffer, {
    type: "array",
    raw: true,
    cellDates: true,
    cellFormula: true,
    cellNF: true,
    bookVBA: false,
  });

  if (!workbook.SheetNames.length) {
    throw new Error("Workbook tidak memiliki sheet.");
  }
  if (workbook.SheetNames.length > MAX_SHEETS) {
    throw new Error(`Workbook maksimal memiliki ${MAX_SHEETS} sheet.`);
  }

  let totalCells = 0;
  const sheets = workbook.SheetNames.map((name, sheetIndex) => {
    const sheet = workbook.Sheets[name];
    const ref = sheet?.["!ref"];
    if (!ref) {
      return {
        name,
        sheetIndex,
        range: null,
        headers: [],
        rows: [],
        merges: (sheet?.["!merges"] || []).map((merge) => ({ ...merge })),
      };
    }

    const range = XLSX.utils.decode_range(ref);
    const rowCount = range.e.r - range.s.r + 1;
    const columnCount = range.e.c - range.s.c + 1;
    if (rowCount > MAX_ROWS || columnCount > MAX_COLUMNS) {
      throw new Error(`Sheet ${name} melampaui batas ${MAX_ROWS} baris atau ${MAX_COLUMNS} kolom.`);
    }

    totalCells += rowCount * columnCount;
    if (totalCells > MAX_CELLS) {
      throw new Error(`Workbook melampaui batas ${MAX_CELLS} sel.`);
    }

    const matrix = XLSX.utils.sheet_to_json(sheet, {
      header: 1,
      raw: true,
      defval: null,
      blankrows: true,
    });

    const headers = (matrix[0] || []).map((value) => value ?? null);
    const rows = matrix.slice(1).map((values, index) => ({
      sourceRowNumber: index + 2,
      values,
    }));

    // Keep formula/value/type details separately so formulas are not reduced
    // to display strings by the row matrix.
    const cells = [];
    for (let r = range.s.r; r <= range.e.r; r += 1) {
      for (let c = range.s.c; c <= range.e.c; c += 1) {
        const address = XLSX.utils.encode_cell({ r, c });
        const cell = sheet[address];
        if (!cell) continue;
        cells.push({
          address,
          type: cell.t ?? null,
          value: cell.v ?? null,
          formula: cell.f ?? null,
          numberFormat: cell.z ?? null,
        });
      }
    }

    return {
      name,
      sheetIndex,
      range: ref,
      headers,
      rows,
      cells,
      merges: (sheet["!merges"] || []).map((merge) => ({ ...merge })),
    };
  });

  return {
    archiveFormat: "WYOGAP_WORKBOOK_ARCHIVE_V1",
    source: {
      fileName: String(sourceFileName),
      byteLength: buffer.byteLength,
      sha256: createHash("sha256").update(Buffer.from(buffer)).digest("hex"),
    },
    workbook: {
      sheetNames: [...workbook.SheetNames],
      sheetCount: sheets.length,
      totalCells,
    },
    sheets,
  };
}
