import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const hook = readFileSync(new URL("../src/components/student/mapadventure/useMapAdventure.js", import.meta.url), "utf8");

// Dengan Cache Components, rute yang disembunyikan menjalankan cleanup effect tetapi state/ref-nya tetap hidup.
// Klien yang di-cache menangkap `version` lama, jadi setelah generation naik semua perintah gagal
// dengan "Sesi akun sudah berubah." Klien harus dibuang pada cleanup agar run berikutnya membuat yang baru.
test("useMapAdventure membuang klien ter-cache saat cleanup (rute disembunyikan lalu ditampilkan lagi)", () => {
  const cleanup = hook.slice(hook.indexOf("return () => { mounted.current = false;"));
  const line = cleanup.slice(0, cleanup.indexOf("\n"));
  assert.match(line, /generation\.current \+= 1/);
  assert.match(line, /client\.current = null/);
});

test("klien dibuat dengan version dari generation saat run pertama (alasan klien harus dibuang)", () => {
  assert.match(hook, /const version = generation\.current;/);
  assert.match(hook, /if \(!client\.current\) client\.current = createMapadventureClient\(/);
  assert.match(hook, /version !== generation\.current/);
});
