import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { assignmentEditor, canEditAssignment } from '../src/lib/school/assignment-editor.mjs';
const require = createRequire(import.meta.url);
const swc = require('next/dist/build/swc');
await swc.loadBindings();
const { code } = await swc.transform(readFileSync(new URL('../src/app/school/assignments/page.js', import.meta.url), 'utf8'), {
  filename: 'page.js', jsc: { parser: { syntax: 'ecmascript', jsx: true }, transform: { react: { runtime: 'classic' } } }, module: { type: 'commonjs' },
});
test('prerender halaman tidak membaca waktu saat render', () => {
  const h = harness(workspace());
  const original = Date.now;
  Date.now = () => { throw new Error('clock read during prerender'); };
  try { assert.doesNotThrow(() => h.render()); }
  finally { Date.now = original; }
});

test('submit memeriksa deadline terbaru meskipun state waktu belum diperbarui', async () => {
  const h = await ready();
  await h.button(h.render(), 'Detail').props.onClick();
  const tree = h.render();
  assert.equal(h.nodes(tree).find(n => n.type === 'fieldset').props.disabled, false);
  const original = Date.now;
  Date.now = () => Date.parse('2099-01-01T05:00:00Z');
  try {
    h.nodes(tree).find(n => n.type === 'form').props.onSubmit({ preventDefault() {} });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(h.calls.some(c => /update|create/.test(c.name)), false);
    assert.ok(h.nodes(h.render()).some(n => n.props.role === 'alert'));
    h.effects[2]()?.();
    assert.equal(h.nodes(h.render()).find(n => n.type === 'fieldset').props.disabled, true);
  } finally { Date.now = original; }
});
for (const status of ['DRAFT', 'ACTIVE', 'EXPIRED', 'ARCHIVED']) test(`Penugasan ${status}: Cari Siswa replaces title without body duplicate and respects readonly`, async () => {
  const data = workspace();
  data.assignments[0].effective_status = status;
  const initial = structuredClone(data);
  if (status === 'ARCHIVED') initial.assignments[0].effective_status = 'EXPIRED';
  const h = await ready(initial);
  h.reply(async () => structuredClone(data));
  await h.button(h.render(), 'Penugasan').props.onClick();
  const tree = h.render();
  const panel = h.nodes(tree).find(n => n.type === 'Panel' && n.props.title === 'Penugasan: Header asli');
  const editable = ['DRAFT', 'ACTIVE'].includes(status);
  assert.equal(panel.props.titleAction.type, 'button');
  assert.equal(panel.props.titleAction.children.join(''), 'Cari Siswa');
  assert.equal(panel.props.titleAction.props.disabled, !editable);
  assert.equal(h.nodes(panel.children).some(n => n.type === 'button' && n.children.join('') === 'Cari Siswa'), false);
  assert.equal(h.nodes(tree).filter(n => n.type === 'button' && n.children.join('') === 'Cari Siswa').length, 1);
  panel.props.titleAction.props.onClick();
  const dialog = h.nodes(h.render()).find(n => n.props.onAdd && n.props.onClose && n.props.students);
  assert.equal(Boolean(dialog), editable);
  if (editable) {
    assert.deepEqual(dialog.props.students, data.students);
    dialog.props.onClose();
    assert.equal(h.nodes(h.render()).some(n => n.props.onAdd && n.props.students), false);
  }
  assert.ok(h.nodes(panel).some(n => n.type === 'table'));
  assert.ok(h.button(panel, 'Tutup'));
});

function assertDestructive(button) {
  for (const token of ['border-red-700', 'bg-red-600', 'text-white', 'enabled:hover:bg-red-700', 'focus-visible:outline-2', 'focus-visible:outline-offset-2', 'focus-visible:outline-red-600', 'disabled:opacity-40'])
    assert.ok(button.props.className.split(' ').includes(token), token);
}

