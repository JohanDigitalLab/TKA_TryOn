import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

// Perhitungan tidak membaca kunci, pembahasan, ataupun auditOpsi.
const hasil = [];
const range = (a,b) => Array.from({length:b-a+1},(_,i)=>a+i);
const uniq = a => [...new Set(a)];
const same = (a,b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
const fungsi = (pairs,domain) => same(uniq(pairs.map(p=>p[0])),domain) && domain.every(x=>uniq(pairs.filter(p=>p[0]===x).map(p=>p[1])).length===1);
const maps = (n,values) => n===0 ? [[]] : maps(n-1,values).flatMap(p=>values.map(v=>[...p,v]));
const inj = a => uniq(a).length===a.length;
const comp = a => a.map(v=>a[v-1]);
const affine = (xs,ys) => { const a=(ys[1]-ys[0])/(xs[1]-xs[0]); const b=ys[0]-a*xs[0]; return {a,b,ok:xs.every((x,i)=>Math.abs(a*x+b-ys[i])<1e-9)}; };
const add = (kode,truth,bukti) => { assert.equal(truth.length,4); assert(truth.every(t=>typeof t==='boolean')); assert(bukti.length>15); hasil.push({kode,truth,bukti}); };

{
 const d=[1,2,3]; const choices=[[[1,'a'],[2,'a'],[3,'b']],[[1,'a'],[1,'b'],[2,'a'],[3,'b']],[[1,'a'],[2,'b']],[[1,'a'],[3,'b']]];
 add(1521,choices.map(p=>fungsi(p,d)),`Jumlah keluaran per masukan: ${JSON.stringify(choices.map(p=>d.map(x=>p.filter(t=>t[0]===x).length)))}.`);
}
{
 const ys=uniq([-2,0,3].map(x=>x*x));
 add(1522,[[-2,0,3],[0,1,4,9],[0,4,9],[4,9]].map(a=>same(a,ys)),`Kuadrat domain menghasilkan ${ys}; 1 tidak mempunyai prapeta.`);
}
{ const y=3*(-2)-5; add(1523,[1,-11,-1,11].map(v=>v===y),`Perkalian 3 dengan -2 memberi -6; sesudah dikurangi 5: ${y}.`); }
{
 const p=[[3,10],[5,6],[2,5],[3,6]];
 add(1524,p.map(([x,y])=>[2,3,5].includes(x)&&[6,10].includes(y)&&y%x===0),`Sisa pembagian empat kandidat: ${p.map(([x,y])=>y%x)}; kandidat ketiga juga di luar kodomain.`);
}
{ const pairs=[[2,7],[4,7],[6,9]], domain=[...new Set(pairs.map(p=>p[0]))]; add(1525,[[2,4,6],[7,9],[2,4,6,7,9],[2,7]].map(a=>JSON.stringify(a)===JSON.stringify(domain)),`Domain komponen pertama: ${domain.join(',')}.`); }
{ const n=maps(2,[0,1,2]).length; assert.equal(n,9); add(1526,[6,8,9,3].map(v=>v===n),`Enumerasi semua daftar keluaran dua masukan menghasilkan ${n} fungsi.`); }
{
 const xs=[-3,-1,1,3], ys=xs.map(Math.abs);
 add(1527,[same(uniq(ys),[1,3]),Math.abs(-1)===Math.abs(1),xs.some(x=>uniq([Math.abs(x)]).length>1),ys.every(y=>y<0)],`Nilai mutlak berurutan ${ys}; masing-masing masukan dievaluasi tunggal.`);
}
{
 const xs=[0,1,2], ys=[4,7,10], fs=[x=>3*x+4,x=>4*x+3,x=>4+3*x,x=>3*(x+4)];
 add(1528,fs.map(f=>xs.every((x,i)=>f(x)===ys[i])),`Empat hasil tabel: ${JSON.stringify(fs.map(f=>xs.map(f)))}.`);
}
{
 const pairs=[['a',2],['b',2],['c',4]], cod=[1,2,3,4];
 add(1529,[same(pairs.map(p=>p[0]),['a','b','c']),same(cod,[2,4]),same(uniq(pairs.map(p=>p[1])),[2,4]),pairs.find(p=>p[0]==='b')[1]===4],`Tiga panah ${JSON.stringify(pairs)} dengan kodomain eksplisit ${cod}.`);
}
{ const g=x=>10-2*x; add(1530,[g(0)===10,g(3)===6,g(5)===0,g(-1)===8],`Keluaran untuk 0,3,5,-1: ${[0,3,5,-1].map(g)}.`); }
{
 const p=[[1,4],[2,5],[2,7],[3,7]], valid=p.map((_,i)=>fungsi(p.filter((_,j)=>i!==j),[1,2,3]));
 add(1531,[valid[0],valid[1],valid[3],valid.every(Boolean)],`Uji penghapusan baris 1 sampai 4: ${valid}. Konflik hanya masukan 2.`);
}
{
 const p=x=>2*x+1,q=x=>2*x+1+x*(x-1)*(x-2), xs=[0,1,2]; const fit=xs.every(x=>p(x)===q(x)),different=p(3)!==q(3);
 assert(fit&&different);
 add(1532,[fit&&!different,fit&&!different,fit&&different,!xs.every(x=>p(x)===[1,3,5][x])],`Dua model sama pada ${xs}, tetapi pada 3 bernilai ${p(3)} dan ${q(3)}. Ini menolak implikasi global meskipun beda sampel tetap.`);
}
{
 const cheap=range(1,6).filter(x=>8000+2000*x<2000+3500*x);
 add(1533,[[1,2,3],[4,5,6],[4],[5,6]].map(a=>same(a,cheap)),`Selisih tarif pada 1..6 adalah ${range(1,6).map(x=>6000-1500*x)}; negatif hanya pada ${cheap}.`);
}
{
 // Kuadrat monoton pada y>=0. Untuk y>0, x=0 tidak punya solusi.
 const preds=[y=>y>=0,y=>y!==0,()=>true,y=>y>0];
 const counts=preds.map(p=>[0,1,4].map(x=>uniq([Math.sqrt(x),-Math.sqrt(x)]).filter(p).length));
 assert.deepEqual(counts[0],[1,1,1]);
 add(1534,counts.map(c=>c.every(n=>n===1)),`Jumlah akar yang lolos untuk x=0,1,4: ${JSON.stringify(counts)}. Cabang nonnegatif tersedia tunggal secara umum.`);
}
{
 const xs=[1,3,5], ys=[5,9,14];
 const fixes=xs.map((x,i)=>{const kept=xs.map((_,j)=>j).filter(j=>j!==i);const j=kept[0],k=kept[1];return ys[j]+(x-xs[j])*(ys[k]-ys[j])/(xs[k]-xs[j]);});
 const possible=fixes.map((v,i)=>v!==ys[i]); assert(possible.every(Boolean));
 add(1535,[possible.filter(Boolean).length===1&&possible[2],possible.every(Boolean),possible.filter(Boolean).length===1&&possible[0],!possible.some(Boolean)],`Perbaikan tunggal yang mungkin pada x=1,3,5 berturut-turut ${fixes}. Tidak ada lokasi yang dipaksa unik.`);
}
{
 const allocations=maps(6,[0,1,2,3]); const valid=allocations.filter(a=>range(0,3).every(c=>a.filter(v=>v===c).length===1));
 const covered=allocations.find(a=>uniq(a).length===4);
 assert(covered&& !inj(covered));
 add(1536,[valid.length===allocations.length,valid.some(a=>uniq(a).length===1),valid.length===0,allocations.filter(a=>uniq(a).length===4).every(inj)],`Enumerasi ${allocations.length} penempatan memberi ${valid.length} pembalikan sah; contoh semua klub terisi ${covered} tetap bertabrakan.`);
}
{
 const p=x=>2*(x+3),q=x=>2*x+3; const diff=(2*3)-3;
 add(1537,[p(0)===q(0),p(-3)===q(-3),p(3)===q(3),diff===3],`Koefisien x kedua model sama 2; konstanta 6 dan 3 berselisih ${diff}.`);
}
{
 const outputs=range(1,20).map(n=>2*n+1), a=outputs.includes(24),b=outputs.includes(25);
 add(1538,[!a&&b&&outputs[11]===25,a&&b,a&&!b,!a&&!b],`Enumerasi hasil ${outputs}; 24 perlu prapeta ${(24-1)/2}, 25 perlu ${(25-1)/2}.`);
}
{
 const base=[-2,-1,0,1,2]; const subsets=maps(5,[false,true]).map(m=>base.filter((_,i)=>m[i])).filter(d=>d.includes(0)&&inj(d.map(x=>x*x)));
 const max=Math.max(...subsets.map(a=>a.length));
 const options=[[-2,-1,0,1],[-2,0,1],base,[0,2]];
 add(1539,options.map(d=>d.includes(0)&&d.length===max&&inj(d.map(x=>x*x))),`Enumerasi ${subsets.length} domain sah; ukuran maksimum ${max}. Kuadrat tiap opsi ${JSON.stringify(options.map(d=>d.map(x=>x*x)))}.`);
}
{
 // Bekerja dalam sepersepuluh rupiah agar tidak ada galat pecahan biner.
 const fc=-11*10000,gc=-10*10000; const corrections=[1000,-10000,-1000,0];
 add(1540,corrections.map(c=>gc+10*c===fc),`Konstanta F dan G dalam persepuluh rupiah ${fc},${gc}; koreksi rupiah ${(fc-gc)/10}. Koefisien harga sama.`);
}
{
 const valid=maps(3,[1,2,3]).filter(([a,b,c])=>a!==b&&b!==c&&uniq([a,b,c]).length===3);
 add(1541,[valid.every(([a,,c])=>a===c),valid.every(([a])=>a===1),valid.every(([,,c])=>c===3),valid.every(([a,,c])=>a!==c)],`Seluruh solusi kendala: ${JSON.stringify(valid)}; konsekuensi wajib diperiksa atas semua solusi.`);
}
{
 const p=[1,2,3].flatMap(x=>[2,3,4].filter(y=>x<y).map(y=>[x,y]));
 const witness=p.filter(([x])=>x===1).map(([,y])=>y);
 // Contoh fungsi banyak-ke-satu dari himpunan asal ke tujuan yang sama.
 const counter=[[1,4],[2,4],[3,4]];
 add(1542,[same(witness,[2,3,4]),!fungsi(counter,[1,2,3]),p.length===9,!fungsi([[1,2],[2,3],[3,4]],[1,2,3])],`Pasangan relasi ${JSON.stringify(p)}, total ${p.length}. Fungsi tandingan banyak-ke-satu ${JSON.stringify(counter)} tetap sah.`);
}
{
 const xs=[-1,0,1,2]; const delta=xs.map(x=>x*x-x);
 add(1543,delta.map(d=>d!==0),`Selisih q-p pada pilihan masukan adalah ${delta}; nol berarti eksperimen tidak membedakan.`);
}
{
 const options=[['c','a','b'],['a','a','c'],['a','c','b'],['b','a','b']];
 add(1544,options.map(a=>same(uniq(a),['a','b','c'])),`Hasil pengalihan tujuan: ${JSON.stringify(options)}; uji cakupan a,b,c pada setiap daftar.`);
}
{
 const fs=[()=>7,x=>x,x=>(x-2)*(x-5),x=>2*x+1],pairs=fs.map(f=>[f(2),f(5)]);
 add(1545,pairs.map(([a,b])=>a===b),`Semua rumus polinomial adalah fungsi real; pasangan hasil pada 2 dan 5: ${JSON.stringify(pairs)}.`);
}
{
 const outputs=range(0,4).map(n=>5000+2000*n);
 add(1546,[5000,10000,13000,15000].map(v=>!outputs.includes(v)),`Seluruh biaya sah ${outputs}; prapeta laporan ${[5000,10000,13000,15000].map(v=>(v-5000)/2000)}.`);
}
{
 const d=[-2,0,2], pre=y=>d.filter(x=>x*x===y); const restricted=d.filter(x=>x!==-2);
 add(1547,[pre(0).length===1,pre(4).length===1,inj(restricted.map(x=>x*x)),pre(4).length===1],`Prapeta 0=${pre(0)}, prapeta 4=${pre(4)}; setelah membuang -2 hasil ${restricted.map(x=>x*x)}. Menambah kodomain tidak mengubah prapeta.`);
}
{
 const p=x=>2*x+2,q=x=>2*x+2+(x-1)*(x-3), fit=f=>f(1)===4&&f(3)===8;
 const line=affine([1,3],[4,8]);
 add(1548,[fit(p),fit(q)&&q(2)===6,line.a*2+line.b===6,fit(q)],`Model p dan q cocok=${fit(p)},${fit(q)}; pada 2 hasilnya ${p(2)},${q(2)}; interpolasi affine memberi a=${line.a},b=${line.b}.`);
}
{
 const ns=range(1,10),ys=ns.map(n=>3*n-1);
 add(1549,[ys.includes(20)&&3*7-1===20,ys.includes(21),inj(ys),!ys.includes(32)&&Number.isInteger((32+1)/3)],`Seluruh nomor ${ys}; prapeta 20,21,32 adalah ${[20,21,32].map(y=>(y+1)/3)}. Selisih keluaran 3(n-m) nol hanya jika n=m.`);
}
{
 const a=[2,5],b=[2,10]; // pasangan koefisien dan konstanta hasil komposisi
 add(1550,[same(a,[2,5]),same(b,[2,10]),a[0]*5+a[1]===b[0]*5+b[1],a[0]===b[0]&&b[1]-5===a[1]],`Komposisi N∘M memiliki koefisien ${a}, M∘N ${b}; selisih konstanta ${b[1]-a[1]} tanpa selisih koefisien x.`);
}
{
 const xs=[0,1,2,3],ys=[1,3,6,7];
 const triples=range(0,3).map(skip=>{const keep=range(0,3).filter(i=>i!==skip);return {skip,...affine(keep.map(i=>xs[i]),keep.map(i=>ys[i]))};});
 const valid=triples.filter(t=>t.ok); assert.equal(valid.length,1);
 // Dua laporan pertama saja juga cocok dengan model dengan kesalahan pada salah satunya;
 // maka memilih dua baris tanpa sertifikasi bukan bukti diagnosis.
 const insufficient=affine([0,1],[1,3]).ok && affine([0,1],[1,4]).ok;
 const mean=(ys[3]-ys[0])/(xs[3]-xs[0]);
 const meanFitsEveryReport=xs.every((x,i)=>mean*x+ys[0]===ys[i]);
 add(1551,[!insufficient,valid[0].skip===2&&valid[0].a===2&&valid[0].b===1,meanFitsEveryReport,valid.length===0],`Uji semua tripel: ${JSON.stringify(triples)}. Hanya melewatkan indeks 2 memberi garis sah. Rata-rata selisih ${mean} tidak memuat semua laporan dan tidak mensertifikasi lokasi error tanpa pemeriksaan tambahan.`);
}
{
 const valid=maps(4,['a','b','c']).filter(a=>a[0]===a[1]&&uniq(a).length===3);
 add(1552,[27,18,3,6].map(n=>valid.length===n),`Enumerasi 3^4 daftar menghasilkan ${valid.length} solusi: ${JSON.stringify(valid)}.`);
}
{
 const solutions=[2,-2].map(a=>({a,b:3/(a+1)}));
 const valid=solutions.every(({a,b})=>a*a===4&&b*(a+1)===3);
 assert(valid); const positive=solutions.filter(s=>s.a>0),negative=solutions.filter(s=>s.a<0);
 add(1553,[solutions.length===2&&valid,negative.length===0,positive.length===0,!valid],`Pencocokan koefisien memberi a²=4 dan b(a+1)=3; solusi ${JSON.stringify(solutions)}. Akar kuadrat persamaan a²=4 hanya ±2.`);
}
{
 const permutations=maps(3,[1,3,5]).filter(inj); const lines=permutations.map(ys=>({ys,...affine([0,1,2],ys)})).filter(t=>t.ok);
 add(1554,[lines.length===1&&lines[0].a===2,lines.length===6,lines.length===2&&lines.some(t=>t.a===2&&t.b===1)&&lines.some(t=>t.a===-2&&t.b===5),lines.length===0],`Dari enam permutasi hanya ${JSON.stringify(lines)} yang bergradien tetap.`);
}
{
 const all=maps(4,[1,2,3,4]); const valid=all.filter(a=>a.every((y,i)=>i+1+y===5||i+1===y)&&inj(a));
 add(1555,[16,4,2,1].map(n=>n===valid.length),`Enumerasi semua ${all.length} fungsi, tersaring menjadi ${JSON.stringify(valid)}.`);
}
{
 const d=range(0,8),L=x=>-((x-4)**2)+9;
 const eligible=d.filter(x=>L(x)>=5); const subsets=maps(eligible.length,[false,true]).map(m=>eligible.filter((_,i)=>m[i])).filter(s=>inj(s.map(L)));
 const max=Math.max(...subsets.map(s=>s.length));
 add(1556,[5,2,4,3].map(n=>n===max),`Produksi layak ${eligible}, laba ${eligible.map(L)}; enumerasi semua subset injektif memberi maksimum ${max}.`);
}
{
 const lists=[[1,2,3],[2,3,1],[2,1,3],[3,3,1]], twice=lists.map(comp);
 add(1557,twice.map(a=>same(a,[1,2,3])&&a.every((v,i)=>v===i+1)),`Hasil komposisi masing-masing daftar: ${JSON.stringify(twice)}; harus tepat [1,2,3] berurutan.`);
}
{
 // Identitas faktor diuji melalui koefisien: (x-1)(x+1)=x²-1.
 const multiply=(a,b)=>{const c=Array(a.length+b.length-1).fill(0);a.forEach((u,i)=>b.forEach((v,j)=>c[i+j]+=u*v));return c;};
 const coefficients=multiply([-1,1],[1,1]); assert.deepEqual(coefficients,[-1,0,1]);
 const domainP=x=>x!==1,domainQ=()=>true;
 const identity=coefficients.every((v,i)=>v===[-1,0,1][i]);
 add(1558,[domainP(1)===domainQ(1),identity,identity&&1+1===2,domainP(1)&&0/(1-1)===0],`Perkalian koefisien faktor menghasilkan ${coefficients}; pencoretan sah untuk x≠1. Pada 1 domain P=${domainP(1)}, Q=${domainQ(1)}, nilai perluasan Q(1)=${1+1}.`);
}
{
 // Enumerasi seluruh fungsi pada lima anggota sebagai audit hingga, ditambah
 // pembuktian umum: f(u)=f(v) => f(f(u))=f(f(v)) => u=v;
 // y=f(f(y)) memberi prapeta; non-titik-tetap berpasangan (x,f(x)).
 const all=maps(5,[1,2,3,4,5]); const valid=all.filter(a=>comp(a).every((v,i)=>v===i+1));
 const onto=a=>same(uniq(a),[1,2,3,4,5]);
 add(1559,[valid.every(inj),valid.every(onto),valid.every(a=>a.every((v,i)=>v===i+1)),valid.every(a=>a.some((v,i)=>v===i+1))],`Dari ${all.length} fungsi lima anggota, ${valid.length} involusi. Semua satu-satu, mencakup tujuan, dan punya titik tetap; contoh bukan identitas ${JSON.stringify(valid.find(a=>a.some((v,i)=>v!==i+1)))}. Bukti umum melalui penerapan f lagi dan pasangan non-tetap.`);
}
{
 const d=range(0,5),E=x=>(2*x)%6,ys=d.map(E); const four=maps(6,[false,true]).map(m=>d.filter((_,i)=>m[i])).filter(s=>s.length===4);
 add(1560,[E(0)===E(3),inj(ys),inj([0,1,2].map(E)),four.every(s=>!inj(s.map(E)))],`Hasil enkripsi ${ys}; seluruh ${four.length} subset ukuran empat diuji dan semuanya bertabrakan. Perubahan kodomain tidak mengubah daftar keluaran.`);
}

assert.equal(hasil.length,40);
assert.deepEqual(hasil.map(r=>r.kode),range(1521,1560));
export default hasil;

// Pembandingan dilakukan SETELAH semua truth independen selesai dihitung.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
 const questions=JSON.parse(readFileSync(new URL('./batch03-fungsi.json',import.meta.url),'utf8'));
 const fields=['kode','topik','tema','difficulty','type','pertanyaan','opsi','kunci','pembahasan','auditOpsi','level','alasanHots','signature'];
 assert.equal(questions.length,40);
 const stats={}; const signatures=new Set();
 questions.forEach((q,i)=>{
  const r=hasil[i]; assert.equal(q.kode,r.kode);
  assert.deepEqual(Object.keys(q).sort(),[...fields].sort());
  assert.equal(q.topik,'Relasi dan fungsi'); assert.equal(q.tema,'Aljabar');
  for(const field of ['opsi','auditOpsi']) { assert.equal(q[field].length,4); assert(q[field].every(s=>typeof s==='string'&&s.length>0)); }
  assert(!signatures.has(q.signature)); signatures.add(q.signature);
  const expectedDifficulty=i<10?'Mudah':i<30?'Sedang':'Sulit';
  const local=i<10?i:i<30?i-10:i-30;
  const expectedType=expectedDifficulty==='Sedang'?(local<12?'PG':local<16?'PGK':'Kategori'):(local<6?'PG':local<8?'PGK':'Kategori');
  assert.equal(q.difficulty,expectedDifficulty); assert.equal(q.type,expectedType);
  if(i>=10) assert(['C4','C5'].includes(q.level));
  const calculated=q.type==='Kategori'?r.truth.map(t=>t?'Benar':'Salah'):r.truth.flatMap((t,j)=>t?['ABCD'[j]]:[]);
  if(q.type==='PG') assert.equal(calculated.length,1,`PG ${q.kode} harus tepat satu`);
  if(q.type==='PGK') assert(calculated.length>=2&&calculated.length<4);
  assert.deepEqual(q.kunci,calculated,`Kunci berbeda ${q.kode}: ${r.bukti}`);
  q.auditOpsi.forEach((s,j)=>assert(s.startsWith(r.truth[j]?'Benar:':'Salah:'),`Audit opsi ${q.kode}/${j}`));
  const k=`${q.difficulty}-${q.type}`; stats[k]=(stats[k]??0)+1;
 });
 console.log(JSON.stringify({status:'LULUS',soal:questions.length,opsiDiverifikasi:hasil.length*4,hots:questions.filter(q=>['C4','C5'].includes(q.level)).length,distribusi:stats},null,2));
}
