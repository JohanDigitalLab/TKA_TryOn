import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('metadata aktual dan legacy memakai referensi yang sama, bukan tebakan',()=>{
 assert.deepEqual(normalizeBankMetadata(metadata).grades,metadata.grades);
 const legacy={...metadata,education_levels:[{id:'sd',name:'SD',grade:6}],subjects:[{education_level_id:'sd',subject_code:'M',name:'Matematika'}],subject_themes:[{subject:'M',theme:'Bilangan'}]};
 delete legacy.grades;
 const normalized=normalizeBankMetadata(legacy);
 assert.deepEqual(normalized.grades,metadata.grades);
 assert.equal(normalized.subjects[0].subject_name,'Matematika');
 assert.deepEqual(cascadeOptions(normalized,{education_level_id:'sd',grade:6,subject_code:'M'},'theme'),[{value:'Bilangan',label:'Bilangan'}]);
 assert.throws(()=>normalizeBankMetadata({...legacy,subject_themes:undefined}),/legacy/);
 assert.throws(()=>normalizeBankMetadata({...metadata,pagination:{topics:{total:700}}}),/terpotong/);
 assert.match(cascadeHint(metadata,{},'grade'),/jenjang/);
 assert.match(cascadeHint(metadata,{education_level_id:'missing'},'grade'),/Referensi/);
});
test('dirty snapshot pristine, change, revert dan baseline navigasi',()=>{
 const form={education_level_id:'sd',grade:6,question_type:'PG_TUNGGAL',question_text:'Soal',options:[{option_text:'A',is_correct:true}],stimulus:{enabled:false}};
 const canonical=value=>value.trim().replace(/&/g,'&');
 const baseline=bankFormSnapshot(form,canonical);
 assert.equal(bankFormSnapshot({...form,grade:'6',id:'server',question_text:' Soal '},canonical),baseline);
 assert.notEqual(bankFormSnapshot({...form,question_text:'Berubah'},canonical),baseline);
 assert.notEqual(bankFormSnapshot({...form,options:[{option_text:'A',is_correct:false}]},canonical),baseline);
 assert.equal(bankFormSnapshot({...form},canonical),baseline);
 const next={...form,question_text:'Berikutnya'};
 const nextBaseline=bankFormSnapshot(next,canonical);
 assert.equal(bankFormSnapshot(next,canonical),nextBaseline);
 assert.notEqual(nextBaseline,baseline);
 assert.equal(bankFormSnapshot({...form,question_text:'A & B'},canonical),bankFormSnapshot({...form,question_text:'A & B'},canonical));
});
import {EMPTY_METADATA, changeCascade, cascadeOptions, loadBankMetadata, normalizeBankMetadata, bankFormSnapshot, cascadeHint, bankModalKeys} from '../src/lib/admin/question-bank-ui.mjs';
const metadata={...EMPTY_METADATA,education_levels:[{id:'sd',name:'SD'}],grades:[{education_level_id:'sd',grade:6}],subjects:[{education_level_id:'sd',subject_code:'M',subject_name:'Matematika'}],subject_themes:[{subject_code:'M',theme:'Bilangan'}],topics:[{subject_code:'M',theme:'Bilangan',topic:'Pecahan'},{subject_code:'X',theme:'Bilangan',topic:'Asing'}]};
test('cascade referensial, reset descendants tanpa mutasi filter/review lain',()=>{
 const initial={education_level_id:'sd',grade:6,subject_code:'M',theme:'Bilangan',topic:'Pecahan',difficulty:'MUDAH'};
 for(const key of ['education_level_id','grade','subject_code','theme']) {
  const next=changeCascade(initial,key,'',metadata);
  const order=['education_level_id','grade','subject_code','theme','topic'];
  for(const child of order.slice(order.indexOf(key)+1)) assert.equal(next[child],'');
  assert.equal(initial.topic,'Pecahan'); assert.equal(next.difficulty,'MUDAH');
 }
 const selected=changeCascade(initial,'subject_code','M',metadata);
 assert.equal(selected.subject_name,'Matematika');
 assert.equal(selected.subject_code,'M');
 assert.deepEqual(cascadeOptions(metadata,initial,'subject_code'),[{value:'M',label:'Matematika'}]);
 assert.deepEqual(cascadeOptions(metadata,initial,'topic'),[{value:'Pecahan',label:'Pecahan'}]);
 assert.equal(cascadeOptions(metadata,{education_level_id:'sd'},'subject_code').length,0);
 assert.deepEqual(cascadeOptions(metadata,initial,'difficulty').map(x=>x.value),['MUDAH','SEDANG','SULIT']);
});
test('metadata tanpa limit tidak memotong referensi melebihi 500',async()=>{
 const topics=Array.from({length:703},(_,i)=>({topic:String(i)}));
 const result=await loadBankMetadata(async payload=>{assert.deepEqual(payload,{action:'metadata'});return {...metadata,topics};});
 assert.equal(result.topics.length,703);
});
test('modal Tab, Shift Tab, Escape dan portal editor fullscreen',()=>{
 const calls=[]; const first={getClientRects:()=>[1],focus:()=>calls.push('first')}; const last={getClientRects:()=>[1],focus:()=>calls.push('last')};
 const panel={contains:node=>node===first||node===last,querySelectorAll:()=>[first,last],focus:()=>calls.push('panel')};
 const document={activeElement:last,querySelectorAll:()=>[panel]};
 const event=(key,shiftKey=false)=>({key,shiftKey,preventDefault:()=>calls.push('prevent'),stopPropagation:()=>calls.push('stop')});
 bankModalKeys(event('Tab'),panel,()=>calls.push('close'),document);assert.deepEqual(calls,['prevent','first']);calls.length=0;
 document.activeElement=first; bankModalKeys(event('Tab',true),panel,()=>{},document);assert.deepEqual(calls,['prevent','last']);calls.length=0;
 bankModalKeys(event('Escape'),panel,()=>calls.push('close'),document);assert.deepEqual(calls,['prevent','stop','close']);calls.length=0;
 document.querySelectorAll=()=>[panel,{}];
 bankModalKeys(event('Escape'),panel,()=>calls.push('close'),document);bankModalKeys(event('Tab'),panel,()=>{},document);assert.deepEqual(calls,[]);
});
test('kontrak UI: satu sidebar, modal lifecycle, urutan editor, guards synchronous dan archive',()=>{
 const page=readFileSync(new URL('../src/app/admin/bank/questions/page.js',import.meta.url),'utf8');
 const modal=readFileSync(new URL('../src/components/admin/question-bank-modal.js',import.meta.url),'utf8');
 const workspace=readFileSync(new URL('../src/components/admin/admin-workspace.js',import.meta.url),'utf8');
 assert.equal((page.match(/<AdminWorkspace /g)||[]).length,1);
 assert.equal((workspace.match(/<AdminSidebar /g)||[]).length,1);
 const layout=readFileSync(new URL('../src/app/admin/layout.js',import.meta.url),'utf8');
 assert.doesNotMatch(layout,/AdminSidebar/);
 assert.match(page,/ADMINISTRATION \/ KONTEN AKADEMIK \/ BANK SOAL/);
 assert.match(page,/subject_code:'Mata pelajaran'/);
 assert.doesNotMatch(page,/field\('subject_name'|readOnly|Kode mapel/);
 assert.match(page,/FILTER_FIELDS.map\(key=>select\(key,form,setForm,true\)\)/);
 assert.match(page,/<QuestionBankModal/);assert.match(page,/uploadLock.current=\{/);assert.match(page,/Object.values\(uploadLock.current\).some\(Boolean\)/);
 assert.ok(page.indexOf("editor('question_text'")<page.indexOf('<legend>Jenis soal'));
 assert.ok(page.indexOf("editor('explanation'")>page.indexOf('+ Jawaban'));
 assert.match(page,/editor\(`option-\$\{i\}`/);assert.match(page,/Petunjuk/);assert.match(page,/dibatasi 500/);
 assert.match(page,/window.confirm\(`Arsipkan/);assert.match(page,/reason.trim\(\).length<5/);
 for(const marker of ['previous.focus()',"document.body.style.overflow = overflow",'removeEventListener',"document.body.style.overflow = 'hidden'"]) assert.ok(modal.includes(marker),marker);
});
