import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { File } from 'node:buffer';
import * as material from '../src/lib/admin/learning-material.mjs';
import * as fields from '../src/lib/admin/master-fields.mjs';
import * as operations from '../src/lib/admin/rich-text-editor-dom.mjs';
import * as math from '../src/lib/admin/material-math.mjs';

import * as content from '../src/lib/material-content.mjs';
import * as bankUi from '../src/lib/admin/question-bank-ui.mjs';

import { wordClipboard, expectedSources, conditionalWordFraction, wordFractionSource, mixedWordClipboard, styledWordFraction, reportedWordClipboard, reportedItalicClipboard, literalWordNumerator, literalWordSource } from './fixtures/word-math-clipboard.mjs';

// Existing cached tooling only: never install a dependency or silently skip UI tests.
async function jsdomTooling() {
  let source = process.env.ADMIN_MATERIAL_JSDOM_MODULE;
  if (!source) { try { source = import.meta.resolve('jsdom'); } catch { /* cache below */ } }
  const cache = join(process.env.LOCALAPPDATA || 'C:/Users/Yoga 7/AppData/Local', 'npm-cache', '_npx');
  if (!source && existsSync(cache)) for (const directory of readdirSync(cache)) {
    const candidate = join(cache, directory, 'node_modules/jsdom/lib/api.js');
    if (existsSync(candidate)) { source = candidate; break; }
  }
  assert.ok(source, 'Set ADMIN_MATERIAL_JSDOM_MODULE to an existing jsdom installation.');
  return import(source.startsWith('file:') ? source : pathToFileURL(source).href);
}
const { JSDOM } = await jsdomTooling();
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://app.test/' });
const previousGlobals = new Map();
for (const [name, value] of Object.entries({ window: dom.window, document: dom.window.document,
  navigator: dom.window.navigator, HTMLElement: dom.window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true })) {
  previousGlobals.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
  Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
}
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { act, createElement: h, useState, StrictMode } = React;
const require = createRequire(import.meta.url);
const { transformSync } = require('next/dist/build/swc');
let session = async () => ({ data: { session: { access_token: 'test-token' } } });
const source = readFileSync(new URL('../src/components/rich-text-editor.js', import.meta.url), 'utf8');
const compiled = transformSync(source, { filename: 'master-rich-text-editor.js',
  jsc: { parser: { syntax: 'ecmascript', jsx: true }, transform: { react: { runtime: 'automatic' } }, target: 'es2022' },
  module: { type: 'commonjs' } });
const compiledModule = { exports: {} };
new Function('require', 'module', 'exports', compiled.code)(name => {
  if (name === '@/lib/supabase') return { supabase: { auth: { getSession: () => session() } } };
  if (name.endsWith('/learning-material.mjs')) return material;
  if (name.endsWith('/master-fields.mjs')) return fields;
  if (name.endsWith('/rich-text-editor-dom.mjs')) return operations;
  if (name.endsWith('/material-math.mjs')) return math;
  if (name.endsWith('.css')) return {};
  if (name === '@/lib/material-content.mjs') return content;
  return require(name);
}, compiledModule, compiledModule.exports);
const CommonEditor = compiledModule.exports.default;

test('bank dirty uses actual DOM/editor canonicalization for entities, legacy math and empty HTML',()=>{
  const page=readFileSync(new URL('../src/app/admin/bank/questions/page.js',import.meta.url),'utf8');
  const functionSource=page.slice(page.indexOf('function canonicalHtml('),page.indexOf('\nimport ',page.indexOf('function canonicalHtml(')));
  const canonical=new Function('document','sanitizeLearningMaterial','hydrateMaterialMath','hydrateLegacyMath','serializeMaterialEditor',`${functionSource}; return canonicalHtml;`)(document,material.sanitizeLearningMaterial,math.hydrateMaterialMath,math.hydrateLegacyMath,math.serializeMaterialEditor);
  for (const value of ['A & B','<p><br></p>','<b>Teks</b>', '<span data-math="x^2" data-display="inline"></span>']) {
    const normalized=canonical(value);
    assert.equal(canonical(normalized),normalized);
    const form={question_type:'PG_TUNGGAL',question_text:value,options:[]};
    assert.equal(bankUi.bankFormSnapshot(form,canonical),bankUi.bankFormSnapshot({...form,question_text:normalized},canonical));
    assert.notEqual(bankUi.bankFormSnapshot(form,canonical),bankUi.bankFormSnapshot({...form,question_text:value+' changed'},canonical));
  }
});
const adapterSource = readFileSync(new URL('../src/components/admin/master-rich-text-editor.js', import.meta.url), 'utf8');
const adapterCode = transformSync(adapterSource, { filename: 'master-rich-text-editor.js',
  jsc: { parser: { syntax: 'ecmascript', jsx: true }, transform: { react: { runtime: 'automatic' } }, target: 'es2022' },
  module: { type: 'commonjs' } });
