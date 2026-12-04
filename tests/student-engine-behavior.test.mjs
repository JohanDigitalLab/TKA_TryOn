import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { studentAttemptRequest, studentAttemptQuestions, studentAnswerPayload, attemptRemainingSeconds } from "../src/lib/student/rpc-contract.mjs";
import { getSubjectSessionConflict, getSubjectSessionError } from "../src/lib/student/subject-session.mjs";
const source=readFileSync("src/app/student/challenge/page.js","utf8");
const noop=()=>{};
function callback(name,end,dependencies) {
  const start=source.indexOf(`  const ${name} = useCallback(`);
  const text=source.slice(start,source.indexOf(end,start));
  return new Function(...Object.keys(dependencies),"useCallback",`${text}; return ${name};`)(...Object.values(dependencies),fn=>fn);
}
function handlers(rpc) {
  const errors=[]; const finished=[];
  const deps={supabase:{rpc},attemptId:"attempt",pendingSavesRef:{current:new Map()},failedSavesRef:{current:new Set()},setSaving:noop,setSaveStatus:noop,setError:v=>errors.push(v),finishingRef:{current:false},finished:false,setIsFinishing:noop,setResult:noop,setFinished:v=>finished.push(v),setShowConfirm:noop,loadReview:async()=>null,saveSessionResult:noop};
  return {deps,errors,finished,persist:callback("persistAnswer","\n  // =====================================================",deps),finish:callback("finishExam","\n  // =====================================================",deps)};
}
test("real save/submit callbacks serialize same question and submit only after all saves",async()=>{
  const calls=[]; let release;
  const h=handlers(async(name,args)=>{calls.push([name,args]);if(name==="save_exam_answer"&&calls.length===1) await new Promise(r=>release=r);return {data:{score:0}};});
  const first=h.persist("q",{option_codes:["A"]}); const second=h.persist("q",{option_codes:["B"]});
  const submit=h.finish(); await new Promise(r=>setTimeout(r,0)); assert.equal(calls.length,1); release();
  await Promise.all([first,second,submit]);
  assert.deepEqual(calls.map(c=>c[0]),["save_exam_answer","save_exam_answer","submit_exam_attempt"]);
  assert.equal(calls[1][1].p_answer_payload.option_codes[0],"B"); assert.equal(calls[2][1].p_attempt_id,"attempt"); assert.deepEqual(h.finished,[true]);
});
test("settled failed save blocks submit; successful explicit resave clears failure",async()=>{
  let fail=true; const calls=[];
  const h=handlers(async(name)=>{calls.push(name);return fail?{error:new Error("save denied")}:{data:{}};});
  await assert.rejects(h.persist("q",{})); await h.finish();
  assert.deepEqual(calls,["save_exam_answer"]); assert.match(h.errors.at(-1),/belum tersimpan/);
  fail=false; await h.persist("q",{option_codes:["A"]}); await h.finish();
  assert.deepEqual(calls,["save_exam_answer","save_exam_answer","submit_exam_attempt"]);
});
test("submit failure preserves attempt and does not fetch review; single-flight blocks duplicate submit",async()=>{
  let release; let count=0;
  const h=handlers(async()=>{count++;await new Promise(r=>release=r);return {error:new Error("submit denied")};});
  const a=h.finish(); await h.finish(); assert.equal(count,1); release(); await a;
  assert.deepEqual(h.finished,[]); assert.equal(h.deps.finishingRef.current,false); assert.match(h.errors.at(-1),/submit denied/);
});
function startHarness({assignmentId=null,resumeAttemptId=null,scheduledId=null,response,capabilityError=null}) {
  const calls=[]; const errors=[]; const questions=[];
  const d={startedRef:{current:false},setLoading:noop,setError:v=>errors.push(v),setSessionConflict:noop,
    supabase:{auth:{getSession:async()=>({data:{session:{}}})},rpc:async(name,args)=>{calls.push([name,args]);return {data:response};}},
    scheduledId,assignmentId,resumeAttemptId,getExamConfig:()=>({source:"server",attemptType:response?.attempt_type || "TRYOUT",tka_code:"TKA",subject_code:"MAT",question_count:10,theme:null,topic:null}),normalizeSubjects:()=>["Matematika"],normalizeGrade:()=>9,studentAttemptRequest,studentAnswerPayload,
    schoolRpc:async()=>({memberships:[{role:"student",school_id:"school"}]}),requireAdvanced:async()=>{if(capabilityError)throw capabilityError;},sessionStorage:{setItem:noop},setExamInfo:noop,getSubjectSessionConflict,getSubjectSessionError,studentAttemptQuestions,normalizeType:v=>v,attemptRemainingSeconds,setAttemptId:noop,setQuestions:v=>questions.push(v),timerAnchor:{current:null},setRemaining:noop,normalizePayload:v=>v||{},answersRef:{current:{}},setAnswers:noop,setCurrent:noop,setNavigationWarning:noop};
  return {calls,errors,questions,start:callback("startExam","\n  useEffect(() =>",d)};
}
for(const type of ["TRYOUT","EXERCISE"]) test(`real start ${type} and resume use owner dispatcher and strip hidden fields`,async()=>{
  const response={attempt_id:"a",attempt_type:type,remaining_seconds:type==="EXERCISE"?null:10,duration_minutes:type==="EXERCISE"?null:60,questions:[{question_id:"q",question_type:"PG_TUNGGAL",correct_answer:"SECRET",explanation:"SECRET",options:[{option_code:"A",option_text:"A",is_correct:true}]}]};
  for(const resumeAttemptId of [null,"existing"]) {const h=startHarness({resumeAttemptId,response});await h.start();assert.equal(h.calls[0][0],resumeAttemptId?"resume_exam_attempt":type==="EXERCISE"?"start_student_exercise":"start_tka_tryout");assert.equal(h.questions.length,1);assert.doesNotMatch(JSON.stringify(h.questions),/SECRET|is_correct|correct_answer/);}
});
test("real assignment start retains assignment identity",async()=>{
  const h=startHarness({assignmentId:"assigned",response:{attempt_id:"a",remaining_seconds:100,questions:[{question_id:"q"}]}});await h.start();assert.deepEqual(h.calls,[['start_school_assignment',{p_assignment_id:'assigned'}]]);
});
test("real schedule start checks capability before RPC, rejects identity/deadline drift, and keeps server time",async()=>{
  const id="11111111-1111-4111-8111-111111111111";
  const response={attempt_id:"a",schedule_id:id,remaining_seconds:7,deadline_at:"2026-12-04T10:00:00Z",questions:[{question_id:"q"}]};
  const denied=startHarness({scheduledId:id,response,capabilityError:new Error("capability denied")});await denied.start();assert.equal(denied.calls.length,0);
  for(const patch of [{schedule_id:"other"},{remaining_seconds:null},{deadline_at:null}]) {const h=startHarness({scheduledId:id,response:{...response,...patch}});await h.start();assert.equal(h.questions.length,0);assert.match(h.errors.at(-1),/Identitas atau waktu agenda/);}
  const h=startHarness({scheduledId:id,response});await h.start();assert.deepEqual(h.calls,[['start_school_schedule',{p_schedule_id:id}]]);assert.equal(h.questions.length,1);
});
