import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ui = readFileSync(new URL('../src/components/student/mapadventure/MapAdventure.jsx', import.meta.url), 'utf8');
const recovery = readFileSync(new URL('../src/components/student/mapadventure/RecoverySettings.jsx', import.meta.url), 'utf8');

test('settings button and dialog remain available without a loaded map', () => {
  const headerButton = ui.slice(ui.indexOf('aria-label="Pengaturan"'), ui.indexOf('<Settings size='));
  assert.doesNotMatch(headerButton, /disabled=/);
  assert.match(headerButton, /game.closeFeedback\(\)/);
  assert.match(ui, /\{settingsOpen && \(/);
  assert.doesNotMatch(ui, /\{state && settingsOpen &&/);
  assert.match(ui, /!state \? <RecoverySettings game=\{game\}/);
});

test('error notification offers direct settings recovery despite modal backdrop', () => {
  assert.match(ui, /game.error && onSettings/);
  assert.match(ui, /onClick=\{onSettings\}/);
  assert.match(ui, /Buka pengaturan/);
  assert.match(ui, /<Feedback game=\{game\} onSettings=\{\(\) => \{ game.closeFeedback\(\); setSettingsOpen\(true\); \}\}/);
});

test('recovery uses profile-scoped catalog and the existing authenticated settings action', () => {
  assert.match(recovery, /supabase.rpc\("get_student_subjects"\)/);
  assert.match(recovery, /game.run\("settings", \{ settings: \{ SUBJECT: event.target.value \} \}\)/);
  assert.match(recovery, /disabled=\{loading \|\| game.busy \|\| !subjects.length\}/);
  assert.match(recovery, /Muat ulang mata pelajaran/);
  assert.doesNotMatch(recovery, /setState|localStorage|Matematika/);
});

test('recovery discards late catalog results on unmount or account change', () => {
  assert.match(recovery, /if \(!active\) return/);
  assert.match(recovery, /current.data\?\.session\?\.user\?\.id !== owner/);
  assert.match(recovery, /event === "SIGNED_OUT"/);
  assert.match(recovery, /setSubjects\(\[\]\)/);
  assert.match(recovery, /active = false; listener.subscription.unsubscribe\(\)/);
});
