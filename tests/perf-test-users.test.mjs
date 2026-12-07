import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const sql = readFileSync(
  new URL("../docs/database/migration-perf-test-users.sql", import.meta.url),
  "utf8",
);

test("test_create_users dan test_destroy_users dibatasi hanya untuk super admin", () => {
  assert.match(sql, /CREATE OR REPLACE FUNCTION public\.test_create_users\(p_total_users integer\)/);
  assert.match(sql, /CREATE OR REPLACE FUNCTION public\.test_destroy_users\(\)/);
  assert.equal((sql.match(/private\.is_super_admin\(\)/g) || []).length, 2);
  assert.match(sql, /REVOKE ALL ON FUNCTION public\.test_create_users\(integer\) FROM PUBLIC, anon;/);
  assert.match(sql, /REVOKE ALL ON FUNCTION public\.test_destroy_users\(\) FROM PUBLIC, anon;/);
});

test("test_create_users membuat akun STUDENT test-user-xxxx@jejakku.id dengan field yang diminta", () => {
  assert.match(sql, /'test-user-' \|\| lpad\(gs::text, 4, '0'\) \|\| '@jejakku\.id'/);
  assert.match(sql, /'Test User ' \|\| lpad\(gs::text, 4, '0'\)/);
  assert.match(sql, /crypt\('2wsxZAQ!', gen_salt\('bf'\)\)/);
  assert.match(sql, /CASE WHEN random\(\) < 0\.5 THEN 'sd' ELSE 'smp' END/);
  assert.match(sql, /'STUDENT',\s*false,\s*true/);
});

test("test_destroy_users menghapus user, exam_attempts, user_settings, competency, dan gamification", () => {
  assert.match(sql, /lower\(u\.email\) ~ '\^test-user-\[0-9\]\+@jejakku\\\.id\$'/);
  for (const table of [
    "private.bossfight_sessions",
    "private.mapadventure_sessions",
    "private.virtualpet_sessions",
    "public.virtual_pets",
    "public.map_adventure_topics",
    "public.user_wallet",
    "public.gamification_log",
    "public.exam_attempt_answers",
    "public.exam_attempt_questions",
    "public.exam_attempts",
    "public.user_settings",
    "public.student_competency",
    "public.user_competency",
    "public.profiles",
    "auth.users",
  ]) {
    assert.ok(sql.includes(table), `Missing cleanup for ${table}`);
  }
});
