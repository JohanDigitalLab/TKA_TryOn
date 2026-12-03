-- Pending manual deployment only; never run automatically against live databases.
-- Destructive ONLY for either exact reviewed legacy pair below (repository or live).
-- All legacy rows are discarded, NOT converted across timestamp semantics. Backup first.
-- Non-idempotent: new/unknown schemas and textual function references fail closed.
-- Execute the WHOLE file atomically. On any error issue ROLLBACK on this connection.
BEGIN;

-- Only the exact reviewed RPC can cross the textual dependency guard.
-- PLpgSQL resolves tables on invocation; replacement and table DDL commit atomically.
DO $integrate_actions$
DECLARE
  original_body constant text := $original$
DECLARE
  v_user_id uuid := auth.uid();
  v_result jsonb;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Silakan login terlebih dahulu.' USING ERRCODE = '42501';
  END IF;
  IF p_kind IS NULL OR p_kind NOT IN ('ASSIGNMENT', 'SCHEDULED_TRYOUT') OR p_page IS NULL OR p_page < 1 THEN
    RAISE EXCEPTION 'Jenis atau halaman tidak valid.' USING ERRCODE = '22023';
  END IF;

  IF p_kind = 'ASSIGNMENT' THEN
    WITH filtered AS (
      SELECT a.id, a.subject_name, a.deadline AS event_at
      FROM public.exam_attempts a
      WHERE a.user_id = v_user_id
        AND a.attempt_type = 'ASSIGNMENT'
        AND a.status IN ('NOT_STARTED', 'IN_PROGRESS')
        AND a.deadline_at > now()
    ), paged AS (
      SELECT * FROM filtered ORDER BY event_at, id
      LIMIT 5 OFFSET ((p_page::bigint - 1) * 5)
    )
    SELECT jsonb_build_object(
      'total', (SELECT count(*) FROM filtered),
      'rows', COALESCE((SELECT jsonb_agg(to_jsonb(p) ORDER BY p.event_at, p.id) FROM paged p), '[]'::jsonb)
    ) INTO v_result;
  ELSE
    WITH filtered AS (
      SELECT s.id,
        COALESCE((
          SELECT string_agg(subjects.subject_name, ', ' ORDER BY subjects.position)
          FROM (
            SELECT c.subject_name, min(codes.position) AS position
            FROM unnest(ARRAY[s.tka_code1, s.tka_code2, s.tka_code3, s.tka_code4, s.tka_code5])
              WITH ORDINALITY AS codes(code, position)
            JOIN public.tka_configurations c ON c.tka_code = codes.code
            GROUP BY c.subject_name
          ) subjects
        ), '-') AS subject_name,
        s.start_at AT TIME ZONE 'Asia/Jakarta' AS event_at
      FROM public.tryouts s
      WHERE s.deadline_at > (now() AT TIME ZONE 'Asia/Jakarta')
        AND EXISTS (
          SELECT 1 FROM public.scheduled_tryout_users u
          WHERE u.scheduled_tryouts = s.id AND u.user_id = v_user_id
        )
    ), paged AS (
      SELECT * FROM filtered ORDER BY event_at, id
      LIMIT 5 OFFSET ((p_page::bigint - 1) * 5)
    )
    SELECT jsonb_build_object(
      'total', (SELECT count(*) FROM filtered),
      'rows', COALESCE((SELECT jsonb_agg(to_jsonb(p) ORDER BY p.event_at, p.id) FROM paged p), '[]'::jsonb)
    ) INTO v_result;
  END IF;
  RETURN v_result;
END;
$original$;
  -- Reviewed user-supplied live variant; retain internal spelling/spacing exactly.
  live_body constant text := replace(replace(replace(replace(replace(original_body,
    'a.deadline AS event_at', 'a.deadline_at AS event_at'),
    'a.status IN', 'a.attempt_status IN'),
    'SELECT c.subject_name, min(codes.position) AS position',
    'SELECT d.name as subject_name, min(codes.position) AS position'),
    'JOIN public.tka_configurations c ON c.tka_code = codes.code',
    E'JOIN public.tka_configurations c ON c.tka_code = codes.code\n            JOIN public.subjects d on d.subject_code=c.subject_code'),
    'GROUP BY c.subject_name', 'GROUP BY d.name');
  updated_body constant text := $updated$
