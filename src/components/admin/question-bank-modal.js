"use client";

import { useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { bankModalKeys, nestedBankDialog } from '@/lib/admin/question-bank-ui.mjs';

export default function QuestionBankModal({children, onClose}) {
  const panel = useRef(null);
  const close = useRef(onClose);
  useLayoutEffect(() => { close.current = onClose; });
  useLayoutEffect(() => {
    const previous = document.activeElement;
    const panelNode = panel.current;
    const overflow = document.body.style.overflow;
    const bodyStyle = document.body.getAttribute('style');
    document.body.style.overflow = 'hidden';
    panel.current.focus();
    const keys = event => bankModalKeys(event, panel.current, () => close.current(), document);
    const focus = event => {
      if (!panel.current.contains(event.target) && !nestedBankDialog(document, panel.current)) panel.current.focus();
    };
    document.addEventListener('keydown', keys);
    document.addEventListener('focusin', focus);
    return () => {
      document.removeEventListener('keydown', keys);
      document.removeEventListener('focusin', focus);
      // Child fullscreen layout cleanups restore their own scroll/focus snapshot.
      // Restore the outer modal last, also when both are removed in one commit.
      const restore = () => {
        document.body.style.overflow = overflow;
        if (bodyStyle === null) document.body.removeAttribute('style');
        else document.body.setAttribute('style', bodyStyle);
        if (previous?.isConnected) previous.focus();
      };
      restore();
      queueMicrotask(() => { if (!panelNode.isConnected) restore(); });
    };
  }, []);
  return createPortal(<div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-sm md:p-6">
    <section ref={panel} role="dialog" aria-modal="true" aria-labelledby="bank-review-title" tabIndex={-1} className="mx-auto max-w-6xl space-y-5 rounded-2xl border border-slate-200 bg-white p-5 text-slate-800 shadow-2xl outline-none sm:p-8 [&_button]:border [&_button]:border-slate-300 [&_button:not([class])]:rounded-lg [&_button:not([class])]:px-4 [&_button:not([class])]:py-2 [&_button:not([class])]:text-sm [&_button:not([class])]:font-bold [&_button:disabled]:opacity-60">{children}</section>
  </div>, document.body);
}
