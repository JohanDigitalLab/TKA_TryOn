-- Manual deployment only; whole transaction required. Never execute automatically.
-- REQUIRED: choose ONE setting and execute it on the SAME connection before this whole file.
-- Existing public.tryouts (including reruns):
-- SET school_tryouts.source = 'in_place';
-- Empty installation ONLY (no canonical, legacy or competing tryout relations):
-- SET school_tryouts.source = 'fresh';
-- Do not run both. No default source, automatic rename/drop/copy, or live deployment.
-- Uses base public.tryout_participants directly, explicitly approved; no recipient rename.
-- SQL Editor: prepend SET above to this WHOLE file in ONE execution (pooled sessions may change).
-- See SCHOOL_TRYOUTS.md for backup, run order and rollback.

-- since tables have been created in migration-create-assignments-tryouts.sql, 
-- the source is now in_place; no fallback to fresh.
SET school_tryouts.source = 'in_place';

BEGIN;

CREATE SCHEMA IF NOT EXISTS private;
CREATE TEMP TABLE expected_tryouts (
 tryout_id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tryout_code varchar(20) NOT NULL, title varchar(255) NOT NULL,
 education_level text NOT NULL, subject text NOT NULL, grade integer NOT NULL,
 total_questions integer NOT NULL CHECK(total_questions BETWEEN 1 AND 100),
 start_at timestamp NOT NULL, deadline_at timestamp NOT NULL,
 CHECK(isfinite(start_at) AND isfinite(deadline_at) AND start_at<deadline_at),
 type text NOT NULL CHECK(type IN ('RANDOM','SET')),
 status text NOT NULL DEFAULT 'DRAFT' CHECK(status IN ('DRAFT','ACTIVE','EXPIRED','ARCHIVED')),
 school_id uuid NOT NULL,
 created_by uuid, created_at timestamp NOT NULL DEFAULT (clock_timestamp() AT TIME ZONE 'Asia/Jakarta'),
 updated_by uuid, updated_at timestamp NOT NULL DEFAULT (clock_timestamp() AT TIME ZONE 'Asia/Jakarta')
) ON COMMIT DROP;
CREATE TEMP TABLE expected_tryout_question_set (
 tryout_set_id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tryout_id uuid NOT NULL,
 set_code varchar(50) NOT NULL CHECK(length(btrim(set_code)) BETWEEN 1 AND 50),
 question_id uuid NOT NULL, question_version_id uuid NOT NULL,
 UNIQUE(tryout_id,set_code,question_id)
) ON COMMIT DROP;
CREATE TEMP TABLE expected_tryout_question_config (
 tryout_config_id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tryout_id uuid NOT NULL,
 theme varchar(255) NOT NULL, topic varchar(255) NOT NULL,
 no_of_questions integer NOT NULL CHECK(no_of_questions BETWEEN 1 AND 100), UNIQUE(tryout_id,theme,topic)
) ON COMMIT DROP;
CREATE TEMP TABLE expected_tryout_participants (
 tryout_participant_id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tryout_id uuid NOT NULL,
 user_id uuid NOT NULL, attempt_id uuid, UNIQUE(tryout_id,user_id)
) ON COMMIT DROP;
CREATE TEMP TABLE tryout_expected_fks(table_name text,column_name text,ref_table text,ref_column text) ON COMMIT DROP;
INSERT INTO tryout_expected_fks VALUES ('tryouts','school_id','schools','id'),('tryouts','created_by','profiles','id'),('tryouts','updated_by','profiles','id'),('tryout_question_set','tryout_id','tryouts','tryout_id'),('tryout_question_set','question_id','questions','id'),('tryout_question_set','question_version_id','question_versions','id'),('tryout_question_config','tryout_id','tryouts','tryout_id'),('tryout_participants','tryout_id','tryouts','tryout_id'),('tryout_participants','user_id','profiles','id'),('tryout_participants','attempt_id','exam_attempts','id');

