-- RPC helper untuk performance test (hanya dapat dipanggil oleh SUPER ADMIN).
-- Jalankan secara manual melalui Supabase SQL Editor.

BEGIN;
SET LOCAL lock_timeout = '10s';
SET LOCAL statement_timeout = '120s';

CREATE OR REPLACE FUNCTION public.test_create_users(p_total_users integer)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, extensions
AS $$
DECLARE
  v_actor uuid := auth.uid();
  v_pw_hash text;
  v_created integer := 0;
  v_skipped integer := 0;
  v_new_ids uuid[];
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Silakan login terlebih dahulu.' USING ERRCODE = '42501';
  END IF;
  IF NOT COALESCE(private.is_super_admin(), false) THEN
    RAISE EXCEPTION 'Hanya super admin yang dapat menjalankan fungsi performance test.' USING ERRCODE = '42501';
  END IF;
  IF p_total_users IS NULL OR p_total_users < 1 OR p_total_users > 10000 THEN
    RAISE EXCEPTION 'p_total_users harus antara 1 dan 10000.' USING ERRCODE = '22023';
  END IF;

  -- Hitung bcrypt hash sekali agar pembuatan ribuan user cepat.
  v_pw_hash := crypt('2wsxZAQ!', gen_salt('bf'));

  WITH desired AS (
    SELECT
      gen_random_uuid() AS id,
      lpad(gs::text, 4, '0') AS seq,
      'test-user-' || lpad(gs::text, 4, '0') || '@jejakku.id' AS email,
      'Test User ' || lpad(gs::text, 4, '0') AS full_name,
      CASE WHEN random() < 0.5 THEN 'sd' ELSE 'smp' END AS edu_level
    FROM generate_series(1, p_total_users) AS gs
  ),
  to_insert AS (
    SELECT d.*
    FROM desired d
    WHERE NOT EXISTS (
      SELECT 1 FROM auth.users u WHERE lower(u.email) = lower(d.email)
    )
  ),
  inserted_auth AS (
    INSERT INTO auth.users (
      id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, is_sso_user
    )
    SELECT
      t.id,
      'authenticated',
      'authenticated',
      t.email,
      v_pw_hash,
      now(),
      jsonb_build_object('provider', 'email', 'providers', ARRAY['email']),
      jsonb_build_object('full_name', t.full_name, 'registration_method', 'independent'),
      now(),
      now(),
      '',
      '',
      false
    FROM to_insert t
    RETURNING id
  ),
  upserted_profiles AS (
    INSERT INTO public.profiles (
      id, full_name, account_type, is_managed, is_subscribed,
      education_level, education_level_locked_at, profile_completed, updated_at
    )
    SELECT
      t.id,
      t.full_name,
      'STUDENT',
      false,
      true,
      t.edu_level,
      now(),
      true,
      now()
    FROM to_insert t
    ON CONFLICT (id) DO UPDATE
    SET full_name = EXCLUDED.full_name,
        account_type = 'STUDENT',
        is_managed = false,
        is_subscribed = true,
        education_level = EXCLUDED.education_level,
        education_level_locked_at = COALESCE(public.profiles.education_level_locked_at, now()),
        profile_completed = true,
        updated_at = now()
    RETURNING id
  )
  SELECT array_agg(id) INTO v_new_ids FROM upserted_profiles;

  v_created := COALESCE(array_length(v_new_ids, 1), 0);
  v_skipped := p_total_users - v_created;

  RETURN jsonb_build_object(
    'success', true,
    'requested', p_total_users,
    'created', v_created,
    'skipped', v_skipped
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.test_destroy_users()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
DECLARE
  v_actor uuid := auth.uid();
  v_user_ids uuid[];
  v_attempt_ids uuid[];
  v_pet_ids uuid[];
  v_deleted_users integer := 0;
  v_deleted_attempts integer := 0;
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Silakan login terlebih dahulu.' USING ERRCODE = '42501';
  END IF;
  IF NOT COALESCE(private.is_super_admin(), false) THEN
    RAISE EXCEPTION 'Hanya super admin yang dapat menjalankan fungsi performance test.' USING ERRCODE = '42501';
  END IF;

  SELECT array_agg(u.id)
  INTO v_user_ids
  FROM auth.users u
  WHERE lower(u.email) ~ '^test-user-[0-9]+@jejakku\.id$';

  IF v_user_ids IS NULL OR array_length(v_user_ids, 1) IS NULL THEN
    RETURN jsonb_build_object(
      'success', true,
      'deleted_users', 0,
      'deleted_attempts', 0
    );
  END IF;

  SELECT COALESCE(array_agg(ea.id), ARRAY[]::uuid[])
  INTO v_attempt_ids
  FROM public.exam_attempts ea
  WHERE ea.user_id = ANY(v_user_ids);

  SELECT COALESCE(array_agg(vp.id), ARRAY[]::uuid[])
  INTO v_pet_ids
  FROM public.virtual_pets vp
  WHERE vp.user_id = ANY(v_user_ids);

  -- 1. Hapus data gamifikasi (private sessions & public tables) sebelum exam_attempts
  IF to_regclass('private.bossfight_sessions') IS NOT NULL THEN
    DELETE FROM private.bossfight_sessions
    WHERE user_id = ANY(v_user_ids) OR attempt_id = ANY(v_attempt_ids);
  END IF;
  IF to_regclass('private.mapadventure_sessions') IS NOT NULL THEN
    DELETE FROM private.mapadventure_sessions
    WHERE user_id = ANY(v_user_ids) OR attempt_id = ANY(v_attempt_ids);
  END IF;
  IF to_regclass('private.mapadventure_reads') IS NOT NULL THEN
    DELETE FROM private.mapadventure_reads
    WHERE user_id = ANY(v_user_ids);
  END IF;
  IF to_regclass('private.virtualpet_sessions') IS NOT NULL THEN
    DELETE FROM private.virtualpet_sessions
    WHERE user_id = ANY(v_user_ids) OR attempt_id = ANY(v_attempt_ids);
  END IF;
  IF to_regclass('private.virtualpet_decay') IS NOT NULL AND array_length(v_pet_ids, 1) > 0 THEN
    DELETE FROM private.virtualpet_decay
    WHERE pet_id = ANY(v_pet_ids);
  END IF;
  IF to_regclass('public.virtual_pet_items') IS NOT NULL AND array_length(v_pet_ids, 1) > 0 THEN
    DELETE FROM public.virtual_pet_items
    WHERE virtual_pet_id = ANY(v_pet_ids);
  END IF;
  IF to_regclass('public.virtual_pets') IS NOT NULL THEN
    DELETE FROM public.virtual_pets WHERE user_id = ANY(v_user_ids);
  END IF;
  IF to_regclass('public.map_adventure_topics') IS NOT NULL THEN
    DELETE FROM public.map_adventure_topics WHERE user_id = ANY(v_user_ids);
  END IF;
  IF to_regclass('public.map_adventure_themes') IS NOT NULL THEN
    DELETE FROM public.map_adventure_themes WHERE user_id = ANY(v_user_ids);
  END IF;
  IF to_regclass('public.map_adventure_status') IS NOT NULL THEN
    DELETE FROM public.map_adventure_status WHERE user_id = ANY(v_user_ids);
  END IF;
  IF to_regclass('public.map_adventure_tools') IS NOT NULL THEN
    DELETE FROM public.map_adventure_tools WHERE user_id = ANY(v_user_ids);
  END IF;
  IF to_regclass('public.map_adventure_logs') IS NOT NULL THEN
    DELETE FROM public.map_adventure_logs WHERE user_id = ANY(v_user_ids);
  END IF;
  IF to_regclass('public.user_wallet') IS NOT NULL THEN
    DELETE FROM public.user_wallet WHERE user_id = ANY(v_user_ids);
  END IF;
  IF to_regclass('public.gamification_log') IS NOT NULL THEN
    DELETE FROM public.gamification_log WHERE user_id = ANY(v_user_ids);
  END IF;
  IF to_regclass('public.gamification_league_members') IS NOT NULL THEN
    DELETE FROM public.gamification_league_members WHERE user_id = ANY(v_user_ids);
  END IF;

  -- 2. Hapus exam_attempts beserta turunannya
  IF array_length(v_attempt_ids, 1) > 0 THEN
    IF to_regclass('public.exam_attempt_answers') IS NOT NULL THEN
      DELETE FROM public.exam_attempt_answers WHERE attempt_id = ANY(v_attempt_ids);
    END IF;
    IF to_regclass('public.exam_attempt_questions') IS NOT NULL THEN
      DELETE FROM public.exam_attempt_questions WHERE attempt_id = ANY(v_attempt_ids);
    END IF;
    IF to_regclass('public.exam_attempt_subjects') IS NOT NULL THEN
      DELETE FROM public.exam_attempt_subjects WHERE attempt_id = ANY(v_attempt_ids);
    END IF;
  END IF;
  DELETE FROM public.exam_attempts
  WHERE id = ANY(v_attempt_ids) OR user_id = ANY(v_user_ids);
  GET DIAGNOSTICS v_deleted_attempts = ROW_COUNT;

  -- 3. Hapus user_settings & competency
  IF to_regclass('public.user_settings') IS NOT NULL THEN
    DELETE FROM public.user_settings WHERE user_id = ANY(v_user_ids);
  END IF;
  IF to_regclass('public.student_competency') IS NOT NULL THEN
    DELETE FROM public.student_competency WHERE user_id = ANY(v_user_ids);
  END IF;
  IF to_regclass('public.user_competency') IS NOT NULL THEN
    DELETE FROM public.user_competency WHERE user_id = ANY(v_user_ids);
  END IF;

  -- 4. Hapus profil & akun auth.users
  DELETE FROM public.profiles WHERE id = ANY(v_user_ids);
  DELETE FROM auth.users WHERE id = ANY(v_user_ids);
  GET DIAGNOSTICS v_deleted_users = ROW_COUNT;

  RETURN jsonb_build_object(
    'success', true,
    'deleted_users', v_deleted_users,
    'deleted_attempts', v_deleted_attempts
  );
END;
$$;

REVOKE ALL ON FUNCTION public.test_create_users(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.test_create_users(integer) TO authenticated;
REVOKE ALL ON FUNCTION public.test_destroy_users() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.test_destroy_users() TO authenticated;

NOTIFY pgrst, 'reload schema';

COMMIT;
