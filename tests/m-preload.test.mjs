import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PRELOAD_KEYS, clearPreload, getPreload, setPreload } from "../src/lib/m/preload.mjs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("cache pre-load menyimpan, kedaluwarsa, dan membatasi nilai kosong", () => {
  clearPreload();
  assert.equal(getPreload(PRELOAD_KEYS.riwayatHistory), null);
  setPreload(PRELOAD_KEYS.riwayatHistory, null);
  assert.equal(getPreload(PRELOAD_KEYS.riwayatHistory), null, "nilai null tidak boleh disimpan");
  setPreload(PRELOAD_KEYS.riwayatHistory, [{ attempt_id: "a" }]);
  assert.deepEqual(getPreload(PRELOAD_KEYS.riwayatHistory), [{ attempt_id: "a" }]);
  assert.equal(getPreload(PRELOAD_KEYS.riwayatHistory, -1), null, "entri kedaluwarsa tidak dikembalikan");
  setPreload(PRELOAD_KEYS.riwayatHistory, [{ attempt_id: "b" }]);
  clearPreload(PRELOAD_KEYS.riwayatHistory);
  assert.equal(getPreload(PRELOAD_KEYS.riwayatHistory), null);
});

test("beranda menabung hasil & riwayat lalu prefetch rute tab sebelah", () => {
  const home = read("src/app/m/(app)/beranda/page.js");
  assert.match(home, /setPreload\(PRELOAD_KEYS\.aktivitasResults, value\(results\)\);/);
  assert.match(home, /setPreload\(PRELOAD_KEYS\.riwayatHistory, Array\.isArray\(value\(history\)\) \? value\(history\) : null\);/);
  assert.match(home, /router\.prefetch\("\/m\/aktivitas"\);/);
  assert.match(home, /router\.prefetch\("\/m\/riwayat"\);/);
  // Sumber data riwayat Beranda kini sama dengan halaman Riwayat (500 terakhir), bukan tanpa batas.
  assert.match(home, /get_student_history", \{ p_limit: 500 \}/);
  assert.doesNotMatch(home, /get_student_history", \{ p_limit: 0 \}/);
});

test("aktivitas dan riwayat memakai cache pre-load sambil revalidasi", () => {
  const activity = read("src/app/m/(app)/aktivitas/page.js");
  const history = read("src/app/m/(app)/riwayat/page.js");
  assert.match(activity, /const cached = getPreload\(PRELOAD_KEYS\.aktivitasResults\);/);
  assert.match(activity, /loading: cached === null/);
  assert.match(activity, /supabase\.rpc\("get_student_results", \{ p_user_id: null \}\)/);
  assert.match(history, /const cached = getPreload\(PRELOAD_KEYS\.riwayatHistory\);/);
  assert.match(history, /loading: cached === null/);
});

test("daftar riwayat dibatasi maksimal 500 entri terakhir", () => {
  const history = read("src/app/m/(app)/riwayat/page.js");
  assert.match(history, /get_student_history", \{ p_limit: 500 \}/);
  assert.match(history, /filterCompletedHistoryRows\(cached\)\.slice\(0, 500\)/);
  assert.match(history, /filterCompletedHistoryRows\(data\)\.slice\(0, 500\)/);
});
