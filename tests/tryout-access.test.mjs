import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { evaluateTryoutAccess, loadTryoutAccess, TRYOUT_LIMIT_MESSAGE } from "../src/lib/student/tryout-access.mjs";
import { getHomeHref } from "../src/lib/dashboard/home-href.mjs";

const profile = { account_type: "STUDENT", is_subscribed: false, tryout_counter: 2 };
function client({ user = { id: "student" }, authError = null, data = profile, profileError = null, setting = "3", settingError = null } = {}) {
  return { auth: { getUser: async () => ({ data: { user }, error: authError }) },
    from: () => ({ select: () => ({ eq: () => ({ single: async () => ({ data, error: profileError }) }) }) }),
    rpc: async (name, args) => { assert.equal(name, "get_setting"); assert.deepEqual(args, { p_name: "TRIAL_TRYOUT_COUNTER", p_group: "SYSTEM" }); return { data: setting, error: settingError }; } };
}

test("admin dan subscriber bypass setting/counter", async () => {
  for (const data of [{ account_type: "ADMIN" }, { ...profile, is_subscribed: true, tryout_counter: null }]) {
    const api = client({ data }); api.rpc = () => { throw new Error("tidak boleh dibaca"); };
    assert.equal((await loadTryoutAccess(api)).status, "allowed");
  }
});
test("batas trial inklusif: bawah, tepat, atas dan nol", () => {
  for (const [counter, status] of [[2, "allowed"], [3, "blocked"], [4, "blocked"]]) assert.equal(evaluateTryoutAccess({ ...profile, tryout_counter: counter }, "3"), status);
  assert.equal(evaluateTryoutAccess({ ...profile, tryout_counter: 0 }, "0"), "blocked");
});
test("setting/profile invalid fail closed tanpa default permisif", () => {
  for (const value of [null, undefined, "", " ", "abc", -1, "1.5", Infinity, true]) assert.equal(evaluateTryoutAccess(profile, value), "error");
  for (const data of [null, {}, { ...profile, is_subscribed: null }, { ...profile, tryout_counter: null }]) assert.equal(evaluateTryoutAccess(data, "3"), "error");
});
test("auth, profile, settings errors dan missing user ditolak", async () => {
  for (const options of [{ user: null }, { authError: new Error() }, { data: null }, { profileError: new Error() }, { settingError: new Error() }]) await assert.rejects(loadTryoutAccess(client(options)));
  assert.equal((await loadTryoutAccess(client({ setting: null }))).status, "error");
  assert.equal((await loadTryoutAccess(client())).status, "allowed");
});
test("pesan persis dan helper home aktual", () => {
  assert.equal(TRYOUT_LIMIT_MESSAGE, "Anda sudah melebihi batasan mencoba fitur ini. Silahkan berlangganan untuk bisa menggunakan fitur ini lagi.");
  assert.equal(getHomeHref(profile), "/student");
  assert.equal(getHomeHref({ account_type: "ADMIN" }), "/admin");
  assert.equal(getHomeHref(null), "/home");
});
test("ketiga route dibungkus sebelum Suspense; loading/error tidak mount children", async () => {
  for (const route of ["tryout", "exercise", "challenge"]) {
    const source = await readFile(new URL(`../src/app/student/${route}/page.js`, import.meta.url), "utf8");
    assert.match(source, /<TryoutAccessGuard>\s*<Suspense/);
    assert.match(source, /<\/Suspense>\s*<\/TryoutAccessGuard>/);
  }
  const guard = await readFile(new URL("../src/components/student/tryout-access-guard.jsx", import.meta.url), "utf8");
  assert.match(guard, /useState\(\{ status: "loading"/);
  assert.match(guard, /if \(access.status === "allowed"\) return <Fragment key=\{access.userId \?\? portalUserId\}>\{children\}<\/Fragment>;/);
  assert.match(guard, /getHomeHref\(access.profile\)/);
  assert.match(guard, /fixed inset-0.*bg-slate-950\/60/);
  assert.match(guard, /version === generation/);
  assert.match(guard, /subscription.unsubscribe\(\)/);
});

test("semua tahap memakai loader tunggal yang sama tanpa copy akses/konfigurasi/soal", async () => {
  for (const route of ["tryout", "exercise", "challenge"]) {
    const source = await readFile(new URL(`../src/app/student/${route}/page.js`, import.meta.url), "utf8");
    assert.match(source, /<Suspense fallback=\{<PageLoading \/>\}>/);
    assert.match(source, /if \(loading\) return <PageLoading \/>;/);
    assert.doesNotMatch(source, /Memuat akses|Memuat konfigurasi|Menyiapkan sesi ujian|Menyiapkan soal/i);
  }
  const portal = await readFile(new URL("../src/components/portal-guard.js", import.meta.url), "utf8");
  assert.match(portal, /<PageLoading overlay \/>/);
  assert.doesNotMatch(portal, /Memuat akses|Memeriksa akses/i);
  const { html } = await renderGuard("loading", { status: "allowed", user: { id: "student" } });
  assert.equal((html.match(/Memuat halaman\.\.\./g) || []).length, 1);
});

test("portal pending tidak menggandakan loader atau mount kuis bahkan bila guard sebelumnya allowed", async () => {
  for (const status of ["loading", "allowed", "blocked"]) {
    const { html, mounts } = await renderGuard(status, { status: "checking", user: null });
    assert.equal(html, "");
    assert.equal(mounts, 0);
  }
});

test("reuse user terverifikasi hanya menghindari auth awal, profil dan batas tetap diperiksa", async () => {
  const api = client();
  api.auth.getUser = () => { throw new Error("auth tidak perlu diulang"); };
  assert.equal((await loadTryoutAccess(api, { id: "student" })).status, "allowed");
  assert.equal((await loadTryoutAccess(client({ setting: "2" }), { id: "student" })).status, "blocked");
  await assert.rejects(loadTryoutAccess(client({ profileError: new Error() }), { id: "student" }));
});

// Render the actual guard with controlled hook state; no network or quiz requests.
async function renderGuard(status, portal = null) {
  const require = createRequire(import.meta.url);
  const { transform, loadBindings } = require("next/dist/build/swc");
  await loadBindings();
  const source = await readFile(new URL("../src/components/student/tryout-access-guard.jsx", import.meta.url), "utf8");
  const { code } = await transform(source, {
    filename: "tryout-access-guard.jsx",
    jsc: { parser: { syntax: "ecmascript", jsx: true }, transform: { react: { runtime: "automatic" } } },
    module: { type: "commonjs" },
  });
  const loadingSource = await readFile(new URL("../src/components/page-loading.jsx", import.meta.url), "utf8");
  const loadingCode = await transform(loadingSource, {
    filename: "page-loading.jsx",
    jsc: { parser: { syntax: "ecmascript", jsx: true }, transform: { react: { runtime: "automatic" } } },
    module: { type: "commonjs" },
  });
  const loadingModule = { exports: {} };
  new Function("require", "module", "exports", loadingCode.code)(require, loadingModule, loadingModule.exports);
  const compiled = { exports: {} };
  const mockRequire = (name) => {
    if (name === "react") return { ...React, useState: () => [{ status, profile }, () => {}], useEffect: () => {} };
    if (name === "next/link") return function MockLink({ href, children, ...props }) { return React.createElement("a", { href, ...props }, children); };
    if (name === "@/components/page-loading") return loadingModule.exports;
    if (name === "@/components/portal-guard") return { usePortalVerification: () => portal };
    if (name === "@/lib/supabase") return { supabase: {} };
    if (name === "@/lib/dashboard/home-href.mjs") return { getHomeHref };
    if (name === "@/lib/student/tryout-access.mjs") return { loadTryoutAccess, TRYOUT_LIMIT_MESSAGE };
    return require(name);
  };
  new Function("require", "module", "exports", code)(mockRequire, compiled, compiled.exports);
  let mounts = 0;
  function Quiz() { mounts += 1; return React.createElement("div", null, "Konten kuis"); }
  const html = renderToStaticMarkup(React.createElement(compiled.exports.default, null, React.createElement(Quiz)));
  return { html, mounts };
}

test("pending tenang tanpa modal, backdrop, toast, atau mount kuis", async () => {
  const { html, mounts } = await renderGuard("loading");
  assert.equal(mounts, 0);
  assert.match(html, /aria-busy="true"/);
  assert.match(html, /Memuat halaman/);
  assert.doesNotMatch(html, /dialog|aria-modal|role="(?:alert|status)"|aria-live|toast|fixed|backdrop|verifikasi|Kembali Home/i);
});

test("allowed langsung mount konten tanpa modal atau loading", async () => {
  const { html, mounts } = await renderGuard("allowed");
  assert.equal(mounts, 1);
  assert.equal(html, "<div>Konten kuis</div>");
});

test("blocked tetap modal batas trial dan home tanpa mount kuis", async () => {
  const { html, mounts } = await renderGuard("blocked");
  assert.equal(mounts, 0);
  assert.match(html, /role="dialog"/);
  assert.match(html, /aria-modal="true"/);
  assert.ok(html.includes(TRYOUT_LIMIT_MESSAGE));
  assert.match(html, /href="\/student"/);
});

test("error fail closed dengan tindakan persisten, bukan modal atau toast", async () => {
  const { html, mounts } = await renderGuard("error");
  assert.equal(mounts, 0);
  assert.match(html, /Muat ulang halaman/);
  assert.match(html, /Kembali Home/);
  assert.doesNotMatch(html, /role="(?:dialog|alert|status)"|aria-modal|toast|backdrop/);
});
