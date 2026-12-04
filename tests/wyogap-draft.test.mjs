import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import * as XLSX from 'xlsx';
import { parseWyogapFull } from '../src/lib/import/wyogap-full.js';
import { prepareWyogapDraft, normalizeWyogapMapping, WYOGAP_DRAFT_CONTRACT } from '../src/lib/import/wyogap-draft.js';
import { createWyogapPost } from '../src/lib/server/wyogap-import.js';
import { createWyogapSandbox } from './database/wyogap-draft-sandbox.mjs';
import { getCategoryOptions } from '../src/lib/student/exam.js';
const migration = fs.readFileSync('docs/database/contracts/wyogap-bank-draft-v1.sql','utf8');
const files = fs.readdirSync('storage/wyogap-original').filter(n=>n.endsWith('.xlsx'));
// Test-owned explicit mappings, not importer filename inference.
const mappings = [
 {education_level_id:'sd',subject_code:'BI-SD',grade:6},
 {education_level_id:'sd',subject_code:'MAT-SD',grade:6},
 {education_level_id:'smp',subject_code:'BI-SMP',grade:9},
 {education_level_id:'smp',subject_code:'MAT-SMP',grade:9},
];
function payload(bytes,mapping,name='arbitrary.xlsx') {
 const archive=parseWyogapFull(bytes,name); return {...prepareWyogapDraft(archive,mapping),archive,source:{sha256:createHash('sha256').update(bytes).digest('hex'),byteLength:bytes.length},originalBase64:Buffer.from(bytes).toString('base64')};
}
function small() {
 const w=XLSX.utils.book_new();XLSX.utils.book_append_sheet(w,XLSX.utils.aoa_to_sheet([
 ['question_code','question_type','pertanyaan','pilihan_jawaban','kunci_jawaban','clue','theme','topic','estimate_minutes','stimulus'],
 ['TEST-DRAFT','PG_TUNGGAL','Apa?','A. Satu\nB. Dua','A','Petunjuk','Tema','Topik',1.5,'Stimulus']]),'SOAL');
 return XLSX.write(w,{type:'buffer',bookType:'xlsx',compression:true});
}
const clone=p=>structuredClone(p);

test('explicit academic mapping, source conflicts, enum semantics, bounds and renamed originals',()=>{
 for(let i=0;i<files.length;i++) {
  const bytes=fs.readFileSync('storage/wyogap-original/'+files[i]);const p=payload(bytes,mappings[i]);
  assert.equal(p.issues.length,0);assert.equal(p.questions.length,i===3?720:520);
  assert.deepEqual(p.questions,payload(bytes,mappings[i],'no-academic-hint.xlsx').questions);
  assert.ok(payload(bytes,{}).issues.length);assert.ok(payload(bytes,{...mappings[i],grade:12}).issues.length);
  assert.ok(p.questions.every(q=>q.cognitive_level===null));
  for (const q of p.questions) for (const v of q.versions) if (v.categories.length) {
   const expected = JSON.parse(v.categories[0].category_label);
   assert.deepEqual(getCategoryOptions(v.categories), expected);
  }
 }
 assert.throws(()=>normalizeWyogapMapping({subject_code:'math'}));assert.throws(()=>normalizeWyogapMapping({grade:7}));assert.throws(()=>normalizeWyogapMapping({unexpected:1}));
 const r=parseWyogapFull(small());r.entities.find(e=>e.kind==='version').data.estimate_minutes=121;assert.ok(prepareWyogapDraft(r,mappings[0]).issues.length);
});

