export const MASTER_COLUMNS = {
  education_levels: ['id', 'name', 'grade'],
  school_types: ['id', 'name', 'education_level_id'],
  schools: ['id', 'name', 'npsn', 'school_type_id', 'city', 'province', 'status'],
  subjects: ['id', 'subject_code', 'name', 'education_level_id', 'is_active'],
  subject_topics: ['id', 'subject_code', 'theme', 'topic', 'syllabus'],
  profiles: ['id', 'full_name', 'email', 'nisn', 'account_type', 'account_status', 'education_level', 'is_managed', 'is_subscribed'],
};
export function masterListRequest(table, search = '', offset = 0) {
  if (!Object.hasOwn(MASTER_COLUMNS, table)) throw Error('Master tidak dikenal.');
  if (typeof search !== 'string' || search.trim().length > 150 || !Number.isSafeInteger(offset) || offset < 0) throw Error('Pencarian atau halaman tidak valid.');
  return { p_table: table, p_search: search.trim() || null, p_limit: 25, p_offset: offset };
}
export function normalizeMasterList(table, data, request) {
  if (!Object.hasOwn(MASTER_COLUMNS, table) || !data || !Array.isArray(data.rows) || data.rows.length > 25 || !Number.isSafeInteger(data.total) || data.total < 0 || data.limit !== 25 || data.offset !== request.p_offset || data.rows.length > data.total) throw Error('Respons master tidak sesuai kontrak.');
  const seen = new Set();
  const rows = data.rows.map(row => {
    if (!row || typeof row.id !== 'string' || !row.id || seen.has(row.id)) throw Error('Identitas baris master tidak valid.');
    seen.add(row.id);
    return Object.fromEntries(MASTER_COLUMNS[table].filter(key => Object.hasOwn(row, key)).map(key => {
      const value = row[key];
      if (value !== null && !['string', 'number', 'boolean'].includes(typeof value)) throw Error('Nilai master tidak valid.');
      return [key, value];
    }));
  });
  return { rows, total: data.total };
}
export function adminBackendError(error) {
  if (['PGRST202', '42883', '42P01'].includes(error?.code)) return 'Kontrak backend belum tersedia. Minta pemilik database memverifikasi RPC, skema dan hak akses; tidak ada fallback tabel langsung. Referensi SQL belum diterapkan.';
  if (error?.code === '42501') return 'Akses ditolak backend. Periksa role global dan status akun dengan administrator.';
  return 'Permintaan belum berhasil. Periksa akses/koneksi lalu muat ulang; tidak ada perubahan otomatis.';
}
