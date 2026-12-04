"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import PortalHeader from "@/components/portal-header";
import { supabase } from "@/lib/supabase";
import { gameById } from "@/lib/student/games.mjs";
import { watchGameStatus } from "@/lib/student/games-client.mjs";
import "./game-preview.css";

// Visual motifs adapted from baseline Fighter, IslandMap and PetIllustration.
// This is a reviewed preview, not the baseline's interactive reward/quiz engine.
function Fighter({ boss = false }) {
  return <svg viewBox="0 0 160 180" role="img" aria-label={boss ? "Boss pratinjau" : "Siswa pratinjau"} className={`game-fighter${boss ? " game-fighter-boss" : ""}`}>
    <ellipse cx="80" cy="172" rx="46" ry="7" fill="currentColor" opacity=".12" />
    <path d="M48 78 L24 153 L80 140 L136 153 L112 78 Z" fill="currentColor" opacity=".4" />
    <path d="M54 82 Q80 66 106 82 L113 132 Q80 149 47 132 Z" fill="currentColor" />
    <path d="M58 135 L54 162 L72 162 L80 139 M88 139 L92 162 L110 162 L102 135" fill="currentColor" />
    <path d="M52 88 L28 115 M108 88 L132 115" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
    <circle cx="80" cy="51" r="30" fill="currentColor" opacity=".65" />
    <path d="M65 50 h5 M90 50 h5 M70 65 Q80 72 90 65" fill="none" stroke="var(--surface)" strokeWidth="4" />
    {boss && <path d="M51 29 L45 8 L65 18 L80 2 L95 18 L115 8 L109 29 Z" fill="currentColor" />}
  </svg>;
}
function Scene({ game }) {
  if (game === "bossfight") return <div className="game-scene"><div className="game-arena"><Fighter /><span aria-hidden="true">VS</span><Fighter boss /></div><p className="game-caption">Arena pratinjau • Tidak ada pertarungan atau skor aktif</p></div>;
  if (game === "mapadventure") return <div className="game-scene"><ol className="game-islands" aria-label="Ilustrasi tahapan petualangan">{["Materi", "Latihan", "Gatekeeper"].map((label, index) => <li key={label} className="game-island"><span>{index + 1}. {label}</span><span aria-hidden="true">◇</span></li>)}</ol><p className="game-caption">Peta ilustrasi • Belum ada pulau, progres atau bintang akun yang dimuat</p></div>;
  return <div className="game-scene game-pet-room"><svg viewBox="0 0 220 220" role="img" aria-label="Kapibara ilustrasi, bukan pet akun" className="game-pet"><ellipse cx="110" cy="185" rx="80" ry="15" fill="currentColor" opacity=".12" /><ellipse cx="110" cy="140" rx="72" ry="55" fill="currentColor" opacity=".6" /><circle cx="65" cy="72" r="16" fill="currentColor" /><circle cx="155" cy="72" r="16" fill="currentColor" /><rect x="48" y="65" width="124" height="100" rx="42" fill="currentColor" /><circle cx="80" cy="105" r="5" fill="var(--surface)" /><circle cx="140" cy="105" r="5" fill="var(--surface)" /><path d="M100 126 Q110 136 120 126" stroke="var(--surface)" fill="none" strokeWidth="4" /></svg><p className="game-caption">Sahabat ilustrasi • Tidak ada adopsi, inventory, decay atau reward aktif</p></div>;
}
export default function GamePreview({ game: id }) {
  const game = gameById(id);
  const router = useRouter();
  const [status, setStatus] = useState({ state: "checking", playable: false });
  const [retry, setRetry] = useState(0);
  const [signingOut, setSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const mounted = useRef(false);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => watchGameStatus({ client: supabase, game: id, publish: setStatus }), [id, retry]);
  async function signOut() {
    setSigningOut(true);
    setLogoutError("");
    try {
      const { error } = await supabase.auth.signOut();
      if (!mounted.current) return;
      if (error) throw error;
      router.replace("/login");
    } catch {
      if (mounted.current) setLogoutError("Gagal keluar. Coba lagi.");
    } finally {
      if (mounted.current) setSigningOut(false);
    }
  }
  return <main className="game-preview min-h-screen bg-background text-ink">
    <PortalHeader displayName="Siswa" signingOut={signingOut} onSignOut={signOut} />
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <Link href="/student" className="font-bold text-accent-ink underline">← Kembali ke dashboard</Link>
      <div><p className="text-sm font-bold text-warning-ink">PRATINJAU UI • GAMEPLAY BELUM TERSEDIA</p><h1 className="mt-2 text-3xl font-extrabold">{game.title}</h1><p className="mt-2 text-ink-body">{game.description}</p></div>
      <Scene game={id} />
      <section aria-label="Status layanan game" aria-busy={status.state === "checking"} className="rounded-2xl border border-warning-line bg-warning-soft p-5">
        <h2 className="font-bold text-warning-ink">Permainan belum diaktifkan</h2>
        <p role="status" className="mt-2 text-ink-body">{status.state === "checking" ? "Memverifikasi status akun dan layanan… Tidak ada permainan yang dimulai." : status.message}</p>
        <p className="mt-3 text-sm text-ink-secondary">Pratinjau ini bukan sesi belajar atau hasil sukses. Latihan, simulasi TKA, Agenda sekolah dan hasil tetap tersedia melalui dashboard.</p>
        <div className="mt-4 flex flex-wrap gap-3"><button type="button" disabled className="min-h-11 cursor-not-allowed rounded-lg bg-surface-strong px-4 font-bold text-ink-muted">Gameplay belum tersedia</button><button type="button" onClick={() => setRetry(value => value + 1)} disabled={status.state === "checking"} className="min-h-11 rounded-lg border border-line bg-surface px-4 font-bold disabled:opacity-60">Periksa ulang status</button></div>
      </section>
      {logoutError && <p role="alert">{logoutError}</p>}
    </div>
  </main>;
}
