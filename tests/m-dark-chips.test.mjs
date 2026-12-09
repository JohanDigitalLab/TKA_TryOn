import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");
const layout = readFileSync(new URL("../src/app/m/layout.js", import.meta.url), "utf8");
const review = readFileSync(new URL("../src/app/m/(app)/pembahasan/page.js", import.meta.url), "utf8");
const exam = readFileSync(new URL("../src/app/m/(exam)/ujian/page.js", import.meta.url), "utf8");
const petCard = readFileSync(new URL("../src/components/m/pet-status-card.js", import.meta.url), "utf8");

test("kerangka /m menandai akarnya dengan kelas m-app", () => {
  assert.match(layout, /className="m-app /);
});

test("mode gelap mobile: teks kuning/merah/hijau dipaksa ke warna tua", () => {
  // Kuning tua (amber-800) untuk chip "Cukup"/XP/peringatan.
  assert.match(css, /html\.dark \.m-app [^{]*\.text-amber-700[^{]*\{[^}]*color: #92400e/);
  // Merah tua (rose/red-800) untuk chip "Kurang"/error/salah.
  assert.match(css, /html\.dark \.m-app [^{]*\.text-rose-700[^{]*\{[^}]*color: #991b1b/);
  // Hijau tua (emerald/green-700) untuk chip "Kuat"/benar.
  assert.match(css, /html\.dark \.m-app [^{]*\.text-emerald-700[^{]*\{[^}]*color: #065f46/);
});

test("mode gelap mobile: latar chip berwarna tetap terang agar teks tua terbaca", () => {
  assert.match(css, /html\.dark \.m-app [^{]*\.bg-amber-100 \{ background-color: #fef3c7/);
  assert.match(css, /html\.dark \.m-app [^{]*\.bg-rose-100 \{ background-color: #ffe4e6/);
  assert.match(css, /html\.dark \.m-app [^{]*\.bg-emerald-100 \{ background-color: #d1fae5/);
});

test("mode gelap mobile: kotak indigo (pilihan dipilih dan pembahasan) pakai teks gelap", () => {
  assert.match(css, /html\.dark \.m-app [^{]*\.bg-indigo-50 \{ background-color: #eef2ff; color: #1e1b4b/);
});

test("mode gelap mobile: label Kunci hijau di kotak salah tetap hijau tua terbaca", () => {
  assert.match(css, /:is\(\.bg-rose-50, \.bg-rose-100\) :is\(\.text-emerald-600, \.text-emerald-700\) \{ color: #065f46/);
});

for (const [label, source] of [
  ["pembahasan", () => review.match(/className="[^"]*">‹ Sebelum</)],
  ["ujian", () => exam.match(/className="[^"]*disabled:opacity-40[^"]*"\s*>\s*‹ Sebelum/)],
]) {
  test(`mode gelap mobile: tombol Sebelum ${label} memakai skema sama dengan Lanjut`, () => {
    const before = source();
    assert.ok(before, `tombol Sebelum ${label} tidak ditemukan`);
    assert.match(before[0], /dark:bg-indigo-600/);
    assert.match(before[0], /dark:text-white/);
  });
}

test("aturan mobile tidak menimpa scope gamifikasi (palette gelap kurasi sendiri)", () => {
  const mobileRules = css.split("\n").filter((line) => line.includes("html.dark .m-app"));
  assert.ok(mobileRules.length > 0);
  for (const line of mobileRules) {
    assert.match(line, /:not\(:is\(\.fightboss-scope, \.virtualpet-scope, \.mapadventure-scope\)/);
  }
});

test("mode gelap mobile: kartu notifikasi Sahabat dibuat redup (tint gelap, teks terang)", () => {
  assert.match(petCard, /className=\{`m-pet-alert /);
  assert.match(css, /\.m-pet-alert\.bg-rose-50 \{ background-color: #2c1620/);
  assert.match(css, /\.m-pet-alert\.bg-amber-50 \{ background-color: #2a2412/);
  assert.match(css, /\.m-pet-alert:is\(\.bg-amber-50, \.bg-rose-50\) \.text-slate-600 \{ color: #a9b7c9/);
});