-- Embedded BEFORE target creation in migration-school-tryouts.sql; not standalone.
-- Targets use base public.tryout_participants, explicitly approved; no rename/copy/fallback.
-- In the SAME session before the WHOLE migration: SET school_tryouts.source = 'in_place';
-- Use SET school_tryouts.source = 'fresh'; ONLY when no related storage exists.
DO $preflight$
#variable_conflict use_column
DECLARE mode text := current_setting('school_tryouts.source',true); r record; c record; actual record; target regclass;
BEGIN
 IF mode IS NULL OR mode NOT IN ('fresh','in_place') THEN
  RAISE EXCEPTION 'Explicit school_tryouts.source required: fresh or in_place' USING ERRCODE='55000',
   HINT='On the same connection run SET school_tryouts.source = ''in_place'' when public.tryouts exists, or SET school_tryouts.source = ''fresh'' only for empty storage. Then run the whole migration. No rename/drop/copy is performed.';
 END IF;
 IF mode='fresh' AND EXISTS(SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relname IN ('scheduled_tryouts','scheduled_tryout_users','tryouts','tryout_question_set','tryout_question_config','tryout_participants','tryout_recipients','school_tryout_events','school_tryout_question_set','school_tryout_question_config','school_tryout_recipients')) THEN
  RAISE EXCEPTION 'fresh conflicts with existing tryout relations' USING ERRCODE='55000',HINT='Use SET school_tryouts.source = ''in_place'' for reviewed public.tryouts and canonical children. Legacy/competing storage requires manual reviewed reconciliation.';
 END IF;
 IF mode='in_place' AND EXISTS(SELECT 1 FROM pg_class rel JOIN pg_namespace ns ON ns.oid=rel.relnamespace WHERE ns.nspname='public' AND rel.relname IN ('scheduled_tryouts','scheduled_tryout_users','school_tryout_events','school_tryout_question_set','school_tryout_question_config','school_tryout_recipients')) THEN
  RAISE EXCEPTION 'Competing tryout storage requires manual reviewed reconciliation' USING ERRCODE='55000',HINT='Preserve legacy scheduled_tryouts/scheduled_tryout_users and school snapshots, including history and consumers. No implicit source priority, rename/drop/copy or merge into public.tryouts.';
 END IF;
 IF mode='in_place' AND to_regclass('public.tryouts') IS NULL THEN
  RAISE EXCEPTION 'in_place requires public.tryouts canonical parent' USING ERRCODE='55000',HINT='No automatic fallback to scheduled_tryouts or school_tryout_events. Manual reviewed reconciliation required.';
 END IF;
 IF to_regclass('public.tryout_recipients') IS NOT NULL THEN
  RAISE EXCEPTION 'Competing tryout_recipients requires reviewed reconciliation' USING ERRCODE='55000',HINT='Approved target is public.tryout_participants from base DDL. Preserve both stores and their consumers; no rename/drop/copy/merge or empty replacement. Do not rerun destructive base migration.';
 END IF;
 -- No consumer rewrite is needed for base participants. Reject stale alternative strings,
 -- including common split dynamic names; arbitrary runtime/external SQL still needs review.
 IF EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
   WHERE n.nspname NOT IN ('pg_catalog','information_schema')
   AND p.prosrc ~* 'tryout' AND p.prosrc ~* 'recipient') THEN
  RAISE EXCEPTION 'Alternative recipient function references require review' USING ERRCODE='55000',
   HINT='Run diagnose-school-tryout-storage.sql; update reviewed consumers explicitly before retry. No blanket string replacement or compatibility view is provided.';
 END IF;
 FOR r IN SELECT * FROM (VALUES ('tryouts'),('tryout_question_set'),('tryout_question_config'),('tryout_participants')) v(name) LOOP
  target:=to_regclass('public.'||r.name);
  IF target IS NULL THEN CONTINUE; END IF;
  IF EXISTS(SELECT 1 FROM pg_class WHERE oid=target AND (relkind<>'r' OR relispartition OR relrowsecurity AND relforcerowsecurity))
   OR EXISTS(SELECT 1 FROM pg_trigger WHERE tgrelid=target AND NOT tgisinternal)
   OR EXISTS(SELECT 1 FROM pg_rewrite WHERE ev_class=target)
   OR EXISTS(SELECT 1 FROM pg_inherits WHERE inhrelid=target OR inhparent=target) THEN
   RAISE EXCEPTION 'Unsupported target behavior: public.%',r.name USING ERRCODE='55000',HINT='Review triggers, rules, forced RLS, partitions and inheritance manually. No source changes performed.';
  END IF;
  EXECUTE format('LOCK TABLE public.%I IN ACCESS EXCLUSIVE MODE',r.name);
  FOR c IN SELECT * FROM pg_attribute WHERE attrelid=to_regclass('pg_temp.expected_'||r.name) AND attnum>0 AND NOT attisdropped LOOP
   SELECT * INTO actual FROM pg_attribute WHERE attrelid=target AND attname=c.attname AND attnum>0 AND NOT attisdropped;
   IF NOT FOUND THEN
    IF r.name='tryouts' AND c.attname IN ('updated_at','updated_by') THEN CONTINUE; END IF;
    RAISE EXCEPTION 'Incompatible public.%: missing column %',r.name,c.attname USING ERRCODE='55000',HINT='Manual reviewed reconciliation required. Legacy id/label/TKA cannot be reinterpreted as canonical tryout_id/title. No rename/drop or alternate target.';
   END IF;
   IF (actual.atttypid<>c.atttypid AND NOT (c.atttypid='text'::regtype AND actual.atttypid='varchar'::regtype))
    OR (c.atttypid='varchar'::regtype AND actual.atttypmod<>-1 AND actual.atttypmod<c.atttypmod)
    OR actual.attgenerated<>'' OR actual.attidentity<>'' THEN
    RAISE EXCEPTION 'Incompatible public.%.% type/generation',r.name,c.attname USING ERRCODE='55000',HINT='No implicit casts, timestamp conversion or data replacement; manual reviewed reconciliation required.';
   END IF;
  END LOOP;
  IF EXISTS(SELECT 1 FROM pg_attribute a WHERE a.attrelid=target AND a.attnum>0 AND NOT a.attisdropped AND a.attnotnull AND NOT a.atthasdef AND a.attgenerated='' AND NOT EXISTS(SELECT 1 FROM pg_attribute e WHERE e.attrelid=to_regclass('pg_temp.expected_'||r.name) AND e.attname=a.attname)) THEN
   RAISE EXCEPTION 'Unsupported required extra column: public.%',r.name USING ERRCODE='55000';
  END IF;
  -- Existing foreign keys must retain canonical destinations and NO ACTION semantics.
  FOR c IN SELECT con.*,a.attname FROM pg_constraint con JOIN pg_attribute a ON a.attrelid=con.conrelid AND a.attnum=con.conkey[1] WHERE con.conrelid=target AND con.contype='f' LOOP
   IF cardinality(c.conkey)<>1 OR cardinality(c.confkey)<>1 OR c.confupdtype<>'a' OR c.confdeltype<>'a' OR c.condeferrable
    OR NOT EXISTS(SELECT 1 FROM pg_temp.tryout_expected_fks f JOIN pg_attribute a ON a.attrelid=to_regclass('public.'||f.ref_table) AND a.attname=f.ref_column AND a.attnum=c.confkey[1] WHERE f.table_name=r.name AND f.column_name=c.attname AND to_regclass('public.'||f.ref_table)=c.confrelid) AND NOT (r.name='tryouts' AND c.attname IN ('tka_code','tka_code1','tka_code2','tka_code3','tka_code4') AND c.confrelid=to_regclass('public.tka_configurations') AND EXISTS(SELECT 1 FROM pg_attribute WHERE attrelid=c.confrelid AND attname='tka_code' AND attnum=c.confkey[1])) THEN
    RAISE EXCEPTION 'Incompatible foreign key: public.%, %',r.name,c.conname USING ERRCODE='55000',HINT='Detail FKs must reference public.tryouts(tryout_id), not scheduled_tryouts or another parent; no implicit retargeting. Manual reviewed reconciliation required.';
   END IF;
  END LOOP;
  -- Additional CHECK logic is executable business behavior: accept only reviewed expressions.
  FOR c IN SELECT conname,regexp_replace(regexp_replace(pg_get_expr(conbin,conrelid),'::(character varying|text)(\[\])?','','g'),'[[:space:]()]','','g') expr FROM pg_constraint WHERE conrelid=target AND contype='c' LOOP
   IF NOT EXISTS(SELECT 1 FROM pg_constraint e WHERE e.conrelid=to_regclass('pg_temp.expected_'||r.name) AND e.contype='c' AND regexp_replace(regexp_replace(pg_get_expr(e.conbin,e.conrelid),'::(character varying|text)(\[\])?','','g'),'[[:space:]()]','','g')=c.expr) THEN
    RAISE EXCEPTION 'Unreviewed CHECK constraint: public.%, %',r.name,c.conname USING ERRCODE='55000';
   END IF;
  END LOOP;
 END LOOP;
