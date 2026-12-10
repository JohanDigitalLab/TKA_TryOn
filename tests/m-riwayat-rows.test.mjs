import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("baris riwayat memakai struktur kartu Need-Pendalaman aktivitas (border antar baris sama)", () => {
  const riwayat = read("src/app/m/(app)/riwayat/page.js");
  const aktivitas = read("src/app/m/(app)/aktivitas/page.js");
  // Kartu induk: divide-y + padding sama persis dengan WeakSection "Perlu Pendalaman".
  const card = 'className="divide-y divide-slate-100 !px-3.5 !py-1"';
  assert.ok(aktivitas.includes(card), "Card Perlu Pendalaman berubah, samakan riwayat dengan ini");
  assert.ok(riwayat.includes(card), "Card riwayat harus memakai kelas divide/padding yang sama");
  // Baris: anchor (Link) langsung sebagai baris flex dengan padding vertikal yang sama.
  assert.match(riwayat, /<Link[\s\S]*?className="flex items-center gap-3 py-2.5 active:bg-slate-50"\s*>/);
  assert.match(aktivitas, /className="flex items-center justify-between gap-3 py-2.5"/);
});

test("konten baris riwayat tetap utuh dan tiap baris menaut ke m/pembahasan", () => {
  const riwayat = read("src/app/m/(app)/riwayat/page.js");
  assert.match(riwayat, /href=\{`\/m\/pembahasan\?attemptId=\$\{encodeURIComponent\(row\.attempt_id\)\}`\}/);
  // Ikon, label tipe, mapel, jam, dan skor tetap ada.
  assert.match(riwayat, /\{ICONS\[row\.attempt_type\] \|\| "✏️"\}/);
  assert.match(riwayat, /\{getHistoryTypeLabel\(row\)\}/);
  assert.match(riwayat, /row\.subject_name \? ` · \$\{row\.subject_name\}` : ""/);
  assert.match(riwayat, /toLocaleTimeString\("id-ID", \{ hour: "2-digit", minute: "2-digit" \}\)/);
  assert.match(riwayat, /row\.score !== null && row\.score !== undefined/);
});
