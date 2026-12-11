"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import AdminWorkspace, {
  AdminTableCard,
  inputClass,
  labelClass,
  primaryButtonClass,
  secondaryButtonClass,
  tableClass,
  tableHeadClass,
} from "@/components/admin/admin-workspace";
import { useAdminToast } from "@/components/admin/admin-toast";
import { supabase } from "@/lib/supabase";

const PAGE_SIZE = 100;
const MAX_USERS = 10000;
// Buat per batch agar tidak menabrak statement timeout Postgres / timeout function Vercel.
// Admin API membuat ±1 user per request; 100 user ≈ 15-30 detik per batch.
const CREATE_BATCH = 100;

function formatDateTime(value) {
  if (!value) return "–";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
}

export default function AdminStressTestPage() {
  const router = useRouter();
  const toast = useAdminToast();

  const [authChecked, setAuthChecked] = useState(false);
  const [allowed, setAllowed] = useState(false);

  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const [count, setCount] = useState(100);
  const [creating, setCreating] = useState(false);
  const [progress, setProgress] = useState("");
  const [destroying, setDestroying] = useState(false);
  const [destroyProgress, setDestroyProgress] = useState("");
  const [confirmDestroy, setConfirmDestroy] = useState(false);
  const busy = creating || destroying;
  const lock = useRef(false);

  const api = useCallback(async (body) => {
    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session) throw new Error("Silakan masuk kembali.");
    const response = await fetch("/api/admin/stresstest", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${data.session.access_token}`,
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const result = await response.json().catch(() => null);
    if (!response.ok) throw new Error(result?.message || "Permintaan gagal.");
    return result;
  }, []);

  // Gate client-side: hanya super admin (user_global_roles.role = super_admin).
  useEffect(() => {
    let live = true;
    async function verify() {
      try {
        const { data: userData } = await supabase.auth.getUser();
        const userId = userData?.user?.id;
        if (!userId) {
          if (live) {
            setAuthChecked(true);
            setAllowed(false);
            router.replace("/");
          }
          return;
        }
        const [{ data: profile }, { data: roleRow }] = await Promise.all([
          supabase.from("profiles").select("account_type,account_status").eq("id", userId).maybeSingle(),
          supabase.from("user_global_roles").select("role").eq("user_id", userId).eq("role", "super_admin").maybeSingle(),
        ]);
        const isSuper =
          profile?.account_type === "ADMIN" &&
          profile?.account_status === "active" &&
          Boolean(roleRow);
        if (!live) return;
        setAuthChecked(true);
        setAllowed(isSuper);
        if (!isSuper) {
          router.replace("/admin");
          return;
        }
      } catch {
        if (live) {
          setAuthChecked(true);
          setAllowed(false);
          router.replace("/admin");
        }
      }
    }
    void verify();
    return () => {
      live = false;
    };
  }, [router]);

  // Debounce pencarian.
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      if (active) {
        setDebouncedSearch(search.trim());
        setOffset(0);
      }
    }, 350);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search]);

  useEffect(() => {
    if (!allowed) return undefined;
    let active = true;
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      try {
        const result = await api({
          action: "list",
          limit: PAGE_SIZE,
          offset,
          search: debouncedSearch || undefined,
        });
        if (!active) return;
        setRows(Array.isArray(result?.rows) ? result.rows : []);
        setTotal(Number(result?.total ?? 0));
      } catch (err) {
        if (!active) return;
        if (err.name !== "AbortError") toast.error(err.message || "Daftar test user gagal dimuat.");
        setRows([]);
        setTotal(0);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
      controller.abort();
    };
  }, [allowed, api, debouncedSearch, offset, toast]);

  async function refreshList(nextOffset = 0) {
    const fresh = await api({ action: "list", limit: PAGE_SIZE, offset: nextOffset, search: debouncedSearch || undefined });
    setRows(Array.isArray(fresh?.rows) ? fresh.rows : []);
    setTotal(Number(fresh?.total ?? 0));
  }

  async function createUsers() {
    if (lock.current) return;
    const value = Number(count);
    if (!Number.isSafeInteger(value) || value < 1 || value > MAX_USERS) {
      toast.warning(`Jumlah harus angka antara 1 dan ${MAX_USERS}.`);
      return;
    }
    lock.current = true;
    setCreating(true);
    try {
      // RPC melanjutkan running number dari user tertinggi yang sudah ada;
      // jalankan per batch kecil agar tiap request cepat dan aman dari timeout.
      let remaining = value;
      let createdTotal = 0;
      let lastSeq = 0;
      while (remaining > 0) {
        const batch = Math.min(CREATE_BATCH, remaining);
        const result = await api({ action: "create", total: batch });
        createdTotal += result?.created ?? 0;
        lastSeq = result?.to_seq ?? lastSeq;
        setProgress(`${createdTotal}/${value} dibuat (seq terakhir ${lastSeq})`);
        if (lastSeq >= MAX_USERS) break;
        remaining -= batch;
      }
      toast.success(
        lastSeq >= MAX_USERS && remaining > 0
          ? `Kuota ${MAX_USERS} test user tercapai. Total dibuat: ${createdTotal}.`
          : `Test user selesai dibuat: ${createdTotal} user (seq terakhir ${lastSeq}).`,
      );
      setOffset(0);
      await refreshList(0);
    } catch (err) {
      toast.error(err.message || "Gagal membuat test user.");
      try {
        await refreshList(offset);
      } catch {
        /* daftar tetap seperti sebelumnya */
      }
    } finally {
      lock.current = false;
      setCreating(false);
      setProgress("");
    }
  }

  async function destroyUsers() {
    if (lock.current) return;
    lock.current = true;
    setDestroying(true);
    try {
      // Hapus per batch 1.000 user agar tiap statement cepat (hindari statement timeout).
      let deletedUsers = 0;
      let deletedAttempts = 0;
      let remaining = Infinity;
      while (remaining > 0) {
        const result = await api({ action: "destroy", limit: 1000 });
        deletedUsers += result?.deleted_users ?? 0;
        deletedAttempts += result?.deleted_attempts ?? 0;
        remaining = result?.remaining ?? 0;
        setDestroyProgress(`${deletedUsers.toLocaleString("id-ID")} dihapus, sisa ${remaining.toLocaleString("id-ID")}`);
      }
      toast.success(`Test user dihapus: ${deletedUsers} user, ${deletedAttempts} attempt.`);
      setConfirmDestroy(false);
      setOffset(0);
      await refreshList(0);
    } catch (err) {
      toast.error(err.message || "Gagal menghapus test user.");
      try {
        await refreshList(offset);
      } catch {
        /* daftar tetap seperti sebelumnya */
      }
    } finally {
      lock.current = false;
      setDestroying(false);
      setDestroyProgress("");
    }
  }

  if (!authChecked || !allowed) {
    return (
      <AdminWorkspace active="Stress Test" breadcrumb="Admin / Manajemen / Stress Test" title="Stress Test">
        <p className="text-sm text-slate-500">Memverifikasi hak akses…</p>
      </AdminWorkspace>
    );
  }

  const page = Math.floor(offset / PAGE_SIZE) + 1;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <AdminWorkspace
      active="Stress Test"
      breadcrumb="Admin / Manajemen / Stress Test"
      title="Stress Test — Test Users"
    >
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-sm font-bold text-slate-800">Aksi</h3>
        <p className="mt-1 text-xs text-slate-500">
          Membuat/menghapus akun dengan format <code>test-user-xxxx@jejakku.id</code> (xxxx running number).
          Maximal 10.000 users.
        </p>
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <div className="w-40">
            <label className={labelClass} htmlFor="st-count">
              Jumlah test user
            </label>
            <input
              id="st-count"
              type="number"
              min={1}
              max={MAX_USERS}
              step={1}
              className={inputClass}
              value={count}
              disabled={busy}
              onChange={(event) => setCount(event.target.value)}
            />
          </div>
          <button
            type="button"
            className={primaryButtonClass}
            onClick={createUsers}
            disabled={busy}
          >
            {creating ? progress || "Membuat…" : "Buat Test Users"}
          </button>
          <button
            type="button"
            className={`${secondaryButtonClass} !border-red-300 !text-red-700 hover:!bg-red-50`}
            onClick={() => setConfirmDestroy(true)}
            disabled={busy}
          >
            Hapus Test Users
          </button>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="w-full max-w-sm">
          <input
            type="search"
            className={inputClass}
            placeholder="Cari email / running number…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <p className="text-sm text-slate-500">
          Total <strong className="text-slate-800">{total.toLocaleString("id-ID")}</strong> test user
        </p>
      </div>

      <AdminTableCard>
        <table className={tableClass}>
          <thead className={tableHeadClass}>
            <tr>
              <th className="px-4 py-3">#</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Nama</th>
              <th className="px-4 py-3">Jenjang</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Attempt</th>
              <th className="px-4 py-3">Dibuat</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td className="px-4 py-8 text-center text-slate-500" colSpan={7}>
                  Memuat…
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td className="px-4 py-8 text-center text-slate-500" colSpan={7}>
                  Belum ada test user. Gunakan aksi “Buat Test Users”.
                </td>
              </tr>
            ) : (
              rows.map((row, index) => (
                <tr key={row.id}>
                  <td className="px-4 py-3 tabular-nums text-slate-500">{offset + index + 1}</td>
                  <td className="px-4 py-3 font-medium text-slate-800">{row.email}</td>
                  <td className="px-4 py-3">{row.full_name}</td>
                  <td className="px-4 py-3 uppercase">{row.education_level}</td>
                  <td className="px-4 py-3">{row.account_status}</td>
                  <td className="px-4 py-3 tabular-nums">{row.attempts ?? 0}</td>
                  <td className="px-4 py-3">{formatDateTime(row.created_at)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </AdminTableCard>

      <div className="flex items-center justify-between">
        <button
          type="button"
          className={secondaryButtonClass}
          disabled={loading || offset <= 0}
          onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
        >
          ← Sebelumnya
        </button>
        <p className="text-sm text-slate-500">
          Halaman {page} / {pages}
        </p>
        <button
          type="button"
          className={secondaryButtonClass}
          disabled={loading || offset + PAGE_SIZE >= total}
          onClick={() => setOffset(offset + PAGE_SIZE)}
        >
          Berikutnya →
        </button>
      </div>

      {confirmDestroy && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h4 className="text-base font-bold text-slate-900">Hapus semua test user?</h4>
            <p className="mt-2 text-sm text-slate-600">
              Semua akun <code>test-user-xxxx@jejakku.id</code> beserta attempt, gamifikasi, dan kompetensinya
              akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button type="button" className={secondaryButtonClass} disabled={destroying} onClick={() => setConfirmDestroy(false)}>
                Batal
              </button>
              <button
                type="button"
                className={`${primaryButtonClass} !bg-red-600 hover:!bg-red-700`}
                disabled={destroying}
                onClick={destroyUsers}
              >
                {destroying ? destroyProgress || "Menghapus…" : "Ya, Hapus"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminWorkspace>
  );
}
