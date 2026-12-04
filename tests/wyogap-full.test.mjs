import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import * as X from "xlsx";
import { analyzeWyogapWorkbook, parseWyogapFull, preflightWyogapZip, WYOGAP_CONTRACT } from "../src/lib/import/wyogap-full.js";
import { createWyogapPost } from "../src/lib/server/wyogap-import.js";
const require = createRequire(import.meta.url);
const names = fs.readdirSync("storage/wyogap-original").filter(n => n.endsWith(".xlsx"));
const load = n => fs.readFileSync(`storage/wyogap-original/${n}`);
function book(sheets) { const w = X.utils.book_new(); for (const [n, r] of Object.entries(sheets)) X.utils.book_append_sheet(w, X.utils.aoa_to_sheet(r), n); return w; }
const minimal = () => book({ SOAL: [["question_code","question_type","pertanyaan","pilihan_jawaban","kunci_jawaban","extra"],["Q1","PG_TUNGGAL","Teks","A. Satu\nB. Dua","A",false]], UNKNOWN: [["duplicate","duplicate",null],[0,false,null]] });
const serialize = w => X.write(w, { type: "buffer", bookType: "xlsx", compression: true });
function request(bytes, action="stage", more={}) { return new Request(`http://localhost/api/import/wyogap?action=${action}&fileName=test.xlsx`, { method:"POST",headers:{"content-type":"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","x-import-confirmation":"STAGE DRAFT",...more},body:bytes }); }
const sourcePayload = bytes => ({ ...parseWyogapFull(bytes,"test.xlsx"), source:{ fileName:"test.xlsx", byteLength:bytes.length, sha256:createHash("sha256").update(bytes).digest("hex") }, originalBase64:bytes.toString("base64") });

for (const name of names) test(`real workbook: every sheet/field/cell retained ${name}`, () => {
  const r = parseWyogapFull(load(name),name), w = X.read(load(name),{cellDates:false,cellNF:true,cellStyles:true,cellFormula:true,cellHTML:false});
  assert.equal(r.issues.length,0); assert.equal(r.counts.question,name.includes("720")?720:520);
  assert.deepEqual(r.sheets.map(s=>s.name),w.SheetNames);
  for (const s of r.sheets) for (const [address,cell] of Object.entries(w.Sheets[s.name]).filter(([a])=>!a.startsWith("!"))) assert.deepEqual(s.cells.find(c=>c.address===address),{address,...cell});
  assert.ok(r.entities.every(e=>e.workflow==="DRAFT" && !e.isCurrent));
  for(const q of r.entities.filter(e=>e.kind==="question")) assert.equal(Object.keys(q.data).length,r.sheets.find(s=>s.name==="SOAL").headers.length);
});

test("unknown sheets, duplicate report headers, booleans/null/formulas and extensions preserved",()=>{
  const w=minimal(); w.Sheets.UNKNOWN.C2={t:"n",v:3,f:"1+2"};
  const r=parseWyogapFull(serialize(w),"extra.xlsx");
  assert.equal(r.issues.length,0); assert.equal(r.entities[0].data.extra,false);
  assert.equal(r.sheets[1].cells.find(c=>c.address==="C2").f,"1+2");
  assert.deepEqual(r.sheets[1].headers,["duplicate","duplicate",null]);
  assert.equal(r.sheets[0].columns.at(-1).target,"extension.source_fields (preserved; no live mapping)");
});

test("reject duplicate identifiers/headers, malformed answers, formulas and oversized sparse ranges",()=>{
  for(const change of [w=>X.utils.sheet_add_aoa(w.Sheets.SOAL,[["Q1","PG_TUNGGAL","Teks","A. Satu\nB. Dua","A"]],{origin:"A3"}),w=>{w.Sheets.SOAL.B1.v="question_code";},w=>{w.Sheets.SOAL.E2.v="Z";},w=>{w.Sheets.SOAL.C2.f="1+2";}]){let w=minimal();change(w);assert.ok(analyzeWyogapWorkbook(w).issues.length);}
  let w=minimal();w.Sheets.SOAL["!ref"]="A1:Z10001";assert.throws(()=>parseWyogapFull(serialize(w)),/batas/);
  assert.throws(()=>preflightWyogapZip(Buffer.from("not zip")),/XLSX/);
  const corrupt=serialize(minimal());corrupt[0]=0;assert.throws(()=>preflightWyogapZip(corrupt),/ZIP/);
});

function multiversion() { return book({
  PETUNJUK:[["a","b"],["instruction",false]],
  QUESTIONS:[["question_code","education_level_id","grade","subject_code","question_type","question_text"],["Q1","sd",6,"math","PG_TUNGGAL","Teks"]],
  QUESTION_VERSIONS:[["question_code","version_number","question_text","version_status","is_current","content_hash","custom"],["Q1",1,"V1","PUBLISHED",true,"untrusted",null],["Q1",2,"V2","PUBLISHED",false,"untrusted2",false]],
  QUESTION_OPTIONS:[["question_code","version_number","option_code","option_text","is_correct"],["Q1",1,"A","One",true],["Q1",2,"A","Two",false]],
  QUESTION_CATEGORY_ITEMS:[["question_code","version_number","item_number","item_text","correct_category"],["Q1",2,1,"Category","Benar"]],
  RINGKASAN_TOPIK:[["topic"],["math"]],VALIDASI:[["check"],["ok"]],UNKNOWN:[["x"],[false]]
}); }
test("multi-version relations retain all fields, false/null, source status; reject orphans and duplicate child keys",()=>{
  const w=multiversion(),r=parseWyogapFull(serialize(w));assert.equal(r.issues.length,0);assert.equal(r.counts.version,2);assert.equal(r.sheets.length,8);
  assert.equal(r.entities.find(e=>e.kind==="version").data.is_current,true);assert.ok(r.entities.every(e=>!e.isCurrent));
  assert.equal(r.entities.filter(e=>e.kind==="version")[1].data.custom,false);
  w.Sheets.QUESTION_OPTIONS.B2.v=9;assert.ok(analyzeWyogapWorkbook(w).issues.some(i=>/induk|tanpa/.test(i.message)));
  w.Sheets.QUESTION_OPTIONS.B2.v=1;X.utils.sheet_add_aoa(w.Sheets.QUESTION_OPTIONS,[["Q1",1,"A","Again",true]],{origin:"A4"});assert.ok(analyzeWyogapWorkbook(w).issues.some(i=>/duplikat/.test(i.message)));
});

