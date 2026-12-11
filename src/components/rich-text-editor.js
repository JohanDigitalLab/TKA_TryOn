"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Bold, Italic, Underline, Superscript, Subscript, List, ListOrdered, RemoveFormatting, Sigma, ImagePlus, Maximize2, Minimize2 } from "lucide-react";
import { clipboardMaterialHtml, sanitizeLearningMaterial, escapeMaterialHtml, safeMaterialUrl } from "@/lib/admin/learning-material.mjs";
import { materialContentHtml } from "@/lib/material-content.mjs";
import { ICON_MAX_BYTES, ICON_TYPES, validateTopicIcon } from "@/lib/admin/master-fields.mjs";
import { editorRange, snapshotEditorRange, moveEditorHost, restoreEditorRange, insertEditorHtml, lockEditorScroll, fullscreenEditorKeys } from "@/lib/admin/rich-text-editor-dom.mjs";

import { MATH_EXAMPLES, formulaHtml, renderFormula, hydrateMaterialMath, hydrateLegacyMath, serializeMaterialEditor } from "@/lib/admin/material-math.mjs";
import "./material-content.css";

const commands = [
  ["bold", "Tebal", Bold],
  ["italic", "Miring", Italic],
  ["underline", "Garis bawah", Underline],
  ["superscript", "Pangkat", Superscript],
  ["subscript", "Subscript", Subscript],
  ["insertUnorderedList", "Daftar poin", List],
  ["insertOrderedList", "Daftar nomor", ListOrdered],
  ["removeFormat", "Hapus format", RemoveFormatting],
];
const buttonClass = "rounded border border-slate-300 px-2 py-1 text-xs hover:bg-slate-100 disabled:opacity-50";

