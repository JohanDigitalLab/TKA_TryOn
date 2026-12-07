
"use client";

import AdminSidebar from "@/components/admin/admin-sidebar";
import AdminAvatarMenu from "@/components/admin/admin-avatar-menu";
import { AdminBreadcrumb } from "@/components/admin/admin-workspace";
import { useAdminToast } from "@/components/admin/admin-toast";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

const defaultStats = [
  {
    label: "Total Bank Soal",
    value: "—",
    note: "Memuat data database",
    icon: "▤",
  },
  {
    label: "Menunggu Telaah",
    value: "—",
    note: "Antrean moderasi",
    icon: "◷",
  },
  {
    label: "Soal Disetujui",
    value: "—",
    note: "Siap masuk bank aktif",
    icon: "✓",
  },
  {
    label: "Batch Impor",
    value: "—",
    note: "Riwayat unggahan",
    icon: "⇧",
  },
];

// ======================================================
// DAFTAR PERMISSION ADMIN OPERATOR
// ======================================================

const permissionGroups = [
  {
    title: "Bank Soal",
    items: [
      {
        code: "bank_soal.view",
        label: "Lihat Bank Soal",
        description: "Membuka dan melihat daftar bank soal.",
      },
      {
        code: "bank_soal.review",
        label: "Telaah Soal",
        description: "Meninjau isi dan kualitas soal.",
      },
      {
        code: "bank_soal.edit",
        label: "Edit Soal",
        description: "Membuat revisi dan versi soal baru.",
      },
      {
        code: "bank_soal.moderate",
        label: "Moderasi Soal",
        description: "Melakukan proses moderasi akademik.",
      },
      {
        code: "bank_soal.publish",
        label: "Publikasi Soal",
        description: "Menerbitkan soal yang telah disetujui.",
      },
      {
        code: "bank_soal.import",
        label: "Import Soal",
        description: "Menggunakan Import Center.",
      },
    ],
  },
];

