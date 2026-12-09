"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const ThemeContext = createContext(null);

const PREFS = new Set(["system", "dark", "light"]);

function systemTheme() {
  if (typeof window === "undefined") return "dark";
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

/** Preferensi "system" dipetakan ke tema nyata light/dark; nilai lain dipakai apa adanya. */
function resolve(preference) {
  if (preference === "light") return "light";
  if (preference === "dark") return "dark";
  return systemTheme();
}

/** Satu sumber kebenaran tema: atribut data, kelas html.dark (Tailwind), dan color-scheme ikut berubah. */
function applyTheme(next) {
  const root = document.documentElement;
  root.dataset.tkaTheme = next;
  root.classList.toggle("dark", next === "dark");
}

export function ThemeProvider({ children }) {
  const [preference, setPreferenceState] = useState("system");
  const [theme, setTheme] = useState("dark");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const saved = window.sessionStorage.getItem("tka-theme");
    const initialPreference = PREFS.has(saved) ? saved : "system";
    const resolved = resolve(initialPreference);
    applyTheme(resolved);
    Promise.resolve().then(() => {
      setPreferenceState(initialPreference);
      setTheme(resolved);
      setReady(true);
    });
  }, []);

  /** Menyimpan preferensi (system|dark|light) lalu menerapkan tema hasil resolusi. */
  const setPreference = useCallback((next) => {
    window.sessionStorage.setItem("tka-theme", next);
    const resolved = resolve(next);
    setPreferenceState(next);
    setTheme(resolved);
    applyTheme(resolved);
  }, []);

  // Selama mode "system" aktif, ikuti perubahan preferensi OS.
  useEffect(() => {
    if (preference !== "system") return undefined;
    const media = window.matchMedia("(prefers-color-scheme: light)");
    const onChange = () => {
      const resolved = resolve("system");
      setTheme(resolved);
      applyTheme(resolved);
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [preference]);

  const toggleTheme = useCallback(() => {
    setPreference(theme === "dark" ? "light" : "dark");
  }, [theme, setPreference]);

  const value = useMemo(() => ({ theme, preference, setPreference, toggleTheme, ready }), [theme, preference, setPreference, toggleTheme, ready]);
  return (
    <ThemeContext.Provider value={value}>
      <div style={{ visibility: ready ? "visible" : "hidden" }}>{children}</div>
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme harus digunakan di dalam ThemeProvider");
  return context;
}
