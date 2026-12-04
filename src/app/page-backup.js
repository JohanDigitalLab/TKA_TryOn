
import Link from "next/link";
import BrandLogo from "@/components/brand-logo";
import { studentRegistrationPath } from "@/lib/student/registration.mjs";

const levels = [
  {
    name: "SD / MI",
    value: "sd",
    grade: "KELAS 6",
    description: "Persiapan Tes Kemampuan Akademik jenjang Sekolah Dasar.",
    subjects: ["Bahasa Indonesia", "Matematika"],
  },
  {
    name: "SMP / MTs",
    value: "smp",
    grade: "KELAS 9",
    description: "Persiapan Tes Kemampuan Akademik jenjang Sekolah Menengah Pertama.",
    subjects: ["Bahasa Indonesia", "Matematika"],
  },
  {
    name: "SMA / MA / SMK",
    value: "sma",
    grade: "KELAS 12",
    description: "Persiapan Tes Kemampuan Akademik jenjang Sekolah Menengah Atas.",
    subjects: ["Mata Pelajaran Wajib", "Mata Pelajaran Pilihan"],
  },
];

const services = [
  {
    number: "01",
    title: "Simulasi TKA",
    description: "Latihan ujian berbasis komputer dengan pengaturan waktu dan navigasi soal.",
  },
  {
    number: "02",
    title: "Latihan Akademik",
    description: "Latihan soal berdasarkan jenjang, mata pelajaran, dan kompetensi.",
  },
  {
    number: "03",
    title: "Hasil dan Evaluasi",
    description: "Lihat hasil pengerjaan dan identifikasi kompetensi yang perlu ditingkatkan.",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-background text-ink-body">

      {/* HEADER */}
      <header className="sticky top-0 z-50 border-b border-line bg-background">
        <div className="mx-auto grid max-w-7xl grid-cols-2 items-center gap-y-3 px-5 py-4 md:grid-cols-[1fr_auto_1fr] lg:px-8">

          {/* LOGO KIRI */}
          <Link href="/" className="flex items-center gap-3 justify-self-start">
            <BrandLogo className="h-14 w-16" priority />
            <div>
              <p className="text-xl font-extrabold tracking-tight text-ink">
                TKA <span className="text-accent-ink">TryOn</span>
              </p>
              <p className="text-[10px] font-semibold tracking-[0.16em] text-ink-muted">
                SKILL ON • CONFIDENCE ON
              </p>
            </div>
          </Link>

          {/* NAVIGASI TENGAH */}
          <nav className="col-span-2 row-start-2 flex items-center justify-center gap-6 border-t border-line-subtle pt-3 text-sm font-semibold text-ink-body sm:gap-8 md:col-span-1 md:col-start-2 md:row-start-1 md:border-0 md:pt-0 md:text-base">
            <a href="#jenjang" className="py-1 hover:text-accent-ink">
              Jenjang Pendidikan
            </a>
            <a href="#layanan" className="py-1 hover:text-accent-ink">
              Layanan
            </a>
            <Link href="/school" className="py-1 hover:text-accent-ink">Sekolah</Link>
            <a href="#tentang" className="py-1 hover:text-accent-ink">
              Tentang
            </a>
          </nav>

          {/* AKUN KANAN */}
          <div className="flex items-center justify-self-end gap-2 md:col-start-3 md:row-start-1">
            <Link
              href="/subscription"
              className="hidden rounded-lg px-3 py-2.5 text-sm font-semibold text-ink-body hover:bg-surface-raised sm:inline-flex sm:px-4"
            >
              Paket
            </Link>
            <Link
              href="/login"
              className="rounded-lg px-3 py-2.5 text-sm font-semibold text-ink-body hover:bg-surface-raised sm:px-4"
            >
              Masuk
            </Link>
            <Link
              href="/register"
              className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary-hover"
            >
              Daftar
            </Link>
          </div>

        </div>
      </header>

      {/* HERO */}
      <section className="border-b border-line bg-surface">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 lg:grid-cols-2 lg:px-8 lg:py-24">
          <div>
            <div className="mb-6 inline-flex border-l-2 border-accent bg-accent-soft px-3 py-2 text-xs font-bold text-accent-strong">
              PLATFORM SIMULASI TES KEMAMPUAN AKADEMIK
            </div>

            <h1 className="max-w-2xl text-4xl font-extrabold leading-tight tracking-tight text-ink md:text-5xl">
              Persiapkan TKA dengan{" "}
              <span className="text-accent-ink">lebih terarah.</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-7 text-ink-secondary">
              TKA TryOn menyediakan fasilitas simulasi ujian berbasis komputer,
              latihan akademik, serta evaluasi kemampuan untuk membantu siswa
              mempersiapkan Tes Kemampuan Akademik.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/register" className="rounded-lg bg-primary px-6 py-3.5 text-sm font-bold text-on-primary shadow-md hover:bg-primary-hover">
                Mulai Persiapan
              </Link>
              <Link href="/subscription" className="rounded-lg border border-line-strong px-6 py-3.5 text-sm font-bold text-ink-body hover:bg-surface-muted">
                Lihat Paket
              </Link>
              <a href="#jenjang" className="rounded-lg border border-line-strong px-6 py-3.5 text-sm font-bold text-ink-body hover:bg-surface-muted">
                Lihat Jenjang
              </a>
            </div>

            <p className="mt-6 text-xs leading-5 text-ink-secondary">
              Platform persiapan dan simulasi independen. Bukan aplikasi resmi penyelenggara TKA.
            </p>
          </div>

          <div className="border border-line bg-surface p-6 md:p-8">
            <div className="flex items-center justify-between border-b border-line pb-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">TKA TRYON</p>
                <h3 className="mt-1 text-xl font-extrabold text-ink">Persiapan, Simulasi, dan Evaluasi</h3>
              </div>
              <span className="rounded-lg bg-accent-tint px-3 py-2 text-xs font-bold text-accent-strong">CBT</span>
            </div>

            <div className="mt-6 space-y-4">
              {[
                ["A", "Simulasi ujian", "Latihan ujian berbasis komputer dengan pengaturan waktu dan navigasi soal."],
                ["B", "Latihan soal", "Latihan soal berdasarkan jenjang, mata pelajaran, dan kompetensi."],
                ["C", "Evaluasi hasil", "Lihat hasil pengerjaan dan identifikasi kompetensi yang perlu ditingkatkan."],
              ].map(([code, title, description]) => (
                <div key={code} className="flex items-start gap-4 rounded-xl border border-line bg-surface p-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent-soft font-bold text-accent-ink">{code}</div>
                  <div>
                    <h4 className="font-bold text-ink">{title}</h4>
                    <p className="mt-1 text-sm leading-5 text-ink-muted">{description}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 rounded-xl bg-primary p-5 text-on-primary">
              <p className="text-xs font-semibold text-on-primary">SKILL ON • CONFIDENCE ON</p>
              <p className="mt-2 text-lg font-bold">Belajar terarah. Berlatih terukur. Lebih siap menghadapi TKA.</p>
            </div>
          </div>
        </div>
      </section>

      {/* JENJANG */}
      <section id="jenjang" className="mx-auto max-w-7xl px-5 py-16 lg:px-8">
        <div className="mb-8">
          <p className="text-xs font-bold uppercase tracking-widest text-accent-ink">PROGRAM PERSIAPAN</p>
          <h3 className="mt-2 text-2xl font-extrabold text-ink md:text-3xl">Pilih Jenjang Pendidikan</h3>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-muted">Program persiapan dan simulasi disesuaikan dengan jenjang pendidikan peserta.</p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {levels.map((level) => (
            <article key={level.name} className="rounded-xl border border-line bg-surface p-6 transition hover:border-accent hover:shadow-lg">
              <span className="inline-flex rounded-md bg-accent-soft px-3 py-1.5 text-xs font-bold text-accent-strong">{level.grade}</span>
              <h4 className="mt-5 text-xl font-extrabold text-ink">{level.name}</h4>
              <p className="mt-3 min-h-12 text-sm leading-6 text-ink-muted">{level.description}</p>
              <div className="my-5 border-t border-line-subtle pt-4">
                <p className="mb-3 text-xs font-bold uppercase tracking-wide text-ink-muted">Cakupan persiapan</p>
                {level.subjects.map((subject) => (
                  <div key={subject} className="mb-2 flex items-center gap-2 text-sm text-ink-secondary">
                    <span className="text-accent-ink">•</span>{subject}
                  </div>
                ))}
              </div>
              <Link href={studentRegistrationPath({ level: level.value })} className="block rounded-lg border border-accent-line py-3 text-center text-sm font-bold text-accent-ink hover:bg-accent-soft">
                Daftar untuk {level.name}
              </Link>
            </article>
          ))}
        </div>
      </section>

      {/* LAYANAN */}
      <section id="layanan" className="border-y border-line bg-surface">
        <div className="mx-auto max-w-7xl px-5 py-16 lg:px-8">
          <div className="mb-8">
            <p className="text-xs font-bold uppercase tracking-widest text-accent-ink">FASILITAS PLATFORM</p>
            <h3 className="mt-2 text-2xl font-extrabold text-ink">Persiapan, Simulasi, dan Evaluasi</h3>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {services.map((service) => (
              <article key={service.number} className="border-l-2 border-accent py-2 pl-5">
                <p className="text-sm font-bold text-accent-ink">{service.number}</p>
                <h4 className="mt-3 text-lg font-bold text-ink">{service.title}</h4>
                <p className="mt-2 text-sm leading-6 text-ink-muted">{service.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* TENTANG */}
      <section id="tentang" className="mx-auto max-w-7xl px-5 py-14 lg:px-8">
        <div className="border-l-4 border-accent bg-inverse px-6 py-10 text-on-inverse md:px-10">
          <h3 className="text-2xl font-extrabold">TKA TryOn</h3>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-inverse-muted">
            Platform independen untuk membantu siswa mengenal karakteristik Tes Kemampuan Akademik,
            berlatih mengerjakan soal, dan mengevaluasi kesiapan akademiknya.
          </p>
          <p className="mt-5 text-xs text-ink-muted">SKILL ON • CONFIDENCE ON</p>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-line bg-surface">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-2 px-5 py-6 text-xs text-ink-muted md:flex-row lg:px-8">
          <p>© 2026 TKA TryOn. All rights reserved.</p>
          <p>SKILL ON • CONFIDENCE ON</p>
        </div>
      </footer>

    </main>
  );
}
