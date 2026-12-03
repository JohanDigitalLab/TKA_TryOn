import test from 'node:test';
import assert from 'node:assert/strict';
import { createMapadventureSessionRevoke, SESSION_COOKIE } from '../src/lib/server/mapadventure.js';
import { createMapadventureClient } from '../src/lib/student/mapadventure-client.js';

const origin = 'https://fixture.invalid';
test('bridge revocation clears only its HttpOnly cookie and rejects foreign/missing origins', async () => {
  const calls = [];
  const revoke = createMapadventureSessionRevoke({ cookies: async () => ({ set: (...args) => calls.push(args) }), production: true });
  for (const headers of [{}, { origin: 'https://evil.invalid' }, { origin, 'sec-fetch-site': 'cross-site' }]) {
    assert.equal((await revoke(new Request(origin + '/api/mapadventure/session', { method: 'DELETE', headers }))).status, 403);
  }
  assert.equal(calls.length, 0);
  const response = await revoke(new Request(origin + '/api/mapadventure/session', { method: 'DELETE', headers: { origin, 'sec-fetch-site': 'same-origin' } }));
  assert.equal(response.status, 204);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.deepEqual(calls, [[SESSION_COOKIE, '', { httpOnly: true, secure: true, sameSite: 'strict', path: '/', maxAge: 0 }]]);
});

test('new same-user session objects rotate Bearer on explicit gameplay without changing identity', async () => {
  let token = 'first';
  const bridges = [], actions = [];
  const request = createMapadventureClient({
    getSession: async () => ({ data: { session: { user: { id: 'student' }, access_token: token } } }),
    fetcher: async (url, options) => { bridges.push(options.headers.Authorization); return { ok: true, json: async () => ({ userId: 'student' }) }; },
    actions: Object.fromEntries(['bootstrap', 'settings', 'material', 'read_complete'].map(action => [action, async payload => {
      actions.push([action, payload]); return { ok: true, userId: 'student', data: { session: null } };
    }])),
    onIdentityChange: () => assert.fail('same identity must not invalidate'),
  });
  await request('bootstrap'); token = 'refreshed';
  await request('settings', { settings: { SHOW_TIPS: '0' } });
  await request('material', { nodeId: 'node' });
  await request('read_complete', { nodeId: 'node', readToken: 'proof' });
  assert.deepEqual(bridges, ['Bearer first', 'Bearer refreshed', 'Bearer refreshed', 'Bearer refreshed']);
  assert.deepEqual(actions.map(([action]) => action), ['bootstrap', 'settings', 'material', 'read_complete']);
});
