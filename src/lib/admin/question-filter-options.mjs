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

// Bank Soal dropdown policy only; master/legacy grades must not widen these options.
export function questionFilterGrades(level = 'ALL') {
  const grades = new Map([['sd', '6'], ['smp', '9'], ['sma', '12']]);
  return level === 'ALL' ? [...grades.values()] : [grades.get(String(level).toLowerCase())].filter(Boolean);
}

export function normalizeQuestionFilterGrade(level, grade) {
  return questionFilterGrades(level).includes(grade) ? grade : 'ALL';
}

export function questionFilterOptions(catalog, { level = 'ALL', subject = 'ALL' } = {}) {
  const unique = values => [...new Set(values.filter(value => value != null && value !== '').map(String))].sort();
  const selected = value => value === 'ALL' ? [] : [value];
  const matches = value => level === 'ALL' || String(value).toLowerCase() === level.toLowerCase();
  const observed = catalog.observed.filter(row => matches(row.education_level_id));
  const labels = Object.fromEntries(catalog.subjects.filter(row => row.subject_code && row.name).map(row => [row.subject_code, row.name]));
  return {
    levels: unique([...catalog.levels.map(row => row.id), ...catalog.observed.map(row => row.education_level_id), ...selected(level)]),
    subjects: unique([...catalog.subjects.filter(row => matches(row.education_level_id)).map(row => row.name), ...observed.map(row => row.subject_name), ...selected(subject)]),
    grades: questionFilterGrades(level),
    subjectLabels: labels,
  };
}