for (const status of ['DRAFT', 'ACTIVE']) test(`Hapus penerima ${status}: batal tanpa RPC, setuju sekali, busy tetap terkunci`, async t => {
  const data = workspace(); data.assignments[0].effective_status = status;
  data.students = [{ id: 's1', full_name: 'Siswa Satu', assigned: true }, { id: 's2', full_name: 'Siswa Dua', assigned: true }];
  const h = await ready(data);
  await h.button(h.render(), 'Penugasan').props.onClick();
  const button = h.button(h.render(), 'Hapus'); assertDestructive(button);
  const prompts = []; let accepted = false;
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { confirm: message => { prompts.push(message); return accepted; } } });
  t.after(() => { if (previous) Object.defineProperty(globalThis, 'window', previous); else delete globalThis.window; });
  const before = h.calls.length;
  await button.props.onClick();
  assert.equal(h.calls.length, before);
  assert.equal(h.nodes(h.render()).filter(n => n.type === 'button' && n.children.join('') === 'Hapus').length, 2);
  accepted = true;
  let resolve;
  h.reply(name => name === 'school_assignments_mutate' ? new Promise(r => { resolve = r; }) : structuredClone(data));
  const pending = button.props.onClick();
  const busyButton = h.button(h.render(), 'Hapus');
  assert.equal(busyButton.props.disabled, true);
  await busyButton.props.onClick(); await button.props.onClick();
  assert.equal(prompts.length, 2);
  assert.match(prompts[0], /Siswa Satu/);
  const writes = h.calls.filter(c => c.name === 'school_assignments_mutate');
  assert.equal(writes.length, 1);
  assert.equal(writes[0].args.p_action, 'REMOVE');
  assert.equal(writes[0].args.p_user_id, 's1');
  resolve(); await pending;
  assert.equal(h.button(h.render(), 'Hapus').props.disabled, false);
});

for (const status of ['EXPIRED', 'ARCHIVED']) test(`Hapus penerima tidak tersedia pada ${status}`, async () => {
  const data = workspace(); data.assignments[0].effective_status = status;
  data.students = [{ id: 's1', full_name: 'Siswa Satu', assigned: true }];
  const initial = structuredClone(data);
  if (status === 'ARCHIVED') initial.assignments[0].effective_status = 'EXPIRED';
  const h = await ready(initial); h.reply(async () => structuredClone(data));
  await h.button(h.render(), 'Penugasan').props.onClick();
  assert.equal(h.button(h.render(), 'Hapus'), undefined);
});

