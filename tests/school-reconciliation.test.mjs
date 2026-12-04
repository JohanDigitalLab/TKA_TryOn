import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { loadSchoolDashboard } from "../src/lib/school/dashboard.mjs";
import { watchPortalAccess } from "../src/lib/dashboard/portal-access.mjs";
import { schoolRpc } from "../src/lib/school/rpc-contract.mjs";

const school = "11111111-1111-4111-8111-111111111111";
const user = { id: "actor", email_confirmed_at: "2026-01-01" };
const context = { memberships: [{ school_id: school, school_name: "A", role: "school_admin", is_primary: true }], applications: [], school_types: [], transfers: [], is_platform_admin: false, can_review_applications: false };
const defer = () => { let resolve; const promise = new Promise(r => { resolve = r; }); return { promise, resolve }; };
const wait = () => new Promise(r => setTimeout(r, 15));
const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
function client(profile = { account_type: "SCHOOL", school_id: school }) {
  const calls = []; let listener;
  return { calls, auth: { getUser: async () => ({ data: { user } }), onAuthStateChange(cb) { listener = cb; return { data: { subscription: { unsubscribe() {} } } }; } }, emit: () => listener(),
    async rpc(name) { calls.push(name); return { data: name === "xschool_portal_context" ? context : name === "get_school_students" ? { school: { id: school }, students: [] } : [] }; },
    from() { calls.push("profiles"); return { select() { return this; }, eq() { return this; }, maybeSingle: async () => ({ data: profile }) }; } };
}
test("dashboard uses audited context before legacy reads and publishes atomically", async () => {
  const mock = client(); const data = await loadSchoolDashboard(mock, user, () => true);
  assert.equal(data.school.id, school);
  assert.deepEqual(mock.calls, ["xschool_portal_context", "profiles", "get_school_students", "get_school_subject_topics"]);
});
test("cross-profile staff retain membership workspace, without legacy profile reads", async () => {
  const mock = client({ account_type: "STUDENT", school_id: school });
  const data = await loadSchoolDashboard(mock, user, () => true);
  assert.equal(data.context.memberships[0].role, "school_admin"); assert.equal(data.school, null);
  assert.deepEqual(mock.calls, ["xschool_portal_context", "profiles"]);
});
test("unverified auth and stale context never trigger downstream reads", async () => {
  const mock = client(); await assert.rejects(loadSchoolDashboard(mock, { id: "actor" }, () => true));
  assert.equal(mock.calls.length, 0);
  assert.equal(await loadSchoolDashboard(mock, user, () => false), null);
  assert.deepEqual(mock.calls, ["xschool_portal_context"]);
});
test("wrong school response and missing membership do not request topics", async () => {
  const mock = client({ account_type: "SCHOOL", school_id: "22222222-2222-4222-8222-222222222222" });
  await assert.rejects(loadSchoolDashboard(mock, user, () => true), /SCHOOL_MEMBERSHIP_REQUIRED/);
  assert(!mock.calls.includes("get_school_students"));
  const other = client(); const rpc = other.rpc; other.rpc = async name => name === "get_school_students" ? { data: { school: { id: "22222222-2222-4222-8222-222222222222" }, students: [] } } : rpc(name);
  await assert.rejects(loadSchoolDashboard(other, user, () => true), /SCHOOL_SCOPE_MISMATCH/);
  assert(!other.calls.includes("get_school_subject_topics"));
});
test("logout during dashboard context drops old data and avoids profile query", async () => {
  const pending = defer(); const mock = client(); const states = [];
  mock.rpc = () => pending.promise;
  const stop = watchPortalAccess(mock, s => states.push(s), loadSchoolDashboard);
  await wait(); mock.auth.getUser = async () => ({ data: { user: null } }); mock.emit(); await wait();
  pending.resolve({ data: context }); await wait(); stop();
  assert.equal(states.at(-1).status, "denied"); assert(!states.some(s => s.status === "allowed"));
  assert(!mock.calls.includes("profiles"));
});
test("workspace UUID null/undefined rejected locally; only communications allows null scope", async () => {
  const calls = []; const mock = { rpc: async name => { calls.push(name); return { data: { messages: [], tickets: [] } }; } };
  for (const operation of ["school_admin_workspace", "school_admin_mutate"]) for (const id of [null, undefined, "legacy-uid"]) {
    await assert.rejects(schoolRpc(mock, operation, { p_school_id: id, ...(operation === "school_admin_mutate" ? { p_action: "profile_update", p_data: {} } : {}) }), /SCHOOL_ARGS_INVALID/);
  }
  assert.equal(calls.length, 0); await schoolRpc(mock, "school_communications", { p_school_id: null });
  assert.deepEqual(calls, ["xschool_communications"]);
});
// Execute the actual hook callback body with local state sinks, without React,
// Supabase imports, environment reads, or a browser. Not a mounted UI test.
function portalRunner() {
  const source = read("src/components/school/portal.js");
  const start = source.indexOf("  const run = useCallback("); const end = source.indexOf("  const next =", start);
  const state = { active: true, generation: 0, authEpoch: 0 }; const events = [];
  const run = runInNewContext(`${source.slice(start, end)}; run`, {
    useCallback: fn => fn, lifecycle: { current: state }, lock: { current: false },
    setBusy: v => events.push(["busy", v]), setError: v => events.push(["error", v]), setNotice: v => events.push(["notice", v]),
    reload: async () => events.push(["reload"]), schoolError: e => e.message,
  });
  return { run, state, events };
}
test("portal mutation completion after account change suppresses refresh, notice and retry", async () => {
  for (const failure of [false, true]) {
    const { run, state, events } = portalRunner(); const pending = defer(); let refreshed = 0;
    const result = run(async () => { await pending.promise; if (failure) throw new Error("old-account"); return { transfer_id: school }; }, async () => refreshed++);
    state.authEpoch++; pending.resolve(); assert.equal(await result, false);
    assert.equal(refreshed, 0); assert(!events.some(e => e[0] === "reload"));
    assert(!events.some(e => e[0] === "notice" && e[1])); assert(!events.some(e => e[1] === "old-account"));
  }
});
test("portal double-submit stays locked; unmount suppresses operation side effects", async () => {
  const { run, state, events } = portalRunner(); const pending = defer(); let operations = 0;
  const operation = async () => { operations++; await pending.promise; return true; };
  const first = run(operation); assert.equal(await run(operation), false);
  state.active = false; pending.resolve(); assert.equal(await first, false); assert.equal(operations, 1);
  assert(!events.some(e => e[0] === "reload"));
});
test("portal success refreshes once; ambiguous failure never replays the mutation", async () => {
  for (const failure of [false, true]) {
    const { run, events } = portalRunner(); let operations = 0; let refreshes = 0;
    const result = await run(async () => { operations++; if (failure) throw new Error("uncertain"); return true; }, async () => refreshes++);
    assert.equal(operations, 1); assert.equal(refreshes, failure ? 0 : 1);
    assert.equal(result, !failure); assert.equal(events.filter(e => e[0] === "reload").length, 1);
  }
});
test("actual portal reload clears private state before auth and drops stale context completion", async () => {
  const source = read("src/components/school/portal.js");
  const start = source.indexOf("  const reload = useCallback("); const end = source.indexOf("  useEffect(", start);
  const pendingAuth = defer(); const pendingContext = defer(); const events = [];
  const state = { active: true, generation: 0 }; let rpcCalls = 0;
  const reload = runInNewContext(`${source.slice(start, end)}; reload`, {
    useCallback: fn => fn, lifecycle: { current: state },
    supabase: { auth: { getUser: () => pendingAuth.promise } }, rpc: () => { rpcCalls++; return pendingContext.promise; },
    setReady: v => events.push(["ready", v]), setUser: v => events.push(["user", v]), setContext: v => events.push(["context", v]),
  });
  const result = reload(); assert.equal(events.length, 3); assert.equal(events[0][1], false);
  pendingAuth.resolve({ data: { user } }); await wait(); assert.equal(rpcCalls, 1);
  state.generation++; pendingContext.resolve(context); await result;
  assert(!events.some(e => e[0] === "context" && e[1])); assert(!events.some(e => e[0] === "ready" && e[1]));
});
test("surfaces preserve public onboarding and avoid unsupported mutations", () => {
  assert.match(read("src/app/school/profile/page.js"), /export \{ default \} from "\.\.\/manage\/page"/);
  assert.match(read("src/app/school/operator/page.js"), /IncomingTransfers/);
  for (const path of ["src/app/school/register/page.js", "src/app/school/join/page.js"]) assert.match(read(path), /PortalPage/);
  for (const path of ["src/app/school/operator/page.js", "src/components/school/navigation.js"]) assert.doesNotMatch(read(path), /supabase\.(rpc|from|storage)|allowedTypes|update_operator_profile|set_school_operator/);
  const portal = read("src/components/school/portal.js");
  assert(portal.indexOf("setReady(false); setUser(null); setContext(null);") < portal.indexOf("await supabase.auth.getUser()"));
  assert.match(portal, /<SchoolNavigation \/>/);
});
