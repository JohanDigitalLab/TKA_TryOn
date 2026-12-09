"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, PawPrint } from "lucide-react";
import useVirtualpetRoom from "@/components/student/virtualpet/useVirtualpetRoom";
import { PetIllustration } from "@/components/student/virtualpet/VirtualPetRoom";
import { VirtualpetAnswerReview } from "@/components/student/virtualpet/VirtualpetQuiz";
import AccessGate from "@/components/m/access-gate";
import PetQuiz from "@/components/m/pet-quiz";
import { Card, Notice } from "@/components/m/ui";
import {
  ITEM_TABS,
  QUIZ_MODES,
  RESCUE_MODE,
  SPECIES,
  feedMessage,
  isFainted,
  itemsForTab,
  levelProgress,
  rewardLines,
  speciesMeta,
  statusMeta,
  totalItems,
} from "@/lib/m/pet.mjs";

function Sheet({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/50" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(event) => event.stopPropagation()} className="max-h-[85%] w-full space-y-3 overflow-y-auto rounded-t-3xl bg-white p-4 pb-[max(env(safe-area-inset-bottom),16px)]">
        <h2 className="text-base font-extrabold">{title}</h2>
        {children}
      </div>
    </div>
  );
}

function Meter({ label, value, tone }) {
  const safe = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <div>
      <div className="flex justify-between text-[11px] text-slate-500"><span>{label}</span><span>{safe} / 100</span></div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-label={label} aria-valuenow={safe} aria-valuemin={0} aria-valuemax={100}>
        <div className={`h-full rounded-full ${tone}`} style={{ width: `${safe}%` }} />
      </div>
    </div>
  );
}

function Adopt({ run, busy }) {
  const [species, setSpecies] = useState(SPECIES[0].id);
  const [name, setName] = useState("");
  const trimmed = name.trim();
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold">Kenalan dengan sahabat barumu</h1>
      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Pilih sahabat">
        {SPECIES.map((item) => (
          <button key={item.id} type="button" role="radio" aria-checked={species === item.id} onClick={() => setSpecies(item.id)} className={`rounded-3xl border-2 p-3 text-center ${species === item.id ? "border-indigo-600 bg-indigo-50" : "border-slate-200 bg-white"}`}>
            <span className="mx-auto block h-16 w-20"><PetIllustration species={item.id} status="normal" small /></span>
            <span className="mt-1 block text-xs font-extrabold">{item.name}</span>
          </button>
        ))}
      </div>
      <p className="text-xs text-slate-500">{speciesMeta(species).tagline}</p>
      <label className="block text-sm font-semibold">
        Nama panggilan sahabatmu
        <input value={name} onChange={(event) => setName(event.target.value)} maxLength={50} className="mt-1 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-base outline-none focus:border-indigo-500" />
      </label>
      <button type="button" disabled={!trimmed || busy} onClick={() => run("adopt", { pet_type: species, pet_name: trimmed })} className="w-full rounded-full bg-indigo-600 px-5 py-3 text-base font-bold text-white disabled:bg-slate-300">
        {busy ? "Memproses…" : "Mulai persahabatan"}
      </button>
    </div>
  );
}