test('RANDOM/SET: konfirmasi batal/setuju, gaya merah, readonly dan Tambah tetap netral', async t => {
  const { code: tableCode } = await swc.transform(readFileSync(new URL('../src/components/school/assignment-tables.js', import.meta.url), 'utf8'), {
    filename: 'assignment-tables.js', jsc: { parser: { syntax: 'ecmascript', jsx: true }, transform: { react: { runtime: 'classic' } } }, module: { type: 'commonjs' },
  });
  const React = { createElement: (type, props, ...children) => ({ type, props: props || {}, children }) };
  const compiled = { exports: {} };
  new Function('require', 'module', 'exports', 'React', tableCode)(() => ({ inputClass: '' }), compiled, compiled.exports, React);
  const { RandomTable, QuestionsTable } = compiled.exports;
  const h = harness(workspace());
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const prompts = []; let accepted = false;
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { confirm: message => { prompts.push(message); return accepted; } } });
  t.after(() => { if (previous) Object.defineProperty(globalThis, 'window', previous); else delete globalThis.window; });
  const rows = [{ id: 'q1', question_code: 'Q001', theme: 'Tema', topic: 'Topik', no_of_questions: 1 }, { id: 'q2', question_code: 'Q002', no_of_questions: 2 }];
  const changes = []; const actions = [];
  const random = h.button(RandomTable({ rows, limit: 5, onChange: value => changes.push(value) }), 'Hapus');
  const question = h.button(QuestionsTable({ rows, actionLabel: 'Hapus', onAction: q => actions.push(q) }), 'Hapus');
  for (const button of [random, question]) { assertDestructive(button); button.props.onClick(); }
  assert.deepEqual(changes, []); assert.deepEqual(actions, []);
  accepted = true; random.props.onClick(); question.props.onClick();
  assert.deepEqual(changes, [[rows[1]]]); assert.deepEqual(actions, [rows[0]]);
  assert.match(prompts[0], /baris 1/); assert.match(prompts[1], /Q001/);
  assert.equal(h.button(RandomTable({ rows, limit: 5 }), 'Hapus'), undefined);
  assert.equal(h.button(QuestionsTable({ rows, actionLabel: 'Hapus' }), 'Hapus'), undefined);
  const disabled = h.button(QuestionsTable({ rows, actionLabel: 'Hapus', onAction: q => actions.push(q), disabled: () => true }), 'Hapus');
  const count = prompts.length; disabled.props.onClick();
  assert.equal(disabled.props.disabled, true); assert.equal(prompts.length, count); assert.equal(actions.length, 1);
  const add = h.button(QuestionsTable({ rows, actionLabel: 'Tambah', onAction: q => actions.push(q) }), 'Tambah');
  assert.doesNotMatch(add.props.className, /red-/); add.props.onClick();
  assert.equal(prompts.length, count); assert.equal(actions.length, 2);
  assert.equal(random.props.className, question.props.className);
});