DECLARE
  v_user_id uuid := auth.uid();
  v_result jsonb;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Silakan login terlebih dahulu.' USING ERRCODE = '42501';
  END IF;
  IF p_kind IS NULL OR p_kind NOT IN ('ASSIGNMENT', 'SCHEDULED_TRYOUT') OR p_page IS NULL OR p_page < 1 THEN
    RAISE EXCEPTION 'Jenis atau halaman tidak valid.' USING ERRCODE = '22023';
  END IF;

  IF p_kind = 'ASSIGNMENT' THEN
    WITH filtered AS (
      SELECT a.id, a.subject_name, a.deadline_at AS event_at
      FROM public.exam_attempts a
      WHERE a.user_id = v_user_id
        AND a.attempt_type = 'ASSIGNMENT'
        AND a.attempt_status IN ('NOT_STARTED', 'IN_PROGRESS')
        AND a.deadline_at > now()
    ), paged AS (
      SELECT * FROM filtered ORDER BY event_at, id
      LIMIT 5 OFFSET ((p_page::bigint - 1) * 5)
    )
    SELECT jsonb_build_object(
      'total', (SELECT count(*) FROM filtered),
      'rows', COALESCE((SELECT jsonb_agg(to_jsonb(p) ORDER BY p.event_at, p.id) FROM paged p), '[]'::jsonb)
    ) INTO v_result;
  ELSE
    WITH filtered AS (
      SELECT s.tryout_id AS id,
        COALESCE((
          SELECT string_agg(subjects.subject_name, ', ' ORDER BY subjects.position)
          FROM (
            SELECT d.name as subject_name, min(codes.position) AS position
            FROM unnest(ARRAY[s.tka_code, s.tka_code1, s.tka_code2, s.tka_code3, s.tka_code4])
              WITH ORDINALITY AS codes(code, position)
            JOIN public.tka_configurations c ON c.tka_code = codes.code
            JOIN public.subjects d on d.subject_code=c.subject_code
            GROUP BY d.name
          ) subjects
        ), '-') AS subject_name,
        s.start_at AT TIME ZONE 'Asia/Jakarta' AS event_at
      FROM public.tryouts s
      WHERE s.status = 'ACTIVE'
        AND s.deadline_at > (now() AT TIME ZONE 'Asia/Jakarta')
        AND EXISTS (
          SELECT 1 FROM public.tryout_participants u
          WHERE u.tryout_id = s.tryout_id AND u.user_id = v_user_id
        )
    ), paged AS (
      SELECT * FROM filtered ORDER BY event_at, id
      LIMIT 5 OFFSET ((p_page::bigint - 1) * 5)
    )
    SELECT jsonb_build_object(
      'total', (SELECT count(*) FROM filtered),
      'rows', COALESCE((SELECT jsonb_agg(to_jsonb(p) ORDER BY p.event_at, p.id) FROM paged p), '[]'::jsonb)
    ) INTO v_result;
  END IF;
  RETURN v_result;
END;
$updated$;
  rpc oid := to_regprocedure('public.get_mstudent_actions(text,integer)');
  known_bodies text[];
  actual_body text;
  checks jsonb;
  failed text;
  body_detail jsonb;
