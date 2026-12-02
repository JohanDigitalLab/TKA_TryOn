export const ITEM_IDS = ["water", "rice", "apple", "donut", "cake", "vitamin"];
export const MODES = [
  { id: "KUIZ", count: 5, label: "Kuis", reward: "Air +1, nasi +1, XP profil dan pet masing-masing +1" },
  { id: "HOTS", count: 5, label: "HOTS", reward: "2 snek random (apel/donat/kue/vitamin), XP profil dan pet masing-masing +5" },
  { id: "PENYELAMATAN", count: 10, label: "Penyelamatan", reward: "Kenyang dan hidrasi +50 (maksimal 100), XP profil dan pet masing-masing +2" },
];
export function mapPet(state) {
  return state.pet ? { ...state.pet, species: state.pet.pet_type, name: state.pet.pet_name,
    inventory: Object.fromEntries(ITEM_IDS.map(id => [id, state.inventory?.[id] ?? 0])) } : null;
}
export function categoryLabels(item) {
  return [...new Set((item.category_label || "").split("/").map(label => label.trim()).filter(Boolean))];
}
export function isVirtualpetAnswerComplete(question, draft) {
  if (question.type === "PGK_KATEGORI") {
    const categories = draft?.category_answers;
    return !!categories && typeof categories === "object" && !Array.isArray(categories)
      && question.category_items.length > 0
      && Object.keys(categories).length === question.category_items.length
      && question.category_items.every(item => Object.hasOwn(categories, item.item_number)
        && categoryLabels(item).includes(categories[item.item_number]));
  }
  const codes = draft?.option_codes;
  return ["PG_TUNGGAL", "PGK_MA"].includes(question.type) && Array.isArray(codes)
    && (question.type === "PG_TUNGGAL" ? codes.length === 1 : codes.length >= 1)
    && new Set(codes).size === codes.length
    && codes.every(code => question.options.some(option => option.option_code === code));
}
export function missingVirtualpetAnswers(session, drafts) {
  return session.questions.flatMap((question, index) => isVirtualpetAnswerComplete(question, drafts[question.id]) ? [] : [index]);
}
export function buildAnswers(session, drafts) {
  const missing = missingVirtualpetAnswers(session, drafts);
  if (missing.length) throw new Error(`Lengkapi jawaban soal ${missing.map(index => index + 1).join(", ")} sebelum menyelesaikan kuis.`);
  return session.questions.map(q => {
    const draft = drafts[q.id];
    if (q.type === "PGK_KATEGORI") {
      const categories = draft?.category_answers || {};
      if (!q.category_items.every(item => categoryLabels(item).includes(categories[item.item_number]))) throw new Error("Lengkapi seluruh kategori jawaban.");
      return { question_id: q.id, answer_payload: { category_answers: { ...categories } } };
    }
    const codes = draft?.option_codes || [];
    if (q.type === "PG_TUNGGAL" && codes.length !== 1) throw new Error("Jawab semua soal pilihan tunggal terlebih dahulu.");
    return { question_id: q.id, answer_payload: { option_codes: [...codes] } };
  });
}

// Review setelah penyelesaian memakai snapshot kunci; nilai dan reward akhir dihitung SQL.
export function gradeVirtualpetAnswer(question, answer) {
  const normalize = value => String(value ?? "").trim().toUpperCase();
  if (question.type === "PGK_KATEGORI") {
    return question.category_items.every(item => normalize(answer.category_answers?.[item.item_number]) === normalize(question.answer_keys.category_answers[item.item_number]));
  }
  const selected = [...(answer.option_codes || [])].sort();
  const expected = [...question.answer_keys.option_codes].sort();
  return selected.length === expected.length && selected.every((code, i) => code === expected[i]);
}

export function createVirtualpetClient({ getSession, actions, fetcher = fetch, onIdentityChange = () => {} }) {
  let busy = false;
  let owner = null;
  const changed = () => Object.assign(new Error("Akun berubah. Muat ulang VirtualPet."), { code: "ACCOUNT_CHANGED" });
  return async function request(action, payload = {}) {
    if (busy) throw new Error("Perintah sebelumnya masih diproses.");
    busy = true;
    try {
      const { data, error } = await getSession();
      const session = data?.session;
      if (error || !session?.access_token || !session.user?.id) {
        onIdentityChange();
        throw changed();
      }
      const userId = session.user.id;
      if (owner && owner !== userId) { onIdentityChange(); throw changed(); }
      const bridge = await fetcher("/api/virtualpet/session", { method: "POST", credentials: "same-origin", cache: "no-store", headers: { Authorization: `Bearer ${session.access_token}` } });
      const body = await bridge.json();
      if (!bridge.ok) throw new Error("Gagal memperbarui sesi VirtualPet. Silakan coba lagi.");
      if (body.userId !== userId) { onIdentityChange(); throw changed(); }
      const result = await actions[action](payload, userId);
      if (!result.ok) {
        if (result.code === "ACCOUNT_CHANGED") { onIdentityChange(); throw changed(); }
        throw new Error(result.error || "Perintah VirtualPet gagal.");
      }
      // Recheck browser identity after await: never paint a previous account's state.
      const current = await getSession();
      if (current.data?.session?.user?.id !== userId || result.userId !== userId) { onIdentityChange(); throw changed(); }
      owner = userId;
      return result.data;
    } finally { busy = false; }
  };
}