END $preflight$;

CREATE TABLE IF NOT EXISTS public.tryouts (
 tryout_id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tryout_code varchar(20) NOT NULL, title varchar(255) NOT NULL,
 education_level text NOT NULL, subject text NOT NULL, grade integer NOT NULL,
 total_questions integer NOT NULL CHECK(total_questions BETWEEN 1 AND 100),
 start_at timestamp NOT NULL, deadline_at timestamp NOT NULL,
 CHECK(isfinite(start_at) AND isfinite(deadline_at) AND start_at<deadline_at),
 type text NOT NULL CHECK(type IN ('RANDOM','SET')),
 status text NOT NULL DEFAULT 'DRAFT' CHECK(status IN ('DRAFT','ACTIVE','EXPIRED','ARCHIVED')),
 school_id uuid REFERENCES public.schools(id),
 created_by uuid REFERENCES public.profiles(id), created_at timestamp NOT NULL DEFAULT (clock_timestamp() AT TIME ZONE 'Asia/Jakarta'),
 updated_by uuid REFERENCES public.profiles(id), updated_at timestamp NOT NULL DEFAULT (clock_timestamp() AT TIME ZONE 'Asia/Jakarta')
);
CREATE TABLE IF NOT EXISTS public.tryout_question_set (
 tryout_set_id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tryout_id uuid NOT NULL REFERENCES public.tryouts,
 set_code varchar(50) NOT NULL CHECK(length(btrim(set_code)) BETWEEN 1 AND 50),
 question_id uuid NOT NULL REFERENCES public.questions, question_version_id uuid NOT NULL REFERENCES public.question_versions,
 UNIQUE(tryout_id,set_code,question_id)
);
CREATE TABLE IF NOT EXISTS public.tryout_question_config (
 tryout_config_id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tryout_id uuid NOT NULL REFERENCES public.tryouts,
 theme varchar(255) NOT NULL, topic varchar(255) NOT NULL,
 no_of_questions integer NOT NULL CHECK(no_of_questions BETWEEN 1 AND 100), UNIQUE(tryout_id,theme,topic)
);
CREATE TABLE IF NOT EXISTS public.tryout_participants (
 tryout_participant_id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tryout_id uuid NOT NULL REFERENCES public.tryouts,
 user_id uuid NOT NULL REFERENCES public.profiles, attempt_id uuid REFERENCES public.exam_attempts, UNIQUE(tryout_id,user_id)
);