const adapterModule = { exports: {} };
new Function('require', 'module', 'exports', adapterCode.code)(name => {
  if (name === '@/components/rich-text-editor') return { __esModule: true, default: CommonEditor };
  if (name === '@/lib/supabase') return { supabase: { auth: { getSession: () => session() } } };
  return require(name);
}, adapterModule, adapterModule.exports);
const Editor = adapterModule.exports.default;
const modalSource = readFileSync(new URL('../src/components/admin/question-bank-modal.js', import.meta.url), 'utf8');
const modalCode = transformSync(modalSource, { filename: 'question-bank-modal.js',
  jsc: { parser: { syntax: 'ecmascript', jsx: true }, transform: { react: { runtime: 'automatic' } }, target: 'es2022' },
  module: { type: 'commonjs' } });
const modalModule = { exports: {} };
new Function('require', 'module', 'exports', modalCode.code)(name =>
  name.endsWith('/question-bank-ui.mjs') ? bankUi : require(name), modalModule, modalModule.exports);
const BankModal = modalModule.exports.default;
const nativeFetch = globalThis.fetch;
const tick = () => new Promise(resolve => setTimeout(resolve, 0));
const deferred = () => { let resolve; const promise = new Promise(done => { resolve = done; }); return { promise, resolve }; };
const png = () => new File([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0])], 'diagram.png', { type: 'image/png' });
const success = url => ({ ok: true, json: async () => ({ url }) });

