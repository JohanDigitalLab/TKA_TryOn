import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { LOGO_COUNT, LOGO_SIZE, logoSrc } from "../src/lib/m/logos.mjs";

test("logoSrc membentuk nama berkas logo-tka-01..06 dan memutar indeks di luar rentang", () => {
  assert.equal(LOGO_COUNT, 6);
  assert.equal(logoSrc(0), "/logo-tka-01.png");
  assert.equal(logoSrc(5), "/logo-tka-06.png");
  assert.equal(logoSrc(6), "/logo-tka-01.png");
  assert.equal(logoSrc(-1), "/logo-tka-06.png");
  assert.equal(logoSrc(Number.NaN), "/logo-tka-01.png");
});

test("keenam berkas logo ada di public/", () => {
  for (let index = 0; index < LOGO_COUNT; index += 1) {
    const file = new URL(`../public${logoSrc(index)}`, import.meta.url);
    assert.ok(existsSync(file), `berkas hilang: ${logoSrc(index)}`);
  }
});

test("ukuran logo mengikuti rasio gambar sumber 600x447", () => {
  assert.ok(Math.abs(LOGO_SIZE.width / LOGO_SIZE.height - 600 / 447) < 0.02);
});
