-- Read-only local snapshot 2026-12-04; unchanged workflow/trigger definitions. Test fixture only.
CREATE OR REPLACE FUNCTION private.guard_archived_question_reference()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE s text;
BEGIN
 SELECT question_status INTO s FROM public.questions WHERE id=NEW.question_id FOR SHARE;
 IF s='ARCHIVED' AND EXISTS(SELECT 1 FROM public.question_archive_audit WHERE question_id=NEW.question_id) THEN
  RAISE EXCEPTION 'Soal telah diarsipkan. Pilih soal lain.' USING ERRCODE='23514';
 END IF;
 RETURN NEW;
END $function$
;
CREATE OR REPLACE FUNCTION private.guard_question_archive_status()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
BEGIN
 IF OLD.question_status='ARCHIVED' AND NEW.question_status IS DISTINCT FROM OLD.question_status
 AND EXISTS(SELECT 1 FROM public.question_archive_audit WHERE question_id=OLD.id) THEN
  RAISE EXCEPTION 'Soal arsip tidak dapat diterbitkan kembali melalui workflow biasa.' USING ERRCODE='23514';
 END IF;
 RETURN NEW;
END $function$
;
CREATE OR REPLACE FUNCTION public.set_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$function$
;
CREATE OR REPLACE FUNCTION public.review_question_version(p_question_id uuid, p_version_id uuid, p_action text, p_notes text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE u uuid; q public.questions%ROWTYPE; v public.question_versions%ROWTYPE; perm text; target text;
BEGIN
 u:=private.school_actor();
 perm:=CASE p_action WHEN 'REVIEW' THEN 'bank_soal.review'
 WHEN 'APPROVE' THEN 'bank_soal.moderate' WHEN 'REQUEST_REVISION' THEN 'bank_soal.moderate'
 WHEN 'PUBLISH' THEN 'bank_soal.publish' END;
 IF perm IS NULL OR NOT private.has_admin_permission(perm) OR NOT private.has_admin_permission('bank_soal.view') THEN
 RAISE EXCEPTION 'Izin tindakan tidak mencukupi.' USING ERRCODE='42501'; END IF;
 IF p_notes IS NULL OR length(btrim(p_notes)) NOT BETWEEN 5 AND 4000 THEN RAISE EXCEPTION 'Catatan harus berisi 5–4000 karakter.'; END IF;
 SELECT * INTO q FROM public.questions WHERE id=p_question_id FOR UPDATE;
 IF NOT FOUND OR q.question_status='ARCHIVED' THEN RAISE EXCEPTION 'Soal tidak tersedia.'; END IF;
 SELECT * INTO v FROM public.question_versions WHERE id=p_version_id AND question_id=q.id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Versi soal tidak ditemukan.'; END IF;
 IF EXISTS(SELECT 1 FROM public.question_versions WHERE question_id=q.id AND version_number>v.version_number) THEN
 RAISE EXCEPTION 'Versi telah berubah. Muat ulang dan periksa versi terbaru.'; END IF;
 IF p_action='REVIEW' AND v.version_status NOT IN ('DRAFT','PENDING_REVIEW','NEEDS_REVISION') THEN RAISE EXCEPTION 'Versi tidak sedang menunggu telaah.'; END IF;
 IF p_action IN ('APPROVE','REQUEST_REVISION') THEN
  IF v.version_status NOT IN ('DRAFT','PENDING_REVIEW') THEN RAISE EXCEPTION 'Versi tidak sedang menunggu moderasi.'; END IF;
  IF p_action='APPROVE' AND NOT EXISTS(SELECT 1 FROM public.question_workflow_audit WHERE question_version_id=v.id AND action='REVIEW') THEN
   RAISE EXCEPTION 'Versi harus ditelaah sebelum disetujui.'; END IF;
 END IF;
 IF p_action='PUBLISH' AND (v.version_status<>'APPROVED' OR NOT EXISTS(
 SELECT 1 FROM public.question_workflow_audit WHERE question_version_id=v.id AND action='APPROVE')) THEN
 RAISE EXCEPTION 'Hanya versi yang disetujui yang dapat diterbitkan.'; END IF;
 IF p_action IN ('APPROVE','PUBLISH') THEN
  IF btrim(coalesce(v.question_text,''))='' THEN RAISE EXCEPTION 'Pertanyaan belum diisi.'; END IF;
  IF q.question_type IN ('PG_TUNGGAL','PGK_MA') THEN
   IF (SELECT count(*) FROM public.question_options WHERE question_version_id=v.id)<2 OR
    EXISTS(SELECT 1 FROM public.question_options WHERE question_version_id=v.id AND btrim(coalesce(option_text,''))='') OR
    (SELECT count(*) FROM public.question_options WHERE question_version_id=v.id AND is_correct)<1 OR
    (q.question_type='PG_TUNGGAL' AND (SELECT count(*) FROM public.question_options WHERE question_version_id=v.id AND is_correct)<>1)
   THEN RAISE EXCEPTION 'Pilihan dan kunci jawaban belum valid.'; END IF;
  ELSIF q.question_type='PGK_KATEGORI' THEN
   IF NOT EXISTS(SELECT 1 FROM public.question_category_items WHERE question_version_id=v.id) OR EXISTS(
   SELECT 1 FROM public.question_category_items c WHERE c.question_version_id=v.id AND (
   btrim(coalesce(c.item_text,''))='' OR btrim(coalesce(c.correct_category,''))='' OR NOT EXISTS(
   SELECT 1 FROM unnest(regexp_split_to_array(c.category_label,'\s*/\s*')) label WHERE btrim(label)=btrim(c.correct_category))))
   THEN RAISE EXCEPTION 'Pernyataan dan kunci kategori belum valid.'; END IF;
  ELSE RAISE EXCEPTION 'Jenis soal tidak didukung.'; END IF;
 END IF;
 target:=CASE p_action WHEN 'REVIEW' THEN 'PENDING_REVIEW' WHEN 'APPROVE' THEN 'APPROVED' WHEN 'REQUEST_REVISION' THEN 'NEEDS_REVISION' WHEN 'PUBLISH' THEN 'PUBLISHED' END;
 IF p_action='PUBLISH' THEN
   IF q.usage_rights IS NULL THEN RAISE EXCEPTION 'Hak penggunaan belum diverifikasi.'; END IF;
   IF coalesce((v.scoring_rule->>'needs_reconstruction')::boolean,false) AND v.version_number<=coalesce((v.scoring_rule->>'v81_import_version')::integer,0) THEN RAISE EXCEPTION 'Soal rekonstruksi wajib direvisi sebelum diterbitkan.'; END IF;
  UPDATE public.question_versions SET is_current=false,version_status=CASE WHEN version_status='PUBLISHED' THEN 'SUPERSEDED' ELSE version_status END WHERE question_id=q.id AND id<>v.id AND is_current;
  UPDATE public.question_versions SET version_status=target,is_current=true WHERE id=v.id;
  UPDATE public.questions SET question_status='PUBLISHED' WHERE id=q.id;
 ELSE
  UPDATE public.question_versions SET version_status=target WHERE id=v.id;
  -- Keep an existing published version available while reviewing its replacement.
  IF q.question_status<>'PUBLISHED' THEN UPDATE public.questions SET question_status=target WHERE id=q.id; END IF;
 END IF;
 INSERT INTO public.question_workflow_audit(question_id,question_version_id,actor_id,action,notes) VALUES(q.id,v.id,u,p_action,btrim(p_notes));
 INSERT INTO public.question_reviews(question_id,question_version_id,reviewer_id,review_action,review_notes)
 VALUES(q.id,v.id,u,CASE WHEN p_action IN ('REVIEW','PUBLISH') THEN 'COMMENT' ELSE p_action END,p_action||': '||btrim(p_notes));
 RETURN jsonb_build_object('success',true,'version_id',v.id,'version_status',target);
END $function$
;
CREATE TRIGGER question_archive_reference_guard BEFORE INSERT OR UPDATE OF question_id ON public.question_versions FOR EACH ROW EXECUTE FUNCTION private.guard_archived_question_reference();
CREATE TRIGGER question_archive_status_guard BEFORE UPDATE OF question_status ON public.questions FOR EACH ROW EXECUTE FUNCTION private.guard_question_archive_status();
CREATE TRIGGER trg_questions_updated_at BEFORE UPDATE ON public.questions FOR EACH ROW EXECUTE FUNCTION set_updated_at();