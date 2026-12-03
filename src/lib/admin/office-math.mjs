// Clipboard-only conversion. All input DOM belongs to an inert detached template.
// Never insert comment HTML, copy XML attributes, resolve URLs, or parse a DTD.
const OMML = new Set(['http://schemas.openxmlformats.org/officeDocument/2006/math', 'http://purl.oclc.org/ooxml/officeDocument/math']);
const MATHML = 'http://www.w3.org/1998/Math/MathML';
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
    // Keep namespace declarations which an HTML template discards on the html tag.
    .replace(/<(\/?)html(?=[\s>])/gi, '<$1div');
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
function token(value) {
  let result = '';
  for (const c of value.normalize('NFC')) {
    if (symbols[c]) result += symbols[c];
    else if (/\s/u.test(c)) result += ' ';
    else if (c === '<' || c === '>') throw Error('relasi belum didukung');
    else if ('\\{}_^&#%$'.includes(c)) throw Error('karakter matematika belum didukung');
    else if (/\p{L}|\p{N}/u.test(c)) result += c.normalize('NFKC');
    else if (/[+\-=.,:;!?()[\]|/]/.test(c)) result += c;
    else throw Error('simbol belum didukung');
  }
  return result;
}
function convert(root) {
  function visit(node) {
    if (node.nodeType === 3) {
      if (node.data.trim()) throw Error('teks di luar math run');
      return '';
    }
    if (node.nodeType !== 1) return '';
    const type = kind(node), name = type.slice(2), elements = children(node);
    // Standard Word run formatting is not formula content.
    if (/^(?:w:)?rpr$/.test(node.localName.toLowerCase()) && !type) {
      const uri = declaredNamespace(node, node.localName.includes(':') ? 'w' : '');
      if (uri === null || ['http://schemas.openxmlformats.org/wordprocessingml/2006/main', 'http://purl.oclc.org/ooxml/wordprocessingml/main'].includes(uri)) return '';
    }
    const join = () => Array.from(node.childNodes, visit).join('');
    const exact = names => {
      const actual = elements.filter(child => !/^o:.*pr$/.test(kind(child)));
      if (actual.length !== names.length || names.some((n, i) => kind(actual[i]) !== n)) throw Error('struktur rumus tidak lengkap');
      return actual.map(visit);
    };
    if (type.startsWith('o:')) {
      if (name.endsWith('pr') || ['ctrlpr', 'argpr'].includes(name)) return '';
      if (name === 't') {
        if (elements.length) throw Error('math run berisi markup');
        return token(node.textContent);
      }
      if (['omath', 'omathpara', 'r', 'e', 'num', 'den', 'sup', 'sub', 'deg'].includes(name)) return join();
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
        return delimiter(property('begchr', '('), 'left') + args.map(visit).join(token(property('sepchr', '|'))) + delimiter(property('endchr', ')'), 'right');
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
        return elements.map(visit);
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
      const text = readable(node);
      node.replaceWith(doc.createTextNode(`[Rumus Word: ${text}]`));
      warn(`Sebagian rumus Word menjadi teks berstruktur: ${error.message}. Periksa dan edit melalui Rumus.`);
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
            else if (child.localName === 'xml') collect(child);
          }
        };
        collect(wrapper);
        if (!maths.length) {
          node.replaceWith(doc.createTextNode('[Rumus Word dalam komentar: namespace/struktur tidak dikenali]'));
          warn('Rumus di komentar Office tidak memiliki namespace/struktur yang didukung.');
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
