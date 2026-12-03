// DOM-only operations; no execCommand dependency for clipboard/image insertion.
export function editorRange(editor, bookmark) {
  const selection = editor.ownerDocument.getSelection();
  const candidate = bookmark || (selection?.rangeCount ? selection.getRangeAt(0) : null);
  if (candidate && editor.contains(candidate.startContainer) && editor.contains(candidate.endContainer)) {
    const range = editor.ownerDocument.createRange();
    range.setStart(candidate.startContainer, candidate.startOffset);
    range.setEnd(candidate.endContainer, candidate.endOffset);
    return range;
  }
  const range = editor.ownerDocument.createRange();
  range.selectNodeContents(editor);
  range.collapse(false);
  return range;
}

export function snapshotEditorRange(range) {
  return { startContainer: range.startContainer, startOffset: range.startOffset,
    endContainer: range.endContainer, endOffset: range.endOffset };
}

// Ranges are live: removing a host mutates even cloneRange(). Keep static node
// endpoints while moving it, then reconstruct the range once reattached.
export function moveEditorHost(editor, move) {
  const range = editorRange(editor);
  const start = range.startContainer, end = range.endContainer;
  const startOffset = range.startOffset, endOffset = range.endOffset;
  move();
  range.setStart(start, startOffset);
  range.setEnd(end, endOffset);
  restoreEditorRange(editor, range);
}

export function restoreEditorRange(editor, range) {
  editor.focus({ preventScroll: true });
  const selection = editor.ownerDocument.getSelection();
  selection.removeAllRanges();
  selection.addRange(editorRange(editor, range));
}

// Callers must supply already sanitized HTML. Range insertion also works when
// execCommand is missing/disabled (including jsdom and newer browser engines).
export function insertEditorHtml(editor, html, bookmark) {
  const range = editorRange(editor, bookmark);
  const template = editor.ownerDocument.createElement('template');
  template.innerHTML = html;
  const last = template.content.lastChild;
  if (!last) return range;
  range.deleteContents();
  range.insertNode(template.content);
  range.setStartAfter(last);
  range.collapse(true);
  restoreEditorRange(editor, range);
  return range.cloneRange();
}

export function lockEditorScroll(doc) {
  const snapshots = [doc.body, doc.documentElement].map(node => ({
    node, style: node.getAttribute('style'), x: node.scrollLeft, y: node.scrollTop,
  }));
  for (const { node } of snapshots) node.style.setProperty('overflow', 'hidden', 'important');
  return () => {
    for (const { node, style, x, y } of snapshots) {
      if (style === null) node.removeAttribute('style');
      else node.setAttribute('style', style);
      node.scrollLeft = x;
      node.scrollTop = y;
    }
  };
}

export function fullscreenEditorKeys(event, panel, exit) {
  if (event.key === 'Escape') {
    event.preventDefault();
    event.stopImmediatePropagation();
    exit();
    return;
  }
  if (event.key !== 'Tab') return;
  const focusable = [...panel.querySelectorAll('button:not(:disabled), input:not(:disabled):not([type="file"]), textarea:not(:disabled), select:not(:disabled), [contenteditable="true"], [tabindex="0"]')]
    .filter(node => !node.hidden && node.getAttribute('aria-hidden') !== 'true');
  const first = focusable[0] || panel, last = focusable.at(-1) || panel;
  const active = panel.ownerDocument.activeElement;
  if (!panel.contains(active) || event.shiftKey && active === first || !event.shiftKey && active === last) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  }
}
