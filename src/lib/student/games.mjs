// Selective adaptation of wyogap 3708f8e. No gameplay activation contract exists here.
export const GAMES = Object.freeze([
  { id: "bossfight", href: "/student/fightboss", title: "Boss Fight", description: "Arena pertarungan soal melawan boss.", blocker: "Guard akun aktif BossFight dan respons soal tanpa kunci wajib diperbaiki dan ditinjau." },
  { id: "mapadventure", href: "/student/mapadventure", title: "Petualangan Peta Materi", description: "Pulau materi, latihan, dan tantangan gatekeeper.", blocker: "Kontrak mapadventure, ownership, reward atomik dan kompatibilitas engine owner belum terverifikasi pada branch ini." },
  { id: "virtualpet", href: "/student/virtualpet", title: "Sahabat Virtual", description: "Rawat sahabat virtual melalui kegiatan belajar.", blocker: "Pool aktif VirtualPet baseline membocorkan kunci jawaban; penilaian dan feedback harus sepenuhnya di server." },
]);
export const gameById = id => GAMES.find(game => game.id === id);
export function unavailableGame(id) {
  const game = gameById(id);
  if (!game) throw new Error("Game tidak dikenal.");
  return { game: id, state: "unavailable", playable: false, message: `Gameplay belum tersedia. ${game.blocker} Minta administrator menelaah kontrak, permission dan skema sebelum aktivasi. Tidak ada progres, skor atau reward yang diubah.` };
}
// Status-only allowlist: even a future/unexpected success response cannot enable gameplay.
export function gameStatusResponse(body, id) {
  if (body?.game !== id || body?.state !== "unavailable" || body?.playable !== false) throw new Error("Respons status game tidak terverifikasi. Gameplay tetap diblokir.");
  return unavailableGame(id);
}
// Answer transport only, never grading or accepting client score/reward/user IDs.
export function gameAnswer(question, selection) {
  if (!question?.id || !["PG_TUNGGAL", "PGK_MA", "PGK_KATEGORI"].includes(question.type)) throw new Error("Soal tidak valid.");
  if (question.type === "PGK_KATEGORI") {
    const entries = (question.category_items || []).map(item => {
      const value = selection?.[item.item_number];
      const labels = String(item.category_label || "").split(/\s*[/|;]\s*/).filter(Boolean);
      if (!labels.includes(value)) throw new Error("Lengkapi kategori jawaban.");
      return [item.item_number, value];
    });
    if (!entries.length) throw new Error("Kategori tidak tersedia.");
    return { question_id: question.id, answer_payload: { category_answers: Object.fromEntries(entries) } };
  }
  const codes = Array.isArray(selection) ? selection : [selection];
  const allowed = new Set((question.options || []).map(option => option.option_code));
  if (!codes.length || (question.type === "PG_TUNGGAL" && codes.length !== 1) || new Set(codes).size !== codes.length || codes.some(code => !allowed.has(code))) throw new Error("Pilihan jawaban tidak valid.");
  return { question_id: question.id, answer_payload: { option_codes: [...codes].sort() } };
}