-- Add metadata only; preserve every existing value, including NULL tokens.
ALTER TABLE public.tryouts ADD COLUMN IF NOT EXISTS updated_by uuid REFERENCES public.profiles(id);
ALTER TABLE public.tryouts ADD COLUMN IF NOT EXISTS updated_at timestamp;
DO $upgrade$
#variable_conflict use_column
DECLARE r record; c record; a record; name text;
BEGIN
 FOR r IN SELECT * FROM (VALUES ('tryouts'),('tryout_question_set'),('tryout_question_config'),('tryout_participants')) v(name) LOOP
  -- Missing NOT NULL/PK/UNIQUE/CHECK constraints are added and validated, never data-fixed.
  FOR a IN SELECT attname FROM pg_attribute WHERE attrelid=to_regclass('pg_temp.expected_'||r.name) AND attnum>0 AND attnotnull LOOP
   IF r.name='tryouts' AND a.attname IN ('updated_at','school_id') THEN CONTINUE; END IF;
   EXECUTE format('ALTER TABLE public.%I ALTER COLUMN %I SET NOT NULL',r.name,a.attname);
  END LOOP;
  FOR c IN SELECT * FROM pg_constraint WHERE conrelid=to_regclass('pg_temp.expected_'||r.name) AND contype IN ('p','u','c') LOOP
   IF c.contype='p' AND EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid=to_regclass('public.'||r.name) AND contype='p' AND conkey<>c.conkey) THEN
    RAISE EXCEPTION 'Incompatible primary key: %',r.name USING ERRCODE='55000';
   END IF;
   IF NOT EXISTS(SELECT 1 FROM pg_constraint e WHERE e.conrelid=to_regclass('public.'||r.name) AND e.contype=c.contype AND CASE WHEN c.contype='c' THEN regexp_replace(regexp_replace(pg_get_expr(e.conbin,e.conrelid),'::(character varying|text)(\[\])?','','g'),'[[:space:]()]','','g')=regexp_replace(regexp_replace(pg_get_expr(c.conbin,c.conrelid),'::(character varying|text)(\[\])?','','g'),'[[:space:]()]','','g') ELSE (SELECT array_agg(attname ORDER BY ord) FROM unnest(e.conkey) WITH ORDINALITY k(num,ord) JOIN pg_attribute a ON a.attrelid=e.conrelid AND a.attnum=k.num)=(SELECT array_agg(attname ORDER BY ord) FROM unnest(c.conkey) WITH ORDINALITY k(num,ord) JOIN pg_attribute a ON a.attrelid=c.conrelid AND a.attnum=k.num) END) THEN
    name:='school_api_'||c.conname;
    EXECUTE format('ALTER TABLE public.%I ADD CONSTRAINT %I %s',r.name,name,pg_get_constraintdef(c.oid));
   END IF;
  END LOOP;
 END LOOP;
 FOR r IN SELECT * FROM pg_temp.tryout_expected_fks LOOP
  IF NOT EXISTS(SELECT 1 FROM pg_constraint c JOIN pg_attribute a ON a.attrelid=c.conrelid AND a.attnum=c.conkey[1] WHERE c.conrelid=to_regclass('public.'||r.table_name) AND c.contype='f' AND a.attname=r.column_name) THEN
   EXECUTE format('ALTER TABLE public.%I ADD CONSTRAINT %I FOREIGN KEY (%I) REFERENCES public.%I(%I)',r.table_name,'school_api_'||r.table_name||'_'||r.column_name||'_fk',r.column_name,r.ref_table,r.ref_column);
  END IF;
 END LOOP;
 FOR r IN SELECT conrelid::regclass AS tbl,conname FROM pg_constraint WHERE conrelid IN ('public.tryouts'::regclass,'public.tryout_question_set'::regclass,'public.tryout_question_config'::regclass,'public.tryout_participants'::regclass) AND NOT convalidated LOOP
  EXECUTE format('ALTER TABLE %s VALIDATE CONSTRAINT %I',r.tbl,r.conname);
 END LOOP;