BEGIN
  IF rpc IS NULL THEN RETURN; END IF;
  -- Normalize transport line endings on BOTH sides, including the derived JOIN.
  -- Do not collapse internal spaces, tabs, comments, or change literal spelling.
  SELECT array_agg(btrim(replace(replace(body, E'\r\n', E'\n'), E'\r', E'\n'), E' \t\n'))
    INTO known_bodies FROM unnest(ARRAY[original_body, live_body, updated_body]) AS bodies(body);
  SELECT btrim(replace(replace(p.prosrc, E'\r\n', E'\n'), E'\r', E'\n'), E' \t\n'),
    jsonb_build_object(
      'language', l.lanname='plpgsql', 'kind', p.prokind='f',
      'return_type', p.prorettype='jsonb'::regtype, 'return_set', NOT p.proretset,
      'argument_names', p.proargnames=ARRAY['p_kind','p_page']::text[],
      'default_count', p.pronargdefaults=1, 'default_expression', pg_get_expr(p.proargdefaults,0)='1',
      'security_definer', p.prosecdef, 'stable', p.provolatile='s', 'not_leakproof', NOT p.proleakproof,
      'search_path', p.proconfig IN (ARRAY['search_path=pg_catalog']::text[], ARRAY['search_path="pg_catalog"']::text[])),
    jsonb_build_object('raw_md5', md5(p.prosrc), 'raw_bytes', octet_length(p.prosrc),
      'crlf', (length(p.prosrc)-length(replace(p.prosrc,E'\r\n','')))/2,
      'cr', length(p.prosrc)-length(replace(p.prosrc,E'\r','')),
      'lf', length(p.prosrc)-length(replace(p.prosrc,E'\n','')))
    INTO actual_body, checks, body_detail
    FROM pg_proc p JOIN pg_language l ON l.oid=p.prolang WHERE p.oid=rpc;
  checks := checks || jsonb_build_object('known_body', actual_body=ANY(known_bodies));
  SELECT string_agg(key, ', ' ORDER BY key) INTO failed
    FROM jsonb_each(checks) WHERE value IS DISTINCT FROM 'true'::jsonb;
  IF failed IS NOT NULL THEN
    RAISE EXCEPTION 'Unknown get_mstudent_actions definition/contract; manual integration required'
      USING DETAIL = jsonb_build_object('failed_predicates', failed, 'predicates', checks,
        'body', body_detail || jsonb_build_object('normalized_md5', md5(actual_body)),
        'known_normalized_md5', (SELECT jsonb_agg(md5(body)) FROM unnest(known_bodies) AS bodies(body)))::text;
  END IF;
  -- Retains owner and custom ACL; enforce the existing client-access contract.
  EXECUTE 'CREATE OR REPLACE FUNCTION public.get_mstudent_actions(p_kind text, p_page integer DEFAULT 1)
    RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS '
    || quote_literal(updated_body);
  REVOKE ALL ON FUNCTION public.get_mstudent_actions(text,integer) FROM PUBLIC, anon;
  GRANT EXECUTE ON FUNCTION public.get_mstudent_actions(text,integer) TO authenticated;
END;
$integrate_actions$;

DO $preflight$
DECLARE
  item record;
  actual jsonb;
  expected jsonb;
  expected_live jsonb;
  relation_oid oid;
  refs text;
