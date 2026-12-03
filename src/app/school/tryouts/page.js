"use client";

import styles from "@/components/school/assignment-workspace.module.css";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import PortalHeader from "@/components/portal-header";
import DashboardBreadcrumb from "@/components/dashboard-breadcrumb";
import { supabase } from "@/lib/supabase";
import { Field, Panel, rpc } from "@/components/school/portal";
import AssignmentStudentDialog from "@/components/school/assignment-student-dialog";
import {
  RandomTable,

} from "@/components/school/assignment-tables";
import AssignmentRowDialog from "@/components/school/tryout-row-dialog";
import TryoutSets from "@/components/school/tryout-sets";
import SiteFooter from "@/components/site-footer";
import { tryoutEditor, canEditTryout, effectiveStatus, validateTryout, tryoutError } from "@/lib/school/tryout-editor.mjs";

const actionClass =
  "min-h-11 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 enabled:hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-40";
const primaryClass = "min-h-11 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white enabled:hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-40";
const destructiveClass =
  "rounded-lg border border-red-700 bg-red-600 px-3 py-2 text-sm font-semibold text-white enabled:hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:opacity-40";
const initialForm = {
  title: "",
  subject: "",
  question_count: 10,
  start_at: "",
  deadline_at: "",
  type: "RANDOM",
};

