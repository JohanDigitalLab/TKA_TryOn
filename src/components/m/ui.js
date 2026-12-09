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
