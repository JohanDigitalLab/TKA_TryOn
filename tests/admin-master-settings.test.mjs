import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadAdminAccess, watchAdminAccess, latestRequest } from '../src/lib/admin/access.mjs';
import { ADMIN_MENU, adminMenu, navigationAllowed } from '../src/lib/admin/navigation.mjs';
import { MASTER_COLUMNS, masterListRequest, normalizeMasterList } from '../src/lib/admin/master-data.mjs';
import { normalizeSettingsSnapshot, normalizeSettingsHistory, settingsSaveRequest, createSettingsClient } from '../src/lib/admin/settings-contract.mjs';

function mock({ role = false, active = true, verified = true, permissions = [], roleError = false } = {}) {
  return {
    from(table) {
      const q = { select() { return q; }, eq() { return q; }, async maybeSingle() {
        return table === 'profiles' ? { data: { id: 'actor', account_type: 'STUDENT', account_status: active ? 'active' : 'inactive', is_verified: verified } } : { data: role ? { role: 'super_admin' } : null, error: roleError ? Error('lookup') : null };
      } }; return q;
    },
    async rpc(name, args) {
      if (name === 'school_portal_context') return { data: { can_review_applications: permissions.includes('school_onboarding.review') } };
      return { data: permissions.includes(args.p_permission_code) };
    },
  };
}
test('permission matrix: student type is not authority; actions remain independent', async () => {
  for (const permissions of [[], ['bank_soal.view'], ['bank_soal.import'], ['school_onboarding.review'], ['bank_soal.view', 'bank_soal.import']]) {
    const access = await loadAdminAccess(mock({ permissions }), 'actor');
    const menu = adminMenu(access);
    assert.equal(menu.some(m => m.href === '/admin/questions'), permissions.includes('bank_soal.view'));
    assert.equal(menu.some(m => m.href === '/admin/import'), permissions.includes('bank_soal.import'));
    assert.equal(menu.some(m => m.href === '/admin/schools'), permissions.includes('school_onboarding.review'));
    assert.equal(menu.some(m => m.href === '/admin/settings'), false);
    assert.equal(menu.some(m => m.href.startsWith('/admin/master')), false);
  }
  for (const opts of [{ active: false, role: true }, { verified: false, role: true }, { role: true, roleError: true }]) assert.equal((await loadAdminAccess(mock(opts), 'actor')).superadmin, false);
  const superadmin = await loadAdminAccess(mock({ role: true }), 'actor');
  assert.equal(superadmin.superadmin, true);
  assert.equal(adminMenu(superadmin).filter(m => m.href.startsWith('/admin/master/')).length, 6);
  assert.equal((await loadAdminAccess(mock(), null)).superadmin, false);
});
test('navigation keeps distinct master schools, reviewer, subscriptions and operator route', () => {
  const hrefs = ADMIN_MENU.map(x => x.href);
  for (const route of ['/admin/master/schools', '/admin/schools', '/admin/subscriptions', '/admin#operators', '/admin/questions', '/admin/import', '/admin/settings']) assert.ok(hrefs.includes(route));
  assert.equal(new Set(hrefs).size, hrefs.length);
  assert.equal(navigationAllowed({ saving: true }, () => true), false);
  assert.equal(navigationAllowed({ dirty: true }, () => false), false);
  assert.equal(navigationAllowed({ dirty: true }, () => true), true);
});
test('master request and response normalization for all six tables', () => {
  for (const table of Object.keys(MASTER_COLUMNS)) {
    const args = masterListRequest(table, '  cari  ', 25);
    assert.deepEqual(args, { p_table: table, p_search: 'cari', p_limit: 25, p_offset: 25 });
    const result = normalizeMasterList(table, { rows: [{ id: 'id', name: 'Valid', secret: 'never' }], total: 30, limit: 25, offset: 25 }, args);
    assert.equal(result.rows[0].secret, undefined);
    for (const data of [{}, { rows: [], total: '30', limit: 25, offset: 25 }, { rows: [{ id: 'x' }, { id: 'x' }], total: 30, limit: 25, offset: 25 }]) assert.throws(() => normalizeMasterList(table, data, args));
  }
  for (const args of [['settings'], ['__proto__'], ['profiles', 'x'.repeat(151)], ['profiles', '', -1], ['profiles', '', 1.5]]) assert.throws(() => masterListRequest(...args));
});
test('settings request uses exact owner signature, normalization and revision', () => {
  const args = settingsSaveRequest({ revision: 2, values: { WA_MSG_SISWA: 'Halo' } }, { WA_NUMBER: '081234567890', AUTO_CALC_COMPETENCY: 'TRUE', WA_MSG_SISWA: ' Halo ' }, '  Alasan valid  ');
  assert.deepEqual(args, { p_revision: 2, p_changes: { WA_NUMBER: '6281234567890', AUTO_CALC_COMPETENCY: '1' }, p_reason: 'Alasan valid' });
  for (const [draft, reason] of [[{ SECRET: 'x' }, 'Valid reason'], [{ WA_NUMBER: 'bad' }, 'Valid reason'], [{ WA_MSG_SISWA: 'Halo' }, 'Valid reason'], [{ WA_MSG_SISWA: 'new' }, 'no']]) assert.throws(() => settingsSaveRequest({ revision: 0, values: { WA_MSG_SISWA: 'Halo' } }, draft, reason));
});
test('settings view models only retain proven nonsecret owner keys', () => {
  assert.deepEqual(normalizeSettingsSnapshot({ revision: 0, values: { WA_NUMBER: '', SECRET: 'never' }, token: 'never' }), { revision: 0, values: { WA_NUMBER: '' } });
  for (const data of [{ revision: -1, values: {} }, { revision: 1, values: [] }, { revision: 1, values: { WA_NUMBER: {} } }]) assert.throws(() => normalizeSettingsSnapshot(data));
  const row = { revision: 2, actor_id: 'actor', reason: 'Valid', created_at: '2026-12-04', changes: { WA_NUMBER: { before: null, after: '' }, SECRET: { before: '', after: 'never' } } };
  assert.deepEqual(Object.keys(normalizeSettingsHistory([row])[0].changes), ['WA_NUMBER']);
  assert.throws(() => normalizeSettingsHistory([row, row]));
  assert.throws(() => normalizeSettingsHistory([row], 2));
});
test('ambiguous save and stale revision are never retried without explicit reload', async () => {
  const calls = [];
  const api = createSettingsClient({ async rpc(name, args) { calls.push({ name, args }); if (name.endsWith('_save')) return { error: { code: '40001' } }; return { data: { revision: 3, values: {} } }; } });
  const snapshot = await api.load();
  await assert.rejects(api.save(snapshot, { WA_NUMBER: '' }, 'Valid reason'));
  await assert.rejects(api.save(snapshot, { WA_NUMBER: '' }, 'Valid reason'));
  assert.equal(calls.filter(c => c.name.endsWith('_save')).length, 1);
  await api.load();
  await assert.rejects(api.save(snapshot, { WA_NUMBER: '' }, 'Valid reason'));
  assert.equal(calls.filter(c => c.name.endsWith('_save')).length, 2);
});
test('save double click rejected; history failure does not replay successful mutation', async () => {
  let resolveSave, saves = 0;
  const api = createSettingsClient({ async rpc(name) {
    if (name.endsWith('_history')) return { error: Error('history unavailable') };
    if (name.endsWith('_save')) { saves++; return new Promise(resolve => { resolveSave = resolve; }); }
    return { data: { revision: 0, values: {} } };
  } });
  const snapshot = await api.load();
  const pending = api.save(snapshot, { WA_NUMBER: '' }, 'Valid reason');
  await assert.rejects(api.save(snapshot, { WA_NUMBER: '' }, 'Valid reason'));
  resolveSave({ data: { revision: 1, values: { WA_NUMBER: '' } } });
  assert.equal((await pending).revision, 1);
  await assert.rejects(api.history());
  assert.equal(saves, 1);
});
test('latest request invalidation rejects search/page/unmount stale completions', () => {
  const gate = latestRequest(); const a = gate.begin(); const b = gate.begin();
  assert.equal(gate.valid(a), false); assert.equal(gate.valid(b), true);
  gate.invalidate(); assert.equal(gate.valid(b), false);
});
test('auth race: late initial session and old role lookup never restore prior identity', async () => {
  let authCallback, initialResolve, oldResolve; const states = [];
  const client = mock({ role: true });
  const from = client.from;
  client.from = table => {
    if (table === 'user_global_roles') { const q = { select() { return q; }, eq() { return q; }, maybeSingle() { return new Promise(resolve => { oldResolve = resolve; }); } }; return q; }
    return from(table);
  };
  client.auth = { getSession: () => new Promise(resolve => { initialResolve = resolve; }), onAuthStateChange(fn) { authCallback = fn; return { data: { subscription: { unsubscribe() {} } } }; } };
  const stop = watchAdminAccess(client, value => states.push(value));
  authCallback('SIGNED_IN', { user: { id: 'actor' } });
  authCallback('SIGNED_OUT', null);
  initialResolve({ data: { session: { user: { id: 'actor' } } } });
  oldResolve({ data: { role: 'super_admin' } });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(states.at(-1).superadmin, false);
  assert.equal(states.at(-1).userId, undefined);
  const count = states.length; stop(); await new Promise(resolve => setImmediate(resolve)); assert.equal(states.length, count);
});
test('integration boundaries: no generic master writes, secrets import or reviewer replacement', async () => {
  const workspace = await readFile(new URL('../src/components/admin/master-data-workspace.js', import.meta.url), 'utf8');
  assert.doesNotMatch(workspace, /admin_master_save|admin_master_delete|\.from\(/);
  assert.match(workspace, /admin_master_list/);
  const settings = await readFile(new URL('../src/app/admin/settings/page.js', import.meta.url), 'utf8');
  assert.doesNotMatch(settings, /process\.env|lib\/server|\.from\(/);
  for (const route of ['education-levels', 'school-types', 'schools', 'subjects', 'topics', 'users']) assert.match(await readFile(new URL(`../src/app/admin/master/${route}/page.js`, import.meta.url), 'utf8'), /MasterDataWorkspace/);
});
