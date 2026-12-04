export const METADATA_CONTRACT = 'question-metadata-v1';
export const CONTRACT_MESSAGE = 'Kontrak metadata Bank Soal belum cocok. Minta administrator memverifikasi kolom theme/topic, clue/estimate_minutes dan RPC revisi berkontrak question-metadata-v1 sesuai referensi SQL; belum diterapkan oleh integrasi ini. Muat ulang detail setelah verifikasi. Jangan ulangi penyimpanan secara otomatis.';

export function validateEstimate(value) {
  const text = String(value ?? '').trim();
  return /^\d+$/.test(text) && Number.isInteger(Number(text)) && Number(text) >= 1 && Number(text) <= 180
    ? '' : 'Estimasi waktu wajib berupa bilangan bulat 1–180 menit.';
}

export function metadataPayload(form) {
  const error = validateEstimate(form.estimate_minutes);
  if (error) throw new Error(error);
  return {
    theme: String(form.theme ?? '').trim(),
    topic: String(form.topic ?? '').trim(),
    clue: String(form.clue ?? '').trim(),
    estimate_minutes: Number(String(form.estimate_minutes).trim()),
  };
}

export function metadataFailure(error) {
  if (['42703', '42883', 'PGRST200', 'PGRST202', 'PGRST204'].includes(error?.code)
      || /column|schema cache|function.*not found|relationship/i.test(error?.message || '')) {
    return CONTRACT_MESSAGE;
  }
  return error?.message || 'Bank Soal gagal dimuat. Periksa izin dan kontrak database dengan administrator.';
}

// Read attestation before mutation; column presence alone cannot prove JSON payload semantics.
// No legacy retry, no key dropping, no blind retry on ambiguous transport failures.
export async function saveMetadataRevision(provider, questionId, expectedVersionId, payload) {
  const capability = await provider.rpc('question_metadata_capability');
  if (capability.error || capability.data?.contract !== METADATA_CONTRACT || capability.data?.expected_version !== true) {
    throw new Error(CONTRACT_MESSAGE);
  }
  const { data, error } = await provider.rpc('save_question_revision', {
    p_question_id: questionId,
    p_payload: { ...payload, expected_version_id: expectedVersionId },
  });
  if (error) throw new Error(`${metadataFailure(error)} Status penyimpanan perlu diperiksa dengan memuat ulang detail sebelum mencoba lagi.`);
  if (data?.metadata_contract !== METADATA_CONTRACT || data?.success !== true
      || data.question_id !== questionId || !data.version_id || data.is_current !== false || data.version_status !== 'PENDING_REVIEW') {
    throw new Error(`${CONTRACT_MESSAGE} Respons simpan tidak terkonfirmasi; perubahan mungkin sudah tersimpan. Periksa detail/riwayat sebelum mencoba lagi.`);
  }
  return data;
}
