import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { transform } from 'lightningcss';
import { compile } from '@tailwindcss/node';

const require = createRequire(import.meta.url);
const read = p => readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8');
const css = read('components/school/assignment-workspace.module.css');
const tables = read('components/school/assignment-tables.js');
const page = read('app/school/assignments/page.js');
const browser = process.env.ASSIGNMENT_BROWSER || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync);

test('editor shrink chain and explicit weighted column contract', () => {
  assert.match(css, /\[aria-label="Editor tugas"\] :is\(form, fieldset, section\)/);
  assert.match(tables, /headers.map\(h =>/);
  assert.match(tables, /style=\{\{ width \}\}/);
  assert.match(page, /flex flex-col sm:flex-row items-end justify-end/);
});

// Real component SSR + compiled module bindings + actual global Tailwind CSS.
// Offline only: no Next router, authentication, API, or database execution.
test('browser: compiled cascade, weighted SET/RANDOM columns and responsive list actions', { skip: !browser && 'No installed Chromium browser; set ASSIGNMENT_BROWSER' }, async () => {
  const moduleCSS = transform({ filename: 'assignment-workspace.module.css', code: Buffer.from(css), cssModules: true });
  const styles = Object.fromEntries(Object.entries(moduleCSS.exports).map(([key, value]) => [key, value.name]));
  const { transformSync } = require('next/dist/build/swc');
  const compiled = transformSync(tables, { filename: 'assignment-tables.js', jsc: { parser: { syntax: 'ecmascript', jsx: true }, transform: { react: { runtime: 'automatic' } } }, module: { type: 'commonjs' } });
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', compiled.code)(id => id.endsWith('.css') ? { __esModule: true, default: styles } : id === './portal' ? { inputClass: 'w-full min-w-0 max-w-full p-3' } : require(id), mod, mod.exports);
  const tailwind = await compile(read('app/globals.css'), { base: resolve('src/app'), onDependency() {} });
  const panelCandidates = 'mx-auto min-w-0 w-full max-w-7xl space-y-6 px-5 py-8 lg:px-8 space-y-4 rounded-xl border border-slate-200 bg-white p-5 sm:p-6'.split(/\s+/);
  const candidates = [...`${tables} ${page}`.matchAll(/["'`]([^"'`\n]+)["'`]/g)].flatMap(m => m[1].split(/\s+/));
  const globalCSS = tailwind.build([...candidates, ...panelCandidates]);
  const actionsClass = page.match(/<td className="px-4 py-3"><div className="([^"]+)"/)?.[1];
  assert.ok(actionsClass);
  const dir = mkdtempSync(join(tmpdir(), 'assignment-layout-'));
  try {
    const cases = [320, 375, 640, 1024, 1280, 1440].flatMap(width => ['SET', 'RANDOM'].flatMap(type => [false, true].map(editable => ({ width, type, editable }))));
    const frames = cases.map(({ width, type, editable }, index) => {
      const props = type === 'SET' ? { rows: [{ id: 'q', question_code: 'KODE'.repeat(30), theme: 'Tema'.repeat(40), topic: 'Topik'.repeat(40), question_text: 'Teks panjang '.repeat(80) }], caption: 'SET', ...(editable ? { onAction() {}, actionLabel: 'Hapus' } : {}) } : { rows: [{ theme: 'Tema'.repeat(40), topic: 'Topik'.repeat(40), no_of_questions: 10 }], ...(editable ? { onChange() {}, topics: [{ theme: 'Tema'.repeat(40), topic: 'Topik'.repeat(40) }], limit: 100 } : {}) };
      const markup = renderToStaticMarkup(React.createElement(mod.exports[type === 'SET' ? 'QuestionsTable' : 'RandomTable'], props));
      const actions = renderToStaticMarkup(React.createElement('div', { className: actionsClass, id: 'actions' }, ['Detail', 'Penugasan', 'Arsipkan'].map(label => React.createElement('button', { key: label }, label))));
      const doc = `<style>${globalCSS}\n${moduleCSS.code}</style><main class="${styles.workspace}"><div class="mx-auto min-w-0 w-full max-w-7xl space-y-6 px-5 py-8 lg:px-8"><section class="min-w-0 max-w-full space-y-4 rounded-xl border border-slate-200 bg-white p-5 sm:p-6"><div aria-label="Editor tugas"><form><fieldset ${editable ? '' : 'disabled'}><section>${markup}</section></fieldset></form></div></section></div><div class="p-5">${actions}</div></main>`;
      const frameFile = join(dir, `frame-${index}.html`);
      writeFileSync(frameFile, doc);
      return `<iframe data-case="${index}" width="${width}" height="3000" src="${pathToFileURL(frameFile).href}"></iframe>`;
    }).join('');
    const script = `onload=()=>{const results=[...document.querySelectorAll('iframe')].map(f=>{const d=f.contentDocument,t=d.querySelector('table'),v=d.querySelector('[role=region]'),cells=[...t.tBodies[0].rows[0].cells],n=cells[0],s=d.defaultView.getComputedStyle(n),p=d.createElement('span');p.style.cssText='display:inline-block;width:3ch';p.style.fontFamily=s.fontFamily;p.style.fontSize=s.fontSize;p.style.fontVariantNumeric=s.fontVariantNumeric;d.body.append(p);const b=[...d.querySelectorAll('#actions button')].map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,right:r.right}});v.scrollLeft=100;return {width:+f.width,cols:cells.map(e=>e.getBoundingClientRect().width),expected:p.getBoundingClientRect().width,padding:s.paddingInline,layout:d.defaultView.getComputedStyle(t).tableLayout,document:d.documentElement.scrollWidth,client:v.clientWidth,scroll:v.scrollWidth,moved:v.scrollLeft,buttons:b,actions:d.querySelector('#actions').getBoundingClientRect().width}});document.body.innerHTML='<pre>'+JSON.stringify(results)+'</pre>'}`;
    const file = join(dir, 'layout.html');
    writeFileSync(file, `${frames}<script>onerror=(m)=>{document.body.textContent=m};${script}</script>`);
    const run = spawnSync(browser, ['--headless', '--no-sandbox', '--disable-gpu', `--user-data-dir=${join(dir, 'profile')}`, '--allow-file-access-from-files', '--dump-dom', '--virtual-time-budget=3000', pathToFileURL(file).href], { encoding: 'utf8', timeout: 30000, maxBuffer: 8e6 });
    assert.equal(run.status, 0, run.stderr);
    const results = JSON.parse(run.stdout.match(/<pre>(\[[\s\S]*?\])<\/pre>/)?.[1] || 'null');
    assert.equal(results?.length, cases.length, run.stdout);
    results.forEach((r, i) => {
      const c = cases[i];
      assert.equal(r.layout, 'fixed');
      assert.ok(Math.abs(r.cols.reduce((sum, width) => sum + width, 0) - Math.max(640, r.client)) <= 1, JSON.stringify(r));
      assert.equal(r.padding, '0px');
      assert.ok(Math.abs(r.cols[0] - r.expected) < 1, JSON.stringify(r));
      if (c.type === 'SET') assert.ok(Math.abs(r.cols[4] - 2 * r.cols[1]) < 1, JSON.stringify(r));
      else assert.ok(Math.abs(r.cols[1] - r.cols[2]) < 1);
      if (c.editable) assert.ok(Math.abs(r.cols.at(-1) - 112) < 1, JSON.stringify(r));
      assert.ok(r.document <= r.width, JSON.stringify(r));
      if (r.width >= 1024) assert.ok(r.scroll <= r.client + 1, 'desktop local overflow: ' + JSON.stringify(r));
      if (r.width < 640) {
        assert.ok(r.scroll > r.client && r.moved > 0);
        assert.ok(r.buttons[1].y > r.buttons[0].y);
        assert.ok(r.buttons.every(b => Math.abs(b.w - r.actions) < 1));
      } else {
        assert.equal(r.buttons[0].y, r.buttons[1].y);
        assert.ok(r.buttons[1].x > r.buttons[0].x);
        assert.ok(r.buttons.every(b => b.w < r.actions));
      }
      assert.ok(Math.abs(r.buttons.at(-1).right - (r.width - 20)) < 1);
    });
  } finally { rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); }
});
