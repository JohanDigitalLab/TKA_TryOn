import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const sql = read("docs/database/migration-rename-correct-anwers.sql");
const v2draft = read("docs/database/migration-competency-rpc-and-results-v2.sql");

// Body fungsi: tiap segmen setelah "CREATE OR REPLACE FUNCTION" sampai penutup dollar-quote-nya.
function functionBodies(text) {
  const segments = text.split("CREATE OR REPLACE FUNCTION").slice(1);
  return segments.map((segment) => {
    const name = segment.slice(0, segment.indexOf("(")).trim();
    const tag = segment.match(/AS (\$[a-z_]*\$)/)[1];
    const end = segment.indexOf(`${tag};`);
    assert.ok(end > 0, `penutup body tidak ditemukan untuk ${name}`);
    return { name, body: segment.slice(0, end) };
  });
}

test("rename migration: lima fungsi terdampak didefinisikan ulang tanpa correct_anwers", () => {
  const bodies = functionBodies(sql);
  assert.deepEqual(
    bodies.map((fn) => fn.name).sort(),
    [
      "private.generate_student_competency",
      "public.get_student_competency",
      "public.get_student_results",
      "public.get_student_results_v2",
      "public.recalc_student_competency",
    ].sort(),
  );
  for (const { name, body } of bodies) {
    assert.ok(!body.includes("correct_anwers"), `${name} masih merujuk kolom typo`);
    assert.match(body, /SECURITY DEFINER/);
    assert.match(body, /SET search_path = pg_catalog/);
  }
  // Signature final v2 tetap (uuid, text, integer) dengan p_limit default 5.
  const v2 = bodies.find((fn) => fn.name === "public.get_student_results_v2").body;
  assert.match(v2, /p_limit integer DEFAULT 5/);
});

test("rename migration: rename kolom idempoten lewat DO guard", () => {
  assert.match(
    sql,
    /IF EXISTS \([\s\S]*?column_name = 'correct_anwers'[\s\S]*?\) THEN\s+EXECUTE 'ALTER TABLE public\.student_competency RENAME COLUMN correct_anwers TO correct_answers'/,
  );
  // Rename memakai EXECUTE di dalam DO, bukan ALTER langsung di luar guard.
  const alters = (sql.match(/^\s*ALTER\s.*$/gm) || []).map((line) => line.trim());
  assert.deepEqual(alters, ["ALTER FUNCTION private.generate_student_competency(uuid, text) OWNER TO postgres;"]);
  assert.match(sql, /COMMENT ON COLUMN public\.student_competency\.correct_answers IS/);
});

test("rename migration: transaksional, ACL di-assert ulang, fail-closed sebelum NOTIFY/COMMIT", () => {
  assert.match(sql, /^BEGIN;$/m);
  assert.match(sql, /^COMMIT;$/m);
  assert.match(sql, /NOTIFY pgrst, 'reload schema';/);
  for (const name of [
    "public.recalc_student_competency(uuid, uuid)",
    "public.get_student_results(uuid)",
    "public.get_student_competency(uuid, text)",
    "public.get_student_results_v2(uuid, text, integer)",
  ]) {
    const pattern = name.replace(/[()]/g, "\\$&");
    assert.match(sql, new RegExp(`REVOKE ALL ON FUNCTION ${pattern} FROM PUBLIC, anon;`));
    assert.match(sql, new RegExp(`GRANT EXECUTE ON FUNCTION ${pattern} TO authenticated;`));
  }
  assert.match(
    sql,
    /REVOKE ALL ON FUNCTION private\.generate_student_competency\(uuid, text\) FROM PUBLIC, anon, authenticated, service_role;/,
  );
  // Verifikasi fail-closed (kolom lama hilang, kolom baru ada, tidak ada fungsi merujuk correct_anwers)
  // harus berada sebelum NOTIFY dan COMMIT terakhir.
  const verify = sql.indexOf("$verify$;");
  assert.ok(verify >= 0, "blok verifikasi fail-closed wajib ada");
  assert.ok(verify < sql.lastIndexOf("NOTIFY pgrst"));
  assert.ok(verify < sql.lastIndexOf("COMMIT;"));
  assert.match(sql, /RAISE EXCEPTION 'Rename gagal: kolom correct_anwers masih ada\.'/);
  assert.match(sql, /p\.prosrc LIKE '%correct_anwers%'/);
  // Tidak ada perubahan grant level tabel, tidak ada DROP objek selain overload draft v2.
  assert.doesNotMatch(sql, /^\s*GRANT[^;]*ON TABLE/m);
  assert.doesNotMatch(sql, /^\s*REVOKE[^;]*ON TABLE/m);
  const drops = (sql.match(/^[ \t]*DROP\s.*$/gm) || []).map((line) => line.trim());
  assert.deepEqual(drops, ["DROP FUNCTION IF EXISTS public.get_student_results_v2(uuid, text);"]);
});

test("draft v2 memakai ejaan kolom baru dengan catatan urutan rename", () => {
  // Draft v2 kini memakai correct_answers; database lama yang memakai draft versi sebelumnya
  // tetap harus menjalankan migration rename (kolom + definisi ulang fungsi).
  assert.equal((v2draft.match(/sc\.correct_anwers/g) || []).length, 0);
  assert.match(v2draft, /'correct_answers', sc\.correct_answers,/);
  assert.match(v2draft, /migration-rename-correct-anwers\.sql/);
});

test("klien/UI tidak lagi membaca correct_anwers", () => {
  for (const path of [
    "src/lib/student/deepening.mjs",
    "src/components/student/deepening-topics.js",
    "src/lib/m/student-data.mjs",
  ]) {
    assert.ok(!read(path).includes("correct_anwers"), `${path} masih menyebut correct_anwers`);
  }
});
