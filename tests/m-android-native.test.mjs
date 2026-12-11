import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolveDeepLink } from "../src/lib/m/deeplink.mjs";

test("deep link: hanya path /m pada host sendiri", () => {
  assert.equal(resolveDeepLink("https://tka.temansiswa.com/m/review?x=1"), "/m/review?x=1");
  assert.equal(resolveDeepLink("https://tka.temansiswa.com/m"), "/m");
  assert.equal(resolveDeepLink("tka://m/beranda"), "/m/beranda");
  assert.equal(resolveDeepLink("https://evil.com/m/beranda"), null);
  assert.equal(resolveDeepLink("https://tka.temansiswa.com/admin"), null);
  assert.equal(resolveDeepLink("tka://admin/x"), null);
  assert.equal(resolveDeepLink("javascript:alert(1)"), null);
  assert.equal(resolveDeepLink(""), null);
});

test("konfigurasi Android aman", () => {
  const cfg = JSON.parse(readFileSync("capacitor.config.json", "utf8"));
  assert.ok(cfg.server.url.startsWith("https://"));
  assert.equal(cfg.server.cleartext, false);
  assert.deepEqual(cfg.server.allowNavigation, ["tka.temansiswa.com"]);
  assert.equal(cfg.server.errorPath, undefined); // errorPath Capacitor bersifat remote
  assert.equal(cfg.android.allowMixedContent, false);
  assert.equal(cfg.android.webContentsDebuggingEnabled, false);
  const mf = readFileSync("android/app/src/main/AndroidManifest.xml", "utf8");
  assert.match(mf, /allowBackup="false"/);
  assert.match(mf, /usesCleartextTraffic="false"/);
  assert.match(mf, /networkSecurityConfig/);
  assert.doesNotMatch(mf, /autoVerify/);
  const java = readFileSync("android/app/src/main/java/com/temansiswa/tka/MainActivity.java", "utf8");
  assert.doesNotMatch(java, /addJavascriptInterface/);
  assert.match(java, /file:\/\/\/android_asset\/public\/offline\.html/);
  assert.match(java, /isForMainFrame/);
});