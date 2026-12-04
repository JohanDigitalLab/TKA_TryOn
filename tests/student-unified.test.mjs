import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadStudentDashboard, loadDashboardHistory, activeAttemptSummaries } from "../src/lib/student/dashboard.mjs";
import { loadStudentProfile, saveStudentProfile, studentProfileRequest } from "../src/lib/student/profile.mjs";
import { getSubjectSessionConflict } from "../src/lib/student/subject-session.mjs";
const profile = { account_type: "STUDENT", is_managed: false, is_subscribed: false, full_name: "Siswa Mandiri", avatar_url: "existing", education_level: "smp", profile_completed: false };
function mock(p = profile, responses = {}) {
  const calls = [];
  return { calls, auth: { getUser: async () => ({ data: { user: { id: "actor" } } }) },
    from(table) { calls.push([table]); return { select(columns) { calls.push([columns]); return this; }, eq(key, id) { calls.push([key,id]); return this; }, maybeSingle: async () => ({ data: p }) }; },
    rpc: async (name, args) => { calls.push([name,args]); return responses[name] || { data: [] }; },
  };
}
for (const managed of [false,true]) for (const subscribed of [false,true]) test(`dashboard managed=${managed} subscribed=${subscribed} keeps independent panels`, async () => {
  const client = mock({ ...profile, is_managed: managed, is_subscribed: subscribed }, {
    get_student_active_attempts: { data: [{ attempt_id: "legacy", subject: "Matematika" }] },
    get_student_history: { data: [{ attempt_id: "done", attempt_type: "ASSIGNMENT", score: "0", review: { correct_answer: "SECRET" } }] },
  });
  const state = await loadStudentDashboard(client, { id: "actor" });
  assert.equal(state.context.managed, managed); assert.equal(state.context.showPlans, !subscribed);
  assert.equal(state.activeAttempts[0].href, null); assert.equal(state.history[0].score, 0);
  assert.doesNotMatch(JSON.stringify(state.history), /SECRET|review/);
  assert.ok(client.calls.some(c => c[0] === "get_student_history" && c[1].p_limit === 5 && c[1].p_type === null));
  await loadDashboardHistory(client,true); assert.equal(client.calls.at(-1)[1].p_limit,0);
});
test("missing/nonstudent profiles do not invoke student RPCs", async () => {
  for (const p of [null,{ account_type: "SCHOOL" },{ account_type: "ADMIN" }]) { const c=mock(p); const s=await loadStudentDashboard(c,{id:"actor"}); assert.equal(s.context.student,false); assert.equal(c.calls.length,3); }
});
test("active failure does not hide history; scheduled summaries keep scoped entry", async () => {
  const c=mock(profile,{ get_student_active_attempts: {error: new Error("unavailable")}, get_student_history:{data:[{attempt_id:"a",score:null}]} });
  const s=await loadStudentDashboard(c,{id:"actor"}); assert.equal(s.history.length,1); assert.equal(s.errors.length,1);
  const id="11111111-1111-4111-8111-111111111111";
  assert.equal(activeAttemptSummaries([{attempt_id:"a",schedule_id:id}])[0].href,`/student/challenge?scheduledId=${id}`);
});
test("profile edit uses exactly proven six arguments, preserves avatar, and never auth email", async () => {
  const form={full_name:"  Nama Baru  ",nickname:"",education_level:"smp",nisn:"0123456789",wa_number:"081234567890",email:"ignored",avatar_url:"ignored"};
  const request=studentProfileRequest(profile,form);
  assert.deepEqual(request,{name:"update_student_profile",args:{p_full_name:"Nama Baru",p_nickname:null,p_avatar_url:"existing",p_education_level:"smp",p_nisn:"0123456789",p_wa_number:"+6281234567890"}});
  const c=mock(profile,{update_student_profile:{data:{user_id:"actor",profile_completed:true}}});
  assert.equal((await saveStudentProfile(c,{id:"actor"},profile,form)).profile_completed,true);
  assert.equal(c.calls.filter(c=>c[0]==="update_student_profile").length,1);
});
test("managed/unknown permission, missing schema, auth change and stale profile fail without alternate mutation", async () => {
  for(const p of [{...profile,is_managed:true},{...profile,is_managed:null},{...profile,account_type:"ADMIN"}]) assert.throws(()=>studentProfileRequest(p,{full_name:"Name"}));
  const c=mock({...profile,full_name:"Changed"}); await assert.rejects(saveStudentProfile(c,{id:"actor"},profile,{full_name:"Name"}),/Profil berubah/);
  assert.equal(c.calls.filter(c=>c[0]==="update_student_profile").length,0);
  const denied=mock(); denied.auth.getUser=async()=>({data:{user:{id:"other"}}}); await assert.rejects(saveStudentProfile(denied,{id:"actor"},profile,profile),/Akun berubah/);
  const missing=mock(); missing.from=()=>({select(){return this;},eq(){return this;},maybeSingle:async()=>({error:{code:"42703"}})});
  await assert.rejects(loadStudentProfile(missing,{id:"actor"}),/Kontrak profil/);
  const error=mock(profile,{update_student_profile:{error:{code:"PGRST202"}}}); await assert.rejects(saveStudentProfile(error,{id:"actor"},profile,profile),/Kontrak profil/);
  assert.equal(error.calls.filter(c=>c[0]==="update_student_profile").length,1);
});
test("session conflicts never silently resume an unscoped or game attempt",()=>{
  assert.equal(getSubjectSessionConflict({status:"OK"}),null);
  for(const reason of [null,"GAME_SESSION_ACTIVE"]) assert.equal(getSubjectSessionConflict({status:"SUBJECT_SESSION_ACTIVE",reason,existing_session:{attempt_type:"TRYOUT",can_resume:true,attempt_id:"11111111-1111-4111-8111-111111111111"}}).href,null);
});
test("all legacy routes share dashboard without losing query via redirect; school and plans retained",()=>{
  for(const route of ["student","mstudent","subscription"]) { const s=readFileSync(`src/app/${route}/page.js`,"utf8"); assert.match(s,/<StudentDashboard/); assert.doesNotMatch(s,/redirect\(/); }
  const s=readFileSync("src/components/student/dashboard.js","utf8");
  for(const marker of ["StudentActionTables","SubscriptionPlans","LearningAccess","/student/agenda","/student/assignments","/student/profile"]) assert.ok(s.includes(marker));
});
