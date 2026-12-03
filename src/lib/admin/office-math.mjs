// Clipboard-only conversion. All input DOM belongs to an inert detached template.
// Never insert comment HTML, copy XML attributes, resolve URLs, or parse a DTD.
const OMML = new Set(['http://schemas.openxmlformats.org/officeDocument/2006/math',
  'http://purl.oclc.org/ooxml/officeDocument/math', 'http://schemas.microsoft.com/office/2004/12/omml']);
// Only these passive Word layout wrappers may be searched inside a comment.
// Their content/attributes are never promoted; only converted math roots escape.
const COMMENT_WRAPPERS = new Set(['xml', 'div', 'p', 'span']);
const MATHML = 'http://www.w3.org/1998/Math/MathML';
const WORD = new Set(['http://schemas.openxmlformats.org/wordprocessingml/2006/main',
  'http://purl.oclc.org/ooxml/wordprocessingml/main', 'http://schemas.microsoft.com/office/word/2003/wordml']);
const HTML = 'http://www.w3.org/1999/xhtml';
const PASSIVE_HTML_NAMESPACES = new Set([null, HTML, 'http://www.w3.org/TR/REC-html40']);
export const OFFICE_CLIPBOARD_LIMIT = 1024 * 1024;
const MAX_NODES = 2048, MAX_DEPTH = 48, MAX_TEXT = 65536;
const symbols = { '−': '-', '×': '\\times ', '÷': '\\div ', '·': '\\cdot ', '±': '\\pm ', '∓': '\\mp ', '≤': '\\le ', '≥': '\\ge ', '≠': '\\ne ', '≈': '\\approx ', '∞': '\\infty ', 'π': '\\pi ', 'θ': '\\theta ', 'α': '\\alpha ', 'β': '\\beta ', 'γ': '\\gamma ', 'δ': '\\delta ', 'Δ': '\\Delta ', 'σ': '\\sigma ', 'Σ': '\\Sigma ', 'ω': '\\omega ', 'Ω': '\\Omega ', 'λ': '\\lambda ', 'μ': '\\mu ', 'ρ': '\\rho ', 'φ': '\\phi ', '∈': '\\in ', '∉': '\\notin ', '∅': '\\emptyset ', '→': '\\rightarrow ', '⇒': '\\Rightarrow ', '°': '\\degree ', '½': '\\frac{1}{2}', '⅓': '\\frac{1}{3}', '¼': '\\frac{1}{4}', '²': '^{2}', '³': '^{3}', '⁰': '^{0}', '¹': '^{1}' };

