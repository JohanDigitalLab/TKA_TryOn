import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const cached = 'C:/Users/Yoga 7/AppData/Local/npm-cache/_npx/5451a941ffe99421/node_modules/@electric-sql/pglite/dist/index.js';
const modulePath = process.env.VIRTUALPET_PGLITE_MODULE || (existsSync(cached) ? cached : undefined);
const sql = await readFile(new URL('../docs/database/maintenance-delete-virtualpet-attempts.sql', import.meta.url), 'utf8');
const commit = await readFile(new URL('../docs/database/maintenance-delete-virtualpet-attempts-execute.sql', import.meta.url), 'utf8');

test('permanent script differs only in reviewed warning comments and final COMMIT', () => {
 const expected = sql
  .replace('-- Default DRY RUN: hanya ganti ROLLBACK terakhir menjadi COMMIT untuk produksi.',
   '-- DESTRUCTIVE PERMANENT: COMMIT menghapus data permanen, bukan dry-run.\n-- WAJIB backup lengkap + uji restore dan hentikan trafik penulis/worker dahulu.')
  .replace('-- Production: replace ONLY the following final ROLLBACK with COMMIT.',
   '-- PERMANENT: final COMMIT persists deletions; recovery requires the tested backup.')
  .replace(/ROLLBACK;\s*$/, 'COMMIT;\n');
 assert.match(sql, /ROLLBACK;\s*$/);
 assert.match(commit, /COMMIT;\s*$/);
 assert.equal(commit.replace(/\r\n/g, '\n'), expected.replace(/\r\n/g, '\n'));
});
const fixture = `
 CREATE SCHEMA private;
 CREATE TABLE exam_attempts(id uuid PRIMARY KEY,user_id uuid,subject_name text,gamification_app text);
 CREATE TABLE exam_attempt_questions(id int PRIMARY KEY,attempt_id uuid REFERENCES exam_attempts);
 CREATE TABLE exam_attempt_answers(id int PRIMARY KEY,attempt_id uuid REFERENCES exam_attempts,
   question_row int);
 CREATE TABLE private.virtualpet_sessions(attempt_id uuid PRIMARY KEY REFERENCES exam_attempts DEFERRABLE INITIALLY DEFERRED);
 CREATE TABLE virtual_pets(id int PRIMARY KEY,quiz_attempt_id uuid REFERENCES exam_attempts,hots_attempt_id uuid,saving_attempt_id uuid,xp int);
 CREATE TABLE profiles(id int PRIMARY KEY,balance int,gamification_counter int);
 CREATE TABLE inventory(id int PRIMARY KEY,quantity int);
 CREATE TABLE gamification_log(id int PRIMARY KEY,user_id uuid,message text);
 INSERT INTO exam_attempts VALUES
 ('00000000-0000-0000-0000-000000000001',null,'VirtualPet','VIRTUALPET'),
 ('00000000-0000-0000-0000-000000000002',null,'Matematika','VIRTUALPET'),
 ('00000000-0000-0000-0000-000000000003',null,'virtualpet','VIRTUALPET');
 INSERT INTO exam_attempt_questions VALUES(1,'00000000-0000-0000-0000-000000000001'),(2,'00000000-0000-0000-0000-000000000002');
 INSERT INTO exam_attempt_answers VALUES(1,'00000000-0000-0000-0000-000000000001',1),(2,'00000000-0000-0000-0000-000000000002',2);
 INSERT INTO private.virtualpet_sessions SELECT id FROM exam_attempts;
 INSERT INTO virtual_pets VALUES(1,'00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000001',80);
 INSERT INTO profiles VALUES(1,100,9); INSERT INTO inventory VALUES(1,3);
 INSERT INTO gamification_log VALUES(1,null,'VirtualPet reward');
`;
// Real guard body from repository (auth/session fields supplied by fixture).
const migration = await readFile(new URL('../docs/database/migration-virtualpet.sql', import.meta.url), 'utf8');
const guardStart = migration.indexOf('CREATE OR REPLACE FUNCTION private.virtualpet_guard_exam()');
const guardEnd = migration.indexOf('REVOKE TRUNCATE', guardStart);
const guards = migration.slice(guardStart, guardEnd);

