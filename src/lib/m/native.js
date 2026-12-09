// Jembatan ke fitur native Capacitor (aman dipanggil di browser: semua no-op).
import { Capacitor, registerPlugin } from "@capacitor/core";

const ExamSecure = registerPlugin("ExamSecure");

export const isNative = () => Capacitor.isNativePlatform();

/** FLAG_SECURE: blok screenshot & rekam layar (hanya Android native). */
export async function setExamSecure(enabled) {
  if (!isNative()) return;
  try {
    if (enabled) await ExamSecure.enable();
    else await ExamSecure.disable();
  } catch {
    // Plugin belum tersedia pada build lama; jangan menghentikan ujian.
  }
}

/** Dengarkan app masuk/keluar latar (native). Mengembalikan fungsi pelepas. */
export async function onAppActiveChange(callback) {
  if (!isNative()) return () => {};
  try {
    const { App } = await import("@capacitor/app");
    const handle = await App.addListener("appStateChange", ({ isActive }) => callback(isActive));
    return () => handle.remove();
  } catch {
    return () => {};
  }
}

/** Tombol Back perangkat (native). */
export async function onBackButton(callback) {
  if (!isNative()) return () => {};
  try {
    const { App } = await import("@capacitor/app");
    const handle = await App.addListener("backButton", () => callback());
    return () => handle.remove();
  } catch {
    return () => {};
  }
}
