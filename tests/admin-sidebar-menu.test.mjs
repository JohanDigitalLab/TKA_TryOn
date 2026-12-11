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
    { icon: '⚡', label: 'Stress Test', href: '/admin/stresstest' },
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

test('mode responsive menampilkan aside bersama dan tidak lagi memuat nav layar kecil lama', () => {
  const adminPage = read('app/admin/page.js');
  assert.doesNotMatch(adminPage, /Navigasi admin layar kecil/);
  assert.doesNotMatch(adminPage, /Portal sekolah/);
  assert.match(sidebar, /aria-controls="admin-navigation-aside"/);
  assert.match(sidebar, /aria-expanded=\{mobileOpen\}/);
  assert.match(sidebar, /<aside[\s\S]*?id="admin-navigation-aside"/);
  assert.match(sidebar, /aria-label="Tutup menu navigasi admin"/);
  assert.match(sidebar, /event\.key === "Escape"/);
  assert.match(sidebar, /router\.push\("\/admin"\)/);
  assert.match(adminPage, /sessionStorage\.getItem\("tka-admin-active-menu"\)/);
});

test('header avatar dropdown, hapus Area Kerja, gate Manajemen untuk super_admin, dan penyesuaian Manajemen Admin', () => {
  const workspace = read('components/admin/admin-workspace.js');
  const adminPage = read('app/admin/page.js');
  const avatarMenu = read('components/admin/admin-avatar-menu.js');

  assert.match(workspace, /<AdminAvatarMenu \/>/);
  assert.match(adminPage, /<AdminAvatarMenu \/>/);
  assert.match(avatarMenu, /useTheme/);
  assert.match(avatarMenu, /Mode Terang/);
  assert.match(avatarMenu, /Mode Gelap/);
  assert.match(avatarMenu, /supabase\.auth\.signOut\(\)/);
  assert.match(avatarMenu, /\{displayName\}/);

  assert.doesNotMatch(sidebar, /AREA KERJA/);
  assert.match(sidebar, /from\("user_global_roles"\)/);
  assert.match(sidebar, /eq\("role", "super_admin"\)/);

  const fnBody = sidebar.match(/export function getVisibleAdminMenu\(isSuperAdmin\) \{[\s\S]*?\n\}/)[0];
  const getVisibleAdminMenu = vm.runInNewContext(`(${fnBody.replace('export ', '')})`, { ADMIN_MENU: menu });
  const operatorLabels = getVisibleAdminMenu(false).map((item) => item.label);
  const superAdminLabels = getVisibleAdminMenu(true).map((item) => item.label);
  assert.equal(operatorLabels.includes('Manajemen Admin'), false);
  assert.equal(operatorLabels.includes('Pengaturan'), false);
  assert.equal(superAdminLabels.includes('Manajemen Admin'), true);
  assert.equal(superAdminLabels.includes('Pengaturan'), true);

  assert.match(adminPage, /Akun Admin/);
  assert.doesNotMatch(adminPage, /Akun Terdaftar/);
  assert.match(adminPage, /p_search: "ADMIN"/);
  for (const removed of [
    'Onboarding Sekolah',
    'Manajemen Profil Akademik',
    'Melihat Bank Soal',
    'Untuk alur impor sampai terbit',
  ]) {
    assert.equal(adminPage.includes(removed), false, removed);
  }
  // Permission tetap digunakan; yang dihapus hanya label lama pada UI.
  assert.match(adminPage, /code:\s*"bank_soal\.view",\s*label:\s*"Lihat Bank Soal"/);
});

test('header tanpa tombol Dashboard, breadcrumb DASHBOARD + elipsis layar kecil, dan deskripsi import bank soal', () => {
  const workspace = read('components/admin/admin-workspace.js');
  const adminPage = read('app/admin/page.js');
  const importPage = read('app/admin/bank/import/page.js');
  const masterPage = read('components/admin/master-data-workspace.js');

  assert.doesNotMatch(workspace, /← Dashboard/);
  assert.match(workspace, /export function AdminBreadcrumb/);
  assert.match(workspace, /parts\[0\]\} \/ \.\.\. \/ \$\{parts\[parts\.length - 1\]\}/);
  assert.match(adminPage, /DASHBOARD \//);
  assert.match(importPage, /DASHBOARD \/ KONTEN AKADEMIK \/ IMPORT BANK SOAL/);
  assert.match(masterPage, /DASHBOARD \/ MASTER DATA \//);
  assert.match(importPage, /Import bank soal dari daftar di XLSX file\. Untuk format XLSX file yang bisa diterima, gunakan tombol Export di halaman Bank Soal\./);
});
