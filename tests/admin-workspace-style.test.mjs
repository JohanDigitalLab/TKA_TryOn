import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = path => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');
const shell = read('components/admin/admin-workspace.js');
const bank = read('app/admin/bank/questions/page.js');
const master = read('components/admin/master-data-workspace.js');

test('master/users and bank share shell, table card and style tokens without sidebar overrides', () => {
  assert.match(read('app/admin/master/users/page.js'), /<MasterDataWorkspace/);
  for (const page of [bank, master]) {
    for (const component of ['AdminWorkspace', 'AdminTableCard']) assert.match(page, new RegExp(`<${component}[ >]`));
    for (const token of ['inputClass', 'tableClass', 'tableHeadClass']) assert.match(page, new RegExp(`className=\\{${token}\\}`));
    assert.doesNotMatch(page, /\[&_button\]/);
    assert.doesNotMatch(page, /<AdminSidebar/);
  }
  assert.equal((shell.match(/<AdminSidebar /g) || []).length, 1);
  assert.doesNotMatch(shell, /\[&_button\]/);
  assert.ok(shell.indexOf('<AdminSidebar') < shell.indexOf('<main'));
  for (const style of ['max-w-7xl', 'min-w-0 flex-1', 'overflow-x-auto', 'rounded-2xl border border-slate-200 bg-white shadow-sm', 'focus-visible:outline-blue-600', 'disabled:opacity-60']) assert.ok(shell.includes(style), style);
  const sidebar = read('components/admin/admin-sidebar.js');
  assert.match(sidebar, /shrink-0 bg-slate-950 text-white lg:static lg:z-auto lg:block lg:min-h-screen lg:w-64/);
  assert.match(sidebar, /fixed inset-y-0 left-0 z-50 block w-72/);
  assert.match(sidebar, /: "hidden w-64"/);
});

test('bank responsive controls and full width answers retain bottom key/delete; modal does not resize toolbar', () => {
  assert.match(bank, /sm:grid-cols-2 xl:grid-cols-4/);
  assert.match(bank, /aria-label="Paging Bank Soal"/);
  assert.match(bank, /scope="col"/);
  assert.match(bank, /min-w-0 w-full/);
  assert.match(bank, /flex items-center justify-between gap-3/);
  assert.ok(bank.indexOf("'Text Jawaban'") < bank.indexOf('name="correct_answer"'));
  const modal = read('components/admin/question-bank-modal.js');
  assert.doesNotMatch(modal, /\[&_button\]:px|\[&_button\]:py/);
  assert.match(modal, /button:not\(\[class\]\)/);
  assert.match(modal, /bg-slate-950\/60/);
});

test('category layout stays horizontal, compact and accessible with guarded danger deletion', () => {
  const category = bank.slice(bank.indexOf("{form.question_type==='PGK_KATEGORI'?<>"), bank.indexOf('</>:<>{form.options.map'));
  assert.match(category, /Pilihan Kategori/);
  assert.match(category, /role="group" aria-labelledby="bank-category-choices"/);
  assert.match(category, /flex flex-nowrap items-end gap-2 overflow-x-auto/);
  assert.match(category, /labelClass} w-36/);
  assert.match(category, /<label className=\{`\$\{labelClass\} w-36`\}><span className="sr-only">Kategori \{i\+1\}<\/span><input/);
  assert.doesNotMatch(category, />Kategori \{i\+1\}<input/);
  assert.ok(category.indexOf('form.categories.map') < category.indexOf('+ Kategori'));
  assert.match(category, /border border-slate-300 rounded-lg p-3 space-y-3/);
  assert.match(category, /item_text:value}:x\)\),true\)/);
  assert.match(category, /flex flex-nowrap items-center justify-between gap-3/);
  assert.match(category, /Kunci kategori: /);
  assert.match(category, /!mt-0 min-w-0 !w-auto flex-1/);
  assert.match(category, /ml-auto shrink-0/);
  for (const key of ['categories', 'category_items']) {
    assert.ok(category.includes(`disabled={disabled || form.${key}.length>=4}`));
    assert.ok(category.includes(`change('${key}',form.${key}.filter((_,j)=>j!==i))`));
  }
  assert.equal((category.match(/border-rose-300 bg-white/g) || []).length, 2);
  assert.equal((category.match(/aria-label=\{`Hapus /g) || []).length, 2);
  assert.equal((category.match(/if\(window.confirm\(`/g) || []).length, 2);
  assert.match(bank, /<fieldset disabled=\{disabled\} className="space-y-3"/);
});

test('category delete handlers keep state on cancel and remove only selected row on confirm', () => {
  const handlers = [...bank.matchAll(/onClick=\{\(\)=>\{(if\(window.confirm\(`Hapus (?:kategori|pernyataan).*?)\}\}/g)];
  assert.equal(handlers.length, 2);
  for (const [, body] of handlers) {
    const form = {categories:['A','B','C'],category_items:[{item_text:'A'},{item_text:'B'},{item_text:'C'}]};
    const calls = [];
    const handler = new Function('window', 'change', 'form', 'i', body);
    handler({confirm:()=>false}, (...args)=>calls.push(args), form, 1);
    assert.deepEqual(calls, []);
    let confirmations = 0;
    handler({confirm:message=>{confirmations++; assert.match(message,/Hapus/); return true;}}, (...args)=>calls.push(args), form, 1);
    assert.equal(confirmations, 1);
    assert.equal(calls.length, 1);
    const [key, value] = calls[0];
    assert.deepEqual(value, [form[key][0], form[key][2]]);
    assert.equal(form[key].length, 3);
  }
});
