import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import test from "node:test";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const migrationPath = "docs/database/migration-rename-needs-revision.sql";

const EXPECTED_FUNCTIONS = [
  "public.admin_question_bank",
  "private.a02_freeze",
  "private.a02_freeze_shared",
  "public.a02_classify",
  "public.a02_editorial",
  "public.a02_stimulus_review",
  "public.a02_question_metadata",
  "public.review_question_version",
  "private.save_v81_import_batch",
  // Whitelist status impor diperluas agar hasil ekspor bisa diimpor kembali.
  "public.admin_bank_import",
];

test("migration rename: transaksional, fail closed, sepuluh fungsi didefinisikan ulang", async () => {
  const sql = await read(migrationPath);
  assert.match(sql, /^BEGIN;$/m);
  assert.match(sql, /^COMMIT;$/m);
  assert.match(sql, /NOTIFY pgrst, 'reload schema';/);
  // plpgsql tidak memvalidasi body (termasuk %ROWTYPE ke tabel a02_* yang bisa sudah di-drop).
  assert.match(sql, /SET LOCAL check_function_bodies = off;/);
  // Enam fungsi A02 dibungkus guard berbasis NAMA, bukan CREATE langsung.
  for (const [schema, proname] of [
    ["private", "a02_freeze"],
    ["private", "a02_freeze_shared"],
    ["public", "a02_classify"],
    ["public", "a02_editorial"],
    ["public", "a02_stimulus_review"],
    ["public", "a02_question_metadata"],
  ]) {
    assert.match(
      sql,
      new RegExp(`n\\.nspname = '${schema}' AND p\\.proname = '${proname}'\\) THEN\\s+EXECUTE \\$fn\\$`),
      `guard nama hilang untuk ${schema}.${proname}`,
    );
  }
  // Enam body A02 dibungkus EXECUTE di dalam DO guard.
  assert.equal((sql.match(/EXECUTE \$fn\$/g) || []).length, 6);
  // Drop constraint lama ditemukan dinamis (nama bisa bervariasi antar deployment).
  assert.match(sql, /pg_catalog\.pg_constraint[\s\S]*?contype = 'c'[\s\S]*?LIKE '%NEEDS_REVISION%'/);
  assert.match(sql, /EXECUTE format\('ALTER TABLE %s DROP CONSTRAINT %I', r\.rel, r\.conname\)/);
  // Backfill kedua tabel + constraint kanonik baru.
  assert.match(sql, /UPDATE public\.questions\s+SET question_status = 'REVISION_NEEDED'\s+WHERE question_status = 'NEEDS_REVISION'/);
  assert.match(sql, /UPDATE public\.question_versions\s+SET version_status = 'REVISION_NEEDED'\s+WHERE version_status = 'NEEDS_REVISION'/);
  assert.match(sql, /ADD CONSTRAINT questions_question_status_check\s+CHECK \(question_status IN \('DRAFT','PENDING_REVIEW','REVISION_NEEDED','APPROVED','PUBLISHED','ARCHIVED'\)\)/);
  assert.match(sql, /ADD CONSTRAINT question_versions_version_status_check\s+CHECK \(version_status IN \('DRAFT','PENDING_REVIEW','REVISION_NEEDED','APPROVED','PUBLISHED','SUPERSEDED'\)\)/);
  // Persis sepuluh fungsi target, tanpa objek lain.
  const created = [...sql.matchAll(/CREATE OR REPLACE FUNCTION ([\w.]+)\(/g)].map((m) => m[1]);
  assert.deepEqual(created.slice().sort(), EXPECTED_FUNCTIONS.slice().sort());
  assert.equal((sql.match(/CREATE OR REPLACE FUNCTION/g) || []).length, 10);
  // Whitelist status impor harus menerima ejaan baku.
  assert.match(sql, /IF v_status NOT IN \('DRAFT', 'PENDING_REVIEW', 'REVISION_NEEDED', 'APPROVED', 'PUBLISHED'\) THEN/);
  assert.doesNotMatch(sql, /^\s*DROP TABLE/m);
  assert.doesNotMatch(sql, /^\s*DROP TRIGGER/m);
  assert.doesNotMatch(sql, /^\s*GRANT|^\s*REVOKE/m);
  // Tidak boleh ada satu pun body fungsi yang masih memuat ejaan lama.
  for (const name of EXPECTED_FUNCTIONS) {
    const start = sql.indexOf(`CREATE OR REPLACE FUNCTION ${name}(`);
    const tag = sql.slice(start).match(/AS (\$[A-Za-z0-9_]*\$)/)[1];
    const body = sql.slice(start, sql.indexOf(`${tag};`, start));
    assert.ok(!body.includes("NEEDS_REVISION"), `${name} masih memakai ejaan lama`);
    assert.match(body, /SECURITY DEFINER/);
    assert.match(body, /SET search_path=pg_catalog|SET search_path = pg_catalog/);
  }
  // Verifikasi fail-closed sebelum NOTIFY/COMMIT terakhir.
  const verify = sql.indexOf("$verify$;");
  assert.ok(verify >= 0, "blok verifikasi wajib ada");
  assert.ok(verify < sql.lastIndexOf("NOTIFY pgrst"));
  assert.ok(verify < sql.lastIndexOf("COMMIT;"));
  assert.match(sql, /p\.prosrc LIKE '%NEEDS_REVISION%'/);
  assert.match(sql, /RAISE EXCEPTION 'Fungsi masih merujuk NEEDS_REVISION: %'/);
});

test("klien bank soal memakai REVISION_NEEDED (ejaan baku baru)", async () => {
  const bank = await read("src/lib/admin/question-bank.mjs");
  assert.match(bank, /export const BANK_STATUSES = \['DRAFT', 'PENDING_REVIEW', 'REVISION_NEEDED', 'APPROVED', 'PUBLISHED'\]/);
  assert.match(bank, /REVISION_NEEDED:'Perlu Revisi'/);
  assert.doesNotMatch(bank, /NEEDS_REVISION/);
  const workspace = await read("src/components/admin/questions-workspace.js");
  assert.doesNotMatch(workspace, /NEEDS_REVISION/);
  assert.match(workspace, /value === "REVISION_NEEDED"/);
  assert.match(workspace, /<option value="REVISION_NEEDED">Perlu Revisi<\/option>/);
  assert.match(workspace, /\["DRAFT", "PENDING_REVIEW", "REVISION_NEEDED"\]/);
  const importPage = await read("src/app/admin/import/page.js");
  assert.doesNotMatch(importPage, /NEEDS_REVISION/);
});

const cached = "C:/Users/Yoga 7/AppData/Local/npm-cache/_npx/5451a941ffe99421/node_modules/@electric-sql/pglite/dist/index.js";
const modulePath = process.env.RENAME_STATUS_PGLITE_MODULE || (existsSync(cached) ? cached : undefined);

test(
  "disposable PostgreSQL: constraint baru, backfill data, fungsi bersih, idempoten",
  { skip: !modulePath },
  async (t) => {
    const { PGlite } = await import(pathToFileURL(modulePath).href);
    const db = new PGlite();
    t.after(() => db.close());

    await db.exec(`
      CREATE SCHEMA private;
      CREATE TABLE public.questions(
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), question_code text,
        question_type text NOT NULL DEFAULT 'PG_TUNGGAL',
        question_status text NOT NULL DEFAULT 'DRAFT'
          CONSTRAINT questions_question_status_check
          CHECK (question_status IN ('DRAFT','PENDING_REVIEW','NEEDS_REVISION','APPROVED','PUBLISHED','ARCHIVED')),
        source_reference text, updated_at timestamptz NOT NULL DEFAULT now());
      CREATE TABLE public.question_versions(
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), question_id uuid,
        version_number integer NOT NULL DEFAULT 1,
        version_status text NOT NULL DEFAULT 'DRAFT'
          CONSTRAINT question_versions_version_status_check
          CHECK (version_status IN ('DRAFT','PENDING_REVIEW','NEEDS_REVISION','APPROVED','PUBLISHED','SUPERSEDED')));
      CREATE TABLE public.question_options(question_version_id uuid);
      CREATE TABLE public.question_category_items(question_version_id uuid);
      CREATE TABLE public.question_stimuli(id uuid PRIMARY KEY);
      CREATE TABLE public.exam_attempt_questions(question_version_id uuid, question_id uuid);
      CREATE TABLE public.school_assignment_questions(question_version_id uuid);
      -- Regresi bug live: fungsi A02 masih ada padahal tabel a02_* sudah di-drop.
      -- Tanpa SET check_function_bodies=off, CREATE OR REPLACE gagal 42P01 saat kompilasi body.
      CREATE FUNCTION public.a02_classify(p_version_id uuid, p_expected_revision integer,
        p_taxonomy_id uuid, p_topic_id uuid, p_node_ids uuid[])
        RETURNS jsonb LANGUAGE plpgsql AS $body$
        BEGIN SELECT count(*) FROM public.a02_taxonomy_versions WHERE version_status='NEEDS_REVISION'; RETURN '{}'::jsonb; END
      $body$;
      CREATE FUNCTION private.a02_freeze() RETURNS trigger LANGUAGE plpgsql AS $body$
        BEGIN IF OLD.version_status='NEEDS_REVISION' THEN RETURN NEW; END IF; RETURN NEW; END
      $body$;
      -- public.a02_question_metadata sengaja TIDAK ada: guard tidak boleh menghidupkannya.
      INSERT INTO public.questions(question_code, question_status) VALUES
        ('q-old', 'NEEDS_REVISION'), ('q-keep', 'PUBLISHED');
      INSERT INTO public.question_versions(question_id, version_status)
        SELECT id, 'NEEDS_REVISION' FROM public.questions WHERE question_code = 'q-old';
    `);

    // Fixture hanya membuat tabel inti; di database live seluruh relasi yang direferensikan
    // body plpgsql ada, jadi pemeriksaan body saat CREATE dimatikan khusus tes ini.
    await db.exec("SET check_function_bodies = off;");
    const migration = await read(migrationPath);
    await db.exec(migration);

    const status = (await db.query("SELECT question_status FROM public.questions WHERE question_code='q-old'")).rows[0].question_status;
    assert.equal(status, "REVISION_NEEDED", "baris lama ter-backfill");
    const vstatus = (await db.query("SELECT version_status FROM public.question_versions LIMIT 1")).rows[0].version_status;
    assert.equal(vstatus, "REVISION_NEEDED");

    // Constraint baru: ejaan baku diterima, ejaan lama ditolak.
    await db.query("INSERT INTO public.questions(question_code, question_status) VALUES ('q-new', 'REVISION_NEEDED')");
    await assert.rejects(
      () => db.query("INSERT INTO public.questions(question_code, question_status) VALUES ('q-bad', 'NEEDS_REVISION')"),
      /violates check constraint "questions_question_status_check"/,
    );
    await assert.rejects(
      () => db.query("INSERT INTO public.question_versions(question_id, version_status) VALUES (gen_random_uuid(), 'NEEDS_REVISION')"),
      /violates check constraint "question_versions_version_status_check"/,
    );

    // Tidak ada lagi fungsi public/private yang menyimpan ejaan lama.
    const stale = await db.query(`
      SELECT n.nspname || '.' || p.proname AS fn FROM pg_proc p
      JOIN pg_namespace n ON n.oid = p.pronamespace
      WHERE n.nspname IN ('public','private') AND p.prosrc LIKE '%NEEDS_REVISION%'`);
    assert.deepEqual(stale.rows, [], "semua fungsi target harus sudah memakai ejaan baru");

    // Guard berbasis nama: fungsi A02 yang masih ada diganti dengan body kanonik baru
    // (meski tabel yang direferensikan tidak ada), fungsi yang sudah di-drop tidak dihidupkan.
    const classified = (await db.query(`
      SELECT prosrc FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
      WHERE n.nspname='public' AND p.proname='a02_classify'`)).rows;
    assert.equal(classified.length, 1);
    assert.ok(classified[0].prosrc.includes("REVISION_NEEDED"), "a02_classify ikut dibakukan");
    assert.ok(classified[0].prosrc.includes("a02_taxonomy_versions"), "body kanonik menggantikan stub");
    const revived = (await db.query(`
      SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
      WHERE n.nspname='public' AND p.proname='a02_question_metadata'`)).rows;
    assert.deepEqual(revived, [], "fungsi A02 yang sudah di-drop tidak dihidupkan kembali");
    const frozen = (await db.query(`
      SELECT prosrc FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
      WHERE n.nspname='private' AND p.proname='a02_freeze'`)).rows;
    assert.ok(frozen[0].prosrc.includes("REVISION_NEEDED"));

    // Constraint terverifikasi aktif (convalidated) dan bernama kanonik.
    const cons = await db.query(`
      SELECT conname, convalidated, pg_get_constraintdef(oid) AS def FROM pg_constraint
      WHERE conname IN ('questions_question_status_check','question_versions_version_status_check')`);
    assert.equal(cons.rows.length, 2);
    for (const row of cons.rows) {
      assert.equal(row.convalidated, true);
      assert.ok(row.def.includes("REVISION_NEEDED"));
      assert.ok(!row.def.includes("NEEDS_REVISION"));
    }

    // Idempoten: dijalankan ulang tetap lolos (drop-if-exists + replace + verify).
    await db.exec(migration);
    const again = (await db.query("SELECT question_status FROM public.questions WHERE question_code='q-old'")).rows[0].question_status;
    assert.equal(again, "REVISION_NEEDED");
  },
);
