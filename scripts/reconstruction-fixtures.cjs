// Synthetic offline contracts only. Never proxy unknown requests to a real backend.
const ID = '00000000-0000-4000-8000-000000000001';
const QID = '00000000-0000-4000-8000-000000000010';
const user = { id: ID, email: 'offline@example.invalid', aud: 'authenticated', role: 'authenticated', email_confirmed_at: '2026-01-01T00:00:00Z', app_metadata: {}, user_metadata: {} };
const session = role => ({ access_token: `offline-${role}`, refresh_token: 'offline-refresh', expires_at: 4102444800, expires_in: 3600, token_type: 'bearer', user });
const profile = { id: ID, full_name: 'Siswa Offline', nickname: 'Offline', email: user.email, account_type: 'STUDENT', account_status: 'active', is_verified: true, is_managed: false, is_subscribed: true, education_level: 'sd', grade: 6, profile_completed: true, nisn: '1234567890', wa_number: '+6281234567890', avatar_url: null };
const schoolContext = { memberships: [], school_types: [{ id: QID, name: 'SD' }], applications: [], transfers: [], is_platform_admin: false, can_review_applications: false };
const question = { id: QID, question_code: 'OFFLINE-Q1', education_level_id: 'SD', grade: 6, school_type: 'SD', subject_code: 'MAT', subject_name: 'Matematika', theme: 'Bilangan', topic: 'Penjumlahan', question_type: 'PG_TUNGGAL', question_status: 'DRAFT', question_structure: 'SOAL_TUNGGAL', usage_rights: 'ORISINAL', created_at: '2026-01-01T00:00:00Z', question_versions: [{ id: QID, version_number: 1, version_status: 'DRAFT', is_current: true, question_text: 'Berapakah hasil 1 + 1?', instruction: 'Pilih satu jawaban.', explanation: 'Satu ditambah satu adalah dua.', clue: 'Hitung jumlahnya.', estimate_minutes: 2, question_stimuli: [], question_options: [{ id: 'a', option_code: 'A', option_text: 'Dua', option_order: 1, is_correct: true }, { id: 'b', option_code: 'B', option_text: 'Tiga', option_order: 2, is_correct: false }], question_category_items: [] }] };
function tqbsSheets() { return {
 MATA_PELAJARAN: [['mapel_id','jenjang','kelas','satuan_pendidikan','mata_pelajaran','kategori_mapel'],['MAT','MI','6','MI','Matematika','WAJIB']],
 STIMULUS: [['stimulus_id','jenis_stimulus','konten_teks','file_url','hak_penggunaan'],['S1','TEKS','Bacaan','','ORISINAL']],
 SOAL: [['id_soal','mapel_id','jenjang','kelas','mata_pelajaran','struktur_soal','jenis_soal','pertanyaan','hak_penggunaan','stimulus_id','tema','topik','petunjuk','estimasi_menit'],['Q1','MAT','MI','6','Matematika','SOAL_GRUP','PG_TUNGGAL','1 + 1?','ORISINAL','S1','Bilangan','Penjumlahan','Hitung','2']],
 RESPON_KUNCI: [['id_soal','kode_respon','teks_respon','is_correct','pembahasan_umum'],['Q1','A','2','YA','Pembahasan'],['Q1','B','3','TIDAK','']]
}; }
function fixture(url, { method = 'GET', headers = {}, body } = {}) {
 const u = new URL(url); const token = new Headers(headers).get('authorization') || ''; const role = token.replace(/^Bearer offline-/, '');
 const admin = role === 'admin', denied = role === 'denied';
 const ok = (data, status = 200, extra = {}) => ({ status, data, headers: extra });
 const error = (message, status = 403, code = '42501') => ok({ message, code }, status);
 if (u.origin !== 'https://offline.invalid') return null;
 if (u.pathname === '/auth/v1/user') return ['student','admin','denied','inactive'].includes(role) ? ok(user) : error('Invalid synthetic session', 401, 'bad_jwt');
 if (u.pathname === '/auth/v1/token') return ok(session('student'));
 if (u.pathname === '/auth/v1/logout') return ok({});
 if (u.pathname === '/auth/v1/signup') return ok({ user, session: null });
 if (u.pathname === '/rest/v1/profiles' && method === 'GET') return ok({ ...profile, account_status: role === 'inactive' ? 'suspended' : 'active' });
 if (u.pathname === '/rest/v1/user_global_roles' && method === 'GET') return ok(admin ? { role: 'super_admin' } : null);
 if (u.pathname === '/rest/v1/questions' && method === 'GET') return ok(u.searchParams.has('id') ? question : [question], 200, { 'content-range': '0-0/1' });
 if (u.pathname === '/rest/v1/education_levels' && method === 'GET') return ok([{ id: 'SD', name: 'SD', grade: 6 }]);
 if (u.pathname === '/rest/v1/subjects' && method === 'GET') return ok([{ id: QID, name: 'Matematika', subject_code: 'MAT', education_level_id: 'SD' }]);
 const rpc = u.pathname.match(/^\/rest\/v1\/rpc\/(\w+)$/)?.[1];
 const args = typeof body === 'string' ? JSON.parse(body || '{}') : body || {};
 if (rpc === 'admin_has_permission') return ok(admin && !denied);
 if (rpc === 'school_portal_context' || rpc === 'xschool_portal_context') return ok({ ...schoolContext, is_platform_admin: admin, can_review_applications: admin });
 if (rpc === 'get_student_active_attempts' || rpc === 'get_student_history' || rpc === 'get_student_tryout_history') return ok([]);
 if (rpc === 'get_mstudent_actions') return error('Synthetic school actions unavailable', 404, 'PGRST202');
 if (rpc === 'get_student_subjects') return ok([{ name: 'Matematika', subject_code: 'MAT', configuration: { tka_code: 'SD-MAT', total_questions: 10, duration_minutes: 30, type: 'RANDOM' } }]);
 if (rpc === 'admin_operator_list_candidates') return ok([]);
 if (rpc === 'admin_master_list') return admin ? ok({ rows: [{ id: QID, name: 'SD Offline', grade: 6 }], total: 1, limit: 25, offset: args.p_offset }) : error('Super admin required');
 if (rpc === 'admin_platform_settings_get') return admin ? ok({ revision: 0, values: { WA_NUMBER: '6281234567890', WA_MSG_SISWA: 'Halo siswa', WA_MSG_SEKOLAH: 'Halo sekolah', AUTO_CALC_COMPETENCY: '0' } }) : error('Super admin required');
 if (rpc === 'admin_platform_settings_history') return admin ? ok([]) : error('Super admin required');
 if (rpc === 'admin_platform_settings_save') return error('Synthetic backend denied save');
 if (rpc === 'xschool_invite_request') return error('Synthetic invitation denied');
 if (rpc === 'update_student_profile') return error('Synthetic profile denied');
 return { status: 599, data: { code: 'UNEXPECTED_OFFLINE_REQUEST', message: `Unexpected ${method} ${u.pathname}` }, unexpected: true };
}
module.exports = { ID, QID, user, session, profile, question, fixture, tqbsSheets };