export default function AdminDashboard() {
  const router = useRouter();
  const toast = useAdminToast();
  // ====================================================
  // STATE
  // ====================================================

  const [activeMenu, setActiveMenu] = useState("Dashboard");

  const [candidates, setCandidates] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedPermissions, setSelectedPermissions] = useState([]);

  const [search, setSearch] = useState("");

  const [loadingCandidates, setLoadingCandidates] = useState(false);
  const [saving, setSaving] = useState(false);
  const [stats, setStats] = useState(defaultStats);
  const [statsConnected, setStatsConnected] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadStats() {
      try {
        const { data: rpcData, error: rpcError } = await supabase.rpc("admin_question_bank", {
          p_action: "stats",
          p_payload: {},
        });
        if (!active) return;
        if (!rpcError && rpcData && typeof rpcData === "object") {
          const fmtVal = (n) => (n == null ? "—" : Number(n).toLocaleString("id-ID"));
          setStats([
            { label: "Total Bank Soal", value: fmtVal(rpcData.total_questions), note: "Total soal aktif di bank", icon: "▤" },
            { label: "Menunggu Telaah", value: fmtVal(rpcData.pending_review), note: "Antrean moderasi", icon: "◷" },
            { label: "Soal Disetujui", value: fmtVal(rpcData.approved), note: "Disetujui & terbit di bank aktif", icon: "✓" },
            { label: "Batch Impor", value: fmtVal(rpcData.import_batches), note: "Riwayat unggahan", icon: "⇧" },
          ]);
          setStatsConnected(true);
          return;
        }
        const [totalRes, pendingRes, approvedRes, batchRes] = await Promise.all([
          supabase.from("questions").select("id", { count: "exact", head: true }).neq("question_status", "ARCHIVED"),
          supabase.from("questions").select("id", { count: "exact", head: true }).eq("question_status", "PENDING_REVIEW"),
          supabase.from("questions").select("id", { count: "exact", head: true }).in("question_status", ["APPROVED", "PUBLISHED"]),
          supabase.from("question_import_batches").select("id", { count: "exact", head: true }),
        ]);
        if (!active) return;
        const fmt = (res) => (res.error || res.count == null ? "—" : Number(res.count).toLocaleString("id-ID"));
        const anyOk = [totalRes, pendingRes, approvedRes, batchRes].some((r) => !r.error && r.count != null);
        setStats([
          { label: "Total Bank Soal", value: fmt(totalRes), note: anyOk ? "Total soal aktif di bank" : "Menunggu koneksi database", icon: "▤" },
          { label: "Menunggu Telaah", value: fmt(pendingRes), note: "Antrean moderasi", icon: "◷" },
          { label: "Soal Disetujui", value: fmt(approvedRes), note: "Disetujui & terbit di bank aktif", icon: "✓" },
          { label: "Batch Impor", value: fmt(batchRes), note: "Riwayat unggahan", icon: "⇧" },
        ]);
        setStatsConnected(anyOk);
      } catch {
        if (active) setStatsConnected(false);
      }
    }
    void loadStats();
    return () => { active = false; };
  }, []);

  // ====================================================
  // MEMUAT DAFTAR AKUN
  // ====================================================

  const loadCandidates = useCallback(async () => {
    setLoadingCandidates(true);

    const { data, error: rpcError } = await supabase.rpc(
      "admin_operator_list_candidates"
    );

    if (rpcError) {
      toast.error(rpcError.message);
      setCandidates([]);
      setLoadingCandidates(false);
      return;
    }

    const adminIds = new Set();
    let profileFetchFailed = false;
    for (let offset = 0; ; offset += 500) {
      const { data: profilePage, error: profileError } = await supabase.rpc(
        "admin_master_list",
        {
          p_table: "profiles",
          p_search: "ADMIN",
          p_limit: 500,
          p_offset: offset,
        }
      );
      if (profileError) {
        profileFetchFailed = true;
        toast.error(profileError.message);
        break;
      }
      const rows = Array.isArray(profilePage?.rows) ? profilePage.rows : [];
      for (const row of rows) {
        if (String(row?.account_type || "").toUpperCase() === "ADMIN" && row?.id) {
          adminIds.add(row.id);
        }
      }
      const total = Number(profilePage?.total ?? 0);
      if (rows.length < 500 || offset + rows.length >= total) break;
    }

    const filtered = (data || []).filter((user) => {
      if (user.account_type != null) {
        return String(user.account_type).toUpperCase() === "ADMIN";
      }
      if (profileFetchFailed) return false;
      return adminIds.has(user.user_id);
    });

    setCandidates(filtered);
    setLoadingCandidates(false);
  }, [toast]);

  const selectMenu = useCallback(
    (label) => {
      setActiveMenu(label);
      if (label === "Manajemen Admin") {
        void loadCandidates();
      }
    },
    [loadCandidates]
  );

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      try {
        const savedMenu = sessionStorage.getItem("tka-admin-active-menu");
        if (savedMenu) {
          sessionStorage.removeItem("tka-admin-active-menu");
          selectMenu(savedMenu);
        }
      } catch {
        /* Storage may be unavailable. */
      }
    });
    return () => {
      active = false;
    };
  }, [selectMenu]);

  // ====================================================
  // PENCARIAN AKUN
  // ====================================================

  const filteredCandidates = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) return candidates;

    return candidates.filter((user) => {
      const name = (user.full_name || "").toLowerCase();
      const id = (user.user_id || "").toLowerCase();

      return name.includes(keyword) || id.includes(keyword);
    });
  }, [candidates, search]);

  // ====================================================
  // MEMILIH ADMIN OPERATOR
  // ====================================================

  function selectOperator(user) {
    setSelectedUser(user);
    setSelectedPermissions(user.permissions || []);
  }

  // ====================================================
  // MENGUBAH PERMISSION
  // ====================================================

  function togglePermission(code) {
    setSelectedPermissions((current) =>
      current.includes(code)
        ? current.filter((item) => item !== code)
        : [...current, code]
    );
  }

  // ====================================================
  // MENYIMPAN PENGATURAN ADMIN OPERATOR
  // ====================================================

  async function saveOperator() {
    if (!selectedUser) {
      toast.error("Pilih akun terlebih dahulu.");
      return;
    }

    setSaving(true);

    const { data, error: rpcError } = await supabase.rpc(
      "admin_operator_set_access",
      {
        p_user_id: selectedUser.user_id,
        p_is_active: true,
        p_permissions: selectedPermissions,
      }
    );

    if (rpcError) {
      toast.error(rpcError.message);
      setSaving(false);
      return;
    }

    const savedPermissions =
      data?.permissions || selectedPermissions;

    setSelectedUser((current) =>
      current
        ? {
            ...current,
            is_operator: true,
            is_active: true,
            permissions: savedPermissions,
          }
        : null
    );

    setSelectedPermissions(savedPermissions);

    toast.success("Pengaturan Admin Operator berhasil disimpan.");

    await loadCandidates();

    setSaving(false);
  }

  // ====================================================
  // MENONAKTIFKAN ADMIN OPERATOR
  // ====================================================

  async function disableOperator(user) {
    const confirmed = window.confirm(
      `Nonaktifkan Admin Operator ${user.full_name || user.user_id}?`
    );

    if (!confirmed) return;

    setSaving(true);

    const { error: rpcError } = await supabase.rpc(
      "admin_operator_set_access",
      {
        p_user_id: user.user_id,
        p_is_active: false,
        p_permissions: [],
      }
    );

    if (rpcError) {
      toast.error(rpcError.message);
      setSaving(false);
      return;
    }

    if (selectedUser?.user_id === user.user_id) {
      setSelectedUser({
        ...user,
        is_operator: true,
        is_active: false,
        permissions: [],
      });

      setSelectedPermissions([]);
    }

    toast.success("Admin Operator berhasil dinonaktifkan.");

    await loadCandidates();

    setSaving(false);
  }

  // ====================================================
  // TAMPILAN DASHBOARD UTAMA
  // ====================================================

  function renderDashboard() {
    return (
      <div className="space-y-7">
        <section>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3 className="text-2xl font-bold text-slate-900">
                Selamat datang, Admin!
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Pusat kendali konten akademik dan operasional TKA TryOut.
              </p>
            </div>

            <span className="text-xs text-slate-400">
              {statsConnected ? "Terhubung ke database" : "Memuat statistik database…"}
            </span>
          </div>
        </section>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">
                  {stat.label}
                </p>

                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-xl text-blue-700">
                  {stat.icon}
                </span>
              </div>

              <p className="mt-4 text-3xl font-bold text-slate-900">
                {stat.value}
              </p>

              <p className="mt-1 text-xs text-slate-400">
                {stat.note}
              </p>
            </div>
          ))}
        </section>

        <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <div className="rounded-2xl bg-gradient-to-br from-blue-700 to-indigo-800 p-6 text-white shadow-sm lg:col-span-2">
            <p className="text-xs font-semibold tracking-widest text-blue-200">
              ACADEMIC CONTENT MANAGEMENT
            </p>

            <h3 className="mt-3 max-w-xl text-2xl font-bold">
              Bangun bank soal berkualitas bersama AI dan Guru.
            </h3>

            <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100">
              Kelola soal, stimulus, kunci jawaban, pembahasan, dan proses
              telaah akademik dalam satu ekosistem terintegrasi.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                onClick={() => {
                  router.push("/admin/bank/import");
                }}
                className="rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-blue-800 hover:bg-blue-50"
              >
                Buka Import Center →
              </button>

              <button
                type="button"
                disabled
                className="cursor-not-allowed rounded-lg border border-white/25 px-4 py-2.5 text-sm font-semibold text-white/60 opacity-60"
              >
                AI Question Factory
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-semibold text-slate-800">
              Status Pengembangan
            </p>

            <div className="mt-5 space-y-4">
              {[
                ["Database Foundation", "Selesai", "bg-emerald-500"],
                ["Question Bank Engine", "Selesai", "bg-emerald-500"],
                ["Import Center", "Selesai", "bg-emerald-500"],
                ["Moderasi Guru", "Direncanakan", "bg-slate-300"],
                ["Simulasi Terintegrasi", "Selesai", "bg-emerald-500"],
              ].map(([name, status, color]) => (
                <div key={name}>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-600">
                      {name}
                    </span>

                    <span className="text-slate-400">
                      {status}
                    </span>
                  </div>

                  <div className="mt-2 h-1.5 rounded-full bg-slate-100">
                    <div className={`h-1.5 w-full rounded-full ${color}`} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section>
          <div className="mb-4">
            <h3 className="text-lg font-bold text-slate-900">
              Akses Cepat
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Pilih area kerja yang ingin dikelola.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              ["⇧", "Import Center", "Unggah dan validasi workbook TQBS."],
              ["✦", "AI Question Factory", "Produksi soal, kunci, dan pembahasan."],
              ["✓", "Moderasi Guru", "Telaah dan koreksi soal akademik."],
              ["▤", "Bank Soal", "Kelola koleksi soal aktif dan versinya."],
            ].map(([icon, title, desc]) => {
              const isDisabled =
                title === "AI Question Factory" || title === "Moderasi Guru";
              return (
              <button
                key={title}
                type="button"
                disabled={isDisabled}
                onClick={() => {
                  if (isDisabled) return;
                  if (title === "Bank Soal") {
                    router.push("/admin/bank/questions");
                    return;
                  }

                  if (title === "Import Center") {
                    router.push("/admin/bank/import");
                    return;
                  }

                  selectMenu(title);
                }}
                className={
                  isDisabled
                    ? "cursor-not-allowed rounded-2xl border border-slate-200 bg-slate-50 p-5 text-left opacity-60 shadow-sm"
                    : "rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-1 hover:border-blue-300 hover:shadow-md"
                }
              >
                <span className={`text-2xl ${isDisabled ? "text-slate-400" : "text-blue-700"}`}>
                  {icon}
                </span>

                <h4 className="mt-3 font-bold text-slate-800">
                  {title}
                </h4>

                <p className="mt-1 text-xs leading-5 text-slate-500">
                  {desc}
                </p>

                <p className={`mt-4 text-xs font-semibold ${isDisabled ? "text-slate-400" : "text-blue-700"}`}>
                  {isDisabled ? "Segera hadir" : "Buka area →"}
                </p>
              </button>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="font-bold text-slate-800">
            Workspace Aktif
          </h3>

          <p className="mt-2 text-sm text-slate-500">
            Menu terpilih:{" "}
            <span className="font-semibold text-blue-700">
              {activeMenu}
            </span>
          </p>

          <p className="mt-1 text-xs text-slate-400">
            Modul ini akan dihubungkan ke halaman dan layanan database pada
            tahap pengembangan berikutnya.
          </p>
        </section>
      </div>
    );
  }

  // ====================================================
  // TAMPILAN MANAJEMEN ADMIN
  // ====================================================

  function renderAdminManagement() {
    return (
      <div className="space-y-6">
        <section>
          <p className="text-xs font-bold tracking-widest text-blue-700">
            SYSTEM MANAGEMENT
          </p>

          <h3 className="mt-2 text-2xl font-bold text-slate-950">
            Manajemen Admin
          </h3>

          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">
            Pilih akun pengguna yang sudah terdaftar, aktifkan sebagai Admin
            Operator, dan atur kewenangan berdasarkan kebutuhan pekerjaan.
          </p>
        </section>

        <section className="grid gap-5 xl:grid-cols-5">
          {/* DAFTAR AKUN */}

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-bold text-slate-900">
                Akun Admin
              </h4>

              <button
                onClick={loadCandidates}
                disabled={loadingCandidates || saving}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
              >
                {loadingCandidates ? "Memuat..." : "↻ Muat ulang"}
              </button>
            </div>

            <p className="mt-1 text-xs text-slate-500">
              Daftar ini hanya dapat diakses oleh Super Admin.
            </p>

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari nama atau ID akun..."
              className="mt-4 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />

            <div className="mt-4 max-h-[620px] space-y-2 overflow-y-auto">
              {loadingCandidates ? (
                <p className="py-8 text-center text-sm text-slate-400">
                  Memuat daftar akun...
                </p>
              ) : filteredCandidates.length === 0 ? (
                <p className="rounded-lg bg-slate-50 p-5 text-center text-sm text-slate-500">
                  Tidak ada akun yang ditemukan.
                </p>
              ) : (
                filteredCandidates.map((user) => {
                  const selected =
                    selectedUser?.user_id === user.user_id;

                  return (
                    <button
                      key={user.user_id}
                      onClick={() => selectOperator(user)}
                      className={`w-full rounded-xl border p-3 text-left transition ${
                        selected
                          ? "border-blue-500 bg-blue-50"
                          : "border-slate-200 hover:border-blue-300 hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-slate-800">
                            {user.full_name || "Tanpa nama"}
                          </p>

                          <p className="mt-1 truncate text-[10px] text-slate-400">
                            {user.user_id}
                          </p>
                        </div>

                        <span
                          className={`shrink-0 rounded-md px-2 py-1 text-[10px] font-bold ${
                            user.is_active
                              ? "bg-emerald-100 text-emerald-700"
                              : user.is_operator
                              ? "bg-amber-100 text-amber-700"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {user.is_active
                            ? "AKTIF"
                            : user.is_operator
                            ? "NONAKTIF"
                            : "PENGGUNA"}
                        </span>
                      </div>

                      <p className="mt-2 text-xs text-slate-500">
                        Status akun: {user.account_status || "Tidak tersedia"}
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* PENGATURAN PERMISSION */}

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-3">
            {!selectedUser ? (
              <div className="flex min-h-[350px] flex-col items-center justify-center text-center">
                <span className="text-4xl text-slate-300">
                  ♙
                </span>

                <h4 className="mt-4 font-bold text-slate-700">
                  Pilih akun pengguna
                </h4>

                <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
                  Pilih akun dari daftar di sebelah kiri untuk mengatur status
                  Admin Operator dan hak aksesnya.
                </p>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-5">
                  <div>
                    <p className="text-xs font-bold tracking-widest text-blue-700">
                      PENGATURAN AKUN
                    </p>

                    <h4 className="mt-2 text-xl font-bold text-slate-900">
                      {selectedUser.full_name || "Tanpa nama"}
                    </h4>

                    <p className="mt-1 break-all text-xs text-slate-400">
                      {selectedUser.user_id}
                    </p>
                  </div>

                  <span
                    className={`rounded-lg px-3 py-2 text-xs font-bold ${
                      selectedUser.is_active
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {selectedUser.is_active
                      ? "OPERATOR AKTIF"
                      : "BELUM AKTIF"}
                  </span>
                </div>

                <div className="mt-5">
                  <h5 className="font-bold text-slate-800">
                    Hak Akses Admin Operator
                  </h5>

                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Centang kewenangan yang akan diberikan kepada akun ini.
                    Super Admin tetap memiliki seluruh hak akses secara
                    otomatis dan tidak diatur melalui daftar ini.
                  </p>
                </div>

                {permissionGroups.map((group) => (
                  <div key={group.title} className="mt-5">
                    <h6 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                      {group.title}
                    </h6>

                    <div className="space-y-2">
                      {group.items.map((permission) => (
                        <label
                          key={permission.code}
                          className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 transition hover:border-blue-300 hover:bg-blue-50/50"
                        >
                          <input
                            type="checkbox"
                            checked={selectedPermissions.includes(
                              permission.code
                            )}
                            onChange={() =>
                              togglePermission(permission.code)
                            }
                            className="mt-1 h-4 w-4 accent-blue-700"
                          />

                          <span className="min-w-0">
                            <span className="block text-sm font-semibold text-slate-800">
                              {permission.label}
                            </span>

                            <span className="mt-1 block text-xs text-slate-500">
                              {permission.description}
                            </span>

                            <span className="mt-1 block text-[10px] text-slate-400">
                              {permission.code}
                            </span>
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}

                <div className="mt-6 rounded-xl bg-blue-50 p-4">
                  <p className="text-xs leading-5 text-blue-800">
                    <strong>Catatan:</strong> Menyimpan pengaturan akan
                    mengaktifkan akun sebagai Admin Operator. Jika operator
                    dinonaktifkan, seluruh permission akan dicabut.
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    onClick={saveOperator}
                    disabled={saving}
                    className="rounded-lg bg-blue-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving
                      ? "Menyimpan..."
                      : "Simpan & Aktifkan Operator"}
                  </button>

                  {selectedUser.is_operator && selectedUser.is_active && (
                    <button
                      onClick={() => disableOperator(selectedUser)}
                      disabled={saving}
                      className="rounded-lg border border-red-200 px-5 py-3 text-sm font-bold text-red-700 transition hover:bg-red-50 disabled:opacity-50"
                    >
                      Nonaktifkan Operator
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </section>

        {/* PRINSIP KEAMANAN */}

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h4 className="font-bold text-slate-900">
            Prinsip Keamanan Manajemen Admin
          </h4>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              [
                "Akses Terbatas",
                "Daftar akun hanya dapat diakses Super Admin melalui RPC.",
              ],
              [
                "Permission Individual",
                "Setiap operator dapat memiliki kombinasi kewenangan berbeda.",
              ],
              [
                "Audit Log",
                "Perubahan status dan permission dicatat dalam database.",
              ],
            ].map(([title, description]) => (
              <div key={title} className="rounded-xl bg-slate-50 p-4">
                <p className="text-sm font-bold text-slate-800">
                  {title}
                </p>

                <p className="mt-2 text-xs leading-5 text-slate-500">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  // ====================================================
  // RENDER HALAMAN
  // ====================================================

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 lg:flex">
      {/* SIDEBAR */}

      <AdminSidebar active={activeMenu} onSelect={selectMenu} />

      {/* MAIN CONTENT */}

      <main className="min-w-0 flex-1">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-4 md:px-8">
          <div className="min-w-0 flex-1">
            <AdminBreadcrumb breadcrumb={`DASHBOARD / ${activeMenu.toUpperCase()}`} />

            <h2 className="mt-1 text-xl font-bold">
              {activeMenu === "Manajemen Admin"
                ? "Manajemen Admin"
                : "Dashboard Admin"}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <AdminAvatarMenu />
          </div>
        </header>

        <div className="mx-auto max-w-7xl space-y-7 p-5 md:p-8">
          {activeMenu === "Dashboard" ? (
            renderDashboard()
          ) : activeMenu === "Manajemen Admin" ? (
            renderAdminManagement()
          ) : (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-xl font-bold text-slate-900">
                {activeMenu}
              </h3>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                Modul ini akan dihubungkan ke halaman dan layanan database
                pada tahap pengembangan berikutnya.
              </p>
            </section>
          )}

          <footer className="border-t border-slate-200 pt-5 text-center text-xs text-slate-400">
            © 2026 TKA TryOut · SKILL ON • CONFIDENCE ON
          </footer>
        </div>
      </main>
    </div>
  );
}
