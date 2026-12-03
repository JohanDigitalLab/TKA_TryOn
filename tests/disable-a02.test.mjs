import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const read = name => readFileSync(new URL(`../docs/database/${name}`, import.meta.url), 'utf8');
const migration = read('migration-disable-a02.sql');
const foundation = read('migration-stage-5-addendum-foundation.sql');
const unrestricted = read('migration-stage-9-unrestricted-learning.sql');
const names = ['public.a02_start', 'public.a02_evaluation', 'public.a02_subscription_context', 'private.a02_entitle'];
const header = (sql, name) => sql.match(new RegExp(`CREATE OR REPLACE FUNCTION ${name.replaceAll('.', '\\.')}\\([^]*?AS \\$\\$`))[0];
const cached = 'C:/Users/Yoga 7/AppData/Local/npm-cache/_npx/5451a941ffe99421/node_modules/@electric-sql/pglite/dist/index.js';
let modulePath = process.env.A02_PGLITE_MODULE || (existsSync(cached) ? pathToFileURL(cached).href : undefined);
if (!modulePath) {
  try { modulePath = import.meta.resolve('@electric-sql/pglite'); } catch { /* Tes source tetap berjalan tanpa engine lokal. */ }
} else if (!modulePath.startsWith('file:')) modulePath = pathToFileURL(modulePath).href;

test('signature, default, atribut keamanan dan batas perubahan A02', () => {
  for (const name of names) {
    assert.equal(header(migration, name).replace(/\s+/g, ' '), header(foundation, name).replace(/\s+/g, ' '));
  }
  assert.equal(header(migration, names[3]).replace(/\s+/g, ' '), header(unrestricted, names[3]).replace(/\s+/g, ' '));
  assert.equal((migration.match(/CREATE OR REPLACE FUNCTION/g) || []).length, 4);
  assert.equal((migration.match(/RAISE EXCEPTION 'A02_FEATURE_DISABLED'/g) || []).length, 3);
  assert.doesNotMatch(migration, /\b(?:DROP|INSERT|UPDATE|DELETE|TRUNCATE|ALTER TABLE|CREATE TABLE)\b/i);
  assert.match(migration, /FROM PUBLIC,anon,authenticated/);
  assert.match(migration, /NOTIFY pgrst,'reload schema'/);
});

test('PostgreSQL lokal: disabled, ACL, no-op internal, default dan idempotensi', { skip: !modulePath }, async t => {
  const { PGlite } = await import(modulePath);
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE SCHEMA private;
    GRANT USAGE ON SCHEMA private TO anon,authenticated;
    CREATE TABLE public.a02_trial_uses(id integer PRIMARY KEY, mode text);
    INSERT INTO public.a02_trial_uses VALUES (1,'tetap');
    CREATE TABLE public.school_calls(id integer);
    CREATE FUNCTION private.a02_actor() RETURNS uuid LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'DEPENDENCY_MUST_NOT_RUN'; END $$;`);
  // Header asli dipakai agar CREATE OR REPLACE benar-benar diuji terhadap nama/default lama.
  for (const name of names) {
    const body = name === names[3]
      ? " BEGIN INSERT INTO public.a02_trial_uses VALUES (2,'lama'); END $$;"
      : " BEGIN PERFORM private.a02_actor(); RETURN '{}'::jsonb; END $$;";
    await db.exec(header(foundation, name) + body);
    await db.exec(`GRANT EXECUTE ON FUNCTION ${name}(${name === names[0] ? 'uuid,boolean' : name === names[1] ? 'uuid,integer' : name === names[3] ? 'uuid,text,uuid' : ''}) TO anon,authenticated`);
  }
  await db.exec(`CREATE FUNCTION public.test_school() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
    BEGIN PERFORM private.a02_entitle(NULL,'school',NULL); INSERT INTO public.school_calls VALUES (1); END $$;
    REVOKE ALL ON FUNCTION public.test_school() FROM PUBLIC;
    GRANT EXECUTE ON FUNCTION public.test_school() TO authenticated;`);
  const catalog = async () => (await db.query(`SELECT oid, proname, pg_get_function_arguments(oid) args, proacl::text acl
    FROM pg_proc WHERE oid IN ('public.a02_start(uuid,boolean)'::regprocedure,
    'public.a02_evaluation(uuid,integer)'::regprocedure,'public.a02_subscription_context()'::regprocedure,
    'private.a02_entitle(uuid,text,uuid)'::regprocedure) ORDER BY oid`)).rows;
  const before = await catalog();
  const calls = ['public.a02_start(NULL)', 'public.a02_start(p_blueprint_id => NULL,p_adaptive => true)',
    'public.a02_evaluation(NULL)', 'public.a02_evaluation(p_school_id => NULL,p_grade => 9)', 'public.a02_subscription_context()'];
  for (let round = 0; round < 2; round++) {
    await db.exec(migration);
    const after = await catalog();
    assert.deepEqual(after.map(({ oid, args }) => ({ oid, args })), before.map(({ oid, args }) => ({ oid, args })));
    if (round === 0) before.splice(0, before.length, ...after);
    else assert.deepEqual(after, before);
    for (const call of calls) {
      await assert.rejects(db.query(`SELECT ${call}`), e => e.code === '0A000' && e.message === 'A02_FEATURE_DISABLED');
    }
    await db.exec("SELECT private.a02_entitle(NULL,'simulation'); SELECT private.a02_entitle(p_attempt_id => NULL,p_mode => NULL,p_school_id => NULL)");
    for (const role of ['anon', 'authenticated']) {
      await db.exec(`SET ROLE ${role}`);
      try {
        for (const call of [...calls, "private.a02_entitle(NULL,'school')"]) {
          await assert.rejects(db.query(`SELECT ${call}`), e => e.code === '42501' && /permission denied for function/.test(e.message));
        }
        if (role === 'authenticated') await db.exec('SELECT public.test_school()');
      } finally { await db.exec('RESET ROLE'); }
    }
    assert.deepEqual((await db.query('SELECT * FROM public.a02_trial_uses')).rows, [{ id: 1, mode: 'tetap' }]);
    assert.equal((await db.query('SELECT count(*)::int n FROM public.school_calls')).rows[0].n, round + 1);
  }
});
