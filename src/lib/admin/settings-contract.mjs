import { SETTING_KEYS, validateSettingsPatch, textLength } from './platform-settings.mjs';
const record = value => value && typeof value === 'object' && !Array.isArray(value);
export function normalizeSettingsSnapshot(data) {
  if (!record(data) || !Number.isSafeInteger(data.revision) || data.revision < 0 || !record(data.values)) throw Error('Respons pengaturan tidak valid; muat ulang untuk memastikan status.');
  const values = {};
  // Only nonsecret, proven owner keys enter the client view model.
  for (const key of SETTING_KEYS) if (Object.hasOwn(data.values, key)) {
    if (typeof data.values[key] !== 'string' || textLength(data.values[key]) > 255) throw Error('Nilai pengaturan tidak valid.');
    values[key] = data.values[key];
  }
  return { revision: data.revision, values };
}
export function settingsSaveRequest(snapshot, draft, reason) {
  const current = normalizeSettingsSnapshot(snapshot);
  if (typeof reason !== 'string' || textLength(reason.trim()) < 5 || textLength(reason.trim()) > 300) throw Error('Alasan wajib 5–300 karakter.');
  const changes = validateSettingsPatch(draft);
  const patch = Object.fromEntries(Object.entries(changes).filter(([key, value]) => value !== current.values[key]));
  if (!Object.keys(patch).length) throw Error('Tidak ada perubahan.');
  return { p_revision: current.revision, p_changes: patch, p_reason: reason.trim() };
}
export function normalizeSettingsHistory(data, before = null) {
  if (!Array.isArray(data) || data.length > 20) throw Error('Respons riwayat tidak valid.');
  let previous = before ?? Infinity;
  return data.map(row => {
    if (!record(row) || !Number.isSafeInteger(row.revision) || row.revision < 1 || row.revision >= previous || typeof row.actor_id !== 'string' || typeof row.reason !== 'string' || typeof row.created_at !== 'string' || !record(row.changes)) throw Error('Baris riwayat tidak valid.');
    previous = row.revision;
    const changes = {};
    for (const key of SETTING_KEYS) if (Object.hasOwn(row.changes, key)) {
      const v = row.changes[key];
      if (!record(v) || (v.before !== null && typeof v.before !== 'string') || typeof v.after !== 'string') throw Error('Perubahan riwayat tidak valid.');
      changes[key] = { before: v.before, after: v.after };
    }
    return { revision: row.revision, actor_id: row.actor_id, reason: row.reason, created_at: row.created_at, changes };
  });
}

// Save is one attempt only. On ambiguous errors, require an explicit snapshot reload.
export function createSettingsClient(client) {
  let blocked = false, busy = false;
  return {
    async load() {
      if (busy) throw Error('Penyimpanan sedang berlangsung.');
      const { data, error } = await client.rpc('admin_platform_settings_get');
      if (error) throw error;
      const result = normalizeSettingsSnapshot(data); blocked = false; return result;
    },
    async history(before = null) {
      if (before !== null && (!Number.isSafeInteger(before) || before < 1)) throw Error('Cursor riwayat tidak valid.');
      const { data, error } = await client.rpc('admin_platform_settings_history', { p_before: before });
      if (error) throw error;
      return normalizeSettingsHistory(data, before);
    },
    async save(snapshot, draft, reason) {
      if (busy || blocked) throw Error('Muat ulang konfigurasi sebelum mencoba simpan kembali.');
      const args = settingsSaveRequest(snapshot, draft, reason);
      busy = true;
      try {
        const { data, error } = await client.rpc('admin_platform_settings_save', args);
        if (error) throw error;
        const result = normalizeSettingsSnapshot(data);
        if (result.revision < snapshot.revision || result.revision > snapshot.revision + 1) throw Error('Revisi simpan tidak valid.');
        return result;
      } catch (error) { blocked = true; throw error; }
      finally { busy = false; }
    },
  };
}
