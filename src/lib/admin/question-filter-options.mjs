// Filter reference data uses the caller's session; never query the question catalog.
export const emptyFilterCatalog = () => ({ levels: [], subjects: [], observed: [] });

export function rememberFilterRows(catalog, rows) {
  const observed = new Map(catalog.observed.map(row => [JSON.stringify(row), row]));
  for (const row of rows) {
    const value = { education_level_id: row.education_level_id, grade: row.grade, subject_name: row.subject_name };
    observed.set(JSON.stringify(value), value);
  }
  return { ...catalog, observed: [...observed.values()] };
}

export async function loadQuestionFilterReferences(provider, { superAdmin = false, signal, onRows }) {
  // RPC is explicitly super-admin-only. Operators retain ordinary SELECT/RLS.
  // Publish each small master page immediately, independently of the other master.
  await Promise.all(['education_levels', 'subjects'].map(async table => {
    for (let offset = 0; ; offset += 500) {
      signal?.throwIfAborted();
      let query = superAdmin
        ? provider.rpc('admin_master_list', { p_table: table, p_limit: 500, p_offset: offset })
        : provider.from(table).select(table === 'subjects' ? 'id,subject_code,name,education_level_id' : 'id,name,grade')
          .order('id').range(offset, offset + 499);
      if (signal) query = query.abortSignal(signal);
      const { data, error } = await query;
      signal?.throwIfAborted();
      if (error) throw error;
      const rows = superAdmin ? data?.rows : data;
      if (!Array.isArray(rows)) throw new Error('Respons master pilihan filter tidak valid.');
      onRows(table === 'subjects' ? 'subjects' : 'levels', rows);
      if (rows.length < 500) break;
    }
  }));
}

export function questionFilterOptions(catalog, { level = 'ALL', grade = 'ALL', subject = 'ALL' } = {}) {
  const unique = values => [...new Set(values.filter(value => value != null && value !== '').map(String))].sort();
  const selected = value => value === 'ALL' ? [] : [value];
  const matches = value => level === 'ALL' || String(value).toLowerCase() === level.toLowerCase();
  const levelRows = catalog.levels.filter(row => matches(row.id));
  const observed = catalog.observed.filter(row => matches(row.education_level_id));
  // Master grade is a reference grade, not an exhaustive list of legacy classes.
  const ranges = { sd: [1, 6], smp: [7, 9], sma: [10, 12], smk: [10, 12] };
  const grades = levelRows.flatMap(row => {
    const range = ranges[String(row.id).toLowerCase()];
    return [row.grade, ...(range ? Array.from({ length: range[1] - range[0] + 1 }, (_, index) => range[0] + index) : [])];
  });
  const labels = Object.fromEntries(catalog.subjects.filter(row => row.subject_code && row.name).map(row => [row.subject_code, row.name]));
  return {
    levels: unique([...catalog.levels.map(row => row.id), ...catalog.observed.map(row => row.education_level_id), ...selected(level)]),
    subjects: unique([...catalog.subjects.filter(row => matches(row.education_level_id)).map(row => row.name), ...observed.map(row => row.subject_name), ...selected(subject)]),
    grades: unique([...grades, ...observed.map(row => row.grade), ...selected(grade)]).sort((a, b) => Number(a) - Number(b)),
    subjectLabels: labels,
  };
}
