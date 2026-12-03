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
