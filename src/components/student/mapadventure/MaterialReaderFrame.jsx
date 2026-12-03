"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { lockEditorScroll } from "@/lib/admin/rich-text-editor-dom.mjs";

/** One portal host: moving between parents never remounts the reader or PDF. */
export default function MaterialReaderFrame({ children, footer, contentRef, onScroll }) {
  const mount = useRef(null), panel = useRef(null), toggle = useRef(null);
  const restore = useRef(false), savedScroll = useRef(0);
  const [host, setHost] = useState(null);
  const [fullscreen, setFullscreen] = useState(false);
  useLayoutEffect(() => {
    const target = document.createElement("div");
    target.dataset.materialReaderHost = "";
    mount.current.appendChild(target);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHost(target);
    return () => target.remove();
  }, []);
  useLayoutEffect(() => {
    if (!host) return;
    if (!fullscreen) {
      mount.current.appendChild(host);
      if (restore.current) {
        contentRef.current.scrollTop = savedScroll.current;
        toggle.current?.focus({ preventScroll: true });
      }
      return;
    }
    const mountNode = mount.current, scrollNode = contentRef.current, toggleNode = toggle.current;
    const scrollTop = savedScroll.current;
    document.body.appendChild(host);
    contentRef.current.scrollTop = scrollTop;
    const unlock = lockEditorScroll(document);
    restore.current = true;
    toggle.current?.focus({ preventScroll: true });
    const keys = event => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        savedScroll.current = scrollNode.scrollTop;
        setFullscreen(false);
      } else if (event.key === "Tab") {
        const nodes = [...panel.current.querySelectorAll('button:not(:disabled),a[href],iframe,[tabindex="0"]')]
          .filter(node => node.getClientRects().length && !node.closest('[hidden],[inert]'));
        const first = nodes[0] || panel.current, last = nodes.at(-1) || panel.current;
        const active = document.activeElement;
        if (!panel.current.contains(active) || event.shiftKey && active === first || !event.shiftKey && active === last) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
        }
      }
    };
    const focus = event => {
      if (!panel.current.contains(event.target)) toggle.current?.focus({ preventScroll: true });
    };
    window.addEventListener("keydown", keys, true);
    document.addEventListener("focusin", focus);
    return () => {
      window.removeEventListener("keydown", keys, true);
      document.removeEventListener("focusin", focus);
      const top = scrollNode.scrollTop;
      if (mountNode.isConnected) mountNode.appendChild(host);
      scrollNode.scrollTop = top;
      unlock();
      toggleNode?.focus({ preventScroll: true });
    };
  }, [fullscreen, host, contentRef]);
  return <div ref={mount}>{host && createPortal(
    <section ref={panel} className={`map-material-reader${fullscreen ? " map-material-fullscreen" : ""}`}
      data-material-fullscreen={fullscreen || undefined} role={fullscreen ? "dialog" : undefined}
      aria-modal={fullscreen ? "true" : undefined} aria-label="Pembaca materi Kemah Ilmu" tabIndex={-1}>
      <header className="map-material-toolbar">
        <span>Materi pembelajaran</span>
        <button ref={toggle} type="button" aria-pressed={fullscreen}
          onClick={() => {
            savedScroll.current = contentRef.current.scrollTop;
            setFullscreen(previous => !previous);
          }}>
          {fullscreen ? "Keluar layar penuh" : "Baca layar penuh"}
        </button>
      </header>
      <div ref={contentRef} className="map-material-scroll" tabIndex={0} role="region"
        aria-label="Isi materi pembelajaran" onScroll={onScroll}>{children}</div>
      <footer className="map-material-footer">{footer}</footer>
    </section>, host)}</div>;
}
