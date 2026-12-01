import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

// Perhitungan di bawah tidak membaca kunci, pembahasan, atau auditOpsi.
const eq = (a, b) => Math.abs(a - b) < 1e-9;
const det = (a, b, c, d) => a * d - b * c;
function solve(a, b, c, d, e, f) {
  const D = det(a, b, d, e);
  assert.ok(!eq(D, 0), 'Penyelesaian unik membutuhkan determinan bukan nol');
  const x = (c * e - b * f) / D;
  const y = (a * f - c * d) / D;
  assert.ok(eq(a * x + b * y, c) && eq(d * x + e * y, f));
  return [x, y];
}
const same = (p, q) => p.length === q.length && p.every((v, i) => eq(v, q[i]));
const fits = (p, rows) => rows.every(([a, b, c]) => eq(a * p[0] + b * p[1], c));
const positive = p => p.every(v => v > 0);
const whole = p => p.every(v => v >= 0 && Number.isInteger(v));
const record = (kode, truth, bukti) => {
  assert.equal(truth.length, 4);
  assert.ok(truth.every(v => typeof v === 'boolean'));
  assert.ok(bukti.length > 20);
  return { kode, truth, bukti };
};

const hasil = [
  (() => {
    const rows = [[1,1,9],[1,-1,3]];
    const p = solve(...rows[0], ...rows[1]);
    return record(1481, [[3,6],[6,3],[5,4],[9,3]].map(v => fits(v, rows)), `Solusi via determinan: ${p}; uji kedua persamaan untuk setiap pasangan.`);
  })(),
  (() => {
    const [b,p] = solve(2,1,11000,1,1,7000);
    return record(1482, [2000,4000,5000,3000].map(v => eq(v,p)), `Buku=${b}; pena=${p}; substitusi dua transaksi lolos.`);
  })(),
  (() => {
    const [x,y] = solve(-2,1,0,1,1,15);
    return record(1483, [5,10,3,7.5].map(v => eq(v,x)), `Dari y−2x=0 dan x+y=15: x=${x}, y=${y}.`);
  })(),
  (() => {
    const models = [[[1,1,34],[1,-1,5]],[[1,1,17],[-1,1,5]],[[1,1,17],[1,-1,5]],[[2,1,34],[1,-5,0]]];
    const pairs = models.map(r => solve(...r[0], ...r[1]));
    return record(1484, pairs.map(([p,l]) => eq(2*(p+l),34) && eq(p-l,5)), `Solusi model A–D: ${JSON.stringify(pairs)}; cek kembali keliling 34 dan selisih 5.`);
  })(),
  (() => {
    const rows = [[1,2,8],[1,0,2]];
    const p = solve(...rows[0],...rows[1]);
    return record(1485, [[2,4],[3,2],[2,6],[2,3]].map(v=>fits(v,rows)), `Titik potong=${p}; keempat titik diuji pada kedua garis.`);
  })(),
  (() => {
    const [k,a] = solve(1,1,26,1,-1,4);
    return record(1486, [15,11,13,9].map(v=>eq(v,a)), `Umur kakak=${k}, adik=${a}; jumlah dan selisih terverifikasi.`);
  })(),
  (() => {
    const [x,y] = solve(2,1,13,1,-1,2);
    return record(1487, [eq(x,5),eq(y,2),eq(x+y,8),eq(2*x-y,7)], `x=${x}, y=${y}; ekspresi [x,y,x+y,2x−y]=${[x,y,x+y,2*x-y]}.`);
  })(),
  (() => {
    const points = [[1,5],[2,3],[0,6],[6,6]];
    return record(1488, points.map(v=>fits(v,[[1,1,6],[2,2,12]])), `Jumlah koordinat kandidat=${points.map(([x,y])=>x+y)}; kedua ruas kiri berbanding dua.`);
  })(),
  (() => {
    const rows = [[1,1,7],[1,-1,1]], [x,y]=solve(...rows[0],...rows[1]);
    const sum = rows[0].map((v,i)=>v+rows[1][i]);
    return record(1489,[fits([4,3],rows),eq(y,4),same(sum,[2,0,8]),fits([7,0],rows)],`Solusi=${[x,y]}; baris jumlah=${sum}; kandidat (7,0) berselisih 7.`);
  })(),
  (() => {
    const [r,s]=solve(1,1,12,2,1,19);
    return record(1490,[eq(r,7),eq(s,5),eq(2*s,14),r<s],`Roti=${r} ribu, susu=${s} ribu; dua susu=${2*s}; banding harga ${r}<${s}.`);
  })(),
  (() => {
    const row=[2-2,3-(-1),18-2], [x,y]=solve(2,3,18,2,-1,2);
    return record(1491,[eq(row[1],2),eq(row[2],20),eq(row[1],4)&&eq(y,4),!eq(row[0],0)],`Pengurangan baris=${row}; solusi terverifikasi (${x},${y}); koefisien x menjadi nol.`);
  })(),
  (() => {
    const extra=[[9,6,63],[1,1,8],[6,4,42],[3,2,21]];
    const ds=extra.map(([a,b])=>det(3,2,a,b));
    assert.ok(same(solve(3,2,21,1,1,8),[5,3]));
    return record(1492,ds.map(d=>!eq(d,0)),`Determinan tambahan A–D=${ds}; hanya data independen memberi pasangan unik (5,3).`);
  })(),
  (() => {
    const [s,b]=solve(1,1,17,2,3,43);
    const odds=Array.from({length:18},(_,i)=>2*(17-i)+3*i).some(n=>n%2===1);
    return record(1493,[eq(43-2*17,9)&&eq(b,9),!odds,b>s&&eq(b,10),eq(det(1,1,2,3),0)],`Sepeda=${s}, becak=${b}; klaim 10 becak memberi roda ${2*7+3*10}; roda ganjil memang mungkin.`);
  })(),
  (() => {
    const residual=60-2*31;
    const consistent=eq(residual,0);
    return record(1494,[consistent&&fits([1,29/3],[[2,3,31],[4,6,60]]),consistent,consistent&&!consistent,!consistent],`Ruas koefisien kedua dua kali pertama; residu total=${residual} ribu, sehingga tidak ada solusi bahkan di domain real.`);
  })(),
  (() => {
    const a=[2,1],b=[1,2],target=[3,3];
    const combos=[a.map((v,i)=>v-b[i]),a.map((v,i)=>v+b[i]),a.map(v=>3*v),b.map(v=>3*v)];
    const prices=[8-7,8+7,3*8,3*7];
    return record(1495,combos.map((c,i)=>same(c,target)&&eq(prices[i],15)),`Isi gabungan kandidat=${JSON.stringify(combos)}; harga=${prices} ribu; target=${target}.`);
  })(),
  (() => {
    const nia=[3+5,2-2,16+8],bayu=[5*3-3*5,5*2-3*(-2),5*16-3*8];
    const n=!eq(det(3,2,nia[0],nia[1]),0),b=!eq(det(3,2,bayu[0],bayu[1]),0);
    assert.ok(fits(solve(3,2,16,5,-2,8),[nia,bayu]));
    return record(1496,[b&&!n,n&&!b,n&&b&&eq(nia[1],0),!n&&!b],`Baris Nia=${nia}; baris Bayu=${bayu}; keduanya independen dari baris pertama dan mempertahankan solusi.`);
  })(),
  (() => {
    const [k,b]=solve(1,1,12,4,7,65);
    return record(1497,[!Number.isInteger(b)&&eq(65-48,17),whole([k,b]),eq(4*7+7*5,65),eq(4*6+7*6,65)],`Kecil=${k}, besar=${b}; kelayakan bulat=${whole([k,b])}; total usulan C=63,D=66.`);
  })(),
  (() => {
    const wrong=solve(2,1,11,1,2,10),right=solve(2,1,9,1,2,8);
    const delta=wrong.map((v,i)=>v-right[i]);
    return record(1498,[eq(delta[1],0)&&delta[0]>0,same(delta,[0,0]),same(delta,[2,2]),same(delta,[2/3,2/3])],`Solusi tanpa koreksi=${wrong}; sesudah koreksi=${right}; bias=${delta}.`);
  })(),
  (() => {
    const [a,b]=solve(1,2,14,1,5,26),cross=a/(6-b);
    const diff=d=>a+b*d-6*d;
    return record(1499,[diff(1)<0,eq(cross,3)&&diff(4)<0,eq(diff(2),0),diff(4)>0],`Tarif P=${a}+${b}d ribu; titik sama=${cross}; selisih pada d=1,2,4 adalah ${[1,2,4].map(diff)}.`);
  })(),
  (() => {
    const p=[7,3],rows=[[1,1,10],[2,1,14]],first=fits(p,[rows[0]]),both=fits(p,rows);
    const actual=solve(...rows[0],...rows[1]);
    return record(1500,[first&&both,!eq(p[0],p[1])&&eq(actual[0],actual[1]),!both&&eq(2*p[0]+p[1],17),positive(p)&&both],`Kandidat memberi ruas kiri ${[p[0]+p[1],2*p[0]+p[1]]}; solusi sebenarnya=${actual}.`);
  })(),
  (() => {
    const [d,a]=solve(1,1,50,20,12,760),nd=d+5,na=a-5,delta=20*nd+12*na-760;
    return record(1501,[eq(delta,40),eq(delta,-40),eq(nd+na,55),eq(delta,0)],`Jumlah asli=${[d,a]}; salah klasifikasi=${[nd,na]}; selisih uang=${delta} ribu, jumlah tetap ${nd+na}.`);
  })(),
  (() => {
    const p=solve(1,1,10,.1,.3,3.5);
    const feasible=whole(p) || p.every(v=>v>=0);
    const maxSalt=.3*10;
    return record(1502,[fits([2.5,7.5],[[1,1,10],[.1,.3,3.5]]),positive(p),3.5<=maxSalt,same(p,[-2.5,12.5])&&!feasible],`Solusi real=${p}; batas garam maksimum=${maxSalt} liter <3,5; volume nonnegatif=${feasible}.`);
  })(),
  (() => {
    const base=[1,2,11],original=[3,-1,5],p=solve(...base,...original);
    const replacements=[[7,0,21],[4,1,16],[2,4,22],[3,-1,0]];
    const truth=replacements.map(row=>!eq(det(base[0],base[1],row[0],row[1]),0)&&fits(p,[row]));
    assert.ok(fits([11,0],[base,replacements[2]])&&!fits([11,0],[original]));
    return record(1503,truth,`Solusi asal=${p}; determinan pengganti=${replacements.map(r=>det(1,2,r[0],r[1]))}; (11,0) membuktikan C kehilangan informasi.`);
  })(),
  (() => {
    const p=[3,6],q=[6,4];
    assert.ok(fits(p,[[2,3,24]])&&fits(q,[[2,3,24]]));
    const proportional=same([4,6],[2*2,2*3]);
    return record(1504,[eq(p[0],6)&&eq(q[0],6),proportional&&eq(2*24,48),eq(2*3+3*(-2),0),eq(p[0]+p[1],10)&&eq(q[0]+q[1],10)],`Dua saksi=${JSON.stringify([p,q])}; jumlah harga=${[p,q].map(v=>v[0]+v[1])}; perubahan (3,−2) berbobot nol.`);
  })(),
  (() => {
    const rows=[[1,1,6],[2,4,18]],p=solve(...rows[0],...rows[1]);
    const capacities=Array.from({length:7},(_,b)=>2*(6-b)+4*b);
    return record(1505,[fits([3,3],rows),fits([5,2],rows),eq(-2+4,2),capacities.every(v=>eq(v,18))],`Solusi meja=${p}; kapasitas seluruh susunan enam meja=${capacities}; usulan (5,2) berjumlah 7.`);
  })(),
  (() => {
    const rows=k=>[[1,1,9],[k,3,27]];
    const at2=solve(...rows(2)[0],...rows(2)[1]);
    const D=k=>3-k;
    const general=[0,9];
    // Identitas simbolik: k*0+3*9=27 untuk setiap k; D!=0 tepat ketika k!=3.
    const fixed=eq(0,0)&&eq(3*general[1],27);
    return record(1506,[eq(D(3),0)&&same([3,3,27],[3*1,3*1,3*9]),!fits(at2,rows(2)),fixed&&!eq(D(2),0),fits([9,0],rows(2))],`D(k)=3−k; titik tetap=${general}; k=2 menghasilkan ${at2}; (9,0) gagal pada k=2.`);
  })(),
  (() => {
    const rows=[[1,1,8],[2,2,16]],res=rows[1].map((v,i)=>v-2*rows[0][i]);
    return record(1507,[fits([0,0],rows),same(res,[0,0,0]),fits([-1,9],rows),!(fits([1,7],rows)&&fits([2,6],rows)&&!same([1,7],[2,6]))],`Residu eliminasi=${res}; saksi solusi berbeda (−1,9),(1,7),(2,6); dua saksi terakhir positif.`);
  })(),
  (() => {
    const p=solve(5,10,100,1,1,12),bad=solve(5,10,100,1,1,25);
    const alternatives=[[20,0],[0,10]].filter(v=>whole(v)&&fits(v,[[5,10,100]]));
    return record(1508,[!eq(det(5,10,1,1),0),same(p,[4,8]),alternatives.length===1,!whole(bad)&&bad.every(Number.isFinite)],`Dengan 12 lembar=${p}; tanpa jumlah ada ${JSON.stringify(alternatives)}; dengan 25 lembar=${bad}.`);
  })(),
  (() => {
    const down=36/2,up=24/2,[v,a]=solve(1,1,down,1,-1,up);
    return record(1509,[eq(down,18)&&eq(up,12),eq(a,6),eq(v,(down+up)/2)&&eq(v,15),eq(30/v,2)],`Kecepatan darat=${[down,up]}; tenang=${v}, arus=${a}; waktu 30 km tanpa arus=${30/v}.`);
  })(),
  (() => {
    const residual=15-2*6,D=det(2,1,4,2),fixed=[4,2,12];
    const contradiction=eq(D,0)&&!eq(residual,0);
    return record(1510,[contradiction,eq(residual,3),!contradiction,same(fixed,[2*2,2*1,2*6])],`Determinan=${D}, residu=${residual}; konstanta koreksi menghasilkan baris ${fixed} yang persis dua kali baris pertama.`);
  })(),
  (() => {
    const p=solve(2,1,13-3,1,2,14),q=solve(2,1,13,1,2,14-3);
    const observations=[[1,1],[3,3],[1,-1],[2,2]];
    const values=observations.map(([a,b])=>[a*p[0]+b*p[1],a*q[0]+b*q[1]]);
    return record(1511,values.map(([u,v])=>!eq(u,v)),`Dua hipotesis menghasilkan ${JSON.stringify([p,q])}; nilai pengukuran A–D=${JSON.stringify(values)}.`);
  })(),
  (() => {
    const start=solve(1,1,20,3,5,76),delta=solve(1,1,4,3,5,0),end=start.map((v,i)=>v+delta[i]);
    const candidates=[[10,-6],[4,0],[-10,6]];
    const valid=([u,v])=>eq(u+v,4)&&eq(3*u+5*v,0)&&whole([start[0]+u,start[1]+v]);
    return record(1512,[valid(candidates[0]),!whole(end),valid(candidates[1]),valid(candidates[2])],`Awal=${start}, perubahan=${delta}, akhir=${end}; jumlah akhir=${end[0]+end[1]}, bobot=${3*end[0]+5*end[1]}.`);
  })(),
  (() => {
    // x=4/(6−a)>0 iff a<6. Dengan penyebut positif,
    // y=(18−5a)/(6−a)>0 iff a<18/5. Irisan adalah a<18/5.
    const boundX=6,boundY=18/5,intersection=Math.min(boundX,boundY);
    const at4=solve(4,2,6,3,1,5),at7=solve(7,2,6,3,1,5);
    assert.ok(!positive(at4)&&!positive(at7));
    assert.ok(positive(solve(0,2,6,3,1,5)));
    return record(1513,[eq(intersection,6),positive(at7),positive(at4),eq(intersection,18/5)],`Batas x positif a<${boundX}; batas y dalam domain itu a<${boundY}; irisan a<${intersection}. Saksi a=4: ${at4}, a=7: ${at7}.`);
  })(),
  (() => {
    const target=[7,6],weights=[[2,3],[3,1],[1,5]];
    const coeffs=weights.map(([u,v])=>[2*u+v,u+3*v]);
    const [u,v]=solve(2,1,7,1,3,6);
    const value=17*u+21*v;
    return record(1514,[same(coeffs[0],target)&&eq(2*17+3*21,97),same(coeffs[1],target)&&eq(value,72),eq(det(2,1,1,3),0),same(coeffs[2],target)&&eq(17+5*21,122)],`Pengali independen=${[u,v]}; koefisien tiga usulan=${JSON.stringify(coeffs)}; target bernilai ${value}.`);
  })(),
  (() => {
    const possible=Array.from({length:19},(_,v)=>({v,money:30*(18-v)+50*v}));
    const distance=Math.min(...possible.map(o=>Math.abs(o.money-710)));
    const nearest=possible.filter(o=>eq(Math.abs(o.money-710),distance)).map(o=>o.money);
    return record(1515,[same(nearest,[700]),same(nearest,[720]),same(nearest,[700,720]),possible.some(o=>eq(o.money,710))],`Enumerasi seluruh 19 jumlah VIP; jarak minimum=${distance} ribu; nilai terdekat=${nearest}; VIP terkait=${possible.filter(o=>nearest.includes(o.money)).map(o=>o.v)}.`);
  })(),
  (() => {
    const rows=[[2,1,11],[1,2,10],[3,3,24]];
    const hypotheses=rows.map((_,bad)=>{
      const good=rows.filter((__,i)=>i!==bad),p=solve(...good[0],...good[1]);
      return {bad,p,valid:positive(p)&&!fits(p,[rows[bad]])};
    });
    const viable=hypotheses.filter(h=>h.valid);
    return record(1516,[viable.length===1&&viable[0].bad===2,viable.length===1&&viable[0].bad===0,eq(11+10,24),viable.length===3],`Hipotesis A/B/C salah: ${JSON.stringify(hypotheses)}; setiap pasangan memenuhi dua catatan lain dan menolak catatan yang dianggap salah.`);
  })(),
  (() => {
    const lo=solve(2,1,12-3,1,2,12+3),hi=solve(2,1,12+3,1,2,12-3),middle=solve(2,1,13,1,2,11);
    // Solusi affine terhadap e; extrema pada kedua ujung interval.
    const sums=[lo,hi].map(([x,y])=>x+y),min=Math.min(...lo,...hi),maxX=Math.max(lo[0],hi[0]);
    return record(1517,[sums.every(v=>eq(v,8)),eq(middle[0]-middle[1],0),min>0,maxX>=8],`Solusi ujung e=−3,+3: ${JSON.stringify([lo,hi])}; x(e)=4+e,y(e)=4−e; minimum=${min}, maksimum x=${maxX}; e=1: ${middle}.`);
  })(),
  (() => {
    const initial=solve(2,3,20,8,15,92),changed=solve(2,3,20,8,15,91);
    const rows=[[2,3,20],[8,15,92]];
    return record(1518,[fits(initial,rows),same(initial,[4,4])&&whole(initial),positive(changed)&&!whole(changed),whole(changed)],`Residu biaya dikurangi empat kali zat: 3b=12 atau 11; awal=${initial}, biaya 91=${changed}; determinan=${det(2,3,8,15)} menjamin tidak ada solusi utuh alternatif.`);
  })(),
  (() => {
    // Baris kedua dikurangi 2*baris pertama adalah [0,k−2,10−2s].
    const coefficient=k=>k-2,rhs=s=>10-2*s;
    const coincident=eq(coefficient(2),0)&&eq(rhs(5),0);
    const contradictory=eq(coefficient(2),0)&&!eq(rhs(4),0);
    // Identitas rhs(s)=−2(s−5) membuktikan kontradiksi untuk setiap s!=5.
    const nonsingular=eq(det(1,1,2,3),coefficient(3));
    assert.ok(eq(rhs(4),-2*(4-5)));
    return record(1519,[coincident,contradictory,nonsingular,!coincident],`Eliminasi simbolik: (k−2)y=−2(s−5); D=k−2. Pada (k,s)=(2,5):0=0; pada (2,4):0=${rhs(4)}; selain k=2 pembagian sah.`);
  })(),
  (() => {
    const rows=[[4,6,48]],solutions=[];
    for(let x=1;x<=12;x++) for(let y=1;y<=8;y++) if(fits([x,y],rows)) solutions.push([x,y]);
    const sum10=solve(4,6,48,1,1,10),sum9=solve(4,6,48,1,1,9);
    return record(1520,[solutions.every(([x])=>x%2===0),fits([3,6],rows)&&3%2===1,whole(sum10)&&positive(sum10),same(sum9,[3,6])&&positive(sum9)],`Semua solusi bulat positif=${JSON.stringify(solutions)}; dengan jumlah 10=${sum10}; jumlah 9=${sum9}; kedua determinan tambahan=${det(4,6,1,1)}.`);
  })()
];

