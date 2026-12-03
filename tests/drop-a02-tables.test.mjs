import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const read = n => readFileSync(new URL(`../docs/database/${n}`, import.meta.url), 'utf8');
const migration = read('migration-drop-a02-tables.sql');
const foundation = read('migration-stage-5-addendum-foundation.sql');
const extract = (sql, name) => sql.match(new RegExp(`CREATE OR REPLACE FUNCTION ${name.replaceAll('.', '\\.')}\\([^]*?END \\$\\$;`))[0];
const cached = 'C:/Users/Yoga 7/AppData/Local/npm-cache/_npx/5451a941ffe99421/node_modules/@electric-sql/pglite/dist/index.js';
let engine = process.env.A02_PGLITE_MODULE;
if (!engine && existsSync(cached)) engine = cached;
if (!engine) { try { engine = import.meta.resolve('@electric-sql/pglite'); } catch {} }
if (engine && !engine.startsWith('file:')) engine = pathToFileURL(engine).href;
const uid = '00000000-0000-0000-0000-000000000001';
async function setup(t, { freeze = true } = {}) {
  const { PGlite } = await import(engine);
  const db = new PGlite(); t.after(() => db.close());
  await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE SCHEMA private; CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('test.uid',true),'')::uuid $$;
    CREATE FUNCTION private.a02_actor() RETURNS uuid LANGUAGE plpgsql AS $$ BEGIN IF auth.uid() IS NULL THEN RAISE EXCEPTION 'LOGIN' USING ERRCODE='42501'; END IF; RETURN auth.uid(); END $$;
    CREATE FUNCTION private.school_actor() RETURNS uuid LANGUAGE sql AS $$ SELECT private.a02_actor() $$;
    CREATE TABLE profiles(id uuid PRIMARY KEY,account_status text);
    CREATE TABLE exam_attempts(id uuid PRIMARY KEY,user_id uuid,subject_name text,grade int,education_level text,attempt_status text,total_questions int,correct_answers int,score numeric,started_at timestamptz,submitted_at timestamptz,created_at timestamptz,duration_minutes int);
    CREATE TABLE exam_attempt_answers(attempt_id uuid,question_id uuid,answer_payload jsonb);
    CREATE TABLE exam_attempt_questions(attempt_id uuid,question_id uuid,question_version_id uuid,question_order int);
    CREATE TABLE a02_attempt_context(attempt_id uuid REFERENCES exam_attempts,mode text,config_snapshot jsonb);
    CREATE TABLE a02_attempt_metadata(attempt_id uuid REFERENCES exam_attempts,question_id uuid,snapshot jsonb);
    CREATE TABLE a02_trial_uses(user_id uuid REFERENCES profiles);
    CREATE TABLE school_assignments(id uuid PRIMARY KEY,school_id uuid,question_count int,duration_minutes int);
    CREATE TABLE school_assignment_recipients(assignment_id uuid,user_id uuid,attempt_id uuid);
    CREATE TABLE a02_business_settings(legacy_start_enforcement boolean);
    INSERT INTO a02_business_settings VALUES(false);
    INSERT INTO profiles VALUES('${uid}','active');
    INSERT INTO exam_attempts(id,user_id,attempt_status,created_at,total_questions) VALUES('${uid}','${uid}','SUBMITTED',now(),0);
    INSERT INTO a02_attempt_context VALUES('${uid}','simulation','{}');
    INSERT INTO a02_trial_uses VALUES('${uid}');
    CREATE FUNCTION private.a02_legacy_school_start(p_assignment_id uuid) RETURNS jsonb LANGUAGE plpgsql AS $$ BEGIN IF NOT EXISTS(SELECT 1 FROM public.school_assignment_recipients WHERE assignment_id=p_assignment_id AND user_id=auth.uid()) THEN RAISE EXCEPTION 'RECIPIENT' USING ERRCODE='42501'; END IF; RETURN jsonb_build_object('attempt_id',p_assignment_id); END $$;
    SET test.uid='${uid}';`);
  if (freeze) await db.exec(`CREATE FUNCTION private.a02_freeze() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
    IF TG_TABLE_NAME = 'a02_attempt_context' THEN RETURN NEW; END IF;
    RETURN NEW;
  END $$;`);
  await db.exec(extract(foundation, 'public.start_school_assignment'));
  // Pemindahan sama dengan tahap 5 lalu 6; implementasi dasar diisolasi pada fixture.
  await db.exec('ALTER FUNCTION public.start_school_assignment(uuid) SET SCHEMA private; ALTER FUNCTION private.start_school_assignment(uuid) RENAME TO learning_legacy_assignment;');
  await db.exec(extract(read('migration-stage-9-unrestricted-learning.sql'), 'public.start_school_assignment'));
  await db.exec(extract(foundation, 'public.get_student_exam_history'));
  await db.exec('ALTER FUNCTION public.get_student_exam_history(integer,timestamptz) RENAME TO get_student_tryout_history;');
  return db;
}
test('sumber: review modern identik, penghapusan terbatas dan tidak menyentuh tabel inti', () => {
  assert.ok(migration.includes(read('migration-results-review-metadata.sql')));
  assert.equal((migration.match(/DROP TABLE IF EXISTS/g) || []).length,3);
  assert.doesNotMatch(migration,/\bCASCADE\s*;/);
  assert.match(migration,/A02_DROP_UNRECONCILED_FUNCTIONS/);
});
test('PGlite: rantai tahap 5/6/9, histori, RPC nonaktif, idempotensi dan data inti', { skip: !engine }, async t => {
  const db = await setup(t);
  const core = (await db.query('SELECT * FROM exam_attempts')).rows;
  const freezeBefore = (await db.query("SELECT * FROM pg_proc WHERE oid=to_regprocedure('private.a02_freeze()')")).rows;
  for (let i=0;i<2;i++) {
    await db.exec(migration);
    assert.equal((await db.query("SELECT to_regclass('public.a02_attempt_context') t")).rows[0].t,null);
    assert.deepEqual((await db.query('SELECT * FROM exam_attempts')).rows,core);
    assert.deepEqual((await db.query("SELECT * FROM pg_proc WHERE oid=to_regprocedure('private.a02_freeze()')")).rows,freezeBefore);
    const history = (await db.query('SELECT get_student_tryout_history() h')).rows[0].h;
    assert.equal(history[0].mode,'legacy');
    assert.equal(history[0].config_snapshot,null);
    await assert.rejects(db.query('SELECT a02_start(NULL)'),e=>e.code==='0A000');
    assert.equal((await db.query("SELECT has_function_privilege('authenticated','public.a02_start(uuid,boolean)','EXECUTE') p")).rows[0].p,false);
    await assert.rejects(db.query(`SELECT start_school_assignment('${uid}')`), /A02_ASSIGNMENT_NOT_FOUND/);
    await db.exec(`INSERT INTO school_assignments VALUES('${uid}','${uid}',0,30) ON CONFLICT DO NOTHING`);
    await assert.rejects(db.query(`SELECT start_school_assignment('${uid}')`),e=>e.code==='42501');
    await db.exec(`INSERT INTO school_assignment_recipients VALUES('${uid}','${uid}',NULL)`);
    assert.equal((await db.query(`SELECT start_school_assignment('${uid}') r`)).rows[0].r.attempt_id,uid);
    await db.exec('DELETE FROM school_assignment_recipients; DELETE FROM school_assignments;');
  }
});
test('PGlite: freeze absen, migrasi lengkap dan rerun berhasil tanpa membuat freeze', { skip: !engine }, async t => {
  const db = await setup(t, { freeze: false });
  const core = (await db.query('SELECT * FROM exam_attempts')).rows;
  for (let i = 0; i < 2; i++) {
    await db.exec(migration);
    const { rows: [state] } = await db.query(`SELECT
      to_regprocedure('private.a02_freeze()') freeze,
      to_regclass('public.a02_attempt_context') context,
      to_regclass('public.a02_attempt_metadata') metadata,
      to_regclass('public.a02_trial_uses') trials`);
    assert.deepEqual(state, { freeze: null, context: null, metadata: null, trials: null });
    assert.deepEqual((await db.query('SELECT * FROM exam_attempts')).rows, core);
    await assert.rejects(db.query('SELECT a02_start(NULL)'), e => e.code === '0A000');
  }
});
test('PGlite: freeze absen tetap menolak fungsi tak dikenal, rollback utuh lalu rerun', { skip: !engine }, async t => {
  const db = await setup(t, { freeze: false });
  await db.exec(`CREATE FUNCTION public.unexpected_a02_dependency() RETURNS bigint LANGUAGE plpgsql AS $$
    BEGIN RETURN (SELECT count(*) FROM public.a02_attempt_context); END $$;`);
  const before = (await db.query('SELECT * FROM pg_proc ORDER BY oid')).rows;
  const tables = ['a02_attempt_context', 'a02_attempt_metadata', 'a02_trial_uses', 'exam_attempts'];
  const data = await Promise.all(tables.map(name => db.query(`SELECT * FROM public.${name}`)));
  await assert.rejects(db.exec(migration), e => e.code === 'P0001' && /A02_DROP_UNRECONCILED_FUNCTIONS.*unexpected_a02_dependency/.test(e.message));
  await assert.rejects(db.query('SELECT 1'), e => e.code === '25P02');
  await db.exec('ROLLBACK');
  assert.deepEqual((await db.query('SELECT * FROM pg_proc ORDER BY oid')).rows, before);
  for (const [i, name] of tables.entries()) {
    assert.deepEqual((await db.query(`SELECT * FROM public.${name}`)).rows, data[i].rows);
  }
  assert.equal((await db.query("SELECT to_regprocedure('private.a02_freeze()') f")).rows[0].f, null);
  await db.exec('DROP FUNCTION public.unexpected_a02_dependency();');
  await db.exec(migration);
  assert.equal((await db.query("SELECT to_regclass('public.a02_attempt_context') t")).rows[0].t, null);
});
test('PGlite: dependensi view tak dikenal rollback RESTRICT termasuk penonaktifan', { skip: !engine },async t=>{
  const db=await setup(t);
  await db.exec('CREATE VIEW unexpected AS SELECT * FROM a02_trial_uses;');
  await assert.rejects(db.exec(migration),e=>e.code==='2BP01');
  await db.exec('ROLLBACK');
  assert.equal((await db.query('SELECT count(*)::int n FROM a02_attempt_context')).rows[0].n,1);
  assert.match((await db.query("SELECT prosrc FROM pg_proc WHERE oid='private.learning_legacy_assignment(uuid)'::regprocedure")).rows[0].prosrc,/INSERT INTO public.a02_attempt_metadata/);
});
test('PGlite: override histori tak dikenal gagal tertutup tanpa menurunkan batas 500', { skip: !engine },async t=>{
  const db=await setup(t);
  await db.exec(`CREATE OR REPLACE FUNCTION public.get_student_tryout_history(p_limit integer DEFAULT 50,p_before timestamptz DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql AS $$ BEGIN PERFORM 1 FROM a02_attempt_context; RETURN jsonb_build_object('limit',500,'app_label','modern'); END $$;`);
  await assert.rejects(db.exec(migration),/A02_DROP_UNRECONCILED_FUNCTIONS/);
  await db.exec('ROLLBACK');
  assert.equal((await db.query('SELECT get_student_tryout_history() h')).rows[0].h.limit,500);
});
