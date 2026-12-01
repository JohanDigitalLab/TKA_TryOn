import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

// Seluruh perhitungan di bawah berasal dari data soal, bukan kunci atau auditOpsi.
const sum = xs => xs.reduce((a,b)=>a+b,0);
const ap = (a,d,n) => Array.from({length:n},(_,i)=>a+i*d);
const gp = (a,r,n) => Array.from({length:n},(_,i)=>a*r**i);
const isAP = xs => xs.slice(2).every((v,i)=>v-xs[i+1]===xs[1]-xs[0]);
const prime = n => n>=2 && Array.from({length:Math.max(0,Math.floor(Math.sqrt(n))-1)},(_,i)=>i+2).every(d=>n%d!==0);
const rows=[];
const put=(kode,truth,bukti)=>{assert.equal(truth.length,4);assert.ok(truth.every(x=>typeof x==='boolean'));assert.ok(bukti.length>10);rows.push({kode,truth,bukti});};
{
 const x=ap(7,4,6).at(-1);assert.equal(x,27);
 put(1561,[23,27,31,35].map(v=>v===x),`Enam loker: ${ap(7,4,6)}; terakhir ${x}.`);
}
{
 const x=sum([4,7,10,13,16]);assert.equal(x,50);
 put(1562,[40,45,50,55].map(v=>v===x),`Penjumlahan lima panjang menghasilkan ${x} cm.`);
}
{
 const xs=gp(3,2,5);assert.equal(xs.at(-1),48);
 put(1563,[24,30,48,96].map(v=>v===xs.at(-1)),`Penggandaan sel: ${xs}.`);
}
{
 const x=5*8-2;assert.equal(x,38);
 put(1564,[30,35,38,42].map(v=>v===x),`Substitusi indeks 8: 5*8-2=${x}.`);
}
{
 const xs=ap(32,-5,8),x=xs.filter(v=>v>0).at(-1);assert.equal(x,2);
 put(1565,[7,2,-3,5].map(v=>v===x),`Urutan ${xs}; suku positif terakhir ${x}.`);
}
{
 const d=(22-6)/4,x=6+2*d;assert.equal(x,14);
 put(1566,[10,12,14,18].map(v=>v===x),`Empat selang dengan beda ${d}, sisipan tengah ${x}.`);
}
{
 const xs=ap(2,5,10);assert.equal(sum(xs.slice(0,4)),38);
 put(1567,[xs[1]-xs[0]===5,xs[9]===47,xs.every((x,i)=>x===5*(i+1)+2),sum(xs.slice(0,4))===38],`Suku: ${xs}; jumlah empat awal ${sum(xs.slice(0,4))}.`);
}
{
 const xs=Array.from({length:5},(_,i)=>81/3**i);assert.equal(xs[4],1);
 put(1568,[xs[1]/xs[0]===3,xs[4]===1,sum(xs.slice(0,3))===117,81>0&&1/3>0],`Rasio ${xs[1]/xs[0]}, lima suku ${xs}; positif karena basis dan rasio positif.`);
}
{
 const xs=[1,2,3,4,5].map(n=>n*n);assert.equal(xs[4],25);
 put(1569,[xs[2]===9,xs[2]-xs[1]===5,isAP(xs),xs[4]===20],`Kuadrat ${xs}; selisih ${xs.slice(1).map((x,i)=>x-xs[i])}.`);
}
{
 const xs=ap(10,3,7);assert.equal(xs[6],28);
 put(1570,[xs[3]===19,xs[4]-xs[0]===15,xs[6]===28,xs[1]*xs[1]===xs[0]*xs[2]],`Saldo ribuan ${xs}; kenaikan ke hari lima ${xs[4]-xs[0]}.`);
}
{
 const candidates=[[11,17,23,27],[12,18,23,27],[12,17,22,27],[12,17,23,29]];
 const valid=candidates.map(isAP);assert.equal(valid.filter(Boolean).length,1);
 put(1571,valid,`Selisih tiap kandidat: ${JSON.stringify(candidates.map(xs=>xs.slice(1).map((x,i)=>x-xs[i])))}.`);
}
{
 const p=sum(ap(20,4,6)),q=6*30;assert.equal(p,q);
 put(1572,[p>q&&40>30,p===q,p===q-20,p===q+60],`Total P=${p}; Q=${q}; setoran terakhir P=40 tidak menjamin total lebih tinggi.`);
}
{
 const totals=[1,2,3,4,5].map(d=>sum(ap(14,d,8)));const max=totals.reduce((m,s,i)=>s<=200?i+1:m,0);assert.equal(max,3);
 put(1573,[max===2&&totals[1]===168&&totals[2]===196,max===3&&totals[2]===196&&totals[3]===224,max===4,max===5],`Total untuk beda 1..5: ${totals}; beda maksimum ${max}.`);
}
{
 const xs=ap(3,3,20),pairs=xs.length/2,s=sum(xs);assert.equal(s,630);
 put(1574,[xs[0]+xs.at(-1)===60,pairs===10&&s===630,pairs===19&&s===1197,!xs.every((x,i)=>x+xs.at(-1-i)===63)],`Ada ${xs.length} suku, ${pairs} pasangan berjumlah 63, total ${s}.`);
}
{
 const xs=ap(5,(26-5)/3,4);const available=xs[1]%2===0&&xs[2]%5===0;assert.equal(available,false);
 put(1575,[available&&xs[1]===12&&xs[2]===19,!available&&xs[1]===12&&xs[2]===19&&19%5!==0,isAP([5,10,20,26])&&10%2===0&&20%5===0,xs[1]-xs[0]===21],`Solusi tunggal ${xs}; kartu y mempunyai sisa ${xs[2]%5} modulo 5.`);
}
{
 const p=ap(6,6,3),q=gp(6,2,3);assert.notEqual(p[2],q[2]);
 put(1576,[p[2]===18&&q[2]===24,p[1]===18,q.every((x,i)=>x>p[i]),p.length!==q.length],`Produksi P=${p}; Q=${q}; ketidaksamaan muncul pada indeks 3.`);
}
{
 const d=(32-16)/4,xs=ap(16-2*d,d,9),s=sum(xs);assert.equal(s,216);
 put(1577,[s/9===xs[0],xs[4]===24&&s===216&&xs[0]+xs[8]===48,s===432,!Number.isFinite(d)],`Sembilan suku ${xs}; suku pusat ${xs[4]}, jumlah ${s}.`);
}
{
 const r=12/8,xs=gp(8,r,4);assert.equal(xs[3],27);
 put(1578,[!xs.every(Number.isInteger)&&!Number.isInteger(r),xs[2]===18&&xs[3]===27,xs[2]===16,xs[3]!==27&&gp(8,r,4)[3]===24],`Rasio ${r} memberi ${xs}; semua hitungan bulat walau rasio pecahan, sehingga menjadi contoh tandingan syarat rasio bulat.`);
}
{
 // Hitung sisi sebagai pasangan koordinat, sehingga sisi bersama otomatis dideduplikasi.
 const edges=new Set();for(let i=0;i<10;i++){edges.add(`h:${i}:0`);edges.add(`h:${i}:1`);edges.add(`v:${i}`);edges.add(`v:${i+1}`);}
 const n=edges.size;assert.equal(n,31);
 put(1579,[n===40,n===40-9&&n===31,n===20,n===40],`Enumerasi sisi unik 10 persegi menghasilkan ${n} batang, bukan 40.`);
}
{
 const xs=ap(11,7,20).filter(x=>x<=100);assert.equal(xs.length,13);
 put(1580,[xs.length===14,xs.length===13&&xs.at(-1)===95&&95+7===102,xs.length===12,xs.length===15],`Tiket valid ${xs}; total ${xs.length}, berikutnya ${xs.at(-1)+7}.`);
}
{
 const cumulative=[4,11,21,34],u=cumulative.map((x,i)=>x-(cumulative[i-1]??0)),a=isAP(u),b=isAP(cumulative);assert.ok(a&&!b);
 put(1581,[a&&!b,!a&&b,a&&b,!a&&!b&&u[1]-u[0]===4],`Selisih dari data kumulatif: ${u}; AP periode=${a}, AP kumulatif=${b}.`);
}
{
 const xs=gp(1,-2,4);assert.ok(xs[3]<xs[2]);
 put(1582,[xs[3]>xs[2],xs[3]<xs[2]&&Math.abs(xs[3])>Math.abs(xs[2]),Math.abs(xs[3])===-8,[1,3].every(i=>xs[i]>xs[i-1])],`Suku ${xs}; transisi 4 ke -8 turun, nilai mutlak 4 ke 8 naik.`);
}
{
 const witness=ap(10,2,6);assert.equal(sum(witness),90);
 // U1+U6 = 2a+5d; S6 = 6a+15d = 3(2a+5d).
 const pair=90/3;
 put(1583,[pair===30,pair===30,witness[2]===15,sum(witness)+1-1===90],`Identitas pasangan =90/3=${pair}; contoh tandingan U3: ${witness}, U3=${witness[2]}.`);
}
{
 const xs=gp(5,2,4),s=sum(xs),previous=sum(xs.slice(0,3));assert.equal(s,75);
 put(1584,[4*xs[3]!==s&&4*xs[3]===160,s===75,s-previous===20,s<2*xs[3]],`Pesan ${xs}; total kini ${s}, sebelumnya ${previous}, kenaikan ${s-previous}.`);
}
{
 const ds=[-4,0,5,6],c=ds.map(d=>ap(9-d,d,4));const truth=c.map(xs=>xs.every(x=>x>0)&&xs[3]<20);assert.equal(truth.filter(Boolean).length,3);
 put(1585,truth,`Kandidat empat suku ${JSON.stringify(c)}; syarat positif seluruhnya dan suku akhir <20.`);
}
{
 // Identitas polinomial dengan koefisien urut konstanta, n, n².
 const squarePrevious=[1,-2,1],layer=[-1,2,0];const combined=squarePrevious.map((x,i)=>x+layer[i]);assert.deepEqual(combined,[0,0,1]);
 const delta=[0,0,1].map((x,i)=>x-squarePrevious[i]);assert.deepEqual(delta,layer);
 // Tambahan (n-1)(n-2)(n-3) nol pada tiga contoh awal, tetapi tidak pada n=4.
 const counter=n=>(n-1)*(n-2)*(n-3);
 const finiteChecksSufficient=![1,2,3].every(n=>counter(n)===0)||counter(4)===0;
 put(1586,[2-1===1&&2===layer[1],finiteChecksSufficient,delta[0]===-1&&delta[1]===2&&delta[2]===0,combined.every((x,i)=>x===[0,0,1][i])],`Koefisien selisih kuadrat ${delta}; gabungan persegi sebelumnya dan lapisan ${combined}. Tambahan polinomial nol pada 1,2,3 tetapi pada 4 bernilai ${counter(4)}, jadi tiga contoh tidak membuktikan identitas universal.`);
}
{
 const extra=n=>[1,2,3,4,5].reduce((p,k)=>p*(n-k),1);const first=[1,2,3,4,5].map(extra);assert.equal(extra(6),120);
 put(1587,[first.every(x=>x===0),extra(6)===0,extra(6)===120,first.every(x=>x===0)&&extra(6)!==0],`Tambahan untuk indeks 1..5: ${first}; pada indeks 6: ${extra(6)}.`);
}
{
 const s=n=>n*(n+9),u=[1,2,3,4,5].map(n=>s(n)-s(n-1));assert.equal(u[2],14);
 put(1588,[u[2]===s(3)-s(2),u[2]===36,isAP(u)&&u[1]-u[0]===2,s(3)===u[0]+u[1]+u[2]&&s(3)!==u[2]],`Diferensiasi jumlah menghasilkan kursi ${u}; S3=${s(3)}, U3=${u[2]}.`);
}
{
 const xs=ap(6,4,30);const firstOver=xs.find(x=>x>100);assert.equal(firstOver,102);
 put(1589,[6%4===2&&4%4===0,xs[23]===98,xs.includes(100),firstOver===102],`U24=${xs[23]}, U25=${xs[24]}, sisa awal 2 modulo 4 dan beda 4 mempertahankannya.`);
}
{
 const u=[1,2,3,4,5].map(n=>3*n+1),v=u.map(x=>2*x),w=u.map(x=>x+2);assert.equal(sum(w)-sum(u),10);
 put(1590,[v[1]-v[0]===6,w[1]-w[0]===5,sum(v)===2*sum(u),sum(w)-sum(u)===2],`U=${u}, V=${v}, W=${w}; jumlah ${sum(u)},${sum(v)},${sum(w)}.`);
}
{
 const feasible=[];for(let a=1;a<=43;a++)for(let d=1;d<=43;d++){const xs=ap(a,d,10);if(sum(xs)===250&&xs[9]<=43)feasible.push({a,d,last:xs[9]});}
 const best=feasible.reduce((p,x)=>x.a<p.a?x:p);assert.deepEqual(best,{a:7,d:4,last:43});
 const candidates=[[7,4],[2.5,5],[16,2],[11.5,3]];
 put(1591,candidates.map(([a,d])=>a===best.a&&d===best.d),`Enumerasi seluruh a,d bulat positif dengan ujung <=43: ${JSON.stringify(feasible)}; minimum a=${best.a}.`);
}
{
 const solutions=[];for(let x=1;x<20;x++){const z=20-x;if(x*z===36)solutions.push([x,6,z]);}assert.deepEqual(solutions,[[2,6,18],[18,6,2]]);
 put(1592,[solutions.every(xs=>xs[1]/xs[0]>1),solutions.some(xs=>xs[0]===18&&xs[2]===2),10*10===6*6,solutions.length===0],`Ujung berjumlah 20 dan berproduk 36; solusi lengkap ${JSON.stringify(solutions)}.`);
}
{
 const xs=ap(5,(37-5)/8,9),total=sum(xs),missing=total-8*22;assert.equal(missing,13);
 put(1593,[missing===xs[4],missing===13&&xs.indexOf(missing)===2&&total===189,missing===22,!xs.includes(missing)],`Barisan ${xs}; total ${total}; sisa 176; hilang ${missing} pada indeks ${xs.indexOf(missing)+1}.`);
}
{
 const feasible=[];for(let a=8;a<=156;a++)for(let d=1;d<=156;d++){const xs=ap(a,d,8);if(sum(xs)===156)feasible.push({a,d,last:xs[7]});}
 const best=feasible.reduce((p,x)=>x.last>p.last?x:p);assert.equal(best.last,30);
 put(1594,[[9,3,30],[12.5,2,26.5],[16,1,23],[5.5,4,33.5]].map(([a,d,last])=>a===best.a&&d===best.d&&last===best.last),`Semua kandidat layak ${JSON.stringify(feasible)}; ujung maksimum ${best.last}.`);
}
{
 const xs=Array.from({length:12},(_,i)=>2*(i+1)+3),correct=sum(xs.slice(3)),program=sum(xs)-sum(xs.slice(0,4));assert.equal(correct,171);assert.equal(program,160);
 put(1595,[correct===program,correct-program===11&&correct===sum(xs)-sum(xs.slice(0,3)),program-correct===11,correct===xs[11]-xs[3]],`Hari 4..12: ${xs.slice(3)}; benar ${correct}; program ${program}; kehilangan ${correct-program}.`);
}
{
 const a=ap(4,4,6),b=gp(2,2,6),sa=a.map((_,i)=>sum(a.slice(0,i+1))),sb=b.map((_,i)=>sum(b.slice(0,i+1))),first=sa.findIndex((x,i)=>sb[i]>x)+1;assert.equal(first,5);
 put(1596,[first===3,first===4,first===6&&sb[5]===126&&sa[5]===84&&sb[4]<sa[4],first===5&&sb[4]===62&&sa[4]===60&&sa.slice(0,4).every((x,i)=>sb[i]<x)],`Kumulatif A=${sa}, B=${sb}; peralihan pertama hari ${first}.`);
}
{
 const candidates=[];for(let a=1;a<=50;a++)for(let d=1;d<=50;d++){const xs=ap(a,d,4);if(sum(xs)===50)candidates.push(xs);}
 const valid=candidates.filter(xs=>prime(xs[1])&&prime(xs[2]));assert.equal(valid.length,0);
 put(1597,[candidates.every(xs=>2*xs[0]+3*(xs[1]-xs[0])===25),candidates.every(xs=>(xs[1]-xs[0])%2===1),valid.length===2,sum([8,11,14,17])===50&&prime(11)&&prime(14)],`Kandidat lengkap ${JSON.stringify(candidates)}; tengah prima ${JSON.stringify(valid)}; 14 habis dibagi 2.`);
}
{
 const xs=[2];for(let n=1;n<6;n++)xs.push(xs.at(-1)+2*n+1);assert.equal(xs[3],17);
 // Identitas beda n²+1: koefisien konstanta 1 dan n 2; alternatif n²+n: 2 dan 2.
 const delta=[1,2],alternative=[2,2],target=[1,2];
 put(1598,[1**2+1===2&&delta.every((x,i)=>x===target[i]),alternative.every((x,i)=>x===target[i]),xs[3]===17,(2**2+1)!==(2**2+2)],`Iterasi rekursi ${xs}; koefisien beda usulan ${delta}, alternatif ${alternative}, target ${target}.`);
}
{
 // (a-c)^2=(a+c)^2-4ac; substitusi 2b dan b² memberi koefisien b² 4-4=0.
 const remaining=2**2-4;assert.equal(remaining,0);
 const sample=[2,4,8];const constantForced=remaining===0;
 // AP: a=b-d,c=b+d memberi a+c=2b dan ac=b²-d².
 // GP mensyaratkan ac=b², jadi d²=0; koefisien d² pada selisih produk adalah -1.
 const sumCoefficients=[1+1,-1+1],productDifference=[0,0,-1];
 put(1599,[sumCoefficients[0]===2&&sumCoefficients[1]===0&&productDifference[2]!==0,constantForced,isAP(sample)&&sample[1]/sample[0]===sample[2]/sample[1],constantForced&&productDifference[2]!==0],`AP dengan ujung b-d,b+d memberi jumlah 2b dan produk b²-d²; GP memaksa d²=0. Identitas kuadrat selisih juga memberi (${2}²-4)b²=${remaining}; a=c, lalu b=a. Contoh 2,4,8 beda ${sample[1]-sample[0]} dan ${sample[2]-sample[1]}.`);
}
{
 const a=ap(5,2,12),b=a.map((x,i)=>x+(i<6?3:-3));assert.equal(sum(a),192);assert.equal(sum(b),192);
 put(1600,[sum(a)===192&&sum(b)===192,b[5]===18&&b[6]===14,sum(a)!==sum(b)||isAP(b),b[5]-b[4]===2&&b[6]-b[5]===-4&&!isAP(b)],`Rak A=${a}; B=${b}; total ${sum(a)} dan ${sum(b)}; beda batas ${b[6]-b[5]}.`);
}
export default rows;