// HTML's parser otherwise treats <m:rPr/> as an open element and swallows siblings.
// Quote-aware, and used only before inert parsing, never to sanitize persisted HTML.
export function prepareOfficeClipboardHtml(html) {
  let source = String(html);
  // Some clipboard mocks/native integrations expose the CF_HTML transport header.
  if (/^Version:\d/i.test(source)) {
    const start = source.search(/<html[\s>]|<!--StartFragment-->/i);
    if (start >= 0) source = source.slice(start);
  }
  return source.replace(/<([A-Za-z_][\w:.-]*)(\s+(?:[^<>"']|"[^"]*"|'[^']*')*?)?\s*\/>/g,
    (whole, tag, attrs = '') => /^(?:area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)$/i.test(tag) ? whole : `<${tag}${attrs}></${tag}>`)
    // HTML templates discard html/body tags, including inherited xmlns aliases.
    .replace(/<(\/?)(?:html|body)(?=[\s>])/gi, '<$1div');
}

function declaredNamespace(node, prefix) {
  const attr = prefix ? `xmlns:${prefix}` : 'xmlns';
  for (let current = node; current?.nodeType === 1; current = current.parentElement) {
    if (current.hasAttribute(attr)) return current.getAttribute(attr);
  }
  return null;
}
function kind(node) {
  if (node.nodeType !== 1) return '';
  const [first, second] = node.localName.toLowerCase().split(':');
  const prefix = second ? first : '', name = second || first;
  const uri = declaredNamespace(node, prefix);
  // Word fragments often omit xmlns:m after the browser extracts StartFragment.
  if (OMML.has(uri) || uri === null && prefix === 'm') return `o:${name}`;
  if (uri === MATHML || uri === null && !prefix && node.namespaceURI === MATHML) return `l:${name}`;
  return '';
}
// HTML parsing does not resolve XML prefixes, so consult the nearest declaration.
function wordKind(node) {
  const parts = node.localName.toLowerCase().split(':');
  const prefix = parts.length === 2 ? parts[0] : '', name = parts.at(-1);
  const uri = declaredNamespace(node, prefix);
  return WORD.has(uri) || uri === null && prefix === 'w' ? name : '';
}
function passiveHtml(node, officeEnvelope = false) {
  // The inert HTML parser keeps namespaceURI=XHTML even when Word's default
  // xmlns is html40. Require BOTH the real DOM namespace and nearest declaration.
  // No prefixed aliases, arbitrary XML namespaces, SVG or active elements unwrap.
  return [null, HTML].includes(node.namespaceURI) && !node.localName.includes(':') &&
    (PASSIVE_HTML_NAMESPACES.has(declaredNamespace(node, '')) ||
      officeEnvelope && OMML.has(declaredNamespace(node, '')));
}
// Formatting is presentation-only: unwrap this narrow vocabulary, discard attrs.
// Do not include sup/sub (semantic), anchors, bidi controls, or block elements.
const INLINE_WRAPPERS = new Set(['span', 'i', 'b', 'em', 'strong', 'u']);
function passiveInline(node) {
  return INLINE_WRAPPERS.has(node.localName) && passiveHtml(node);
}
// Copyable support report: structure only, no text, attribute values, URLs or XML.
// Unknown names are restricted to a short tag-name vocabulary, never raw markup.
function diagnostic(root) {
  let remaining = 64;
  const walk = (node, depth) => {
    if (node.nodeType !== 1 || remaining-- <= 0) return '';
    const name = /^[a-z][a-z0-9:.-]{0,39}$/i.test(node.localName) ? node.localName : 'unknown';
    const uri = declaredNamespace(node, node.localName.includes(':') ? node.localName.split(':')[0] : '');
    const ns = OMML.has(uri) ? 'omml' : WORD.has(uri) ? 'word' : uri === MATHML ? 'mathml' : uri === null ? 'undeclared' : uri === HTML ? 'html' : 'other';
    const flags = [node.hasAttribute('style') ? 'style' : '', Array.from(node.attributes).some(a => /^on/i.test(a.name)) ? 'event' : ''].filter(Boolean).join(',');
    return `${name}[${ns}${flags ? ';' + flags : ''}]${depth >= 12 ? '(…)' : '(' + children(node).map(n => walk(n, depth + 1)).filter(Boolean).join(' ') + ')'}`;
  };
  return `OMML-DIAG-v1 ${walk(root, 0)}${remaining < 0 ? ' …' : ''}`;
}
const rootKind = node => /^(?:o:omath(?:para)?|l:math)$/.test(kind(node));
const children = node => Array.from(node.children || []);
function bounded(root) {
  const pending = [[root, 0]];
  let count = 0, text = 0;
  while (pending.length) {
    const [node, depth] = pending.pop();
    if (++count > MAX_NODES || depth > MAX_DEPTH) return false;
    if (node.nodeType === 3 && (text += node.data.length) > MAX_TEXT) return false;
    for (const child of node.childNodes) pending.push([child, depth + 1]);
  }
  return true;
}
// Fixed renderer-compatible escapes, NOT a TeX parser. In particular raw ^/_
// remain visible characters; only OMML/MathML structure creates scripts/groups.
const LITERAL_MATH = { '{': '\\{', '}': '\\}', '_': '\\_', '^': '\\text{\\textasciicircum}',
  '&': '\\&', '#': '\\#', '%': '\\%', '$': '\\$' };
function token(value) {
  const atoms = [];
  let accentable = false;
  const push = (source, base = false) => { atoms.push(source); accentable = base; };
  for (const original of value.normalize('NFC')) {
    const reject = () => { throw Error(`karakter matematika belum didukung (U+${original.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')})`); };
    // Keep explicit Unicode fractions/superscripts before compatibility folding.
    if (symbols[original]) { push(symbols[original], /^\p{L}$/u.test(original)); continue; }
    // Decompose canonical macrons AFTER compatibility folding (ā and styled x).
    // Other accents stay unsupported; no combining character is ever stripped.
    const folded = original.normalize('NFKC');
    const decomposed = folded.normalize('NFD');
    for (const c of decomposed.includes('\u0304') ? decomposed : folded) {
      if (c === '\u0304') {
        if (!accentable) reject();
        atoms[atoms.length - 1] = `\\bar{${atoms.at(-1)}}`;
      } else if (symbols[c]) push(symbols[c], /^\p{L}$/u.test(c));
      else if (LITERAL_MATH[c]) push(LITERAL_MATH[c]);
      else if (/\p{C}/u.test(c)) reject();
      else if (/\s/u.test(c)) push(' ');
      else if (/^[\p{L}\p{N}]$/u.test(c)) push(c, true);
      else if (/^[+\-=.,:;!?()[\]|/]$/.test(c)) push(c);
      else reject();
    }
  }
  return atoms.join('');
}
function convert(root) {
  const office = kind(root).startsWith('o:');
  function visit(node, rawText = false) {
    if (node.nodeType === 3) {
      if (rawText) return token(node.data);
      if (node.data.trim()) throw Error('teks di luar math run');
      return '';
    }
    if (node.nodeType !== 1) return '';
    const type = kind(node), name = type.slice(2), elements = children(node);
    const word = office && !type && wordKind(node);
    // Only Word run properties are ignored, not arbitrary foreign *Pr elements.
    if (word === 'rpr') return '';
    const join = (text = false) => {
      // Coalesce only validated transparent runs/wrappers before tokenization.
      // A semantic node flushes the buffer: marks can never reach backward into
      // a fraction/script, or cross from its base into a different argument.
      let literal = '', result = '';
      const flush = () => { result += token(literal); literal = ''; };
      const append = (child, raw) => {
        if (child.nodeType === 3) {
          if (raw) literal += child.data;
          else if (child.data.trim()) throw Error('teks di luar math run');
          return;
        }
        if (child.nodeType !== 1) return;
        const type = kind(child), name = type.slice(2);
        const word = office && !type && wordKind(child);
        if (word === 'rpr' || type.startsWith('o:') && (name.endsWith('pr') || name === 'ctrlpr')) return;
        if (type === 'o:t' || word === 't') {
          if (children(child).length) throw Error('math run berisi markup');
          literal += child.textContent; return;
        }
        if (type === 'o:r' || word === 'r' || office && !type && passiveInline(child)) {
          for (const part of child.childNodes) append(part, type === 'o:r' || word === 'r' || raw);
          return;
        }
        flush(); result += visit(child, raw);
      };
      for (const child of node.childNodes) append(child, text);
      flush(); return result;
    };
    if (office && !type && passiveInline(node)) return join(rawText);
    if (word === 'r') return join(true);
    if (word === 't') {
      if (elements.length) throw Error('Word text run berisi markup');
      return token(node.textContent);
    }
    const exact = names => {
      if (Array.from(node.childNodes).some(child => child.nodeType === 3 && child.data.trim())) throw Error('teks di luar math run');
      const actual = elements.filter(child => !/^o:.*pr$/.test(kind(child)));
      if (actual.length !== names.length || names.some((n, i) => kind(actual[i]) !== n)) throw Error('struktur rumus tidak lengkap');
      return actual.map(child => visit(child));
    };
    if (type.startsWith('o:')) {
      if (name.endsWith('pr') || ['ctrlpr', 'argpr'].includes(name)) return '';
      if (name === 't') {
        if (elements.length) throw Error('math run berisi markup');
        return token(node.textContent);
      }
      if (['omath', 'omathpara'].includes(name)) return join();
      // Word clipboard can omit m:t entirely. Literal tokens are allowed only
      // in runs/arguments; passive wrappers inherit, never create, that permission.
      if (['r', 'e', 'num', 'den', 'sup', 'sub', 'deg'].includes(name)) return join(true);
      if (name === 'f') { const [n, d] = exact(['o:num', 'o:den']); if (!n || !d) throw Error('pecahan kosong'); return `\\frac{${n}}{${d}}`; }
      if (['ssup', 'ssub', 'ssubsup'].includes(name)) {
        const parts = exact(name === 'ssubsup' ? ['o:e', 'o:sub', 'o:sup'] : ['o:e', name === 'ssup' ? 'o:sup' : 'o:sub']);
        if (parts.some(p => !p)) throw Error('pangkat/indeks kosong');
        return `{${parts[0]}}${name === 'ssup' ? '^' : '_'}{${parts[1]}}${name === 'ssubsup' ? `^{${parts[2]}}` : ''}`;
      }
      if (name === 'rad') {
        const [degree, base] = exact(['o:deg', 'o:e']);
        if (!base) throw Error('akar kosong');
        return degree ? `\\sqrt[${degree}]{${base}}` : `\\sqrt{${base}}`;
      }
      if (name === 'd') {
        const props = elements.find(n => kind(n) === 'o:dpr');
        const property = (key, fallback) => {
          const item = props && children(props).find(n => kind(n) === `o:${key}`);
          if (!item) return fallback;
          const attr = Array.from(item.attributes).find(a => a.localName.toLowerCase().split(':').at(-1) === 'val');
          return attr?.value ?? fallback;
        };
        const delimiter = (value, side) => {
          const map = { '': '.', '(': '(', ')': ')', '[': '[', ']': ']', '{': '\\{', '}': '\\}', '|': '|', '⟨': '\\langle', '⟩': '\\rangle', '⌊': '\\lfloor', '⌋': '\\rfloor', '⌈': '\\lceil', '⌉': '\\rceil' };
          if (!(value in map)) throw Error('pembatas belum didukung');
          return `\\${side}${map[value]} `;
        };
        const args = elements.filter(n => kind(n) !== 'o:dpr');
        if (!args.length || args.some(n => kind(n) !== 'o:e')) throw Error('grup tidak lengkap');
        return delimiter(property('begchr', '('), 'left') + args.map(child => visit(child)).join(token(property('sepchr', '|'))) + delimiter(property('endchr', ')'), 'right');
      }
      throw Error(`OfficeMath ${name} belum didukung`);
    }
    if (type.startsWith('l:')) {
      if (['mi', 'mn', 'mo', 'mtext'].includes(name)) {
        if (elements.length) throw Error('token MathML berisi markup');
        return token(node.textContent);
      }
      if (['math', 'mrow', 'mstyle'].includes(name)) return join();
      if (name === 'semantics') {
        if (!elements.length || elements.slice(1).some(n => !['l:annotation', 'l:annotation-xml'].includes(kind(n)))) throw Error('semantik MathML tidak valid');
        return visit(elements[0]);
      }
      const arity = size => {
        if (elements.length !== size) throw Error('struktur MathML tidak lengkap');
        return elements.map(child => visit(child));
      };
      if (name === 'mfrac') { const [n, d] = arity(2); if (!n || !d) throw Error('pecahan kosong'); return `\\frac{${n}}{${d}}`; }
      if (['msup', 'msub', 'msubsup'].includes(name)) {
        const p = arity(name === 'msubsup' ? 3 : 2);
        if (p.some(v => !v)) throw Error('pangkat/indeks kosong');
        return `{${p[0]}}${name === 'msup' ? '^' : '_'}{${p[1]}}${name === 'msubsup' ? `^{${p[2]}}` : ''}`;
      }
      if (name === 'msqrt') return `\\sqrt{${join()}}`;
      if (name === 'mroot') { const [base, degree] = arity(2); return `\\sqrt[${degree}]{${base}}`; }
      throw Error(`MathML ${name} belum didukung`);
    }
    throw Error('namespace/elemen asing di dalam rumus');
  }
  return visit(root).trim();
}

// Fallback is deliberately structural, not just textContent (a fraction is not ab).
function readable(root) {
  let budget = 4096;
  function visit(node) {
    if (budget <= 0) return '…';
    if (node.nodeType === 3) { const s = node.data.slice(0, budget); budget -= s.length; return s.trim(); }
    if (node.nodeType !== 1) return '';
    const type = kind(node), name = type.slice(2);
    if (/^o:.*pr$/.test(type) || ['l:annotation', 'l:annotation-xml'].includes(type)) return '';
    if (!type || /^(?:script|style|img|iframe)$/i.test(node.localName)) return '[elemen asing]';
    const parts = Array.from(node.childNodes, visit).filter(Boolean);
    if (['f', 'mfrac'].includes(name)) return `(${parts[0] || '?'})/(${parts[1] || '?'})`;
    if (['ssup', 'msup'].includes(name)) return `(${parts[0] || '?'})^(${parts[1] || '?'})`;
    if (['ssub', 'msub'].includes(name)) return `(${parts[0] || '?'})_(${parts[1] || '?'})`;
    if (['ssubsup', 'msubsup'].includes(name)) return `(${parts[0] || '?'})_(${parts[1] || '?'})^(${parts[2] || '?'})`;
    if (['t', 'mi', 'mn', 'mo', 'mtext'].includes(name)) return parts.join('');
    if (['omath', 'omathpara', 'math', 'r', 'e', 'num', 'den', 'sup', 'sub', 'deg', 'mrow'].includes(name)) return parts.join(' ');
    return `${name}(${parts.join(', ')})`;
  }
  return visit(root) || 'struktur tidak terbaca';
}

/** Convert only recognized math roots, including math hidden in Office comments. */
export function convertOfficeClipboardMath(root, doc, formulaHtml, warn) {
  let converted = 0;
  const replace = node => {
    if (!bounded(node)) {
      node.replaceWith(doc.createTextNode('[Rumus Word melewati batas aman; tidak dikonversi]'));
      warn('Rumus Word terlalu besar/dalam (maksimal 2048 node, kedalaman 48, teks 64 KiB). Salin rumus lebih kecil.');
      return;
    }
    try {
      const source = convert(node);
      const display = kind(node) === 'o:omathpara' || node.getAttribute('display') === 'block' ? 'display' : 'inline';
      const holder = doc.createElement('template');
      holder.innerHTML = formulaHtml(source, display);
      node.replaceWith(holder.content);
      converted++;
    } catch (error) {
      const text = readable(node), report = diagnostic(node);
      node.replaceWith(doc.createTextNode(`[Rumus Word: ${text}]`));
      warn(`Sebagian rumus Word menjadi teks berstruktur: ${error.message}. Periksa dan edit melalui Rumus. Untuk bantuan, salin laporan struktur berikut (tanpa isi teks/nilai atribut; tidak dikirim otomatis): ${report}`);
    }
  };
  const walk = parent => {
    for (const node of Array.from(parent.childNodes)) {
      if (node.nodeType === 8) {
        // Strict envelope: never promote arbitrary comment HTML to the document.
        const match = node.data.match(/^\s*\[if\s+(?:gte\s+(?:mso|msEquation)\s+\d+|(?:mso|msEquation))\s*\]>([\s\S]*)<!\[endif\]\s*$/i);
        if (!match || !/<(?:[\w.-]+:)?(?:oMath(?:Para)?|math)[\s>]/i.test(match[1])) continue;
        if (/<!\s*(?:DOCTYPE|ENTITY)\b/i.test(match[1])) { warn('XML rumus Word dengan DTD/entity ditolak.'); continue; }
        const holder = doc.createElement('template');
        holder.innerHTML = prepareOfficeClipboardHtml(match[1]);
        // Supply only namespace declarations inherited at the comment location.
        const wrapper = doc.createElement('div');
        for (let ancestor = node.parentElement; ancestor; ancestor = ancestor.parentElement) {
          for (const attr of ancestor.attributes) if (/^xmlns(?::[\w.-]+)?$/.test(attr.name) && !wrapper.hasAttribute(attr.name)) wrapper.setAttribute(attr.name, attr.value);
        }
        wrapper.append(holder.content);
        if (!bounded(wrapper)) {
          node.replaceWith(doc.createTextNode('[Rumus Word dalam komentar melewati batas aman]'));
          warn('XML rumus dalam komentar terlalu besar/dalam; salin bagian lebih kecil.');
          continue;
        }
        const maths = [];
        const collect = current => {
          for (const child of children(current)) {
            if (rootKind(child)) maths.push(child);
            else if (COMMENT_WRAPPERS.has(child.localName) && passiveHtml(child, true)) collect(child);
          }
        };
        collect(wrapper);
        if (!maths.length) {
          node.replaceWith(doc.createTextNode('[Rumus Word dalam komentar: namespace/struktur tidak dikenali]'));
          warn(`Rumus di komentar Office tidak memiliki namespace/struktur yang didukung. Salin laporan struktur ini untuk bantuan (tanpa isi teks/nilai atribut): ${diagnostic(wrapper)}`);
          continue;
        }
        const output = doc.createDocumentFragment();
        for (const math of maths) {
          const location = doc.createTextNode(''); math.before(location); replace(math);
          // Replacement has no source XML/HTML attributes: only canonical or text.
          if (location.nextSibling) output.append(location.nextSibling);
        }
        if (output.childNodes.length) node.replaceWith(output);
      } else if (node.nodeType === 1) {
        if (rootKind(node)) replace(node);
        else if (!['script', 'style', 'svg', 'math', 'iframe', 'object', 'template'].includes(node.localName)) walk(node);
      }
    }
  };
  walk(root);
  return converted;
}