function Room() {
  const { pet, loaded, session, busy, error, tips, updateTips, dismissTips, result, dismissResult, run } = useVirtualpetRoom();
  const [sheet, setSheet] = useState(null);
  const [tab, setTab] = useState(ITEM_TABS[0]);
  const [toast, setToast] = useState("");
  const [hideTipsNext, setHideTipsNext] = useState(false);
  const [reviewing, setReviewing] = useState(false);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(""), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  if (!loaded) {
    return error ? (
      <div className="space-y-3 py-6 text-center">
        <Notice tone="error">{error}</Notice>
        <button type="button" onClick={() => run("bootstrap")} className="w-full rounded-full bg-indigo-600 px-5 py-3 text-sm font-bold text-white">Coba lagi</button>
      </div>
    ) : (
      <p role="status" className="py-10 text-center text-sm text-slate-500">Memuat ruangan…</p>
    );
  }

  if (!pet) return <Adopt run={run} busy={busy} />;
  if (session) return <PetQuiz key={session.attempt_id} session={session} run={run} busy={busy} error={error} />;

  const meta = statusMeta(pet.status);
  const fainted = isFainted(pet);
  const progress = levelProgress(pet.xp);
  const species = speciesMeta(pet.species);
  const count = totalItems(pet.inventory);

  async function feed(item) {
    if (busy || item.count < 1) return;
    const data = await run("feed", { item: item.id });
    if (data) setToast(feedMessage(item.id));
  }

  function closeResult() {
    setReviewing(false);
    dismissResult();
  }

  async function start(scenario) {
    setSheet(null);
    await run("start", { scenario });
  }

  return (
    <div className="space-y-4">
      <div className="mb-3 flex items-center gap-3">
        <span className="rounded-2xl bg-[#799261] p-2.5 text-white shadow-lg shadow-[#799261]/25">
          <PawPrint size={24} aria-hidden="true" />
        </span>
        <div>
          <h1 className="text-xl font-black tracking-tight">Sahabat Virtual</h1>
          <p className="text-[10px] font-extrabold uppercase tracking-[0.25em] text-[#66834e]">Rawat sahabat belajarmu.</p>
        </div>
      </div>
      {error && <Notice tone="error">{error}</Notice>}

      <Card className="mt-6 space-y-3 !p-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold">Ruang nyaman</h2>
          <button type="button" onClick={() => setSheet("bag")} className="relative min-h-10 rounded-xl bg-indigo-100 px-3 text-xs font-bold text-indigo-700">
            🎒 Tas{count > 0 && <span className="absolute -right-1 -top-1 rounded-full bg-indigo-600 px-1.5 text-[10px] text-white">{count}</span>}
          </button>
        </div>
        <div className="relative flex min-h-52 flex-col items-center justify-center rounded-2xl bg-gradient-to-b from-amber-100 via-pink-50 to-violet-200 p-3">
          <p className="mb-2 rounded-2xl bg-white px-3 py-1.5 text-center text-xs font-semibold shadow-sm" role="status">{meta.bubble}</p>
          <div className="h-48 w-60">
            <PetIllustration species={pet.species} status={fainted ? "fainted" : pet.status} />
          </div>
        </div>
        <div className="space-y-2">
          <Meter label="Minum" value={pet.hydration} tone="bg-sky-500" />
          <Meter label="Makan" value={pet.hunger} tone="bg-amber-500" />
          <Meter label="Bahagia" value={pet.happiness} tone="bg-pink-500" />
        </div>
        {fainted && <p className="text-xs font-bold text-rose-700">{pet.name} pingsan! Perlu penyelamatan.</p>}
      </Card>

      <Card>
        <div className="flex items-center gap-3">
          <span className="size-12 shrink-0"><PetIllustration species={pet.species} status={fainted ? "fainted" : pet.status} small /></span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-extrabold">{pet.name}</p>
            <p className="truncate text-xs text-slate-500">{species.name} · Sahabat belajarmu</p>
          </div>
          <span className="rounded-lg bg-indigo-100 px-2 py-0.5 text-xs font-bold text-indigo-700">Level {progress.level}</span>
        </div>
        <span className={`mt-2 inline-block rounded-lg px-2 py-0.5 text-[11px] font-bold ${meta.chip}`}>{meta.label}</span>
        <div className="mt-2 flex justify-between text-[11px] text-slate-500"><span>Tumbuh bersama</span><span>{progress.into} / {progress.of} XP</span></div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-indigo-600" style={{ width: `${(progress.into / progress.of) * 100}%` }} /></div>
      </Card>

      <div className="rounded-3xl bg-gradient-to-br from-pink-500 to-violet-500 p-4 text-white">
        <p className="text-sm font-extrabold">Ilmu untukmu, hadiah untuk sahabatmu.</p>
        <div className="mt-3 flex gap-2">
          <button type="button" onClick={() => setSheet("bag")} className="min-h-11 flex-1 rounded-full bg-white px-3 text-sm font-bold text-violet-600">Buka tas ({count})</button>
          {fainted ? (
            <button type="button" disabled={busy} onClick={() => start(RESCUE_MODE.id)} className="min-h-11 flex-1 rounded-full bg-rose-600 px-3 text-sm font-bold text-white disabled:opacity-60">Misi Penyelamatan</button>
          ) : (
            <button type="button" disabled={busy} onClick={() => setSheet("quiz")} className="min-h-11 flex-1 rounded-full bg-white/25 px-3 text-sm font-bold disabled:opacity-60">Ayo belajar</button>
          )}
        </div>
      </div>

      {toast && <div role="status" className="fixed inset-x-4 bottom-24 z-40 rounded-2xl bg-slate-900 px-4 py-3 text-center text-sm text-white shadow-lg">{toast}</div>}

      {sheet === "bag" && (
        <Sheet title="Tas perbekalan" onClose={() => setSheet(null)}>
          <div className="flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="tablist" aria-label="Kategori item">
            {ITEM_TABS.map((entry) => (
              <button key={entry} type="button" role="tab" aria-selected={tab === entry} onClick={() => setTab(entry)} className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold ${tab === entry ? "bg-indigo-600 text-white" : "bg-indigo-100 text-indigo-700"}`}>{entry}</button>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {itemsForTab(tab, pet.inventory).map((item) => (
              <button key={item.id} type="button" disabled={busy || item.count < 1} onClick={() => feed(item)} aria-label={`${item.name}, ${item.count} tersedia. ${item.benefit}`} className={`rounded-2xl border border-slate-200 p-2 text-center ${item.count < 1 ? "opacity-40" : "active:bg-indigo-50"}`}>
                <span className="block text-3xl" aria-hidden="true">{item.emoji}</span>
                <span className="block text-[11px] font-bold">{item.name}</span>
                <span className="block text-[10px] text-slate-500">×{item.count}</span>
              </button>
            ))}
          </div>
          <p className="text-center text-[11px] text-slate-500">Ketuk item untuk memberi ke {pet.name}. Item didapat dari kuis.</p>
          <button type="button" onClick={() => setSheet("quiz")} className="w-full rounded-full bg-indigo-600 px-5 py-3 text-sm font-bold text-white">Ayo belajar</button>
        </Sheet>
      )}

      {sheet === "quiz" && (
        <Sheet title="Belajar dengan sahabatmu" onClose={() => setSheet(null)}>
          {QUIZ_MODES.map((mode) => (
            <button key={mode.id} type="button" onClick={() => start(mode.id)} className="flex w-full items-center gap-3 rounded-3xl border border-slate-200 bg-white p-3.5 text-left active:bg-slate-50">
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-extrabold">{mode.label} · {mode.count} soal</span>
                <span className="block text-xs text-slate-500">Hadiah: {mode.reward}</span>
              </span>
              <span aria-hidden="true">›</span>
            </button>
          ))}
          <p className="text-center text-[11px] text-slate-500">Tanpa batas waktu · lulus minimal 80%</p>
        </Sheet>
      )}

      {result && (
        <Sheet title={result.passed ? "Misi berhasil!" : "Terus semangat belajar!"} onClose={closeResult}>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-2xl bg-slate-50 p-2"><p className="text-lg font-extrabold">{result.correct}</p><p className="text-[11px] text-slate-500">Benar</p></div>
            <div className="rounded-2xl bg-slate-50 p-2"><p className="text-lg font-extrabold">{result.total}</p><p className="text-[11px] text-slate-500">Soal</p></div>
            <div className="rounded-2xl bg-slate-50 p-2"><p className="text-lg font-extrabold">{Number(result.score ?? 0).toFixed(0)}</p><p className="text-[11px] text-slate-500">Skor</p></div>
          </div>
          {result.passed && rewardLines(result.rewards).length > 0 && (
            <p className="rounded-2xl bg-emerald-50 p-3 text-center text-sm font-bold text-emerald-700">🎁 {rewardLines(result.rewards).join(" · ")}</p>
          )}
          {!result.passed && <p className="text-center text-xs text-slate-500">Lulus minimal 80%. Coba lagi, ya!</p>}
          {result.review && (
            <button type="button" onClick={() => setReviewing(true)} className="w-full rounded-full border-2 border-indigo-600 px-5 py-3 text-sm font-bold text-indigo-600">
              Review jawaban
            </button>
          )}
          <button type="button" onClick={closeResult} className="w-full rounded-full bg-indigo-600 px-5 py-3 text-sm font-bold text-white">Kembali ke Ruangan</button>
        </Sheet>
      )}

      {result && reviewing && result.review && (
        <div role="dialog" aria-modal="true" aria-label="Review hasil kuis" className="fixed inset-0 z-[60] overflow-y-auto bg-white p-4 pt-[max(env(safe-area-inset-top),16px)]">
          <VirtualpetAnswerReview records={result.review.records} />
          <button type="button" onClick={() => setReviewing(false)} className="mb-6 mt-4 w-full rounded-full bg-indigo-600 px-5 py-3 text-sm font-bold text-white">Tutup review</button>
        </div>
      )}

      {tips && (
        <Sheet title="Tips sahabat virtual" onClose={dismissTips}>
          <p className="text-sm">{tips.message}</p>
          <label className="flex items-center gap-2 text-xs font-semibold">
            <input type="checkbox" checked={hideTipsNext} onChange={(event) => setHideTipsNext(event.target.checked)} className="size-4 accent-indigo-600" />
            Jangan tampilkan lagi
          </label>
          <button
            type="button"
            onClick={async () => {
              if (hideTipsNext) await updateTips(true);
              dismissTips();
            }}
            className="w-full rounded-full bg-indigo-600 px-5 py-3 text-sm font-bold text-white"
          >
            Lanjutkan
          </button>
        </Sheet>
      )}
    </div>
  );
}

export default function MobilePet() {
  return (
    <div className="space-y-3">
      <Link href="/m/aktivitas" className="flex min-h-11 items-center gap-1 text-sm font-bold text-indigo-600">
        <ChevronLeft size={18} aria-hidden="true" />
        Aktivitas
      </Link>
      <AccessGate feature="GAMIFICATION">
        <Room />
      </AccessGate>
    </div>
  );
}
