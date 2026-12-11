"use client";

import { useState, useSyncExternalStore } from "react";

const STORAGE_KEY = "m:last-random-index";
let lastKnownIndex = null;

function readSavedIndex(count) {
  if (lastKnownIndex !== null && lastKnownIndex >= 0 && lastKnownIndex < count) {
    return lastKnownIndex;
  }
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    const parsed = Number.parseInt(raw, 10);
    if (Number.isInteger(parsed) && parsed >= 0 && parsed < count) {
      lastKnownIndex = parsed;
      return parsed;
    }
  } catch {
    // Abaikan jika sessionStorage tidak tersedia.
  }
  return 0;
}

function saveIndex(index) {
  lastKnownIndex = index;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, String(index));
  } catch {
    // Abaikan jika sessionStorage tidak tersedia.
  }
}

function createRandomStore(count) {
  let value = null;
  return {
    subscribe: () => () => {
      value = null;
    },
    get: () => {
      if (value === null) {
        // Saat offline, pertahankan logo terakhir agar tidak memuat gambar baru yang belum di-cache.
        if (typeof navigator !== "undefined" && navigator.onLine === false) {
          value = readSavedIndex(count);
        } else {
          value = Math.floor(Math.random() * count);
          saveIndex(value);
        }
      }
      return value;
    },
  };
}

/**
 * Indeks acak 0..count-1 yang aman untuk prerender (Cache Components): server selalu 0, acak baru dipilih di klien
 * saat online, dan dipilih ulang setiap kali halaman ditampilkan kembali (kecuali saat offline).
 */
export default function useRandomIndex(count) {
  const [store] = useState(() => createRandomStore(count));
  return useSyncExternalStore(store.subscribe, store.get, () => 0);
}
