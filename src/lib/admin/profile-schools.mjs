export const normalizeLevel = (value) => String(value ?? "").trim().toLowerCase();

export function schoolsForLevel(schools, types, level) {
  const code = normalizeLevel(level);
  if (!code) return [];
  const ids = new Set(types.filter((type) => normalizeLevel(type.education_level_id) === code).map((type) => type.id));
  return schools.filter((school) => ids.has(school.school_type_id));
}

export function schoolLabel(school) {
  return [school.npsn, school.name, school.id].join(" - ");
}

export function schoolSearchText(school) {
  return [school.name, school.npsn && `NPSN ${school.npsn}`, school.city, school.province, school.id].filter(Boolean).join(" · ");
}

// Consume all pages, including installations with a smaller server-side page cap.
export async function loadMasterReference(client, table, signal) {
  const rows = [];
  let total = Infinity;
  while (rows.length < total) {
    signal?.throwIfAborted();
    const { data, error } = await client.rpc("admin_master_list", {
      p_table: table, p_search: null, p_limit: 500, p_offset: rows.length,
      p_sort_column: "id", p_sort_direction: "asc",
    }).abortSignal(signal);
    if (error) throw error;
    if (!Array.isArray(data?.rows) || !Number.isFinite(Number(data.total))) throw new Error("Referensi sekolah tidak valid.");
    total = Number(data.total);
    if (!data.rows.length && rows.length < total) throw new Error("Referensi sekolah belum lengkap. Coba muat ulang.");
    rows.push(...data.rows);
  }
  if (new Set(rows.map((row) => row.id)).size !== rows.length) throw new Error("Referensi berubah saat dimuat. Coba muat ulang.");
  return rows;
}