// Execute the real page's handlers with a deterministic hook renderer and mocked RPC.
function harness(initial) {
  const state = []; const effects = []; let cursor = 0; const calls = [];
  const hooks = {
    useState(value) { const i = cursor++; if (!(i in state)) state[i] = value; return [state[i], value => { state[i] = typeof value === 'function' ? value(state[i]) : value; }]; },
    useRef(value) { const i = cursor++; return state[i] ??= { current: value }; },
    useEffect(fn, deps) { const i = cursor++; if (!(i in state) || deps.some((value, index) => !Object.is(value, state[i][index]))) { state[i] = deps; effects.push(fn); } },
  };
  let reply = async () => structuredClone(initial);
  const rpc = async (name, args) => { calls.push({ name, args }); return reply(name, args); };
  const compiled = { exports: {} };
  const React = { createElement: (type, props, ...children) => ({ type, props: props || {}, children }), Fragment: 'fragment' };
  const mockRequire = name => name === 'react' ? hooks : name === 'next/navigation' ? { useRouter: () => ({}) } : name.endsWith('assignment-editor.mjs') ? { assignmentEditor, canEditAssignment } : name.endsWith('/portal') ? { Field: 'Field', Panel: 'Panel', rpc } : name.endsWith('assignment-tables') ? { RandomTable: 'RandomTable', QuestionsTable: 'QuestionsTable' } : { default: 'stub', supabase: {} };
  new Function('require', 'module', 'exports', 'React', code)(mockRequire, compiled, compiled.exports, React);
  const render = () => { cursor = 0; return compiled.exports.default(); };
  function nodes(tree) { if (!tree || typeof tree !== 'object') return []; if (Array.isArray(tree)) return tree.flatMap(nodes); return [tree, ...tree.children.flatMap(nodes), ...['actions', 'titleAction', 'captionAction'].flatMap(key => nodes(tree.props[key]))]; }
  return { calls, render, nodes, effects, reply: fn => { reply = fn; }, button: (tree, label) => nodes(tree).find(n => n.type === 'button' && n.children.flat(Infinity).join('').trim() === label) };
}
const workspace = () => ({ assignments: [{ assignment_id: 'a', title: 'Header asli', subject: 'M', question_count: 5, due_at: '2099-01-01T12:00:00', type: 'RANDOM', effective_status: 'DRAFT', updated_at: 'token' }], subjects: [{ code: 'M', name: 'Math' }], topics: [{ theme: 'Tema', topic: 'Topik' }], config: [{ theme: 'Tema', topic: 'Topik', no_of_questions: 3 }], selected_questions: [], students: [] });
async function ready(data = workspace()) { const h = harness(data); h.render(); h.effects.forEach((fn, index) => { const cleanup = fn(); if (index === 2) cleanup?.(); }); await new Promise(resolve => setImmediate(resolve)); return h; }
test('real page Detail hydrates shared form, retains edits on subject load, submits update token', async () => {
  const h = await ready();
  await h.button(h.render(), 'Detail').props.onClick();
  let tree = h.render();
  const field = name => h.nodes(tree).find(n => n.type === 'Field' && n.props.name === name);
  assert.equal(field('title').props.value, 'Header asli');
  assert.deepEqual(h.nodes(tree).find(n => n.type === 'RandomTable').props.rows, workspace().config);
  field('title').props.onChange({ target: { value: 'Header diedit' } });
  await field('subject').props.onChange({ target: { value: 'N' } });
  assert.equal(h.calls.at(-1).args.p_assignment_id, 'a');
  tree = h.render(); assert.equal(field('title').props.value, 'Header diedit');
  await field('subject').props.onChange({ target: { value: 'M' } });
  tree = h.render();
  h.nodes(tree).find(n => n.type === 'form').props.onSubmit({ preventDefault() {} });
  await new Promise(resolve => setImmediate(resolve));
  const update = h.calls.find(c => c.name === 'school_assignments_update');
  assert.equal(update.args.p_expected_updated_at, 'token');
  assert.equal(update.args.p_payload.title, 'Header diedit');
  assert.deepEqual(update.args.p_payload.config, workspace().config);
});
test('real page cancel makes no write and closes editor; non-DRAFT Detail is readonly', async () => {
  const h = await ready(); await h.button(h.render(), 'Detail').props.onClick();
  h.button(h.render(), 'Batal').props.onClick(); await new Promise(resolve => setImmediate(resolve));
  assert.equal(h.nodes(h.render()).some(n => n.type === 'form'), false);
  assert.equal(h.calls.some(c => /update|create/.test(c.name)), false);
  const data = workspace(); data.assignments[0].effective_status = 'ACTIVE';
  const readonly = await ready(data); await readonly.button(readonly.render(), 'Detail').props.onClick();
  const tree = readonly.render();
  assert.equal(readonly.nodes(tree).some(n => n.type === 'form'), true);
  assert.equal(readonly.nodes(tree).find(n => n.type === 'Field' && n.props.name === 'title').props.value, 'Header asli');
  assert.equal(readonly.nodes(tree).find(n => n.type === 'fieldset').props.disabled, true);
  readonly.nodes(tree).find(n => n.type === 'form').props.onSubmit({ preventDefault() {} });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(readonly.calls.some(c => /update|create/.test(c.name)), false);
  assert.ok(readonly.button(tree, 'Tutup'));
});

