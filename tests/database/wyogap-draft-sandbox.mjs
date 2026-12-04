import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
export async function createWyogapSandbox() {
  const { PGlite } = require('../../.local/school-sql-sandbox/node_modules/@electric-sql/pglite');
  const db = new PGlite();
  const schema = JSON.parse(fs.readFileSync('.local/database/import-release-schema.json', 'utf8'));
  const constraints = JSON.parse(fs.readFileSync('.local/database/import-release-constraints.json', 'utf8'));
  await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE SCHEMA auth; CREATE SCHEMA private;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('test.actor',true),'')::uuid $$;
    CREATE FUNCTION private.has_admin_permission(text) RETURNS boolean LANGUAGE sql AS $$ SELECT current_setting('test.permission',true)='yes' $$;
    CREATE TABLE public.profiles(id uuid PRIMARY KEY); CREATE TABLE public.question_import_batches(id uuid PRIMARY KEY);
    INSERT INTO profiles VALUES ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002');`);
  for (const table of [...new Set(schema.map(c => c.table_name))]) {
    const columns = schema.filter(c => c.table_name === table).map(c => `"${c.column_name}" ${c.data_type}${c.is_nullable === 'NO' ? ' NOT NULL' : ''}${c.column_default ? ' DEFAULT ' + c.column_default : ''}`);
    await db.exec(`CREATE TABLE public.${table} (${columns.join(',')});`);
  }
  // Snapshot constraints omit stimulus keys; add the key required by the captured FK.
  await db.exec('ALTER TABLE education_levels ADD PRIMARY KEY(id); ALTER TABLE subjects ADD PRIMARY KEY(subject_code); ALTER TABLE question_stimuli ADD PRIMARY KEY(id); ALTER TABLE question_stimuli ADD UNIQUE(stimulus_code);');
  for (const c of constraints.filter(c => /PRIMARY KEY|UNIQUE/.test(c.def))) await db.exec(`ALTER TABLE public.${c.tbl} ADD CONSTRAINT ${c.conname} ${c.def}`);
  for (const c of constraints.filter(c => !/PRIMARY KEY|UNIQUE/.test(c.def))) await db.exec(`ALTER TABLE public.${c.tbl} ADD CONSTRAINT ${c.conname} ${c.def}`);
  await db.exec(`INSERT INTO education_levels(id,name,grade) VALUES ('sd','SD',6),('smp','SMP',9),('sma','SMA',12);`);
  const { WYOGAP_SUBJECTS } = await import('../../src/lib/import/wyogap-draft.js');
  for (const s of WYOGAP_SUBJECTS) await db.query('INSERT INTO subjects(subject_code,name,education_level_id) VALUES ($1,$2,$3)', [s.code,s.name,s.level]);
  return db;
}
