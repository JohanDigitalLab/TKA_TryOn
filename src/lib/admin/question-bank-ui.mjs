export const CASCADE = ['education_level_id', 'grade', 'subject_code', 'theme', 'topic'];
export const EMPTY_METADATA = {education_levels:[], grades:[], subjects:[], subject_themes:[], topics:[]};
export function changeCascade(values, key, value, metadata) {
  const next = {...values, [key]:value};
  const index = CASCADE.indexOf(key);
  if (index >= 0) for (const descendant of CASCADE.slice(index + 1)) next[descendant] = '';
  if (index >= 0 && index <= 2) next.subject_name = key === 'subject_code'
    ? metadata.subjects.find(s => s.subject_code === value && s.education_level_id === values.education_level_id)?.subject_name || '' : '';
  return next;
}
export function cascadeOptions(metadata, values, key) {
  const unique = list => [...new Map(list.map(item => [String(item.value), item])).values()];
  switch (key) {
    case 'education_level_id': return metadata.education_levels.map(e => ({value:e.id,label:e.name || e.id}));
    case 'grade': return unique(metadata.grades.filter(g => g.education_level_id === values.education_level_id).map(g => ({value:g.grade,label:`Kelas ${g.grade}`})));
    case 'subject_code': return values.grade ? metadata.subjects.filter(s => s.education_level_id === values.education_level_id).map(s => ({value:s.subject_code,label:s.subject_name || s.name})) : [];
    case 'theme': return values.subject_code ? unique(metadata.subject_themes.filter(t => t.subject_code === values.subject_code).map(t => ({value:t.theme,label:t.theme}))) : [];
    case 'topic': return values.theme ? unique(metadata.topics.filter(t => t.subject_code === values.subject_code && t.theme === values.theme).map(t => ({value:t.topic,label:t.topic}))) : [];
    default: return ['MUDAH','SEDANG','SULIT'].map(value => ({value,label:value}));
  }
}
// Requesting metadata without limit returns every reference, including lists over 500.
export function normalizeBankMetadata(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Metadata bank soal tidak valid. Minta administrator memperbarui RPC bank soal.');
  const result = {...EMPTY_METADATA, ...Object.fromEntries(Object.entries(data).filter(([,value]) => value !== undefined))};
  for (const key of Object.keys(EMPTY_METADATA)) {
    if (data[key] !== undefined && !Array.isArray(data[key])) throw new Error(`Metadata ${key} tidak valid. Perbarui RPC bank soal.`);
  }
  // Legacy RPC returns grade on education_levels and uses the physical subject/name columns.
  result.subjects = result.subjects.map(s => ({...s, subject_name:s.subject_name ?? s.name}));
  if (!Array.isArray(data.grades)) result.grades = result.education_levels.filter(e => e.grade != null).map(e => ({education_level_id:e.id, grade:e.grade}));
  result.subject_themes = result.subject_themes.map(t => ({...t, subject_code:t.subject_code ?? t.subject}));
  if (!Array.isArray(data.subject_themes)) throw new Error('Metadata tema tidak tersedia pada RPC legacy. Administrator perlu menerapkan migration-admin-question-bank.sql; izin akses tidak diubah.');
  if (!Array.isArray(data.education_levels) || !Array.isArray(data.subjects) || !Array.isArray(data.topics)) throw new Error('Metadata referensi belum lengkap. Administrator perlu memperbarui RPC bank soal.');
  for (const key of Object.keys(EMPTY_METADATA)) {
    if (Number(data.pagination?.[key]?.total) > result[key].length) throw new Error('Metadata RPC terpotong. Perbarui RPC bank soal agar mengembalikan seluruh referensi tanpa limit.');
  }
  return result;
}
export async function loadBankMetadata(api) { return normalizeBankMetadata(await api({action:'metadata'})); }

export function cascadeHint(metadata, values, key) {
  const index = CASCADE.indexOf(key);
  if (index > 0 && !values[CASCADE[index - 1]]) return `Pilih ${['jenjang','kelas','mata pelajaran','tema'][index - 1]} terlebih dahulu.`;
  return cascadeOptions(metadata, values, key).length ? '' : 'Referensi tidak tersedia untuk pilihan ini. Periksa master data atau versi RPC bank soal.';
}

// Compare editable content only, not IDs, server timestamps or cached version objects.
export function bankFormSnapshot(form, canonicalHtml = value => String(value ?? '').trim()) {
  if (!form) return '';
  const html = value => canonicalHtml(String(value ?? ''));
  const keys = [...CASCADE, 'difficulty','question_type','question_status','clue','estimate_minutes'];
  const result = Object.fromEntries(keys.map(key => [key,String(form[key] ?? '')]));
  result.question_text = html(form.question_text); result.explanation = html(form.explanation);
  result.stimulus = form.stimulus?.enabled ? Object.fromEntries(['stimulus_type','title','content_text','file_url','media_description','source_reference','usage_rights'].map(key => [key,key === 'content_text' ? html(form.stimulus[key]) : String(form.stimulus[key] ?? '')])) : null;
  if (form.question_type === 'PGK_KATEGORI') {
    result.categories = form.categories;
    result.items = form.category_items.map(item => [html(item.item_text),item.correct_category,html(item.explanation)]);
  } else result.options = form.options.map(option => [html(option.option_text),!!option.is_correct,html(option.explanation)]);
  return JSON.stringify(result);
}

export function nestedBankDialog(document, panel) {
  return [...document.querySelectorAll('[role="dialog"][aria-modal="true"]')].some(dialog => dialog !== panel && !panel.contains(dialog));
}
export function bankModalKeys(event, panel, close, document) {
  if (event.defaultPrevented || nestedBankDialog(document, panel)) return;
  if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); return; }
  if (event.key !== 'Tab') return;
  const nodes = [...panel.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex="0"], [contenteditable="true"]')].filter(node => node.getClientRects().length);
  const first = nodes[0], last = nodes.at(-1);
  if (!first) { event.preventDefault(); panel.focus(); }
  else if (event.shiftKey && (document.activeElement === first || !panel.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
  else if (!event.shiftKey && (document.activeElement === last || !panel.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
}
