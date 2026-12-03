import { convertOfficeClipboardMath, prepareOfficeClipboardHtml, OFFICE_CLIPBOARD_LIMIT } from './office-math.mjs';

// Keep this tokenizer in lockstep with migration-admin-settings-topics-security.sql.
// It intentionally does not repair HTML, decode entities, or normalize URLs.
const ALLOWED = new Set(['p', 'br', 'b', 'strong', 'i', 'em', 'u', 'ul', 'ol', 'li',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'div', 'table', 'thead',
  'tbody', 'tfoot', 'tr', 'th', 'td', 'a', 'img', 'sup', 'sub', 'span']);
const RAW = new Set(['script', 'style', 'svg', 'math', 'iframe', 'object', 'embed',
  'template', 'textarea', 'title', 'xmp', 'noembed', 'noframes', 'noscript', 'plaintext']);
const SPACE = /[ \t\n\r\f]/;
const ENTITIES = /^&(?:amp;|lt;|gt;|quot;|#39;|nbsp;)/;

/** Return the original SQL-contract URL, or an empty string. Never trim/decode. */
export function safeMaterialUrl(value) {
  const url = String(value ?? '');
  if (/[^a-z0-9._~:/?#=+!$(),;-]/i.test(url) || !url) return '';
  return url.startsWith('/') && !url.startsWith('//') ||
    /^https?:\/\/[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?(?::[0-9]{1,5})?(?:[/?#][a-z0-9._~:/?#=+!$(),;-]*)?$/i.test(url) ? url : '';
}

/** Escape text/attributes, preserving only the six canonical SQL references. */
export function escapeMaterialHtml(value) {
  return String(value ?? '').replace(/&(?:amp;|lt;|gt;|quot;|#39;|nbsp;)|[&<>"'\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/g,
    c => ENTITIES.test(c) ? c : ({ '&': '\u0026amp;', '<': '\u0026lt;', '>': '\u0026gt;', '"': '\u0026quot;', "'": '\u0026#39;' }[c] ?? ''));
}

// A deliberately small TeX vocabulary: no macros, URLs, HTML, file IO or styling.
export const MATH_COMMANDS = 'frac|dfrac|tfrac|sqrt|pm|mp|times|div|cdot|le|ge|leq|geq|ne|neq|approx|equiv|infty|pi|theta|alpha|beta|gamma|delta|Delta|sigma|Sigma|omega|Omega|lambda|mu|rho|phi|varphi|sin|cos|tan|log|ln|exp|lim|sum|prod|int|left|right|big|Big|langle|rangle|lvert|rvert|lceil|rceil|lfloor|rfloor|overline|underline|vec|hat|bar|text|textasciicircum|mathrm|mathbf|mathit|mathbb|quad|qquad|begin|end|in|notin|subset|cup|cap|emptyset|forall|exists|rightarrow|Rightarrow|degree';
export function safeMathSource(value) {
  const s = String(value ?? '');
  if (!s.replaceAll(' ', '') || [...s].length > 4096 || new TextEncoder().encode(s).length > 8192 || /[<>\u0000-\u001f\u007f-\u009f]/.test(s)) return false;
  if (s.replace(/&(?:amp;|lt;|gt;|quot;|#39;|nbsp;)/g, '').includes('&')) return false;
  return !/\\[A-Za-z]+/.test(s.replace(new RegExp('\\\\(?:' + MATH_COMMANDS + ')(?![A-Za-z])', 'g'), ''));
}

/** Single canonical source constructor, shared by paste and the formula dialog. */
export function formulaHtml(source, display = 'inline') {
  const encoded = escapeMaterialHtml(String(source).replaceAll('&', '\u0026amp;'));
  if (!safeMathSource(encoded) || !['inline', 'display'].includes(display)) throw new Error('Rumus tidak aman atau melebihi batas 4096 karakter/8192 byte.');
  return `<span data-math="${encoded}" data-display="${display}"></span>`;
}

/** Conservative quote-aware reconstruction; malformed/unclosed input fails closed. */
export function sanitizeLearningMaterial(value) {
  const s = String(value ?? '');
  const output = [];
  let i = 0, dropTag = '', dropDepth = 0;
  while (i < s.length) {
    if (s[i] !== '<') {
      let end = s.indexOf('<', i);
      if (end < 0) end = s.length;
      if (!dropDepth) output.push(escapeMaterialHtml(s.slice(i, end)));
      i = end;
      continue;
    }
    if (s.startsWith('<!--', i)) {
      const end = s.indexOf('-->', i + 4);
      if (end < 0) break;
      i = end + 3;
      continue;
    }
    let j = i + 1, quote = '', valid = true;
    for (; j < s.length; j++) {
      const c = s[j];
      if (quote) { if (c === quote) quote = ''; }
      else if (c === '"' || c === "'") quote = c;
      else if (c === '>') break;
      else if (c === '<') valid = false;
    }
    if (j === s.length) break;
    const finish = j;
    let k = i + 1;
    i = j + 1;
    const closing = s[k] === '/';
    if (closing) k++;
    let start = k;
    while (k < finish && /[A-Za-z0-9]/.test(s[k])) k++;
    const tag = s.slice(start, k).toLowerCase();
    if (!/^[a-z]/.test(tag) || k < finish && !SPACE.test(s[k]) && s[k] !== '/') continue;
    if (dropDepth) {
      if (tag === dropTag) dropDepth += closing ? -1 : 1;
      continue;
    }
    if (!closing && RAW.has(tag)) { dropTag = tag; dropDepth = 1; continue; }
    if (!ALLOWED.has(tag)) continue;
    const attrs = Object.create(null), seen = new Set();
    let selfClosing = false;
    while (k < finish) {
      start = k;
      while (k < finish && SPACE.test(s[k])) k++;
      const spaced = k > start;
      if (k === finish) break;
      if (s[k] === '/' && k === finish - 1) { selfClosing = true; k = finish; break; }
      if (closing || !spaced) { valid = false; break; }
      start = k;
      while (k < finish && /[A-Za-z0-9_:-]/.test(s[k])) k++;
      const attr = s.slice(start, k).toLowerCase();
      if (!attr || seen.has(attr)) { valid = false; break; }
      seen.add(attr);
      while (k < finish && SPACE.test(s[k])) k++;
      if (s[k] !== '=') { k = start + attr.length; continue; }
      k++;
      while (k < finish && SPACE.test(s[k])) k++;
      if (k >= finish) { valid = false; break; }
      quote = s[k];
      let val;
      if (quote === '"' || quote === "'") {
        start = ++k;
        while (k < finish && s[k] !== quote) k++;
        if (k >= finish) { valid = false; break; }
        val = s.slice(start, k++);
      } else {
        start = k;
        while (k < finish && !SPACE.test(s[k])) {
          if (/["'<=`]/.test(s[k])) valid = false;
          k++;
        }
        val = s.slice(start, k);
      }
      if (tag === 'a' && attr === 'href' || tag === 'img' && attr === 'src') {
        if (safeMaterialUrl(val)) attrs[attr] = val;
      } else if (tag === 'span' && attr === 'data-math' && safeMathSource(val)) attrs[attr] = escapeMaterialHtml(val);
      else if (tag === 'span' && attr === 'data-display' && ['inline', 'display'].includes(val)) attrs[attr] = val;
      else if (tag === 'img' && attr === 'alt') attrs.alt = escapeMaterialHtml(val);
      // Absolute end assertion: JavaScript's $ also accepts a final newline.
      else if (tag === 'img' && ['width', 'height'].includes(attr) && /^[1-9][0-9]{0,3}(?![\s\S])/.test(val)) attrs[attr] = val;
    }
    if (!valid) continue;
    if (closing) {
      if (!['br', 'img'].includes(tag) && !selfClosing) output.push(`</${tag}>`);
      continue;
    }
    if (tag === 'img' && !('src' in attrs)) continue;
    output.push(`<${tag}`);
    if (tag === 'span' && (!attrs['data-math'] || !attrs['data-display'])) { delete attrs['data-math']; delete attrs['data-display']; }
    for (const attr of ['href', 'src', 'alt', 'width', 'height', 'data-math', 'data-display']) {
      if (attr in attrs) output.push(` ${attr}="${attrs[attr]}"`);
    }
    output.push('>');
    if (selfClosing && !['br', 'img'].includes(tag)) output.push(`</${tag}>`);
  }
  return output.join('');
}

// Clipboard text is literal, unlike the already-encoded sanitizer contract.
const escapeClipboardText = value => escapeMaterialHtml(String(value ?? '').replaceAll('&', '\u0026amp;'));

/** Literal plain text with CRLF/CR/LF line breaks represented by <br>. */
export function plainTextToMaterialHtml(plainText) {
  return escapeClipboardText(plainText).replace(/\r\n?|\n/g, '<br>');
}

function styleValue(node, property) {
  // Read only explicit static declarations, never computed CSS or stylesheet rules.
  const declarations = (node.getAttribute('style') ?? '').split(';');
  let value = '';
  for (const declaration of declarations) {
    const colon = declaration.indexOf(':');
    if (declaration.slice(0, colon).trim().toLowerCase() === property) value = declaration.slice(colon + 1).trim().toLowerCase();
  }
  return value;
}

function convertWordLists(parent, doc) {
  let stack = [], listId = '';
  for (const node of Array.from(parent.childNodes)) {
    if (node.nodeType === 3 && !node.textContent.trim()) continue;
    if (node.nodeType !== 1) { stack = []; continue; }
    const list = node.localName === 'p' && styleValue(node, 'mso-list');
    const match = list && list.match(/^l(\d+)\s+level(\d+)\s+lfo(\d+)$/);
    if (!match) { stack = []; convertWordLists(node, doc); continue; }
    const markers = Array.from(node.querySelectorAll('span')).filter(span => styleValue(span, 'mso-list') === 'ignore');
    const marker = markers.map(span => span.textContent).join('').trim();
    const kind = /^(?:\d+|[a-z]+)[.)]/i.test(marker) ? 'ol' : 'ul';
    for (const span of markers) span.remove();
    const id = `${match[1]}:${match[3]}`;
    if (id !== listId) stack = [];
    listId = id;
    // Clamp skipped levels: never manufacture empty list items for broken Word HTML.
    const level = Math.min(Math.max(1, Number(match[2])), stack.length + 1);
    stack.length = Math.min(stack.length, level);
    if (stack[level - 1]?.localName !== kind) {
      stack.length = level - 1;
      const listNode = doc.createElement(kind);
      if (level > 1) stack[level - 2].lastElementChild.append(listNode);
      else parent.insertBefore(listNode, node);
      stack.push(listNode);
    }
    const li = doc.createElement('li');
    li.append(...Array.from(node.childNodes));
    stack[level - 1].append(li);
    node.remove();
  }
}

/**
 * Convert browser/Word clipboard HTML to SQL-contract HTML. Raw input is parsed
 * ONLY in an inert template owned by a detached document (no DOMParser fetches,
 * live DOM insertion, computed styles, or executable attribute copying).
 * Without browser DOM support, return the literal plain-text fallback.
 */
export function clipboardMaterialHtml(html, plainText = '', options = {}) {
  const warn = message => options.onWarning?.(message);
  if (!html || !globalThis.document?.implementation?.createHTMLDocument) return plainTextToMaterialHtml(plainText);
  if (String(html).length > OFFICE_CLIPBOARD_LIMIT) {
    warn('HTML clipboard melebihi 1 MiB; hanya teks biasa dipertahankan. Salin bagian lebih kecil.');
    return plainTextToMaterialHtml(plainText || '[Clipboard terlalu besar; salin bagian lebih kecil]');
  }
  const doc = document.implementation.createHTMLDocument('');
  const template = doc.createElement('template');
  template.innerHTML = prepareOfficeClipboardHtml(html);
  const root = template.content;
  const pending = [[root, 0]];
  let nodes = 0;
  while (pending.length) {
    const [node, depth] = pending.pop();
    if (++nodes > 20000 || depth > 256) {
      warn('Struktur HTML clipboard terlalu besar/dalam; hanya teks biasa dipertahankan.');
      return plainTextToMaterialHtml(plainText || '[Struktur clipboard melewati batas aman]');
    }
    for (const child of node.childNodes) pending.push([child, depth + 1]);
  }
  convertOfficeClipboardMath(root, doc, formulaHtml, warn);
  // Only explicitly delimited LaTeX alt text identifies a convertible equation image.
  for (const image of root.querySelectorAll('img')) {
    const alt = image.getAttribute('alt') || '';
    if (/^\s*<math(?:\s|>)/i.test(alt) && alt.length <= 65536 && !/<!\s*(?:DOCTYPE|ENTITY)/i.test(alt)) {
      const holder = doc.createElement('template');
      holder.innerHTML = prepareOfficeClipboardHtml(alt);
      const only = Array.from(holder.content.childNodes).filter(n => n.nodeType !== 3 || n.textContent.trim());
      if (only.length === 1 && only[0].localName === 'math') {
        const count = convertOfficeClipboardMath(holder.content, doc, formulaHtml, warn);
        if (count === 1) { image.replaceWith(holder.content); continue; }
      }
      warn('Alt MathML gambar tidak dapat dikonversi; gambar tetap memakai alur gambar biasa.');
    }
    const match = alt.match(/^\s*(?:\\\(([\s\S]+)\\\)|\\\[([\s\S]+)\\\]|\$\$([\s\S]+)\$\$|LaTeX:\s*([\s\S]+))\s*$/i);
    if (match) {
      try {
        const holder = doc.createElement('template');
        holder.innerHTML = formulaHtml(match[1] ?? match[2] ?? match[3] ?? match[4], match[2] || match[3] ? 'display' : 'inline');
        image.replaceWith(holder.content);
      } catch { warn('Alt LaTeX gambar rumus tidak aman/terlalu panjang; gambar tetap memakai alur gambar biasa.'); }
    } else if (/equation|rumus|math/i.test(alt)) warn('Gambar rumus tidak menyertakan sumber matematika yang dikenali; gambar dipertahankan, bukan diubah menjadi rumus editable.');
  }
  if (Array.from(root.querySelectorAll('img')).some(image => /^(?:file|cid):/i.test(image.getAttribute('src') || ''))) warn('Gambar lokal file:// atau cid: dari Word tidak dapat ditempel langsung. Salin gambar PNG/JPEG/WebP secara terpisah.');
  const strip = parent => {
    for (const node of Array.from(parent.childNodes)) {
      if (node.nodeType === 8) node.remove();
      else if (node.nodeType === 1) {
        if (/^(?:[\w.-]+:)?omath(?:para)?$/i.test(node.localName)) {
          node.replaceWith(doc.createTextNode('[Rumus Word: namespace tidak dikenali]'));
          warn('Namespace OfficeMath tidak dikenali; rumus tidak dikonversi.');
        } else if (node.localName === 'math') {
          node.replaceWith(doc.createTextNode('[Rumus MathML: namespace tidak dikenali]'));
          warn('Namespace MathML tidak dikenali; rumus tidak dikonversi.');
        } else if (RAW.has(node.localName) || node.localName === 'xml' || node.localName.includes(':') && node.localName !== 'o:p') node.remove();
        else strip(node);
      }
    }
  };
  strip(root);
  convertWordLists(root, doc);
  const serialize = node => {
    if (node.nodeType === 3) return escapeClipboardText(node.textContent);
    if (node.nodeType !== 1) return '';
    const tag = node.localName;
    let content = Array.from(node.childNodes, serialize).join('');
    if (tag === 'span' && node.hasAttribute('data-math')) {
      return sanitizeLearningMaterial(`<span data-math="${escapeClipboardText(node.getAttribute('data-math'))}" data-display="${escapeClipboardText(node.getAttribute('data-display'))}"></span>`);
    }
    if (tag === 'span') {
      if (styleValue(node, 'vertical-align') === 'super') content = `<sup>${content}</sup>`;
      if (styleValue(node, 'vertical-align') === 'sub') content = `<sub>${content}</sub>`;
      if (/^(?:bold|bolder|[7-9]00)$/.test(styleValue(node, 'font-weight'))) content = `<strong>${content}</strong>`;
      if (styleValue(node, 'font-style') === 'italic') content = `<em>${content}</em>`;
      if (/^underline(?:\s+(?:solid|double|dotted|dashed|wavy))?$/.test(styleValue(node, 'text-decoration')) || styleValue(node, 'text-decoration-line') === 'underline') content = `<u>${content}</u>`;
    }
    if (!ALLOWED.has(tag) || tag === 'span') return content;
    let attrs = '';
    for (const attr of tag === 'a' ? ['href'] : tag === 'img' ? ['src', 'alt', 'width', 'height'] : []) {
      if (node.hasAttribute(attr)) attrs += ` ${attr}="${escapeClipboardText(node.getAttribute(attr))}"`;
    }
    return `<${tag}${attrs}>${content}${['br', 'img'].includes(tag) ? '' : `</${tag}>`}`;
  };
  const safe = sanitizeLearningMaterial(Array.from(root.childNodes, serialize).join(''));
  return safe || plainTextToMaterialHtml(plainText);
}
