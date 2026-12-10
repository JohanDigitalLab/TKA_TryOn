import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

// Local disposable PostgreSQL (PGlite/WASM) only. Never uses application credentials.
const defaultPglite = 'C:/Users/Yoga 7/AppData/Local/npm-cache/_npx/5451a941ffe99421/node_modules/@electric-sql/pglite/dist/index.js';
const modulePath = process.env.ACTIVE_INDEX_PGLITE_MODULE
  || process.env.VIRTUALPET_PGLITE_MODULE
  || process.env.MAPADVENTURE_PGLITE_MODULE
  || (existsSync(defaultPglite) ? defaultPglite : undefined);

const IDX = 'uq_exam_attempts_active_user_grade_subject';
const uid = '11111111-1111-1111-1111-111111111111';

// Definisi indeks yang terpantsau di produksi sebelum perbaikan (BOSSFIGHT tidak dikecualikan).
const DEPLOYED_INDEX = `CREATE UNIQUE INDEX ${IDX} ON public.exam_attempts USING btree (user_id, grade, subject_name)
  WHERE ((attempt_status = 'IN_PROGRESS'::text)
     AND (gamification_app IS DISTINCT FROM 'MAPADVENTURE'::text)
     AND (upper(COALESCE(gamification_app, ''::text)) <> 'VIRTUALPET'::text))`;

async function fixture(db) {
  await db.exec(`
    CREATE TABLE public.exam_attempts(
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id uuid, grade integer, subject_name text,
      duration_minutes integer NOT NULL DEFAULT 60,
      attempt_type varchar(20) NOT NULL,
      gamification_app text,
      attempt_status text NOT NULL DEFAULT 'IN_PROGRESS');
  `);
  await db.exec(DEPLOYED_INDEX);
}

const definition = (db) => db.query(
  `SELECT pg_get_indexdef(i.indexrelid) ddl FROM pg_index i JOIN pg_class c ON c.oid=i.indexrelid
   WHERE i.indrelid='public.exam_attempts'::regclass AND c.relname='${IDX}'`,
);

const insert = (type, app = null) =>
  `INSERT INTO public.exam_attempts(user_id,grade,subject_name,attempt_type,gamification_app)
   VALUES('${uid}',6,'Regresi',${type},${app})`;

test('active-attempt index migration: game sessions stop blocking exercise starts', { skip: !modulePath }, async (t) => {
  const { PGlite } = await import(pathToFileURL(modulePath).href);
  const db = new PGlite();
  t.after(() => db.close());
  const migration = await readFile(new URL('../docs/database/migration-active-index-exclude-gamification.sql', import.meta.url), 'utf8');

  await fixture(db);

  await t.test('reproduces the production collision before the migration', async () => {
    // Sesi Boss Fight aktif (attempt_type GAMIFICATION, app BOSSFIGHT) dihitung indeks lama.
    await db.exec(insert("'GAMIFICATION'", "'BOSSFIGHT'"));
    await assert.rejects(
      db.exec(insert("'EXERCISE'", 'NULL')),
      new RegExp(IDX),
      'sebelum migrasi, INSERT latihan harus menabrak unique constraint',
    );
  });

  await t.test('applies the migration and reaches the canonical target state', async () => {
    await db.exec('DELETE FROM public.exam_attempts');
    await db.exec(migration);
    const ddl = (await definition(db)).rows[0].ddl;
    // pg_get_indexdef menormalkan cast menjadi (attempt_type)::text; kedua bentuk valid.
    assert.match(ddl, /attempt_type\)?::?text IS DISTINCT FROM 'GAMIFICATION'::text/);
    assert.match(ddl, /attempt_status = 'IN_PROGRESS'::text/);
    // Klausa gamification_app lama (redundan) hilang.
    assert.doesNotMatch(ddl, /gamification_app/i);
  });

  await t.test('game sessions no longer collide, non-game sessions still do', async () => {
    // Semua tipe sesi game dikecualikan: BOSSFIGHT, VirtualPet (legacy), MAPADVENTURE.
    for (const app of ['BOSSFIGHT', 'VirtualPet', 'MAPADVENTURE']) {
      await db.exec(`DELETE FROM public.exam_attempts`);
      await db.exec(insert("'GAMIFICATION'", `'${app}'`));
      await db.exec(insert("'EXERCISE'", 'NULL')); // tidak boleh 23505
    }
    // Tidak diperlonggar berlebihan: dua sesi non-game tetap ditolak.
    await db.exec('DELETE FROM public.exam_attempts');
    await db.exec(insert("'TRYOUT'", 'NULL'));
    await assert.rejects(db.exec(insert("'EXERCISE'", 'NULL')), new RegExp(IDX));
  });

  await t.test('migration is idempotent and reports the target state', async () => {
    await db.exec('DELETE FROM public.exam_attempts');
    const before = (await definition(db)).rows[0].ddl;
    await db.exec(migration);
    const after = (await definition(db)).rows[0].ddl;
    assert.equal(after, before, 'rerun tidak boleh mengubah definisi');
  });
});
