"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { getTimeGreeting } from "@/lib/student/greeting.mjs";
import { loadStudentDashboard, loadDashboardHistory, studentContext } from "@/lib/student/dashboard.mjs";
import StudentActionTables from "@/components/student/action-tables";
import { SubscriptionPlans } from "@/components/student/subscription-plans";
import LearningAccess from "@/components/learning-access";
import PortalHeader from "@/components/portal-header";
import { GAMES } from "@/lib/student/games.mjs";

function subscribeToClock(onChange) {
  const timer = window.setInterval(onChange, 30_000);
  window.addEventListener("focus", onChange);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    window.clearInterval(timer);
    window.removeEventListener("focus", onChange);
    document.removeEventListener("visibilitychange", onChange);
  };
}

const getGreetingSnapshot = () => getTimeGreeting();
const getServerGreetingSnapshot = () => "Selamat Datang";

const services = [
  {
    code: "tryout",
    title: "Simulasi TKA",
    description: "Kerjakan simulasi ujian dengan tampilan CBT, batas waktu, navigasi soal, dan mekanisme pengerjaan terstruktur.",
    status: "MULAI SIMULASI",
    href: "/student/tryout",
  },
  {
    code: "exercise",
    title: "Latihan Soal",
    description: "Latihan berdasarkan jenjang pendidikan, mata pelajaran, dan kompetensi yang diujikan.",
    status: "MULAI LATIHAN",
    href: "/student/exercise",
  },
  {
    code: "review",
    title: "Hasil dan Evaluasi",
    description: "Lihat hasil pengerjaan dan identifikasi kompetensi yang perlu ditingkatkan.",
    status: "LIHAT HASIL",
    href: "/student/results",
  },
];

function formatAttemptDate(value) {
  if (!value) return "";
  return new Date(value).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
}

