-- Read-only SQL Editor inventory. Run WHOLE file; no credentials or row payloads returned.
-- Save all result sets for DBA review before migration-school-tryouts.sql.
BEGIN TRANSACTION READ ONLY;
SELECT current_database() database_name, current_user reviewer, version() postgres_version;
-- Counts only, no student identifiers. SQL Editor displays these in messages/notices.
DO $counts$
DECLARE name text; total bigint;
BEGIN
 FOREACH name IN ARRAY ARRAY['tryouts','tryout_participants','tryout_recipients','exam_attempts'] LOOP
  IF EXISTS(SELECT 1 FROM pg_class WHERE oid=to_regclass('public.'||name) AND relkind='r') THEN
   EXECUTE format('SELECT count(*) FROM public.%I',name) INTO total;
   RAISE NOTICE 'public.% rows=%',name,total;
  END IF;
 END LOOP;
END $counts$;
SELECT c.oid, n.nspname schema_name,c.relname,c.relkind,c.relowner::regrole owner,
 c.relrowsecurity,c.relforcerowsecurity,c.relacl,
 CASE WHEN c.relkind='v' THEN pg_get_viewdef(c.oid,true) END view_definition
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname='public' AND (c.relname LIKE '%tryout%' OR c.relname IN ('exam_attempts','profiles'))
ORDER BY c.relname;
SELECT a.attrelid::regclass relation,a.attnum,a.attname,format_type(a.atttypid,a.atttypmod) type,
 a.attnotnull,a.attidentity,a.attgenerated,a.attacl,pg_get_expr(d.adbin,d.adrelid) default_expression
FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
WHERE a.attrelid IN (to_regclass('public.tryouts'),to_regclass('public.tryout_participants'),to_regclass('public.tryout_recipients'))
 AND a.attnum>0 AND NOT a.attisdropped ORDER BY a.attrelid,a.attnum;
SELECT oid,conrelid::regclass relation,confrelid::regclass referenced_relation,conname,convalidated,
 pg_get_constraintdef(oid) definition FROM pg_constraint
WHERE conrelid IN (to_regclass('public.tryouts'),to_regclass('public.tryout_participants'),to_regclass('public.tryout_recipients'))
 OR confrelid IN (to_regclass('public.tryouts'),to_regclass('public.tryout_participants'),to_regclass('public.tryout_recipients')) ORDER BY oid;
SELECT polrelid::regclass relation,polname,polcmd,polroles,polpermissive,
 pg_get_expr(polqual,polrelid) using_expression,pg_get_expr(polwithcheck,polrelid) check_expression
FROM pg_policy WHERE polrelid IN (to_regclass('public.tryouts'),to_regclass('public.tryout_participants'),to_regclass('public.tryout_recipients'));
SELECT tgrelid::regclass relation,tgname,tgisinternal,pg_get_triggerdef(oid) definition FROM pg_trigger
WHERE tgrelid IN (to_regclass('public.tryouts'),to_regclass('public.tryout_participants'),to_regclass('public.tryout_recipients'));
-- Broad tokens also flag common concatenated/dynamic names; inspect full body, not just a blind replace.
SELECT p.oid::regprocedure consumer,n.nspname,p.proowner::regrole owner,l.lanname,p.prosecdef,p.proconfig,p.proacl,p.prosrc
FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_language l ON l.oid=p.prolang
WHERE n.nspname NOT IN ('pg_catalog','information_schema')
 AND (p.prosrc ~* 'tryout' OR p.prosrc ~* 'participant|recipient') ORDER BY p.oid;
SELECT d.refobjid::regclass referenced_relation,pg_describe_object(d.classid,d.objid,d.objsubid) consumer,d.deptype
FROM pg_depend d WHERE d.refclassid='pg_class'::regclass
 AND d.refobjid IN (to_regclass('public.tryouts'),to_regclass('public.tryout_participants'),to_regclass('public.tryout_recipients'))
ORDER BY d.refobjid,consumer;
SELECT schemaname,tablename,rulename,definition FROM pg_rules
WHERE definition ~* 'tryout|participant|recipient';
SELECT schemaname,viewname,definition FROM pg_views
WHERE schemaname NOT IN ('pg_catalog','information_schema') AND definition ~* 'tryout|participant|recipient';
SELECT schemaname,matviewname,definition FROM pg_matviews
WHERE definition ~* 'tryout|participant|recipient';
SELECT pubname,schemaname,tablename FROM pg_publication_tables WHERE tablename LIKE '%tryout%';
COMMIT;
-- If structure differs: provide the relevant result sets, especially columns, FKs and consumer bodies.
-- Arbitrarily generated runtime identifiers/external clients cannot be proven absent by catalog SQL.
