-- Manual release only. No workbook data. Apply as trusted migration owner.
BEGIN;
CREATE SCHEMA IF NOT EXISTS wyogap_bank_v2_private;
REVOKE ALL ON SCHEMA wyogap_bank_v2_private FROM PUBLIC, anon, authenticated;
CREATE TABLE IF NOT EXISTS wyogap_bank_v2_private.batches (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), actor uuid NOT NULL,
 mode text NOT NULL CHECK(mode IN ('DRAFT','PUBLISH_ALL')), rights jsonb NOT NULL,
 sha256 text NOT NULL CHECK (sha256 ~ '^[0-9a-f]{64}$'), mapping jsonb NOT NULL,
 original bytea NOT NULL CHECK (octet_length(original) BETWEEN 1 AND 10485760),
 archive jsonb NOT NULL, dataset jsonb NOT NULL, counts jsonb NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(actor,sha256,mapping)
);
ALTER TABLE wyogap_bank_v2_private.batches ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA wyogap_bank_v2_private FROM PUBLIC, anon, authenticated;
-- Dedicated event, not fabricated REVIEW/APPROVE rows. Existing workflow is unchanged.
CREATE TABLE IF NOT EXISTS wyogap_bank_v2_private.publication_audit (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), batch_id uuid NOT NULL REFERENCES wyogap_bank_v2_private.batches(id),
 question_id uuid NOT NULL REFERENCES public.questions(id), question_version_id uuid NOT NULL REFERENCES public.question_versions(id),
 actor_id uuid NOT NULL, action text NOT NULL CHECK(action='IMPORT_PUBLISH'), rights jsonb NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(batch_id,question_id)
);
ALTER TABLE wyogap_bank_v2_private.publication_audit ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON wyogap_bank_v2_private.publication_audit FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION public.wyogap_bank_capability_v2() RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
BEGIN
 IF auth.uid() IS NULL OR private.has_admin_permission('bank_soal.import') IS DISTINCT FROM true THEN
  RAISE EXCEPTION 'Permission denied' USING ERRCODE='42501';
 END IF;
 RETURN jsonb_build_object('contract','WYOGAP_BANK_V2','modes',jsonb_build_array('DRAFT','PUBLISH_ALL'));