for (const status of ['DRAFT', 'ACTIVE', 'EXPIRED']) for (const type of ['RANDOM', 'SET']) test(`Detail ${status} ${type}: shared form, lock, scroll and focus`, async () => {
  const data = workspace();
  Object.assign(data.assignments[0], { status, effective_status: status, type });
  data.selected_questions = [{ id: 'q1', question_version_id: 'v1', question_text: 'Snapshot' }];
  const h = await ready(data);
  await h.button(h.render(), 'Detail').props.onClick();
  const tree = h.render();
  const nodes = h.nodes(tree);
  assert.equal(nodes.filter(n => n.type === 'form').length, 1);
  assert.equal(nodes.find(n => n.type === 'fieldset').props.disabled, status !== 'DRAFT');
  assert.equal(nodes.find(n => n.type === 'Field' && n.props.name === 'due_at').props.value, data.assignments[0].due_at);
  const detail = nodes.find(n => n.type === (type === 'SET' ? 'QuestionsTable' : 'RandomTable'));
  assert.deepEqual(detail.props.rows, type === 'SET' ? data.selected_questions : data.config);
  assert.equal(Boolean(detail.props.captionAction), status === 'DRAFT');
  if (status !== 'DRAFT') assert.equal(detail.props.onAction || detail.props.onChange, undefined);
  if (status !== 'DRAFT') assert.ok(nodes.some(n => n.props.role === 'status' && n.children.flat(Infinity).join('').includes('Hanya tugas DRAFT')));
  const events = [];
  nodes.find(n => n.props['aria-label'] === 'Editor tugas').props.ref.current = {
    scrollIntoView: options => events.push(['scroll', options]),
    focus: options => events.push(['focus', options]),
  };
  h.effects.at(-1)();
  assert.deepEqual(events, [['scroll', { behavior: 'smooth', block: 'start' }], ['focus', { preventScroll: true }]]);
  if (status !== 'DRAFT') {
    nodes.find(n => n.type === 'form').props.onSubmit({ preventDefault() {} });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(h.calls.some(c => /update|create/.test(c.name)), false);
  }
});

test('switching Detail replaces previous shared form data', async () => {
  const data = workspace();
  data.assignments.push({ ...data.assignments[0], assignment_id: 'b', title: 'Tugas kedua', effective_status: 'ACTIVE', type: 'SET' });
  const h = await ready(data);
  await h.button(h.render(), 'Detail').props.onClick();
  const buttons = h.nodes(h.render()).filter(n => n.type === 'button' && n.children.join('') === 'Detail');
  await buttons[1].props.onClick();
  const nodes = h.nodes(h.render());
  assert.equal(nodes.find(n => n.type === 'Field' && n.props.name === 'title').props.value, 'Tugas kedua');
  assert.equal(nodes.find(n => n.type === 'fieldset').props.disabled, true);
  assert.equal(nodes.filter(n => n.type === 'form').length, 1);
});

test('late initial effect cannot overwrite Detail workspace or edited header', async () => {
 const h = await ready(); let resolve; const pending = new Promise(r => { resolve = r; });
 h.reply(() => pending); h.effects[0]();
 h.reply(async () => workspace()); await h.button(h.render(), 'Detail').props.onClick();
 const field = h.nodes(h.render()).find(n => n.type === 'Field' && n.props.name === 'title');
 field.props.onChange({ target: { value: 'Tetap diedit' } });
 resolve({ ...workspace(), assignments: [] }); await new Promise(r => setImmediate(r));
 assert.equal(h.nodes(h.render()).find(n => n.type === 'Field' && n.props.name === 'title').props.value, 'Tetap diedit');
 assert.ok(h.button(h.render(), 'Detail'));
});

test('live list search matches title, subject and status; clear restores numbering without RPC', async () => {
 const data = workspace();
 data.assignments.push({ ...data.assignments[0], assignment_id: 'b', title: 'Latihan pecahan', subject: 'IPA', subject_name: 'Sains', effective_status: 'ACTIVE' });
 data.assignments.push({ ...data.assignments[0], assignment_id: 'c', status: 'ARCHIVED' });
 const h = await ready(data);
 const search = value => h.nodes(h.render()).find(n => n.props.id === 'assignment-search').props.onChange({ target: { value } });
 const list = () => h.nodes(h.render()).find(n => n.props['aria-labelledby'] === 'assignment-list-title');
 const rows = () => h.nodes(list()).filter(n => n.type === 'tr' && n.props.key);
 const before = h.calls.length;
 for (const query of [' PECAHAN ', 'sAiNs', 'ipa', 'active']) {
  search(query);
  assert.deepEqual(rows().map(n => n.props.key), ['b']);
  assert.equal(rows()[0].children[0].children[0], 1);
 }
 search('tidak ditemukan');
 assert.equal(rows().length, 0);
 assert.ok(h.nodes(list()).some(n => n.type === 'td' && n.children.flat(Infinity).includes('Tidak ada tugas yang cocok dengan pencarian.')));
 for (const query of ['   ', '']) {
  search(query);
  assert.deepEqual(rows().map(n => n.props.key), ['a', 'b']);
  assert.deepEqual(rows().map(n => n.children[0].children[0]), [1, 2]);
 }
 assert.equal(h.calls.length, before);
 search('pecahan');
 h.button(h.render(), 'Buat Tugas Baru').props.onClick();
 h.button(h.render(), 'Batal').props.onClick();
 await new Promise(resolve => setImmediate(resolve));
 assert.equal(h.nodes(h.render()).find(n => n.props.id === 'assignment-search').props.value, 'pecahan');
 assert.equal(rows().length, 1);
});

