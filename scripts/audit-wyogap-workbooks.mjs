// Local tracked files only. No environment files, fetch, SQL connection or secrets.
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { parseWyogapFull } from "../src/lib/import/wyogap-full.js";
const files = fs.readdirSync("storage/wyogap-original").filter(n=>/\.xlsx$/i.test(n));
const refs = execFileSync("git",["for-each-ref","--format=%(refname)"],{encoding:"utf8"}).trim().split(/\r?\n/);
const candidates = refs.map(ref=>({ref,files:execFileSync("git",["ls-tree","-r","--name-only",ref],{encoding:"utf8"}).split(/\r?\n/).filter(n=>/\.(xlsx|xlsm|xls)$/i.test(n))})).filter(r=>r.files.length);
const workbooks=files.map(name=>{
  const path=`storage/wyogap-original/${name}`,bytes=fs.readFileSync(path),r=parseWyogapFull(bytes,name);
  const gitBytes=execFileSync("git",["show",`HEAD:${path}`],{maxBuffer:10*1024*1024});
  return {path,sha256:createHash("sha256").update(bytes).digest("hex"),byteLength:bytes.length,matchesHead:bytes.equals(gitBytes),counts:r.counts,issues:r.issues,sheets:r.sheets.map(s=>({name:s.name,rows:s.rows.length,columns:s.headers.length,cells:s.cells.length,formulas:s.cells.filter(c=>c.f).length,role:s.role,mapping:s.columns.map(c=>({...c,example:["question_code","difficulty","question_type","grade","education_level_id"].includes(c.header)?s.rows.map(r=>r.values[c.column-1]).find(v=>v!==null):"omitted (content/answers/provenance may be sensitive)"}))}))};
});
const report={generatedAt:new Date().toISOString(),scope:"All local refs, no fetch; literal wyogap branch absent. Four tracked archived originals, commit dd377cb. No claim about unavailable remote branches.",candidates,workbooks};
fs.writeFileSync("docs/audit/WYOGAP_WORKBOOK_MANIFEST.json",JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify(workbooks.map(({path,counts,issues,matchesHead})=>({path,counts,errors:issues.length,matchesHead})),null,2));
