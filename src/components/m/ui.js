import { useEffect } from "react";
import { levelMeta } from "@/lib/m/student-data.mjs";

export function LevelChip({ level }) {
  const meta = levelMeta(level);
  return <span className={`inline-block whitespace-nowrap rounded-lg px-2 py-0.5 text-[11px] font-bold ${meta.chip}`}>{meta.label}</span>;
}

export function SectionTitle({ children, action }) {
  return (
    <div className="flex items-center justify-between">
      <h2 className="text-sm font-extrabold">{children}</h2>
      {action}
    </div>
  );
}

export function Card({ className = "", children, ...rest }) {
  return (
    <div className={`rounded-3xl border border-slate-200 bg-white p-3.5 ${className}`} {...rest}>
      {children}
    </div>
  );
}

export function Notice({ tone = "info", children }) {
  const tones = {
    info: "bg-indigo-50 text-indigo-800",
    warn: "bg-amber-50 text-amber-800",
    error: "bg-rose-50 text-rose-700",
  };
  return (
    <p role={tone === "error" ? "alert" : "status"} className={`rounded-2xl px-3 py-2 text-sm ${tones[tone]}`}>
      {children}
    </p>
  );
}

// Warna toast memakai nilai arbitrer (bukan kelas palet Tailwind) agar tidak ikut
// ditimpa aturan html.dark portal: toast adalah permukaan opacity penuh dengan kontras sedang,
// terbaca sama baik di mode terang maupun gelap.
const TOAST_TONES = {
  info: "bg-[#1E293B] text-[#E7EDF5] border border-[#334155]",
  warn: "bg-[#FBF3DD] text-[#6E5313] border border-[#E7D5A7]",
  error: "bg-[#FBEAEA] text-[#8A2F2F] border border-[#EFCFCF]",
};

/**
 * Pesan sementara di bawah-tengah layar (di atas bottom nav). Auto-dismiss, bisa ditutup,
 * dan boleh menyertakan tautan (mis. "Lanjutkan latihan yang ada").
 */
export function Toast({ tone = "info", children, onDismiss, duration = 5000, className = "" }) {
  useEffect(() => {
    if (!onDismiss) return undefined;
    const timer = setTimeout(onDismiss, duration);
    return () => clearTimeout(timer);
  }, [onDismiss, duration, children]);
  return (
    <div
      role="presentation"
      className={`pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+76px)] z-[80] flex justify-center px-4 ${className}`}
    >
      <div
        role={tone === "error" ? "alert" : "status"}
        className={`pointer-events-auto flex max-w-[calc(100vw-2rem)] items-center gap-2 rounded-2xl px-4 py-3 text-center text-sm font-semibold shadow-xl ${TOAST_TONES[tone]}`}
      >
        <span>{children}</span>
        {onDismiss && (
          <button type="button" onClick={onDismiss} aria-label="Tutup pesan" className="shrink-0 text-lg leading-none opacity-80">
            ×
          </button>
        )}
      </div>
    </div>
  );
}
