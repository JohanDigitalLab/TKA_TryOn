import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const sql = readFileSync(new URL('../docs/database/migration-create-assignments-tryouts.sql', import.meta.url), 'utf8');
let engine = process.env.ASSIGNMENTS_PGLITE_MODULE;
if (!engine) { try { engine = import.meta.resolve('@electric-sql/pglite'); } catch {} }
const cached = 'C:/Users/Yoga 7/AppData/Local/npm-cache/_npx/5451a941ffe99421/node_modules/@electric-sql/pglite/dist/index.js';
if (!engine && existsSync(cached)) engine = cached;
if (!engine) throw new Error('PGlite wajib tersedia: install terpisah atau set ASSIGNMENTS_PGLITE_MODULE');
const { PGlite } = await import(engine.startsWith('file:') ? engine : pathToFileURL(engine).href);
const id = '00000000-0000-0000-0000-000000000001';
const bad = '00000000-0000-0000-0000-000000000099';
// Independent contract: name:type, nullable suffix ?, default suffix =expression.
const audit = 'created_by:uuid? created_at:timestamp=now() updated_by:uuid? updated_at:timestamp?';
const common = 'title:varchar(255) education_level:varchar(10) subject:varchar(20) grade:int total_questions:int';
const states = "type:varchar(10)='RANDOM'::character~varying status:varchar(50)='DRAFT'::character~varying";
const spec = {
  assignments: `assignment_id:uuid=gen_random_uuid() ${common} due_at:timestamp ${states} school_id:uuid ${audit}`,
  assignment_question_set: 'assignment_set_id:uuid=gen_random_uuid() assignment_id:uuid question_id:uuid question_version_id:uuid',
  assignment_question_config: 'assignment_config_id:uuid=gen_random_uuid() assignment_id:uuid theme:varchar(255) topic:varchar(255) no_of_questions:int=1',
  assignment_recipients: 'assignment_recipient_id:uuid=gen_random_uuid() assignment_id:uuid user_id:uuid attempt_id:uuid?',
  scheduled_tryouts: `tryout_id:uuid=gen_random_uuid() tryout_code:varchar(20) ${common} start_at:timestamp deadline_at:timestamp ${states} school_id:uuid? tka_code:varchar(50)? tka_code1:varchar(50)? tka_code2:varchar(50)? tka_code3:varchar(50)? tka_code4:varchar(50)? ${audit}`,
  tryout_question_set: "tryout_set_id:uuid=gen_random_uuid() tryout_id:uuid set_code:varchar(50)='DEFAULT'::character~varying question_id:uuid question_version_id:uuid",
  tryout_question_config: 'tryout_config_id:uuid=gen_random_uuid() tryout_id:uuid theme:varchar(255) topic:varchar(255) no_of_questions:int=1',
  tryout_participants: 'tryout_participant_id:uuid=gen_random_uuid() tryout_id:uuid user_id:uuid attempt_id:uuid?',
};
const uniques = [['title'], ['assignment_id','question_id','question_version_id'], ['assignment_id','theme','topic'], ['assignment_id','user_id'], ['title'], ['tryout_id','set_code','question_id','question_version_id'], ['tryout_id','theme','topic'], ['tryout_id','user_id']];
async function setup(t) {
  const db = new PGlite(); t.after(() => db.close());
  await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; GRANT USAGE ON SCHEMA public TO anon, authenticated;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO PUBLIC, anon, authenticated;
    ${['schools','profiles','questions','question_versions','exam_attempts'].map(n => `CREATE TABLE ${n}(id uuid PRIMARY KEY); INSERT INTO ${n} VALUES('${id}');`).join('\n')}
    CREATE TABLE tka_configurations(tka_code varchar(50) UNIQUE NOT NULL); INSERT INTO tka_configurations VALUES('TKA');`);
  return db;
}
const code = expected => e => e.code === expected;
test('PGlite: seluruh kolom, tipe, null, default, PK, unique, FK dan keamanan', async t => {
  const db = await setup(t); await db.exec(sql);
  for (const [index, [table, contract]] of Object.entries(spec).entries()) {
    const cols = (await db.query(`SELECT a.attname name, format_type(a.atttypid,a.atttypmod) type, NOT a.attnotnull nullable, pg_get_expr(d.adbin,d.adrelid) def FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE a.attrelid='public.${table}'::regclass AND a.attnum>0 AND NOT a.attisdropped ORDER BY a.attnum`)).rows;
    const expected = contract.split(' ').map(token => {
      const pos = token.indexOf(':'); const name = token.slice(0,pos); let [type, def = null] = token.slice(pos+1).split('=');
      const nullable = type.endsWith('?'); type = type.replace('?', '');
      type = type.replace('varchar(', 'character varying(').replace(/^int$/, 'integer').replace(/^timestamp$/, 'timestamp without time zone');
      return { name, type, nullable, def: def?.replaceAll('~',' ') ?? null };
    });
    assert.deepEqual(cols, expected, table);
    const constraints = (await db.query(`SELECT contype, pg_get_constraintdef(oid) definition FROM pg_constraint WHERE conrelid='${table}'::regclass`)).rows;
    assert.deepEqual(constraints.filter(c=>c.contype==='p').map(c=>c.definition), [`PRIMARY KEY (${cols[0].name})`]);
    assert.deepEqual(constraints.filter(c=>c.contype==='u').map(c=>c.definition), [`UNIQUE (${uniques[index].join(', ')})`]);
    assert.equal((await db.query(`SELECT relrowsecurity FROM pg_class WHERE oid='${table}'::regclass`)).rows[0].relrowsecurity,true);
    assert.equal((await db.query(`SELECT count(*)::int n FROM pg_policy WHERE polrelid='${table}'::regclass`)).rows[0].n,0);
    for (const role of ['anon','authenticated']) {
      for (const privilege of ['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER']) {
        assert.equal((await db.query(`SELECT has_table_privilege('${role}','${table}','${privilege}') p`)).rows[0].p,false);
      }
      await db.exec(`SET ROLE ${role}`);
      await assert.rejects(db.query(`SELECT * FROM ${table}`),code('42501'));
      await assert.rejects(db.query(`INSERT INTO ${table} DEFAULT VALUES`),code('42501'));
      await assert.rejects(db.query(`UPDATE ${table} SET ${cols[0].name}=${cols[0].name}`),code('42501'));
      await assert.rejects(db.query(`DELETE FROM ${table}`),code('42501'));
      await db.exec('RESET ROLE');
    }
  }
  const fks = (await db.query(`SELECT c.conrelid::regclass::text tbl,a.attname col,c.confrelid::regclass::text parent,c.confdeltype,c.confupdtype FROM pg_constraint c JOIN pg_attribute a ON a.attrelid=c.conrelid AND a.attnum=c.conkey[1] WHERE c.contype='f'`)).rows;
  assert.equal(fks.length,25);
  const parents = { school_id:'schools',created_by:'profiles',updated_by:'profiles',user_id:'profiles',question_id:'questions',question_version_id:'question_versions',attempt_id:'exam_attempts',assignment_id:'assignments',tryout_id:'scheduled_tryouts',tka_code:'tka_configurations' };
  for (const fk of fks) { assert.equal(fk.parent,parents[fk.col.replace(/tka_code[1-4]/,'tka_code')]); assert.equal(fk.confdeltype,'a'); assert.equal(fk.confupdtype,'a'); }
  await seed(db);
  for (const fk of fks) {
    await assert.rejects(db.query(`UPDATE ${fk.tbl} SET ${fk.col}=$1`,[fk.col.startsWith('tka_code')?'missing':bad]),code('23503'));
    await assert.rejects(db.query(`DELETE FROM ${fk.parent}`),code('23503'));
  }
  await db.exec(`UPDATE assignments SET created_by=NULL,updated_by=NULL; UPDATE scheduled_tryouts SET created_by=NULL,updated_by=NULL,school_id=NULL,tka_code=NULL; UPDATE assignment_recipients SET attempt_id=NULL; UPDATE tryout_participants SET attempt_id=NULL;`);
  for (const [table, contract] of Object.entries(spec)) {
    const row=(await db.query(`SELECT * FROM ${table}`)).rows[0];
    assert.match(row[contract.split(':')[0]],/^[0-9a-f-]{36}$/);
    for (const token of contract.split(' ')) if(token.endsWith('?')) assert.equal(row[token.split(':')[0]],null);
    const pk=contract.split(':')[0];
    await assert.rejects(db.query(`INSERT INTO ${table} SELECT * FROM ${table}`),code('23505'));
    const columns=Object.keys(row).filter(c=>c!==pk);
    await assert.rejects(db.query(`INSERT INTO ${table} (${columns.join(',')}) SELECT ${columns.join(',')} FROM ${table}`),code('23505'));
    for (const token of contract.split(' ')) if(!token.split('=')[0].endsWith('?')) await assert.rejects(db.query(`UPDATE ${table} SET ${token.split(':')[0]}=NULL`),code('23502'));
  }
  for (const table of ['assignments','scheduled_tryouts']) {
    const row=(await db.query(`SELECT * FROM ${table}`)).rows[0]; assert.equal(row.type,'RANDOM'); assert.equal(row.status,'DRAFT'); assert.ok(row.created_at); assert.equal(row.updated_at,null);
    for (const type of ['RANDOM','SET']) await db.query(`UPDATE ${table} SET type=$1`,[type]);
    for (const status of ['DRAFT','ACTIVE','EXPIRED','ARCHIVED']) await db.query(`UPDATE ${table} SET status=$1`,[status]);
    for (const col of ['type','status']) await assert.rejects(db.query(`UPDATE ${table} SET ${col}='invalid'`),code('23514'));
    await db.query(`UPDATE ${table} SET grade=-1,total_questions=0`);
  }
  for (const table of ['assignment_question_config','tryout_question_config']) assert.equal((await db.query(`SELECT no_of_questions FROM ${table}`)).rows[0].no_of_questions,1);
  assert.equal((await db.query('SELECT set_code FROM tryout_question_set')).rows[0].set_code,'DEFAULT');
});
test('PGlite: tryout_code wajib, maksimal 20 karakter, tanpa default, dan boleh duplikat', async t => {
  const db = await setup(t); await db.exec(sql);
  const insert = `INSERT INTO scheduled_tryouts(tryout_code,title,education_level,subject,grade,total_questions,start_at,deadline_at) VALUES($1,$2,'SD','Math',0,0,'2026-01-01','2026-01-02')`;
  await assert.rejects(db.query(insert, [null, 'Null code']), code('23502'));
  await assert.rejects(db.query(`INSERT INTO scheduled_tryouts(title,education_level,subject,grade,total_questions,start_at,deadline_at) VALUES('Missing code','SD','Math',0,0,'2026-01-01','2026-01-02')`), code('23502'));
  await assert.rejects(db.query(insert, ['A'.repeat(21), 'Too long']), code('22001'));
  await db.query(insert, ['A'.repeat(20), 'First']);
  await db.query(insert, ['A'.repeat(20), 'Duplicate code']);
  assert.deepEqual((await db.query('SELECT tryout_code FROM scheduled_tryouts')).rows,
    [{ tryout_code: 'A'.repeat(20) }, { tryout_code: 'A'.repeat(20) }]);
});
async function seed(db) {
  await db.exec(`INSERT INTO assignments(assignment_id,title,education_level,subject,grade,total_questions,due_at,school_id) VALUES('${id}','Same','SD','Math',0,0,'2026-01-01','${id}');
    INSERT INTO scheduled_tryouts(tryout_id,tryout_code,title,education_level,subject,grade,total_questions,start_at,deadline_at) VALUES('${id}','TRYOUT','Same','SD','Math',0,0,'2026-01-02','2026-01-01');
    INSERT INTO assignment_question_set(assignment_id,question_id,question_version_id) VALUES('${id}','${id}','${id}');
    INSERT INTO tryout_question_set(tryout_id,question_id,question_version_id) VALUES('${id}','${id}','${id}');
    INSERT INTO assignment_question_config(assignment_id,theme,topic) VALUES('${id}','theme','topic');
    INSERT INTO tryout_question_config(tryout_id,theme,topic) VALUES('${id}','theme','topic');
    INSERT INTO assignment_recipients(assignment_id,user_id) VALUES('${id}','${id}');
    INSERT INTO tryout_participants(tryout_id,user_id) VALUES('${id}','${id}');`);
  // Populate nullable FKs temporarily to exercise every FK, then restore nullable contract.
  for (const table of ['assignments','scheduled_tryouts']) {
    await db.exec(`UPDATE ${table} SET created_by='${id}',updated_by='${id}'`);
  }
  await db.exec(`UPDATE scheduled_tryouts SET school_id='${id}',tka_code='TKA'; UPDATE assignment_recipients SET attempt_id='${id}'; UPDATE tryout_participants SET attempt_id='${id}';`);
}
test('PGlite: benturan setiap tabel rollback utuh, termasuk schema scheduled_tryouts lama dan rerun', async t => {
  const db=await setup(t);
  for(const table of Object.keys(spec)) {
    await db.exec(`CREATE TABLE ${table}(legacy text); INSERT INTO ${table} VALUES('preserved');`);
    await assert.rejects(db.exec(sql),code(table==='scheduled_tryouts'?'P0001':'42P07')); await db.exec('ROLLBACK');
    assert.deepEqual((await db.query(`SELECT * FROM ${table}`)).rows,[{legacy:'preserved'}]);
    for(const other of Object.keys(spec).filter(n=>n!==table)) assert.equal((await db.query('SELECT to_regclass($1) r',[other])).rows[0].r,null);
    await db.exec(`DROP TABLE ${table}`);
  }
  await db.exec(sql); await seed(db);
  const saved=(await db.query('SELECT * FROM scheduled_tryouts')).rows;
  const before=(await db.query('SELECT oid,relname FROM pg_class ORDER BY oid')).rows;
  await assert.rejects(db.exec(sql),code('42P07')); await db.exec('ROLLBACK');
  assert.deepEqual((await db.query('SELECT oid,relname FROM pg_class ORDER BY oid')).rows,before);
  assert.deepEqual((await db.query('SELECT * FROM scheduled_tryouts')).rows,saved);
});

const dashboardSql=readFileSync(new URL('../docs/database/migration-mstudent-dashboard.sql',import.meta.url),'utf8').replaceAll('\r\n','\n');
const liveDashboardSql=readFileSync(new URL('./database/mstudent-actions-live.sql',import.meta.url),'utf8');
async function dashboardFixture(db, definition=liveDashboardSql) {
  await db.exec(`CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    ALTER TABLE exam_attempts ADD user_id uuid, ADD subject_name text, ADD attempt_type text, ADD attempt_status text, ADD deadline_at timestamptz;
    CREATE TABLE subjects(subject_code text PRIMARY KEY, name text);
    INSERT INTO subjects VALUES('MATH','Matematika'),('SCI','IPA');
    ALTER TABLE tka_configurations ADD subject_code text;
    UPDATE tka_configurations SET subject_code='MATH';
    INSERT INTO tka_configurations VALUES('SCI','SCI'),('MATH2','MATH');`);
  await db.exec(definition);
}
test('PGlite: RPC live pengguna terintegrasi, kontrak assignment dan akses peserta tetap aman', async t => {
  const db=await setup(t); await liveLegacy(db); await dashboardFixture(db);
  const ownerBefore=(await db.query("SELECT proowner,proacl FROM pg_proc WHERE oid='get_mstudent_actions(text,integer)'::regprocedure")).rows;
  await db.exec(sql);
  assert.equal((await db.query("SELECT to_regclass('scheduled_tryout_users') r")).rows[0].r,null);
  for (const table of Object.keys(spec)) assert.equal((await db.query(`SELECT count(*)::int n FROM ${table}`)).rows[0].n,0);
  const times=(await db.query("SELECT format_type(atttypid,atttypmod) type FROM pg_attribute WHERE attrelid='scheduled_tryouts'::regclass AND attname IN ('start_at','deadline_at')")).rows;
  assert.deepEqual(times,[{type:'timestamp without time zone'},{type:'timestamp without time zone'}]);
  assert.deepEqual((await db.query("SELECT proowner,proacl FROM pg_proc WHERE oid='get_mstudent_actions(text,integer)'::regprocedure")).rows,ownerBefore);
  await db.exec(`INSERT INTO profiles VALUES('${bad}'); INSERT INTO schools VALUES('${bad}');
    INSERT INTO exam_attempts(id,user_id,subject_name,attempt_type,attempt_status,deadline_at)
    SELECT gen_random_uuid(),'${id}','Tugas '||n,'ASSIGNMENT',CASE WHEN n%2=0 THEN 'IN_PROGRESS' ELSE 'NOT_STARTED' END,now()+interval '2 days' FROM generate_series(1,7) n;
    INSERT INTO exam_attempts(id,user_id,subject_name,attempt_type,attempt_status,deadline_at)
    VALUES(gen_random_uuid(),'${bad}','Other','ASSIGNMENT','NOT_STARTED',now()+interval '2 days'),
    (gen_random_uuid(),'${id}','Done','ASSIGNMENT','COMPLETED',now()+interval '2 days'),
    (gen_random_uuid(),'${id}','Expired','ASSIGNMENT','NOT_STARTED',now()-interval '1 day');
    INSERT INTO scheduled_tryouts(tryout_code,title,education_level,subject,grade,total_questions,start_at,deadline_at,status,school_id,tka_code)
    SELECT 'CODE','Schedule '||n,'SD','Math',6,10,(now() AT TIME ZONE 'Asia/Jakarta') + (n-2)*interval '1 day',
      (now() AT TIME ZONE 'Asia/Jakarta')+interval '10 days',
      CASE WHEN n<=7 THEN 'ACTIVE' WHEN n=8 THEN 'DRAFT' WHEN n=9 THEN 'EXPIRED' ELSE 'ARCHIVED' END,'${id}','TKA'
    FROM generate_series(1,10) n;
    UPDATE scheduled_tryouts SET tka_code1='SCI',tka_code2='MATH2',tka_code4='SCI';
    INSERT INTO tryout_participants(tryout_id,user_id) SELECT tryout_id,'${id}' FROM scheduled_tryouts;
    INSERT INTO scheduled_tryouts(tryout_code,title,education_level,subject,grade,total_questions,start_at,deadline_at,status,school_id)
    VALUES('OTHER','Other school','SD','Math',6,10,now(),now()+interval '1 day','ACTIVE','${bad}');
    INSERT INTO tryout_participants(tryout_id,user_id) SELECT tryout_id,'${bad}' FROM scheduled_tryouts WHERE title='Other school';`);
  await db.exec('SET ROLE anon');
  await assert.rejects(db.query("SELECT get_mstudent_actions('ASSIGNMENT')"),code('42501'));
  await db.exec('RESET ROLE; SET ROLE authenticated');
  await assert.rejects(db.query("SELECT get_mstudent_actions('ASSIGNMENT')"),code('42501'));
  await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)",[id]);
  for(const kind of ['ASSIGNMENT','SCHEDULED_TRYOUT']) {
    const result=(await db.query('SELECT get_mstudent_actions($1,1) result',[kind])).rows[0].result;
    assert.equal(result.total,7); assert.equal(result.rows.length,5);
    if(kind==='SCHEDULED_TRYOUT') for(const row of result.rows) assert.equal(row.subject_name,'Matematika, IPA');
    for(const row of result.rows) { assert.deepEqual(Object.keys(row).sort(),['event_at','id','subject_name']); assert.ok(Number.isFinite(Date.parse(row.event_at))); }
    const second=(await db.query('SELECT get_mstudent_actions($1,2) result',[kind])).rows[0].result;
    assert.equal(second.rows.length,2); assert.equal(new Set([...result.rows,...second.rows].map(r=>r.id)).size,7);
    assert.deepEqual((await db.query('SELECT get_mstudent_actions($1,3) result',[kind])).rows[0].result,{total:7,rows:[]});
  }
  const expected=(await db.query(`SELECT id,subject_name,deadline_at AS event_at FROM exam_attempts WHERE user_id='${id}' AND attempt_type='ASSIGNMENT' AND attempt_status IN ('NOT_STARTED','IN_PROGRESS') AND deadline_at>now() ORDER BY event_at,id LIMIT 5`)).rows;
  const actual=(await db.query("SELECT get_mstudent_actions('ASSIGNMENT') result")).rows[0].result.rows;
  assert.deepEqual(actual.map(r=>({...r,event_at:new Date(r.event_at).toISOString()})),expected.map(r=>({...r,event_at:new Date(r.event_at).toISOString()})));
  await assert.rejects(db.query("SELECT get_mstudent_actions('INVALID',1)"),code('22023'));
  await assert.rejects(db.query("SELECT get_mstudent_actions('ASSIGNMENT',0)"),code('22023'));
  await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)",[bad]);
  assert.equal((await db.query("SELECT get_mstudent_actions('SCHEDULED_TRYOUT') result")).rows[0].result.total,1);
  assert.equal((await db.query("SELECT get_mstudent_actions('ASSIGNMENT') result")).rows[0].result.total,1);
  await db.exec('RESET ROLE');
  const scheduled=(await db.query("SELECT get_mstudent_actions('SCHEDULED_TRYOUT') result")).rows[0].result.rows;
  const scheduledExpected=(await db.query(`SELECT s.tryout_id id, '-' AS subject_name, s.start_at AT TIME ZONE 'Asia/Jakarta' event_at FROM scheduled_tryouts s WHERE title='Other school'`)).rows;
  assert.deepEqual(scheduled.map(r=>({...r,event_at:new Date(r.event_at).toISOString()})),scheduledExpected.map(r=>({...r,event_at:new Date(r.event_at).toISOString()})));
  const before=(await db.query('SELECT * FROM scheduled_tryouts ORDER BY tryout_id')).rows;
  await assert.rejects(db.exec(sql),code('42P07')); await db.exec('ROLLBACK');
  assert.deepEqual((await db.query('SELECT * FROM scheduled_tryouts ORDER BY tryout_id')).rows,before);
});
for(const variant of ['historical','outer whitespace','quoted search path']) test(`PGlite: reviewed ${variant} accepted with strict metadata`,async t=>{
  const db=await setup(t); await legacy(db);
  const definition=variant==='historical'?dashboardSql:variant==='outer whitespace'
    ?liveDashboardSql.replace('$live$DECLARE', '$live$ \t\nDECLARE').replace('END;$live$', 'END;\n\t $live$'):liveDashboardSql;
  await dashboardFixture(db,definition);
  const before=(await db.query("SELECT proconfig,pg_get_functiondef(oid) definition FROM pg_proc WHERE oid='get_mstudent_actions(text,integer)'::regprocedure")).rows[0];
  assert.deepEqual(before.proconfig,['search_path=pg_catalog']);
  assert.match(before.definition,/SET search_path TO 'pg_catalog'/);
  if(variant==='quoted search path') await db.query("UPDATE pg_proc SET proconfig=ARRAY['search_path=\"pg_catalog\"'] WHERE oid='get_mstudent_actions(text,integer)'::regprocedure");
  await db.exec(sql);
  const body=(await db.query("SELECT prosrc FROM pg_proc WHERE oid='get_mstudent_actions(text,integer)'::regprocedure")).rows[0].prosrc;
  assert.match(body,/a\.attempt_status/); assert.match(body,/a\.deadline_at AS event_at/);
  assert.doesNotMatch(body,/a\.status|a\.deadline AS|c\.subject_name/);
});
const normalizeLines = text => text.replace(/\r\n|\r/g, '\n');
for (const [name, migrationEnding, fixtureEnding] of [
  ['editor LF migration / CRLF live', '\n', '\r\n'],
  ['Windows CRLF migration / LF live', '\r\n', '\n'],
  ['both CRLF (derived JOIN mixed endings)', '\r\n', '\r\n'],
  ['CR migration / LF live', '\r', '\n'],
  ['LF migration / CR live', '\n', '\r'],
]) test(`PGlite: newline normalization ${name}`, async t => {
  const db = await setup(t); await legacy(db);
  await dashboardFixture(db, normalizeLines(liveDashboardSql).replaceAll('\n', fixtureEnding));
  await db.exec(normalizeLines(sql).replaceAll('\n', migrationEnding));
  const body = (await db.query("SELECT prosrc FROM pg_proc WHERE oid='get_mstudent_actions(text,integer)'::regprocedure")).rows[0].prosrc;
  assert.match(body, /tryout_participants/);
  assert.match(body, /JOIN public\.subjects d on d\.subject_code=c\.subject_code/);
  assert.equal((await db.query("SELECT to_regclass('scheduled_tryout_users') r")).rows[0].r, null);
});
for(const drift of ['body','internal whitespace','literal','metadata','search path','default','unknown consumer']) test(`PGlite: known RPC plus ${drift} rolls back safely`,async t=>{
  const db=await setup(t); await legacy(db); await dashboardFixture(db);
  if(drift==='body') await db.exec(`CREATE OR REPLACE FUNCTION get_mstudent_actions(p_kind text,p_page integer DEFAULT 1) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$ BEGIN RETURN '{}'::jsonb; END $$`);
  if(drift==='internal whitespace') await db.exec(liveDashboardSql.replace('RETURN v_result;', 'RETURN  v_result;'));
  if(drift==='literal') await db.exec(liveDashboardSql.replace('Silakan login terlebih dahulu.', 'Silakan  login terlebih dahulu.'));
  if(drift==='metadata') await db.exec('ALTER FUNCTION get_mstudent_actions(text,integer) SECURITY INVOKER');
  if(drift==='search path') await db.exec('ALTER FUNCTION get_mstudent_actions(text,integer) SET search_path=public,pg_catalog');
  if(drift==='default') await db.exec(liveDashboardSql.replace('DEFAULT 1', 'DEFAULT 2'));
  if(drift==='unknown consumer') await db.exec(`CREATE FUNCTION unrelated() RETURNS void LANGUAGE plpgsql AS $$ BEGIN PERFORM 1 FROM scheduled_tryouts; END $$`);
  const before=(await db.query("SELECT prosrc,prosecdef FROM pg_proc WHERE oid='get_mstudent_actions(text,integer)'::regprocedure")).rows;
  // Exercise rejection with transport normalization too, not just LF/LF.
  await assert.rejects(db.exec(normalizeLines(sql).replaceAll('\n', '\r\n')), error => {
    assert.equal(error.code, 'P0001');
    if (drift !== 'unknown consumer') {
      const detail = JSON.parse(error.detail);
      const predicate = ({metadata:'security_definer', 'search path':'search_path', default:'default_expression'})[drift] ?? 'known_body';
      assert.equal(detail.predicates[predicate], false);
      assert.ok(detail.failed_predicates.includes(predicate));
      assert.match(detail.body.normalized_md5, /^[a-f0-9]{32}$/);
      assert.equal(detail.known_normalized_md5.length, 3);
      assert.equal(typeof detail.body.crlf, 'number');
      assert.equal(typeof detail.body.cr, 'number');
      assert.equal(typeof detail.body.lf, 'number');
      assert.doesNotMatch(error.detail, /Silakan|v_user_id|SELECT|RETURN/);
    }
    return true;
  }); await db.exec('ROLLBACK');
  assert.deepEqual((await db.query("SELECT prosrc,prosecdef FROM pg_proc WHERE oid='get_mstudent_actions(text,integer)'::regprocedure")).rows,before);
  assert.equal((await db.query('SELECT count(*)::int n FROM scheduled_tryout_users')).rows[0].n,1);
});
const legacySql=readFileSync(new URL('../docs/database/migration-create-scheduled-tryout-tables.sql',import.meta.url),'utf8');
const liveLegacySql=readFileSync(new URL('./database/scheduled-tryouts-live-legacy.sql',import.meta.url),'utf8');
async function liveLegacy(db) {
  await db.exec(liveLegacySql);
  await db.exec(`INSERT INTO scheduled_tryouts(id,tryout_code,label,start_at,deadline_at,school_uid,tka_code1)
    VALUES('${id}','OLD','Old','2026-01-01T00:00:00+07','2026-01-02T00:00:00+07','${id}','TKA');
    INSERT INTO scheduled_tryout_users(id,scheduled_tryouts,user_id) VALUES('${id}','${id}','${id}');`);
}
async function legacy(db) {
  await db.exec(legacySql);
  await db.exec(`INSERT INTO scheduled_tryouts(id,tryout_code,label,start_at,deadline,school_uid,tka_code1)
    VALUES('${id}','OLD','Old','2026-01-01','2026-01-02','${id}','TKA');
    INSERT INTO scheduled_tryout_users(id,scheduled_tryouts,user_id) VALUES('${id}','${id}','${id}');`);
}
test('PGlite: actual legacy DDL and data replaced, only authorized pair removed',async t=>{
  const db=await setup(t); await legacy(db);
  await db.exec(`CREATE TABLE question_configs_keep(value text); INSERT INTO question_configs_keep VALUES('keep');`);
  await db.exec(sql);
  assert.equal((await db.query("SELECT to_regclass('scheduled_tryout_users') r")).rows[0].r,null);
  for(const table of Object.keys(spec)) assert.equal((await db.query(`SELECT count(*)::int n FROM ${table}`)).rows[0].n,0);
  assert.deepEqual((await db.query('SELECT * FROM question_configs_keep')).rows,[{value:'keep'}]);
  await seed(db);
  for(let n=1;n<=4;n++) {
    assert.equal((await db.query(`SELECT tka_code${n} c FROM scheduled_tryouts`)).rows[0].c,null);
    await db.exec(`UPDATE scheduled_tryouts SET tka_code${n}='TKA'`);
    await assert.rejects(db.exec(`UPDATE scheduled_tryouts SET tka_code${n}='invalid'`),code('23503'));
    await db.exec(`UPDATE scheduled_tryouts SET tka_code${n}=NULL`);
  }
});
for(const dependency of ['parent view','child view','foreign key','textual PLpgSQL','unexpected column','snapshot drift','missing child']) {
  test(`PGlite: ${dependency} fails closed and preserves legacy data`,async t=>{
    const db=await setup(t); await legacy(db);
    if(dependency==='parent view') await db.exec('CREATE VIEW blocker AS SELECT * FROM scheduled_tryouts');
    if(dependency==='child view') await db.exec('CREATE VIEW blocker AS SELECT * FROM scheduled_tryout_users');
    if(dependency==='foreign key') await db.exec('CREATE TABLE blocker(parent uuid REFERENCES scheduled_tryouts(id))');
    if(dependency==='textual PLpgSQL') await db.exec(`CREATE FUNCTION old_consumer() RETURNS integer LANGUAGE plpgsql AS $$ BEGIN PERFORM 1 FROM public.scheduled_tryout_users; RETURN 1; END $$`);
    if(dependency==='unexpected column') await db.exec('ALTER TABLE scheduled_tryouts ADD COLUMN surprise text');
    if(dependency==='snapshot drift') await db.exec('ALTER TABLE scheduled_tryouts RENAME COLUMN deadline TO deadline_at');
    if(dependency==='missing child') await db.exec('DROP TABLE scheduled_tryout_users');
    const before=(await db.query('SELECT * FROM scheduled_tryouts')).rows;
    // An inbound FK creates internal triggers: the exact no-trigger guard rejects it first.
    await assert.rejects(db.exec(sql),code(['parent view','child view'].includes(dependency)?'2BP01':'P0001'));
    await db.exec('ROLLBACK');
    assert.deepEqual((await db.query('SELECT * FROM scheduled_tryouts')).rows,before);
    if(dependency!=='missing child') assert.equal((await db.query('SELECT count(*)::int n FROM scheduled_tryout_users')).rows[0].n,1);
    assert.equal((await db.query("SELECT to_regclass('assignments') r")).rows[0].r,null);
  });
}
test('PGlite: standalone new scheduled schema is never dropped',async t=>{
  const db=await setup(t); await db.exec(sql); await seed(db);
  // Remove only the unrelated new tables in this test fixture, not in the migration.
  await db.exec('DROP TABLE assignment_question_set,assignment_question_config,assignment_recipients,assignments,tryout_question_set,tryout_question_config,tryout_participants');
  const before=(await db.query('SELECT * FROM scheduled_tryouts')).rows;
  await assert.rejects(db.exec(sql),code('P0001')); await db.exec('ROLLBACK');
  assert.deepEqual((await db.query('SELECT * FROM scheduled_tryouts')).rows,before);
});

for (const [name, ddl] of [
  ['types only', 'ALTER TABLE scheduled_tryouts RENAME COLUMN deadline_at TO deadline'],
  ['rename only', 'ALTER TABLE scheduled_tryouts ALTER start_at TYPE timestamp without time zone, ALTER deadline_at TYPE timestamp without time zone'],
  ['start type only', 'ALTER TABLE scheduled_tryouts ALTER deadline_at TYPE timestamp without time zone'],
  ['deadline type only', 'ALTER TABLE scheduled_tryouts ALTER start_at TYPE timestamp without time zone'],
  ['extra default', "ALTER TABLE scheduled_tryouts ALTER label SET DEFAULT 'drift'"],
  ['nullable required code', 'ALTER TABLE scheduled_tryouts ALTER tka_code1 DROP NOT NULL'],
  ['extra constraint', 'ALTER TABLE scheduled_tryout_users ADD UNIQUE(user_id)'],
  ['generated column', 'ALTER TABLE scheduled_tryouts DROP description; ALTER TABLE scheduled_tryouts ADD description text GENERATED ALWAYS AS (label::text) STORED'],
  ['trigger', 'CREATE FUNCTION marker() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RETURN NEW; END $$; CREATE TRIGGER marker BEFORE UPDATE ON scheduled_tryout_users FOR EACH ROW EXECUTE FUNCTION marker()'],
  ['inheritance', 'CREATE TABLE inherited_probe() INHERITS(scheduled_tryouts)'],
  ['dependency', 'CREATE VIEW blocker AS SELECT * FROM scheduled_tryout_users'],
  ['collision', 'CREATE TABLE assignments(marker text)'],
]) test(`PGlite: live legacy ${name} rejected with complete rollback`, async t=>{
  const db=await setup(t); await liveLegacy(db); await dashboardFixture(db); await db.exec(ddl);
  const snapshot=async()=>({
    parent:(await db.query('SELECT * FROM scheduled_tryouts')).rows,
    child:(await db.query('SELECT * FROM scheduled_tryout_users')).rows,
    rpc:(await db.query("SELECT pg_get_functiondef(oid) definition,proowner,proacl FROM pg_proc WHERE oid='get_mstudent_actions(text,integer)'::regprocedure")).rows,
    catalog:(await db.query('SELECT oid,relname FROM pg_class ORDER BY oid')).rows,
  });
  const before=await snapshot();
  await assert.rejects(db.exec(sql),code(name==='dependency'?'2BP01':name==='collision'?'42P07':'P0001'));
  await db.exec('ROLLBACK'); assert.deepEqual(await snapshot(),before);
  for(const table of Object.keys(spec).filter(n=>n!=='scheduled_tryouts' && !(name==='collision' && n==='assignments')))
    assert.equal((await db.query('SELECT to_regclass($1) r',[table])).rows[0].r,null);
});
const diagnosticSql=readFileSync(new URL('../docs/database/diagnose-assignments-tryouts-legacy.sql',import.meta.url),'utf8');
test('PGlite: diagnostic catalog read-only, absent pair and rich metadata without rows',async t=>{
  const db=await setup(t);
  const run=async()=> (await db.exec(diagnosticSql)).flatMap(r=>r.rows??[]).find(r=>r.legacy_schema_diagnostic)?.legacy_schema_diagnostic;
  assert.match(diagnosticSql,/REPEATABLE READ READ ONLY/);
  const missing=await run(); assert.equal(missing.relations.length,2);
  for(const r of missing.relations) { assert.equal(r.exists,false); assert.deepEqual(r.columns,[]); }
  await legacy(db);
  await db.exec("ALTER TABLE scheduled_tryouts RENAME COLUMN deadline TO deadline_at; CREATE FUNCTION diagnostic_trigger() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RETURN NEW; END $$; CREATE TRIGGER diagnostic_marker BEFORE UPDATE ON scheduled_tryout_users FOR EACH ROW EXECUTE FUNCTION diagnostic_trigger();");
  const before=(await db.query('SELECT * FROM scheduled_tryouts')).rows;
  const result=await run();
  const parent=result.relations.find(r=>r.relation==='public.tryouts');
  assert.equal(parent.relation_kind,'r'); assert.equal(parent.is_partition,false);
  assert.equal(parent.columns[5].name,'deadline_at'); assert.equal(parent.columns[5].type,'timestamp without time zone');
  assert.equal(parent.columns[5].not_null,true); assert.equal(parent.columns[5].default,null);
  assert.equal(parent.columns[0].default,'gen_random_uuid()');
  assert.ok(parent.constraints.some(c=>c.definition==='PRIMARY KEY (id)'));
  assert.equal(result.relations[0].triggers[0].name,'diagnostic_marker');
  assert.doesNotMatch(JSON.stringify(result),/00000000-0000|2026-01-01|Old/);
  assert.deepEqual((await db.query('SELECT * FROM scheduled_tryouts')).rows,before);
  await db.exec('CREATE TABLE inherited_probe() INHERITS (scheduled_tryouts)');
  assert.equal((await run()).relations.find(r=>r.relation===parent.relation).inheritance[0].child,'public.inherited_probe');
});
for(const drift of ['column','constraint']) test('PGlite: expected/actual DETAIL '+drift+' preserves data and reviewed RPC',async t=>{
  const db=await setup(t); await legacy(db); await dashboardFixture(db);
  await db.exec(drift==='column'?'ALTER TABLE scheduled_tryouts RENAME COLUMN deadline TO deadline_at':'ALTER TABLE scheduled_tryout_users ADD CONSTRAINT extra_unique UNIQUE(user_id)');
  const before=(await db.query('SELECT * FROM scheduled_tryouts')).rows;
  const rpc=(await db.query("SELECT prosrc FROM pg_proc WHERE oid='get_mstudent_actions(text,integer)'::regprocedure")).rows;
  await assert.rejects(db.exec(sql),e=>{
    assert.equal(e.code,'P0001'); const detail=JSON.parse(e.detail);
    assert.ok(Array.isArray(detail.expected)); assert.ok(Array.isArray(detail.actual));
    assert.notDeepEqual(detail.expected,detail.actual);
    if(drift==='column') { assert.match(detail.expected[5],/^deadline\|/); assert.match(detail.actual[5],/^deadline_at\|/); }
    else { assert.deepEqual(detail.expected,['PRIMARY KEY (id)']); assert.ok(detail.actual.includes('UNIQUE (user_id)')); }
    return true;
  });
  await db.exec('ROLLBACK');
  assert.deepEqual((await db.query('SELECT * FROM scheduled_tryouts')).rows,before);
  assert.deepEqual((await db.query("SELECT prosrc FROM pg_proc WHERE oid='get_mstudent_actions(text,integer)'::regprocedure")).rows,rpc);
  assert.equal((await db.query("SELECT to_regclass('assignments') r")).rows[0].r,null);
});
