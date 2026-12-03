import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createTopicImageUploadHandler, safeUploadUrl } from "../src/lib/server/topic-image-upload.mjs";
import { ICON_MAX_BYTES } from "../src/lib/admin/master-fields.mjs";

const png = Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10]);
const jpg = Uint8Array.from([255, 216, 255]);
const webp = new TextEncoder().encode("RIFF0000WEBP");
const userId = "00000000-0000-0000-0000-000000000001";
const unsafeUrls = [
  "", null, {}, "javascript:alert(1)", "data:image/png;base64,AAAA", "blob:https://storage.test/id",
  "//evil.test/x", "///evil.test/x", "/\\evil.test/x", "https://storage.test\\@evil.test/x",
  "https://user:pass@storage.test/x", "https://user@storage.test/x", "https://@storage.test/x",
  "https://storage.test/x%20y", "/x%2fy", "https://storage.test/x?a=1&b=2", "/x?a=1&b=2",
  " https://storage.test/x", "https://storage.test/x ", "https://storage.test/x\ny", "/x\ty",
  "https://störage.test/x", "https://storage.test/é", "https://storage.test/x\u007f",
  "https://storage.test/x\"y", "/x'y", "/x<y>", "https:storage.test/x", "https:///storage.test/x",
  "https://storage.test:99999/x", "https://storage.test%2eevil.test/x",
];
const safeUrls = ["https://storage.test/a.png", "http://localhost:8080/a.jpg", "/materi/a.webp", "/", "https://127.0.0.1/a", "https://[::1]/a"];

function request(body = png, mime = "image/png", headers = {}) {
  return new Request("http://local/api/admin/topic-material-image", {
    method: "POST", headers: { "content-type": mime, ...headers }, body,
  });
}

function fixture(overrides = {}) {
  const calls = [];
  const storage = {
    upload: async (...args) => { calls.push(args); return {}; },
    getPublicUrl: path => ({ data: { publicUrl: `https://storage.test/${path}` } }),
    ...overrides,
  };
  let bucketCalls = 0;
  const access = {
    allowed: true, user: { id: userId },
    supabase: { storage: { from: bucket => { bucketCalls++; assert.equal(bucket, "avatars"); return storage; } } },
  };
  const POST = createTopicImageUploadHandler({ requireSuperAdmin: async () => access, directory: "topic-material-images" });
  return { POST, storage, calls, access, get bucketCalls() { return bucketCalls; } };
}

async function expectError(response, status) {
  assert.equal(response.status, status);
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  const body = await response.json();
  assert.equal(body.success, false);
  assert.equal(typeof body.message, "string");
  assert.doesNotMatch(body.message, /private detail|secret-token/);
  assert.equal("url" in body, false);
}

test("material route composes the actual shared handler with server authorization", () => {
  const source = readFileSync(new URL("../src/app/api/admin/topic-material-image/route.js", import.meta.url), "utf8");
  assert.match(source, /import \{ requireSuperAdmin \} from "@\/lib\/server\/auth"/);
  assert.match(source, /import \{ createTopicImageUploadHandler \} from "@\/lib\/server\/topic-image-upload.mjs"/);
  assert.match(source, /export const POST = createTopicImageUploadHandler\(\{ requireSuperAdmin, directory: "topic-material-images" \}\)/);
});

test("material upload denies 401/403 before headers, body, or storage", async () => {
  for (const status of [401, 403]) {
    const f = fixture();
    Object.assign(f.access, { allowed: false, status, message: "Denied" });
    const unreadable = {
      get headers() { assert.fail("unauthorized headers read"); },
      get body() { assert.fail("unauthorized body read"); },
    };
    await expectError(await f.POST(unreadable), status);
    assert.equal(f.bucketCalls, 0);
  }
});

test("material upload enforces declared size before opening the body", async () => {
  for (const length of [String(ICON_MAX_BYTES + 1), "-1", "NaN", "2.5"]) {
    const f = fixture();
    await expectError(await f.POST({
      headers: new Headers({ "content-type": "image/png", "content-length": length }),
      get body() { assert.fail("oversized declared body read"); },
    }), 413);
    assert.equal(f.bucketCalls, 0);
  }
});