export default function RichTextEditor({ id: suppliedId, value = "", onChange, onBusy, disabled = false, label = "Editor teks", uploadImage, className = "", compact = false }) {
  const generatedId = useId();
  const id = suppliedId || generatedId;
  const mount = useRef(null), editor = useRef(null), panel = useRef(null), fileInput = useRef(null);
  const bookmark = useRef(null), operation = useRef(null), alive = useRef(false);
  const latest = useRef({ onChange, onBusy, disabled, uploadImage });
  const lastHtml = useRef(null);
  const returnFocus = useRef(null);
  const [host, setHost] = useState(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [alt, setAlt] = useState("");
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");
  const [formula, setFormula] = useState(null);
  const [latex, setLatex] = useState("");
  const [mathDisplay, setMathDisplay] = useState("inline");
  const [mathError, setMathError] = useState("");
  const mathDialog = useRef(null), mathInput = useRef(null), mathPreview = useRef(null);
  const formulaState = useRef(null);
  useLayoutEffect(() => { formulaState.current = formula; }, [formula]);
  const locked = disabled || uploading;

  function closeFormula() {
    const previous = formulaState.current;
    setFormula(null);
    if (previous?.trigger?.isConnected) previous.trigger.focus({ preventScroll: true });
  }
  function openFormula(node = null, trigger = null) {
    if (locked) return;
    remember();
    setLatex(node?.getAttribute("data-math") || MATH_EXAMPLES[0]);
    setMathDisplay(node?.getAttribute("data-display") || "inline");
    setFormula({ node, trigger, range: bookmark.current });
  }
  useLayoutEffect(() => {
    if (!formula) return;
    mathInput.current?.focus();
    const keys = event => fullscreenEditorKeys(event, mathDialog.current, closeFormula);
    window.addEventListener("keydown", keys, true);
    return () => window.removeEventListener("keydown", keys, true);
  }, [formula]);
  useLayoutEffect(() => {
    if (formula && mathPreview.current) setMathError(renderFormula(mathPreview.current, latex, mathDisplay));
  }, [formula, latex, mathDisplay]);

  useLayoutEffect(() => { latest.current = { onChange, onBusy, disabled, uploadImage }; });
  useLayoutEffect(() => {
    alive.current = true;
    const target = document.createElement("div");
    target.dataset.richTextHost = "";
    mount.current.appendChild(target);
    // A single portal target survives normal/fullscreen moves, including its selection.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHost(target);
    return () => {
      alive.current = false;
      if (operation.current) {
        operation.current.abort();
        operation.current = null;
        latest.current.onBusy?.(false);
      }
      target.remove();
    };
  }, []);

  useLayoutEffect(() => {
    if (!editor.current) return;
    // Nilai yang dikirim kembali parent setelah onChange adalah hasil serialisasi editor itu sendiri.
    // Menormalkannya lagi TIDAK idempoten: teks tanpa tag di-escape ulang sehingga "a&nbsp;" menjadi
    // "a&nbsp;" (dan "&" menjadi "&"). Dulu hal itu menulis ulang innerHTML pada setiap ketikan —
    // spasi tampak "terkonversi" menjadi &nbsp; dan caret melompat ke awal. Konversi normal kini hanya
    // berjalan untuk nilai eksternal (saat loading/restore), tidak selama mengetik.
    if (String(value ?? "") === lastHtml.current) return;
    const safe = materialContentHtml(value);
    if (safe !== lastHtml.current) {
      // External controlled replacement invalidates pending insertions into the old value.
      if (operation.current) {
        operation.current.abort();
        operation.current = null;
        latest.current.onBusy?.(false);
        setUploading(false);
      }
      editor.current.innerHTML = safe;
      hydrateMaterialMath(editor.current, true);
      hydrateLegacyMath(editor.current, true);
      setFormula(null);
      lastHtml.current = safe;
      bookmark.current = null;
    }
  }, [value, host]);

  useLayoutEffect(() => {
    if (!host) return;
    if (!fullscreen) {
      if (host.parentNode !== mount.current) mount.current.appendChild(host);
      // React restores pre-commit focus after layout cleanup; restore our trigger
      // in layout setup as well, after the host has reached its final parent.
      if (returnFocus.current?.isConnected) returnFocus.current.focus({ preventScroll: true });
      return;
    }
    const editorNode = editor.current, mountNode = mount.current;
    moveEditorHost(editorNode, () => document.body.appendChild(host));
    const unlock = lockEditorScroll(document);
    const keys = event => {
      if (formulaState.current) return;
      fullscreenEditorKeys(event, panel.current, () => setFullscreen(false));
    };
    window.addEventListener("keydown", keys, true);
    return () => {
      window.removeEventListener("keydown", keys, true);
      if (mountNode.isConnected) moveEditorHost(editorNode, () => mountNode.appendChild(host));
      unlock();
      if (returnFocus.current?.isConnected) returnFocus.current.focus({ preventScroll: true });
    };
  }, [fullscreen, host]);

  function sync() {
    if (!alive.current || latest.current.disabled) return;
    const html = serializeMaterialEditor(editor.current);
    lastHtml.current = html;
    latest.current.onChange(html);
  }
  function remember() {
    const selection = document.getSelection();
    if (selection?.rangeCount && editor.current.contains(selection.getRangeAt(0).commonAncestorContainer)) {
      bookmark.current = snapshotEditorRange(selection.getRangeAt(0));
    } else if (!bookmark.current) bookmark.current = snapshotEditorRange(editorRange(editor.current));
  }
  function insert(html, range) {
    bookmark.current = insertEditorHtml(editor.current, sanitizeLearningMaterial(html), range);
    hydrateMaterialMath(editor.current, true);
    sync();
  }
  async function upload(files, range, description) {
    if (latest.current.disabled || operation.current || !files.length || !latest.current.uploadImage) return;
    const controller = new AbortController();
    operation.current = controller;
    const current = () => alive.current && operation.current === controller && !controller.signal.aborted && !latest.current.disabled;
    setError("");
    setUploading(true);
    latest.current.onBusy?.(true);
    let position = snapshotEditorRange(range);
    const failures = [];
    try {
      for (const file of files) {
        try {
          if (!ICON_TYPES[file.type] || !file.size || file.size > ICON_MAX_BYTES) throw new Error("Gunakan PNG, JPEG, atau WebP maksimal 2 MB.");
          const bytes = new Uint8Array(await file.arrayBuffer());
          if (!current()) return;
          validateTopicIcon(bytes, file.type);
          const uploadedUrl = await latest.current.uploadImage(file, { signal: controller.signal });
          if (!current()) return;
          const url = safeMaterialUrl(uploadedUrl);
          if (!url) throw new Error("URL gambar permanen tidak valid.");
          position = insertEditorHtml(editor.current, sanitizeLearningMaterial(`<img src="${escapeMaterialHtml(url)}" alt="${escapeMaterialHtml(description)}">`), position);
          position = snapshotEditorRange(position);
          bookmark.current = position;
          sync();
        } catch (err) {
          if (!current()) return;
          failures.push(err.message || "Unggah gambar gagal.");
        }
      }
      if (current() && failures.length) setError(failures.join(" "));
    } finally {
      if (alive.current && operation.current === controller) {
        operation.current = null;
        setUploading(false);
        latest.current.onBusy?.(false);
      }
    }
  }
  function paste(event) {
    event.preventDefault();
    if (locked || operation.current) return;
    setError("");
    const html = event.clipboardData.getData("text/html"), text = event.clipboardData.getData("text/plain");
    const warnings = new Set();
    const types = Array.from(event.clipboardData.types || []);
    if (!html && types.some(type => /^(?:application|text)\/rtf$/i.test(type))) warnings.add("Clipboard hanya menyediakan RTF, bukan HTML OfficeMath. Teks biasa/gambar yang tersedia tetap ditempel; pecahan dan pangkat RTF tidak dikonversi.");
    const files = [...(event.clipboardData.files || [])];
    if (!files.length) {
      for (const item of event.clipboardData.items || []) if (item.kind === "file") {
        const file = item.getAsFile();
        if (file) files.push(file);
      }
    }
    // Convert in an inert document and sanitize before anything reaches the live editor.
    const safe = sanitizeLearningMaterial(clipboardMaterialHtml(html, text, { onWarning: message => warnings.add(message) }));
    if (!uploadImage && files.length) warnings.add("Unggah gambar tidak tersedia untuk kolom ini.");
    if (!html && files.length) warnings.add("Clipboard gambar tidak menyertakan sumber OfficeMath/MathML. Gambar diunggah melalui alur biasa, bukan rumus editable.");
    setWarning([...warnings].join(" "));
    let position = editorRange(editor.current);
    if (safe) { insert(safe, position); position = editorRange(editor.current, bookmark.current); }
    if (files.length) void upload(files, position.cloneRange(), alt);
  }

  return <div ref={mount} className={`mt-1 font-normal ${className}`}>{host && createPortal(
    <div ref={panel} role={fullscreen ? "dialog" : undefined} aria-modal={fullscreen ? "true" : undefined}
      aria-label={fullscreen ? `Editor ${label.toLowerCase()} layar penuh` : undefined} tabIndex={-1}
      aria-busy={uploading} className={fullscreen ? "fixed inset-0 z-[100] flex flex-col bg-white p-4 text-slate-950" : "rounded-lg border border-slate-300 bg-white text-slate-950"}
      onMouseDown={event => event.stopPropagation()}
      onClick={event => {
        event.stopPropagation();
        // A portal still bubbles through its React parent label. Cancel label activation
        // for content clicks, but preserve native button/input/link behavior.
        if (!event.target.closest("button,input,a,textarea,select,[data-math]")) event.preventDefault();
      }}>
      <div role="toolbar" aria-label={`Format ${label}`} className={`flex flex-wrap items-center gap-1 border-b border-slate-200 ${compact && !fullscreen ? "p-1" : "p-2"}`}>
        {commands.map(([command, cmdLabel, Icon]) => <button key={command} type="button" aria-label={cmdLabel} title={cmdLabel} disabled={locked} className={buttonClass}
          onMouseDown={event => { event.preventDefault(); remember(); }}
          onClick={() => {
            if (locked) return;
            restoreEditorRange(editor.current, bookmark.current);
            if (typeof document.execCommand === "function") { document.execCommand(command, false); sync(); }
            else setError("Format ini tidak tersedia di browser ini. Kamu tetap dapat menempel teks berformat.");
          }}><Icon size={15} className="sm:hidden" aria-hidden="true" /><span className="hidden sm:inline">{cmdLabel}</span></button>)}
        <button type="button" aria-label="Rumus" title="Rumus" className={buttonClass} disabled={locked} onMouseDown={event => { event.preventDefault(); remember(); }}
          onClick={event => openFormula(null, event.currentTarget)}><Sigma size={15} className="sm:hidden" aria-hidden="true" /><span className="hidden sm:inline">Rumus</span></button>
        {uploadImage && <><input aria-label="Deskripsi gambar" placeholder="Deskripsi gambar" value={alt} disabled={locked} onChange={event => setAlt(event.target.value)}
          className="min-w-0 rounded border border-slate-300 px-2 py-1 text-xs" />
        <button type="button" aria-label="Sisipkan gambar" title="Sisipkan gambar" disabled={locked} className={buttonClass} onMouseDown={event => { event.preventDefault(); remember(); }}
          onClick={() => { if (!locked) { remember(); fileInput.current.click(); } }}><ImagePlus size={15} className="sm:hidden" aria-hidden="true" /><span className="hidden sm:inline">Sisipkan gambar</span></button>
        <input ref={fileInput} type="file" hidden accept="image/png,image/jpeg,image/webp" disabled={locked} aria-label="Pilih gambar materi"
          onChange={event => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void upload([file], editorRange(editor.current, bookmark.current), alt);
          }} /></>}
        <button type="button" disabled={disabled} className={buttonClass} aria-pressed={fullscreen} aria-label={fullscreen ? "Keluar layar penuh" : "Layar penuh"} title={fullscreen ? "Keluar layar penuh" : "Layar penuh"}
          onMouseDown={event => event.preventDefault()} onClick={event => {
            if (!fullscreen) returnFocus.current = event.currentTarget;
            setFullscreen(previous => !previous);
          }}>{fullscreen ? <Minimize2 size={15} className="sm:hidden" aria-hidden="true" /> : <Maximize2 size={15} className="sm:hidden" aria-hidden="true" />}<span className="hidden sm:inline">{fullscreen ? "Keluar layar penuh" : "Layar penuh"}</span></button>
      </div>
      <p id={`${id}-help`} className={`${compact && !fullscreen ? "px-2 py-1" : "px-3 py-2"} text-xs text-slate-600`} role="status">
        {uploading ? "Mengunggah gambar… Tunggu sebelum menyimpan atau menutup formulir." : uploadImage ? "Tempel teks/HTML atau gambar PNG, JPEG, WebP maksimal 2 MB. Hasil tempel dari Word mungkin perlu dirapikan." : "Tempel teks/HTML. Hasil tempel dari Word mungkin perlu dirapikan."}
      </p>
      <div id={id} ref={editor} role="textbox" aria-label={label} aria-multiline="true" aria-describedby={`${id}-help`}
        aria-disabled={locked} contentEditable={!locked} suppressContentEditableWarning
        className={`material-content ${fullscreen ? "min-h-0 flex-1" : compact ? "min-h-20 max-h-48" : "min-h-48 max-h-80"} overflow-auto ${compact && !fullscreen ? "p-2" : "p-3"} outline-none`}
        onInput={() => { if (!locked && !operation.current) sync(); }} onPaste={paste} onDrop={event => event.preventDefault()}
        onClick={event => {
          const node = event.target.closest('[data-math]');
          if (node && editor.current.contains(node)) { event.preventDefault(); openFormula(node, node); }
        }}
        onKeyDown={event => {
          const node = event.target.closest('[data-math]');
          if (node && ['Enter', ' '].includes(event.key)) { event.preventDefault(); event.stopPropagation(); openFormula(node, node); }
        }}
        onKeyUp={remember} onMouseUp={remember} />
      {formula && createPortal(<div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/40 p-4" onMouseDown={event => event.stopPropagation()} onClick={event => event.stopPropagation()}>
        <div ref={mathDialog} role="dialog" aria-modal="true" aria-label="Rumus matematika" tabIndex={-1}
          className="max-h-[90vh] w-full max-w-xl overflow-auto rounded-xl bg-white p-5 shadow-xl">
          <h3 className="text-lg font-bold">{formula.node ? "Edit rumus" : "Sisipkan rumus"}</h3>
          <label htmlFor={`${id}-latex`}>Sumber LaTeX (tanpa delimiter)</label>
          <textarea ref={mathInput} id={`${id}-latex`} aria-label="Sumber LaTeX" maxLength={4096} value={latex}
            onChange={event => setLatex(event.target.value)} className="my-2 block w-full rounded border p-2 font-mono" />
          <label htmlFor={`${id}-math-display`}>Tampilan</label>
          <select id={`${id}-math-display`} aria-label="Tampilan rumus" value={mathDisplay} onChange={event => setMathDisplay(event.target.value)} className="m-2 rounded border p-2">
            <option value="inline">Sebaris</option><option value="display">Blok terpisah</option>
          </select>
          <div className="flex flex-wrap gap-1">{MATH_EXAMPLES.map(example => <button key={example} type="button" className={buttonClass} onClick={() => setLatex(example)}>{example}</button>)}</div>
          <p className="mt-3 text-xs">Pratinjau — klik rumus di editor atau fokuskan lalu tekan Enter untuk mengedit. Escape membatalkan dialog.</p>
          <div ref={mathPreview} aria-label="Pratinjau rumus" className="min-h-16 overflow-auto p-3" />
          {mathError && <p role="alert" className="text-sm text-red-700">{mathError}</p>}
          <div className="mt-3 flex gap-2">
            <button type="button" className={buttonClass} disabled={locked || !!mathError} onClick={() => {
              if (locked || mathError) return;
              try {
                const html = formulaHtml(latex, mathDisplay);
                let range = formula.range;
                if (formula.node) {
                  if (!editor.current.contains(formula.node)) { closeFormula(); return; }
                  range = document.createRange(); range.selectNode(formula.node);
                }
                setFormula(null); insert(html, range);
              } catch (err) { setMathError(err.message); }
            }}>Terapkan rumus</button>
            <button type="button" className={buttonClass} onClick={closeFormula}>Batal</button>
          </div>
        </div>
      </div>, document.body)}
      {error && <p role="alert" className="p-2 text-sm text-red-700">{error}</p>}
      {warning && <p role="alert" className="p-2 text-sm text-amber-800">{warning}</p>}
    </div>, host)}</div>;
}
