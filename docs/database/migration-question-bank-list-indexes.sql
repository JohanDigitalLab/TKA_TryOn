-- OPTIONAL ONLY: review existing indexes and EXPLAIN plans in staging first.
-- Not executed by the application. Do not run inside a transaction: CONCURRENTLY.
-- A differently named equivalent existing index should be reused, not duplicated.
CREATE INDEX CONCURRENTLY IF NOT EXISTS questions_bank_created_id_idx
  ON public.questions (created_at DESC, id DESC);
CREATE INDEX CONCURRENTLY IF NOT EXISTS question_versions_bank_latest_idx
  ON public.question_versions (question_id, version_number DESC);
-- No grants, policies, functions, data changes, or timeout overrides.
-- Rollback, only if these indexes were newly created for this change:
-- DROP INDEX CONCURRENTLY IF EXISTS public.questions_bank_created_id_idx;
-- DROP INDEX CONCURRENTLY IF EXISTS public.question_versions_bank_latest_idx;
