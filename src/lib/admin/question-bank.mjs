import { sanitizeLearningMaterial } from './learning-material.mjs';
export const BANK_PAGE_SIZE = 25;

export const FILTER_FIELDS = ['education_level_id', 'grade', 'subject_code', 'theme', 'topic', 'difficulty'];
export const BANK_STATUSES = ['DRAFT', 'PENDING_REVIEW', 'REVISION_NEEDED', 'APPROVED', 'PUBLISHED'];
// Filter-only controls must not be rendered by the review metadata cascade.
export const BANK_TYPES = ['PG_TUNGGAL', 'PGK_MA', 'PGK_KATEGORI'];
export const BANK_STATUS_LABELS = {DRAFT:'Draf', PENDING_REVIEW:'Menunggu Review', REVISION_NEEDED:'Perlu Revisi', APPROVED:'Disetujui', PUBLISHED:'Diterbitkan'};
export function normalizeBankSearch(input) {
  const source = input.filters ?? {};
  if (!source || typeof source !== 'object' || Array.isArray(source)) throw new Error('Filter tidak valid.');
  const filters = {};
  for (const key of [...FILTER_FIELDS, 'question_type', 'question_status']) {
    const value = source[key];
    if (value === undefined || value === null || value === '') continue;
    if (typeof value !== 'string' && !(key === 'grade' && Number.isInteger(value))) throw new Error('Filter tidak valid.');
    const text = String(value).trim();
    if (text) filters[key] = text;
  }
  if (filters.question_type === 'PG_KOMPLEKS') filters.question_type = 'PGK_MA';
  if (filters.difficulty === 'SUSAH') filters.difficulty = 'SULIT';
  if (filters.question_type && !BANK_TYPES.includes(filters.question_type)) throw new Error('Jenis soal tidak valid.');
  if (filters.question_status && !BANK_STATUSES.includes(filters.question_status)) throw new Error('Status tidak valid.');
  if (input.search !== undefined && typeof input.search !== 'string') throw new Error('Pencarian tidak valid.');
  return {...input, limit:BANK_PAGE_SIZE, search:(input.search || '').trim(), filters};
}
export const latestVersion = q => [...(q?.question_versions || [])].sort((a,b) => b.version_number-a.version_number)[0];
export const wordCount = value => String(value || '').trim().split(/\s+/u).filter(Boolean).length;
export function normalizeBankPayload(input) {
  if (!input || typeof input !== 'object') throw new Error('Formulir tidak valid.');
  const p = { ...input };
  p.subject_code = String(p.subject_code || '').trim();
  if (!p.subject_code) throw new Error('Pilih kode mapel yang valid.');
  // Display name is resolved from the reference table by the database RPC.
  delete p.subject_name;
  for (const key of ['question_text', 'explanation']) p[key] = sanitizeLearningMaterial(String(p[key] || ''));
  if (!p.question_text.replace(/<[^>]*>/g, '').trim() && !p.question_text.includes('<img') && !p.question_text.includes('data-math')) throw new Error('Pertanyaan wajib diisi.');
  p.question_type = p.question_type === 'PG_KOMPLEKS' ? 'PGK_MA' : p.question_type;
  if (!['PG_TUNGGAL','PGK_MA','PGK_KATEGORI'].includes(p.question_type)) throw new Error('Jenis soal tidak valid.');
  if (!BANK_STATUSES.includes(p.question_status)) throw new Error('Status tidak valid.');
  if (!Number.isInteger(Number(p.grade)) || Number(p.grade)<1 || Number(p.grade)>12 || !p.education_level_id) throw new Error('Jenjang/kelas tidak valid.');
  p.difficulty = p.difficulty === 'SUSAH' ? 'SULIT' : p.difficulty;
  if (!['MUDAH','SEDANG','SULIT'].includes(p.difficulty)) throw new Error('Kesulitan tidak valid.');
  p.clue = String(p.clue || '').trim();
  if (wordCount(p.clue)>100) throw new Error('Clue maksimal 100 kata.');
  p.estimate_minutes = Number(p.estimate_minutes);
  if (!Number.isFinite(p.estimate_minutes) || p.estimate_minutes<=0 || p.estimate_minutes>1440) throw new Error('Estimasi harus >0 dan maksimal 1440 menit.');
  p.stimulus = p.stimulus?.enabled ? { ...p.stimulus, content_text: sanitizeLearningMaterial(String(p.stimulus.content_text || '')) } : null;
  p.options = p.question_type === 'PGK_KATEGORI' ? [] : (p.options || []).map((o,i)=>({ ...o, option_code: String.fromCharCode(65+i), option_text: sanitizeLearningMaterial(String(o.option_text || '').trim()), explanation: sanitizeLearningMaterial(String(o.explanation || '')), is_correct: o.is_correct === true }));
  p.category_items = p.question_type === 'PGK_KATEGORI' ? (p.category_items || []).map(o=>({...o, item_text: sanitizeLearningMaterial(String(o.item_text || '')), explanation: sanitizeLearningMaterial(String(o.explanation || ''))})) : [];
  if (p.question_type === 'PGK_KATEGORI') {
    const labels = (p.categories || []).map(v=>String(v).trim());
    if (labels.length<2 || labels.length>4 || labels.some(v=>!v || v.includes('/')) || new Set(labels).size!==labels.length) throw new Error('Isi 2–4 kategori unik tanpa karakter /.');
    p.category_items = p.category_items.map((v, idx) => {
      const raw = String(v.correct_category || '').trim();
      const matched = labels.find(l => l.toUpperCase() === raw.toUpperCase()) || '';
      return {...v, item_number: idx + 1, correct_category: matched, category_label: labels.join(' / ')};
    });
    if (p.category_items.length<1 || p.category_items.length>4 || p.category_items.some(v=>!String(v.item_text || '').trim() || !v.correct_category)) throw new Error('Isi 1–4 pernyataan beserta kunci kategori.');
    p.categories = labels;
  } else {
    const correct = p.options.filter(o=>o.is_correct).length;
    if (p.options.length<2 || p.options.length>4 || p.options.some(o=>!o.option_text)) throw new Error('Isi 2–4 jawaban.');
    if ((p.question_type==='PG_TUNGGAL' && correct!==1) || correct<1) throw new Error('Tunggal tepat satu kunci; kompleks minimal satu kunci.');
  }
  return p;
}
