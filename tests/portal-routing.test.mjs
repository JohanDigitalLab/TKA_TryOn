import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { getHomeHref } from "../src/lib/dashboard/home-href.mjs";
import { hasSuperAdminRole } from "../src/lib/dashboard/global-role.mjs";
import { portalLoginHref, resolveHomeHref, watchPortalAccess } from "../src/lib/dashboard/portal-access.mjs";
import { schoolRpc, staffMemberships, assertSchoolMembership } from "../src/lib/school/rpc-contract.mjs";

const wait = () => new Promise(resolve => setTimeout(resolve, 15));
const deferred = () => { let resolve; const promise = new Promise(r => { resolve = r; }); return { promise, resolve }; };
function client({ user = { id: "actor" }, authError, role = null, roleError, profile = null, profileError } = {}) {
  const calls = [];
  let listener;
  let unsubscribed = false;
  const result = {
    calls,
    auth: {
      getUser: async () => ({ data: { user }, error: authError }),
      onAuthStateChange: cb => { listener = cb; return { data: { subscription: { unsubscribe() { unsubscribed = true; } } } }; },
    },
    emit: () => listener(),
    get unsubscribed() { return unsubscribed; },
    from(table) {
      calls.push(table);
      return { select() { return this; }, eq() { return this; }, maybeSingle: async () => table === "profiles" ? { data: profile, error: profileError } : { data: role ? { role } : null, error: roleError } };
    },
  };
  return result;
}

test("B2 unified student routing is independent of management and subscription", () => {
  for (const [profile, href] of [
    [{ account_type: "STUDENT", is_subscribed: true }, "/student"],
    [{ account_type: "student", is_managed: true }, "/student"],
    [{ account_type: "STUDENT", is_managed: true, is_subscribed: false }, "/student"],
    [{ account_type: "STUDENT", is_subscribed: false }, "/student"],
    [{ account_type: "ADMIN", is_subscribed: false }, "/admin"],
    [{ account_type: "SCHOOL", is_subscribed: false }, "/school"],
    [null, "/"], [{ account_type: "UNKNOWN" }, "/"],
  ]) assert.equal(getHomeHref(profile, "/"), href);
});

test("superadmin STUDENT wins before subscription/profile, including unavailable profile", async () => {
  const mock = client({ role: "super_admin", profileError: new Error("unavailable"), profile: { account_type: "STUDENT", is_subscribed: false } });
  assert.equal(await resolveHomeHref(mock, { id: "actor" }), "/admin");
  assert.deepEqual(mock.calls, ["user_global_roles"]);
});

test("role absent/operator never grants superadmin; lookup errors fail closed", async () => {
  for (const role of [null, "operator"]) assert.equal(await hasSuperAdminRole(client({ role }), "actor"), false);
  const error = new Error("lookup denied");
  const mock = client({ roleError: error });
  await assert.rejects(resolveHomeHref(mock, { id: "actor" }), error);
  assert.deepEqual(mock.calls, ["user_global_roles"]);
});

test("home profile error throws and missing profile returns root, not a loop", async () => {
  await assert.rejects(resolveHomeHref(client({ profileError: new Error("offline") }), { id: "actor" }));
  assert.equal(await resolveHomeHref(client(), { id: "actor" }), "/");
});

test("verified-login guard accepts operator and staff without account-type/profile lookup", async () => {
  const mock = client(); const states = [];
  const stop = watchPortalAccess(mock, state => states.push(state));
  await wait(); stop();
  assert.equal(states.at(-1).status, "allowed");
  assert.deepEqual(mock.calls, []);
  assert.equal(mock.unsubscribed, true);
});

test("guest, auth error with stale user, thrown auth and failed role do not allow access", async () => {
  for (const mock of [client({ user: null }), client({ authError: new Error("expired") }), client({ roleError: new Error("denied") })]) {
    const states = [];
    const stop = watchPortalAccess(mock, state => states.push(state), resolveHomeHref);
    await wait(); stop();
    assert(!states.some(state => state.status === "allowed"));
    assert(["denied", "error"].includes(states.at(-1).status));
  }
  const mock = client(); mock.auth.getUser = async () => { throw new Error("network"); };
  const states = []; const stop = watchPortalAccess(mock, state => states.push(state));
  await wait(); stop(); assert.equal(states.at(-1).status, "error");
});