export default function TryoutsPage() {
  const router = useRouter();
  const [data, setData] = useState(null);
  const [now, setNow] = useState(null);
  const [assignmentSearch, setAssignmentSearch] = useState("");
  const allAssignments = (data?.tryouts || []).map(a => ({ ...a, effective_status: effectiveStatus(a, now) })).filter(
    (a) => a.status !== "ARCHIVED" && a.effective_status !== "ARCHIVED",
  );
  const keyword = assignmentSearch.trim().toLowerCase();
  const visibleAssignments = allAssignments.filter((a) =>
    [a.title, a.subject_name, a.subject, a.effective_status || a.status]
      .join(" ").toLowerCase().includes(keyword),
  );
  const [form, setForm] = useState(initialForm);
  const [config, setConfig] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [codes, setCodes] = useState(["SET-1"]);
  const [activeSet, setActiveSet] = useState("SET-1");
  const [addingRow, setAddingRow] = useState(false);
  const [findingStudents, setFindingStudents] = useState(false);
  const [view, setView] = useState(null);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [archive, setArchive] = useState(null);

  const drafts = useRef({});
  const lock = useRef(false);
  const generation = useRef(0);
  const selectedRow = data?.tryouts.find((a) => a.tryout_id === view?.id);
  const selected = selectedRow ? { ...selectedRow, effective_status: effectiveStatus(selectedRow, now) } : null;
  const editorRef = useRef(null);
  const showForm = creating || view?.mode === "detail";
  const readOnly = !creating && !canEditTryout(selected, data || {}, now);
  useEffect(() => {
    if (!showForm) return;
    editorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    editorRef.current?.focus({ preventScroll: true });
  }, [showForm, view]);

  async function load(id = null, subject = "", query = "") {
    const token = ++generation.current;
    const result = await rpc("school_tryouts_workspace", {
      p_tryout_id: id,
      p_subject: subject || null,
      p_search: query,
    });
    if (token !== generation.current) return null;
    setData(result);
    return result;
  }
  useEffect(() => {
    let active = true;
    const requests = generation;
    const token = ++requests.current;
    rpc("school_tryouts_workspace", {})
      .then((result) => {
        if (active && token === generation.current) setData(result);
      })
      .catch((e) => {
        if (active && token === generation.current) setError(tryoutError(e));
      });
    return () => {
      active = false;
      requests.current++;
    };
  }, []);
  useEffect(() => {
    const refresh = () => setNow(Date.now());
    refresh();
    const timer = setInterval(refresh, 1000);
    return () => clearInterval(timer);
  }, []);
  async function perform(fn, message = "") {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await fn();
      setNotice(message);
    } catch (e) {
      setError(tryoutError(e));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function open(a, mode) {
    setAddingRow(false);
    setFindingStudents(false);
    await perform(async () => {
      const result = await load(a.tryout_id, a.subject);
      if (!result) return;
      const currentTime = Date.now();
      setNow(currentTime);
      const editor = tryoutEditor(result, a.tryout_id, currentTime);
      if (process.env.NODE_ENV !== "production") {
        const loaded = editor.data.tryouts.find(row => row.tryout_id === a.tryout_id);
        console.debug("[tryouts] open", {
          mode,
          status: loaded?.status,
          effectiveStatus: loaded?.effective_status,
          editable: Boolean(editor.editing),
          sharedFormWillOpen: mode === "detail",
        });
      }
      setData(editor.data);
      setView({ id: a.tryout_id, mode });
      setCreating(false);
      setEditing(null);
      if (mode === "detail") {
        setEditing(editor.editing);
        setForm(editor.form);
        setConfig(editor.config);
        setQuestions(editor.questions);
        const loadedCodes = [...new Set(editor.questions.map(q => q.set_code))];
        setCodes(loadedCodes.length ? loadedCodes : ["SET-1"]);
        setActiveSet(loadedCodes[0] || "SET-1");
        drafts.current = {};
      }
    });
  }
  function update(name, value) {
    if (name === "type" || name === "subject") setAddingRow(false);
    setForm((old) => ({ ...old, [name]: value }));
  }
  async function changeSubject(value) {
    if (lock.current) return;
    drafts.current[form.subject] = { config, questions, codes, activeSet };
    const draft = drafts.current[value] || { config: [], questions: [] };
    update("subject", value);
    setConfig(draft.config);
    setQuestions(draft.questions);
    setCodes(draft.codes || ["SET-1"]); setActiveSet(draft.activeSet || "SET-1");
    await perform(async () => {
      const result = await load(editing?.id || null, value);
      if (result && editing) {
        const currentTime = Date.now();
        setNow(currentTime);
        const editor = tryoutEditor(result, editing.id, currentTime);
        setData(editor.data);
        // Keep the original optimistic token; never turn an update into create.
      }
    });
  }
  async function mutate(action, userId = null) {
    if (
      action !== "ARCHIVE" &&
      (!editable ||
        (action === "ADD" &&
          data.students.some((s) => s.id === userId && s.assigned)))
    )
      return;
    await perform(async () => {
      const mutationTime = Date.now();
      if (action !== "ARCHIVE" && effectiveStatus(selected, mutationTime) === "EXPIRED") throw new Error("Batas waktu try out telah lewat.");
      if (action === "ARCHIVE" && effectiveStatus(archive, mutationTime) !== "EXPIRED") throw new Error("Hanya try out kedaluwarsa dapat diarsipkan.");
      await rpc("school_tryouts_mutate", {
        p_tryout_id: action === "ARCHIVE" ? archive.tryout_id : view.id,
        p_action: action,
        p_user_id: userId,
        p_confirm: action === "ARCHIVE",
      });
      await load(action === "ARCHIVE" ? null : view.id);
      if (action === "ARCHIVE") {
        setArchive(null);
        setView(null);
      }
    }, "Perubahan tersimpan.");
  }
  function cancelEditor() {
    if (readOnly) { setView(null); return; }
    setAddingRow(false);
    perform(async () => {
      await load();
      setCreating(false);
      setEditing(null);
      setView(null);
      setForm(initialForm);
      setCodes(["SET-1"]); setActiveSet("SET-1");
      setConfig([]);
      setQuestions([]);
      drafts.current = {};
    });
  }
  const total =
    form.type === "RANDOM"
      ? config.reduce((n, row) => n + Number(row.no_of_questions || 0), 0)
      : questions.length;
  const addRowAction = !readOnly ? <button type="button" className={primaryClass} disabled={busy || !form.subject || total >= Number(form.question_count)} onClick={() => setAddingRow(true)}>Tambah Baris</button> : null;
  const editable =
    selected && ["DRAFT", "ACTIVE"].includes(selected.effective_status);
  return (
    <main className={`${styles.workspace} min-h-screen bg-slate-50 text-slate-800`}>
      <PortalHeader
        displayName="Sekolah"
        onSignOut={async () => {
          await supabase.auth.signOut();
          router.replace("/");
        }}
      />
      <div className="mx-auto min-w-0 w-full max-w-7xl space-y-6 px-5 py-8 lg:px-8">
        <DashboardBreadcrumb current="Try Out Bersama" />
        <section id="greeting">
          <h1 className="text-3xl font-extrabold text-slate-950">
            Try Out Bersama
          </h1>
          <p className="mt-2 text-slate-600">
            Buat dan jadwalkan try out bersama untuk seluruh siswa.
          </p>
        </section>
        {error && (
          <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-800">
            {error}
          </p>
        )}
        {notice && (
          <p
            role="status"
            className="rounded-lg bg-green-50 p-4 text-green-800"
          >
            {notice}
          </p>
        )}
        {!data && !error && <p role="status">Memuat try out…</p>}
        {data && (
          <>
            <section aria-labelledby="assignment-list-title" className={styles.assignmentList}>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h2 id="assignment-list-title" className="sr-only">Daftar Try Out</h2>
                <button
                  type="button"
                  className={primaryClass}
                  disabled={busy}
                  onClick={() => {
                    setAddingRow(false);
                    setCreating(true);
                    setEditing(null);
                    setView(null);
                    setForm(initialForm);
                    setCodes(["SET-1"]);
                    setActiveSet("SET-1");
                    drafts.current = {};
                    setConfig([]);
                    setQuestions([]);
                    setData((old) => ({ ...old, topics: [], questions: [] }));
                    setNotice("");
                  }}
                >
                  Buat Try Out Baru
                </button>
                <div className="ml-auto flex w-full min-w-0 items-center sm:w-auto">
                  <label className="sr-only" htmlFor="assignment-search">Cari try out</label>
                  <input id="assignment-search" type="search" value={assignmentSearch}
                    onChange={(event) => setAssignmentSearch(event.target.value)}
                    placeholder="Cari judul, mapel, atau status..."
                    className="min-h-11 w-full min-w-0 sm:w-72 rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
                </div>
              </div>
              <div role="region" aria-label="Daftar try out" tabIndex={0} className="min-w-0 max-w-full overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
                <table className="min-w-full text-left text-sm">
                  <caption className="sr-only">Daftar try out sekolah</caption>
                  <thead className="border-y border-slate-200 bg-slate-50 text-slate-500">
                    <tr>
                      {[
                        "#",
                        "Judul Try Out",
                        "Mata Pelajaran",
                        "Jumlah Pertanyaan",
                        "Mulai",
                        "Batas Waktu",
                        "Status",
                        "Aksi",
                      ].map((h) => (
                        <th scope="col" className={h === "Aksi" ? "px-4 py-3 text-right" : "px-4 py-3"} key={h}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {visibleAssignments.map((a, i) => (
                      <tr key={a.tryout_id}>
                        <td className="px-4 py-3">{i + 1}</td>
                        <td className="px-4 py-3">{a.title}</td>
                        <td className="px-4 py-3">{a.subject_name || a.subject}</td>
                        <td className="px-4 py-3">{a.question_count}</td>
                        <td className="px-4 py-3">{a.start_at.replace("T", " ")} WIB</td>
                        <td className="px-4 py-3">
                          {a.deadline_at.replace("T", " ")} WIB
                        </td>
                        <td className="px-4 py-3"><span className={`inline-flex rounded-full border px-3 py-1 text-xs font-bold ${a.effective_status === "ACTIVE" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : a.effective_status === "DRAFT" ? "border-blue-200 bg-blue-50 text-blue-800" : a.effective_status === "EXPIRED" ? "border-amber-200 bg-amber-50 text-amber-900" : "border-slate-200 bg-slate-100 text-slate-700"}`}>{a.effective_status}</span></td>
                        <td className="px-4 py-3"><div className="flex flex-col sm:flex-row items-end justify-end gap-2 [&_button]:w-full sm:[&_button]:w-auto">
                          <button
                            disabled={busy}
                            type="button"
                            className="whitespace-nowrap rounded-lg border border-blue-200 px-3 py-2 font-bold text-blue-700 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40"
                            onClick={() => open(a, "detail")}
                          >
                            Detail
                          </button>
                          <button
                            disabled={busy}
                            type="button"
                            className="whitespace-nowrap rounded-lg border border-blue-200 px-3 py-2 font-bold text-blue-700 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40"
                            onClick={() => open(a, "recipients")}
                          >
                            Peserta
                          </button>
                          <button
                            disabled={busy || a.effective_status !== "EXPIRED"}
                            type="button"
                            className="whitespace-nowrap rounded-lg border border-blue-200 px-3 py-2 font-bold text-blue-700 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40"
                            onClick={() => setArchive(a)}
                          >
                            Arsipkan
                          </button></div>
                        </td>
                      </tr>
                    ))}
                    {!visibleAssignments.length && (
                      <tr>
                        <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                          {allAssignments.length
                            ? "Tidak ada try out yang cocok dengan pencarian."
                            : "Belum ada try out. Klik Buat Try Out Baru untuk mulai menyusun pertanyaan."}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
            {showForm && (
              <Panel title={creating ? "Buat Try Out Baru" : readOnly ? "Detail Try Out — Hanya Baca" : "Edit Detail DRAFT"} actions={<button type="button" className={actionClass} disabled={busy} onClick={cancelEditor}>Tutup</button>}>
                <div ref={editorRef} tabIndex={-1} aria-label="Editor tugas" className="min-w-0 max-w-full scroll-mt-6 outline-none">
                {readOnly && (
                  <p role="status" className="mb-4 rounded-lg bg-amber-50 p-4 text-amber-900">
                    Try Out hanya dapat dilihat (status: {selected?.effective_status || "tidak diketahui"}).
                    Hanya try out DRAFT sebelum batas waktu dan tanpa penerima yang dapat diedit.
                    Try Out aktif, kedaluwarsa, atau yang sudah memiliki penerima tidak dapat diubah.
                  </p>
                )}
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (readOnly) return;
                    perform(
                      async () => {
                        if (editing && !canEditTryout(selected, data, Date.now()))
                          throw new Error("Try Out bukan DRAFT atau telah melewati batas waktu. Muat ulang Detail.");
                        if (form.type === "SET" && (codes.some(code => !code.trim() || code.trim().length > 50) || new Set(codes.map(code => code.trim())).size !== codes.length))
                          throw new Error("Kode setiap set wajib diisi, unik, dan maksimal 50 karakter.");
                        validateTryout(form, config, questions, Date.now());
                        if (!total || total > Number(form.question_count))
                          throw new Error(
                            "Total detail harus 1 sampai jumlah pertanyaan try out.",
                          );
                        await rpc(
                          editing
                            ? "school_tryouts_update"
                            : "school_tryouts_create",
                          {
                            ...(editing
                              ? {
                                  p_tryout_id: editing.id,
                                  p_expected_updated_at: editing.updated_at,
                                }
                              : {}),
                            p_payload: {
                              ...form,
                              question_count: Number(form.question_count),
                              config: form.type === "RANDOM" ? config : [],
                              questions:
                                form.type === "SET"
                                  ? questions.map((q) => ({
                                      id: q.id,
                                      set_code: q.set_code.trim(),
                                      question_version_id:
                                        q.question_version_id,
                                    }))
                                  : [],
                            },
                          },
                        );
                        await load(editing?.id || null);
                        setAddingRow(false);
                        setCreating(false);
                        setEditing(null);
                        setView(null);
                      },
                      editing
                        ? "Perubahan try out tersimpan."
                        : "Try Out berhasil dibuat.",
                    );
                  }}
                >
                  <fieldset disabled={busy} className="min-w-0 max-w-full space-y-6">
                    <legend className="mb-4 text-base font-bold">Informasi try out</legend>
                    <Field disabled={readOnly}
                      label="Judul Try Out"
                      name="title"
                      required
                      minLength={3}
                      maxLength={255}
                      value={form.title}
                      onChange={(e) => update("title", e.target.value)}
                    />
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                      <Field disabled={readOnly}
                        label="Mata Pelajaran"
                        name="subject"
                        required
                        options={data.subjects.map((s) => ({
                          value: s.code,
                          label: s.name,
                        }))}
                        value={form.subject}
                        onChange={(e) => changeSubject(e.target.value)}
                      />
                      <Field disabled={readOnly}
                        label="Jumlah Pertanyaan"
                        name="question_count"
                        type="number"
                        min={1}
                        max={100}
                        required
                        value={form.question_count}
                        onChange={(e) =>
                          update("question_count", e.target.value)
                        }
                      />
                      <Field disabled={readOnly} label="Mulai (WIB)" name="start_at" type="datetime-local" step="any" required value={form.start_at} onChange={e => update("start_at", e.target.value)} />
                      <Field disabled={readOnly}
                        label="Batas Waktu (WIB)"
                        name="deadline_at"
                        type="datetime-local"
                        step="any"
                        required
                        value={form.deadline_at}
                        onChange={(e) => update("deadline_at", e.target.value)}
                      />
                    </div>
                    <fieldset className="space-y-3 border-t border-slate-200 pt-6">
                      <legend className="sr-only">Jenis Soal</legend>
                      <h3 className="font-bold">Pengaturan pertanyaan</h3>
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        {[
                          [
                            "RANDOM",
                            "Pertanyaan random sesuai tema dan topik yang dipilih",
                          ],
                          ["SET", "Daftar pertanyaan spesifik yang dipilih"],
                        ].map(([type, label]) => (
                          <label
                            key={type}
                            className="flex h-full items-center gap-3 rounded-lg border border-slate-300 p-4"
                          >
                            <input
                              type="radio"
                               disabled={readOnly}
                              name="type"
                              value={type}
                              checked={form.type === type}
                              onChange={() => update("type", type)}
                            />{" "}
                            <span>{label}</span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                    <p role="status" className="rounded-lg bg-slate-100 p-3 text-sm text-slate-700">
                      Total detail: {total} / {form.question_count} (total tidak
                      boleh melebihi batas).
                    </p>
                    {total > Number(form.question_count) && (
                      <p role="alert">
                        Total detail melebihi batas. Kurangi baris atau soal
                        terpilih.
                      </p>
                    )}
                    {form.type === "RANDOM" ? (
                      <section className="space-y-3">
                        <RandomTable
                          rows={config}
                          topics={data.topics}
                          limit={form.question_count}
                          onChange={readOnly ? undefined : setConfig}
                          captionAction={addRowAction}
                        />
                      </section>
                    ) : (
                      <section className="space-y-3">
                        <TryoutSets codes={codes} active={activeSet} onActive={setActiveSet} onCodes={setCodes} questions={questions} onQuestions={setQuestions} readOnly={readOnly} action={addRowAction} buttonClass={actionClass} />
                      </section>
                    )}
                    {!readOnly && <div className={styles.footer}>
                    <button
                      type="submit"
                      className={primaryClass}
                      disabled={
                        total < 1 || total > Number(form.question_count)
                      }
                    >
                      Simpan Try Out
                    </button>{" "}
                    <button
                      type="button"
                      className={actionClass}
                      onClick={cancelEditor}
                    >
                      Batal
                    </button>
                    </div>}
                  </fieldset>
                </form>
                </div>
              </Panel>
            )}
            {selected && view.mode === "recipients" && (
              <Panel
                title={`Peserta: ${selected.title}`}
                titleAction={
                  <button
                    type="button"
                    className={primaryClass}
                    disabled={busy || !editable}
                    onClick={() => {
                      if (!editable) return;
                      setError("");
                      setFindingStudents(true);
                    }}
                  >
                    Cari Siswa
                  </button>
                }
                actions={<button type="button" className={actionClass} disabled={busy} onClick={() => setView(null)}>Tutup</button>}
              >
                {(
                  <>
                    {!editable && (
                      <p>
                        Try Out telah kedaluwarsa atau diarsipkan. Penerima hanya
                        dapat dilihat.
                      </p>
                    )}
                    {busy && (
                      <p role="status">Memuat atau menyimpan penerima…</p>
                    )}
                    <div role="region" aria-label="Penerima try out" tabIndex={0} className="min-w-0 max-w-full overflow-x-auto">
                      <table
                        className="w-full text-left text-sm"
                        aria-busy={busy}
                      >
                        <caption className="sr-only">
                          Siswa penerima peserta
                        </caption>
                        <thead>
                          <tr>
                            {[
                              "#",
                              "Nama Siswa",
                              "NISN",
                              "Status pengerjaan",
                              ...(editable ? ["Aksi"] : []),
                            ].map((label) => (
                              <th
                                scope="col"
                                className="border-b p-3"
                                key={label}
                              >
                                {label === "Aksi" ? <span className="sr-only">Aksi</span> : label}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {data.students
                            .filter((s) => s.assigned)
                            .map((s, index) => (
                              <tr key={s.id}>
                                <td className="p-3">{index + 1}</td>
                                <td className="p-3">{s.full_name}</td>
                                <td className="p-3">{s.nisn || "—"}</td>
                                <td className="p-3">
                                  {s.progress || "Belum Dikerjakan"}
                                </td>
                                {editable && (
                                  <td className="p-3 text-right">
                                    <button
                                      type="button"
                                      className={destructiveClass}
                                      disabled={busy}
                                      onClick={() => {
                                        if (busy || lock.current || !editable) return;
                                        if (window.confirm(`Hapus ${s.full_name} dari penerima peserta?`))
                                          return mutate("REMOVE", s.id);
                                      }}
                                      aria-label={`Hapus ${s.full_name}`}
                                    >
                                      Hapus
                                    </button>
                                  </td>
                                )}
                              </tr>
                            ))}
                          {!data.students.some((s) => s.assigned) && (
                            <tr>
                              <td colSpan={editable ? 5 : 4} className="p-5">
                                Belum ada siswa penerima. Gunakan Cari Siswa untuk menambahkan penerima.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </Panel>
            )}
          </>
        )}
        {selected &&
          view.mode === "recipients" &&
          !creating &&
          !editing &&
          editable &&
          findingStudents && (
            <AssignmentStudentDialog
              key={view.id}
              students={data.students}
              busy={busy}
              error={error}
              onAdd={(id) => mutate("ADD", id)}
              onClose={() => setFindingStudents(false)}
            />
          )}
        {data && showForm && !readOnly && !busy && addingRow && (
          <AssignmentRowDialog
            key={`${form.subject}:${form.type}:${activeSet}`}
            type={form.type}
            subject={form.subject}
            topics={data.topics}
            remaining={Math.max(0, Number(form.question_count) - total)}
            selected={questions.filter(q => q.set_code === activeSet)}
            onClose={() => setAddingRow(false)}
            onRandom={(row) =>
              setConfig((old) =>
                old.reduce((n, r) => n + Number(r.no_of_questions || 0), 0) +
                  row.no_of_questions <=
                Number(form.question_count)
                  ? [...old, row]
                  : old,
              )
            }
            onQuestion={(q) =>
              setQuestions((old) =>
                old.some((x) => x.id === q.id && x.set_code === activeSet)
                  ? old
                  : old.length < Number(form.question_count)
                    ? [...old, { ...q, set_code: activeSet }]
                    : old,
              )
            }
          />
        )}
        {archive && (
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="archive-title"
            className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-5"
          >
            <div className="min-w-0 w-full max-w-lg break-words space-y-4 rounded-xl bg-white p-6">
              <h2 id="archive-title" className="text-xl font-bold">
                Arsipkan try out?
              </h2>
              <p>
                {archive.title} akan hilang dari daftar. Pengarsipan permanen
                dan tidak dapat dibatalkan.
              </p>
              <div className="flex flex-col items-end justify-end gap-2 sm:flex-row">
              <button
                disabled={busy}
                className={destructiveClass}
                onClick={() => mutate("ARCHIVE")}
              >
                Ya, Arsipkan Permanen
              </button>{" "}
              <button
                disabled={busy}
                className={actionClass}
                onClick={() => setArchive(null)}
              >
                Batal
              </button>
              </div>
            </div>
          </section>
        )}
      </div>
      <SiteFooter />
    </main>
  );
}
