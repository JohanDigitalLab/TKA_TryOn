import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { fixture, session, tqbsSheets } = require('../scripts/reconstruction-fixtures.cjs');
test('offline fixtures fail closed for unknown RPC and non-fixture hosts', () => {
  assert.equal(fixture('https://example.invalid/rest/v1/rpc/admin_has_permission'), null);
  const unknown = fixture('https://offline.invalid/rest/v1/rpc/unknown');
  assert.equal(unknown.status, 599);
  assert.equal(unknown.unexpected, true);
  assert.equal(fixture('https://offline.invalid/rest/v1/rpc/admin_has_permission', { headers: { Authorization: 'Bearer offline-student' } }).data, false);
  assert.equal(fixture('https://offline.invalid/rest/v1/rpc/admin_has_permission', { headers: { Authorization: 'Bearer offline-admin' } }).data, true);
  assert.equal(fixture('https://offline.invalid/auth/v1/user', { headers: { Authorization: 'Bearer offline-invalid' } }).status, 401);
  assert.equal(session('student').user.email.endsWith('.invalid'), true);
  assert.equal(Object.keys(tqbsSheets()).length, 4);
});
test('offline preload denies sockets DNS UDP and fetch without contacting network', () => {
  const preload = fileURLToPath(new URL('../scripts/reconstruction-network.cjs', import.meta.url));
  const code = `const assert=require('node:assert/strict'); for(const call of [()=>require('net').connect(443,'example.invalid'),()=>require('tls').connect(443,'example.invalid'),()=>require('dns').lookup('example.invalid',()=>{}),()=>require('dgram').createSocket('udp4'),()=>require('https').get('https://example.invalid')]) assert.throws(call,/OFFLINE_EGRESS_DENIED/); fetch('https://example.invalid').then(()=>process.exit(2),e=>assert.match(e.message,/OFFLINE_EGRESS_DENIED/));`;
  const env = {};
  for (const key of ['SystemRoot', 'WINDIR', 'PATH', 'TEMP', 'TMP']) if (process.env[key]) env[key] = process.env[key];
  const result = spawnSync(process.execPath, ['--require', preload, '-e', code], { env, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
});
