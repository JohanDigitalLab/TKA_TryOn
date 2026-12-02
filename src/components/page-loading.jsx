export default function PageLoading({ overlay = false }) {
  return (
    <main aria-busy="true" aria-label="Memuat halaman" className={`${overlay ? "fixed inset-0 z-50 " : ""}min-h-screen bg-slate-100 grid place-items-center p-6`}>
      <p className="text-sm text-slate-500">Memuat halaman...</p>
    </main>
  );
}
