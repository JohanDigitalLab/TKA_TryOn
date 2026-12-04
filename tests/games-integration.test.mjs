import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { GAMES, unavailableGame, gameStatusResponse, gameAnswer } from "../src/lib/student/games.mjs";
import { createGameHandlers } from "../src/lib/server/games.mjs";
import { watchGameStatus } from "../src/lib/student/games-client.mjs";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const tick = () => new Promise(resolve => setTimeout(resolve, 20));
async function waitFor(predicate) {
  const deadline = Date.now() + 3000;
  while (!predicate() && Date.now() < deadline) await tick();
  assert.ok(predicate(), "Expected asynchronous lifecycle transition within 3 seconds");
}
const deferred = () => { let resolve; const promise = new Promise(r => { resolve = r; }); return { promise, resolve }; };
function identity({ profile = { id: "verified", account_type: "STUDENT", account_status: "active" }, error = null } = {}) {
  const calls = [];
  const supabase = { from(name) { calls.push(["from", name]); return this; }, select(fields) { calls.push(["select", fields]); return this; }, eq(key, value) { calls.push(["eq", key, value]); return this; }, async maybeSingle() { return { data: profile, error }; }, rpc() { throw new Error("NO GAME RPC MAY BE CALLED"); } };
  return { user: { id: "verified" }, supabase, calls };
}
function handler(id, record) { return createGameHandlers({ getBearerToken: r => r.headers.get("authorization"), getUser: async token => token === "valid" ? record : null }, id); }
function request(id, method = "GET", token = "valid") { return new Request(`http://offline.invalid/api/${id}?userId=attacker`, { method, headers: token ? { authorization: token } : {}, ...(method === "POST" ? { body: JSON.stringify({ userId: "attacker", action: "finish", score: 100, reward: 999 }) } : {}) }); }
for (const game of GAMES) {
  test(`${game.id}: mocked verified active student gets status, NOT playable/DB success; mutation blocked`, async () => {
    const record = identity();
    const service = handler(game.id, record);
    const response = await service.GET(request(game.id));
    assert.equal(response.status, 200);
    assert.match(response.headers.get("cache-control"), /no-store/);
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    assert.deepEqual(await response.json(), unavailableGame(game.id));
    assert.deepEqual(record.calls, [["from", "profiles"], ["select", "id,account_type,account_status"], ["eq", "id", "verified"]]);
    const blocked = await service.POST(request(game.id, "POST"));
    assert.equal(blocked.status, 503);
    assert.equal((await blocked.json()).playable, false);
    for (const body of ["not json", "x".repeat(70000)]) {
      const rejected = await service.POST(new Request(`http://offline.invalid/api/${game.id}`, { method: "POST", headers: { authorization: "valid" }, body }));
      assert.equal(rejected.status, 503); // Body is never parsed, trusted, echoed or forwarded.
    }
  });
  test(`${game.id}: mocked auth/account failures never enable backend`, async () => {
    assert.equal((await handler(game.id, identity()).GET(request(game.id, "GET", null))).status, 401);
    assert.equal((await handler(game.id, identity()).GET(request(game.id, "GET", "expired"))).status, 401);
    for (const profile of [null, { id: "other", account_type: "STUDENT", account_status: "active" }, { id: "verified", account_type: "ADMIN", account_status: "active" }, { id: "verified", account_type: "STUDENT", account_status: "suspended" }]) {
      assert.equal((await handler(game.id, identity({ profile })).GET(request(game.id))).status, 403);
    }
    assert.equal((await handler(game.id, identity({ error: { message: "private SQL info" } })).GET(request(game.id))).status, 503);
    const broken = createGameHandlers({ getBearerToken: () => "valid", getUser: async () => { throw Error("secret"); } }, game.id);
    const response = await broken.GET(request(game.id));
    assert.equal(response.status, 503);
    assert.doesNotMatch(JSON.stringify(await response.json()), /secret/);
  });
  test(`${game.id}: response allowlist rejects unexpected activation, drops keys and arbitrary data`, () => {
    const body = { ...unavailableGame(game.id), answer_keys: { A: true }, score: 100, message: "untrusted" };
    assert.deepEqual(gameStatusResponse(body, game.id), unavailableGame(game.id));
    for (const data of [null, {}, { ...body, game: "other" }, { ...body, playable: true }, { ...body, state: "success" }]) assert.throws(() => gameStatusResponse(data, game.id));
  });
}
test("pure gameplay answer transport: no grading, reward, identity or key fields", () => {
  const single = { id: "q1", type: "PG_TUNGGAL", options: [{ option_code: "A" }, { option_code: "B" }], answer_keys: ["B"] };
  assert.deepEqual(gameAnswer(single, "A"), { question_id: "q1", answer_payload: { option_codes: ["A"] } });
  assert.throws(() => gameAnswer(single, ["A", "B"]));
  assert.throws(() => gameAnswer(single, "X"));
  const multiple = { ...single, type: "PGK_MA" };
  assert.deepEqual(gameAnswer(multiple, ["B", "A"]).answer_payload.option_codes, ["A", "B"]);
  assert.throws(() => gameAnswer(multiple, ["A", "A"]));
  const category = { id: "q2", type: "PGK_KATEGORI", category_items: [{ item_number: 1, category_label: "Benar / Salah", correct_category: "Benar" }] };
  assert.deepEqual(gameAnswer(category, { 1: "Salah", userId: "attacker" }), { question_id: "q2", answer_payload: { category_answers: { 1: "Salah" } } });
  assert.throws(() => gameAnswer(category, {}));
  assert.throws(() => gameAnswer({ type: "unknown" }, []));
});
function mockClient() {
  let notify;
  let stopped = false;
  const client = { auth: { onAuthStateChange(callback) { notify = callback; return { data: { subscription: { unsubscribe() { stopped = true; } } } }; }, async getSession() { return { data: { session: { access_token: "mock-token" } } }; } } };
  return { client, change: () => notify(), stopped: () => stopped };
}
test("mocked client: verified status, auth-refresh stale callbacks and unmount suppression", async () => {
  const auth = mockClient(); const pending = []; const values = [];
  const stop = watchGameStatus({ client: auth.client, game: "bossfight", publish: value => values.push(value), fetcher: async (_url, init) => { assert.equal(init.headers.Authorization, "Bearer mock-token"); const d = deferred(); pending.push(d); return d.promise; } });
  await waitFor(() => pending.length === 1); auth.change(); await waitFor(() => pending.length === 2);
  pending[0].resolve(Response.json({ playable: true })); await tick();
  assert.equal(values.at(-1).state, "checking");
  pending[1].resolve(Response.json(unavailableGame("bossfight"))); await waitFor(() => values.at(-1).state === "unavailable");
  assert.equal(values.at(-1).state, "unavailable");
  auth.change(); await waitFor(() => pending.length === 3); stop(); const length = values.length;
  pending[2].resolve(Response.json(unavailableGame("bossfight"))); await tick();
  assert.equal(values.length, length); assert.equal(auth.stopped(), true);
});
test("mocked client: HTTP, JSON, malformed success, missing auth and timeout settle failclosed", async () => {
  for (const fetcher of [async () => Response.json({}, { status: 403 }), async () => new Response("not json"), async () => Response.json({ playable: true }), () => new Promise(() => {}), (_url, { signal }) => new Promise((_, reject) => signal.addEventListener("abort", () => reject(Object.assign(Error("aborted"), { name: "AbortError" }))))]) {
    const values = []; const auth = mockClient();
    const stop = watchGameStatus({ client: auth.client, game: "virtualpet", publish: value => values.push(value), fetcher, timeoutMs: 5 });
    await waitFor(() => values.at(-1).state === "error"); assert.equal(values.at(-1).playable, false); stop();
  }
  const auth = mockClient(); auth.client.auth.getSession = async () => ({ data: { session: null } });
  const values = []; const stop = watchGameStatus({ client: auth.client, game: "mapadventure", publish: value => values.push(value), fetcher: () => { throw Error("must not fetch"); } });
  await waitFor(() => values.at(-1).state === "error"); stop();
  const slow = mockClient(); slow.client.auth.getSession = () => new Promise(() => {});
  const stalled = []; const cancel = watchGameStatus({ client: slow.client, game: "bossfight", publish: value => stalled.push(value), timeoutMs: 5 });
  await waitFor(() => stalled.at(-1).state === "error"); cancel();
});
test("closure preserves owner guard/header and uses centralized color tokens without gameplay actions", () => {
  assert.match(read("src/app/student/layout.js"), /PortalGuard/);
  const ui = read("src/components/student/games/game-preview.js");
  assert.match(ui, /PortalHeader/); assert.match(ui, /GAMEPLAY BELUM TERSEDIA/);
  assert.doesNotMatch(ui, /(?:bg|text|border)-(?:slate|blue|green|red|rose|emerald|amber|white|black)(?:-|\b)|#[0-9a-f]{3,8}\b/i);
  assert.doesNotMatch(read("src/components/student/games/game-preview.css"), /#[0-9a-f]{3,8}\b|rgba?\(/i);
  assert.doesNotMatch(read("src/lib/server/games.mjs"), /\.rpc\(|service_role|cookies\(/);
  assert.match(read("src/components/student/dashboard.js"), /Lihat pratinjau UI/);
  for (const game of GAMES) {
    assert.match(read(`src/app/student/${game.href.split("/").at(-1)}/page.js`), /GamePreview/);
    assert.match(read(`src/app/api/${game.id}/route.js`), /createGameHandlers/);
  }
});