// Execute the archive function and trigger DDL verbatim, without unrelated admin migrations.
const archiveMigration = await readFile(new URL('../docs/database/migration-stage-10-question-archive.sql', import.meta.url), 'utf8');
const archiveFunction = archiveMigration.slice(archiveMigration.indexOf('CREATE OR REPLACE FUNCTION private.guard_archived_question_reference()'), archiveMigration.indexOf('REVOKE ALL ON FUNCTION private.guard_archived_question_reference()'));
const archiveTriggers = archiveMigration.slice(archiveMigration.indexOf('DO $$ DECLARE t text; BEGIN'), archiveMigration.indexOf('CREATE OR REPLACE FUNCTION public.archive_question('));

async function setup(PGlite) {
 const db = new PGlite();
 await db.exec(fixture);
 await db.exec(`CREATE SCHEMA auth; CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT null::uuid $$;
 ALTER TABLE private.virtualpet_sessions ADD COLUMN writing_results boolean DEFAULT false, ADD COLUMN result jsonb, ADD COLUMN user_id uuid;
 ALTER TABLE exam_attempts ADD COLUMN attempt_type text, ADD COLUMN deadline_at timestamptz;`);
 await db.exec(guards);
 await db.exec(`CREATE TABLE questions(id uuid PRIMARY KEY,question_status text);
  CREATE TABLE question_archive_audit(question_id uuid);
  CREATE TABLE school_assignment_questions(question_id uuid);
  CREATE TABLE question_versions(question_id uuid);
  ALTER TABLE exam_attempt_questions ADD COLUMN question_id uuid;
  ALTER TABLE exam_attempt_answers ADD COLUMN question_id uuid;`);
 await db.exec(archiveFunction + archiveTriggers);
 return db;
}
const tables = ['exam_attempts','exam_attempt_questions','exam_attempt_answers','private.virtualpet_sessions','virtual_pets','profiles','inventory','gamification_log'];
async function snapshot(db) {
 return Promise.all(tables.map(async table => (await db.query(`SELECT * FROM ${table} ORDER BY 1`)).rows));
}
async function states(db) { return (await db.query('SELECT tgrelid::regclass::text rel,tgname,tgenabled FROM pg_trigger WHERE NOT tgisinternal ORDER BY 1,2')).rows; }

