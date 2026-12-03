import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const migration = read('../docs/database/migration-school-tryouts.sql');
let engine = process.env.ASSIGNMENTS_PGLITE_MODULE;
if (!engine) { try { engine = import.meta.resolve('@electric-sql/pglite'); } catch {} }
const cached = 'C:/Users/Yoga 7/AppData/Local/npm-cache/_npx/5451a941ffe99421/node_modules/@electric-sql/pglite/dist/index.js';
if (!engine && existsSync(cached)) engine = cached;
const id = '00000000-0000-0000-0000-000000000001';
const student = '00000000-0000-0000-0000-000000000002';
const other = '00000000-0000-0000-0000-000000000003';
const bootstrap = `CREATE ROLE anon; CREATE ROLE authenticated; CREATE SCHEMA auth;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('test.uid',true),'')::uuid $$;
CREATE TABLE schools(id uuid PRIMARY KEY,status text,school_type_id uuid);
CREATE TABLE school_types(id uuid PRIMARY KEY,education_level_id text);
CREATE TABLE profiles(id uuid PRIMARY KEY,school_id uuid,account_type text,account_status text,full_name text,nisn text);
CREATE TABLE subjects(subject_code text,name text,education_level_id text,is_active boolean);
CREATE TABLE subject_topics(subject_code text,theme text,topic text);
CREATE TABLE questions(id uuid PRIMARY KEY,subject_code text,education_level_id text,grade int,question_status text,question_code text,theme text,topic text);
CREATE TABLE question_versions(id uuid PRIMARY KEY,question_id uuid,is_current boolean,version_status text,question_text text);
CREATE TABLE exam_attempts(id uuid PRIMARY KEY,user_id uuid,attempt_status text);
INSERT INTO schools VALUES('${id}','active','${id}'),('${other}','active','${id}');
INSERT INTO school_types VALUES('${id}','sd');
INSERT INTO profiles VALUES('${id}','${id}','SCHOOL','active','School',NULL),('${student}','${id}','STUDENT','active','Student','123');
INSERT INTO subjects VALUES('M','Math','sd',true);
INSERT INTO subject_topics VALUES('M','Tema','Topik');
INSERT INTO questions VALUES('${id}','M','sd',6,'PUBLISHED','Q1','Tema','Topik');
INSERT INTO question_versions VALUES('${id}','${id}',true,'PUBLISHED','Soal');
SET school_tryouts.source='fresh'; SELECT set_config('test.uid','${id}',false);`;
const payload = { title: 'Tryout sekolah', subject: 'M', question_count: 2, start_at: '2099-01-01T09:00', deadline_at: '2099-01-02T09:00', type: 'SET', questions: [{ id, question_version_id: id, set_code: 'A' }, { id, question_version_id: id, set_code: 'B' }] };
const targets = ['tryouts','tryout_question_set','tryout_question_config','tryout_participants'];
const baseMigration = read('../docs/database/migration-create-assignments-tryouts.sql');
const baseTryouts = baseMigration.slice(baseMigration.indexOf('CREATE TABLE public.tryouts ('), baseMigration.indexOf('-- No policies:'));
test('compatible fixture uses actual base parent and detail DDL, not a renamed scheduled approximation', () => {
 const fixture=read('./database/tryouts-canonical.sql');
 assert.equal(fixture.slice(fixture.indexOf('CREATE TABLE public.tryouts (')).trim(),baseTryouts.trim());
 assert.match(baseTryouts,/CREATE TABLE public\.tryout_participants/);
 assert.doesNotMatch(fixture,/public\.scheduled_tryouts/);
});
for (const populated of [false,true]) test(`actual base participants in_place (${populated?'populated':'empty'}) preserves parent, children, FKs and attempts`,{skip:!engine},async t=>{
 const db=await database(t); await db.exec(bootstrap);
 await db.exec('CREATE TABLE tka_configurations(tka_code varchar(50) PRIMARY KEY)');
 await db.exec(baseTryouts);
 if(populated) await db.exec(`INSERT INTO tryouts(tryout_id,tryout_code,title,education_level,subject,grade,total_questions,start_at,deadline_at,type,school_id) VALUES('${id}','BASE','Base','sd','M',6,2,'2099-01-01','2099-01-02','SET','${id}'); INSERT INTO tryout_question_set VALUES('${other}','${id}','A','${id}','${id}'); INSERT INTO exam_attempts VALUES('${other}','${student}','SUBMITTED'); INSERT INTO tryout_participants VALUES('${other}','${id}','${student}','${other}')`);
 const state=async()=>({tables:await Promise.all(['tryouts','tryout_question_set','tryout_question_config','tryout_participants','exam_attempts'].map(async name=>({name,rows:(await db.query(`SELECT to_jsonb(t) row FROM ${name} t`)).rows,oid:(await db.query('SELECT to_regclass($1)::oid oid',[name])).rows[0].oid}))),fks:(await db.query("SELECT oid,conrelid,confrelid,conname FROM pg_constraint WHERE contype='f' ORDER BY oid")).rows});
 const before=await state(); await db.exec("SET school_tryouts.source='in_place'");
 await db.exec(migration);
 const after=await state();
 assert.deepEqual(after.tables,before.tables);
 assert.deepEqual(after.fks.filter(f=>before.fks.some(old=>old.oid===f.oid)),before.fks);
 await db.exec(migration); assert.deepEqual(await state(),after);
 assert.equal((await db.query("SELECT to_regclass('public.tryout_recipients') r")).rows[0].r,null);
});
test('fresh exact storage, fresh collision rollback and explicit in_place rerun',{skip:!engine},async t=>{
 const db=await database(t); await db.exec(bootstrap); await db.exec(migration);
 await db.query('SELECT school_tryouts_create($1::jsonb)',[JSON.stringify(payload)]);
 const before=await snapshot(db);
 assert.equal((await db.query("SELECT to_regclass('public.scheduled_tryouts') r")).rows[0].r,null);
 await assert.rejects(db.exec(migration),e=>e.code==='55000' && /fresh conflicts/.test(e.message)); await db.exec('ROLLBACK'); assert.deepEqual(await snapshot(db),before);
 await db.exec("SET school_tryouts.source='in_place'"); await db.exec(migration); assert.deepEqual(await snapshot(db),before);
});
test('in_place requires tryouts but can add missing requested children without replacing parent',{skip:!engine},async t=>{
 const db=await database(t); await db.exec(bootstrap); await db.exec("SET school_tryouts.source='in_place'");
 await assert.rejects(db.exec(migration),e=>e.code==='55000' && /requires public.tryouts/.test(e.message)); await db.exec('ROLLBACK');
 await db.exec('CREATE TABLE tka_configurations(tka_code varchar(50) PRIMARY KEY)');
 await db.exec(baseTryouts.slice(0,baseTryouts.indexOf('CREATE TABLE public.tryout_question_set (')));
 const before=(await db.query("SELECT 'tryouts'::regclass::oid oid")).rows;
 await db.exec(migration); assert.deepEqual((await db.query("SELECT 'tryouts'::regclass::oid oid")).rows,before);
 await db.query('SELECT school_tryouts_create($1::jsonb)',[JSON.stringify(payload)]);
 assert.equal((await db.query('SELECT count(*)::int n FROM tryout_question_set')).rows[0].n,2);
});
async function canonical(db, type = 'SET') {
 await db.exec('CREATE TABLE tka_configurations(tka_code varchar(50) PRIMARY KEY)');
 await db.exec(read('./database/tryouts-canonical.sql'));
 await db.exec(`INSERT INTO tryouts(tryout_id,tryout_code,title,education_level,subject,grade,total_questions,start_at,deadline_at,type,status,school_id) VALUES('${id}','OLD','Original','sd','M',6,2,'2099-01-01','2099-01-02','${type}','ACTIVE','${id}'); SET school_tryouts.source='in_place'`);
 if(type==='SET') await db.exec(`INSERT INTO tryout_question_set VALUES('${other}','${id}','A','${id}','${id}')`);
 else await db.exec(`INSERT INTO tryout_question_config VALUES('${other}','${id}','Tema','Topik',2)`);
}
async function snapshot(db) {
 return Promise.all(targets.map(async name => ({name, rows:(await db.query(`SELECT to_jsonb(t) row FROM ${name} t ORDER BY 1::text`)).rows, oid:(await db.query('SELECT to_regclass($1)::oid oid',[`public.${name}`])).rows[0].oid})));
}
for(const type of ['SET','RANDOM']) test(`canonical ${type} additive in-place preserves table OIDs, all values and attempts`,{skip:!engine},async t=>{
 const db=await database(t); await db.exec(bootstrap); await canonical(db,type);
 await db.exec(`INSERT INTO exam_attempts VALUES('${other}','${student}','IN_PROGRESS'); INSERT INTO tryout_participants VALUES('${other}','${id}','${student}','${other}')`);
 const foreignKeys = async () => (await db.query("SELECT oid,conrelid,confrelid,conname,pg_get_constraintdef(oid) definition FROM pg_constraint WHERE contype='f' AND conrelid IN (SELECT unnest($1::text[])::regclass) ORDER BY oid",[targets])).rows;
 const fks=await foreignKeys();
 const before=await snapshot(db); await db.exec(migration); assert.deepEqual(await snapshot(db),before);
 assert.deepEqual((await foreignKeys()).filter(f=>fks.some(old=>old.oid===f.oid)),fks);
 assert.deepEqual((await db.query("SELECT DISTINCT confrelid::regclass::text parent FROM pg_constraint WHERE contype='f' AND conrelid IN ('tryout_question_set'::regclass,'tryout_question_config'::regclass,'tryout_participants'::regclass) AND confrelid='tryouts'::regclass")).rows,[{parent:'tryouts'}]);
 const w=(await db.query(`SELECT school_tryouts_workspace(NULL,'${id}',NULL,'M') w`)).rows[0].w;
 assert.equal(w.tryouts[0].effective_status,'ACTIVE'); assert.equal(w.students[0].progress,'Sedang Dikerjakan');
 await assert.rejects(db.exec(`DELETE FROM exam_attempts WHERE id='${other}'`),e=>e.code==='23503');
 const upgradedFks=await foreignKeys();
 await db.exec("SET school_tryouts.source='in_place'"); await db.exec(migration); assert.deepEqual(await snapshot(db),before);
 assert.deepEqual(await foreignKeys(),upgradedFks);
});
test('canonical nullable historical token supports update and create on exact targets',{skip:!engine},async t=>{
 const db=await database(t); await db.exec(bootstrap); await canonical(db); await db.exec(migration);
 const w=(await db.query(`SELECT school_tryouts_workspace(NULL,'${id}') w`)).rows[0].w;
 assert.ok(w.tryouts[0].updated_at);
 await db.query('SELECT school_tryouts_update($1,$2::jsonb,$3::timestamp)',[id,JSON.stringify(payload),w.tryouts[0].updated_at]);
 await db.query('SELECT school_tryouts_create($1::jsonb)',[JSON.stringify({...payload,title:'New canonical'})]);
 assert.equal((await db.query('SELECT count(*)::int n FROM tryouts')).rows[0].n,2);
 assert.equal((await db.query('SELECT length(tryout_code)::int n FROM tryouts WHERE tryout_id<>$1',[id])).rows[0].n,20);
});
for(const live of [false,true]) test(`legacy ${live?'live':'repository'} fails closed without rename or alternate target`,{skip:!engine},async t=>{
 const db=await database(t); await db.exec(bootstrap);
 // Preserve the original scheduled signature in memory even if a local old-DDL edit renamed its declaration.
 const historical=read(live?'./database/scheduled-tryouts-live-legacy.sql':'../docs/database/migration-create-scheduled-tryout-tables.sql').replace(/(CREATE TABLE (?:IF NOT EXISTS )?public\.)tryouts\b/,'$1scheduled_tryouts');
 await db.exec(historical);
 await db.exec(`INSERT INTO scheduled_tryouts(id,tryout_code,label,start_at,${live?'deadline_at':'deadline'},school_uid,tka_code1,tka_code2) VALUES('${id}','OLD','Original','2099-01-01 09:00+07','2099-01-02 09:00+07','${id}','TKA1','TKA2'); INSERT INTO scheduled_tryout_users VALUES('${other}','${id}','${student}'); SET school_tryouts.source='in_place'`);
 const before=(await db.query('SELECT to_jsonb(s) row FROM scheduled_tryouts s UNION ALL SELECT to_jsonb(u) FROM scheduled_tryout_users u')).rows;
 await assert.rejects(db.exec(migration),e=>e.code==='55000' && /Competing tryout storage/.test(e.message) && /Preserve legacy scheduled_tryouts/.test(e.hint) && /No implicit source priority/.test(e.hint)); await db.exec('ROLLBACK');
 assert.deepEqual((await db.query('SELECT to_jsonb(s) row FROM scheduled_tryouts s UNION ALL SELECT to_jsonb(u) FROM scheduled_tryout_users u')).rows,before);
 assert.equal((await db.query("SELECT to_regclass('public.tryout_participants') r,to_regclass('public.school_tryout_events') alternate")).rows[0].r,null);
 assert.equal((await db.query("SELECT to_regclass('public.school_tryout_events') r")).rows[0].r,null);
});
for(const mode of ['timestamp','fk','owner','version','total','trigger','check','required','recipients','type','duplicate','school']) test(`in_place ${mode} conflict rolls back all additive changes`,{skip:!engine},async t=>{
 const db=await database(t); await db.exec(bootstrap); await canonical(db);
 const changes={timestamp:"ALTER TABLE tryouts ALTER COLUMN start_at TYPE timestamptz USING start_at AT TIME ZONE 'Asia/Jakarta'",fk:'ALTER TABLE tryout_question_set DROP CONSTRAINT tryout_question_set_tryout_id_fkey; CREATE TABLE wrong_parent(tryout_id uuid PRIMARY KEY); ALTER TABLE tryout_question_set ADD FOREIGN KEY(tryout_id) REFERENCES wrong_parent NOT VALID',owner:`INSERT INTO exam_attempts VALUES('${other}','${id}','SUBMITTED'); INSERT INTO tryout_participants VALUES('${other}','${id}','${student}','${other}')`,version:`INSERT INTO questions(id) VALUES('${other}'); UPDATE question_versions SET question_id='${other}'`,total:'UPDATE tryouts SET total_questions=0',trigger:'CREATE FUNCTION test_trigger() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RETURN NEW; END $$; CREATE TRIGGER custom BEFORE UPDATE ON tryouts FOR EACH ROW EXECUTE FUNCTION test_trigger()',check:'ALTER TABLE tryouts ADD CHECK(grade>0)',required:'ALTER TABLE tryouts ADD COLUMN required_extra text NOT NULL DEFAULT \'x\'; ALTER TABLE tryouts ALTER COLUMN required_extra DROP DEFAULT',recipients:'CREATE TABLE tryout_recipients(id uuid)',school:`INSERT INTO tryout_participants(tryout_id,user_id) VALUES('${id}','${student}'); UPDATE profiles SET school_id='${other}' WHERE id='${student}'`,type:'ALTER TABLE tryout_question_config ALTER COLUMN no_of_questions TYPE bigint',duplicate:`INSERT INTO question_versions VALUES('${other}','${id}',false,'PUBLISHED','Old'); INSERT INTO tryout_question_set VALUES('${student}','${id}','A','${id}','${other}')`};
 await db.exec(changes[mode]); const before=await snapshot(db);
 await assert.rejects(db.exec(migration),e=> e.code===({total:'23514',duplicate:'23505'}[mode]||'55000')); await db.exec('ROLLBACK'); assert.deepEqual(await snapshot(db),before);
 assert.equal((await db.query("SELECT to_regprocedure('public.school_tryouts_create(jsonb,uuid)') p")).rows[0].p,null);
});
test('scheduled storage alongside canonical tryouts rejects both source modes without touching either history',{skip:!engine},async t=>{
 const db=await database(t); await db.exec(bootstrap); await canonical(db);
 await db.exec(`CREATE TABLE scheduled_tryouts(id uuid PRIMARY KEY,label text); INSERT INTO scheduled_tryouts VALUES('${other}','Legacy history')`);
 const before=await snapshot(db);
 for(const mode of ['in_place','fresh']) {
  await db.query("SELECT set_config('school_tryouts.source',$1,false)",[mode]);
  await assert.rejects(db.exec(migration),e=>e.code==='55000'); await db.exec('ROLLBACK');
  assert.deepEqual(await snapshot(db),before);
  assert.deepEqual((await db.query('SELECT * FROM scheduled_tryouts')).rows,[{id:other,label:'Legacy history'}]);
 }
});
test('previous school snapshot storage is not silently ignored',{skip:!engine},async t=>{
 const db=await database(t); await db.exec(bootstrap); await canonical(db);
 await db.exec(`CREATE TABLE school_tryout_events(id uuid); INSERT INTO school_tryout_events VALUES('${other}')`);
 const before=await snapshot(db);
 await assert.rejects(db.exec(migration),e=>e.code==='55000' && /Competing tryout storage/.test(e.message)); await db.exec('ROLLBACK');
 assert.deepEqual(await snapshot(db),before); assert.equal((await db.query('SELECT id FROM school_tryout_events')).rows[0].id,other);
});
test('incompatible tryouts is rejected and explicit source required',{skip:!engine},async t=>{
 const db=await database(t); await db.exec(bootstrap); await db.exec('CREATE TABLE tryouts(id uuid); RESET school_tryouts.source');
 for(const mode of ['', 'canonical','scheduled','in_place','fresh']) {
  await db.query("SELECT set_config('school_tryouts.source',$1,false)",[mode]);
  await assert.rejects(db.exec(migration),e=>e.code==='55000'); await db.exec('ROLLBACK');
  assert.equal((await db.query("SELECT to_regclass('public.scheduled_tryouts') r")).rows[0].r,null);
 }
});
test('missing update metadata is added without replacing parent or historical values',{skip:!engine},async t=>{
 const db=await database(t); await db.exec(bootstrap); await canonical(db);
 await db.exec('ALTER TABLE tryouts DROP COLUMN updated_at; ALTER TABLE tryouts DROP COLUMN updated_by');
 const before=(await db.query("SELECT to_jsonb(t) row,'tryouts'::regclass::oid oid FROM tryouts t")).rows[0];
 await db.exec(migration);
 const after=(await db.query("SELECT to_jsonb(t)-'updated_at'-'updated_by' row,'tryouts'::regclass::oid oid FROM tryouts t")).rows[0];
 assert.deepEqual(after,before);
 await db.query('SELECT school_tryouts_create($1::jsonb)',[JSON.stringify({...payload,title:'After metadata upgrade'})]);
});
test('existing student read policy and reader see school writes in the same canonical tables',{skip:!engine},async t=>{
 const db=await database(t); await db.exec(bootstrap); await canonical(db);
 await db.exec(`GRANT USAGE ON SCHEMA auth TO authenticated; GRANT SELECT ON tryouts,tryout_participants TO authenticated;
 ALTER TABLE tryouts ENABLE ROW LEVEL SECURITY; ALTER TABLE tryout_participants ENABLE ROW LEVEL SECURITY;
 CREATE POLICY own_recipient ON tryout_participants FOR SELECT TO authenticated USING(user_id=auth.uid());
 CREATE POLICY recipient_event ON tryouts FOR SELECT TO authenticated USING(EXISTS(SELECT 1 FROM tryout_participants r WHERE r.tryout_id=tryouts.tryout_id AND r.user_id=auth.uid()));
 CREATE FUNCTION public.test_student_reader() RETURNS SETOF uuid LANGUAGE sql SECURITY INVOKER AS $$ SELECT t.tryout_id FROM public.tryouts t JOIN public.tryout_participants r USING(tryout_id) WHERE r.user_id=auth.uid() $$;`);
 const before=(await db.query('SELECT oid,polname,polqual::text FROM pg_policy ORDER BY polname')).rows;
 await db.exec(migration); assert.deepEqual((await db.query('SELECT oid,polname,polqual::text FROM pg_policy ORDER BY polname')).rows,before);
 const created=(await db.query('SELECT school_tryouts_create($1::jsonb) id',[JSON.stringify({...payload,title:'Visible to recipient'})])).rows[0].id;
 await db.query("SELECT school_tryouts_mutate($1,'ADD',$2)",[created,student]);
 await db.exec(`SELECT set_config('test.uid','${student}',false); SET ROLE authenticated`);
 assert.deepEqual((await db.query('SELECT test_student_reader() id')).rows,[{id:created}]);
 await assert.rejects(db.exec("UPDATE tryouts SET title='Bypass'"),e=>e.code==='42501');
 await db.exec('RESET ROLE');
});
test('base consumers literal/dynamic, incoming FK, owner, ACL and policies survive deployment and rerun',{skip:!engine},async t=>{
 const db=await database(t); await db.exec(bootstrap);
 await db.exec('CREATE TABLE tka_configurations(tka_code varchar(50) PRIMARY KEY)'); await db.exec(baseTryouts);
 await db.exec(`INSERT INTO tryouts(tryout_id,tryout_code,title,education_level,subject,grade,total_questions,start_at,deadline_at,type,school_id) VALUES('${id}','BASE','Base','sd','M',6,2,'2099-01-01','2099-01-02','SET','${id}');
 INSERT INTO tryout_question_set VALUES('${other}','${id}','A','${id}','${id}');
 INSERT INTO exam_attempts VALUES('${other}','${student}','SUBMITTED');
 INSERT INTO tryout_participants VALUES('${other}','${id}','${student}','${other}');
 CREATE TABLE participant_history(id uuid REFERENCES tryout_participants(tryout_participant_id));
 INSERT INTO participant_history VALUES('${other}');
 ALTER TABLE tryout_participants ENABLE ROW LEVEL SECURITY;
 GRANT USAGE ON SCHEMA auth TO authenticated;
 GRANT SELECT ON tryout_participants TO authenticated;
 CREATE POLICY own_participant ON tryout_participants FOR SELECT TO authenticated USING(user_id=auth.uid());
 CREATE FUNCTION participant_literal() RETURNS bigint LANGUAGE sql SECURITY INVOKER AS $$ SELECT count(*) FROM public.tryout_participants $$;
 CREATE FUNCTION participant_dynamic() RETURNS bigint LANGUAGE plpgsql SECURITY INVOKER AS $$ DECLARE n bigint; BEGIN EXECUTE 'SELECT count(*) FROM public.' || 'tryout_' || 'participants' INTO n; RETURN n; END $$;
 SET school_tryouts.source='in_place'`);
 const state=async()=>({
  table:(await db.query("SELECT oid,relowner,relacl::text,relrowsecurity,relforcerowsecurity FROM pg_class WHERE oid='tryout_participants'::regclass")).rows,
  policies:(await db.query('SELECT oid,polname,polqual::text FROM pg_policy ORDER BY oid')).rows,
  constraints:(await db.query("SELECT oid,conrelid,confrelid,pg_get_constraintdef(oid) def FROM pg_constraint WHERE conrelid IN ('tryout_participants'::regclass,'participant_history'::regclass) ORDER BY oid")).rows,
  functions:(await db.query("SELECT oid,prosrc,proowner,proacl::text FROM pg_proc WHERE proname IN ('participant_literal','participant_dynamic') ORDER BY oid")).rows,
  rows:(await db.query('SELECT * FROM tryout_participants')).rows,
  attempts:(await db.query('SELECT * FROM exam_attempts')).rows
 });
 const before=await state();
 for(let run=0;run<2;run++) { await db.exec(migration); assert.deepEqual(await state(),before); }
 await db.exec(`SELECT set_config('test.uid','${student}',false); SET ROLE authenticated`);
 assert.deepEqual((await db.query('SELECT participant_literal()::int a,participant_dynamic()::int b')).rows,[{a:1,b:1}]);
 await db.exec(`SELECT set_config('test.uid','${id}',false)`);
 assert.deepEqual((await db.query('SELECT participant_literal()::int a,participant_dynamic()::int b')).rows,[{a:0,b:0}]);
 await db.exec('RESET ROLE');
});
for(const body of ["PERFORM count(*) FROM public.tryout_recipients", "EXECUTE 'SELECT count(*) FROM public.' || 'tryout_' || 'recipients'"]) test(`unsafe alternative function text fails closed: ${body}`,{skip:!engine},async t=>{
 const db=await database(t); await db.exec(bootstrap); await canonical(db);
 await db.exec(`CREATE FUNCTION stale_consumer() RETURNS void LANGUAGE plpgsql AS $body$ BEGIN ${body}; END $body$;`);
 const before=await snapshot(db);
 await assert.rejects(db.exec(migration),e=>e.code==='55000' && /function references/.test(e.message)); await db.exec('ROLLBACK');
 assert.deepEqual(await snapshot(db),before);
});
test('storage diagnostic is read-only on empty and populated catalogs',{skip:!engine},async t=>{
 const db=await database(t); await db.exec(bootstrap);
 const sql=read('../docs/database/diagnose-school-tryout-storage.sql');
 await db.exec(sql); await canonical(db); const before=await snapshot(db); await db.exec(sql); assert.deepEqual(await snapshot(db),before);
});
async function database(t) {
 const { PGlite } = await import(engine.startsWith('file:') ? engine : pathToFileURL(engine).href);
 const db = new PGlite(); t.after(() => db.close()); return db;
}
test('migration has no destructive legacy conversion or assignment modifications', () => {
 assert.doesNotMatch(migration, /^\s*(?:DROP TABLE|TRUNCATE|ALTER TABLE public\.assignments|ALTER TABLE .* RENAME)/im);
 assert.ok(migration.includes(read('../docs/database/school-tryouts-reconcile.sql').trimEnd()));
 assert.deepEqual([...migration.matchAll(/CREATE TABLE IF NOT EXISTS public\.([a-z_]+)/g)].map(m=>m[1]),targets);
 const rpc=migration.slice(migration.indexOf('CREATE OR REPLACE FUNCTION private.tryout_school'));
 assert.doesNotMatch(rpc,/public\.(?:scheduled_tryouts|school_tryout_events|school_tryout_question_set|school_tryout_question_config|school_tryout_recipients|tryout_recipients)\b/);
 assert.doesNotMatch(migration, /(?:FROM|JOIN|INTO|UPDATE|TABLE|REFERENCES)\s+public\.scheduled_tryouts\b/i);
 assert.match(rpc, /public\.tryouts%ROWTYPE/);
 assert.match(migration, /SET school_tryouts\.source = 'in_place';/);
 assert.match(migration, /SET school_tryouts\.source = 'fresh';/);
 assert.match(migration, /FROM PUBLIC,anon,authenticated/);
 assert.match(migration, /WHERE tryout_id=p_id AND school_id=s FOR UPDATE/);
 assert.match(migration, /WHERE tryout_id=p_tryout_id AND school_id=s FOR UPDATE/);
 assert.ok(migration.indexOf('s:=private.tryout_school(s);') < migration.indexOf('WHERE tryout_id=p_tryout_id AND school_id=s FOR UPDATE'));
 assert.match(migration, /Deadline lewat selama lock/);
 assert.match(migration, /a\.deadline_at<=clock_timestamp\(\).*Deadline lewat selama validasi/s);
});
test('in-memory RPC lifecycle, validation, scope, token and archive', { skip: !engine && 'PGlite unavailable' }, async t => {
 const db = await database(t); await db.exec(bootstrap); await db.exec(migration);
 const create = p => db.query('SELECT school_tryouts_create($1::jsonb) id',[JSON.stringify(p)]);
 const aid = (await create(payload)).rows[0].id;
 const workspace = async () => (await db.query('SELECT school_tryouts_workspace(NULL,$1,NULL,$2) w',[aid,'M'])).rows[0].w;
 const token = async () => (await db.query('SELECT updated_at::text token FROM tryouts WHERE tryout_id=$1',[aid])).rows[0].token;
 const update = (p, tok) => db.query('SELECT school_tryouts_update($1,$2::jsonb,$3::timestamp)',[aid,JSON.stringify(p),tok]);
 const mutate = (action, uid = student, confirm = false) => db.query('SELECT school_tryouts_mutate($1,$2,$3,$4)',[aid,action,uid,confirm]);
 let w = await workspace(); assert.equal(w.tryouts[0].effective_status,'DRAFT'); assert.equal(w.tryouts[0].question_count,2);
 assert.deepEqual(w.selected_questions.map(q => q.set_code),['A','B']); assert.equal(w.questions.length,1); assert.equal(w.topics.length,1);
 for (const p of [{...payload,question_count:1},{...payload,question_count:101},{...payload,start_at:payload.deadline_at},{...payload,subject:'X'},{...payload,questions:[{id,question_version_id:id}]},{...payload,questions:[payload.questions[0],payload.questions[0]]},{...payload,type:'RANDOM',config:[{theme:'Invented',topic:'Topik',no_of_questions:1}]}]) await assert.rejects(create(p));
 await db.exec("UPDATE question_versions SET is_current=false"); await assert.rejects(create(payload));
 assert.equal((await workspace()).selected_questions.length,2);
 await db.exec("UPDATE question_versions SET is_current=true; UPDATE questions SET question_status='DRAFT'"); await assert.rejects(create(payload));
 await db.exec("UPDATE questions SET question_status='PUBLISHED'");
 const old = await token();
 await assert.rejects(update({...payload,question_count:1},old)); assert.equal((await workspace()).selected_questions.length,2);
 await update({...payload,title:'Judul baru'},old); await assert.rejects(update(payload,old),e => e.code==='40001');
 await db.exec("UPDATE tryouts SET status='ACTIVE'");
 assert.equal((await workspace()).tryouts[0].effective_status,'DRAFT');
 await update(payload,await token());
 await mutate('ADD'); await mutate('ADD'); assert.equal((await workspace()).tryouts[0].effective_status,'ACTIVE');
 await assert.rejects(update(payload,await token()),e=>e.code==='55000');
 // Actual attempt status vocabulary: COMPLETED is not a submitted exam.
 await db.exec(`INSERT INTO exam_attempts VALUES('${other}','${student}','IN_PROGRESS'); UPDATE tryout_participants SET attempt_id='${other}'`);
 for (const [status,progress] of [['IN_PROGRESS','Sedang Dikerjakan'],['SUBMITTED','Sudah Dikerjakan'],['COMPLETED','Belum Dikerjakan'],['NOT_STARTED','Belum Dikerjakan'],['EXPIRED','Belum Dikerjakan']]) {
  await db.query('UPDATE exam_attempts SET attempt_status=$1',[status]);
  assert.equal((await workspace()).students[0].progress,progress);
 }
 await db.exec(`UPDATE exam_attempts SET user_id='${id}',attempt_status='SUBMITTED'`);
 assert.equal((await workspace()).students[0].progress,'Belum Dikerjakan');
 await db.exec(`UPDATE profiles SET account_status='inactive' WHERE id='${student}'`);
 assert.equal((await workspace()).students[0].assigned,true);
 await assert.rejects(mutate('ADD'),e=>e.code==='42501');
 await mutate('REMOVE'); assert.equal((await workspace()).tryouts[0].effective_status,'DRAFT');
 assert.equal((await workspace()).students.length,0);
 await db.exec(`UPDATE profiles SET account_status='active' WHERE id='${student}'`);
 await assert.rejects(mutate('ARCHIVE',null,true)); await assert.rejects(mutate('INVALID'));
 await db.exec(`SELECT set_config('test.uid','${student}',false)`); await assert.rejects(workspace(),e=>e.code==='42501');
 await db.exec(`SELECT set_config('test.uid','${id}',false); UPDATE profiles SET account_status='inactive' WHERE id='${id}'`); await assert.rejects(workspace(),e=>e.code==='42501');
 await db.exec(`UPDATE profiles SET account_status='active' WHERE id='${id}'`);
 await assert.rejects(db.query('SELECT school_tryouts_workspace($1)',[other]),e=>e.code==='42501');
 await db.exec(`UPDATE profiles SET account_type='ADMIN' WHERE id='${id}'`);
 assert.equal((await db.query('SELECT school_tryouts_workspace($1) w',[other])).rows[0].w.school_id,other);
 await db.exec(`UPDATE profiles SET account_type=' school ' WHERE id='${id}'`);
 assert.equal((await workspace()).school_id,id);
 await db.exec(`UPDATE profiles SET account_type='SCHOOL' WHERE id='${id}'`);
 await update({...payload,type:'RANDOM',config:[{theme:'Tema',topic:'Topik',no_of_questions:2}]},await token());
 w=await workspace(); assert.equal(w.selected_questions.length,0); assert.equal(w.config[0].no_of_questions,2);
 await db.exec("UPDATE tryouts SET start_at='2000-01-01',deadline_at='2000-01-02'");
 assert.equal((await workspace()).tryouts[0].effective_status,'EXPIRED'); await assert.rejects(mutate('ADD')); await assert.rejects(mutate('REMOVE')); await assert.rejects(mutate('ARCHIVE',null,false));
 await mutate('ARCHIVE',null,true); assert.equal((await workspace()).tryouts[0].effective_status,'ARCHIVED');
 await assert.rejects(mutate('REMOVE')); await assert.rejects(update(payload,await token()));
 const acl=(await db.query("SELECT has_function_privilege('anon','public.school_tryouts_create(jsonb,uuid)','EXECUTE') anon,has_function_privilege('authenticated','private.tryout_write(uuid,jsonb,timestamp,uuid)','EXECUTE') helper,has_table_privilege('authenticated','public.tryouts','INSERT') direct")).rows[0];
 assert.deepEqual(acl,{anon:false,helper:false,direct:false});
});
