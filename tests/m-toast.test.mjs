import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("komponen Toast tampil di bawah-tengah dengan auto-dismiss", () => {
  const ui = read("src/components/m/ui.js");
  assert.match(ui, /export function Toast\(\{ tone = "info", children, onDismiss, duration = 5000/);
  assert.match(ui, /fixed inset-x-0 bottom-\[calc\(env\(safe-area-inset-bottom\)\+76px\)\] z-\[80\] flex justify-center/);
  assert.match(ui, /const timer = setTimeout\(onDismiss, duration\);/);
  assert.match(ui, /role=\{tone === "error" \? "alert" : "status"\}/);
  // Palet toast memakai warna arbitrer (hex) dengan kontras sedang: terbaca di mode gelap
  // maupun terang, dan tidak ditimpa aturan html.dark portal (yang menyasar kelas palet Tailwind).
  assert.match(ui, /warn: "bg-\[#FBF3DD\] text-\[#6E5313\]/);
  assert.match(ui, /error: "bg-\[#FBEAEA\] text-\[#8A2F2F\]/);
  assert.match(ui, /info: "bg-\[#1E293B\] text-\[#E7EDF5\]/);
  const tones = ui.match(/const TOAST_TONES = \{[^}]*\}/s);
  assert.ok(tones, "TOAST_TONES tidak ditemukan");
  assert.doesNotMatch(tones[0], /\b(bg|text|border)-(amber|rose|red|green|emerald|yellow|slate|indigo)-\d+/, "toast tidak boleh memakai kelas palet Tailwind yang ditimpa aturan gelap portal");
});

test("hook latihan menyediakan dismiss untuk toast", () => {
  const hook = read("src/components/m/use-start-exercise.js");
  assert.match(hook, /const dismiss = useCallback\(\(\) => setNotice\(null\), \[\]\);/);
  assert.match(hook, /return \{ start, busyKey, notice, dismiss \};/);
});

test("pesan error/warning di beranda, aktivitas, dan review dirender sebagai toast", () => {
  const pages = {
    beranda: read("src/app/m/(app)/beranda/page.js"),
    aktivitas: read("src/app/m/(app)/aktivitas/page.js"),
    review: read("src/app/m/(app)/review/page.js"),
  };
  // Tidak ada lagi Notice untuk error/warning di ketiga halaman ini.
  for (const [name, source] of Object.entries(pages)) {
    assert.doesNotMatch(source, /<Notice tone="error"/, `${name} masih merender Notice error inline`);
    assert.doesNotMatch(source, /<Notice tone="warn"/, `${name} masih merender Notice warn inline`);
    assert.doesNotMatch(source, /<Notice tone=\{notice\.tone/, `${name} masih merender Notice konflik inline`);
  }
  // Konflik latihan ("Masih ada latihan pada mata pelajaran ini...") kini toast dengan tombol tutup.
  assert.match(pages.aktivitas, /<Toast tone=\{notice\.tone\} onDismiss=\{dismiss\}>/);
  assert.match(pages.beranda, /<Toast tone=\{notice\.tone\} onDismiss=\{dismiss\}>/);
  assert.match(pages.review, /onDismiss=\{dismiss\}>/);
  // Kegagalan muat data juga toast.
  assert.match(pages.aktivitas, /<Toast tone="error" onDismiss=\{\(\) => setState/);
  assert.match(pages.review, /<Toast tone="error" onDismiss=\{\(\) => setState/);
  assert.match(pages.beranda, /<Toast tone="warn" onDismiss=\{\(\) => setData/);
});

test("pesan informatif keadaan kosong tetap inline (bukan toast)", () => {
  const aktivitas = read("src/app/m/(app)/aktivitas/page.js");
  const review = read("src/app/m/(app)/review/page.js");
  assert.match(aktivitas, /<Notice tone="info">Tidak ada topik yang perlu pendalaman/);
  assert.match(review, /<Notice tone="info">Kompetensi belum tersedia\./);
});
