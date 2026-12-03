-- Run the WHOLE file on a clean connection after rolling back any failed migration.
-- Catalog metadata only: never reads application rows or function source bodies.
-- Definitions/defaults/trigger arguments can contain literals: review/redact before sharing.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;

WITH targets(name) AS (
  VALUES ('scheduled_tryouts'::text), ('scheduled_tryout_users'::text)
), relations AS (
  SELECT t.name, c.oid, c.relkind, c.relispartition
  FROM targets t
  LEFT JOIN pg_catalog.pg_namespace n ON n.nspname = 'public'
  LEFT JOIN pg_catalog.pg_class c ON c.relnamespace = n.oid AND c.relname = t.name
)
SELECT jsonb_build_object(
  'diagnostic_version', 1,
  'relations', jsonb_agg(jsonb_build_object(
    'relation', 'public.' || r.name,
    'exists', r.oid IS NOT NULL,
    'relation_kind', r.relkind,
    'is_partition', r.relispartition,
    'columns', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'ordinal', a.attnum, 'name', a.attname,
        'type', pg_catalog.format_type(a.atttypid, a.atttypmod),
        'not_null', a.attnotnull,
        'default', pg_catalog.pg_get_expr(d.adbin, d.adrelid),
        'identity', a.attidentity, 'generated', a.attgenerated
      ) ORDER BY a.attnum)
      FROM pg_catalog.pg_attribute a
      LEFT JOIN pg_catalog.pg_attrdef d ON d.adrelid = a.attrelid AND d.adnum = a.attnum
      WHERE a.attrelid = r.oid AND a.attnum > 0 AND NOT a.attisdropped
    ), '[]'::jsonb),
    'constraints', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'name', c.conname, 'type', c.contype,
        'definition', pg_catalog.pg_get_constraintdef(c.oid),
        'validated', c.convalidated, 'deferrable', c.condeferrable,
        'initially_deferred', c.condeferred
      ) ORDER BY c.conname)
      FROM pg_catalog.pg_constraint c WHERE c.conrelid = r.oid
    ), '[]'::jsonb),
    'triggers', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'name', t.tgname, 'internal', t.tgisinternal, 'enabled', t.tgenabled,
        'definition', pg_catalog.pg_get_triggerdef(t.oid)
      ) ORDER BY t.tgname)
      FROM pg_catalog.pg_trigger t WHERE t.tgrelid = r.oid
    ), '[]'::jsonb),
    'inheritance', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'parent', pn.nspname || '.' || p.relname,
        'child', cn.nspname || '.' || c.relname,
        'sequence', i.inhseqno
      ) ORDER BY pn.nspname, p.relname, cn.nspname, c.relname)
      FROM pg_catalog.pg_inherits i
      JOIN pg_catalog.pg_class p ON p.oid = i.inhparent
      JOIN pg_catalog.pg_namespace pn ON pn.oid = p.relnamespace
      JOIN pg_catalog.pg_class c ON c.oid = i.inhrelid
      JOIN pg_catalog.pg_namespace cn ON cn.oid = c.relnamespace
      WHERE i.inhparent = r.oid OR i.inhrelid = r.oid
    ), '[]'::jsonb)
  ) ORDER BY r.name)
) AS legacy_schema_diagnostic
FROM relations r;

ROLLBACK;
