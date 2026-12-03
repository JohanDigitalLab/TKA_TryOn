export function jakartaTime(value) {
  return typeof value === "string" ? Date.parse(/(?:Z|[+-]\d\d:\d\d)$/.test(value) ? value : `${value}+07:00`) : NaN;
}
export function effectiveStatus(row, now) {
  if (row.status === "ARCHIVED" || row.effective_status === "ARCHIVED") return "ARCHIVED";
  if (Number.isFinite(now) && jakartaTime(row.deadline_at) <= now) return "EXPIRED";
  return row.effective_status;
}
export function canEditTryout(row, workspace, now) {
  return Boolean(row && Number.isFinite(now) && effectiveStatus(row, now) === "DRAFT" && jakartaTime(row.deadline_at) > now && !workspace.students?.some(s => s.assigned));
}
export function tryoutEditor(workspace, id, now) {
  const row = workspace.tryouts.find(a => a.tryout_id === id);
  if (!row) throw new Error("Try out tidak ditemukan. Muat ulang daftar.");
  const subjects = [...workspace.subjects];
  if (!subjects.some(s => s.code === row.subject)) subjects.push({ code: row.subject, name: row.subject_name || row.subject });
  return {
    data: { ...workspace, subjects },
    editing: canEditTryout(row, workspace, now) ? { id, updated_at: row.updated_at } : null,
    form: Object.fromEntries(["title", "subject", "question_count", "start_at", "deadline_at", "type"].map(k => [k, row[k]])),
    config: (workspace.config || []).map(r => ({ ...r })),
    questions: (workspace.selected_questions || []).map(r => ({ ...r })),
  };
}
export function validateTryout(form, config, questions, now) {
  const count = Number(form.question_count);
  if (form.title.trim().length < 3 || form.title.trim().length > 255 || !form.subject || !Number.isInteger(count) || count < 1 || count > 100) throw new Error("Judul, mata pelajaran, atau jumlah pertanyaan tidak valid.");
  const start = jakartaTime(form.start_at), deadline = jakartaTime(form.deadline_at);
  if (!Number.isFinite(now) || !Number.isFinite(start) || !Number.isFinite(deadline) || start >= deadline || deadline <= now) throw new Error("Waktu mulai harus sebelum batas waktu, dan batas waktu belum lewat (WIB).");
  if (!["RANDOM", "SET"].includes(form.type)) throw new Error("Jenis soal tidak valid.");
  const total = form.type === "RANDOM" ? config.reduce((n, r) => n + Number(r.no_of_questions), 0) : questions.length;
  if (!Number.isInteger(total) || total < 1 || total > count) throw new Error("Total detail seluruh set harus 1 sampai jumlah pertanyaan.");
  const seen = new Set();
  for (const row of form.type === "RANDOM" ? config : questions) {
    const key = form.type === "RANDOM" ? JSON.stringify([row.theme, row.topic]) : JSON.stringify([row.set_code?.trim(), row.id]);
    if (seen.has(key)) throw new Error("Detail duplikat tidak diizinkan.");
    seen.add(key);
    if (form.type === "RANDOM" ? (!row.theme || !row.topic || !Number.isInteger(Number(row.no_of_questions)) || Number(row.no_of_questions) < 1) : (!row.id || !row.question_version_id || !row.set_code?.trim() || row.set_code.trim().length > 50)) throw new Error("Lengkapi detail pertanyaan dan kode set yang valid.");
  }
}
export function tryoutError(error) {
  if (["PGRST202", "42P01", "42883"].includes(error?.code)) return "Layanan try out sekolah belum tersedia. Hubungi administrator untuk memeriksa migrasi school-tryouts dengan parent public.tryouts dan penerima public.tryout_participants sesuai DDL dasar. Pilih SET school_tryouts.source = 'in_place' jika tryouts sudah ada, atau 'fresh' hanya untuk instalasi kosong, pada koneksi yang sama sebelum migrasi utuh. Jika tryout_recipients juga ada, perlu review terpisah; jangan menjalankan ulang migrasi dasar atau migrasi secara otomatis.";
  if (error?.code === "40001") return "Try out telah berubah oleh pengguna lain. Tutup lalu buka ulang Detail sebelum menyimpan.";
  return error?.message || "Operasi try out gagal. Silakan coba lagi.";
}
