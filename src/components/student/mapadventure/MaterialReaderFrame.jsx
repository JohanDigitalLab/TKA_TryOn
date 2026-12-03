"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { lockEditorScroll } from "@/lib/admin/rich-text-editor-dom.mjs";

/** One portal host: moving between parents never remounts the reader or PDF. */
export default function MaterialReaderFrame({ children, footer, contentRef, onReadChange }) {
  const mount = useRef(null), panel = useRef(null), toggle = useRef(null);
  const body = useRef(null), sentinel = useRef(null), footerNode = useRef(null);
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
        const nodes = [panel.current, ...panel.current.querySelectorAll('button:not(:disabled),a[href],iframe,[tabindex="0"]')]
          .filter(node => node.getClientRects().length && !node.closest('[hidden],[inert]'));
        const index = nodes.indexOf(document.activeElement);
        const next = index < 0 ? (event.shiftKey ? nodes.at(-1) : nodes[0]) :
          nodes[(index + (event.shiftKey ? -1 : 1) + nodes.length) % nodes.length];
        // Native focus scrolling can jump a sticky toolbar back to its flow position.
        event.preventDefault();
        (next || panel.current).focus({ preventScroll: true });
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
  useLayoutEffect(() => {
    if (!host) return;
    const root = panel.current, end = sentinel.current, contents = body.current;
    let active = true;
    const check = () => {
      if (!active || !root.clientHeight) return;
      const bounds = root.getBoundingClientRect();
      const bottom = end.getBoundingClientRect().bottom;
      const visibleBottom = bounds.bottom - footerNode.current.getBoundingClientRect().height;
      // Do not latch: a late image/formula can move an initially visible end away.
      onReadChange(root.scrollHeight <= root.clientHeight + 2 ||
        (bottom <= visibleBottom + 4 && bottom >= bounds.top));
    };
    const observer = new IntersectionObserver(check, { root, threshold: [0, 1] });
    observer.observe(end);
    const resize = new ResizeObserver(check);
    [root, contents, footerNode.current].forEach(node => resize.observe(node));
    root.addEventListener("scroll", check, { passive: true });
    contents.addEventListener("load", check, true);
    window.addEventListener("resize", check);
    const frame = requestAnimationFrame(check);
    check();
    return () => {
      active = false;
      cancelAnimationFrame(frame);
      observer.disconnect(); resize.disconnect();
      root.removeEventListener("scroll", check);
      contents.removeEventListener("load", check, true);
      window.removeEventListener("resize", check);
    };
  }, [host, fullscreen, onReadChange]);
  return <div ref={mount} className="map-material-mount">{host && createPortal(
    <section ref={node => { panel.current = node; contentRef.current = node; }} className={`map-material-reader${fullscreen ? " map-material-fullscreen" : ""}`}
      data-material-fullscreen={fullscreen || undefined} role={fullscreen ? "dialog" : undefined}
      aria-modal={fullscreen ? "true" : undefined} aria-label="Pembaca materi Kemah Ilmu" tabIndex={0}>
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
      <div ref={body} className="map-material-scroll" role="region"
        aria-label="Isi materi pembelajaran">{children}<div ref={sentinel} data-material-end aria-hidden="true" /></div>
      <footer ref={footerNode} className="map-material-footer">{footer}</footer>
    </section>, host)}</div>;
}
