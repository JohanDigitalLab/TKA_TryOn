-- BELUM DITERAPKAN / REFERENCE ONLY. DO NOT RUN.
-- Provenance: 9edb3e2254587f4539508ee0186264d5a027231a
-- Source: docs/database/migration-tqbs-import-modes.sql; blob 90bb8faf52c7a7617467b4f4f4df5d646c18280a.
-- Owner wrapper below is retained verbatim, NOT an installable complete migration.
-- Missing dependency: full public.save_question_import_batch(jsonb) engine definition.
-- Metadata theme/topic/clue/estimate_minutes is NOT proven persisted by that engine.
-- Requires audited review_question_version, private.has_admin_permission, schema/grants,
-- authenticated active account checks, metadata mapping, duplicate rejection and rollback tests.
-- Local production adapter is deliberately disabled; no speculative capability function added.
-- Historical source claims do not establish deployment or grant permission here.

-- Prepared only: apply on staging first, production only with explicit approval.
BEGIN;
CREATE OR REPLACE FUNCTION public.import_tqbs_batch(
  p_payload jsonb, p_mode text DEFAULT 'draft', p_confirmation text DEFAULT ''
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'pg_catalog'
SET statement_timeout TO '120s'
AS $function$
DECLARE
  result jsonb;
  batch uuid;
  expected integer;
  processed integer := 0;
  item record;
  action text;
  permission text;
  outcome jsonb;
  note text := 'TQBS_STANDARD: konfirmasi publikasi massal oleh pengguna berwenang; tanpa telaah individual, bukan publikasi otomatis AI. Pernyataan pengguna: isi, kunci, dan hak penggunaan siap diterbitkan.';
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Silakan login.' USING ERRCODE='28000'; END IF;
  IF NOT private.has_admin_permission('bank_soal.import') THEN
    RAISE EXCEPTION 'Izin impor diperlukan.' USING ERRCODE='42501';
  END IF;
  IF p_mode IS NULL OR p_mode NOT IN ('draft','publish') THEN RAISE EXCEPTION 'Mode impor tidak valid.'; END IF;
  IF p_mode='publish' THEN
    IF p_confirmation IS DISTINCT FROM 'TERBITKAN SEMUA' THEN RAISE EXCEPTION 'Konfirmasi publikasi massal diperlukan.'; END IF;
    FOREACH permission IN ARRAY ARRAY['bank_soal.view','bank_soal.review','bank_soal.moderate','bank_soal.publish'] LOOP
      IF NOT private.has_admin_permission(permission) THEN
        RAISE EXCEPTION 'Izin publikasi massal tidak mencukupi.' USING ERRCODE='42501';
      END IF;
    END LOOP;
  END IF;
  -- Only the standard workbook contract; never dispatch v8.1 or AI payloads.
  IF p_payload->>'format' IS DISTINCT FROM 'TQBS_STANDARD'
     OR p_payload->>'templateVersion' IS DISTINCT FROM 'TQBS v2.1'
     OR p_payload ? 'questions' OR p_payload ? 'metadata' THEN
    RAISE EXCEPTION 'Hanya workbook standar TQBS yang didukung.';
  END IF;
  FOREACH action IN ARRAY ARRAY['MATA_PELAJARAN','STIMULUS','SOAL','RESPON_KUNCI'] LOOP
    IF jsonb_typeof(p_payload->'sheets'->action) IS DISTINCT FROM 'array' THEN
      RAISE EXCEPTION 'Sheet TQBS tidak valid: %', action;
    END IF;
  END LOOP;
  expected := jsonb_array_length(p_payload->'sheets'->'SOAL');
  IF expected < 1 OR expected > 5000 THEN RAISE EXCEPTION 'Jumlah soal tidak valid.'; END IF;
  -- Counts supplied by callers are not an authorization or publication predicate.
  IF EXISTS (SELECT 1 FROM jsonb_array_elements(p_payload->'sheets'->'SOAL') r
    WHERE nullif(btrim(r->'data'->>'id_soal'),'') IS NULL
      OR nullif(btrim(r->'data'->>'pertanyaan'),'') IS NULL
      OR coalesce(r->'data'->>'hak_penggunaan','') NOT IN ('ORISINAL','BERLISENSI','IZIN_TERTULIS','DOMAIN_PUBLIK'))
    OR EXISTS (SELECT 1 FROM jsonb_array_elements(p_payload->'sheets'->'STIMULUS') r
      WHERE coalesce(r->'data'->>'hak_penggunaan','') NOT IN ('ORISINAL','BERLISENSI','IZIN_TERTULIS','DOMAIN_PUBLIK')) THEN
    RAISE EXCEPTION 'Identitas, pertanyaan, atau hak penggunaan tidak valid.';
  END IF;
  result := public.save_question_import_batch(p_payload);
  IF result->>'success' IS DISTINCT FROM 'true' THEN RAISE EXCEPTION 'Impor tidak dikonfirmasi.'; END IF;
  batch := (result->>'batch_id')::uuid;
  IF batch IS NULL OR (SELECT count(*) FROM public.questions WHERE import_batch_id=batch) <> expected
    OR (SELECT count(*) FROM public.questions q JOIN public.question_versions v ON v.question_id=q.id WHERE q.import_batch_id=batch) <> expected THEN
    RAISE EXCEPTION 'Jumlah hasil impor tidak sesuai.';
  END IF;
  IF p_mode='publish' THEN
    FOR item IN
      SELECT q.id question_id, v.id version_id
      FROM public.questions q JOIN public.question_versions v ON v.question_id=q.id
      WHERE q.import_batch_id=batch AND q.created_by=auth.uid()
        AND q.source_type='IMPORT' AND q.question_status='DRAFT'
        AND v.version_status='PENDING_REVIEW' AND NOT v.is_current
      ORDER BY q.id FOR UPDATE OF q,v
    LOOP
      -- Reuse all live eligibility checks and both existing audit trails.
      FOREACH action IN ARRAY ARRAY['REVIEW','APPROVE','PUBLISH'] LOOP
        outcome := public.review_question_version(item.question_id,item.version_id,action,note);
        IF outcome->>'success' IS DISTINCT FROM 'true' THEN RAISE EXCEPTION 'Workflow publikasi ditolak.'; END IF;
      END LOOP;
      processed := processed + 1;
    END LOOP;
    IF processed <> expected OR (SELECT count(*) FROM public.questions q
      JOIN public.question_versions v ON v.question_id=q.id
      WHERE q.import_batch_id=batch AND q.question_status='PUBLISHED'
        AND v.version_status='PUBLISHED' AND v.is_current) <> expected THEN
      RAISE EXCEPTION 'Publikasi batch tidak lengkap.';
    END IF;
  END IF;
  UPDATE public.question_import_batches SET notes=coalesce(notes,'') || E'\n' ||
    CASE WHEN p_mode='publish' THEN note ELSE 'TQBS_STANDARD: impor draft untuk telaah akademik.' END
    WHERE id=batch;
  RETURN result || jsonb_build_object('import_mode',p_mode,'questions_imported',expected,
    'questions_published',processed,'publication_status',CASE WHEN p_mode='publish' THEN 'PUBLISHED' ELSE 'DRAFT' END);
  -- No exception handler: any failure rolls back import, workflow, and audits together.
END;
$function$;
REVOKE ALL ON FUNCTION public.import_tqbs_batch(jsonb,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.import_tqbs_batch(jsonb,text,text) TO authenticated;
NOTIFY pgrst, 'reload schema';
COMMIT;