BEGIN
  -- Refuse every new-table collision before touching legacy data (also protects reruns).
  FOR item IN SELECT unnest(ARRAY['assignments', 'assignment_question_set',
    'assignment_question_config', 'assignment_recipients', 'tryout_question_set',
    'tryout_question_config', 'tryout_participants', 'tryouts']) AS name
  LOOP
    IF to_regclass('public.' || item.name) IS NOT NULL THEN
      RAISE EXCEPTION 'New table collision: public.%; nothing may be replaced', item.name USING ERRCODE = '42P07';
    END IF;
  END LOOP;

  -- SQL/PLpgSQL string bodies can reference tables without catalog dependencies.
  -- Conservative textual audit: even comments/dynamic SQL mentions require manual review.
  SELECT string_agg(p.oid::regprocedure::text, ', ' ORDER BY p.oid)
    INTO refs
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname NOT IN ('pg_catalog', 'information_schema')
      AND p.prosrc ~* '\mscheduled_tryouts\M|\mscheduled_tryout_users\M'
      -- Only the exact body and metadata verified above are exempt.
      AND p.oid <> COALESCE(to_regprocedure('public.get_mstudent_actions(text,integer)')::oid, 0);
  IF refs IS NOT NULL THEN
    RAISE EXCEPTION 'Legacy textual function references require separate integration before deployment: %', refs;
  END IF;

  IF (to_regclass('public.tryouts') IS NULL) <>
     (to_regclass('public.scheduled_tryout_users') IS NULL) THEN
    RAISE EXCEPTION 'Incomplete legacy pair; manual schema audit required';
  END IF;
  IF to_regclass('public.tryouts') IS NULL THEN
    RETURN;
  END IF;

  -- Lock child then parent so validated structures/data cannot change before DROP.
  LOCK TABLE public.scheduled_tryout_users, public.tryouts IN ACCESS EXCLUSIVE MODE;
  FOR item IN SELECT * FROM (VALUES
    ('scheduled_tryouts', '["id|uuid|true|gen_random_uuid()","tryout_code|character varying(50)|true|","label|character varying(255)|true|","description|text|false|","start_at|timestamp without time zone|true|","deadline|timestamp without time zone|true|","school_uid|uuid|true|","tka_code1|character varying(50)|true|","tka_code2|character varying(50)|false|","tka_code3|character varying(50)|false|","tka_code4|character varying(50)|false|","tka_code5|character varying(50)|false|"]', '["PRIMARY KEY (id)","UNIQUE (tryout_code)"]'),
    ('scheduled_tryout_users', '["id|uuid|true|gen_random_uuid()","scheduled_tryouts|uuid|true|","user_id|uuid|true|"]', '["PRIMARY KEY (id)"]')
  ) AS legacy(name, columns_json, constraints_json)
  LOOP
    relation_oid := to_regclass('public.' || item.name);
    IF NOT EXISTS (SELECT 1 FROM pg_class WHERE oid = relation_oid AND relkind = 'r' AND NOT relispartition) THEN
      RAISE EXCEPTION 'Unknown legacy relation kind: %', item.name;
    END IF;
    SELECT jsonb_agg(a.attname || '|' || format_type(a.atttypid,a.atttypmod) || '|' ||
      a.attnotnull::text || '|' || COALESCE(pg_get_expr(d.adbin,d.adrelid), '') ORDER BY a.attnum)
      INTO actual FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
      WHERE a.attrelid=relation_oid AND a.attnum>0 AND NOT a.attisdropped;
    expected := item.columns_json::jsonb;
    -- Two complete reviewed signatures, never independent name/type alternatives.
    -- Live catalog differs ONLY in both timestamp types and deadline_at spelling.
    expected_live := CASE WHEN item.name = 'scheduled_tryouts' THEN
      replace(replace(item.columns_json,
        'start_at|timestamp without time zone|', 'start_at|timestamp with time zone|'),
        'deadline|timestamp without time zone|', 'deadline_at|timestamp with time zone|')::jsonb
      ELSE expected END;
    IF actual IS DISTINCT FROM expected AND actual IS DISTINCT FROM expected_live THEN
      RAISE EXCEPTION 'Unknown/new legacy structure: public.%; refusing destructive replacement', item.name
        USING DETAIL = jsonb_build_object('relation', 'public.' || item.name,
          'format', 'ordered name|type|not_null|default',
          'expected', expected, 'expected_live', expected_live, 'actual', actual)::text;
    END IF;
    SELECT jsonb_agg(pg_get_constraintdef(oid) ORDER BY pg_get_constraintdef(oid))
      INTO actual FROM pg_constraint WHERE conrelid=relation_oid AND contype <> 'n';
    IF actual IS DISTINCT FROM item.constraints_json::jsonb THEN
      RAISE EXCEPTION 'Unknown legacy constraints: public.%', item.name
        USING DETAIL = jsonb_build_object('relation', 'public.' || item.name,
          'format', 'sorted pg_get_constraintdef excluding contype=n',
          'expected', item.constraints_json::jsonb, 'actual', actual)::text;
    END IF;
    IF EXISTS (SELECT 1 FROM pg_attribute WHERE attrelid=relation_oid AND attnum>0
        AND NOT attisdropped AND (attidentity <> '' OR attgenerated <> '')) THEN
      RAISE EXCEPTION 'Unknown legacy identity/generated columns: public.%', item.name;
    END IF;
    IF EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid=relation_oid)
      OR EXISTS (SELECT 1 FROM pg_inherits WHERE inhparent=relation_oid OR inhrelid=relation_oid) THEN
      RAISE EXCEPTION 'Unknown legacy triggers/inheritance: public.%', item.name;
    END IF;
  END LOOP;

  -- Authorized legacy objects ONLY. Unknown dependent objects cause an error and rollback.
  DROP TABLE public.scheduled_tryout_users RESTRICT;
  DROP TABLE public.tryouts RESTRICT;
END;
$preflight$;

CREATE TABLE public.assignments (
  assignment_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title varchar(255) NOT NULL UNIQUE,
  education_level varchar(10) NOT NULL,
  subject varchar(20) NOT NULL,
  grade integer NOT NULL,
  total_questions integer NOT NULL,
  due_at timestamp without time zone NOT NULL,
  type varchar(10) NOT NULL DEFAULT 'RANDOM' CHECK (type IN ('RANDOM', 'SET')),
  status varchar(50) NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'ACTIVE', 'EXPIRED', 'ARCHIVED')),
  school_id uuid NOT NULL REFERENCES public.schools(id),
  created_by uuid REFERENCES public.profiles(id),
  created_at timestamp without time zone NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES public.profiles(id),
  updated_at timestamp without time zone
);

