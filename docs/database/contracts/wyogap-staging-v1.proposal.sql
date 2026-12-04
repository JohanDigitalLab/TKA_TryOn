-- PROPOSAL ONLY: not applied to any live DB. Requires owner security review.
-- Stages original bytes, every sheet/cell and relational draft entities atomically.
-- Does NOT touch questions/question_versions/exams or publish any source status.
BEGIN;
CREATE SCHEMA IF NOT EXISTS wyogap_private;
REVOKE ALL ON SCHEMA wyogap_private FROM PUBLIC, anon, authenticated;
CREATE TABLE wyogap_private.batches (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor uuid NOT NULL, sha256 text NOT NULL CHECK (sha256 ~ '^[0-9a-f]{64}$'),
  original bytea NOT NULL CHECK (octet_length(original) BETWEEN 1 AND 10485760),
  archive jsonb NOT NULL, counts jsonb NOT NULL,
  status text NOT NULL DEFAULT 'DRAFT' CHECK (status = 'DRAFT'),
  created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(actor, sha256)
);
CREATE TABLE wyogap_private.entities (
  batch_id bigint NOT NULL REFERENCES wyogap_private.batches(id),
  kind text NOT NULL CHECK (kind IN ('question','version','option','category')),
  entity_key text NOT NULL CHECK (length(entity_key) BETWEEN 1 AND 1000),
  parent_kind text, parent_key text, source_sheet text NOT NULL,
  source_row integer NOT NULL CHECK (source_row > 1), data jsonb NOT NULL CHECK (jsonb_typeof(data) = 'object'),
  status text NOT NULL DEFAULT 'DRAFT' CHECK (status = 'DRAFT'),
  is_current boolean NOT NULL DEFAULT false CHECK (NOT is_current),
  PRIMARY KEY(batch_id,kind,entity_key),
  FOREIGN KEY(batch_id,parent_kind,parent_key) REFERENCES wyogap_private.entities(batch_id,kind,entity_key) DEFERRABLE INITIALLY DEFERRED,
  CHECK ((kind = 'question' AND parent_kind IS NULL AND parent_key IS NULL) OR
    (kind = 'version' AND parent_kind = 'question' AND parent_key IS NOT NULL) OR
    (kind IN ('option','category') AND parent_kind = 'version' AND parent_key IS NOT NULL))
);
CREATE TABLE wyogap_private.receipts (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  batch_id bigint NOT NULL REFERENCES wyogap_private.batches(id), actor uuid NOT NULL,
  duplicate boolean NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE wyogap_private.batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE wyogap_private.entities ENABLE ROW LEVEL SECURITY;
ALTER TABLE wyogap_private.receipts ENABLE ROW LEVEL SECURITY;
-- No policies or table grants: only narrowly scoped definer functions can access.
REVOKE ALL ON ALL TABLES IN SCHEMA wyogap_private FROM PUBLIC, anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA wyogap_private FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.wyogap_staging_capability() RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
BEGIN
  IF auth.uid() IS NULL OR public.admin_has_permission('bank_soal.import') IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Permission denied' USING ERRCODE='42501';
  END IF;
  RETURN jsonb_build_object('contract','WYOGAP_STAGING_V1','activation',false);
END $$;

CREATE FUNCTION public.stage_wyogap_workbook_v1(p_payload jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE
  actor_id uuid := auth.uid(); raw bytea; hash text; b_id bigint; counts jsonb;
  existing boolean := false; n integer;
BEGIN
  IF actor_id IS NULL OR public.admin_has_permission('bank_soal.import') IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Permission denied' USING ERRCODE='42501';
  END IF;
  IF p_payload->>'contract' IS DISTINCT FROM 'WYOGAP_STAGING_V1' OR
     jsonb_typeof(p_payload->'sheets') IS DISTINCT FROM 'array' OR
     jsonb_typeof(p_payload->'entities') IS DISTINCT FROM 'array' OR
     p_payload->'issues' IS DISTINCT FROM '[]'::jsonb OR
     octet_length(p_payload::text) > 100000000 OR
     length(p_payload->>'originalBase64') > 13981016 THEN
    RAISE EXCEPTION 'Invalid staging payload';
  END IF;
  raw := decode(p_payload->>'originalBase64','base64');
  IF raw IS NULL OR octet_length(raw) NOT BETWEEN 1 AND 10485760 THEN RAISE EXCEPTION 'Invalid original bytes'; END IF;
  hash := encode(sha256(raw),'hex');
  IF hash IS DISTINCT FROM p_payload#>>'{source,sha256}' OR
     octet_length(raw) IS DISTINCT FROM (p_payload#>>'{source,byteLength}')::integer THEN
    RAISE EXCEPTION 'Source hash/size mismatch';
  END IF;
  IF jsonb_array_length(p_payload->'sheets') NOT BETWEEN 1 AND 50 OR
     jsonb_array_length(p_payload->'entities') NOT BETWEEN 1 AND 100000 THEN RAISE EXCEPTION 'Invalid dataset bounds'; END IF;
  SELECT jsonb_build_object('question',count(*) FILTER (WHERE x->>'kind'='question'),
    'version',count(*) FILTER (WHERE x->>'kind'='version'),
    'option',count(*) FILTER (WHERE x->>'kind'='option'),
    'category',count(*) FILTER (WHERE x->>'kind'='category')) INTO counts
    FROM jsonb_array_elements(p_payload->'entities') x;
  IF counts IS DISTINCT FROM p_payload->'counts' OR (counts->>'question')::integer < 1 THEN RAISE EXCEPTION 'Count mismatch'; END IF;
  -- Serialize identical actor/hash submissions. No cross-actor archive disclosure.
  PERFORM pg_advisory_xact_lock(hashtextextended(actor_id::text || hash,0));
  SELECT id INTO b_id FROM wyogap_private.batches WHERE actor=actor_id AND sha256=hash;
  IF b_id IS NOT NULL THEN
    existing := true;
    IF (SELECT archive FROM wyogap_private.batches WHERE id=b_id) IS DISTINCT FROM (p_payload - 'originalBase64') THEN
      RAISE EXCEPTION 'Same bytes but different parsed dataset; review parser contract';
    END IF;
  ELSE
    INSERT INTO wyogap_private.batches(actor,sha256,original,archive,counts)
      VALUES(actor_id,hash,raw,p_payload - 'originalBase64',counts) RETURNING id INTO b_id;
    IF EXISTS (SELECT 1 FROM jsonb_array_elements(p_payload->'entities') e
      WHERE e->>'workflow' IS DISTINCT FROM 'DRAFT' OR e->'isCurrent' IS DISTINCT FROM 'false'::jsonb) THEN RAISE EXCEPTION 'Activation forbidden'; END IF;
    IF EXISTS (SELECT 1 FROM jsonb_array_elements(p_payload->'entities') e
      WHERE NOT EXISTS (SELECT 1 FROM jsonb_array_elements(p_payload->'sheets') s WHERE s->>'name'=e->>'sheet')) THEN RAISE EXCEPTION 'Unknown source sheet'; END IF;
    INSERT INTO wyogap_private.entities(batch_id,kind,entity_key,parent_kind,parent_key,source_sheet,source_row,data)
      SELECT b_id,e->>'kind',e->>'key',e->>'parentKind',e->>'parentKey',e->>'sheet',(e->>'row')::integer,e->'data'
      FROM jsonb_array_elements(p_payload->'entities') e;
    -- Force relation checking before returning a success receipt.
    SET CONSTRAINTS ALL IMMEDIATE;
    SELECT count(*) INTO n FROM wyogap_private.entities WHERE batch_id=b_id;
    IF n <> jsonb_array_length(p_payload->'entities') THEN RAISE EXCEPTION 'Incomplete dataset'; END IF;
  END IF;
  INSERT INTO wyogap_private.receipts(batch_id,actor,duplicate) VALUES(b_id,actor_id,existing);
  RETURN jsonb_build_object('success',true,'contract','WYOGAP_STAGING_V1','batch_id',b_id::text,
    'sha256',hash,'status','DRAFT','activation',false,'duplicate',existing,'counts',counts);
END $$;
REVOKE ALL ON FUNCTION public.wyogap_staging_capability() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.stage_wyogap_workbook_v1(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.wyogap_staging_capability() TO authenticated;
GRANT EXECUTE ON FUNCTION public.stage_wyogap_workbook_v1(jsonb) TO authenticated;
COMMIT;