END $upgrade$;
-- Defaults affect future writes only; no historical rows are updated.
ALTER TABLE public.tryouts ALTER COLUMN tryout_id SET DEFAULT gen_random_uuid(), ALTER COLUMN status SET DEFAULT 'DRAFT', ALTER COLUMN created_at SET DEFAULT (clock_timestamp() AT TIME ZONE 'Asia/Jakarta');
ALTER TABLE public.tryout_question_set ALTER COLUMN tryout_set_id SET DEFAULT gen_random_uuid();
ALTER TABLE public.tryout_question_config ALTER COLUMN tryout_config_id SET DEFAULT gen_random_uuid();
ALTER TABLE public.tryout_participants ALTER COLUMN tryout_participant_id SET DEFAULT gen_random_uuid();
-- Validate historical ownership/content without rewriting rows or requiring current versions.
DO $content$
#variable_conflict use_column
BEGIN
 IF EXISTS(SELECT 1 FROM public.tryout_question_set s JOIN public.question_versions v ON v.id=s.question_version_id WHERE v.question_id IS DISTINCT FROM s.question_id)
 OR EXISTS(SELECT 1 FROM public.tryout_participants r JOIN public.exam_attempts e ON e.id=r.attempt_id WHERE e.user_id IS DISTINCT FROM r.user_id)
 OR EXISTS(SELECT 1 FROM public.tryout_participants r JOIN public.profiles p ON p.id=r.user_id JOIN public.tryouts t USING(tryout_id) WHERE t.school_id IS NOT NULL AND p.school_id IS DISTINCT FROM t.school_id)
 OR EXISTS(SELECT 1 FROM public.tryouts t WHERE t.school_id IS NOT NULL AND (NOT EXISTS(SELECT 1 FROM public.subjects s WHERE s.subject_code=t.subject AND lower(s.education_level_id)=lower(t.education_level)) OR t.grade IS DISTINCT FROM CASE lower(t.education_level) WHEN 'sd' THEN 6 WHEN 'smp' THEN 9 WHEN 'sma' THEN 12 END
 OR CASE t.type WHEN 'SET' THEN (SELECT count(*) FROM public.tryout_question_set d WHERE d.tryout_id=t.tryout_id) ELSE (SELECT coalesce(sum(no_of_questions),0) FROM public.tryout_question_config d WHERE d.tryout_id=t.tryout_id) END NOT BETWEEN 1 AND t.total_questions
 OR (t.type='SET' AND EXISTS(SELECT 1 FROM public.tryout_question_config d WHERE d.tryout_id=t.tryout_id)) OR (t.type='RANDOM' AND EXISTS(SELECT 1 FROM public.tryout_question_set d WHERE d.tryout_id=t.tryout_id)))) THEN
  RAISE EXCEPTION 'Canonical content conflict; manual reviewed reconciliation required' USING ERRCODE='55000';
 END IF;
