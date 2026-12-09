// Logika murni Sahabat Virtual mobile (katalog item, status, adaptor soal kuis).
import { getCategoryOptions, normalizeType } from "../student/exam.js";

export const ITEMS = [
  { id: "water", emoji: "💧", name: "Air segar", category: "Makan & minum", benefit: "+30 Minum" },
  { id: "rice", emoji: "🍙", name: "Nasi hangat", category: "Makan & minum", benefit: "+30 Makan" },
  { id: "apple", emoji: "🍎", name: "Apel manis", category: "Snack", benefit: "+10 Makan, Minum & Bahagia" },
  { id: "donut", emoji: "🍩", name: "Donat stroberi", category: "Snack", benefit: "+15 Makan & Bahagia" },
  { id: "cake", emoji: "🍰", name: "Kue pelangi", category: "Snack", benefit: "+20 Makan & Bahagia" },
  { id: "vitamin", emoji: "💊", name: "Vitamin sehat", category: "Perawatan", benefit: "+5 Makan, Minum & Bahagia" },
];

export const ITEM_TABS = ["Semua item", "Makan & minum", "Snack", "Perawatan"];

export const SPECIES = [
  { id: "capybara", name: "Kapybara", emoji: "🐹", tagline: "Si santai yang selalu menemanimu" },
  { id: "bear", name: "Beruang Madu", emoji: "🐻", tagline: "Hangat, manis, dan suka belajar" },
  { id: "cat", name: "Kucing Oranye", emoji: "🐱", tagline: "Si aktif dengan sejuta tingkah" },
];

export const STATUS = {
  happy: { label: "Bahagia banget", bubble: "Bersamamu, belajar jadi seru!", chip: "bg-emerald-100 text-emerald-700", attention: false },
  normal: { label: "Nyaman & tenang", bubble: "Senang kamu ada di sini ♡", chip: "bg-sky-100 text-sky-700", attention: false },
  hungry_thirsty: { label: "Butuh perhatian", bubble: "Boleh minta makan dan minum?", chip: "bg-amber-100 text-amber-700", attention: true },
  sick: { label: "Sedang kurang sehat", bubble: "Aku butuh vitamin dan istirahat…", chip: "bg-rose-100 text-rose-700", attention: true },
  fainted: { label: "Pingsan, perlu penyelamatan", bubble: "Bantu aku bangun lagi, ya…", chip: "bg-rose-100 text-rose-700", attention: true },
};

export const QUIZ_MODES = [
  { id: "KUIZ", label: "Kuis", count: 5, reward: "Air +1, Nasi +1, XP +1" },
  { id: "HOTS", label: "HOTS", count: 5, reward: "2 snack acak, XP +5" },
];
export const RESCUE_MODE = { id: "PENYELAMATAN", label: "Misi Penyelamatan", count: 10, reward: "Makan & Minum +50, XP +2" };

export function statusMeta(status) {
  return STATUS[status] || STATUS.normal;
}

export function isFainted(pet) {
  return Boolean(pet) && (pet.status === "fainted" || pet.hydration === 0 || pet.hunger === 0);
}

/** Kartu status di Beranda hanya tampil bila sahabat butuh perhatian. */
export function needsAttention(pet) {
  return Boolean(pet) && (isFainted(pet) || statusMeta(pet.status).attention);
}

export function speciesMeta(id) {
  return SPECIES.find((item) => item.id === id) || SPECIES[0];
}

export function levelProgress(xp) {
  const value = Math.max(0, Math.floor(Number(xp) || 0));
  return { level: Math.floor(value / 10), into: value % 10, of: 10 };
}

export function totalItems(inventory) {
  return ITEMS.reduce((sum, item) => sum + Math.max(0, Number(inventory?.[item.id]) || 0), 0);
}

/** Item pada tab terpilih, lengkap dengan jumlah yang dimiliki. */
export function itemsForTab(tab, inventory) {
  return ITEMS.filter((item) => tab === "Semua item" || item.category === tab).map((item) => ({
    ...item,
    count: Math.max(0, Number(inventory?.[item.id]) || 0),
  }));
}

export function feedMessage(itemId) {
  const item = ITEMS.find((entry) => entry.id === itemId);
  return item ? `${item.name} diberikan — ${item.benefit}` : "";
}

/** Samakan soal kuis dengan bentuk yang dipakai ExamQuestion. */
export function adaptQuestion(question) {
  const items = Array.isArray(question.category_items) ? question.category_items : [];
  const stimulus = question.stimulus;
  return {
    id: question.id,
    type: normalizeType(question.type),
    text: question.text || "",
    stimulus: stimulus ? stimulus.content_text || stimulus.title || "" : "",
    stimulusImage: stimulus?.file_url || "",
    options: Array.isArray(question.options) ? question.options : [],
    items,
    categoryOptions: getCategoryOptions(items),
  };
}

const REWARD_LABELS = [
  ["water", "Air"],
  ["rice", "Nasi"],
  ["apple", "Apel"],
  ["donut", "Donat"],
  ["cake", "Kue"],
  ["vitamin", "Vitamin"],
  ["hunger", "Makan"],
  ["hydration", "Minum"],
  ["pet_xp", "XP sahabat"],
  ["profile_xp", "XP profil"],
];

export function rewardLines(rewards) {
  return REWARD_LABELS.map(([key, label]) => ({ label, value: Number(rewards?.[key]) || 0 }))
    .filter((entry) => entry.value > 0)
    .map((entry) => `${entry.label} +${entry.value}`);
}
