// Shared by the editor and behavioral contract tests. Never normalizes legacy labels.
export function metadataOptions(rows, subjectCode, theme, currentTheme = '', currentTopic = '') {
  const scoped = rows.filter(row => row.subject_code === subjectCode);
  const unique = values => [...new Set(values.filter(value => typeof value === 'string' && value !== ''))]
    .sort((a, b) => a.localeCompare(b, 'id'));
  return {
    themes: unique([...scoped.map(row => row.theme), currentTheme, theme]),
    topics: unique([...scoped.filter(row => row.theme === theme).map(row => row.topic), currentTopic]),
    legacyTopic: !!currentTopic && !scoped.some(row => row.theme === theme && row.topic === currentTopic),
  };
}

export function validateEstimate(value) {
  const text = String(value ?? '').trim();
  const estimate = Number(text);
  return text !== '' && Number.isInteger(estimate) && estimate >= 1 && estimate <= 180
    ? '' : 'Estimasi waktu wajib berupa bilangan bulat 1–180 menit.';
}

export function metadataPayload(form) {
  const error = validateEstimate(form.estimate_minutes);
  if (error) throw new Error(error);
  return {
    theme: form.theme,
    topic: form.topic,
    clue: form.clue,
    estimate_minutes: Number(String(form.estimate_minutes).trim()),
  };
}

export async function loadMetadataDictionary(provider, subjectCode, signal) {
  const rows = [];
  for (let offset = 0; ; offset += 500) {
    // Existing super-admin read RPC, not direct table access (table has no SELECT grant).
    let query = provider.rpc('admin_master_list', {
      p_table: 'subject_topics', p_search: null, p_limit: 500, p_offset: offset,
    });
    if (signal) query = query.abortSignal(signal);
    const { data, error } = await query;
    if (signal?.aborted) return [];
    if (error) throw error;
    if (!Array.isArray(data?.rows)) throw new Error('Respons kamus tema–topik tidak valid.');
    rows.push(...data.rows.filter(row => row.subject_code === subjectCode));
    if (data.rows.length < 500) return rows;
  }
}
