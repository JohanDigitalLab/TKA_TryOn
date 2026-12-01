import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';
import { metadataPayload } from '../src/lib/admin/question-metadata.mjs';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const exists = path => assert.ok(existsSync(new URL(`../${path}`, import.meta.url)), `Kontrak rilis hilang: ${path}`);

test('production release retains all wyogap pages, components, bridges, clients and SQL', () => {
  const games = [
    ['fightboss', 'BossFightArena.jsx', 'bossfight', 'bossfight/route.js'],
    ['mapadventure', 'MapAdventure.jsx', 'mapadventure', 'mapadventure/session/route.js'],
    ['virtualpet', 'VirtualPetRoom.jsx', 'virtualpet', 'virtualpet/session/route.js'],
  ];
  for (const [route, component, service, api] of games) {
    exists(`src/app/student/${route}/page.js`);
    exists(`src/components/student/${route}/${component}`);
    exists(`src/lib/student/${service}-client.js`);
    exists(`src/lib/server/${service}.js`);
    exists(`src/app/api/${api}`);
    exists(`docs/database/migration-${service}.sql`);
  }
  exists('src/app/actions/mapadventure.js');
  exists('src/app/actions/virtualpet.js');
  exists('docs/database/migration-gamification-foundation.sql');
  exists('docs/database/migration_generic_exam_attempt.sql');
});

test('production release retains global theme portal, official branding, profile and admin settings', () => {
  assert.match(read('src/app/layout.js'), /<ThemeProvider>\s*<ThemeToggle\s*\/>\s*\{children\}/);
  assert.match(read('src/components/theme-toggle.js'), /return createPortal\(/);
  assert.match(read('src/components/portal-header.js'), /data-theme-slot/);
  assert.match(read('src/app/layout.js'), /applicationName: "TKA TryOn"/);
  for (const path of ['src/app/student/profile/page.js', 'src/app/admin/settings/page.js', 'src/app/admin/master/subjects/page.js']) exists(path);
});

function editorFunctions() {
  const source = read('src/components/admin/questions-workspace.js');
  const start = source.indexOf('function createEditorData(');
  const end = source.indexOf('export default function QuestionsWorkspace');
  assert.ok(start > 0 && end > start);
  const context = vm.createContext({ metadataPayload });
  vm.runInContext(`${source.slice(start, end)};globalThis.editor = { createEditorData, normalizeEditorPayload };`, context);
  return context.editor;
}

test('metadata roundtrips through actual editor initialization and save payload without losing source/options', () => {
  const { createEditorData, normalizeEditorPayload } = editorFunctions();
  const version = {
    clue: ' Petunjuk ', estimate_minutes: 7, question_text: ' Pertanyaan? ', instruction: ' Baca ', explanation: ' Bahasan ',
    question_stimuli: { source_reference: ' Buku ', usage_rights: 'BERLISENSI', content_text: ' Bacaan ' },
    question_options: [{ option_code: 'B', option_text: ' Salah ', option_order: 2, is_correct: false }, { option_code: 'A', option_text: ' Benar ', option_order: 1, is_correct: true }],
  };
  const form = createEditorData({ theme: ' Tema ', topic: ' Topik ' }, version);
  const payload = normalizeEditorPayload(form, 'PG_TUNGGAL');
  assert.equal(payload.theme, ' Tema '); assert.equal(payload.topic, ' Topik ');
  assert.equal(payload.clue, ' Petunjuk '); assert.equal(payload.estimate_minutes, 7);
  assert.equal(payload.options[0].option_code, 'A'); assert.equal(payload.options[0].is_correct, true);
  assert.equal(payload.stimulus.source_reference, 'Buku'); assert.equal(payload.stimulus.usage_rights, 'BERLISENSI');
  form.estimate_minutes = '';
  assert.throws(() => normalizeEditorPayload(form, 'PG_TUNGGAL'), /Estimasi waktu wajib/);
  const source = read('src/components/admin/questions-workspace.js');
  for (const field of ['theme', 'topic', 'clue', 'estimate_minutes']) {
    assert.match(source.slice(0, source.indexOf('const PERMISSIONS')), new RegExp(`\\b${field},`));
    assert.ok(source.includes(`updateEditorField("${field}"`));
  }
  assert.match(source, /validateEstimate\(editorForm.estimate_minutes\)/);
  assert.match(source, /loadMetadataDictionary\(supabase, selectedQuestion.subject_code/);
  assert.match(source, /<select aria-label="Tema"/);
  assert.match(source, /<select aria-label="Topik"/);
  assert.match(source, /"save_question_revision",\s*\{\s*p_question_id: selectedQuestion.id,\s*p_payload: payload/);
});

test('metadata database contract stores parent and version fields while retaining revision permission checks', () => {
  const sql = read('docs/database/contracts/save-question-revision.sql');
  for (const field of ['theme', 'topic', 'clue', 'estimate_minutes']) assert.ok(sql.includes(`p_payload->>'${field}'`));
  assert.match(sql, /UPDATE public\.questions/);
  assert.match(sql, /INSERT INTO public\.question_versions/);
  assert.match(sql, /bank_soal\.edit/);
  assert.match(sql, /FOR UPDATE/);
  assert.match(sql, /PENDING_REVIEW/);
});

test('production release retains transactional TQBS draft and explicit mass publish confirmation', () => {
  exists('src/app/api/import/tqbs/route.js');
  const server = read('src/lib/server/tqbs-import.js');
  assert.match(server, /form\.get\("mode"\) \?\? "draft"/);
  assert.match(server, /TERBITKAN SEMUA/);
  assert.match(server, /supabase\.rpc\("import_tqbs_batch"/);
  assert.match(read('src/app/admin/import/page.js'), /TERBITKAN SEMUA/);
  const sql = read('docs/database/migration-tqbs-import-modes.sql');
  assert.match(sql, /review_question_version/);
  assert.match(sql, /TERBITKAN SEMUA/);
});
