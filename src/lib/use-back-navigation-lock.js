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
    // Entri sentinel: posisi "saat ini" selalu entri ini selama terkunci.
    window.history.pushState(lockState, "", window.location.href);

    // Jangan push entri baru saat Back ditekan: Chrome melewati entri yang dibuat
    // tanpa interaksi pengguna, sehingga Back kedua lolos. Sebaliknya, maju
    // satu langkah (go(1)) kembali ke entri sentinel yang sama, berapa kali pun Back ditekan.
    const handlePopState = (event) => {
      if (event.state?.tkaBackLock === lockKey) return; // popstate akibat go(1)/forward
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