export default hasil;

function audit() {
  const soal=JSON.parse(readFileSync(new URL('./batch03-spldv.json',import.meta.url),'utf8'));
  const fields=['kode','topik','tema','difficulty','type','pertanyaan','opsi','kunci','pembahasan','auditOpsi','level','alasanHots','signature'];
  assert.equal(soal.length,40);
  assert.equal(hasil.length,40);
  assert.equal(new Set(soal.map(q=>q.signature)).size,40);
  assert.equal(new Set(soal.map(q=>q.pertanyaan)).size,40);
  const expected=[['Mudah',10,6,2,2],['Sedang',20,12,4,4],['Sulit',10,6,2,2]];
  let offset=0;
  for(const [difficulty,n,pg,pgk,kategori] of expected) {
    const group=soal.slice(offset,offset+n);
    assert.ok(group.every(q=>q.difficulty===difficulty));
    assert.deepEqual(group.map(q=>q.type),[...Array(pg).fill('PG'),...Array(pgk).fill('PGK'),...Array(kategori).fill('Kategori')]);
    offset+=n;
  }
  for(let i=0;i<40;i++) {
    const q=soal[i],r=hasil[i];
    assert.deepEqual(Object.keys(q).sort(),[...fields].sort(),`Skema ${q.kode}`);
    assert.equal(q.kode,1481+i);
    assert.equal(r.kode,q.kode);
    assert.equal(q.topik,'Sistem persamaan linear dua variabel');
    assert.equal(q.tema,'Aljabar');
    for(const key of ['pertanyaan','pembahasan','alasanHots','signature']) assert.ok(typeof q[key]==='string'&&q[key].length>0);
    for(const key of ['opsi','auditOpsi']) {
      assert.equal(q[key].length,4);
      assert.ok(q[key].every(s=>typeof s==='string'&&s.length>0));
    }
    assert.equal(new Set(q.opsi).size,4);
    if(i>=10) assert.ok(['C4','C5'].includes(q.level));
    const calculated=q.type==='Kategori' ? r.truth.map(v=>v?'Benar':'Salah') : r.truth.flatMap((v,j)=>v?[String.fromCharCode(65+j)]:[]);
    assert.deepEqual(q.kunci,calculated,`Kunci ${q.kode}; bukti: ${r.bukti}`);
    if(q.type==='PG') assert.equal(calculated.length,1);
    if(q.type==='PGK') assert.ok(calculated.length>=2&&calculated.length<4);
    r.truth.forEach((v,j)=>assert.ok(q.auditOpsi[j].startsWith(v?'Benar:':'Salah:'),`Audit opsi ${q.kode}/${j}`));
    console.log(`${q.kode} ${r.truth.map(v=>v?'T':'F').join('')} OK | ${r.bukti}`);
  }
  console.log('LULUS: 40 soal, 160 nilai kebenaran; skema, urutan, distribusi, 30 level C4/C5, kunci, dan label audit cocok.');
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) audit();
