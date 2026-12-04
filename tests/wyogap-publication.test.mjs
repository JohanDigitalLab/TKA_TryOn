import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { createWyogapSandbox } from './database/wyogap-draft-sandbox.mjs';
import { prepareWyogapBank, normalizeWyogapPublication, WYOGAP_BANK_CONTRACT } from '../src/lib/import/wyogap-publication.js';
import { createWyogapPost } from '../src/lib/server/wyogap-import.js';
import { parseWyogapFull } from '../src/lib/import/wyogap-full.js';
import * as XLSX from 'xlsx';
const rights={usage_rights:'IZIN_TERTULIS',source_reference:'Local written permission evidence',note:'Operator verified all content and answers',verified:true,metadata_verified:true};
const actor='00000000-0000-0000-0000-000000000001';
function bytes() { const w=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(w,XLSX.utils.aoa_to_sheet([['question_code','question_type','pertanyaan','pilihan_jawaban','kunci_jawaban'],['LOCAL-V2','PG_TUNGGAL','Apa?','A. Satu\nB. Dua','A']]),'SOAL'); return XLSX.write(w,{type:'buffer',bookType:'xlsx'}); }
function payload(mode='DRAFT') { const raw=bytes(),archive=parseWyogapFull(raw,'local.xlsx');const p={...prepareWyogapBank(archive,{education_level_id:'sd',grade:6,subject_code:'BI-SD'},mode,mode==='DRAFT'?{}:rights),archive,source:{sha256:createHash('sha256').update(raw).digest('hex'),byteLength:raw.length},originalBase64:raw.toString('base64'),confirmation:`IMPORT BANK ${mode}`}; const v=structuredClone(p.questions[0].versions[0]);v.version_number=2;p.questions[0].versions.push(v);p.counts.version=2;p.counts.option=4;return p; }
async function setup() {
 const db=await createWyogapSandbox();
 await db.exec(`CREATE TABLE auth.users(id uuid PRIMARY KEY); INSERT INTO auth.users VALUES ('${actor}');
 CREATE FUNCTION private.school_actor() RETURNS uuid LANGUAGE plpgsql AS $$ BEGIN IF auth.uid() IS NULL OR current_setting('test.active',true)='no' THEN RAISE EXCEPTION 'Active verified account required' USING ERRCODE='42501'; END IF; RETURN auth.uid(); END $$;
 CREATE OR REPLACE FUNCTION private.has_admin_permission(text) RETURNS boolean LANGUAGE sql AS $$ SELECT current_setting('test.permission',true)='yes' AND $1 IS DISTINCT FROM current_setting('test.denied',true) $$;
 CREATE TABLE public.question_reviews(id uuid DEFAULT gen_random_uuid(),question_id uuid,question_version_id uuid,reviewer_id uuid,review_action text,review_notes text);
 CREATE TABLE public.question_archive_audit(question_id uuid);
 CREATE TABLE public.question_workflow_audit(id uuid DEFAULT gen_random_uuid(),question_id uuid,question_version_id uuid,actor_id uuid,action text,notes text,created_at timestamptz DEFAULT now());`);
 await db.exec(fs.readFileSync('tests/database/wyogap-workflow-snapshot.sql','utf8'));
 const sql=fs.readFileSync('docs/database/contracts/wyogap-bank-v2.sql','utf8'); await db.exec(sql);await db.exec(sql);
 await db.exec(`SET ROLE authenticated; SET test.actor='${actor}'; SET test.permission='yes'`);
 return db;
}
test('publication normalization requires explicit mode, rights, metadata and evidence',()=>{
 assert.equal(normalizeWyogapPublication().mode,'DRAFT');
 for(const r of [{}, {...rights,verified:false},{...rights,metadata_verified:false},{...rights,usage_rights:'UNKNOWN'},{...rights,note:''},{...rights,source_reference:''}]) assert.throws(()=>normalizeWyogapPublication('PUBLISH_ALL',r));
 assert.throws(()=>normalizeWyogapPublication('bad'));assert.throws(()=>normalizeWyogapPublication('DRAFT',rights));
});
for(const mode of ['DRAFT','PUBLISH_ALL']) test(`${mode}: direct RPC permissions, atomic failures, receipt conflicts, archive, latest current and workflow compatibility`,async()=>{
 const db=await setup();const p=payload(mode);const call=x=>db.query('SELECT import_wyogap_bank_v2($1::jsonb) result',[JSON.stringify(x)]).then(r=>r.rows[0].result);
 try {
  for(const permission of mode==='PUBLISH_ALL'?['import','view','review','moderate','publish']:['import']) {await db.exec(`SET test.denied='bank_soal.${permission}'`);await assert.rejects(call(p),/Permission denied/);}await db.exec("SET test.denied=''; SET test.active='no'");await assert.rejects(call(p),/Active verified/);await db.exec("SET test.active='yes'");
  if(mode==='PUBLISH_ALL') for(const r of [{},{...rights,verified:false},{...rights,usage_rights:'BAD'},{...rights,metadata_verified:false}]) await assert.rejects(call({...p,rights:r}),/rights/);
  for(const mutate of [x=>x.confirmation='',x=>x.counts.option=99,x=>x.questions[0].versions[1].options[0].is_correct=false,x=>x.questions[0].versions[1].options[1].option_code='A']) {const bad=structuredClone(p);mutate(bad);await assert.rejects(call(bad));}
  await db.exec('RESET ROLE');assert.equal((await db.query('SELECT count(*)::int n FROM questions')).rows[0].n,0);assert.equal((await db.query('SELECT count(*)::int n FROM wyogap_bank_v2_private.batches')).rows[0].n,0);await db.exec('SET ROLE authenticated');
  // Fail during publication of the SECOND question, after first question/audit writes.
  if(mode==='PUBLISH_ALL') {
   const batch=structuredClone(p);batch.questions.push({...structuredClone(p.questions[0]),question_code:'LOCAL-V2-SECOND'});batch.counts={question:2,version:4,option:8,category:0};
   await db.exec(`RESET ROLE; CREATE FUNCTION private.test_reject_second_publish() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.question_code='LOCAL-V2-SECOND' AND NEW.question_status='PUBLISHED' THEN RAISE EXCEPTION 'Synthetic second publish failure'; END IF; RETURN NEW; END $$; CREATE TRIGGER test_reject_second_publish BEFORE UPDATE ON questions FOR EACH ROW EXECUTE FUNCTION private.test_reject_second_publish(); SET ROLE authenticated`);
   await assert.rejects(call(batch),/second publish failure/);
   await db.exec('RESET ROLE');
   for(const table of ['questions','question_versions','question_options','question_stimuli','question_reviews','wyogap_bank_v2_private.batches','wyogap_bank_v2_private.publication_audit']) assert.equal((await db.query(`SELECT count(*)::int n FROM ${table}`)).rows[0].n,0,table);
   await db.exec('DROP TRIGGER test_reject_second_publish ON questions; SET ROLE authenticated');
  }
  // Source activation/rights/approval claims are never operational instructions.
  p.questions[0].question_status='PUBLISHED';p.questions[0].usage_rights='ORISINAL';
  for(const v of p.questions[0].versions){v.version_status='PUBLISHED';v.is_current=true;v.approved_by='untrusted';}
  const first=await call(p);assert.equal(first.mode,mode);assert.equal(first.activation,mode==='PUBLISH_ALL');assert.equal((await call(p)).duplicate,true);
  const other=structuredClone(p);other.mode=mode==='DRAFT'?'PUBLISH_ALL':'DRAFT';other.rights=other.mode==='DRAFT'?{}:rights;other.confirmation=`IMPORT BANK ${other.mode}`;await assert.rejects(call(other),/mode\/rights conflict/);
  if(mode==='PUBLISH_ALL')await assert.rejects(call({...p,rights:{...rights,note:'Changed evidence note'}}),/mode\/rights conflict/);
  await assert.rejects(call({...p,mapping:{}}),/already exists/);
  await assert.rejects(db.query('SELECT * FROM wyogap_bank_v2_private.publication_audit'),/permission denied/);
  await db.exec('RESET ROLE');
  const stored=(await db.query('SELECT * FROM wyogap_bank_v2_private.batches')).rows[0];assert.deepEqual(Buffer.from(stored.original),Buffer.from(p.originalBase64,'base64'));assert.deepEqual(stored.archive,p.archive);assert.deepEqual(stored.dataset,p.questions);
  const q=(await db.query('SELECT * FROM questions')).rows[0],vs=(await db.query('SELECT * FROM question_versions ORDER BY version_number')).rows;
  assert.equal(q.question_status,mode==='DRAFT'?'DRAFT':'PUBLISHED');assert.equal(q.usage_rights,mode==='DRAFT'?null:rights.usage_rights);
  assert.deepEqual(vs.map(v=>[v.version_status,v.is_current]),mode==='DRAFT'?[['DRAFT',false],['DRAFT',false]]:[['SUPERSEDED',false],['PUBLISHED',true]]);
  assert.equal((await db.query('SELECT count(*)::int n FROM question_workflow_audit')).rows[0].n,0);
  const audits=(await db.query('SELECT * FROM wyogap_bank_v2_private.publication_audit')).rows;assert.equal(audits.length,mode==='DRAFT'?0:1);if(audits.length){assert.equal(audits[0].action,'IMPORT_PUBLISH');assert.equal(audits[0].actor_id,actor);assert.deepEqual(audits[0].rights,rights);}
  await db.exec('SET ROLE authenticated');if(mode==='DRAFT') await assert.rejects(db.query("SELECT review_question_version($1,$2,'PUBLISH','Normal publication test')",[q.id,vs[1].id]),/disetujui/);
  await db.exec('RESET ROLE');await db.query('INSERT INTO question_archive_audit VALUES ($1)',[q.id]);await db.query("UPDATE questions SET question_status='ARCHIVED' WHERE id=$1",[q.id]);await assert.rejects(db.query("UPDATE questions SET question_status='PUBLISHED' WHERE id=$1",[q.id]),/arsip/);
 } finally {await db.close();}
});
test('V2 PUBLISH_ALL: four real workbooks, all 2280 published, category keys and complete archives retained locally',{timeout:120000},async()=>{
 const db=await setup();const mappings=[['sd','BI-SD',6],['sd','MAT-SD',6],['smp','BI-SMP',9],['smp','MAT-SMP',9]];
 try {
  for(const [i,name] of fs.readdirSync('storage/wyogap-original').filter(n=>n.endsWith('.xlsx')).entries()) {
   const raw=fs.readFileSync('storage/wyogap-original/'+name),archive=parseWyogapFull(raw,name),[education_level_id,subject_code,grade]=mappings[i];
   const p={...prepareWyogapBank(archive,{education_level_id,subject_code,grade},'PUBLISH_ALL',rights),confirmation:'IMPORT BANK PUBLISH_ALL',archive,originalBase64:raw.toString('base64'),source:{sha256:createHash('sha256').update(raw).digest('hex'),byteLength:raw.length}};
   assert.equal(p.issues.length,0);
   const call=()=>db.query('SELECT import_wyogap_bank_v2($1::jsonb) result',[JSON.stringify(p)]).then(r=>r.rows[0].result);
   const receipt=await call();assert.equal(receipt.activation,true);assert.deepEqual(receipt.counts,p.counts);assert.equal((await call()).duplicate,true);
   await db.exec('RESET ROLE');const stored=(await db.query('SELECT original,archive,dataset FROM wyogap_bank_v2_private.batches WHERE id=$1',[receipt.batch_id])).rows[0];
   assert.deepEqual(Buffer.from(stored.original),Buffer.from(raw));assert.deepEqual(stored.archive,JSON.parse(JSON.stringify(archive)));assert.deepEqual(stored.dataset,p.questions);await db.exec('SET ROLE authenticated');
  }
  await db.exec('RESET ROLE');
  assert.equal((await db.query("SELECT count(*)::int n FROM questions WHERE question_status='PUBLISHED' AND usage_rights='IZIN_TERTULIS'")).rows[0].n,2280);
  assert.equal((await db.query("SELECT count(*)::int n FROM question_versions WHERE is_current AND version_status='PUBLISHED'")).rows[0].n,2280);
  assert.equal((await db.query('SELECT count(*)::int n FROM wyogap_bank_v2_private.publication_audit')).rows[0].n,2280);
  assert.equal((await db.query('SELECT count(*)::int n FROM question_workflow_audit')).rows[0].n,0);
  assert.equal((await db.query('SELECT count(*)::int n FROM question_category_items')).rows[0].n,1824);
  assert.equal((await db.query("SELECT count(*)::int n FROM question_stimuli WHERE stimulus_status<>'APPROVED' OR usage_rights<>'IZIN_TERTULIS'")).rows[0].n,0);
 } finally {await db.close();}
});
test('V2 adapter reparses bytes, rejects invalid rights, enforces publish permission and validates mode receipt',async()=>{
 const raw=bytes();let saved,calls=[];let denied='';let ambiguous=false;
 const handler=createWyogapPost({requireAdminPermission:async(req,permission)=>({allowed:permission!==denied,status:403,message:'Denied',supabase:{rpc:async(name,args)=>{calls.push(name);if(name==='wyogap_bank_capability_v2')return {data:{contract:WYOGAP_BANK_CONTRACT,modes:['DRAFT','PUBLISH_ALL']}};saved=args.p_payload;return {data:{success:true,contract:WYOGAP_BANK_CONTRACT,batch_id:'local',sha256:saved.source.sha256,mode:ambiguous?'DRAFT':saved.mode,rights:saved.rights,status:saved.mode==='DRAFT'?'DRAFT':'PUBLISHED',activation:saved.mode!=='DRAFT',counts:saved.counts}};}}})});
 const req=(mode='DRAFT',r={})=>new Request('http://localhost/api/import/wyogap?action=import-bank&fileName=local.xlsx',{method:'POST',headers:{'content-type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','x-wyogap-mode':mode,'x-import-confirmation':`IMPORT BANK ${mode}`,'x-wyogap-rights':JSON.stringify(r),'x-wyogap-mapping':JSON.stringify({education_level_id:'sd',grade:6,subject_code:'BI-SD'})},body:raw});
 assert.equal((await handler(req('PUBLISH_ALL'))).status,422);assert.equal(calls.length,0);
 denied='bank_soal.publish';assert.equal((await handler(req('PUBLISH_ALL',rights))).status,403);assert.equal(calls.length,0);denied='';
 for(const mode of ['DRAFT','PUBLISH_ALL']) {assert.equal((await handler(req(mode,mode==='DRAFT'?{}:rights))).status,200);assert.equal(saved.originalBase64,raw.toString('base64'));assert.equal(saved.mode,mode);}
 ambiguous=true;assert.equal((await handler(req('PUBLISH_ALL',rights))).status,502);
});