END $$;
CREATE OR REPLACE FUNCTION public.import_wyogap_bank_v2(p_payload jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE
 actor_id uuid := private.school_actor(); mode text := coalesce(p_payload->>'mode','DRAFT'); rights jsonb := coalesce(p_payload->'rights','{}'::jsonb); permission text; latest_id uuid; raw bytea; hash text; b wyogap_bank_v2_private.batches%ROWTYPE;
 q jsonb; v jsonb; o jsonb; c jsonb; qid uuid; vid uuid; sid uuid;
 counts jsonb; duplicate boolean := false; n_q integer := 0; n_v integer := 0; n_o integer := 0; n_c integer := 0;
BEGIN
 IF actor_id IS NULL OR private.has_admin_permission('bank_soal.import') IS DISTINCT FROM true THEN
  RAISE EXCEPTION 'Permission denied' USING ERRCODE='42501';
 END IF;
 IF mode NOT IN ('DRAFT','PUBLISH_ALL') OR p_payload->>'confirmation' IS DISTINCT FROM 'IMPORT BANK '||mode THEN
  RAISE EXCEPTION 'Invalid mode/confirmation' USING ERRCODE='22023';
 END IF;
 IF mode='DRAFT' AND rights IS DISTINCT FROM '{}'::jsonb THEN RAISE EXCEPTION 'Draft rights must be empty'; END IF;
 IF mode='PUBLISH_ALL' THEN
  FOREACH permission IN ARRAY ARRAY['bank_soal.view','bank_soal.review','bank_soal.moderate','bank_soal.publish'] LOOP
   IF private.has_admin_permission(permission) IS DISTINCT FROM true THEN RAISE EXCEPTION 'Permission denied' USING ERRCODE='42501'; END IF;
  END LOOP;
  IF jsonb_typeof(rights) IS DISTINCT FROM 'object' OR rights->'verified' IS DISTINCT FROM 'true'::jsonb OR
   rights->'metadata_verified' IS DISTINCT FROM 'true'::jsonb OR
   coalesce(rights->>'usage_rights','') NOT IN ('ORISINAL','BERLISENSI','IZIN_TERTULIS','DOMAIN_PUBLIK') OR
   coalesce(length(btrim(rights->>'source_reference')),0) NOT BETWEEN 3 AND 4000 OR
   coalesce(length(btrim(rights->>'note')),0) NOT BETWEEN 5 AND 4000 OR
   EXISTS(SELECT 1 FROM jsonb_object_keys(rights) k WHERE k NOT IN ('verified','metadata_verified','usage_rights','source_reference','note')) THEN
   RAISE EXCEPTION 'Invalid verified publication rights';
  END IF;
 END IF;
 IF p_payload->>'contract' IS DISTINCT FROM 'WYOGAP_BANK_V2' OR
    p_payload->'issues' IS DISTINCT FROM '[]'::jsonb OR
    jsonb_typeof(p_payload->'questions') IS DISTINCT FROM 'array' OR
    jsonb_typeof(p_payload->'mapping') IS DISTINCT FROM 'object' OR
    jsonb_typeof(p_payload#>'{archive,sheets}') IS DISTINCT FROM 'array' OR
    octet_length(p_payload::text) > 100000000 OR
    length(p_payload->>'originalBase64') > 13981016 THEN RAISE EXCEPTION 'Invalid draft payload'; END IF;
 IF jsonb_array_length(p_payload->'questions') NOT BETWEEN 1 AND 10000 OR
    jsonb_array_length(p_payload#>'{archive,sheets}') NOT BETWEEN 1 AND 50 THEN RAISE EXCEPTION 'Invalid dataset bounds'; END IF;
 raw := decode(p_payload->>'originalBase64','base64');
 IF raw IS NULL OR octet_length(raw) NOT BETWEEN 1 AND 10485760 THEN RAISE EXCEPTION 'Invalid original'; END IF;
 hash := encode(sha256(raw),'hex');
 IF hash IS DISTINCT FROM p_payload#>>'{source,sha256}' OR octet_length(raw) IS DISTINCT FROM (p_payload#>>'{source,byteLength}')::integer THEN RAISE EXCEPTION 'Source mismatch'; END IF;
 -- Serialize retries; UNIQUE(question_code) also resolves concurrent different actors/files.
 PERFORM pg_advisory_xact_lock(hashtextextended(actor_id::text || hash || (p_payload->'mapping')::text,0));
 SELECT * INTO b FROM wyogap_bank_v2_private.batches WHERE actor=actor_id AND sha256=hash AND mapping=p_payload->'mapping';
 IF b.id IS NOT NULL THEN
  IF b.original IS DISTINCT FROM raw OR b.dataset IS DISTINCT FROM p_payload->'questions' OR
     (b.archive - 'fileName') IS DISTINCT FROM ((p_payload->'archive') - 'fileName') OR b.counts IS DISTINCT FROM p_payload->'counts' THEN RAISE EXCEPTION 'Same original/mapping but different dataset'; END IF;
  IF b.mode IS DISTINCT FROM mode OR b.rights IS DISTINCT FROM rights THEN RAISE EXCEPTION 'Receipt mode/rights conflict' USING ERRCODE='22023'; END IF;
   duplicate := true; counts := b.counts;
 ELSE
  -- Reject ALL existing codes outside this exact receipt. Never update/upsert.
  IF EXISTS (SELECT 1 FROM jsonb_array_elements(p_payload->'questions') x JOIN public.questions t ON t.question_code=x->>'question_code') THEN
   RAISE EXCEPTION 'Question code already exists; nothing overwritten' USING ERRCODE='23505';
  END IF;
  FOR q IN SELECT value FROM jsonb_array_elements(p_payload->'questions') LOOP
   IF length(btrim(q->>'question_code')) NOT BETWEEN 1 AND 200 OR q->>'question_code' IS NULL OR
      q->>'question_type' IS NULL OR q->>'question_type' NOT IN ('PG_TUNGGAL','PGK_MA','PGK_KATEGORI') OR
      NOT EXISTS (SELECT 1 FROM public.subjects s JOIN public.education_levels l ON l.id=s.education_level_id
       WHERE s.subject_code=q->>'subject_code' AND s.name=q->>'subject_name' AND s.is_active
       AND l.id=q->>'education_level_id' AND l.grade=(q->>'grade')::integer) OR
      jsonb_typeof(q->'versions') IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Invalid question/academic mapping'; END IF;
   IF EXISTS (SELECT 1 FROM jsonb_each(p_payload->'mapping') m
     WHERE m.key NOT IN ('education_level_id','subject_code','grade') OR m.value IS DISTINCT FROM q->m.key) THEN
    RAISE EXCEPTION 'Mapping contradicts question';
   END IF;
   IF jsonb_array_length(q->'versions') NOT BETWEEN 1 AND 100 THEN RAISE EXCEPTION 'Invalid versions'; END IF;
   INSERT INTO public.questions(question_code,education_level_id,grade,school_type,subject_code,subject_name,
     question_type,question_status,source_type,source_reference,usage_rights,created_by,theme,topic,difficulty,cognitive_level)
    VALUES(q->>'question_code',q->>'education_level_id',(q->>'grade')::smallint,q->>'school_type',q->>'subject_code',q->>'subject_name',
     q->>'question_type','DRAFT','IMPORT',q->>'source_reference',NULL,actor_id,q->>'theme',q->>'topic',q->>'difficulty',q->>'cognitive_level') RETURNING id INTO qid;
   n_q := n_q+1;
   FOR v IN SELECT value FROM jsonb_array_elements(q->'versions') ORDER BY (value->>'version_number')::integer LOOP
    IF nullif(btrim(v->>'question_text'),'') IS NULL OR (v->>'version_number')::integer IS NULL OR
       (v->>'estimate_minutes')::numeric IS NULL OR NOT ((v->>'estimate_minutes')::numeric > 0 AND (v->>'estimate_minutes')::numeric <= 120) OR
       jsonb_typeof(v->'options') IS DISTINCT FROM 'array' OR jsonb_typeof(v->'categories') IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Invalid version'; END IF;
    IF jsonb_array_length(v->'options') > 26 OR jsonb_array_length(v->'categories') > 100 THEN RAISE EXCEPTION 'Invalid response bounds'; END IF;
    IF q->>'question_type'='PGK_KATEGORI' THEN
     IF jsonb_array_length(v->'options')<>0 OR jsonb_array_length(v->'categories')<1 THEN RAISE EXCEPTION 'Invalid categories'; END IF;
    ELSE
     IF jsonb_array_length(v->'categories')<>0 OR jsonb_array_length(v->'options')<2 OR
      (SELECT count(*) FROM jsonb_array_elements(v->'options') x WHERE x->'is_correct'='true'::jsonb)<1 OR
      (q->>'question_type'='PG_TUNGGAL' AND (SELECT count(*) FROM jsonb_array_elements(v->'options') x WHERE x->'is_correct'='true'::jsonb)<>1) THEN RAISE EXCEPTION 'Invalid answers'; END IF;
    END IF;
    sid := NULL;
    IF nullif(v->>'stimulus','') IS NOT NULL THEN
     INSERT INTO public.question_stimuli(stimulus_code,stimulus_type,content_text,stimulus_status,usage_rights,created_by)
      VALUES('WYOGAP-' || gen_random_uuid()::text,'TEKS',v->>'stimulus','DRAFT',NULL,actor_id) RETURNING id INTO sid;
    END IF;
    INSERT INTO public.question_versions(question_id,version_number,stimulus_id,question_text,explanation,clue,estimate_minutes,version_status,is_current,created_by)
     VALUES(qid,(v->>'version_number')::integer,sid,v->>'question_text',coalesce(v->>'explanation',''),v->>'clue',(v->>'estimate_minutes')::numeric,'DRAFT',false,actor_id) RETURNING id INTO vid;
    n_v := n_v+1;
    FOR o IN SELECT value FROM jsonb_array_elements(v->'options') LOOP
     IF nullif(btrim(o->>'option_text'),'') IS NULL OR o->>'option_code' IS NULL OR o->>'option_code' !~ '^[A-Z]$' OR jsonb_typeof(o->'is_correct') IS DISTINCT FROM 'boolean' OR (o->>'option_order')::integer < 1 THEN RAISE EXCEPTION 'Invalid option'; END IF;
     INSERT INTO public.question_options(question_version_id,option_code,option_text,option_order,is_correct,explanation)
      VALUES(vid,o->>'option_code',o->>'option_text',(o->>'option_order')::integer,(o->>'is_correct')::boolean,o->>'explanation'); n_o := n_o+1;
    END LOOP;
    FOR c IN SELECT value FROM jsonb_array_elements(v->'categories') LOOP
     IF nullif(btrim(c->>'item_text'),'') IS NULL OR nullif(c->>'category_label','') IS NULL OR
        nullif(c->>'correct_category','') IS NULL OR NOT (CASE WHEN left(c->>'category_label',1)='[' THEN (c->>'category_label')::jsonb ? (c->>'correct_category') ELSE (c->>'correct_category')=ANY(string_to_array(c->>'category_label','/')) END) OR
        (c->>'item_number')::integer IS NULL OR (c->>'item_number')::integer < 1 THEN RAISE EXCEPTION 'Invalid category'; END IF;
     INSERT INTO public.question_category_items(question_version_id,item_number,item_text,category_label,correct_category,explanation)
      VALUES(vid,(c->>'item_number')::integer,c->>'item_text',c->>'category_label',c->>'correct_category',c->>'explanation'); n_c := n_c+1;
    END LOOP;
   END LOOP;
  END LOOP;
  counts := jsonb_build_object('question',n_q,'version',n_v,'option',n_o,'category',n_c);
  IF counts IS DISTINCT FROM p_payload->'counts' THEN RAISE EXCEPTION 'Count mismatch'; END IF;
  INSERT INTO wyogap_bank_v2_private.batches(actor,mode,rights,sha256,mapping,original,archive,dataset,counts)
   VALUES(actor_id,mode,rights,hash,p_payload->'mapping',raw,p_payload->'archive',p_payload->'questions',counts) RETURNING * INTO b;
  IF mode='PUBLISH_ALL' THEN
   -- Only records created in this transaction by this batch can reach this branch.
   -- All versions were validated above, ignoring source status/current/review/rights.
   FOR q IN SELECT value FROM jsonb_array_elements(p_payload->'questions') LOOP
    SELECT id INTO STRICT qid FROM public.questions WHERE question_code=q->>'question_code' AND created_by=actor_id FOR UPDATE;
    SELECT id INTO STRICT latest_id FROM public.question_versions WHERE question_id=qid ORDER BY version_number DESC LIMIT 1 FOR UPDATE;
    UPDATE public.questions SET usage_rights=rights->>'usage_rights',
      source_reference=coalesce(nullif(btrim(source_reference),''),rights->>'source_reference') WHERE id=qid;
    UPDATE public.question_stimuli SET usage_rights=rights->>'usage_rights',source_reference=rights->>'source_reference',stimulus_status='APPROVED'
     WHERE id IN (SELECT stimulus_id FROM public.question_versions WHERE question_id=qid);
    UPDATE public.question_versions SET content_hash=encode(sha256(convert_to(question_text||coalesce(explanation,''),'UTF8')),'hex'),
     version_status=CASE WHEN id=latest_id THEN 'PUBLISHED' ELSE 'SUPERSEDED' END,is_current=(id=latest_id) WHERE question_id=qid;
    UPDATE public.questions SET question_status='PUBLISHED' WHERE id=qid;
    IF (SELECT count(*) FROM public.question_versions WHERE question_id=qid AND is_current AND version_status='PUBLISHED')<>1 OR
     EXISTS(SELECT 1 FROM public.question_versions WHERE question_id=qid AND id<>latest_id AND (is_current OR version_status<>'SUPERSEDED')) THEN
     RAISE EXCEPTION 'Publication invariant failed';
    END IF;
    INSERT INTO wyogap_bank_v2_private.publication_audit(batch_id,question_id,question_version_id,actor_id,action,rights)
     VALUES(b.id,qid,latest_id,actor_id,'IMPORT_PUBLISH',rights);
    INSERT INTO public.question_reviews(question_id,question_version_id,reviewer_id,review_action,review_notes)
     VALUES(qid,latest_id,actor_id,'COMMENT','IMPORT_PUBLISH: single operator bulk publication; no separate human approvals. '||(rights->>'note'));
   END LOOP;
  END IF;
 END IF;
 RETURN jsonb_build_object('success',true,'contract','WYOGAP_BANK_V2','batch_id',b.id::text,
  'sha256',hash,'mode',mode,'rights',rights,'status',CASE WHEN mode='PUBLISH_ALL' THEN 'PUBLISHED' ELSE 'DRAFT' END,'activation',mode='PUBLISH_ALL','duplicate',duplicate,'counts',counts);
END $$;
REVOKE ALL ON FUNCTION public.wyogap_bank_capability_v2() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.import_wyogap_bank_v2(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.wyogap_bank_capability_v2() TO authenticated;
GRANT EXECUTE ON FUNCTION public.import_wyogap_bank_v2(jsonb) TO authenticated;
COMMIT;
