export const QUESTION_LIST_SELECT = `id,question_code,education_level_id,grade,subject_name,element,material,sub_material,theme,topic,indicator,question_type,question_status,created_at,question_versions!inner(id,version_number,version_status,is_current)`;
export const QUESTION_SELECT = `
  id,
  question_code,
  education_level_id,
  grade,
  school_type,
  subject_code,
  subject_name,
  subject_category,
  curriculum_reference,
  element,
  material,
  sub_material,
  theme,
  topic,
  competency,
  indicator,
  cognitive_level,
  difficulty,
  question_structure,
  group_order,
  question_type,
  question_status,
  source_type,
  source_reference,
  usage_rights,
  created_at,
  question_versions!inner (
    id,
    version_number,
    instruction,
    question_text,
    explanation,
    clue,
    estimate_minutes,
    version_status,
    is_current,
    created_at,
    question_stimuli (
      id,
      stimulus_code,
      stimulus_type,
      title,
      content_text,
      file_url,
      media_description,
      source_reference,
      usage_rights,
      stimulus_status
    ),
    question_options (
      id,
      option_code,
      option_text,
      option_order,
      is_correct,
      explanation
    ),
    question_category_items (
      id,
      item_number,
      item_text,
      category_label,
      correct_category,
      explanation
    )
  )
`;


export function pagination(page, size, count = 0) {
  if (![25, 50, 100].includes(size) || !Number.isSafeInteger(page) || page < 0 || !Number.isSafeInteger(page * size)) throw new Error('Pagination tidak valid.');
  return { from: page * size, to: page * size + size - 1, lastPage: Math.max(0, Math.ceil(count / size) - 1) };
}
export function validQuestionId(id) {
  return typeof id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}
export function listQuery(provider, page, size) {
  const { from, to } = pagination(page, size);
  return provider.from('questions').select(QUESTION_LIST_SELECT, { count: 'exact' })
    .order('created_at', { ascending: false }).order('id', { ascending: false }).range(from, to);
}
export async function fetchQuestionDetail(provider, id, signal) {
  if (!validQuestionId(id)) throw new Error('ID soal tidak valid.');
  let query = provider.from('questions').select(QUESTION_SELECT).eq('id', id);
  if (signal) query = query.abortSignal(signal);
  const { data, error } = await query.maybeSingle();
  if (signal?.aborted) return null;
  if (error) throw error;
  if (!data) throw new Error('Soal tidak ditemukan atau tidak dapat diakses.');
  return data;
}
