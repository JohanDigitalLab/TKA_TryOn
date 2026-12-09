"use client";

import { useEffect, useRef } from "react";

/**
 * Mengunci tombol Back browser (popstate) dan memberi peringatan beforeunload
 * selama aktivitas berlangsung (pertarungan BossFight, node MapAdventure, atau kuis VirtualPet).
 */
export function useBackNavigationLock(
  locked,
  { lockKey = "tka-game-lock", onBlocked, beforeUnloadMessage } = {},
) {
  const onBlockedRef = useRef(onBlocked);
  useEffect(() => {
    onBlockedRef.current = onBlocked;
  }, [onBlocked]);

  useEffect(() => {
    if (!locked || typeof window === "undefined") return;

    const lockState = { tkaBackLock: lockKey };
    const pagePath = `${window.location.pathname}${window.location.search}`;
    // Entri sentinel: posisi "saat ini" selalu entri ini selama terkunci.
    window.history.pushState(lockState, "", window.location.href);

    // Hash seperti #review-question-3 adalah navigasi internal pada halaman yang
    // sama. Biarkan anchor review menggulir di dalam modal; hanya perpindahan
    // pathname/query yang perlu diblokir saat aktivitas masih berjalan.
    const handlePopState = (event) => {
      if (event.state?.tkaBackLock === lockKey) return; // popstate akibat go(1)/forward
      const currentPath = `${window.location.pathname}${window.location.search}`;
      if (currentPath === pagePath) return;
      event.stopImmediatePropagation(); // cegah router Next merender halaman sebelumnya
      window.history.go(1);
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
    };
  }, [locked, lockKey, beforeUnloadMessage]);
}
