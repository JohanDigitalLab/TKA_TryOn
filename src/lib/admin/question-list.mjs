// All queries retain the caller's Supabase session and RLS. Never cache question data globally.
export const QUESTION_PAGE_SELECT = 'id,question_code,education_level_id,grade,school_type,subject_code,subject_name,subject_category,curriculum_reference,element,material,sub_material,theme,topic,competency,indicator,cognitive_level,difficulty,question_structure,group_order,question_type,question_status,source_type,source_reference,usage_rights,created_at';
export const PAGE_VERSION_SELECT = 'id,question_versions(id,version_number,instruction,question_text,version_status,is_current,created_at)';

export function applyQuestionFilters(query, filters = {}) {
  for (const [field, value] of Object.entries(filters)) {
    if (value !== 'ALL' && value != null) query = query.eq(field, field === 'grade' ? Number(value) : value);
  }
  return query;
}

async function execute(query, signal) {
  signal?.throwIfAborted();
  const result = await (signal ? query.abortSignal(signal) : query);
  signal?.throwIfAborted();
  if (result.error) throw result.error;
  return result;
}

export async function loadQuestionPage(provider, { page, pageSize, filters, signal }) {
  const from = page * pageSize;
  // One extra base row determines next-page availability without an exact count.
  const { data } = await execute(applyQuestionFilters(provider.from('questions')
    .select(QUESTION_PAGE_SELECT), filters)
    .order('created_at', { ascending: false }).order('id', { ascending: false })
    .range(from, from + pageSize), signal);
  const rows = (data || []).slice(0, pageSize);
  if (!rows.length) return { rows: [], hasNext: false };
  // LEFT embedding is deliberate: a question without a visible version must not disappear.
  // PostgREST limits the embedded relation per parent, not the whole page.
  const { data: versions } = await execute(provider.from('questions')
    .select(PAGE_VERSION_SELECT).in('id', rows.map(row => row.id))
    .order('version_number', { referencedTable: 'question_versions', ascending: false })
    .limit(1, { referencedTable: 'question_versions' }), signal);
  const byId = new Map((versions || []).map(row => [row.id, row.question_versions || []]));
  return { rows: rows.map(row => ({ ...row, question_versions: byId.get(row.id) || [] })), hasNext: data.length > pageSize };
}

export async function countQuestions(provider, filters, signal) {
  const { count } = await execute(applyQuestionFilters(provider.from('questions')
    .select('id', { count: 'exact', head: true }), filters), signal);
  if (!Number.isSafeInteger(count) || count < 0) throw new Error('Respons total soal tidak valid.');
  return count;
}

export async function loadQuestionCatalog(provider, signal) {
  const unique = new Map();
  for (let from = 0; ; from += 500) {
    const { data } = await execute(provider.from('questions')
      .select('id,education_level_id,grade,subject_name').order('id')
      .range(from, from + 499), signal);
    for (const row of data || []) {
      const key = JSON.stringify([row.education_level_id, row.grade, row.subject_name]);
      unique.set(key, { education_level_id: row.education_level_id, grade: row.grade, subject_name: row.subject_name });
    }
    if (!data || data.length < 500) return [...unique.values()];
  }
}
