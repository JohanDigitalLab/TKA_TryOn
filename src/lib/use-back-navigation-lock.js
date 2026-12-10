"use client";

import { useEffect, useRef } from "react";

/**
 * Mengunci tombol Back browser (popstate) dan memberi peringatan beforeunload
 * selama aktivitas berlangsung (pertarungan BossFight, node MapAdventure, atau kuis VirtualPet).
 *
 * Selama terkunci, setiap tekanan Back SELALU ditahan: sentinel history dipasang ulang sehingga
 * posisi tidak pernah berpindah dan onBlocked (toast) dipanggil tiap kali. Saat aktivitas
 * selesai, sentinel sisa dibuang supaya satu tekanan Back langsung kembali ke halaman sebelumnya.
 */
export function useBackNavigationLock(
  locked,
  { lockKey = "tka-game-lock", onBlocked, beforeUnloadMessage } = {},
) {
  const onBlockedRef = useRef(onBlocked);
  // Ref (bukan history.state) menandai sentinel milik instance ini, agar back() sisa
  // hanya dibuang satu kali walau efek berjalan ulang (cleanup + run pada deps yang sama).
  const sentinelOwned = useRef(false);
  useEffect(() => {
    onBlockedRef.current = onBlocked;
  }, [onBlocked]);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const ownsTopEntry = () =>
      sentinelOwned.current && window.history.state?.tkaBackLock === lockKey;
    const dropSentinel = () => {
      if (!ownsTopEntry()) return;
      sentinelOwned.current = false;
      window.history.back();
    };

    if (!locked) {
      // Sentinel sisa dari periode terkunci dibuang agar satu tekanan Back langsung keluar.
      dropSentinel();
      return undefined;
    }

    // State milik router dipertahankan; hanya penanda lock yang ditambahkan.
    const lockState = { ...window.history.state, tkaBackLock: lockKey };
    const lockedHref = window.location.href;
    const pagePath = `${window.location.pathname}${window.location.search}`;
    // Idempoten: remount/re-render tidak boleh menumpuk sentinel.
    if (!sentinelOwned.current) {
      window.history.pushState(lockState, "", lockedHref);
      sentinelOwned.current = true;
    }

    const handlePopState = (event) => {
      if (event.state?.tkaBackLock === lockKey) return; // popstate akibat re-arm/forward
      const currentPath = `${window.location.pathname}${window.location.search}`;
      // Anchor/hash (#review-question-3) adalah navigasi internal: boleh selama path sama.
      if (currentPath === pagePath && window.location.href !== lockedHref) return;
      event.stopImmediatePropagation(); // cegah router Next merender halaman sebelumnya
      // Sentinel selalu dipasang ulang: posisi tidak pernah berpindah,
      // Back berikutnya tetap tertahan dan toast muncul lagi.
      window.history.pushState(lockState, "", lockedHref);
      onBlockedRef.current?.();
    };

    const handleBeforeUnload = (event) => {
      event.preventDefault();
      if (beforeUnloadMessage) {
        event.returnValue = beforeUnloadMessage;
      }
      return beforeUnloadMessage || "";
    };

    window.addEventListener("popstate", handlePopState, true);
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("popstate", handlePopState, true);
      window.removeEventListener("beforeunload", handleBeforeUnload);
      // Lepas lock (atau unmount): buang sentinel milik lock ini, tanpa menyentuh entri router.
      dropSentinel();
    };
  }, [locked, lockKey, beforeUnloadMessage]);
}
