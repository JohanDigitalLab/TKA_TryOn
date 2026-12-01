import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

// Actual migration executed in isolated PostgreSQL; existing dependencies are contract doubles.
// Full live workflow eligibility remains a required staging test, not a production mutation.
test("RPC TQBS lokal: default, audit, penolakan izin dan rollback publikasi kedua", async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      CREATE ROLE anon; CREATE ROLE authenticated;
      CREATE SCHEMA auth; CREATE SCHEMA private;
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT '00000000-0000-0000-0000-000000000001'::uuid $$;
      CREATE FUNCTION private.has_admin_permission(p text) RETURNS boolean LANGUAGE sql AS $$
        SELECT p IS DISTINCT FROM current_setting('test.denied',true) $$;
      CREATE TABLE public.question_import_batches(id uuid PRIMARY KEY, notes text);
      CREATE TABLE public.questions(id uuid PRIMARY KEY, import_batch_id uuid, created_by uuid, source_type text, question_status text);
      CREATE TABLE public.question_versions(id uuid PRIMARY KEY, question_id uuid, version_status text, is_current boolean);
      CREATE TABLE public.test_audit(question_id uuid, action text, notes text);
      CREATE FUNCTION public.save_question_import_batch(p jsonb) RETURNS jsonb LANGUAGE plpgsql AS $$
      DECLARE batch uuid:=gen_random_uuid(); q uuid; r jsonb; BEGIN
        INSERT INTO public.question_import_batches VALUES(batch,'import');
        FOR r IN SELECT value FROM jsonb_array_elements(p->'sheets'->'SOAL') LOOP
          q:=gen_random_uuid();
          INSERT INTO public.questions VALUES(q,batch,auth.uid(),'IMPORT','DRAFT');
          INSERT INTO public.question_versions VALUES(gen_random_uuid(),q,'PENDING_REVIEW',false);
        END LOOP;
        RETURN jsonb_build_object('success',true,'batch_id',batch,'publication_status','DRAFT');
      END $$;
      CREATE FUNCTION public.review_question_version(q uuid,v uuid,a text,n text) RETURNS jsonb LANGUAGE plpgsql AS $$ BEGIN
        IF a='PUBLISH' AND current_setting('test.fail',true)='yes'
          AND EXISTS(SELECT 1 FROM public.test_audit WHERE action='PUBLISH') THEN
          RAISE EXCEPTION 'simulated eligibility rejection';
        END IF;
        INSERT INTO public.test_audit VALUES(q,a,n);
        IF a='PUBLISH' THEN
          UPDATE public.questions SET question_status='PUBLISHED' WHERE id=q;
          UPDATE public.question_versions SET version_status='PUBLISHED',is_current=true WHERE id=v;
        END IF;
        RETURN '{"success":true}'::jsonb;
      END $$;
    `);
    await db.exec(readFileSync(new URL("../docs/database/migration-tqbs-import-modes.sql", import.meta.url), "utf8"));
    const payload = {
      format: "TQBS_STANDARD", templateVersion: "TQBS v2.1", counts: { VALID: 9999 },
      sheets: { MATA_PELAJARAN: [], STIMULUS: [], RESPON_KUNCI: [], SOAL: [1, 2].map(id => ({ rowNumber: id + 1, data: { id_soal: `Q${id}`, pertanyaan: "Soal?", hak_penggunaan: "ORISINAL" } })) },
    };
    const run = (mode, confirmation = "") => db.query("SELECT public.import_tqbs_batch($1::jsonb,$2,$3) result", [JSON.stringify(payload), mode, confirmation]);
    const count = async table => Number((await db.query(`SELECT count(*) n FROM public.${table}`)).rows[0].n);
    const draft = await db.query("SELECT public.import_tqbs_batch($1::jsonb) result", [JSON.stringify(payload)]);
    assert.equal(draft.rows[0].result.publication_status, "DRAFT");
    assert.equal(draft.rows[0].result.questions_imported, 2);
    assert.equal(await count("test_audit"), 0);
    await db.exec("TRUNCATE public.questions,public.question_versions,public.question_import_batches,public.test_audit");
    for (const denied of ["import", "view", "review", "moderate", "publish"]) {
      await db.query("SELECT set_config('test.denied',$1,false)", [`bank_soal.${denied}`]);
      await assert.rejects(run("publish", "TERBITKAN SEMUA"), error => error.code === "42501");
      assert.equal(await count("questions"), 0);
    }
    await db.exec("SELECT set_config('test.denied','',false)");
    await assert.rejects(run(null));
    await assert.rejects(run("invalid"));
    await assert.rejects(run("publish", "YA"));
    await assert.rejects(db.query("SELECT public.import_tqbs_batch($1::jsonb,'publish','TERBITKAN SEMUA')", [JSON.stringify({ ...payload, format: "AI" })]));
    await db.exec("SELECT set_config('test.fail','yes',false)");
    await assert.rejects(run("publish", "TERBITKAN SEMUA"), /simulated eligibility rejection/);
    for (const table of ["questions", "question_versions", "question_import_batches", "test_audit"]) assert.equal(await count(table), 0, `rollback ${table}`);
    await db.exec("SELECT set_config('test.fail','no',false)");
    const published = (await run("publish", "TERBITKAN SEMUA")).rows[0].result;
    assert.equal(published.publication_status, "PUBLISHED");
    assert.equal(published.questions_published, 2);
    assert.equal(await count("test_audit"), 6);
    const audits = (await db.query("SELECT DISTINCT notes FROM public.test_audit")).rows;
    assert.match(audits[0].notes, /tanpa telaah individual/);
    assert.equal(Number((await db.query("SELECT count(*) n FROM public.question_versions WHERE version_status='PUBLISHED' AND is_current")).rows[0].n), 2);
    await db.exec("SET ROLE anon");
    await assert.rejects(run("draft"), error => error.code === "42501");
  } finally {
    await db.close();
  }
});