END $content$;
CREATE INDEX IF NOT EXISTS school_tryouts_list_idx ON public.tryouts(school_id,created_at DESC);
CREATE OR REPLACE FUNCTION private.tryout_school(p_school uuid DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE s uuid; r text;
BEGIN
 SELECT school_id,upper(btrim(account_type)) INTO s,r FROM public.profiles WHERE id=auth.uid() AND account_status='active';
 IF auth.uid() IS NULL OR r IS NULL OR r NOT IN ('SCHOOL','ADMIN') THEN RAISE EXCEPTION 'Akses sekolah diperlukan.' USING ERRCODE='42501'; END IF;
 IF r='ADMIN' THEN s:=coalesce(p_school,s);
 ELSIF p_school IS NOT NULL AND p_school IS DISTINCT FROM s THEN RAISE EXCEPTION 'Sekolah tidak diizinkan.' USING ERRCODE='42501'; END IF;
 IF s IS NULL OR NOT EXISTS(SELECT 1 FROM public.schools WHERE id=s AND status='active') THEN RAISE EXCEPTION 'Sekolah aktif diperlukan.' USING ERRCODE='42501'; END IF;
 RETURN s;
END $$;
-- Shared writer is private; replacement is transactional, including failed validation.
CREATE OR REPLACE FUNCTION private.tryout_write(p_id uuid,p_payload jsonb,p_token timestamp,p_school uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE s uuid:=private.tryout_school(p_school); a public.tryouts%ROWTYPE;
 aid uuid:=p_id; lvl text; g integer; n integer; starts timestamp; due timestamp; typ text; sub text;
 item jsonb; total integer:=0; qid uuid; vid uuid; cnt integer;
BEGIN
 IF p_id IS NOT NULL THEN
  SELECT * INTO a FROM public.tryouts WHERE tryout_id=p_id AND school_id=s FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Tryout tidak ditemukan.' USING ERRCODE='42501'; END IF;
  IF a.status='ARCHIVED' OR a.deadline_at<=clock_timestamp() AT TIME ZONE 'Asia/Jakarta' OR EXISTS(SELECT 1 FROM public.tryout_participants WHERE tryout_id=p_id) THEN
   RAISE EXCEPTION 'Hanya DRAFT sebelum deadline tanpa penerima dapat diubah.' USING ERRCODE='55000'; END IF;
  IF p_token IS NULL OR coalesce(a.updated_at,a.created_at) IS DISTINCT FROM p_token THEN RAISE EXCEPTION 'Tryout berubah. Buka ulang Detail.' USING ERRCODE='40001'; END IF;
 END IF;
 SELECT lower(t.education_level_id) INTO lvl FROM public.schools sc JOIN public.school_types t ON t.id=sc.school_type_id WHERE sc.id=s;
 g:=CASE lvl WHEN 'sd' THEN 6 WHEN 'smp' THEN 9 WHEN 'sma' THEN 12 END;
 n:=(p_payload->>'question_count')::integer; starts:=(p_payload->>'start_at')::timestamp; due:=(p_payload->>'deadline_at')::timestamp;
 typ:=p_payload->>'type'; sub:=p_payload->>'subject';
 IF jsonb_typeof(p_payload) IS DISTINCT FROM 'object' OR g IS NULL OR n IS NULL OR n NOT BETWEEN 1 AND 100
 OR starts IS NULL OR due IS NULL OR NOT isfinite(starts) OR NOT isfinite(due) OR starts>=due OR due<=clock_timestamp() AT TIME ZONE 'Asia/Jakarta'
 OR typ IS NULL OR typ NOT IN ('RANDOM','SET') OR length(btrim(coalesce(p_payload->>'title',''))) NOT BETWEEN 3 AND 255
 OR NOT EXISTS(SELECT 1 FROM public.subjects WHERE subject_code=sub AND lower(education_level_id)=lvl AND is_active) THEN
  RAISE EXCEPTION 'Judul, mapel, jumlah atau jadwal tidak valid.' USING ERRCODE='22023'; END IF;
 IF aid IS NULL THEN
  INSERT INTO public.tryouts(tryout_code,title,education_level,subject,grade,total_questions,start_at,deadline_at,type,school_id,created_by)
  VALUES(left(replace(gen_random_uuid()::text,'-',''),20),btrim(p_payload->>'title'),lvl,sub,g,n,starts,due,typ,s,auth.uid()) RETURNING tryout_id INTO aid;
 ELSE
  DELETE FROM public.tryout_question_set WHERE tryout_id=aid;
  DELETE FROM public.tryout_question_config WHERE tryout_id=aid;
 END IF;
 IF typ='RANDOM' THEN
  IF jsonb_typeof(p_payload->'config') IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'config harus array.' USING ERRCODE='22023'; END IF;
  FOR item IN SELECT value FROM jsonb_array_elements(p_payload->'config') LOOP
   cnt:=(item->>'no_of_questions')::integer;
   IF cnt IS NULL OR cnt NOT BETWEEN 1 AND 100 OR NOT EXISTS(SELECT 1 FROM public.subject_topics WHERE subject_code=sub AND theme=item->>'theme' AND topic=item->>'topic') THEN
    RAISE EXCEPTION 'Tema/topik atau jumlah konfigurasi tidak valid.' USING ERRCODE='22023'; END IF;
   INSERT INTO public.tryout_question_config(tryout_id,theme,topic,no_of_questions) VALUES(aid,item->>'theme',item->>'topic',cnt);
   total:=total+cnt;
  END LOOP;
 ELSE
  IF jsonb_typeof(p_payload->'questions') IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'questions harus array.' USING ERRCODE='22023'; END IF;
  FOR item IN SELECT value FROM jsonb_array_elements(p_payload->'questions') LOOP
   IF length(btrim(coalesce(item->>'set_code',''))) NOT BETWEEN 1 AND 50 THEN RAISE EXCEPTION 'set_code wajib 1..50 karakter.' USING ERRCODE='22023'; END IF;
   SELECT id INTO qid FROM public.questions WHERE id=(item->>'id')::uuid AND subject_code=sub AND lower(education_level_id)=lvl AND grade=g AND question_status='PUBLISHED' FOR SHARE;
   IF NOT FOUND THEN RAISE EXCEPTION 'Soal tidak tersedia untuk sekolah/mapel.' USING ERRCODE='22023'; END IF;
   SELECT id INTO vid FROM public.question_versions WHERE id=(item->>'question_version_id')::uuid AND question_id=qid AND is_current AND version_status='PUBLISHED' FOR SHARE;
   IF NOT FOUND THEN RAISE EXCEPTION 'Versi soal berubah. Cari ulang soal.' USING ERRCODE='22023'; END IF;
   INSERT INTO public.tryout_question_set(tryout_id,set_code,question_id,question_version_id) VALUES(aid,btrim(item->>'set_code'),qid,vid);
   total:=total+1;
  END LOOP;
 END IF;
 IF total<1 OR total>n THEN RAISE EXCEPTION 'Total detail seluruh set harus 1 sampai question_count.' USING ERRCODE='22023'; END IF;
 IF due<=clock_timestamp() AT TIME ZONE 'Asia/Jakarta' OR (p_id IS NOT NULL AND a.deadline_at<=clock_timestamp() AT TIME ZONE 'Asia/Jakarta') THEN RAISE EXCEPTION 'Deadline lewat selama validasi.' USING ERRCODE='55000'; END IF;
 UPDATE public.tryouts SET title=btrim(p_payload->>'title'),education_level=lvl,subject=sub,grade=g,total_questions=n,start_at=starts,deadline_at=due,type=typ,status='DRAFT',
 updated_by=auth.uid(),updated_at=greatest(clock_timestamp() AT TIME ZONE 'Asia/Jakarta',coalesce(a.updated_at,a.created_at,'-infinity'::timestamp)+interval '1 microsecond') WHERE tryout_id=aid;
 RETURN aid;
END $$;
CREATE OR REPLACE FUNCTION public.school_tryouts_create(p_payload jsonb,p_school_id uuid DEFAULT NULL)
RETURNS uuid LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog AS $$ SELECT private.tryout_write(NULL,p_payload,NULL,p_school_id) $$;
CREATE OR REPLACE FUNCTION public.school_tryouts_update(p_tryout_id uuid,p_payload jsonb,p_expected_updated_at timestamp,p_school_id uuid DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF p_tryout_id IS NULL THEN RAISE EXCEPTION 'tryout_id wajib.' USING ERRCODE='22023'; END IF;
 RETURN private.tryout_write(p_tryout_id,p_payload,p_expected_updated_at,p_school_id);
END $$;
CREATE OR REPLACE FUNCTION public.school_tryouts_mutate(p_tryout_id uuid,p_action text,p_user_id uuid DEFAULT NULL,p_confirm boolean DEFAULT false)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE a public.tryouts%ROWTYPE; s uuid;
BEGIN
 -- Authorize before taking a writer lock on another school's event.
 SELECT school_id INTO s FROM public.tryouts WHERE tryout_id=p_tryout_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Tryout tidak ditemukan.' USING ERRCODE='42501'; END IF;
 s:=private.tryout_school(s);
 SELECT * INTO a FROM public.tryouts WHERE tryout_id=p_tryout_id AND school_id=s FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Tryout tidak ditemukan.' USING ERRCODE='42501'; END IF;
 IF a.status='ARCHIVED' THEN RAISE EXCEPTION 'Arsip permanen.' USING ERRCODE='55000'; END IF;
 IF p_action='ARCHIVE' THEN
  IF p_confirm IS DISTINCT FROM true OR a.deadline_at>clock_timestamp() AT TIME ZONE 'Asia/Jakarta' THEN RAISE EXCEPTION 'Hanya EXPIRED dengan konfirmasi dapat diarsipkan.' USING ERRCODE='55000'; END IF;
  UPDATE public.tryouts SET status='ARCHIVED' WHERE tryout_id=p_tryout_id;
 ELSE
  IF p_action IS NULL OR p_action NOT IN ('ADD','REMOVE') THEN RAISE EXCEPTION 'Tindakan tidak valid.' USING ERRCODE='22023'; END IF;
  IF a.deadline_at<=clock_timestamp() AT TIME ZONE 'Asia/Jakarta' THEN RAISE EXCEPTION 'Deadline lewat.' USING ERRCODE='55000'; END IF;
  IF p_action='ADD' THEN
   PERFORM 1 FROM public.profiles WHERE id=p_user_id AND school_id=s AND upper(btrim(account_type))='STUDENT' AND account_status='active' FOR SHARE;
   IF NOT FOUND THEN RAISE EXCEPTION 'Siswa aktif bukan anggota sekolah.' USING ERRCODE='42501'; END IF;
  END IF;
  IF a.deadline_at<=clock_timestamp() AT TIME ZONE 'Asia/Jakarta' THEN RAISE EXCEPTION 'Deadline lewat selama lock.' USING ERRCODE='55000'; END IF;
  IF p_action='ADD' THEN
   INSERT INTO public.tryout_participants(tryout_id,user_id) VALUES(p_tryout_id,p_user_id) ON CONFLICT(tryout_id,user_id) DO NOTHING;
  ELSE DELETE FROM public.tryout_participants WHERE tryout_id=p_tryout_id AND user_id=p_user_id; END IF;
 END IF;
 UPDATE public.tryouts SET updated_by=auth.uid(),updated_at=greatest(clock_timestamp() AT TIME ZONE 'Asia/Jakarta',coalesce(a.updated_at,a.created_at)+interval '1 microsecond') WHERE tryout_id=p_tryout_id;
END $$;
CREATE OR REPLACE FUNCTION public.school_tryouts_workspace(p_school_id uuid DEFAULT NULL,p_tryout_id uuid DEFAULT NULL,p_search text DEFAULT '',p_subject text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE s uuid:=private.tryout_school(p_school_id); lvl text;
BEGIN
 SELECT lower(t.education_level_id) INTO lvl FROM public.schools sc JOIN public.school_types t ON t.id=sc.school_type_id WHERE sc.id=s;
 IF p_tryout_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.tryouts WHERE tryout_id=p_tryout_id AND school_id=s) THEN RAISE EXCEPTION 'Tryout tidak ditemukan.' USING ERRCODE='42501'; END IF;
 RETURN jsonb_build_object('school_id',s,'education_level',lvl,
 'subjects',coalesce((SELECT jsonb_agg(jsonb_build_object('code',subject_code,'name',name) ORDER BY name) FROM public.subjects WHERE lower(education_level_id)=lvl AND is_active),'[]'::jsonb),
 'topics',coalesce((SELECT jsonb_agg(jsonb_build_object('theme',theme,'topic',topic) ORDER BY theme,topic) FROM public.subject_topics WHERE subject_code=p_subject),'[]'::jsonb),
 'questions',coalesce((SELECT jsonb_agg(to_jsonb(x)) FROM (
  SELECT q.id,q.question_code,q.theme,q.topic,v.id AS question_version_id,v.question_text FROM public.questions q JOIN public.question_versions v ON v.question_id=q.id AND v.is_current AND v.version_status='PUBLISHED'
  WHERE q.subject_code=p_subject AND lower(q.education_level_id)=lvl AND q.grade=CASE lvl WHEN 'sd' THEN 6 WHEN 'smp' THEN 9 WHEN 'sma' THEN 12 END AND q.question_status='PUBLISHED'
  AND (q.question_code ILIKE '%'||left(coalesce(p_search,''),100)||'%' OR v.question_text ILIKE '%'||left(coalesce(p_search,''),100)||'%') ORDER BY q.question_code LIMIT 50) x),'[]'::jsonb),
 'tryouts',coalesce((SELECT jsonb_agg(to_jsonb(x) ORDER BY x.created_at DESC,x.tryout_id) FROM (
  SELECT a.tryout_id,a.tryout_code,a.title,a.education_level,a.subject,a.grade,a.total_questions,a.start_at,a.deadline_at,a.type,a.status,a.school_id,a.created_by,a.created_at,a.updated_by,coalesce(a.updated_at,a.created_at) AS updated_at,a.total_questions AS question_count,sub.name AS subject_name,
  CASE WHEN a.status='ARCHIVED' THEN 'ARCHIVED' WHEN a.deadline_at<=statement_timestamp() AT TIME ZONE 'Asia/Jakarta' THEN 'EXPIRED'
  WHEN EXISTS(SELECT 1 FROM public.tryout_participants r WHERE r.tryout_id=a.tryout_id) THEN 'ACTIVE' ELSE 'DRAFT' END AS effective_status
  FROM public.tryouts a LEFT JOIN public.subjects sub ON sub.subject_code=a.subject WHERE a.school_id=s) x),'[]'::jsonb),
 'config',coalesce((SELECT jsonb_agg(to_jsonb(c) ORDER BY theme,topic) FROM public.tryout_question_config c WHERE c.tryout_id=p_tryout_id),'[]'::jsonb),
 'selected_questions',coalesce((SELECT jsonb_agg(jsonb_build_object('id',q.id,'question_code',q.question_code,'theme',q.theme,'topic',q.topic,'question_text',v.question_text,'question_version_id',v.id,'set_code',x.set_code) ORDER BY x.set_code,q.question_code)
 FROM public.tryout_question_set x JOIN public.questions q ON q.id=x.question_id JOIN public.question_versions v ON v.id=x.question_version_id AND v.question_id=q.id WHERE x.tryout_id=p_tryout_id),'[]'::jsonb),
 'students',coalesce((SELECT jsonb_agg(jsonb_build_object('id',p.id,'full_name',p.full_name,'nisn',p.nisn,'assigned',r.user_id IS NOT NULL,
 'progress',CASE WHEN e.attempt_status='SUBMITTED' THEN 'Sudah Dikerjakan' WHEN e.attempt_status='IN_PROGRESS' THEN 'Sedang Dikerjakan' ELSE 'Belum Dikerjakan' END) ORDER BY p.full_name,p.id)
 FROM public.profiles p LEFT JOIN public.tryout_participants r ON r.user_id=p.id AND r.tryout_id=p_tryout_id LEFT JOIN public.exam_attempts e ON e.id=r.attempt_id AND e.user_id=p.id
 WHERE p.school_id=s AND upper(btrim(p.account_type))='STUDENT' AND (p.account_status='active' OR r.user_id IS NOT NULL)),'[]'::jsonb));
END $$;
ALTER TABLE public.tryouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tryout_question_set ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tryout_question_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tryout_participants ENABLE ROW LEVEL SECURITY;
REVOKE INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER ON TABLE public.tryouts,public.tryout_question_set,public.tryout_question_config,public.tryout_participants FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION private.tryout_school(uuid),private.tryout_write(uuid,jsonb,timestamp,uuid) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.school_tryouts_workspace(uuid,uuid,text,text),public.school_tryouts_create(jsonb,uuid),public.school_tryouts_update(uuid,jsonb,timestamp,uuid),public.school_tryouts_mutate(uuid,text,uuid,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.school_tryouts_workspace(uuid,uuid,text,text),public.school_tryouts_create(jsonb,uuid),public.school_tryouts_update(uuid,jsonb,timestamp,uuid),public.school_tryouts_mutate(uuid,text,uuid,boolean) TO authenticated;

NOTIFY pgrst,'reload schema';
COMMIT;