test("material upload bounds streams without length or with understated length and cancels overflow", async () => {
  for (const length of [null, "1"]) {
    const f = fixture();
    let cancelled = false;
    let reads = 0;
    const stream = new ReadableStream({
      pull(controller) { reads++; controller.enqueue(reads === 1 ? png : new Uint8Array(ICON_MAX_BYTES)); },
      cancel() { cancelled = true; },
    }, { highWaterMark: 0 });
    const headers = new Headers({ "content-type": "image/png" });
    if (length) headers.set("content-length", length);
    await expectError(await f.POST({ headers, body: stream }), 413);
    assert.equal(cancelled, true);
    assert.equal(stream.locked, false);
    assert.equal(f.bucketCalls, 0);
  }
});

test("material upload rejects empty, MIME mismatch, spoofed signatures, SVG and GIF before storage", async () => {
  const f = fixture();
  for (const [bytes, mime] of [
    [null, "image/png"], [new Uint8Array(), "image/png"], [png, ""], [png, "application/octet-stream"],
    [png, "image/jpeg"], [jpg, "image/webp"], [webp, "image/png"],
    [png, "image/png; charset=utf-8"], [new TextEncoder().encode("<svg/>"), "image/png"],
    [new TextEncoder().encode("GIF89a"), "image/gif"], [png.slice(0, 7), "image/png"],
  ]) await expectError(await f.POST(request(bytes, mime)), 400);
  assert.equal(f.bucketCalls, 0);
});

test("material upload accepts PNG/JPEG/WebP, unique server keys and the exact 2 MB boundary", async () => {
  const f = fixture();
  const maxPng = new Uint8Array(ICON_MAX_BYTES);
  maxPng.set(png);
  for (const [bytes, mime, extension] of [[png, "image/png", "png"], [jpg, "image/jpeg", "jpg"], [webp, "image/webp", "webp"], [maxPng, "image/png", "png"]]) {
    const response = await f.POST(request(bytes, mime, { "x-filename": "../../evil.svg", "x-path": "other-user/overwrite" }));
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "private, no-store");
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    const [path, uploaded, options] = f.calls.at(-1);
    assert.match(path, new RegExp(`^${userId}/topic-material-images/[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\\.${extension}$`));
    assert.deepEqual(uploaded, bytes);
    assert.deepEqual(options, { contentType: mime, cacheControl: "3600", upsert: false });
    assert.deepEqual(await response.json(), { url: `https://storage.test/${path}` });
  }
  assert.equal(new Set(f.calls.map(([path]) => path)).size, 4);
});

test("material upload handles returned and thrown storage failures without leaking details", async () => {
  for (const [upload, status] of [
    [async () => ({ error: { message: "private detail secret-token" } }), 502],
    [async () => { throw new Error("private detail secret-token"); }, 500],
  ]) {
    const f = fixture({ upload, getPublicUrl() { assert.fail("URL requested after failed upload"); } });
    await expectError(await f.POST(request()), status);
  }
  const f = fixture({ getPublicUrl() { throw new Error("private detail secret-token"); } });
  await expectError(await f.POST(request()), 500);
});

test("safe upload URL contract rejects unsafe values without normalization", () => {
  for (const url of unsafeUrls) assert.equal(safeUploadUrl(url), "", String(url));
  for (const url of safeUrls) assert.equal(safeUploadUrl(url), url);
});

test("both handlers fail closed on unsafe/missing public URLs and preserve safe permanent URLs", async () => {
  for (const directory of ["topic-icons", "topic-material-images"]) {
    const f = fixture();
    const POST = createTopicImageUploadHandler({ requireSuperAdmin: async () => f.access, directory });
    for (const publicUrl of unsafeUrls) {
      f.storage.getPublicUrl = () => ({ data: { publicUrl } });
      await expectError(await POST(request()), 502);
    }
    for (const result of [undefined, {}, { data: null }, { error: { message: "private detail" }, data: { publicUrl: safeUrls[0] } }]) {
      f.storage.getPublicUrl = () => result;
      await expectError(await POST(request()), 502);
    }
    for (const publicUrl of safeUrls) {
      f.storage.getPublicUrl = () => ({ data: { publicUrl } });
      const response = await POST(request());
      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), { url: publicUrl });
    }
  }
});
