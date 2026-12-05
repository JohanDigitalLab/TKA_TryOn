import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {normalizeBankSearch,BANK_STATUSES,FILTER_FIELDS} from '../src/lib/admin/question-bank.mjs';

test('normalisasi filter, alias, whitespace dan status non-arsip',()=>{
 const input={action:'search',search:'  pecahan  ',filters:{grade:6,question_type:' PG_KOMPLEKS ',question_status:' PUBLISHED ',difficulty:'SUSAH',unknown:'ignored'}};
 const out=normalizeBankSearch(input);
 assert.deepEqual(out.filters,{grade:'6',difficulty:'SULIT',question_type:'PGK_MA',question_status:'PUBLISHED'});
 assert.equal(out.search,'pecahan');assert.equal(input.filters.question_type,' PG_KOMPLEKS ');
 assert.deepEqual(normalizeBankSearch({filters:{question_type:' ',question_status:''}}).filters,{});
 for(const status of BANK_STATUSES) assert.equal(normalizeBankSearch({filters:{question_status:status}}).filters.question_status,status);
 for(const status of ['ARCHIVED','SUPERSEDED','INVALID']) assert.throws(()=>normalizeBankSearch({filters:{question_status:status}}),/Status/);
 for(const filters of [[],{question_type:[]},{question_status:{}},{question_type:'INVALID'}]) assert.throws(()=>normalizeBankSearch({filters}));
 assert.ok(!FILTER_FIELDS.includes('question_type'));assert.ok(!FILTER_FIELDS.includes('question_status'));
});

test('UI filter-only controls, full-row search dan override margin lokal bank',()=>{
 const page=readFileSync(new URL('../src/app/admin/bank/questions/page.js',import.meta.url),'utf8');
 assert.match(page,/contentClassName="!mx-0 !max-w-none"/);
 assert.ok(page.includes('labelClass} col-span-full`}>Pencarian Bebas'));
 const [filter,review]=page.split('{form && <QuestionBankModal');
 assert.match(filter,/Semua Jenis Soal/);assert.match(filter,/Semua Status/);
 assert.match(filter,/BANK_STATUS_LABELS\[value\]/);
 assert.match(filter,/question_type:e.target.value/);assert.match(filter,/question_status:e.target.value/);
 assert.doesNotMatch(review,/Semua Jenis Soal|Semua Status/);
 assert.match(review,/FILTER_FIELDS.map\(key=>select\(key,form,setForm,true\)\)/);
 assert.match(page,/await load\(\{search,filters\}\)/);
});