CREATE TABLE public.assignment_question_set (
  assignment_set_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id uuid NOT NULL REFERENCES public.assignments(assignment_id),
  question_id uuid NOT NULL REFERENCES public.questions(id),
  question_version_id uuid NOT NULL REFERENCES public.question_versions(id),
  UNIQUE (assignment_id, question_id, question_version_id)
);

CREATE TABLE public.assignment_question_config (
  assignment_config_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id uuid NOT NULL REFERENCES public.assignments(assignment_id),
  theme varchar(255) NOT NULL,
  topic varchar(255) NOT NULL,
  no_of_questions integer NOT NULL DEFAULT 1,
  UNIQUE (assignment_id, theme, topic)
);

CREATE TABLE public.assignment_recipients (
  assignment_recipient_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id uuid NOT NULL REFERENCES public.assignments(assignment_id),
  user_id uuid NOT NULL REFERENCES public.profiles(id),
  attempt_id uuid REFERENCES public.exam_attempts(id),
  UNIQUE (assignment_id, user_id)
);

CREATE TABLE public.tryouts (
  tryout_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tryout_code varchar(20) NOT NULL,
  title varchar(255) NOT NULL UNIQUE,
  education_level varchar(10) NOT NULL,
  subject varchar(20) NOT NULL,
  grade integer NOT NULL,
  total_questions integer NOT NULL,
  start_at timestamp without time zone NOT NULL,
  deadline_at timestamp without time zone NOT NULL,
  type varchar(10) NOT NULL DEFAULT 'RANDOM' CHECK (type IN ('RANDOM', 'SET')),
  status varchar(50) NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'ACTIVE', 'EXPIRED', 'ARCHIVED')),
  school_id uuid REFERENCES public.schools(id),
  tka_code varchar(50) REFERENCES public.tka_configurations(tka_code),
  tka_code1 varchar(50) REFERENCES public.tka_configurations(tka_code),
  tka_code2 varchar(50) REFERENCES public.tka_configurations(tka_code),
  tka_code3 varchar(50) REFERENCES public.tka_configurations(tka_code),
  tka_code4 varchar(50) REFERENCES public.tka_configurations(tka_code),
  created_by uuid REFERENCES public.profiles(id),
  created_at timestamp without time zone NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES public.profiles(id),
  updated_at timestamp without time zone
);

CREATE TABLE public.tryout_question_set (
  tryout_set_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tryout_id uuid NOT NULL REFERENCES public.tryouts(tryout_id),
  set_code varchar(50) NOT NULL DEFAULT 'DEFAULT',
  question_id uuid NOT NULL REFERENCES public.questions(id),
  question_version_id uuid NOT NULL REFERENCES public.question_versions(id),
  UNIQUE (tryout_id, set_code, question_id, question_version_id)
);

CREATE TABLE public.tryout_question_config (
  tryout_config_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tryout_id uuid NOT NULL REFERENCES public.tryouts(tryout_id),
  theme varchar(255) NOT NULL,
  topic varchar(255) NOT NULL,
  no_of_questions integer NOT NULL DEFAULT 1,
  UNIQUE (tryout_id, theme, topic)
);

CREATE TABLE public.tryout_participants (
  tryout_participant_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tryout_id uuid NOT NULL REFERENCES public.tryouts(tryout_id),
  user_id uuid NOT NULL REFERENCES public.profiles(id),
  attempt_id uuid REFERENCES public.exam_attempts(id),
  UNIQUE (tryout_id, user_id)
);

-- No policies: backend/admin only until application access is explicitly designed.
-- All foreign keys intentionally retain PostgreSQL NO ACTION delete/update defaults.
ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignment_question_set ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignment_question_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignment_recipients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tryouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tryout_question_set ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tryout_question_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tryout_participants ENABLE ROW LEVEL SECURITY;

REVOKE ALL PRIVILEGES ON TABLE
  public.assignments, public.assignment_question_set, public.assignment_question_config,
  public.assignment_recipients, public.tryouts, public.tryout_question_set,
  public.tryout_question_config, public.tryout_participants
FROM PUBLIC, anon, authenticated;

COMMIT;