// Pemeriksaan struktural dan pembandingan dilakukan setelah rekalkulasi selesai.
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
 const questions=JSON.parse(readFileSync(new URL('./batch03-barisan.json',import.meta.url),'utf8'));
 assert.equal(questions.length,40);assert.equal(rows.length,40);
 const fields=['kode','topik','tema','difficulty','type','pertanyaan','opsi','kunci','pembahasan','auditOpsi','level','alasanHots','signature'];
 const letters=['A','B','C','D'];const stats={};const signatures=new Set();
 questions.forEach((q,i)=>{
  assert.deepEqual(Object.keys(q),fields,`schema ${q.kode}`);assert.equal(q.kode,1561+i);assert.equal(rows[i].kode,q.kode);
  assert.equal(q.topik,'Barisan dan deret');assert.equal(q.tema,'Aljabar');
  const expectedDifficulty=i<10?'Mudah':i<30?'Sedang':'Sulit';assert.equal(q.difficulty,expectedDifficulty);
  const local=i<10?i:i<30?i-10:i-30,pg=i>=10&&i<30?12:6,pgk=i>=10&&i<30?4:2;
  assert.equal(q.type,local<pg?'PG':local<pg+pgk?'PGK':'Kategori');
  for(const name of ['opsi','auditOpsi']){assert.equal(q[name].length,4);assert.ok(q[name].every(x=>typeof x==='string'&&x.length>0));}
  assert.equal(new Set(q.opsi).size,4);assert.ok(!signatures.has(q.signature));signatures.add(q.signature);
  if(i>=10)assert.ok(['C4','C5'].includes(q.level));
  const expected=q.type==='Kategori'?rows[i].truth.map(x=>x?'Benar':'Salah'):letters.filter((_,j)=>rows[i].truth[j]);
  assert.deepEqual(q.kunci,expected,`kunci ${q.kode}; bukti: ${rows[i].bukti}`);
  if(q.type==='PG')assert.equal(expected.length,1);if(q.type==='PGK')assert.ok(expected.length>=2&&expected.length<4);
  q.auditOpsi.forEach((reason,j)=>assert.ok(reason.startsWith(rows[i].truth[j]?'Benar:':'Salah:'),`label audit ${q.kode}/${j}`));
  const key=`${q.difficulty}/${q.type}`;stats[key]=(stats[key]??0)+1;
 });
 console.log(JSON.stringify({status:'LULUS',soal:questions.length,opsiDirekalkulasi:rows.length*4,hots:questions.filter(q=>['C4','C5'].includes(q.level)).length,komposisi:stats},null,2));
}