test("account change invalidates stale auth/role resolution and unmount unsubscribes", async () => {
  const old = deferred(); const mock = client(); const states = [];
  let count = 0;
  mock.auth.getUser = async () => ({ data: { user: { id: ++count === 1 ? "old" : "new" } } });
  const stop = watchPortalAccess(mock, state => states.push(state), async (_client, user) => user.id === "old" ? old.promise : "/student");
  await wait(); mock.emit(); await wait(); old.resolve("/admin"); await wait();
  assert.deepEqual(states.filter(state => state.status === "allowed").map(state => [state.userId, state.href]), [["new", "/student"]]);
  stop(); const length = states.length; mock.emit(); await wait();
  assert.equal(states.length, length); // disposed callbacks cannot publish, even if already queued
});

test("logout during pending auth cannot revive an old session", async () => {
  const pending = deferred(); const mock = client(); const states = [];
  let count = 0;
  mock.auth.getUser = () => ++count === 1 ? pending.promise : Promise.resolve({ data: { user: null } });
  const stop = watchPortalAccess(mock, state => states.push(state));
  await wait(); mock.emit(); await wait();
  pending.resolve({ data: { user: { id: "old" } } }); await wait(); stop();
  assert.equal(states.at(-1).status, "denied");
  assert(!states.some(state => state.status === "allowed"));
});

test("unmount drops pending resolution without publishing or redirecting", async () => {
  const pending = deferred(); const mock = client(); const states = [];
  const stop = watchPortalAccess(mock, state => states.push(state), () => pending.promise);
  await wait(); stop(); const length = states.length;
  pending.resolve("/admin"); await wait();
  assert.equal(states.length, length); assert.equal(mock.unsubscribed, true);
});

test("stale global-role lookup cannot trigger a profile query", async () => {
  const pending = deferred(); const mock = client(); let active = true;
  mock.from = table => { mock.calls.push(table); return { select() { return this; }, eq() { return this; }, maybeSingle: () => pending.promise }; };
  const result = resolveHomeHref(mock, { id: "actor" }, () => active);
  active = false; pending.resolve({ data: null });
  assert.equal(await result, null); assert.deepEqual(mock.calls, ["user_global_roles"]);
});

test("login return preserves invitation/direct admin URL and rejects external paths", () => {
  for (const path of ["/school/join?code=secret", "/admin/questions?tab=review", "/student/agenda#today"]) {
    const url = new URL(portalLoginHref(path), "https://local.invalid");
    assert.equal(url.pathname, "/login"); assert.equal(url.searchParams.get("next"), path);
  }
  assert.equal(new URL(portalLoginHref("//evil.invalid"), "https://local.invalid").searchParams.get("next"), "/home");
});

test("membership owner permits cross-profile teacher/admin, denies missing membership and RPC errors", async () => {
  const schoolId = "00000000-0000-4000-8000-000000000001";
  const context = { memberships: [{ school_id: schoolId, school_name: "School", role: "teacher", is_primary: false }], school_types: [], applications: [], transfers: [], is_platform_admin: false, can_review_applications: false };
  const mock = { rpc: async name => { assert.equal(name, "xschool_portal_context"); return { data: context }; } };
  const trusted = await schoolRpc(mock, "school_portal_context");
  assert.equal(staffMemberships(trusted).length, 1);
  assert.equal(assertSchoolMembership(trusted, schoolId, ["teacher"]).role, "teacher");
  assert.throws(() => assertSchoolMembership(trusted, schoolId), /SCHOOL_MEMBERSHIP_REQUIRED/);
  await assert.rejects(schoolRpc({ rpc: async () => ({ error: { code: "42501" } }) }, "school_portal_context"), /SCHOOL_ACCESS_DENIED/);
});

test("integration keeps public school onboarding unguarded and protected owner contracts intact", () => {
  const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
  assert.equal(existsSync(new URL("../src/app/school/layout.js", import.meta.url)), false);
  for (const path of ["src/app/home/layout.js", "src/app/student/layout.js", "src/app/mstudent/layout.js", "src/app/subscription/layout.js", "src/app/admin/layout.js"]) {
    assert.match(read(path), /<PortalGuard>/); assert.doesNotMatch(read(path), /allowedTypes/);
  }
  for (const path of ["src/app/school/register/page.js", "src/app/school/join/page.js", "src/app/school/manage/page.js", "src/app/school/agenda/page.js"]) assert.match(read(path), /PortalPage/);
  assert.match(read("src/components/school/portal.js"), /authLink\("login", next\)/);
  assert.match(read("src/components/portal-guard.js"), /inert=\{!allowed\}/);
});
