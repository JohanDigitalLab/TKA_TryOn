import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const hook = read("src/lib/use-back-navigation-lock.js");
const boss = read("src/components/student/fightboss/BossFightArena.jsx");
const map = read("src/components/student/mapadventure/MapAdventure.jsx");
const pet = read("src/components/student/virtualpet/VirtualPetRoom.jsx");

test("hook memasang sentinel sekali saat terkunci dan membuangnya saat lepas", () => {
  // Kepemilikan sentinel dicatat via ref agar back() sisa tidak dieksekusi dua kali (cleanup + run).
  assert.match(hook, /const sentinelOwned = useRef\(false\);/);
  assert.match(hook, /if \(!sentinelOwned\.current\) \{[\s\S]*?window\.history\.pushState\(lockState, "", lockedHref\);[\s\S]*?sentinelOwned\.current = true;/);
  const drop = hook.match(/const dropSentinel = \(\) => \{[\s\S]*?\};/);
  assert.ok(drop, "helper dropSentinel tidak ditemukan");
  assert.match(drop[0], /if \(!ownsTopEntry\(\)\) return;/);
  assert.match(drop[0], /sentinelOwned\.current = false;/);
  assert.match(drop[0], /window\.history\.back\(\);/);
  // Cabang !locked dan cleanup keduanya memakai dropSentinel (idempoten).
  assert.match(hook, /if \(!locked\) \{[\s\S]*?dropSentinel\(\);[\s\S]*?return undefined;/);
  assert.match(hook, /return \(\) => \{[\s\S]*?dropSentinel\(\);[\s\S]*?\};/);
});

test("Back saat terkunci selalu ditahan: sentinel dipasang ulang, bukan go(1) sekali", () => {
  assert.match(hook, /event\.stopImmediatePropagation\(\);[\s\S]*?window\.history\.pushState\(lockState, "", lockedHref\);[\s\S]*?onBlockedRef\.current\?\.\(\);/);
  assert.doesNotMatch(hook, /history\.go\(1\)/);
});

test("toast back-lock memakai pesan baru ketiga layar game", () => {
  assert.match(boss, /Selesaikan pertarungan sebelum menekan tombol Kembali/);
  assert.match(map, /Tutup peta aktif sebelum menekan tombol Kembali/);
  assert.match(pet, /Selesaikan kuis sebelum menekan tombol Kembali/);
});

test("toast BossFight rata tengah", () => {
  assert.match(boss, /<span className="flex-1 text-center">\{visibleToast\}<\/span>/);
});