test("endpoint permission before body, preview server revalidation, capability and real adapter receipts",async()=>{
  let read=false;const denied=createWyogapPost({requireAdminPermission:async()=>({allowed:false,status:403,message:"Denied"})});
  assert.equal((await denied({get body(){read=true;throw Error();}})).status,403);assert.equal(read,false);
  const bytes=serialize(minimal());let saved;
  const post=createWyogapPost({requireAdminPermission:async()=>({allowed:true,supabase:{rpc:async(name,args)=>name==="wyogap_staging_capability"?{data:{contract:WYOGAP_CONTRACT,activation:false}}:(saved=args.p_payload,{data:{success:true,contract:WYOGAP_CONTRACT,batch_id:"1",sha256:args.p_payload.source.sha256,status:"DRAFT",activation:false,counts:args.p_payload.counts}})}})});
  const preview=await post(request(bytes,"preview"));assert.equal(preview.status,200);assert.equal(saved,undefined);
  assert.equal((await post(request(bytes))).status,200);assert.equal(saved.source.sha256,createHash("sha256").update(bytes).digest("hex"));assert.equal(saved.originalBase64,bytes.toString("base64"));
  assert.equal((await post(request(Buffer.from("bad")))).status,422);
  const missing=createWyogapPost({requireAdminPermission:async()=>({allowed:true,supabase:{rpc:async()=>({error:{code:"PGRST202"}})}})});assert.equal((await missing(request(bytes))).status,409);
});

test("PostgreSQL offline: complete four workbook persistence, exact JSON/byte roundtrip, idempotency, rollback, ACL/RLS",{timeout:120000},async()=>{
  const {PGlite}=require("../.local/school-sql-sandbox/node_modules/@electric-sql/pglite");const db=new PGlite();
  try {
    await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE SCHEMA auth;
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('test.actor',true),'')::uuid $$;
      CREATE FUNCTION public.admin_has_permission(text) RETURNS boolean LANGUAGE sql AS $$ SELECT current_setting('test.permission',true)='yes' $$;
      GRANT USAGE ON SCHEMA auth TO authenticated;`);
    await db.exec(fs.readFileSync("docs/database/contracts/wyogap-staging-v1.proposal.sql","utf8"));
    await db.exec("SET ROLE authenticated; SET test.actor='00000000-0000-0000-0000-000000000001'; SET test.permission='yes';");
    const stage=async p=>(await db.query("SELECT public.stage_wyogap_workbook_v1($1::jsonb) result",[JSON.stringify(p)])).rows[0].result;
    for(const name of names){const bytes=load(name),p=sourcePayload(bytes);const first=await stage(p);assert.equal(first.duplicate,false);assert.equal((await stage(p)).batch_id,first.batch_id);assert.equal((await stage(p)).duplicate,true);
      await db.exec("RESET ROLE");const stored=(await db.query("SELECT archive,encode(original,'base64') original FROM wyogap_private.batches WHERE id=$1",[first.batch_id])).rows[0];const{originalBase64,...archive}=p;assert.deepEqual(stored.archive,JSON.parse(JSON.stringify(archive)));assert.equal(stored.original.replaceAll("\n",""),originalBase64);
      const rows=(await db.query("SELECT kind,entity_key,data,is_current,status FROM wyogap_private.entities WHERE batch_id=$1",[first.batch_id])).rows;
      assert.equal(rows.length,p.entities.length);const m=new Map(rows.map(r=>[r.kind+r.entity_key,r]));for(const e of p.entities){assert.deepEqual(m.get(e.kind+e.key).data,e.data);assert.equal(m.get(e.kind+e.key).is_current,false);assert.equal(m.get(e.kind+e.key).status,"DRAFT");}
      await db.exec("SET ROLE authenticated");
    }
    await assert.rejects(db.query("SELECT * FROM wyogap_private.batches"),/permission denied/);
    const p=sourcePayload(serialize(minimal()));p.entities[1].parentKey='["missing"]';await assert.rejects(stage(p),/foreign key/);
    await db.exec("RESET ROLE");assert.equal((await db.query("SELECT count(*)::int n FROM wyogap_private.batches")).rows[0].n,4);
    await db.exec("SET ROLE authenticated; SET test.permission='no'");await assert.rejects(stage(sourcePayload(serialize(minimal()))),/Permission denied/);
    await db.exec("SET test.permission='yes'; SET test.actor=''");await assert.rejects(stage(sourcePayload(serialize(minimal()))),/Permission denied/);
    await db.exec("RESET ROLE; SET ROLE anon");await assert.rejects(db.query("SELECT public.wyogap_staging_capability()"),/permission denied/);
  }finally{await db.close();}
});
