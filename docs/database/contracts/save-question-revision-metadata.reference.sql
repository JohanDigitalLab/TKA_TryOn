-- REFERENCE ONLY / BELUM DITERAPKAN. Bukan migrasi atau izin eksekusi.
-- Adapted from Git 4361646; inspect schema/grants/RLS and owner workflow before deployment.
-- Apply capability only in same reviewed deployment as this exact revision definition.
-- Existing columns required: questions.theme/topic; question_versions.clue/estimate_minutes.
-- Does NOT bootstrap columns, dependencies, or grants of the existing revision function.

CREATE OR REPLACE FUNCTION public.save_question_revision(p_question_id uuid, p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'private'
 SET statement_timeout TO '120s'
AS $function$
DECLARE
    v_uid uuid := auth.uid();
    v_question public.questions%ROWTYPE;
    v_current public.question_versions%ROWTYPE;
    v_version_id uuid := gen_random_uuid();
    v_stimulus_id uuid;
    v_version_number integer;
    v_option jsonb;
    v_item jsonb;
    v_stimulus jsonb;
    v_index integer := 0;
    v_correct_count integer := 0;
    v_item_count integer := 0;
    v_option_count integer := 0;
    v_option_code text;
    v_option_text text;
    v_category text;
    v_stimulus_type text;
    v_usage_rights text;
    v_content_hash text;
    v_estimate_minutes numeric := 2;
BEGIN
    -- Identitas dan sesi.
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Silakan login terlebih dahulu.'
            USING ERRCODE = '28000';
    END IF;

    -- Hak edit diperiksa di backend.
    IF NOT private.has_admin_permission('bank_soal.edit') THEN
        RAISE EXCEPTION 'Akses ditolak. Permission bank_soal.edit diperlukan.'
            USING ERRCODE = '42501';
    END IF;

    -- Profil harus aktif.
    IF NOT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = v_uid
          AND account_status = 'active'
    ) THEN
        RAISE EXCEPTION 'Profil pengguna tidak aktif atau belum tersedia.'
            USING ERRCODE = '42501';
    END IF;

    IF p_question_id IS NULL OR p_payload IS NULL
       OR jsonb_typeof(p_payload) <> 'object' THEN
        RAISE EXCEPTION 'Data revisi tidak valid.';
    END IF;

    -- Explicit metadata is mandatory for this contract; never drop keys/default silently.
    IF NOT (p_payload ?& ARRAY['theme','topic','clue','estimate_minutes','expected_version_id'])
       OR COALESCE(trim(p_payload->>'estimate_minutes'), '') !~ '^[0-9]+$' THEN
        RAISE EXCEPTION 'Metadata lengkap dan estimasi integer 1-180 wajib diisi.';
    END IF;
    -- Estimasi waktu harus berupa bilangan bulat 1-180 menit.
    IF NULLIF(trim(p_payload->>'estimate_minutes'), '') IS NOT NULL THEN
        BEGIN
            v_estimate_minutes := (p_payload->>'estimate_minutes')::numeric;
        EXCEPTION WHEN invalid_text_representation THEN
            RAISE EXCEPTION 'Estimasi waktu harus berupa angka.';
        END;

        IF v_estimate_minutes < 1
           OR v_estimate_minutes > 180
           OR v_estimate_minutes <> trunc(v_estimate_minutes) THEN
            RAISE EXCEPTION 'Estimasi waktu harus berupa bilangan bulat 1-180 menit.';
        END IF;
    END IF;

    -- Kunci baris soal untuk mencegah nomor versi ganda.
    SELECT *
    INTO v_question
    FROM public.questions
    WHERE id = p_question_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Soal tidak ditemukan.';
    END IF;

    IF v_question.question_status = 'ARCHIVED' THEN
        RAISE EXCEPTION 'Soal diarsipkan; revisi ditolak.';
    END IF;
    IF (SELECT id::text FROM public.question_versions WHERE question_id=p_question_id
        ORDER BY version_number DESC LIMIT 1) IS DISTINCT FROM p_payload->>'expected_version_id' THEN
        RAISE EXCEPTION 'Versi berubah. Muat ulang detail sebelum menyimpan.' USING ERRCODE='40001';
    END IF;

    -- Ambil versi aktif. Versi lama tidak akan diubah.
    SELECT *
    INTO v_current
    FROM public.question_versions
    WHERE question_id = p_question_id
    ORDER BY version_number DESC
    LIMIT 1;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Versi sebelumnya tidak ditemukan.';
    END IF;

    IF NULLIF(trim(p_payload->>'question_text'), '') IS NULL THEN
        RAISE EXCEPTION 'Pertanyaan tidak boleh kosong.';
    END IF;

    IF jsonb_typeof(COALESCE(p_payload->'options', '[]'::jsonb)) <> 'array'
       OR jsonb_typeof(COALESCE(p_payload->'category_items', '[]'::jsonb)) <> 'array' THEN
        RAISE EXCEPTION 'Format pilihan jawaban atau kategori tidak valid.';
    END IF;

    -- Validasi pilihan berdasarkan tipe soal.
    IF v_question.question_type IN ('PG_TUNGGAL', 'PGK_MA') THEN
        v_option_count := jsonb_array_length(
            COALESCE(p_payload->'options', '[]'::jsonb)
        );

        IF v_option_count < 2 THEN
            RAISE EXCEPTION 'Soal pilihan ganda harus memiliki minimal dua pilihan.';
        END IF;

        SELECT count(*)
        INTO v_correct_count
        FROM jsonb_array_elements(p_payload->'options') AS x(value)
        WHERE COALESCE((x.value->>'is_correct')::boolean, false);

        IF v_question.question_type = 'PG_TUNGGAL'
           AND v_correct_count <> 1 THEN
            RAISE EXCEPTION 'Pilihan Ganda harus memiliki tepat satu kunci jawaban.';
        END IF;

        IF v_question.question_type = 'PGK_MA'
           AND v_correct_count < 1 THEN
            RAISE EXCEPTION 'PG Kompleks harus memiliki minimal satu kunci jawaban.';
        END IF;

    ELSIF v_question.question_type = 'PGK_KATEGORI' THEN
        v_item_count := jsonb_array_length(
            COALESCE(p_payload->'category_items', '[]'::jsonb)
        );

        IF v_item_count < 1 THEN
            RAISE EXCEPTION 'PG Kategori harus memiliki minimal satu pernyataan.';
        END IF;

        IF EXISTS (
            SELECT 1
            FROM jsonb_array_elements(p_payload->'category_items') AS x(value)
            WHERE NOT EXISTS (SELECT 1 FROM unnest(regexp_split_to_array(
                  COALESCE(NULLIF(trim(x.value->>'category_label'), ''), 'BENAR / SALAH'), '\s*/\s*')) label
                  WHERE trim(label) = trim(x.value->>'correct_category'))
               OR NULLIF(trim(x.value->>'item_text'), '') IS NULL
        ) THEN
            RAISE EXCEPTION 'Pernyataan atau kunci kategori tidak valid.';
        END IF;
    ELSE
        RAISE EXCEPTION 'Tipe soal tidak dikenali.';
    END IF;

    -- Stimulus baru dibuat sebagai record baru agar riwayat lama aman.
    v_stimulus := p_payload->'stimulus';
    v_stimulus_id := NULL;

    IF v_stimulus IS NOT NULL
       AND jsonb_typeof(v_stimulus) = 'object'
       AND COALESCE((v_stimulus->>'enabled')::boolean, false) THEN

        v_stimulus_type := upper(
            COALESCE(NULLIF(v_stimulus->>'stimulus_type', ''), 'TEKS')
        );

        v_usage_rights := upper(
            COALESCE(NULLIF(v_stimulus->>'usage_rights', ''), 'ORISINAL')
        );

        IF v_stimulus_type NOT IN (
            'TEKS', 'GAMBAR', 'TABEL', 'GRAFIK',
            'AUDIO', 'VIDEO', 'LAINNYA'
        ) THEN
            RAISE EXCEPTION 'Jenis stimulus tidak valid.';
        END IF;

        IF v_usage_rights NOT IN (
            'ORISINAL', 'BERLISENSI',
            'IZIN_TERTULIS', 'DOMAIN_PUBLIK'
        ) THEN
            RAISE EXCEPTION 'Hak penggunaan stimulus tidak valid.';
        END IF;

        INSERT INTO public.question_stimuli (
            stimulus_code,
            stimulus_type,
            title,
            content_text,
            file_url,
            media_description,
            source_reference,
            usage_rights,
            stimulus_status,
            created_by
        )
        VALUES (
            'REV-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 16)),
            v_stimulus_type,
            NULLIF(trim(v_stimulus->>'title'), ''),
            NULLIF(trim(v_stimulus->>'content_text'), ''),
            NULLIF(trim(v_stimulus->>'file_url'), ''),
            NULLIF(trim(v_stimulus->>'media_description'), ''),
            NULLIF(trim(v_stimulus->>'source_reference'), ''),
            v_usage_rights,
            'REVIEW',
            v_uid
        )
        RETURNING id INTO v_stimulus_id;

        IF v_stimulus_id IS NULL THEN
            RAISE EXCEPTION 'Stimulus baru gagal dibuat.';
        END IF;
    END IF;

    SELECT COALESCE(MAX(version_number), 0) + 1
    INTO v_version_number
    FROM public.question_versions
    WHERE question_id = p_question_id;

    v_content_hash := md5(
        COALESCE(p_payload->>'instruction', '') || '|' ||
        COALESCE(p_payload->>'question_text', '') || '|' ||
        COALESCE(p_payload->>'explanation', '') || '|' ||
        COALESCE(p_payload->>'clue', '') || '|' ||
        COALESCE(p_payload->>'estimate_minutes', '2') || '|' ||
        COALESCE(p_payload->'options', '[]'::jsonb)::text || '|' ||
        COALESCE(p_payload->'category_items', '[]'::jsonb)::text || '|' ||
        COALESCE(v_stimulus_id::text, '')
    );

    -- Metadata induk soal diperbarui tanpa mengubah data impor lainnya.
    IF p_payload ? 'theme' OR p_payload ? 'topic' THEN
        UPDATE public.questions
        SET
            theme = CASE WHEN p_payload ? 'theme' THEN NULLIF(trim(p_payload->>'theme'), '') ELSE theme END,
            topic = CASE WHEN p_payload ? 'topic' THEN NULLIF(trim(p_payload->>'topic'), '') ELSE topic END
        WHERE id = p_question_id;
    END IF;

    -- Versi baru menunggu telaah, tidak menjadi versi aktif.
    INSERT INTO public.question_versions (
        id,
        question_id,
        version_number,
        stimulus_id,
        instruction,
        question_text,
        explanation,
        clue,
        estimate_minutes,
        scoring_rule,
        content_hash,
        version_status,
        is_current,
        created_by
    )
    VALUES (
        v_version_id,
        p_question_id,
        v_version_number,
        v_stimulus_id,
        NULLIF(trim(p_payload->>'instruction'), ''),
        p_payload->>'question_text',
        COALESCE(p_payload->>'explanation', ''),
        NULLIF(trim(p_payload->>'clue'), ''),
        v_estimate_minutes,
        v_current.scoring_rule,
        v_content_hash,
        'PENDING_REVIEW',
        false,
        v_uid
    );

    -- Simpan opsi untuk PG_TUNGGAL dan PGK_MA.
    IF v_question.question_type IN ('PG_TUNGGAL', 'PGK_MA') THEN
        v_index := 0;

        FOR v_option IN
            SELECT value
            FROM jsonb_array_elements(p_payload->'options')
        LOOP
            v_index := v_index + 1;

            v_option_code := COALESCE(
                NULLIF(trim(v_option->>'option_code'), ''),
                chr(64 + v_index)
            );

            v_option_text := NULLIF(
                trim(v_option->>'option_text'),
                ''
            );

            IF v_option_text IS NULL THEN
                RAISE EXCEPTION 'Teks pilihan % tidak boleh kosong.', v_option_code;
            END IF;

            INSERT INTO public.question_options (
                question_version_id,
                option_code,
                option_text,
                option_order,
                is_correct,
                explanation
            )
            VALUES (
                v_version_id,
                v_option_code,
                v_option_text,
                v_index,
                COALESCE((v_option->>'is_correct')::boolean, false),
                NULLIF(trim(v_option->>'explanation'), '')
            );
        END LOOP;

    -- Simpan pernyataan untuk PGK_KATEGORI.
    ELSIF v_question.question_type = 'PGK_KATEGORI' THEN
        v_index := 0;

        FOR v_item IN
            SELECT value
            FROM jsonb_array_elements(p_payload->'category_items')
        LOOP
            v_index := v_index + 1;

            v_category := trim(COALESCE(v_item->>'correct_category', ''));

            INSERT INTO public.question_category_items (
                question_version_id,
                item_number,
                item_text,
                category_label,
                correct_category,
                explanation
            )
            VALUES (
                v_version_id,
                v_index,
                trim(v_item->>'item_text'),
                COALESCE(
                    NULLIF(trim(v_item->>'category_label'), ''),
                    'BENAR / SALAH'
                ),
                v_category,
                NULLIF(trim(v_item->>'explanation'), '')
            );
        END LOOP;
    END IF;

    RETURN jsonb_build_object(
        'metadata_contract', 'question-metadata-v1',
        'success', true,
        'question_id', p_question_id,
        'version_id', v_version_id,
        'version_number', v_version_number,
        'version_status', 'PENDING_REVIEW',
        'is_current', false,
        'previous_version_id', v_current.id
    );
END;
$function$
;

CREATE OR REPLACE FUNCTION public.question_metadata_capability()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $cap$
BEGIN
 IF NOT private.has_admin_permission('bank_soal.view') OR NOT private.has_admin_permission('bank_soal.edit') THEN
  RAISE EXCEPTION 'Izin metadata tidak mencukupi.' USING ERRCODE='42501';
 END IF;
 RETURN jsonb_build_object('contract','question-metadata-v1','expected_version',true);
END $cap$;
REVOKE ALL ON FUNCTION public.question_metadata_capability() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.question_metadata_capability() TO authenticated;