async function fixture(initial = '<p>AB</p>', strict = false) {
  const container = document.createElement('div');
  container.style.cssText = 'transform:translateX(0);overflow:hidden';
  document.body.appendChild(container);
  const root = createRoot(container), changes = [], busy = [], parents = { click: 0, mouse: 0, escape: 0 };
  let replace, setDisabled;
  function Parent() {
    const [value, setValue] = useState(initial), [disabled, disable] = useState(false);
    const [uploading, setUploading] = useState(false);
    replace = setValue; setDisabled = disable;
    return h('section', { role: 'dialog', onClick: () => parents.click++, onMouseDown: () => parents.mouse++,
      onKeyDown: event => { if (event.key === 'Escape') parents.escape++; } },
    h('label', { htmlFor: 'material' }, 'Materi', h(Editor, { id: 'material', value, disabled,
      onChange: html => { changes.push(html); setValue(html); }, onBusy: state => { busy.push(state); setUploading(state); } })),
    h('button', { id: 'save', disabled: uploading || disabled }, 'Simpan'),
    h('button', { id: 'close', disabled: uploading || disabled }, 'Tutup'));
  }
  await act(async () => root.render(strict ? h(StrictMode, null, h(Parent)) : h(Parent)));
  const textbox = () => document.getElementById('material');
  const button = label => [...document.querySelectorAll('button')].find(node => node.textContent === label);
  async function click(node) { await act(async () => node.click()); }
  function caret(offset = 1) {
    const range = document.createRange();
    const node = textbox().querySelector('p')?.firstChild || textbox();
    range.setStart(node, offset); range.collapse(true);
    textbox().focus(); document.getSelection().removeAllRanges(); document.getSelection().addRange(range);
    return range;
  }
  async function paste(html, text = '', files = [], items = []) {
    const event = new window.Event('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'clipboardData', { value: { getData: type => type === 'text/html' ? html : text, files, items } });
    await act(async () => { textbox().dispatchEvent(event); await tick(); });
    assert.equal(event.defaultPrevented, true);
  }
  async function choose(file) {
    const input = document.querySelector('input[type=file]');
    Object.defineProperty(input, 'files', { configurable: true, value: [file] });
    await act(async () => { input.dispatchEvent(new window.Event('change', { bubbles: true })); await tick(); });
  }
  return { container, root, changes, busy, parents, textbox, button, caret, paste, choose, click,
    replace: async value => act(async () => replace(value)),
    disable: async value => act(async () => setDisabled(value)),
    unmount: async () => { await act(async () => root.unmount()); container.remove(); } };
}

test('mounted rich-text editor handlers (React + jsdom, no live services)', async t => {
  t.after(() => {
    globalThis.fetch = nativeFetch;
    dom.window.close();
    for (const [name, descriptor] of previousGlobals) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor); else delete globalThis[name];
    }
  });
  await t.test('common editor supports independent fields, automatic IDs and no admin transport', async () => {
    const container = document.createElement('div'); document.body.append(container);
    const root = createRoot(container);
    try {
      await act(async () => root.render(h('div', null,
        h(CommonEditor, { label: 'Deskripsi', value: '<p>Satu</p>', onChange() {} }),
        h(CommonEditor, { label: 'Catatan', value: '<p>Dua</p>', onChange() {} }))));
      const boxes = [...container.querySelectorAll('[role=textbox]')];
      assert.equal(boxes.length, 2);
      assert.notEqual(boxes[0].id, boxes[1].id);
      assert.deepEqual(boxes.map(box => box.getAttribute('aria-label')), ['Deskripsi', 'Catatan']);
      assert.equal(container.querySelector('input[type=file]'), null);
      assert.doesNotMatch(source, /supabase|\/api\/admin\//);
      for (const box of boxes) assert.ok(document.getElementById(box.getAttribute('aria-describedby')));
    } finally { await act(async () => root.unmount()); container.remove(); }
  });
  await t.test('compact is opt-in, rerenders without remount and master forwards it', async () => {
    const container = document.createElement('div'); document.body.append(container);
    const root = createRoot(container);
    try {
      for (const Component of [CommonEditor, Editor]) {
        await act(async () => root.render(h(Component, { value: '<p>AB</p>', onChange() {} })));
        const box = container.querySelector('[role=textbox]');
        assert.ok(box.classList.contains('min-h-48'));
        assert.ok(box.classList.contains('p-3'));
        assert.ok(container.querySelector('[role=toolbar]').classList.contains('p-2'));
        await act(async () => root.render(h(Component, { compact: true, value: '<p>AB</p>', onChange() {} })));
        assert.equal(container.querySelector('[role=textbox]'), box);
        assert.ok(box.classList.contains('min-h-20'));
        assert.ok(box.classList.contains('p-2'));
        assert.ok(container.querySelector('[role=toolbar]').classList.contains('p-1'));
        assert.ok([...container.querySelectorAll('button')].some(node => node.textContent === 'Rumus'));
        assert.equal(!!container.querySelector('input[type=file]'), Component === Editor);
        await act(async () => root.render(h(Component, { compact: false, value: '<p>AB</p>', onChange() {} })));
        assert.ok(box.classList.contains('min-h-48'));
      }
    } finally { await act(async () => root.unmount()); container.remove(); }
  });
  await t.test('actual bank modal + compact editor: formula/fullscreen Escape priority, focus, scroll and cleanup', async () => {
    const container = document.createElement('div'); document.body.append(container);
    const trigger = document.createElement('button'); document.body.append(trigger); trigger.focus();
    const root = createRoot(container);
    const bodyStyle = document.body.getAttribute('style'), htmlStyle = document.documentElement.getAttribute('style');
    let closed = 0;
    const button = label => [...document.querySelectorAll('button')].find(node => node.textContent === label);
    const click = async label => act(async () => button(label).click());
    const escape = async () => act(async () => document.activeElement.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })));
    try {
      await act(async () => root.render(h(StrictMode, null, h(BankModal, { onClose: () => closed++ },
        h(Editor, { compact: true, value: '<p>AB</p>', onChange() {} })))));
      assert.equal(document.body.style.overflow, 'hidden', 'StrictMode replay keeps the modal scroll lock');
      const bank = document.querySelector('[aria-labelledby=bank-review-title]');
      const box = bank.querySelector('[role=textbox]');
      await click('Layar penuh');
      assert.equal(bank.contains(box), false);
      assert.equal(document.activeElement, box);
      assert.ok(box.classList.contains('flex-1'));
      assert.ok(box.classList.contains('p-3'));
      assert.equal(document.body.style.overflow, 'hidden');
      await click('Rumus');
      assert.equal(document.activeElement.getAttribute('aria-label'), 'Sumber LaTeX');
      await escape();
      assert.equal(document.querySelector('[aria-label="Rumus matematika"]'), null);
      assert.equal(closed, 0);
      assert.equal(document.activeElement, button('Rumus'));
      await escape();
      assert.equal(closed, 0);
      assert.equal(bank.contains(box), true);
      assert.equal(document.activeElement, button('Layar penuh'));
      assert.equal(document.body.style.overflow, 'hidden');
      await click('Rumus'); await escape(); assert.equal(closed, 0);
      await escape(); assert.equal(closed, 1);
      await click('Layar penuh');
      await act(async () => root.render(null));
      assert.equal(document.querySelector('[data-rich-text-host]'), null);
      assert.equal(document.activeElement, trigger);
      assert.equal(document.body.getAttribute('style'), bodyStyle);
      assert.equal(document.documentElement.getAttribute('style'), htmlStyle);
    } finally { await act(async () => root.unmount()); container.remove(); trigger.remove(); }
  });
  await t.test('stable body portal escapes clipped ancestry; Escape, trap, focus and exact scroll restoration', async () => {
    const f = await fixture('<p>AB</p>', true);
    try {
      document.body.style.cssText = 'overflow:scroll !important;color:red';
      document.documentElement.style.cssText = 'overflow-x:auto;overflow-y:scroll !important';
      const bodyStyle = document.body.style.cssText, htmlStyle = document.documentElement.style.cssText;
      document.body.scrollTop = 21; document.documentElement.scrollTop = 42;
      const box = f.textbox(), range = f.caret(), selectionNode = range.startContainer;
      const expand = f.button('Layar penuh');
      await f.click(expand);
      const panel = document.querySelector('[aria-label="Editor materi pembelajaran layar penuh"]');
      assert.ok(panel); assert.equal(panel.getAttribute('aria-modal'), 'true');
      assert.ok(panel.parentElement.parentElement === document.body, 'portal host is a direct body child');
      assert.equal(f.container.contains(panel), false);
      assert.ok(f.textbox() === box, 'textbox is not remounted'); assert.equal(box.innerHTML, '<p>AB</p>');
      assert.ok(document.getSelection().anchorNode === selectionNode);
      assert.equal(document.getSelection().anchorOffset, 1);
      assert.equal(document.body.style.overflow, 'hidden');
      assert.equal(document.documentElement.style.overflow, 'hidden');
      assert.equal(f.button('Keluar layar penuh').getAttribute('aria-pressed'), 'true');
      const first = f.button('Tebal'), last = box;
      last.focus();
      await act(async () => window.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Tab', cancelable: true })));
      assert.ok(document.activeElement === first, 'Tab wraps to first control');
      await act(async () => first.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true })));
      assert.ok(document.activeElement === last, 'Shift+Tab wraps to last control');
      const nativeParent = () => f.parents.escape++;
      document.addEventListener('keydown', nativeParent);
      await act(async () => box.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })));
      document.removeEventListener('keydown', nativeParent);
      assert.equal(f.parents.escape, 0); assert.ok(f.container.contains(box));
      assert.ok(document.activeElement === expand, 'focus returns to fullscreen trigger');
      assert.equal(document.body.style.cssText, bodyStyle);
      assert.equal(document.documentElement.style.cssText, htmlStyle);
      assert.equal(document.body.scrollTop, 21); assert.equal(document.documentElement.scrollTop, 42);
      await f.click(box);
      await act(async () => box.dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true })));
      assert.equal(f.parents.click, 0); assert.equal(f.parents.mouse, 0);
      await f.click(expand); await f.unmount();
      assert.equal(document.querySelector('[data-rich-text-host]'), null);
      assert.equal(document.body.style.cssText, bodyStyle);
    } finally { if (f.container.isConnected) await f.unmount(); }
  });
  await t.test('actual HTML/plain paste sanitizes before insertion; local Word warning and controlled/save behavior', async () => {
    const f = await fixture('');
    try {
      await f.paste('<h2>Judul</h2><p><span style="font-weight:bold">Word</span></p><script>bad()</script><img src="file:///C:/a.png"><img src="data:image/png;base64,AA">', 'fallback');
      assert.equal(f.textbox().innerHTML, '<h2>Judul</h2><p><strong>Word</strong></p>');
      assert.match(document.querySelector('[role=alert]').textContent, /file:\/\/.*Word/);
      assert.equal(f.changes.at(-1), f.textbox().innerHTML);
      await f.replace(''); await f.paste('', '<literal>\r\nline\n&');
      assert.equal(f.textbox().innerHTML, '\u0026lt;literal\u0026gt;<br>line<br>\u0026amp;');
      await f.replace('<p>External</p><script>bad</script>');
      assert.equal(f.textbox().innerHTML, '<p>External</p>');
      await f.disable(true);
      assert.equal(f.textbox().getAttribute('contenteditable'), 'false');
      assert.equal(f.button('Tebal').disabled, true); assert.equal(f.button('Sisipkan gambar').disabled, true);
      const count = f.changes.length; await f.paste('<b>blocked</b>');
      assert.equal(f.changes.length, count); assert.equal(f.textbox().innerHTML, '<p>External</p>');
      await f.disable(false);
      await f.click(f.button('Tebal'));
      assert.match(document.querySelector('[role=alert]').textContent, /tidak tersedia/);
    } finally { await f.unmount(); }
  });
  await t.test('typing keeps DOM and caret intact: no re-normalization of echoed values (regression: space -> &nbsp; + caret jump)', async () => {
    const f = await fixture('');
    // Ketik langsung di contentEditable lalu dispatch input, meniru perilaku browser.
    async function type(html, offset) {
      await act(async () => {
        const box = f.textbox();
        box.innerHTML = html;
        const node = box.lastChild;
        const range = document.createRange();
        const target = node.firstChild || node;
        range.setStart(target, Math.min(offset, target.length ?? 0));
        range.collapse(true);
        box.focus();
        document.getSelection().removeAllRanges();
        document.getSelection().addRange(range);
        box.dispatchEvent(new window.Event('input', { bubbles: true }));
      });
    }
    try {
      await type('A & B', 5);
      assert.equal(f.changes.at(-1), 'A &amp; B', 'serialize meng-escape & tepat sekali');
      assert.equal(f.textbox().textContent, 'A & B', 'DOM tidak ditulis ulang saat mengetik');
      await type('A & C', 5);
      assert.equal(f.changes.at(-1), 'A &amp; C');
      assert.doesNotMatch(f.changes.at(-1), /&amp;amp;/, 'tidak ada double-escape menumpuk');
      assert.equal(document.getSelection().anchorOffset, 5, 'caret tidak melompat ke awal');
      // Spasi ganda / nbsp hasil browser tetap utuh dan tidak memicu penulisan ulang.
      await type('A\u00a0 B', 4);
      assert.equal(f.textbox().textContent, 'A\u00a0 B');
      assert.equal(document.getSelection().anchorOffset, 4);
      // Konversi tetap berjalan untuk nilai EKSTERNAL (loading/restore).
      await f.replace('x&nbsp;y');
      assert.equal(f.textbox().textContent, 'x&nbsp;y', 'plain text literal di-escape saat dimuat');
      await f.replace('<p>a&nbsp;b</p>');
      assert.equal(f.textbox().innerHTML, '<p>a&nbsp;b</p>', 'entity kontrak dipertahankan');
      await f.replace('<span data-math="x^{2}" data-display="inline"></span>');
      assert.ok(f.textbox().querySelector('.msupsub'), 'rumus tetap di-hydrate saat dimuat');
    } finally { await f.unmount(); }
  });
  await t.test('formula insert/edit, canonical controlled rerender/reload, legacy source, Escape priority and unsafe preview', async () => {
    const f = await fixture();
    const input = async value => act(async () => {
      const node = document.querySelector('textarea');
      Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set.call(node, value);
      node.dispatchEvent(new window.Event('input', { bubbles: true }));
    });
    try {
      f.caret(); await f.click(f.button('Rumus'));
      assert.ok(document.querySelector('[aria-label="Pratinjau rumus"] .mfrac'));
      assert.equal(document.activeElement.tagName, 'TEXTAREA');
      await f.click(f.button('Terapkan rumus'));
      const canonical = '<p>A' + math.formulaHtml('\\frac{1}{2}') + 'B</p>';
      assert.equal(f.changes.at(-1), canonical);
      assert.ok(f.textbox().querySelector('.mfrac'));
      assert.equal(document.getSelection().anchorOffset, 2);
      await f.replace(canonical); assert.ok(f.textbox().querySelector('.mfrac'));
      await f.click(f.textbox().querySelector('[data-math]'));
      await input('x^{2}'); await f.click(f.button('Terapkan rumus'));
      assert.equal(f.changes.at(-1), '<p>A' + math.formulaHtml('x^{2}') + 'B</p>');
      assert.equal(f.textbox().querySelectorAll('[data-math]').length, 1);
      const saved = f.changes.at(-1); await f.replace(''); await f.replace(saved);
      assert.ok(f.textbox().querySelector('.msupsub'));
      await f.click(f.button('Layar penuh')); await f.click(f.button('Rumus'));
      await input('\\href{javascript:alert(1)}{x}');
      assert.equal(f.button('Terapkan rumus').disabled, true);
      const escape = () => act(async () => document.activeElement.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })));
      await escape(); assert.equal(document.querySelector('[aria-label="Rumus matematika"]'), null);
      assert.ok(document.querySelector('[aria-label="Editor materi pembelajaran layar penuh"]'));
      await escape(); assert.equal(document.querySelector('[aria-label="Editor materi pembelajaran layar penuh"]'), null);
      assert.equal(f.parents.escape, 0);
      const legacy = '<p>Harga $5, x^{2}, \\(\\frac{1}{2}\\)</p>';
      await f.replace(legacy); assert.ok(f.textbox().querySelector('.mfrac'));
      assert.equal(math.serializeMaterialEditor(f.textbox()), legacy);
      await f.replace(''); await f.paste('<span style="vertical-align:super">2</span><sub>n</sub>');
      assert.equal(f.changes.at(-1), '<sup>2</sup><sub>n</sub>');
    } finally { await f.unmount(); }
  });
  await t.test('Word conditional OMML paste handler saves/reloads editable canonical formulas and RTF-only feedback', async () => {
    const f = await fixture('');
    try {
      await f.paste(wordClipboard);
      assert.deepEqual([...f.textbox().querySelectorAll('[data-math]')].map(n => n.dataset.math), expectedSources);
      assert.equal(f.textbox().querySelectorAll('.mfrac').length, 3);
      const saved = f.changes.at(-1);
      assert.doesNotMatch(saved, /katex|xmlns|<!--|SourceURL/);
      await f.replace(''); await f.replace(saved);
      await f.click(f.textbox().querySelector('[data-math]'));
      assert.equal(document.querySelector('textarea').value, expectedSources[0]);
      await f.click(f.button('Terapkan rumus'));
      assert.equal(f.changes.at(-1), saved);
      await f.replace('');
      const event = new window.Event('paste', { bubbles: true, cancelable: true });
      Object.defineProperty(event, 'clipboardData', { value: { types: ['application/rtf', 'text/plain'], files: [], items: [], getData: type => type === 'text/plain' ? 'RTF fallback' : '' } });
      await act(async () => f.textbox().dispatchEvent(event));
      assert.equal(f.textbox().textContent, 'RTF fallback');
      assert.match(document.querySelector('[role=alert]').textContent, /hanya menyediakan RTF/);
    } finally { await f.unmount(); }
  });
  await t.test('legacy Word namespace wrapped comment pastes inline vertical fractions and survives save/reload/edit', async () => {
    const f = await fixture('');
    try {
      await f.paste(conditionalWordFraction({ inherited: 'body', prefix: 'eq' }));
      const assertFractions = () => {
        const marker = f.textbox().querySelector('[data-math]');
        assert.ok(marker);
        assert.equal(marker.dataset.math, wordFractionSource);
        assert.equal(marker.dataset.display, 'inline');
        assert.equal(marker.querySelectorAll('.mfrac').length, 2);
        assert.equal(marker.querySelectorAll('mfrac').length, 2, 'semantic numerator/denominator, not literal slashes');
        assert.equal(marker.contentEditable, 'false');
        assert.match(marker.parentElement.textContent, /^Sebelum .* sesudah\.$/);
        assert.equal(f.textbox().querySelector('script,img,[onclick]'), null);
        assert.equal(document.querySelector('[role=alert]'), null);
      };
      assertFractions();
      const saved = f.changes.at(-1);
      assert.doesNotMatch(saved, /katex|xmlns|<!--|Rumus Word/);
      assert.equal(saved, material.sanitizeLearningMaterial(saved));
      await f.replace(''); await f.replace(saved); assertFractions();
      await f.click(f.textbox().querySelector('[data-math]'));
      assert.equal(document.querySelector('textarea').value, wordFractionSource);
      await f.click(f.button('Terapkan rumus'));
      assert.equal(f.changes.at(-1), saved);
      assertFractions();
    } finally { await f.unmount(); }
  });
  await t.test('mixed Word styled runs render a,b,a×k,b×k and survive canonical save/reload', async () => {
    const f = await fixture('');
    const check = () => {
      const marker = f.textbox().querySelector('[data-math]');
      assert.equal(marker?.dataset.math, wordFractionSource);
      assert.equal(marker.dataset.display, 'inline');
      assert.deepEqual([...marker.querySelectorAll('mfrac')].map(n => [...n.children].map(c => c.textContent)), [['a', 'b'], ['a×k', 'b×k']]);
      assert.equal(marker.querySelectorAll('.mfrac').length, 2);
      assert.equal(document.querySelector('[role=alert]'), null);
    };
    try {
      await f.paste(mixedWordClipboard()); check();
      const saved = f.changes.at(-1);
      assert.doesNotMatch(saved, /Rumus Word|katex|style|xmlns|w:r|<!--/);
      assert.equal(material.sanitizeLearningMaterial(saved), saved);
      await f.replace(''); await f.replace(saved); check();
      await f.click(f.textbox().querySelector('[data-math]'));
      assert.equal(document.querySelector('textarea').value, wordFractionSource);
      await f.click(f.button('Terapkan rumus')); check();
      assert.equal(f.changes.at(-1), saved);
      await f.replace('');
      await f.paste(mixedWordClipboard(styledWordFraction.replaceAll('<span ', '<unknown ').replaceAll('</span>', '</unknown>')));
      assert.match(document.querySelector('[role=alert]').textContent, /salin laporan struktur.*OMML-DIAG-v1/);
      assert.doesNotMatch(f.changes.at(-1), /OMML-DIAG/);
    } finally { await f.unmount(); }
  });
  await t.test('exact reported Word structure: literal a/b render vertically and save/reload/edit without token loss', async () => {
    const f = await fixture('');
    const check = () => {
      const marker = f.textbox().querySelector('[data-math]');
      assert.equal(marker?.dataset.math, '\\frac{a}{b}');
      assert.equal(marker.dataset.display, 'inline');
      assert.equal(marker.querySelectorAll('.mfrac').length, 1);
      assert.deepEqual([...marker.querySelector('mfrac').children].map(n => n.textContent), ['a', 'b']);
      assert.equal(document.querySelector('[role=alert]'), null);
    };
    try {
      for (const textLocation of ['run', 'span']) {
        await f.replace('');
        await f.paste(reportedWordClipboard({ textLocation })); check();
        const saved = f.changes.at(-1);
        assert.equal(material.sanitizeLearningMaterial(saved), saved);
        assert.doesNotMatch(saved, /katex|xmlns|style|<!--|Rumus Word/);
        await f.replace(''); await f.replace(saved); check();
        await f.click(f.textbox().querySelector('[data-math]'));
        assert.equal(document.querySelector('textarea').value, '\\frac{a}{b}');
        await f.click(f.button('Terapkan rumus')); check();
        assert.equal(f.changes.at(-1), saved);
      }
    } finally { await f.unmount(); }
  });
  await t.test('italic reported fraction and literal punctuation preserve semantic content through editor reload/edit', async () => {
    const f = await fixture('');
    try {
      for (const [input, source, parts] of [
        [reportedItalicClipboard(), '\\frac{a}{b}', ['a', 'b']],
        [reportedItalicClipboard({ numerator: literalWordNumerator }), literalWordSource, ['{x}_^50%', 'b']],
      ]) {
        const check = () => {
          const marker = f.textbox().querySelector('[data-math]');
          assert.equal(marker?.dataset.math, source);
          assert.deepEqual([...marker.querySelector('mfrac').children].map(n => n.textContent), parts);
          assert.equal(marker.querySelectorAll('msup,msub,msubsup').length, 0);
          assert.equal(document.querySelector('[role=alert]'), null);
        };
        await f.replace(''); await f.paste(input); check();
        const saved = f.changes.at(-1);
        assert.equal(material.sanitizeLearningMaterial(saved), saved);
        await f.replace(''); await f.replace(saved); check();
        await f.click(f.textbox().querySelector('[data-math]'));
        assert.equal(document.querySelector('textarea').value, source);
        await f.click(f.button('Terapkan rumus')); check();
        assert.equal(f.changes.at(-1), saved);
      }
    } finally { await f.unmount(); }
  });
  await t.test('actual material consumer sanitizes HTML and renders canonical/legacy math without interpreting plain prose', async () => {
    const source = readFileSync(new URL('../src/components/learning-material.js', import.meta.url), 'utf8');
    const compiled = transformSync(source, { filename: 'learning-material.js', jsc: { parser: { syntax: 'ecmascript', jsx: true }, transform: { react: { runtime: 'automatic' } }, target: 'es2022' }, module: { type: 'commonjs' } });
    const consumerModule = { exports: {} };
    new Function('require', 'module', 'exports', compiled.code)(name => {
      if (name.endsWith('/learning-material.mjs')) return material;
      if (name.endsWith('/material-math.mjs')) return math;
      if (name === '@/lib/material-content.mjs') return content;
      if (name.endsWith('.css')) return {};
      return require(name);
    }, consumerModule, consumerModule.exports);
    const container = document.createElement('div'); document.body.append(container);
    const root = createRoot(container);
    try {
      await act(async () => root.render(h(consumerModule.exports.default, { value: '<p>' + math.formulaHtml('\\frac{1}{2}') + '</p><script>evil()</script><img src="javascript:evil" onerror="evil()">' })));
      assert.ok(container.querySelector('.mfrac')); assert.equal(container.querySelector('script,img,[onerror]'), null);
      await act(async () => root.render(h(consumerModule.exports.default, { value: 'Harga $5; x^{2}; x < y. \\(\\sqrt{x}\\)' })));
      assert.ok(container.querySelector('.sqrt')); assert.match(container.textContent, /Harga \$5; x\^\{2\}; x < y/);
      await act(async () => root.render(h(consumerModule.exports.default, { value: '\\(\\href{javascript:evil}{x}\\)' })));
      assert.equal(container.querySelector('a,.katex'), null);
      assert.match(container.textContent, /href/);
      const node = document.createElement('div');
      node.innerHTML = math.formulaHtml('x < y & z');
      math.hydrateMaterialMath(node, true);
      assert.equal(math.serializeMaterialEditor(node), math.formulaHtml('x < y & z'));
      assert.equal(node.querySelector('[data-math]').getAttribute('data-math'), 'x < y & z');
    } finally { await act(async () => root.unmount()); container.remove(); }
  });
  await t.test('file button authenticated upload retains cloned bookmark despite caret movement, busy blocks save/close', async () => {
    const f = await fixture(); const response = deferred(); let request;
    globalThis.fetch = async (url, options) => { request = { url, ...options }; return response.promise; };
    try {
      const altInput = document.querySelector('input[aria-label="Deskripsi gambar"]');
      await act(async () => {
        Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set.call(altInput, 'Diagram "A" < B');
        altInput.dispatchEvent(new window.Event('input', { bubbles: true }));
      });
      f.caret(1);
      await act(async () => f.textbox().dispatchEvent(new window.MouseEvent('mouseup', { bubbles: true })));
      altInput.focus();
      await f.click(f.button('Sisipkan gambar')); await f.choose(png());
      assert.equal(f.textbox().getAttribute('contenteditable'), 'false');
      assert.equal(document.getElementById('save').disabled, true); assert.equal(document.getElementById('close').disabled, true);
      assert.deepEqual(f.busy, [true]); assert.equal(request.url, '/api/admin/topic-material-image');
      assert.equal(request.headers.Authorization, 'Bearer test-token'); assert.equal(request.headers['Content-Type'], 'image/png');
      assert.ok(request.body instanceof File);
      f.caret(2);
      await f.click(f.button('Layar penuh'));
      await f.click(f.button('Keluar layar penuh'));
      await act(async () => { response.resolve(success('https://cdn.test/diagram.png')); await tick(); });
      assert.equal(f.textbox().querySelector('img').getAttribute('alt'), 'Diagram "A" < B');
      assert.equal(f.textbox().firstChild.firstChild.textContent, 'A');
      assert.equal(f.textbox().firstChild.lastChild.textContent, 'B');
      assert.deepEqual(f.busy, [true, false]); assert.equal(document.getElementById('save').disabled, false);
      const selection = document.getSelection(); assert.ok(selection.anchorNode === f.textbox().firstChild); assert.equal(selection.anchorOffset, 2);
      assert.equal(f.changes.at(-1), f.textbox().innerHTML);
    } finally { await f.unmount(); }
  });
  await t.test('bitmap paste inserts inline with HTML/text, failure preserves pasted text, item-only clipboard supported', async () => {
    const f = await fixture();
    try {
      globalThis.fetch = async () => success('/materi/pasted.png');
      f.caret(); await f.paste('<b>text</b>', '', [png()]);
      assert.equal(f.textbox().innerHTML, '<p>A<b>text</b><img src="/materi/pasted.png" alt="">B</p>');
      await f.replace('<p>AB</p>'); f.caret();
      globalThis.fetch = async () => ({ ok: false, json: async () => ({ message: 'Storage gagal' }) });
      await f.paste('', 'keep\ntext', [], [{ kind: 'file', getAsFile: png }]);
      assert.equal(f.textbox().innerHTML, '<p>Akeep<br>textB</p>');
      assert.match(document.querySelector('[role=alert]').textContent, /Storage gagal/);
      assert.deepEqual(f.busy, [true, false, true, false]);
    } finally { await f.unmount(); }
  });
  await t.test('signature/size/type/auth/unsafe URL/network failures preserve content and balance busy state', async () => {
    const f = await fixture(); let requests = 0;
    try {
      globalThis.fetch = async () => { requests++; return success('blob:https://app.test/bad'); };
      for (const file of [new File(['bad'], 'fake.png', { type: 'image/png' }),
        new File([new Uint8Array(fields.ICON_MAX_BYTES + 1)], 'large.png', { type: 'image/png' }),
        new File(['gif'], 'a.gif', { type: 'image/gif' })]) {
        await f.choose(file); assert.equal(f.textbox().innerHTML, '<p>AB</p>'); assert.ok(document.querySelector('[role=alert]'));
      }
      assert.equal(requests, 0);
      session = async () => ({ data: { session: null } });
      await f.choose(png()); assert.equal(requests, 0); assert.match(document.querySelector('[role=alert]').textContent, /Sesi berakhir/);
      session = async () => ({ data: { session: { access_token: 'test-token' } } });
      for (const url of ['blob:https://app.test/x', 'data:image/png;base64,AA', 'file:///a.png', 'javascript:alert(1)', '//evil.test/a']) {
        globalThis.fetch = async () => success(url); await f.choose(png());
        assert.equal(f.textbox().innerHTML, '<p>AB</p>'); assert.match(document.querySelector('[role=alert]').textContent, /permanen tidak valid/);
      }
      globalThis.fetch = async () => { throw new Error('Offline'); };
      await f.choose(png()); assert.match(document.querySelector('[role=alert]').textContent, /Offline/);
      assert.equal(f.changes.length, 0); assert.equal(f.busy.at(-1), false);
      assert.equal(f.busy.filter(Boolean).length, f.busy.filter(value => !value).length);
    } finally { await f.unmount(); }
  });
  await t.test('external controlled replacement cancels upload; unmount aborts and never emits a late change', async () => {
    const f = await fixture(); let response = deferred(), signal;
    globalThis.fetch = async (_url, options) => { signal = options.signal; return response.promise; };
    f.caret(); await f.choose(png());
    await f.replace('<p>Replacement</p>'); assert.equal(signal.aborted, true);
    await act(async () => { response.resolve(success('/old.png')); await tick(); });
    assert.equal(f.textbox().innerHTML, '<p>Replacement</p>'); assert.equal(f.changes.length, 0);
    response = deferred(); await f.choose(png()); await f.click(f.button('Layar penuh'));
    const count = f.changes.length; await f.unmount();
    assert.equal(signal.aborted, true); assert.equal(document.querySelector('[data-rich-text-host]'), null);
    await act(async () => { response.resolve(success('/late.png')); await tick(); });
    assert.equal(f.changes.length, count); assert.deepEqual(f.busy, [true, false, true, false]);
  });
  await t.test('unmount during session lookup prevents even starting a fetch', async () => {
    const pending = deferred(); session = () => pending.promise;
    const f = await fixture(); let requests = 0;
    globalThis.fetch = async () => { requests++; return success('/unexpected.png'); };
    await f.choose(png()); await f.unmount();
    await act(async () => { pending.resolve({ data: { session: { access_token: 'late' } } }); await tick(); });
    assert.equal(requests, 0); assert.deepEqual(f.busy, [true, false]); assert.equal(f.changes.length, 0);
    session = async () => ({ data: { session: { access_token: 'test-token' } } });
  });
});
