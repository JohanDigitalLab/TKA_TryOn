import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PRELOAD_KEYS, beginLoad, clearPreload, getPreload, loadCached, setPreload } from "../src/lib/m/preload.mjs";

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

test("beranda memuat lewat beginLoad dan prefetch rute tab sebelah", () => {
  const home = read("src/app/m/(app)/beranda/page.js");
  assert.match(home, /beginLoad\(PRELOAD_KEYS\.aktivitasResults, \(\) =>\s*supabase\.rpc\("get_student_results", \{ p_user_id: null \}\)\)/);
  assert.match(home, /beginLoad\(PRELOAD_KEYS\.riwayatHistory, \(\) =>\s*supabase\.rpc\("get_student_history", \{ p_limit: 500 \}\)\)/);
  assert.match(home, /router\.prefetch\("\/m\/aktivitas"\);/);
  assert.match(home, /router\.prefetch\("\/m\/riwayat"\);/);
  // Sumber data riwayat Beranda kini sama dengan halaman Riwayat (500 terakhir), bukan tanpa batas.
  assert.doesNotMatch(home, /get_student_history", \{ p_limit: 0 \}/);
});

test("aktivitas dan riwayat memakai cache serta gabung permintaan berjalan (beban RPC tidak dobel)", async () => {
  clearPreload();
  let calls = 0;
  const loader = async () => {
    calls += 1;
    await new Promise((resolve) => setTimeout(resolve, 20));
    return { data: [{ attempt_id: "x" }], error: null };
  };
  const first = beginLoad(PRELOAD_KEYS.riwayatHistory, loader);
  const second = await loadCached(PRELOAD_KEYS.riwayatHistory, loader);
  assert.equal(await first, second, "permintaan kedua harus mengikuti promise yang sedang berjalan");
  assert.equal(calls, 1, "RPC berat hanya boleh dijalankan sekali");
  // Setelah selesai, hasil tersimpan di cache: loadCached berikutnya tidak memanggil loader.
  const third = await loadCached(PRELOAD_KEYS.riwayatHistory, loader);
  assert.equal(calls, 1);
  assert.deepEqual(third.data, [{ attempt_id: "x" }]);
  // Loader yang meledak dikembalikan sebagai { data: null, error } ala supabase.
  clearPreload();
  const broken = await loadCached(PRELOAD_KEYS.aktivitasResults, () => Promise.reject(new Error("offline")));
  assert.equal(broken.data, null);
  assert.equal(broken.error.message, "offline");
  const activity = read("src/app/m/(app)/aktivitas/page.js");
  const history = read("src/app/m/(app)/riwayat/page.js");
  assert.match(activity, /loadCached\(PRELOAD_KEYS\.aktivitasResults/);
  assert.match(activity, /const cached = getPreload\(PRELOAD_KEYS\.aktivitasResults\);/);
  assert.match(history, /loadCached\(PRELOAD_KEYS\.riwayatHistory/);
});

test("daftar riwayat dibatasi maksimal 500 entri terakhir", () => {
  const history = read("src/app/m/(app)/riwayat/page.js");
  assert.match(history, /get_student_history", \{ p_limit: 500 \}/);
  assert.match(history, /filterCompletedHistoryRows\(cached\)\.slice\(0, 500\)/);
  assert.match(history, /filterCompletedHistoryRows\(data\)\.slice\(0, 500\)/);
});