test('DRAFT RPC real four workbooks: full roundtrip, exact retry, no overwrite, rollback, permissions, ACL/RLS',{timeout:120000},async()=>{
 const db=await createWyogapSandbox();
 try {
  await db.exec(migration);await db.exec(migration); // migration idempotent
  await db.exec("SET ROLE authenticated; SET test.actor='00000000-0000-0000-0000-000000000001'; SET test.permission='yes'");
  const stage=async p=>(await db.query('SELECT public.import_wyogap_draft_v1($1::jsonb) result',[JSON.stringify(p)])).rows[0].result;
  for(let i=0;i<files.length;i++) {
   const bytes=fs.readFileSync('storage/wyogap-original/'+files[i]),p=payload(bytes,mappings[i]);
   const first=await stage(p);assert.equal(first.duplicate,false);assert.deepEqual(first.counts,p.counts);
   assert.equal((await stage(p)).duplicate,true);assert.equal((await stage(p)).batch_id,first.batch_id);
   const renamed=clone(p);renamed.archive.fileName='renamed.xlsx';assert.equal((await stage(renamed)).duplicate,true);
   const changed=clone(p);changed.questions[0].theme='changed';await assert.rejects(stage(changed),/different dataset/);
   await db.exec('RESET ROLE');
   const stored=(await db.query('SELECT archive,original,dataset FROM wyogap_draft_private.batches WHERE id=$1',[first.batch_id])).rows[0];
   assert.deepEqual(Buffer.from(stored.original),Buffer.from(bytes));assert.deepEqual(stored.archive,JSON.parse(JSON.stringify(p.archive)));assert.deepEqual(stored.dataset,p.questions);
   for(const q of p.questions) {
    const actual=(await db.query('SELECT * FROM questions WHERE question_code=$1',[q.question_code])).rows[0];
    assert.equal(actual.theme,q.theme);assert.equal(actual.topic,q.topic);assert.equal(actual.question_status,'DRAFT');assert.equal(actual.usage_rights,null);
    const versions=(await db.query('SELECT * FROM question_versions WHERE question_id=$1 ORDER BY version_number',[actual.id])).rows;
    assert.equal(versions.length,q.versions.length);
    for(let j=0;j<versions.length;j++) { const v=versions[j],expected=q.versions[j];
     assert.equal(v.version_status,'DRAFT');assert.equal(v.is_current,false);assert.equal(v.clue,expected.clue);assert.equal(Number(v.estimate_minutes),expected.estimate_minutes);
     assert.equal(v.question_text,expected.question_text);assert.equal(v.explanation,expected.explanation);
     const options=(await db.query('SELECT option_code,option_text,option_order,is_correct,explanation FROM question_options WHERE question_version_id=$1 ORDER BY option_order',[v.id])).rows;
     assert.deepEqual(options,expected.options);
     const categories=(await db.query('SELECT item_number,item_text,category_label,correct_category,explanation FROM question_category_items WHERE question_version_id=$1 ORDER BY item_number',[v.id])).rows;
     assert.deepEqual(categories,expected.categories);
     if(expected.stimulus) {const s=(await db.query('SELECT * FROM question_stimuli WHERE id=$1',[v.stimulus_id])).rows[0];assert.equal(s.content_text,expected.stimulus);assert.equal(s.stimulus_status,'DRAFT');}
    }
   }
   await db.exec('SET ROLE authenticated');
   const otherMapping=clone(p);otherMapping.mapping={};await assert.rejects(stage(otherMapping),/already exists/);
   await db.exec("SET test.actor='00000000-0000-0000-0000-000000000002'");await assert.rejects(stage(p),/already exists/);
   await db.exec("SET test.actor='00000000-0000-0000-0000-000000000001'");
  }
  const p=payload(small(),mappings[0]);
  for(const mutate of [x=>x.source.sha256='0'.repeat(64),x=>x.questions[0].subject_code='MAT-SMP',x=>x.questions[0].versions[0].estimate_minutes=0,x=>x.counts.option=99,x=>x.questions[0].versions[0].options[1].option_code='A',x=>x.questions[0].versions[0].options[0].is_correct=false]) {
   const bad=clone(p);mutate(bad);await assert.rejects(stage(bad));
  }
  // A valid multi-version workbook is not collapsed to a single current version.
  const w=XLSX.utils.book_new();
  for (const [name, rows] of Object.entries({
   PETUNJUK:[['info'],['local']], QUESTIONS:[['question_code','education_level_id','grade','subject_code','question_type','question_text'],['MULTI','sd',6,'MAT-SD','PG_TUNGGAL','source']],
   QUESTION_VERSIONS:[['question_code','version_number','question_text','version_status','is_current','content_hash'],['MULTI',1,'V1','PUBLISHED',true,'untrusted'],['MULTI',2,'V2','PUBLISHED',true,'untrusted']],
   QUESTION_OPTIONS:[['question_code','version_number','option_code','option_text','is_correct'],['MULTI',1,'A','One',true],['MULTI',1,'B','Two',false],['MULTI',2,'A','One',false],['MULTI',2,'B','Two',true]],
   QUESTION_CATEGORY_ITEMS:[['question_code','version_number','item_number','item_text']], RINGKASAN_TOPIK:[['topic']], VALIDASI:[['check']],
  })) XLSX.utils.book_append_sheet(w,XLSX.utils.aoa_to_sheet(rows),name);
  const multi=payload(XLSX.write(w,{type:'buffer',bookType:'xlsx',compression:true}),{});
  assert.equal(multi.issues.length,0);assert.equal((await stage(multi)).counts.version,2);
  await assert.rejects(db.query('SELECT * FROM wyogap_draft_private.batches'),/permission denied/);
  await db.exec('RESET ROLE');assert.equal((await db.query('SELECT count(*)::int n FROM questions')).rows[0].n,2281);assert.equal((await db.query('SELECT count(*)::int n FROM wyogap_draft_private.batches')).rows[0].n,5);
  assert.equal((await db.query('SELECT count(*)::int n FROM question_versions WHERE is_current OR version_status<>\'DRAFT\'')).rows[0].n,0);
  assert.equal((await db.query("SELECT relrowsecurity FROM pg_class WHERE oid='wyogap_draft_private.batches'::regclass")).rows[0].relrowsecurity,true);
  await db.exec("SET ROLE authenticated; SET test.permission='no'");await assert.rejects(stage(p),/Permission denied/);
  await db.exec("SET test.permission='yes'; SET test.actor=''");await assert.rejects(stage(p),/Permission denied/);
  await db.exec('RESET ROLE; SET ROLE anon');await assert.rejects(db.query('SELECT public.wyogap_draft_capability()'),/permission denied/);
 } finally {await db.close();}
});

