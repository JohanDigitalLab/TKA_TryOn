import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { pathToFileURL } from "node:url";
import test from "node:test";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const scriptPath = "docs/database/maintenance-flag-questions-few-options.sql";

test("skrip flag few-options: transaksional, fail closed, status valid DB", async () => {
  const sql = await read(scriptPath);
  assert.match(sql, /^BEGIN;$/m);
  assert.match(sql, /^COMMIT;$/m);
  // Ejaan baku status setelah migration-rename-needs-revision.sql: REVISION_NEEDED.
  assert.match(sql, /SET question_status\s*=\s*'REVISION_NEEDED'/);
  assert.match(sql, /source_reference\s*=\s*'Pilihan jawaban < 4'/);
  assert.doesNotMatch(sql, /SET question_status\s*=\s*'NEEDS_REVISION'/);
  assert.match(sql, /migration-rename-needs-revision\.sql/);
  // Kriteria < 4 untuk opsi (PG_TUNGGAL/PGK_MA) dan kategori (PGK_KATEGORI) pada versi terbaru.
  assert.match(sql, /DISTINCT ON \(v\.question_id\)[\s\S]*version_number DESC/);
  assert.match(sql, /question_type IN \('PG_TUNGGAL', 'PGK_MA'\) AND option_count < 4/);
  assert.match(sql, /question_type = 'PGK_KATEGORI' AND category_count < 4/);
  // Arsip dilewati; perubahan idempoten (skip baris yang sudah tepat).
  assert.match(sql, /q\.question_status IS DISTINCT FROM 'ARCHIVED'/);
  assert.match(sql, /q\.question_status IS DISTINCT FROM 'REVISION_NEEDED'\s+OR q\.source_reference IS DISTINCT FROM 'Pilihan jawaban < 4'/);
  // Guard beku diblokir dengan whitelist trigger (termasuk trigger timestamp apa pun,
  // mis. trg_questions_updated_at) + restorasi persis + verifikasi fail-closed.
  assert.match(sql, /RAISE EXCEPTION 'Trigger UPDATE tidak dikenal/);
  assert.match(sql, /t\.tgname LIKE '%updated_at%'|f ILIKE '%set_updated_at%'/);
  assert.match(sql, /ALTER TABLE public\.questions DISABLE TRIGGER %I/);
  assert.match(sql, /RAISE EXCEPTION 'Restorasi trigger a02_freeze_shared gagal'/);
  assert.match(sql, /RAISE EXCEPTION '% soal temuan tidak ter-update dengan benar'/);
  // Tidak mengubah struktur: tanpa ALTER TABLE/DROP objek, hanya DISABLE/ENABLE trigger.
  assert.doesNotMatch(sql, /^\s*(ALTER TABLE [^\n]*ADD|DROP TABLE|DROP TRIGGER|CREATE TABLE|ALTER COLUMN)/im);
});

const cached = "C:/Users/Yoga 7/AppData/Local/npm-cache/_npx/5451a941ffe99421/node_modules/@electric-sql/pglite/dist/index.js";
const modulePath = process.env.FLAG_FEW_OPTIONS_PGLITE_MODULE || (existsSync(cached) ? cached : undefined);

test(
  "disposable PostgreSQL: skrip menandai soal <4 opsi/kategori, melewati arsip, memulihkan trigger",
  { skip: !modulePath },
  async (t) => {
    const { PGlite } = await import(pathToFileURL(modulePath).href);
    const db = new PGlite();
    t.after(() => db.close());

    await db.exec(`
      CREATE SCHEMA private;
      CREATE TABLE public.questions(
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), question_code text,
        question_type text CHECK (question_type IN ('PG_TUNGGAL','PGK_MA','PGK_KATEGORI')),
        question_status text NOT NULL DEFAULT 'DRAFT'
          CHECK (question_status IN ('DRAFT','PENDING_REVIEW','REVISION_NEEDED','APPROVED','PUBLISHED','ARCHIVED')),
        source_reference text, updated_at timestamptz NOT NULL DEFAULT now());
      CREATE TABLE public.question_versions(
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), question_id uuid,
        version_number integer NOT NULL, version_status text NOT NULL DEFAULT 'DRAFT');
      CREATE TABLE public.question_options(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), question_version_id uuid);
      CREATE TABLE public.question_category_items(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), question_version_id uuid, item_number integer);
      CREATE TABLE public.exam_attempt_questions(question_version_id uuid);
      CREATE TABLE public.school_assignment_questions(question_version_id uuid);
      -- Guard beku disederhanakan: menolak ubah source_reference pada soal berversi PUBLISHED,
      -- meniru alasan skrip harus men-disable lalu memulihkan a02_freeze_shared.
      CREATE FUNCTION private.a02_freeze_shared() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        IF EXISTS(SELECT 1 FROM public.question_versions v WHERE v.question_id=OLD.id AND v.version_status='PUBLISHED')
           AND NEW.source_reference IS DISTINCT FROM OLD.source_reference THEN
          RAISE EXCEPTION 'A02_SHARED_METADATA_FROZEN';
        END IF;
        RETURN NEW;
      END $$;
      CREATE TRIGGER a02_freeze_shared BEFORE UPDATE OR DELETE ON public.questions
        FOR EACH ROW EXECUTE FUNCTION private.a02_freeze_shared();
      -- Nama trigger timestamp mengikuti database live (trg_questions_updated_at) untuk
      -- membuktikan whitelist pola '%updated_at%' diterima.
      CREATE FUNCTION public.set_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN NEW.updated_at := now(); RETURN NEW; END $$;
      CREATE TRIGGER trg_questions_updated_at BEFORE UPDATE ON public.questions
        FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
    `);

    const ids = {};
    const addQuestion = async (code, type, status) => {
      const row = (await db.query(
        "INSERT INTO public.questions(question_code, question_type, question_status, source_reference) VALUES ($1,$2,$3,'sumber-lama') RETURNING id",
        [code, type, status],
      )).rows[0];
      ids[code] = row.id;
      return row.id;
    };
    const addVersion = async (questionId, versionStatus, options = 0, categories = 0) => {
      const version = (await db.query(
        "INSERT INTO public.question_versions(question_id, version_number, version_status) VALUES ($1, 1, $2) RETURNING id",
        [questionId, versionStatus],
      )).rows[0].id;
      for (let i = 0; i < options; i += 1) {
        await db.query("INSERT INTO public.question_options(question_version_id) VALUES ($1)", [version]);
      }
      for (let i = 0; i < categories; i += 1) {
        await db.query("INSERT INTO public.question_category_items(question_version_id, item_number) VALUES ($1, $2)", [version, i + 1]);
      }
      return version;
    };

    // q1: PUBLISHED dengan guard beku aktif, hanya 3 opsi -> harus tetap ter-update (trigger diblokir).
    const q1 = await addQuestion("q1", "PG_TUNGGAL", "PUBLISHED");
    await addVersion(q1, "PUBLISHED", 3, 0);
    // q2: PGK_KATEGORI 2 kategori pada versi DRAFT -> temuan.
    const q2 = await addQuestion("q2", "PGK_KATEGORI", "PENDING_REVIEW");
    await addVersion(q2, "DRAFT", 0, 2);
    // q3/q4: memenuhi batas 4 -> tidak tersentuh.
    const q3 = await addQuestion("q3", "PGK_MA", "APPROVED");
    await addVersion(q3, "APPROVED", 4, 0);
    const q4 = await addQuestion("q4", "PGK_KATEGORI", "APPROVED");
    await addVersion(q4, "APPROVED", 0, 4);
    // q5: ARCHIVED dengan 2 opsi -> dilewati (guard arsip + kebijakan skip).
    const q5 = await addQuestion("q5", "PG_TUNGGAL", "ARCHIVED");
    await addVersion(q5, "DRAFT", 2, 0);
    // q6: tanpa versi -> opsi/kategori 0 -> temuan.
    const q6 = await addQuestion("q6", "PGK_MA", "DRAFT");
    // q7: sudah REVISION_NEEDED + sumber tepat -> temuan tapi tidak berubah (idempoten).
    const q7 = await addQuestion("q7", "PGK_MA", "REVISION_NEEDED");
    await db.query("UPDATE public.questions SET source_reference='Pilihan jawaban < 4' WHERE id=$1", [q7]);

    const script = await read(scriptPath);
    await db.exec(script);

    const state = async (id) => (await db.query(
      "SELECT question_status, source_reference FROM public.questions WHERE id=$1", [id],
    )).rows[0];

    for (const id of [q1, q2, q6]) {
      assert.deepEqual(await state(id), { question_status: "REVISION_NEEDED", source_reference: "Pilihan jawaban < 4" });
    }
    // q7 tidak diubah dua kali; cek tetap konsisten.
    assert.deepEqual(await state(q7), { question_status: "REVISION_NEEDED", source_reference: "Pilihan jawaban < 4" });
    for (const id of [q3, q4]) {
      assert.equal((await state(id)).source_reference, "sumber-lama", "soal >=4 tidak tersentuh");
    }
    assert.deepEqual(await state(q5), { question_status: "ARCHIVED", source_reference: "sumber-lama" });

    // Trigger dikembalikan persis: ENABLE biasa ('O'), guard beku aktif kembali.
    const trig = await db.query(
      "SELECT tgname, tgenabled FROM pg_trigger WHERE NOT tgisinternal AND tgrelid='public.questions'::regclass ORDER BY tgname",
    );
    assert.deepEqual(trig.rows, [
      { tgname: "a02_freeze_shared", tgenabled: "O" },
      { tgname: "trg_questions_updated_at", tgenabled: "O" },
    ]);
    // q1 punya versi PUBLISHED -> guard beku (stub) menolak ubah sumber setelah dipulihkan.
    await assert.rejects(
      () => db.query("UPDATE public.questions SET source_reference='x' WHERE id=$1", [q1]),
      /A02_SHARED_METADATA_FROZEN/,
      "guard beku harus aktif lagi setelah skrip",
    );

    // Jalankan ulang: idempoten, tidak ada error, state tetap.
    await db.exec(script);
    assert.deepEqual(await state(q1), { question_status: "REVISION_NEEDED", source_reference: "Pilihan jawaban < 4" });
    assert.deepEqual(await state(q5), { question_status: "ARCHIVED", source_reference: "sumber-lama" });
  },
);
