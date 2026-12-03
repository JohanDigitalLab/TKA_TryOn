import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  safeMaterialUrl, escapeMaterialHtml, sanitizeLearningMaterial,
  clipboardMaterialHtml, plainTextToMaterialHtml,
} from '../src/lib/admin/learning-material.mjs';
import * as legacy from '../src/lib/admin/master-fields.mjs';
import { formulaHtml } from '../src/lib/admin/material-math.mjs';
import { wordClipboard, expectedSources, run, nested, power } from './fixtures/word-math-clipboard.mjs';

// Tooling only, never an application dependency or a silently skipped test.
// Supply absolute module paths on other machines, or use an existing npm cache.
async function tooling(name, variable, entry) {
  let source = process.env[variable];
  if (!source) {
    try { source = import.meta.resolve(name); } catch { /* external cache below */ }
  }
  const cache = join(process.env.LOCALAPPDATA || 'C:/Users/Yoga 7/AppData/Local', 'npm-cache', '_npx');
  if (!source && existsSync(cache)) {
    for (const directory of readdirSync(cache)) {
      const candidate = join(cache, directory, 'node_modules', name, entry);
      if (existsSync(candidate)) { source = candidate; break; }
    }
  }
  assert.ok(source, `Provide cached ${name} using ${variable}; no project dependency is needed.`);
  return import(source.startsWith('file:') ? source : pathToFileURL(source).href);
}
const { PGlite } = await tooling('@electric-sql/pglite', 'ADMIN_MASTER_PGLITE_MODULE', 'dist/index.js');
const { JSDOM, ResourceLoader, VirtualConsole, requestInterceptor } = await tooling('jsdom', 'ADMIN_MATERIAL_JSDOM_MODULE', 'lib/api.js');
const read = name => readFileSync(new URL(`../docs/database/${name}`, import.meta.url), 'utf8');
const tags = ['p', 'br', 'b', 'strong', 'i', 'em', 'u', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'blockquote', 'div', 'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'a', 'img', 'sup', 'sub', 'span'];
const rawTags = ['script', 'style', 'svg', 'math', 'iframe', 'object', 'embed', 'template', 'textarea',
  'title', 'xmp', 'noembed', 'noframes', 'noscript', 'plaintext'];
const goodUrls = ['/', '/materi/a.png', '/x?a=1#b', 'https://cdn.test/a.png', 'HTTP://localhost:12345/a',
  'https://127.0.0.1/a', '/a._~:/?#=+!$(),;-'];
const badUrls = ['', 'relative.png', '//evil.test', '///evil.test', '/\\evil.test', '\\evil.test',
  'javascript:alert(1)', 'data:image/png;base64,AAAA', 'blob:https://a.test/x', 'file:///x', 'mailto:a@b.test',
  'https://', 'https:///evil.test', 'https://u:p@evil.test', 'https://ok.test@evil.test', '/a@b',
  '/%20a', '/%00', '/%09', '/%0a', '/%0d', '/%7f', '/%5c', '/%2f%2fevil.test', '/%255c', '/%25255c', '/%u005c', '/bad%escape',
  '/&#92;evil.test', '/&bsol;evil.test', '&#47;safe', 'java&#x73;cript:alert(1)', 'javascript&colon;x',
  '/x?a=1&b=2', '/x?a=1\u0026amp;b=2', '/a b', '/a\tb', '/a\nb', '/a\rb', '/a\fb', '/a\u0001b',
  '/a\u007fb', '/a\u0085b', '/ä.png', 'https://é.test/a', ' https://a.test', 'https://a.test ',
  'https://a.test:123456/a', 'https://[::1]/a', '/a\u2028b'];

function vocabulary(html) {
  for (const [markup, tag] of html.matchAll(/<\/?([a-z0-9]+)[^>]*>/g)) {
    assert.ok(tags.includes(tag), markup);
    assert.match(markup, /^<\/?[a-z0-9]+(?: (?:href|src|alt|width|height|data-math|data-display)="[^"<>]*")*>$/);
    for (const [, attr, value] of markup.matchAll(/ ([a-z-]+)="([^"]*)"/g)) {
      assert.ok(tag === 'a' && attr === 'href' || tag === 'img' && ['src', 'alt', 'width', 'height'].includes(attr) || tag === 'span' && ['data-math', 'data-display'].includes(attr), markup);
      if (attr === 'src' || attr === 'href') assert.equal(safeMaterialUrl(value), value);
    }
  }
  assert.doesNotMatch(html.replace(/<[^>]*>/g, ''), /[<>\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/);
}

test('exports and legacy reexport preserve the independent master-field helpers', () => {
  assert.equal(legacy.sanitizeLearningMaterial, sanitizeLearningMaterial);
  for (const name of ['safeImageUrl', 'validateTopicIcon', 'buildMasterPayload']) assert.equal(typeof legacy[name], 'function');
  assert.equal(legacy.ICON_MAX_BYTES, 2 * 1024 * 1024);
  assert.equal(legacy.safeImageUrl('/encoded%20icon.png'), '/encoded%20icon.png');
  assert.equal(safeMaterialUrl('/encoded%20icon.png'), '');
  assert.equal(sanitizeLearningMaterial(null), '');
  assert.equal(escapeMaterialHtml(null), '');
  assert.equal(safeMaterialUrl(null), '');
});

test('literal plain-text fallback preserves lines and never interprets entity text', () => {
  assert.equal(plainTextToMaterialHtml('a\r\nb\rc\n\n<d> &nbsp; &#160; "x"'),
    'a<br>b<br>c<br><br>\u0026lt;d\u0026gt; \u0026amp;nbsp; \u0026amp;#160; \u0026quot;x\u0026quot;');
  assert.equal(clipboardMaterialHtml('<h1>not parsed on server</h1>', '<fallback>\nline'), '\u0026lt;fallback\u0026gt;<br>line');
  assert.equal(plainTextToMaterialHtml(null), '');
});

test('PGlite: exact SQL URL/escaping/tokenizer parity and stored image roundtrip', async t => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE SCHEMA private; CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT '00000000-0000-0000-0000-000000000001'::uuid $$;
    CREATE FUNCTION private.is_super_admin() RETURNS boolean LANGUAGE sql AS $$ SELECT true $$;`);
  await db.exec(read('migration-create-settings-table.sql'));
  await db.exec(read('migration-create-subject-topics.sql'));
  await db.exec(read('migration-admin-settings-topics-security.sql'));
  const sql = async (fn, input) => (await db.query(`SELECT private.${fn}($1) value`, [input])).rows[0].value;
  const check = async (input, expected) => {
    const client = sanitizeLearningMaterial(input);
    if (expected !== undefined) assert.equal(client, expected, JSON.stringify(input));
    assert.equal(await sql('sanitize_learning_material', input), client, JSON.stringify(input));
    assert.equal(sanitizeLearningMaterial(client), client, `idempotence ${JSON.stringify(input)}`);
    vocabulary(client);
  };
  for (const url of [...goodUrls, ...badUrls, null]) {
    assert.equal(await sql('learning_material_url_is_safe', url), !!safeMaterialUrl(url), JSON.stringify(url));
    if (url !== null) await check(`<img src="${url}"><a href="${url}">link</a>`,
      goodUrls.includes(url) ? `<img src="${url}"><a href="${url}">link</a>` : '<a>link</a>');
  }
  const texts = [null, 'Bahasa 中文 é 😀', 'A & B > "C" \'D\' <b> &#60; &#x3c; &unknown; &lt;',
    '\u0026amp;\u0026lt;\u0026gt;\u0026quot;\u0026#39;\u0026nbsp;', '\u0001a\u007fb\u0085c\t\n\r', '\u00a0 &#160; &#xA0;'];
  for (const text of texts) assert.equal(await sql('escape_learning_material_html', text), escapeMaterialHtml(text));
  for (const tag of tags.filter(tag => !['img', 'br'].includes(tag))) {
    await check(`<${tag.toUpperCase()} onclick="x" style="color:red">Isi</${tag.toUpperCase()}>`, `<${tag}>Isi</${tag}>`);
  }
  for (const tag of rawTags) {
    await check(`a<${tag} data-x=">">hidden<img src="/evil"></${tag}><p>b</p>`, 'a<p>b</p>');
    await check(`a<${tag}/>hidden<p>b</p>`, 'a');
  }
  const cases = [
    ['<IMG HEIGHT=80 ALT=diagram WIDTH="120" SRC="/materi/a.png" onerror="x">', '<img src="/materi/a.png" alt="diagram" width="120" height="80">'],
    ["<img src='/a' alt='A > B & C \"D\" &#x3c;'>", '<img src="/a" alt="A \u0026gt; B \u0026amp; C \u0026quot;D\u0026quot; \u0026amp;#x3c;">'],
    ['<BR/><br ></br><DIV />', '<br><br><div></div>'],
    ['<unknown>keep<b>x</b></unknown>', 'keep<b>x</b>'],
    ['<script/bad>hidden</script><p>safe</p>', '<p>safe</p>'],
    ['<svg><svg>x</svg>hidden</svg><p>safe</p>', '<p>safe</p>'],
    ['a<!-- <img src="/evil"> -->b', 'ab'], ['a<!--><img src="/evil">', 'a'],
    ['prefix<b<p>hidden</p>', 'prefixhidden</p>'], ['prefix<', 'prefix'],
    ['<!DOCTYPE html><?bad?><p>safe</p>', '<p>safe</p>'],
    ['<img src="/a" disabled alt="ok">', '<img src="/a" alt="ok">'],
    ['<img src="/a" alt="x\\" onerror="bad()">', '<img src="/a" alt="x\\">'],
    ['<p/ ><b>x</b>', '<b>x</b>'], ['</p/><p/>', '<p></p>'],
  ];
  for (const [input, expected] of cases) await check(input, expected);
  for (const size of ['0', '-1', '01', '10000', '1.5', '1px', ' 10', '1e3', '&#49;', '1\n', '1\r', '1\u2028', '1\u2029']) {
    await check(`<img src="/a" width="${size}" height="${size}">`, '<img src="/a">');
  }
  for (const input of ['<img src="/ok"alt="x">', '<img src="/ok" SRC="/other">',
    '<img src="/ok" alt="x"alt="y">', '<img src="/ok" / bad>', '<img src="/ok" alt=`bad`>',
    '<img src="/ok" alt=x=y>', '<img src="/ok" <b>', '<img src="/ok" x x>']) {
    await check(`${input}<p>safe</p>`, '<p>safe</p>');
  }
  for (const input of ['<img src="/ok', '<img src="/ok" alt=\'unclosed>', '<img src="/ok" alt="x\\" onerror="unclosed>']) {
    await check(`prefix${input}<p>hidden</p>`, 'prefix');
  }
  const pieces = ['<p>', '</p>', '<img src="/x" alt="<x>">', '<!--', '-->', '<svg>', '</svg>', '<script>',
    '</script>', '<img src="/%5c">', '<a href="/ok">', '</a>', '<', '>', '"', "'", '&', '&#x3c;',
    '<b onclick="x">', '<table><tr><td>', '</td></tr></table>', '<img src="/x"alt="bad">', '\\', '\u0001'];
  let seed = 42;
  for (let sample = 0; sample < 200; sample++) {
    let input = '';
    for (let part = 0; part < 12; part++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      input += pieces[seed % pieces.length];
    }
    await check(input);
  }
  // Exact output of the Word converter must survive the existing SQL trigger unchanged.
  const clipboardDom = new JSDOM('');
  const originalDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', { configurable: true, value: clipboardDom.window.document });
  let convertedWord;
  try { convertedWord = clipboardMaterialHtml(wordClipboard); }
  finally {
    if (originalDocument) Object.defineProperty(globalThis, 'document', originalDocument); else delete globalThis.document;
    clipboardDom.window.close();
  }
  await check(convertedWord, convertedWord);
  const wordRow = (await db.query(`INSERT INTO subject_topics(subject_code,theme,topic,learning_material) VALUES ('MTK','Word','Clipboard',$1) RETURNING id,learning_material`, [convertedWord])).rows[0];
  assert.equal(wordRow.learning_material, convertedWord);
  assert.equal((await db.query('UPDATE subject_topics SET learning_material=$1 WHERE id=$2 RETURNING learning_material', [convertedWord, wordRow.id])).rows[0].learning_material, convertedWord);
  const formula = (source, display = 'inline', extra = '') => `<span data-math="${source}" data-display="${display}"${extra}></span>`;
  for (const source of [...expectedSources, '\\frac{1}{2}', 'x^{2}', '\\sqrt{x}', 'α + β = ½', 'x \u0026lt; y', 'x \u0026amp; y', 'x \u0026quot;y\u0026quot;', '😀'.repeat(1024)]) {
    const html = formula(source);
    await check(html, html);
    const row = (await db.query(`INSERT INTO subject_topics(subject_code,theme,topic,learning_material) VALUES ('MTK','Math','Roundtrip',$1) RETURNING id,learning_material`, [html])).rows[0];
    assert.equal(row.learning_material, html);
    const saved = (await db.query('UPDATE subject_topics SET learning_material=$1 WHERE id=$2 RETURNING learning_material', [sanitizeLearningMaterial(row.learning_material), row.id])).rows[0];
    assert.equal(saved.learning_material, html);
  }
  for (const source of ['\\href{javascript:evil}{x}', '\\htmlClass{evil}{x}', '\\includegraphics{x}', '\\def\\x{x}', 'a'.repeat(4097), '😀'.repeat(2049), 'x\ny', 'x\u007fy', '\u0026#x3c;script', 'x & y']) {
    await check(formula(source), '<span></span>');
  }
  await check(formula('x^{2}', 'display', ' onclick="evil()" style="color:red" contenteditable="true" class="katex"'), formula('x^{2}', 'display'));
  await check(formula('x', 'bad'), '<span></span>');
  await check('<sup onclick="evil()">2</sup><sub style="color:red">n</sub>', '<sup>2</sup><sub>n</sub>');
  const image = sanitizeLearningMaterial('<h1>Materi</h1><img height=480 src="/materi/diagram.png" alt="A > B" width=640 onerror="x"><a href="/bab-1">Baca</a>');
  let row = (await db.query(`INSERT INTO subject_topics(subject_code,theme,topic,learning_material)
    VALUES ('MTK','Tema','Gambar',$1) RETURNING id,learning_material`, [image])).rows[0];
  assert.equal(row.learning_material, image);
  row = (await db.query('UPDATE subject_topics SET learning_material=$1 WHERE id=$2 RETURNING id,learning_material',
    [sanitizeLearningMaterial(row.learning_material), row.id])).rows[0];
  assert.equal(row.learning_material, image);
  assert.equal(sanitizeLearningMaterial((await db.query('SELECT learning_material FROM subject_topics WHERE id=$1', [row.id])).rows[0].learning_material), image);
  assert.equal(sanitizeLearningMaterial('a'.repeat(262144)).length, 262144);
});

test('browser clipboard: inert Word conversion, semantic formatting, entities and safety', async t => {
  const requests = [], errors = [];
  const resources = ResourceLoader ? new (class extends ResourceLoader {
    fetch(url) { requests.push(url); return null; }
  })() : { interceptors: [requestInterceptor(request => {
    requests.push(request.url);
    return new Response('');
  })] };
  const console = new VirtualConsole();
  console.on('jsdomError', error => errors.push(error));
  const dom = new JSDOM('<!doctype html><body><div id="active">unchanged</div></body>',
    { url: 'https://app.test/', resources, runScripts: 'dangerously', virtualConsole: console });
  const original = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', { configurable: true, value: dom.window.document });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'document', original);
    else delete globalThis.document;
    dom.window.close();
  });
  // DOMParser is deliberately unavailable: template parsing must remain sufficient.
  dom.window.DOMParser = class { constructor() { assert.fail('DOMParser can fetch resources'); } };
  const nativeCreate = dom.window.document.implementation.createHTMLDocument.bind(dom.window.document.implementation);
  let templates = 0;
  dom.window.document.implementation.createHTMLDocument = (...args) => {
    const doc = nativeCreate(...args), create = doc.createElement.bind(doc);
    assert.equal(doc.defaultView, null);
    doc.createElement = (...args) => {
      const node = create(...args);
      if (args[0] === 'template') { templates++; assert.equal(node.isConnected, false); }
      return node;
    };
    return doc;
  };
  const convert = (html, plain = '') => {
    const safe = clipboardMaterialHtml(html, plain);
    vocabulary(safe);
    assert.equal(sanitizeLearningMaterial(safe), safe);
    assert.doesNotMatch(safe, /\s(?:style|class|on\w+)=|<!--|<\/?(?:span|xml|o:p)\b/i);
    return safe;
  };
  await t.test('semantic headings, paragraphs, inline formatting, links and tables', () => {
    const input = '<h1>Judul</h1><h4>Bagian</h4><p><b>B</b><i>I</i><u>U</u><a href="/bab">baca</a></p><table><thead><tr><th>H</th></tr></thead><tbody><tr><td>A</td></tr></tbody></table><ul><li>U</li></ul><ol><li>O</li></ol>';
    assert.equal(convert(input), input);
    assert.equal(convert('<p><span style="font-weight:700;font-style:italic;text-decoration:underline">Word</span></p>'),
      '<p><u><em><strong>Word</strong></em></u></p>');
    assert.equal(convert('<span style="font-weight:expression(x);font-style:oblique;text-decoration:url(x)">plain</span>'), 'plain');
    assert.equal(convert('<span style="color:red;font-weight:bold!important">no dynamic CSS</span>'), 'no dynamic CSS');
  });
  await t.test('Word superscript/subscript remain prose; OfficeMath becomes canonical', () => {
    assert.equal(convert('<p>x<sup>2</sup> a<sub>n</sub><span style="vertical-align:super">3</span><span style="vertical-align:sub">k</span></p>'), '<p>x<sup>2</sup> a<sub>n</sub><sup>3</sup><sub>k</sub></p>');
    assert.equal(clipboardMaterialHtml('<m:oMath><m:r><m:t>x2</m:t></m:r></m:oMath>'), formulaHtml('x2'));
  });
  await t.test('CF_HTML conditional OMML nested fraction/power both ways, ordering and SQL source contract', () => {
    const warnings = [];
    const safe = clipboardMaterialHtml(wordClipboard, '', { onWarning: m => warnings.push(m) });
    assert.deepEqual(warnings, []);
    const display = dom.window.document.createElement('template'); display.innerHTML = safe;
    assert.deepEqual([...display.content.querySelectorAll('[data-math]')].map(n => n.dataset.math), expectedSources);
    assert.equal(display.content.querySelectorAll('[data-math]')[1].dataset.display, 'display');
    assert.match(safe, /Sebelum <span data-math=.*<\/span> sesudah x<sup>3<\/sup> H<sub>2<\/sub>O <img src="\/fixture.png" alt="diagram">/);
    assert.doesNotMatch(safe, /SourceURL|Version:|m:oMath|xmlns|<!--/);
    assert.equal(sanitizeLearningMaterial(safe), safe);
  });
  await t.test('namespace aliases/default/strict namespaces, indices, radical degree and grouping', () => {
    const wrap = value => `<m:oMath>${value}</m:oMath>`;
    const source = clipboardMaterialHtml(wrap(nested));
    assert.equal(source, formulaHtml(expectedSources[0]));
    assert.equal(clipboardMaterialHtml(wrap(nested).replaceAll('m:', 'eq:').replace('<eq:oMath>', '<eq:oMath xmlns:eq="http://schemas.openxmlformats.org/officeDocument/2006/math">')), source);
    assert.equal(clipboardMaterialHtml(wrap(nested).replaceAll('m:', '').replace('<oMath>', '<oMath xmlns="http://purl.oclc.org/ooxml/officeDocument/math">')), source);
    assert.equal(clipboardMaterialHtml(wrap(`<m:sSubSup><m:e>${run('a')}</m:e><m:sub>${run('n')}</m:sub><m:sup>${run('2')}</m:sup></m:sSubSup>`)), formulaHtml('{a}_{n}^{2}'));
    assert.equal(clipboardMaterialHtml(wrap(`<m:sSub><m:e>${run('a')}</m:e><m:sub>${run('n')}</m:sub></m:sSub>`)), formulaHtml('{a}_{n}'));
    assert.equal(clipboardMaterialHtml(wrap(`<m:rad><m:radPr><m:degHide m:val="off"/></m:radPr><m:deg>${run('3')}</m:deg><m:e>${power}</m:e></m:rad>`)), formulaHtml('\\sqrt[3]{{x}^{2}}'));
    assert.equal(clipboardMaterialHtml(wrap(`<m:d><m:dPr><m:begChr m:val="["/><m:endChr m:val="]"/></m:dPr><m:e>${run('α×β−π')}</m:e></m:d>`)), formulaHtml('\\left[ \\alpha \\times \\beta -\\pi \\right]'));
    assert.equal(clipboardMaterialHtml(wrap(`<m:r><w:rPr><w:b/></w:rPr><m:t>𝑥+½</m:t></m:r>`)), formulaHtml('x+\\frac{1}{2}'));
  });
  await t.test('Word MathML fractions/powers, image alt LaTeX and no arbitrary alt interpretation', () => {
    assert.equal(clipboardMaterialHtml('<math xmlns="http://www.w3.org/1998/Math/MathML"><mfrac><msup><mi>x</mi><mn>2</mn></msup><mn>3</mn></mfrac></math>'), formulaHtml('\\frac{{x}^{2}}{3}'));
    assert.equal(clipboardMaterialHtml('<math><mroot><msubsup><mi>a</mi><mn>n</mn><mn>2</mn></msubsup><mn>3</mn></mroot></math>'), formulaHtml('\\sqrt[3]{{a}_{n}^{2}}'));
    assert.equal(clipboardMaterialHtml('<img src="file:///eq.png" alt="LaTeX: \\frac{1}{2}">'), formulaHtml('\\frac{1}{2}'));
    assert.equal(clipboardMaterialHtml('<img src="/fixture.png" alt="x2">'), '<img src="/fixture.png" alt="x2">');
    assert.equal(clipboardMaterialHtml('<img src="file:///eq.png" alt="<math><mfrac><mn>1</mn><mn>2</mn></mfrac></math>">'), formulaHtml('\\frac{1}{2}'));
    assert.equal(clipboardMaterialHtml('<mm:math xmlns:mm="http://www.w3.org/1998/Math/MathML"><mm:mfrac><mm:mn>1</mm:mn><mm:mn>2</mm:mn></mm:mfrac></mm:math>'), formulaHtml('\\frac{1}{2}'));
  });
  await t.test('unknown/malformed/oversized equations are explicit structured fallback, comments never inject HTML', () => {
    const warnings = [];
    const paste = html => clipboardMaterialHtml(html, '', { onWarning: m => warnings.push(m) });
    assert.match(paste(`<m:oMath><m:unknown>${nested}</m:unknown></m:oMath>`), /Rumus Word: unknown\(\(.*\)\/\(.*\)\)/);
    assert.match(paste('<m:oMath><m:f><m:num>'+run('1')+'</m:num></m:f></m:oMath>'), /Rumus Word: \(1\)\/\(\?\)/);
    assert.match(paste('<m:oMath xmlns:m="https://evil.test/math">'+nested+'</m:oMath>'), /namespace tidak dikenali/);
    assert.match(paste('<m:oMath>'+ '<m:e>'.repeat(60)+nested+'</m:e>'.repeat(60)+'</m:oMath>'), /batas aman/);
    assert.match(paste('<m:oMath>'+run('x'.repeat(5000))+'</m:oMath>'), /Rumus Word:/);
    assert.match(paste('<p>'+'x'.repeat(1024*1024)+'</p>'), /Clipboard terlalu besar/);
    const malicious = `<!--[if gte mso 12]><xml><m:oMath>${nested}</m:oMath><img src="https://evil.test/comment" onerror="bad()"><script>bad()</script></xml><![endif]-->`;
    assert.equal(paste(malicious), formulaHtml(expectedSources[0]));
    assert.equal(paste('<!--<m:oMath>'+nested+'</m:oMath><img src="/injected">-->'), '');
    assert.equal(paste('<!--[if gte mso 12]><!DOCTYPE xml SYSTEM "https://evil.test/dtd"><m:oMath>'+nested+'</m:oMath><![endif]-->'), '');
    assert.match(paste('<m:oMath><m:r><m:t>\\href{https://evil.test}{x}</m:t></m:r></m:oMath>'), /Rumus Word:/);
    assert.match(paste('<!--[if gte mso 12]><m:oMath xmlns:m="https://evil.test/math">'+nested+'</m:oMath><![endif]-->'), /namespace\/struktur tidak dikenali/);
    assert.match(paste('<!--[if gte mso 12]><xml>'+ '<xml>'.repeat(55)+'<m:oMath>'+nested+'</m:oMath>'+'</xml>'.repeat(55)+'</xml><![endif]-->'), /batas aman/);
    assert.match(paste('<m:oMath>'+run('x').repeat(700)+'</m:oMath>'), /batas aman/);
    assert.match(paste('<div>'.repeat(300)+'x'+'</div>'.repeat(300)), /batas aman/);
    assert.match(paste('<math xmlns="https://evil.test/math"><mfrac><mn>1</mn><mn>2</mn></mfrac></math>'), /namespace tidak dikenali/);
    assert.ok(warnings.length >= 7);
  });
  await t.test('Word numbered/bullet lists, nesting, interruption and list restarts', () => {
    const p = (level, marker, text, list = 'l0', kind = '') => `<p class="MsoListParagraph" style="mso-list:${list} level${level} lfo1;${kind}"><!--[if !supportLists]--><span style="mso-list:Ignore">${marker}<span>&nbsp; </span></span><!--[endif]-->${text}</p>`;
    assert.equal(convert(p(1, '1.', 'A') + '\n' + p(2, '•', '<b>B</b>') + p(2, '•', 'C') + p(1, '2.', 'D')),
      '<ol><li>A<ul><li><b>B</b></li><li>C</li></ul></li><li>D</li></ol>\n');
    assert.equal(convert(p(3, '•', 'Skipped') + '<p>Break</p>' + p(1, 'a)', 'New', 'l1')),
      '<ul><li>Skipped</li></ul><p>Break</p><ol><li>New</li></ol>');
    assert.equal(convert('<div>' + p(1, '•', 'Nested container') + p(1, '1.', 'Changed') + '</div>'),
      '<div><ul><li>Nested container</li></ul><ol><li>Changed</li></ol></div>');
  });
  await t.test('browser serialization displays NBSP/numeric entities rather than their literal spelling', () => {
    const safe = convert('<p>A\u0026nbsp;B &#160; C &#xA0; D &#169; \u0026amp; &#60;b&#62; &unknown;</p>');
    assert.equal(safe, '<p>A\u00a0B \u00a0 C \u00a0 D © \u0026amp; \u0026lt;b\u0026gt; \u0026amp;unknown;</p>');
    const display = dom.window.document.createElement('template');
    display.innerHTML = safe;
    assert.equal(display.content.textContent, 'A\u00a0B \u00a0 C \u00a0 D © & <b> &unknown;');
    assert.equal(convert(plainTextToMaterialHtml('&nbsp;\nline')), '\u0026amp;nbsp;<br>line');
  });
  await t.test('Office XML/comments, active content and dangerous attributes never reach active DOM', async () => {
    const safe = convert('<xml><w:WordDocument>private</w:WordDocument></xml><!--secret--><style>body{color:red}</style><script>window.pwned=1</script><iframe src="https://evil.test/frame"></iframe><object data="https://evil.test/object"></object><svg><image href="https://evil.test/x"></image></svg><p onclick="window.pwned=1" style="background:url(https://evil.test/bg)">safe<o:p>&nbsp;</o:p></p><img src="https://cdn.test/a.png" onerror="window.pwned=1"><img src="javascript:alert(1)"><a href="javascript:alert(1)">bad</a>');
    assert.equal(safe, '<p>safe\u00a0</p><img src="https://cdn.test/a.png"><a>bad</a>');
    assert.equal(convert('<p>repaired<b>x</p>'), '<p>repaired<b>x</b></p>');
    assert.equal(convert('<img src="/a%20b"><a href="//evil.test">bad</a>'), '<a>bad</a>');
    assert.equal(convert('<script>hidden</script>', 'fallback\ntext'), 'fallback<br>text');
    assert.equal(convert('', '<plain>'), '\u0026lt;plain\u0026gt;');
    await new Promise(resolve => setTimeout(resolve, 25));
    assert.deepEqual(requests, []);
    assert.deepEqual(errors, []);
    assert.equal(dom.window.pwned, undefined);
    assert.equal(dom.window.document.body.innerHTML, '<div id="active">unchanged</div>');
    assert.ok(templates > 0);
  });
});
