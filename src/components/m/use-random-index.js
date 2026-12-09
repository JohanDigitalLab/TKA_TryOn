"use client";

import { useState, useSyncExternalStore } from "react";

function createRandomStore(count) {
  let value = null;
  return {
    subscribe: () => () => {
      value = null;
    },
    get: () => {
      if (value === null) value = Math.floor(Math.random() * count);
      return value;
    },
  };
}

/**
 * Indeks acak 0..count-1 yang aman untuk prerender (Cache Components): server selalu 0, acak baru dipilih di klien,
 * dan dipilih ulang setiap kali halaman ditampilkan kembali (langganan dilepas saat halaman disembunyikan).
 */
export default function useRandomIndex(count) {
  const [store] = useState(() => createRandomStore(count));
  return useSyncExternalStore(store.subscribe, store.get, () => 0);
}
