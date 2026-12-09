import { assignmentAvailability } from "../school/assignments.mjs";

/** Tambahkan status ketersediaan; urutan: bisa dikerjakan (tenggat terdekat), lalu lainnya (tenggat terdekat dulu). */
export function prepareAssignments(items, now = Date.now()) {
  const list = (Array.isArray(items) ? items : []).map((item) => ({ ...item, availability: assignmentAvailability(item, now) }));
  const due = (item) => {
    const value = Date.parse(item.due_at);
    return Number.isFinite(value) ? value : Infinity;
  };
  return list.sort((a, b) => Number(b.availability.canStart) - Number(a.availability.canStart) || due(a) - due(b));
}

/** Tugas untuk Beranda (maks. `limit`): yang bisa dikerjakan lebih dulu, lalu yang terjadwal. */
export function homeAssignments(items, now = Date.now(), limit = 3) {
  return prepareAssignments(items, now)
    .filter((item) => item.availability.canStart || item.availability.label === "Terjadwal")
    .slice(0, limit);
}

export function assignmentHref(item) {
  return `/m/ujian?assignmentId=${encodeURIComponent(item.id)}`;
}

export function formatDue(value) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "-";
  return date.toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
}
