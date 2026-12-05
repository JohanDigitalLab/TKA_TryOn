import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');
const sidebar = read('components/admin/admin-sidebar.js');
const menu = vm.runInNewContext(sidebar.match(/export const ADMIN_MENU = (\[[\s\S]*?\n\]);/)[1]);

test('Konten Akademik hanya memuat Bank Soal dan Import Bank Soal dengan tujuan berbeda', () => {
  const start = menu.findIndex((item) => item.section === 'KONTEN AKADEMIK');
  const end = menu.findIndex((item, index) => index > start && item.section);
  assert.deepEqual(Array.from(menu.slice(start, end), ({ label, href }) => ({ label, href })), [
    { label: 'Bank Soal', href: '/admin/bank/questions' },
    { label: 'Import Bank Soal', href: '/admin/bank/import' },
  ]);
  for (const label of ['Import Center', 'AI Question Factory', 'Moderasi Guru', 'Moderation Guru']) {
    assert.equal(menu.some((item) => item.label === label), false);
  }
  assert.equal(new Set(menu.map((item) => item.label)).size, menu.length);
  assert.match(sidebar, /router\.push\(item\.href\)/);
});

test('menu lain, urutan, grup, dan tujuan tetap dipertahankan', () => {
  const remaining = Array.from(menu.filter((item) => !['Bank Soal', 'Import Bank Soal'].includes(item.label)));
  assert.deepEqual(JSON.parse(JSON.stringify(remaining)), [
    { icon: '◫', label: 'Dashboard' },
    { icon: '▥', label: 'Paket Simulasi', section: 'UJIAN & EVALUASI' },
    { icon: '▣', label: 'Hasil Ujian' },
    { icon: '☰', label: 'Pengguna', section: 'MASTER DATA', href: '/admin/master/users' },
    { icon: '▦', label: 'Mata Pelajaran', href: '/admin/master/subjects' },
    { icon: '⊞', label: 'Tema dan Topik', href: '/admin/master/topics' },
    { icon: '⌂', label: 'Sekolah', href: '/admin/master/schools' },
    { icon: '◈', label: 'Tipe Sekolah', href: '/admin/master/school-types' },
    { icon: '≡', label: 'Jenjang Pendidikan', href: '/admin/master/education-levels' },
    { icon: '⚙', label: 'Settings', href: '/admin/master/settings' },
    { icon: '♙', label: 'Manajemen Admin', section: 'MANAJEMEN' },
    { icon: '⚙', label: 'Pengaturan' },
  ]);
});

test('halaman bank dan import hanya mengaktifkan menu masing-masing melalui sidebar bersama', () => {
  const workspace = read('components/admin/admin-workspace.js');
  assert.match(workspace, /<AdminSidebar active=\{active\}/);
  const expression = sidebar.match(/\$\{\s*(active[\s\S]*?)\s*\? "bg-blue-600/)[1];
  for (const [path, expected] of [
    ['app/admin/bank/questions/page.js', 'Bank Soal'],
    ['app/admin/bank/import/page.js', 'Import Bank Soal'],
  ]) {
    const page = read(path);
    const active = page.match(/<AdminWorkspace\s+active="([^"]+)"/)[1];
    assert.equal(active, expected);
    const selected = menu.filter((item) => vm.runInNewContext(expression, { active, item }));
    assert.deepEqual(Array.from(selected, (item) => item.label), [expected]);
  }
  assert.equal(vm.runInNewContext(expression, { active: 'Master: Settings', item: { label: 'Settings' } }), true);
});