test('maintenance execution on local PostgreSQL WASM', { skip: !modulePath }, async t => {
 const { PGlite } = await import(pathToFileURL(modulePath).href);
 await t.test('dry-run restores all rows and actual immutable guard states', async () => {
  const db = await setup(PGlite); try {
   const before = await snapshot(db), triggers = await states(db);
   await assert.rejects(db.exec("DELETE FROM exam_attempts WHERE subject_name='VirtualPet'"), /immutable/);
   await db.exec(sql);
   assert.deepEqual(await snapshot(db), before); assert.deepEqual(await states(db), triggers);
  } finally { await db.close(); }
 });
 await t.test('commit deletes linked rows, preserves exact non-targets/shared state and supports no-target rerun', async () => {
  const db = await setup(PGlite); try {
   await db.exec(`CREATE TABLE school_assignment_recipients(id int PRIMARY KEY,attempt_id uuid REFERENCES exam_attempts);
    CREATE TABLE a02_attempt_context(attempt_id uuid PRIMARY KEY REFERENCES exam_attempts);
    CREATE FUNCTION private.a02_freeze() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'A02_AUDIT_IMMUTABLE'; END $$;
    INSERT INTO a02_attempt_context SELECT id FROM exam_attempts;
    CREATE TRIGGER a02_freeze BEFORE UPDATE OR DELETE ON a02_attempt_context FOR EACH ROW EXECUTE FUNCTION private.a02_freeze();
    INSERT INTO school_assignment_recipients SELECT row_number() OVER()::int,id FROM exam_attempts;
    ALTER TABLE exam_attempt_answers ENABLE ALWAYS TRIGGER virtualpet_guard;`);
   const before = await snapshot(db), triggers = await states(db);
   await db.exec(commit);
   const after = await snapshot(db);
   for (let i=0;i<4;i++) assert.deepEqual(after[i],before[i].filter(row => (row.attempt_id || row.id) !== '00000000-0000-0000-0000-000000000001' && !(i===1 || i===2 ? row.id===1 : false)));
   assert.deepEqual(after[4],[{...before[4][0],quiz_attempt_id:null,saving_attempt_id:null}]);
   assert.deepEqual(after.slice(5),before.slice(5));
   assert.equal((await db.query('SELECT count(*)::int n FROM a02_attempt_context')).rows[0].n,2);
   assert.equal((await db.query('SELECT count(*)::int n FROM school_assignment_recipients WHERE attempt_id IS NULL')).rows[0].n,1);
   assert.deepEqual(await states(db),triggers);
   await db.exec(commit); assert.deepEqual(await snapshot(db),after);
  } finally { await db.close(); }
 });
 await t.test('actual archive guards have mask 23, remain enabled and still reject archived references', async () => {
  const db = await setup(PGlite); try {
   const archiveStates = (await db.query("SELECT tgtype::int mask,tgenabled FROM pg_trigger WHERE tgname='question_archive_reference_guard'")).rows;
   assert.equal(archiveStates.length,4);
   assert.ok(archiveStates.every(row => row.mask===23 && row.tgenabled==='O'));
   const triggers=await states(db);
   await db.exec(commit);
   assert.deepEqual(await states(db),triggers);
   assert.equal((await db.query('SELECT count(*)::int n FROM exam_attempt_questions')).rows[0].n,1);
   await db.exec(`INSERT INTO questions VALUES('00000000-0000-0000-0000-000000000099','ARCHIVED');
    INSERT INTO question_archive_audit SELECT id FROM questions;`);
   await assert.rejects(db.exec("UPDATE exam_attempt_questions SET question_id='00000000-0000-0000-0000-000000000099' WHERE id=2"),/Soal telah diarsipkan/);
  } finally { await db.close(); }
 });
 for (const [table,event] of [
  ['exam_attempt_questions','DELETE'], ['exam_attempt_answers','UPDATE OR DELETE'],
  ['exam_attempts','DELETE'], ['virtual_pets','UPDATE'], ['school_assignment_recipients','UPDATE'],
 ]) await t.test(`unknown relevant ${event} trigger on ${table} fails closed`, async () => {
  const db = await setup(PGlite); try {
   await db.exec(`CREATE TABLE school_assignment_recipients(id int PRIMARY KEY,attempt_id uuid REFERENCES exam_attempts);
    CREATE FUNCTION private.surprise_write() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RETURN NULL; END $$;
    CREATE TRIGGER surprise_write BEFORE ${event} ON ${table} FOR EACH ROW EXECUTE FUNCTION private.surprise_write();`);
   const before=await snapshot(db), triggers=await states(db);
   await assert.rejects(db.exec(commit),/Unreviewed write trigger .*surprise_write/);
   await db.exec('ROLLBACK');
   assert.deepEqual(await snapshot(db),before); assert.deepEqual(await states(db),triggers);
  } finally { await db.close(); }
 });
 await t.test('archive trigger name does not whitelist an unexpected DELETE event', async () => {
  const db = await setup(PGlite); try {
   await db.exec(`DROP TRIGGER question_archive_reference_guard ON exam_attempt_questions;
    CREATE TRIGGER question_archive_reference_guard BEFORE DELETE ON exam_attempt_questions
    FOR EACH ROW EXECUTE FUNCTION private.guard_archived_question_reference();`);
   const before=await snapshot(db), triggers=await states(db);
   await assert.rejects(db.exec(commit),/Unreviewed write trigger public.exam_attempt_questions.question_archive_reference_guard/);
   await db.exec('ROLLBACK');
   assert.deepEqual(await snapshot(db),before); assert.deepEqual(await states(db),triggers);
  } finally { await db.close(); }
 });
 for (const indirect of [false,true]) await t.test(`unknown ${indirect?'indirect':'direct'} cascading FK fails safely`, async () => {
  const db = await setup(PGlite); try {
   await db.exec(indirect ? 'CREATE TABLE surprise(id int REFERENCES exam_attempt_questions ON DELETE CASCADE)' : 'CREATE TABLE surprise(id uuid REFERENCES exam_attempts ON DELETE CASCADE)');
   const before=await snapshot(db), triggers=await states(db);
   await assert.rejects(db.exec(commit),/Unreviewed FK/); await db.exec('ROLLBACK');
   assert.deepEqual(await snapshot(db),before); assert.deepEqual(await states(db),triggers);
  } finally { await db.close(); }
 });
 await t.test('failure after trigger disable restores data and trigger DDL on rollback', async () => {
  const db = await setup(PGlite); try {
   const before=await snapshot(db), triggers=await states(db);
   await assert.rejects(db.exec(commit.replace('WITH deleted AS (', () => "DO $$ BEGIN RAISE EXCEPTION 'injected failure'; END $$;\nWITH deleted AS (")),/injected failure/);
   await db.exec('ROLLBACK');
   assert.deepEqual(await snapshot(db),before); assert.deepEqual(await states(db),triggers);
   await assert.rejects(db.exec("DELETE FROM exam_attempts WHERE subject_name='VirtualPet'"),/immutable/);
  } finally { await db.close(); }
 });
});