test('list matches actual student toolbar, headers, rows and right aligned actions', async () => {
 const h = await ready();
 const list = h.nodes(h.render()).find(n => n.props['aria-labelledby'] === 'assignment-list-title');
 const student = readFileSync(new URL('../src/app/school/page.js', import.meta.url), 'utf8');
 for (const classes of ['mb-5 flex flex-wrap items-center justify-between gap-3', 'min-w-full text-left text-sm', 'border-y border-slate-200 bg-slate-50 text-slate-500', 'divide-y divide-slate-100', 'flex justify-end gap-2']) {
  assert.ok(student.includes(classes), classes);
  const expected = classes === 'flex justify-end gap-2' ? 'flex flex-col sm:flex-row items-end justify-end gap-2 [&_button]:w-full sm:[&_button]:w-auto' : classes;
  assert.ok(h.nodes(list).some(n => n.props.className === expected), expected);
 }
 const header = h.nodes(list).find(n => n.props.className === 'mb-5 flex flex-wrap items-center justify-between gap-3');
 assert.deepEqual(header.children.map(n => n.type), ['h2', 'button', 'div']);
 assert.equal(header.children[0].props.className, 'sr-only');
 assert.equal(header.children[1], h.button(list, 'Buat Tugas Baru'));
 const toolbar = header.children[2];
 assert.equal(toolbar.props.className, 'ml-auto flex w-full min-w-0 items-center sm:w-auto');
 assert.deepEqual(toolbar.children.map(n => n.type), ['label', 'input']);
 assert.ok(toolbar.children[1].props.className.includes('w-full min-w-0 sm:w-72'));
 assert.equal(toolbar.children[0].props.htmlFor, toolbar.children[1].props.id);
 assert.equal(toolbar.children[1].props.type, 'search');
 const region = h.nodes(list).find(n => n.props.role === 'region');
 assert.equal(region.props.tabIndex, 0);
 for (const token of ['overflow-x-auto', 'rounded-2xl', 'border-slate-200', 'shadow-sm']) assert.ok(region.props.className.includes(token));
 assert.equal(h.button(list, 'Arsipkan').props.disabled, true);
});

 test('CTA utama berbeda dari navigasi dan footer tidak tampil pada readonly', async () => {
 const h = await ready();
 assert.match(h.button(h.render(), 'Buat Tugas Baru').props.className, /bg-blue-700/);
 assert.match(h.button(h.render(), 'Detail').props.className, /border-blue-200/);
 await h.button(h.render(), 'Detail').props.onClick();
 assert.match(h.button(h.render(), 'Simpan Tugas').props.className, /bg-blue-700/);
 const data = workspace(); data.assignments[0].effective_status = 'ACTIVE';
 const locked = await ready(data); await locked.button(locked.render(), 'Detail').props.onClick();
 assert.equal(locked.button(locked.render(), 'Simpan Tugas'), undefined);
 assert.ok(locked.button(locked.render(), 'Tutup'));
});