export default function StudentDashboard({ showPlans = false } = {}) {
  const router = useRouter();
  const greeting = useSyncExternalStore(subscribeToClock, getGreetingSnapshot, getServerGreetingSnapshot);
  const [profile, setProfile] = useState(null);
  const [activeAttempts, setActiveAttempts] = useState([]);
  const [history, setHistory] = useState([]);
  const [showAllHistory, setShowAllHistory] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [signingOut, setSigningOut] = useState(false);
  const [retry, setRetry] = useState(0);
  const context = studentContext(profile);
  const subscriptionMode = context.showPlans;

  useEffect(() => {
    let mounted = true;

    async function loadDashboard() {
      setLoading(true);
      setError("");
      setShowAllHistory(false);
      try {
        const { data: userData, error: userError } = await supabase.auth.getUser();
        if (userError) throw userError;
        if (!userData.user) {
          router.replace("/");
          return;
        }

        const dashboard = await loadStudentDashboard(supabase, userData.user);
        if (!mounted) return;
        setProfile(dashboard.profile);
        setActiveAttempts(dashboard.activeAttempts);
        setHistory(dashboard.history);
        setError(dashboard.context.missing ? "Profil belum tersedia. Hubungi pengelola untuk melengkapi profil akun; tidak ada profil baru yang dibuat otomatis." : dashboard.errors.join(" · "));
      } catch (err) {
        if (mounted) setError(err.message || "Dashboard belum berhasil dimuat.");
      } finally {
        if (mounted) setLoading(false);
      }
    }

    void loadDashboard();
    return () => { mounted = false; };
  }, [router, retry]);

  async function toggleHistory() {
    if (historyLoading) return;
    const nextShowAll = !showAllHistory;
    setHistoryLoading(true);
    setHistoryError("");
    try {
      setHistory(await loadDashboardHistory(supabase, nextShowAll));
      setShowAllHistory(nextShowAll);
    } catch (err) {
      setHistoryError(err.message || "Riwayat belum berhasil dimuat.");
    } finally {
      setHistoryLoading(false);
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    await supabase.auth.signOut();
    router.replace("/");
  }

  if (loading) {
    return <main className="grid min-h-screen place-items-center bg-surface-muted"><p className="font-semibold text-ink-secondary">Memuat ruang belajar…</p></main>;
  }

  return (
    <main className="min-h-screen bg-surface-muted text-ink-body">
      <PortalHeader displayName={profile?.full_name || "Siswa"} signingOut={signingOut} onSignOut={handleSignOut} />

      <div className="mx-auto max-w-7xl px-5 py-8 lg:px-8">
        {error && <div role="alert" aria-live="assertive" className="mb-6 rounded-xl border border-warning-line bg-warning-soft p-4 text-sm text-warning-ink">{error}</div>}

        <section id="greeting" className="mb-10 scroll-mt-28">
          <div className="mb-5">
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">{greeting}, {profile?.full_name || "Siswa"} 👋</h2>
            <p id="quote" className="mt-2 text-sm leading-6 text-ink-secondary sm:text-base">Lanjutkan latihan, kerjakan simulasi, dan pantau perkembangan belajarmu. Akses setiap sesi tetap ditentukan server.</p>
            <button type="button" onClick={() => setRetry(value => value + 1)} className="mt-3 font-bold text-accent-ink underline">Muat ulang dashboard</button>
            {!context.student && <p role="status">Dashboard ini untuk siswa. <Link href="/home" className="underline">Kembali ke portal akun</Link>.</p>}
          </div>

        </section>

        <section id="action" className="mb-10 scroll-mt-28">
           <div className="mt-4">
              <Link id="profile-link" href="/student/profile" className="group inline-flex min-h-14 items-center gap-3 rounded-2xl bg-gradient-to-r from-primary to-secondary px-7 py-4 text-base font-extrabold text-on-primary shadow-lg shadow-accent-line transition hover:-translate-y-0.5 hover:from-primary-hover hover:to-secondary hover:shadow-xl focus:outline-none focus:ring-4 focus:ring-accent-line">
                {profile?.profile_completed === true ? "Perbaharui Profil" : "Lengkapi Profil"}
              </Link>
            </div>
            {context.student && context.managed && <StudentActionTables />}
            {context.student && (subscriptionMode || showPlans) && <section id="paket" className="mt-6"><h2 className="mb-4 text-xl font-bold">Paket dan langganan</h2><SubscriptionPlans /></section>}
            {context.student && <div className="mt-5"><LearningAccess /></div>}
         </section>

        <nav aria-label="Aktivitas sekolah" className="mb-6 flex flex-wrap gap-4 font-bold text-accent-strong"><Link href="/student/assignments">Tugas sekolah</Link><Link href="/student/agenda">Agenda sekolah SET</Link></nav>
        {activeAttempts.length > 0 && <section aria-label="Sesi aktif" className="mb-8 rounded-2xl border border-line bg-surface p-5"><h2 className="text-xl font-bold">Lanjutkan sesi belajar</h2><ul className="mt-4 space-y-4">{activeAttempts.map(attempt => <li key={attempt.attempt_id}><strong>{attempt.subject_name}</strong>{attempt.deadline_at && <p>Batas akhir: {formatAttemptDate(attempt.deadline_at)}</p>}{attempt.href ? <Link href={attempt.href} className="ml-4 font-bold text-accent-ink underline">Lanjutkan sesi</Link> : <p>Kontrak ringkasan belum membawa tipe/identitas sesi yang aman. Buka Agenda sekolah, Tugas sekolah, atau Hasil dan Evaluasi untuk memulihkan sesi asal; progres tidak dihapus.</p>}</li>)}</ul></section>}
        <section id="layanan" className="mb-10 scroll-mt-28">
          <div className="mb-5">
            <h2 id="label-layanan" className="text-2xl font-extrabold tracking-tight text-ink">{subscriptionMode ? "Coba dulu sebelum memutuskan" : "Pilih aktifitas kamu"}</h2>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {services.map((service) => {
              const disabled = !context.student;
              return (
                <article key={service.code} className="flex flex-col rounded-2xl border border-line bg-surface p-6 shadow-sm transition hover:border-accent">
                  <h4 className="text-lg font-extrabold text-ink">{service.title}</h4>
                  <p className="mt-3 flex-1 text-sm leading-6 text-ink-muted">{service.description}</p>
                  {disabled ? (
                    <button type="button" disabled title="Profil siswa diperlukan. Kembali ke portal akun atau hubungi pengelola." className="mt-6 flex min-h-11 cursor-not-allowed items-center justify-center rounded-lg bg-surface-strong px-4 py-3 text-sm font-bold text-ink-muted">{service.status} →</button>
                  ) : (
                    <Link href={service.href} className="mt-6 flex min-h-11 items-center justify-center rounded-lg bg-primary px-4 py-3 text-sm font-bold text-on-primary hover:bg-primary-hover">{service.status} →</Link>
                  )}
                </article>
              );
            })}
          </div>

        </section>
        
        <section aria-labelledby="game-preview-heading" className="mb-10">
          <h2 id="game-preview-heading" className="text-2xl font-extrabold text-ink">Pratinjau permainan belajar</h2>
          <p className="mt-2 text-ink-muted">UI dapat dilihat. Gameplay, progres dan reward belum tersedia; kontrak backend masih diblokir untuk keamanan.</p>
          <div className="mt-5 grid gap-5 md:grid-cols-3">
            {GAMES.map(game => <article key={game.id} className="rounded-2xl border border-line bg-surface p-6">
              <h3 className="text-lg font-bold text-ink">{game.title}</h3>
              <p className="mt-2 text-sm text-ink-body">{game.description}</p>
              <p className="mt-3 text-sm font-bold text-warning-ink">Gameplay belum tersedia</p>
              <Link href={game.href} className="mt-4 inline-flex min-h-11 items-center font-bold text-accent-ink underline">Lihat pratinjau UI</Link>
            </article>)}
          </div>
        </section>
        <section id="riwayat" className="mb-10 scroll-mt-28">
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <h2 id="label-riwayat" className="text-2xl font-extrabold tracking-tight text-ink">{showAllHistory ? "Riwayat" : "Riwayat (5 Terakhir)"}</h2>
            <button type="button" onClick={toggleHistory} disabled={historyLoading} aria-controls="history-table" aria-pressed={showAllHistory} className="rounded-lg border border-accent-line bg-surface px-4 py-2 text-sm font-bold text-accent-ink hover:bg-accent-soft disabled:cursor-wait disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
              {historyLoading ? "Memuat riwayat…" : showAllHistory ? "Tampilkan 5 Terakhir" : "Tampilkan Semua"}
            </button>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-line bg-surface shadow-sm">
            {historyError && <p role="alert" className="p-4 text-sm text-warning-ink">{historyError}</p>}
            <table id="history-table" aria-busy={historyLoading} className="min-w-full text-left text-sm">
              <thead className="border-b border-line bg-surface-muted text-xs uppercase tracking-wide text-ink-muted">
                <tr><th scope="col" className="px-5 py-4 font-bold">#</th><th className="px-5 py-4 font-bold">Tanggal</th><th className="px-5 py-4 font-bold">Tipe</th><th className="px-5 py-4 font-bold">Mata Pelajaran</th><th className="px-5 py-4 font-bold">Nilai</th><th className="px-5 py-4 text-right font-bold">Aksi</th></tr>
              </thead>
              <tbody className="divide-y divide-line-subtle">
                {history.length ? history.map((attempt, index) => (
                  <tr key={attempt.attempt_id} className="text-ink-body">
                    <td className="px-5 py-4">{index + 1}</td>
                    <td className="whitespace-nowrap px-5 py-4">{formatAttemptDate(attempt.started_at)}</td>
                    <td className="px-5 py-4">{attempt.attempt_type === "TRYOUT" ? "Simulasi TKA" : attempt.attempt_type === "EXERCISE" ? "Latihan Soal" : attempt.attempt_type === "ASSIGNMENT" ? "Tugas Sekolah" : "Sesi Belajar"}</td>
                    <td className="px-5 py-4">{attempt.subject_name || "-"}</td>
                    <td className="px-5 py-4 font-bold">{attempt.score ?? "-"}</td>
                    <td className="px-5 py-4 text-right">{attempt.status === "SUBMITTED" || attempt.submitted_at ? <Link href={`/student/review/${encodeURIComponent(attempt.attempt_id)}`} aria-label={`Review ${attempt.subject_name || "simulasi"}`} className="inline-flex rounded-lg bg-primary px-4 py-2 font-bold text-on-primary hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">Review</Link> : <Link href="/student/results" className="font-bold text-accent-ink underline">Status / hasil</Link>}</td>
                  </tr>
                )) : <tr><td colSpan="6" className="px-5 py-8 text-center text-ink-muted">Belum ada riwayat simulasi.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
