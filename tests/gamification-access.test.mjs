import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ACCESS_FEATURES, evaluateTryoutAccess, loadTryoutAccess, TRYOUT_LIMIT_MESSAGE } from "../src/lib/student/tryout-access.mjs";
import { getHomeHref } from "../src/lib/dashboard/home-href.mjs";

const profile = { account_type: "STUDENT", is_subscribed: false, gamification_counter: 2, tryout_counter: 99 };
test("gamification mapping, batas tepat/atas/bawah, bypass dan invalid fail closed", () => {
  assert.deepEqual(ACCESS_FEATURES.GAMIFICATION, { counter: "gamification_counter", setting: "TRIAL_GAMIFICATION_COUNTER" });
  for (const [limit, status] of [[3, "allowed"], [2, "blocked"], [1, "blocked"], [0, "blocked"], ["2", "blocked"]]) {
    assert.equal(evaluateTryoutAccess(profile, limit, "GAMIFICATION"), status);
  }
  for (const invalid of [null, undefined, "", "abc", -1, 1.5, {}, true]) {
    assert.equal(evaluateTryoutAccess(profile, invalid, "GAMIFICATION"), "error");
    assert.equal(evaluateTryoutAccess({ ...profile, gamification_counter: invalid }, 3, "GAMIFICATION"), "error");
  }
  for (const bypass of [{ account_type: "ADMIN" }, { is_subscribed: true }]) {
    assert.equal(evaluateTryoutAccess({ ...profile, ...bypass, gamification_counter: null }, null, "GAMIFICATION"), "allowed");
  }
  assert.equal(evaluateTryoutAccess(profile, 3), "blocked"); // tryout default unchanged
  assert.equal(evaluateTryoutAccess(profile, 3, "UNKNOWN"), "error");
});

function client({ value = 3, current = profile, profileError = null, settingError = null } = {}) {
  const calls = [];
  return { calls, auth: { getUser: () => { throw Error("verified portal user must be reused"); } },
    from(table) { calls.push(table); return { select(columns) { calls.push(columns); return { eq(key, id) { calls.push([key, id]); return { single: async () => ({ data: current, error: profileError }) }; } }; } }; },
    async rpc(name, args) { calls.push([name, args]); return { data: value, error: settingError }; },
  };
}
test("loader mengambil field dan setting gamification serta reuse verified user", async () => {
  const api = client();
  assert.equal((await loadTryoutAccess(api, { id: "verified" }, "GAMIFICATION")).status, "allowed");
  assert.ok(api.calls.includes("account_type, is_subscribed, gamification_counter, is_managed, school_id"));
  assert.deepEqual(api.calls.at(-1), ["get_setting", { p_name: "TRIAL_GAMIFICATION_COUNTER", p_group: "SYSTEM" }]);
  for (const options of [{ profileError: Error() }, { settingError: Error() }, { current: null }]) {
    await assert.rejects(loadTryoutAccess(client(options), { id: "verified" }, "GAMIFICATION"));
  }
  assert.equal((await loadTryoutAccess(client({ value: null }), { id: "verified" }, "GAMIFICATION")).status, "error");
  for (const bypass of [{ account_type: "ADMIN" }, { is_subscribed: true }]) {
    const api = client({ current: { ...profile, ...bypass }, settingError: Error() });
    assert.equal((await loadTryoutAccess(api, { id: "verified" }, "GAMIFICATION")).status, "allowed");
    assert.ok(!api.calls.some(c => Array.isArray(c) && c[0] === "get_setting"));
  }
});

const require = createRequire(import.meta.url);
const { transform, loadBindings } = require("next/dist/build/swc");
await loadBindings();
async function compile(path, mocks) {
  const source = await readFile(new URL(path, import.meta.url), "utf8");
  const { code } = await transform(source, { filename: path, jsc: { parser: { syntax: "ecmascript", jsx: true }, transform: { react: { runtime: "automatic" } } }, module: { type: "commonjs" } });
  const mod = { exports: {} };
  new Function("require", "module", "exports", code)(name => name in mocks ? mocks[name] : require(name), mod, mod.exports);
  return mod.exports;
}
for (const route of ["mapadventure", "fightboss", "virtualpet"]) {
  test(`${route}: actual page guards header/game mounting in pending/allowed/blocked/error`, async () => {
    for (const status of ["loading", "allowed", "blocked", "error"]) {
      for (const portalStatus of ["checking", "allowed"]) {
        let mounts = 0;
        const loading = await compile("../src/components/page-loading.jsx", {});
        const guard = await compile("../src/components/student/tryout-access-guard.jsx", {
          react: { ...React, useEffect() {}, useState: () => [{ status, profile }, () => {}] },
          "next/link": ({ href, children }) => React.createElement("a", { href }, children),
          "@/lib/supabase": { supabase: {} },
          "@/lib/dashboard/home-href.mjs": { getHomeHref },
          "@/lib/student/tryout-access.mjs": { loadTryoutAccess, TRYOUT_LIMIT_MESSAGE },
          "@/components/page-loading": loading,
          "@/components/portal-guard": { usePortalVerification: () => ({ status: portalStatus, user: { id: "verified" } }) },
        });
        function Content() { mounts++; return React.createElement("div", null, "game"); }
        const pageSource = await readFile(new URL(`../src/app/student/${route}/page.js`, import.meta.url), "utf8");
        assert.match(pageSource, /<TryoutAccessGuard feature="GAMIFICATION">/);
        const imports = [...pageSource.matchAll(/import \w+ from "([^"]+)"/g)].map(match => match[1]);
        const mocks = Object.fromEntries(imports.map(name => [name, name.endsWith("tryout-access-guard") ? guard : Content]));
        const page = await compile(`../src/app/student/${route}/page.js`, mocks);
        const html = renderToStaticMarkup(React.createElement(page.default));
        assert.equal(mounts, portalStatus === "allowed" && status === "allowed" ? 2 : 0);
        if (portalStatus === "checking") assert.equal(html, "");
        else if (status === "loading") {
          assert.equal((html.match(/Memuat halaman\.\.\./g) || []).length, 1);
          assert.doesNotMatch(html, /dialog|backdrop|aria-modal/);
        } else if (status === "blocked") {
          assert.ok(html.includes(TRYOUT_LIMIT_MESSAGE));
          assert.match(html, /fixed inset-0/);
          assert.match(html, /href="\/student"/);
        } else if (status === "error") {
          assert.match(html, /Muat ulang halaman/);
          assert.doesNotMatch(html, /dialog|aria-modal|backdrop/);
        }
      }
    }
  });
}
