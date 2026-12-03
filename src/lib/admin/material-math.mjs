import katex from 'katex';
import { escapeMaterialHtml, sanitizeLearningMaterial } from './learning-material.mjs';

// Shared storage validation lives in learning-material.mjs (and the SQL migration).
import { safeMathSource } from './learning-material.mjs';
export { safeMathSource } from './learning-material.mjs';

export const MATH_EXAMPLES = ['\\frac{1}{2}', 'x^{2}', 'a_{n}', '\\sqrt{x}', '\\frac{-b \\pm \\sqrt{b^{2}-4ac}}{2a}'];
const literal = value => escapeMaterialHtml(String(value).replaceAll('&', String.fromCharCode(38) + 'amp;'));

export { formulaHtml } from './learning-material.mjs';
import { formulaHtml } from './learning-material.mjs';

export function renderFormula(node, source, display = 'inline', editable = false) {
  // Only locally generated KaTeX output is presentation HTML. Never trust stored HTML.
  node.textContent = source;
  try {
    if (!safeMathSource(literal(source))) throw new Error('Sumber rumus tidak diizinkan.');
    katex.render(source, node, { displayMode: display === 'display', throwOnError: true,
      trust: false, strict: 'error', maxExpand: 100, maxSize: 20, output: 'htmlAndMathml' });
    if (editable) {
      node.contentEditable = 'false';
      node.tabIndex = 0;
      node.setAttribute('role', 'button');
      node.setAttribute('aria-label', `Edit rumus: ${source}`);
      node.title = 'Klik atau tekan Enter untuk mengedit rumus';
    }
    return '';
  } catch {
    node.textContent = source;
    return 'Rumus belum valid atau perintah tidak didukung. Periksa kurung dan sintaks LaTeX.';
  }
}

/** Decorate sanitized source markers; no rendered subtree is ever persisted. */
export function hydrateMaterialMath(root, editable = false) {
  for (const node of root.querySelectorAll('span[data-math]')) {
    if (node.dataset.mathRendered === 'true') continue;
    renderFormula(node, node.getAttribute('data-math'), node.getAttribute('data-display'), editable);
    // Invalid legacy formulas must still be focusable/editable to repair them.
    if (editable) {
      node.contentEditable = 'false'; node.tabIndex = 0; node.setAttribute('role', 'button');
      node.setAttribute('aria-label', `Edit rumus: ${node.getAttribute('data-math')}`);
    }
    node.dataset.mathRendered = 'true';
  }
}

export function serializeMaterialEditor(root) {
  const clone = root.cloneNode(true);
  for (const node of clone.querySelectorAll('span[data-math]')) {
    if (node.hasAttribute('data-legacy-source')) {
      node.replaceWith(root.ownerDocument.createTextNode(node.getAttribute('data-legacy-source')));
      continue;
    }
    const template = root.ownerDocument.createElement('template');
    try { template.innerHTML = formulaHtml(node.getAttribute('data-math'), node.getAttribute('data-display')); }
    catch { template.content.append(root.ownerDocument.createTextNode(node.getAttribute('data-math') || '')); }
    node.replaceWith(template.content);
  }
  return sanitizeLearningMaterial(clone.innerHTML);
}

/** Only explicit paired delimiters, never $currency$, bare powers or plain prose. */
export function hydrateLegacyMath(root, editable = false) {
  const doc = root.ownerDocument;
  const walker = doc.createTreeWalker(root, 4);
  const texts = [];
  while (walker.nextNode()) if (!walker.currentNode.parentElement?.closest('[data-math],pre,code,a')) texts.push(walker.currentNode);
  for (const text of texts) {
    const pattern = /\\\(([\s\S]+?)\\\)|\\\[([\s\S]+?)\\\]|\$\$([\s\S]+?)\$\$/g;
    const fragment = doc.createDocumentFragment();
    let offset = 0, changed = false;
    for (const match of text.data.matchAll(pattern)) {
      const source = match[1] ?? match[2] ?? match[3];
      const node = doc.createElement('span');
      const display = match[1] === undefined ? 'display' : 'inline';
      if (renderFormula(node, source, display, editable)) continue;
      if (editable) {
        node.setAttribute('data-math', source); node.setAttribute('data-display', display);
        node.setAttribute('data-legacy-source', match[0]); node.dataset.mathRendered = 'true';
      }
      fragment.append(doc.createTextNode(text.data.slice(offset, match.index)), node);
      offset = match.index + match[0].length; changed = true;
    }
    if (changed) { fragment.append(doc.createTextNode(text.data.slice(offset))); text.replaceWith(fragment); }
  }
}
