// Baseline master navigation + preserved owner destinations; no invented modules.
export const ADMIN_MENU = [
  { label: 'Dashboard', href: '/admin', public: true },
  { label: 'Bank Soal', href: '/admin/questions', permission: 'bank_soal.view' },
  { label: 'Import Center', href: '/admin/import', permission: 'bank_soal.import' },
  { label: 'Review sekolah', href: '/admin/schools', permission: 'school_onboarding.review' },
  { label: 'Langganan', href: '/admin/subscriptions', superadmin: true },
  { label: 'Manajemen Admin', href: '/admin#operators', superadmin: true },
  ...[
    ['Pengguna', 'users'], ['Mata Pelajaran', 'subjects'], ['Tema dan Topik', 'topics'],
    ['Master sekolah', 'schools'], ['Tipe Sekolah', 'school-types'], ['Jenjang Pendidikan', 'education-levels'],
  ].map(([label, path]) => ({ label, href: `/admin/master/${path}`, superadmin: true })),
  { label: 'Pengaturan', href: '/admin/settings', superadmin: true },
];
export function adminMenu(access) {
  return ADMIN_MENU.filter(item => item.public || (access.ready && (item.superadmin ? access.superadmin === true : access.permissions?.includes(item.permission))));
}
export function navigationAllowed({ dirty = false, saving = false } = {}, confirmLeave = () => false) {
  return !saving && (!dirty || confirmLeave());
}
