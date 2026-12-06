"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";

const AdminToastContext = createContext(null);

const STYLE_BY_TYPE = {
  error: "border-red-200 bg-red-50 text-red-800",
  warning: "border-amber-200 bg-amber-50 text-amber-900",
  success: "border-emerald-200 bg-emerald-50 text-emerald-800",
  info: "border-blue-200 bg-blue-50 text-blue-800",
};

const ICON_BY_TYPE = {
  error: "!",
  warning: "⚠",
  success: "✓",
  info: "i",
};

const NOOP_TOAST = {
  notify: () => {},
  error: () => {},
  warning: () => {},
  success: () => {},
  info: () => {},
  dismiss: () => {},
};

export function AdminToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const seqRef = useRef(0);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(
    (message, type = "info", durationMs) => {
      const text = String(message || "").trim();
      if (!text) return;
      const id = ++seqRef.current;
      const resolvedType = STYLE_BY_TYPE[type] ? type : "info";
      const ttl = durationMs ?? (resolvedType === "error" ? 7000 : 5000);
      setToasts((prev) => [...prev.slice(-4), { id, message: text, type: resolvedType }]);
      if (ttl > 0) {
        setTimeout(() => {
          setToasts((prev) => prev.filter((item) => item.id !== id));
        }, ttl);
      }
    },
    []
  );

  const api = useMemo(
    () => ({
      notify,
      error: (msg, ttl) => notify(msg, "error", ttl),
      warning: (msg, ttl) => notify(msg, "warning", ttl),
      success: (msg, ttl) => notify(msg, "success", ttl),
      info: (msg, ttl) => notify(msg, "info", ttl),
      dismiss,
    }),
    [notify, dismiss]
  );

  return (
    <AdminToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed right-4 top-4 z-[100] flex w-full max-w-sm flex-col gap-2"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role={toast.type === "error" ? "alert" : "status"}
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg ${STYLE_BY_TYPE[toast.type]}`}
          >
            <span
              aria-hidden="true"
              className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current text-xs font-bold"
            >
              {ICON_BY_TYPE[toast.type]}
            </span>
            <p className="min-w-0 flex-1 break-words font-medium leading-5 text-slate-800">
              {toast.message}
            </p>
            <button
              type="button"
              aria-label="Tutup notifikasi"
              onClick={() => dismiss(toast.id)}
              className="shrink-0 rounded px-1 text-xs font-bold opacity-70 hover:opacity-100"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </AdminToastContext.Provider>
  );
}

export function useAdminToast() {
  return useContext(AdminToastContext) || NOOP_TOAST;
}