test('server draft adapter reparses original, mapping errors fail before RPC, conflicts/missing capability/ambiguous receipt',async()=>{
 const bytes=small();let calls=[],saved;
 const post=createWyogapPost({requireAdminPermission:async()=>({allowed:true,supabase:{rpc:async(name,args)=>{
  calls.push(name);if(name==='wyogap_draft_capability')return {data:{contract:WYOGAP_DRAFT_CONTRACT,activation:false}};
  saved=args.p_payload;return {data:{success:true,contract:WYOGAP_DRAFT_CONTRACT,batch_id:'one',sha256:saved.source.sha256,status:'DRAFT',activation:false,counts:saved.counts}};
 }}})});
 const req=(mapping=mappings[0],more={})=>new Request('http://localhost/api/import/wyogap?action=import-draft&fileName=neutral.xlsx',{method:'POST',headers:{'content-type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','x-import-confirmation':'IMPORT BANK DRAFT','x-wyogap-mapping':JSON.stringify(mapping),...more},body:bytes});
 assert.equal((await post(req({}))).status,422);assert.equal(calls.length,0);
 assert.equal((await post(req(mappings[0],{'x-wyogap-mapping':'bad json'}))).status,422);
 assert.equal((await post(req(mappings[0],{'x-import-confirmation':'STAGE DRAFT'}))).status,400);
 assert.equal((await post(req())).status,200);assert.equal(saved.originalBase64,bytes.toString('base64'));assert.deepEqual(saved.questions,payload(bytes,mappings[0]).questions);
 for(const [response,status] of [[{error:{code:'23505'}},409],[{error:{code:'other'}},502],[{data:{success:true}},502]]) {
  const handler=createWyogapPost({requireAdminPermission:async()=>({allowed:true,supabase:{rpc:async n=>n==='wyogap_draft_capability'?{data:{contract:WYOGAP_DRAFT_CONTRACT,activation:false}}:response}})});
  assert.equal((await handler(req())).status,status);
 }
 const missing=createWyogapPost({requireAdminPermission:async()=>({allowed:true,supabase:{rpc:async()=>({error:{code:'PGRST202'}})}})});assert.equal((await missing(req())).status,409);
});
