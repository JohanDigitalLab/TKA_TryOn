import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source=readFileSync(new URL('../src/app/admin/bank/questions/page.js',import.meta.url),'utf8');
const navigate=source.slice(source.indexOf('  async function navigate('),source.indexOf('  function open('));
const run=source.slice(source.indexOf('  async function run('),source.indexOf('  function confirmLeave('));
function harness({offset=25,index=7,total=63,dirty=false,cancel=false,failure=false,empty=false}={}) {
 const all=Array.from({length:Math.min(total,500)},(_,id)=>({id}));
 const state={offset,index,total,rows:all.slice(offset,offset+25),form:all[offset+index],active:{search:'aktif',filters:{topic:'aktif'}},filters:{topic:'belum dicari'},BANK_PAGE_SIZE:25,lock:{current:false},uploadLock:{current:{}},calls:[],confirmations:0,opens:0};
 state.confirmLeave=()=>{if(dirty) state.confirmations++;return !dirty||!cancel;};
  state.toast={success:text=>{state.message=text;},error:text=>{state.message=text;},warning:text=>{state.message=text;}};
 state.api=async payload=>{state.calls.push(payload);if(failure)throw Error('load gagal');return {rows:empty?[]:all.slice(payload.offset,payload.offset+25),total,capped:total>500};};
 state.open=q=>{assert.ok(q);state.form=q;state.opens++;};
 for(const key of ['Rows','Total','Capped','Offset','Busy','Message']) state[`set${key}`]=value=>{state[key.toLowerCase()]=value;};
 vm.createContext(state);vm.runInContext(`${run}\n${navigate}\nthis.go=direction=>run(()=>navigate(direction));`,state);
 return state;
}
test('handler nyata first/last memakai active filter, posisi global dan last partial page',async()=>{
 for(const [direction,target,start] of [['first',0,0],['last',62,50],[-1,31,25],[1,33,25]]) {
  const s=harness({dirty:true});await s.go(direction);
  assert.equal(s.form.id,target);assert.equal(s.offset,start);assert.equal(s.confirmations,1);assert.equal(s.opens,1);
  if(s.calls.length) {assert.equal(s.calls[0].search,'aktif');assert.equal(s.calls[0].filters.topic,'aktif');assert.equal(s.calls[0].offset,start);}
 }
 assert.match(source,/# \{index<0\?0:offset\+index\+1\} \/ \{Math.min\(total,500\)\}/);
});
test('handler lintas batas 25/page dua arah dan total cap500',async()=>{
 for(const [offset,index,direction,target] of [[0,24,1,25],[25,0,-1,24],[50,12,'first',0],[0,0,'last',499]]) {
  const s=harness({offset,index,total:direction==='last'?700:63});await s.go(direction);assert.equal(s.form.id,target);assert.equal(s.offset,Math.floor(target/25)*25);assert.equal(s.confirmations,0);
 }
});
test('boundary/current tidak meminta konfirmasi atau mengubah hasil',async()=>{
 for(const [offset,index,direction] of [[0,0,'first'],[0,0,-1],[50,12,'last'],[50,12,1]]) {
  const s=harness({offset,index,dirty:true});const before=s.form;await s.go(direction);assert.equal(s.form,before);assert.equal(s.calls.length,0);assert.equal(s.confirmations,0);
 }
 assert.equal((source.match(/disabled=\{disabled \|\| index<0 \|\| offset\+index/g)||[]).length,4);
});
test('cancel, load error dan hasil kosong mempertahankan form dan hasil pencarian',async()=>{
 for(const options of [{dirty:true,cancel:true},{failure:true,dirty:true},{empty:true}]) {
  const s=harness(options);const before={rows:s.rows,form:s.form,offset:s.offset,total:s.total};await s.go('last');
  for(const key of Object.keys(before))assert.equal(s[key],before[key]);assert.equal(s.opens,0);assert.equal(s.confirmations,options.dirty?1:0);
  if(options.failure||options.empty)assert.ok(s.message);assert.equal(s.busy,false);assert.equal(s.lock.current,false);
 }
});
test('run synchronous lock memblokir busy/upload dan klik ganda',async()=>{
 for(const kind of ['busy','upload']) {const s=harness();if(kind==='busy')s.lock.current=true;else s.uploadLock.current.editor=true;await s.go('last');assert.equal(s.calls.length,0);assert.equal(s.opens,0);}
 const s=harness();await Promise.all([s.go('last'),s.go('first')]);assert.equal(s.calls.length,1);assert.equal(s.opens,1);
});
test('Review dan Arsipkan memiliki ukuran tombol identik',()=>{
 const review=source.slice(source.indexOf('className={`rounded-lg border border-slate-300 bg-white px-3 py-1.5'),source.indexOf('}>Review</button>'));
 assert.match(review,/px-3 py-1.5 text-xs font-bold/);
 assert.match(source,/border-rose-300 bg-white px-3 py-1.5 text-xs font-bold/);
});
