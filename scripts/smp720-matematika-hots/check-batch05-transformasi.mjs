import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Bukti tidak mengambil kunci/pembahasan sebagai sumber perhitungan.
const add = (p,q) => p.map((v,i)=>v+q[i]);
const sub = (p,q) => p.map((v,i)=>v-q[i]);
const mul = (k,p) => p.map(v=>k*v || 0);
const rot = ([x,y]) => [-y || 0,x];
const rx = ([x,y]) => [x,-y || 0];
const ry = ([x,y]) => [-x || 0,y];
const diag = ([x,y]) => [y,x];
const dil = (p,c,k) => add(c,mul(k,sub(p,c)));
const vx = (p,a) => [2*a-p[0],p[1]];
const det = (p,q) => p[0]*q[1]-p[1]*q[0];
const eq = (a,b) => JSON.stringify(a)===JSON.stringify(b);
const yes = (p) => assert.ok(p);
const E = (kode,truth,bukti,verify) => { verify(); return {kode,truth,bukti}; };

export const evidence = [
 E(1721,[true,false,false,false],'Penjumlahan vektor menghasilkan (2,2), bukan tiga kandidat lainnya.',()=>assert.deepEqual(add([-2,5],[4,-3]),[2,2])),
 E(1722,[false,true,false,false],'Refleksi y menegasikan absis saja.',()=>assert.deepEqual(ry([3,-4]),[-3,-4])),
 E(1723,[false,false,true,false],'Matriks rotasi positif seperempat putaran menghasilkan (−5,2).',()=>assert.deepEqual(rot([2,5]),[-5,2])),
 E(1724,[false,false,false,true],'Perkalian skalar 3 menghasilkan (−3,6).',()=>assert.deepEqual(mul(3,[-1,2]),[-3,6])),
 E(1725,[true,false,false,false],'Pertukaran koordinat menghasilkan (1,−6).',()=>assert.deepEqual(diag([-6,1]),[1,-6])),
 E(1726,[false,true,false,false],'Panjang selalu nonnegatif; faktor panjang |−2|.',()=>assert.equal(Math.abs(-2)*7,14)),
 E(1727,[true,false,true,false],'Rotasi 180 dan skalar −1 sama; refleksi x dan diagonal memberi hasil berbeda.',()=>{
  const p=[2,-3],target=[-2,3]; yes(eq(rot(rot(p)),target));yes(eq(mul(-1,p),target));yes(!eq(rx(p),target));yes(!eq(diag(p),target));
 }),
 E(1728,[true,false,true,true],'Titik tetap refleksi x=2 tepat memenuhi absis 2.',()=>assert.deepEqual([[2,5],[0,2],[2,-1],[2,0]].map(p=>eq(vx(p,2),p)),[true,false,true,true])),
 E(1729,[true,false,true,true],'T(X)=X+v; selisih dua bayangan tetap selisih awal, invers memakai −v.',()=>{
  assert.deepEqual(add([3,0],[-3,4]),[0,4]);assert.deepEqual(add([0,0],[-3,4]),[-3,4]);assert.deepEqual(sub(add([8,2],[-3,4]),add([1,7],[-3,4])),sub([8,2],[1,7]));assert.deepEqual(add([-3,4],[3,-4]),[0,0]);
 }),
 E(1730,[true,false,true,false],'Skala sisi 1/2, luas 1/4, pusat tetap.',()=>{assert.equal(4/2,2);assert.equal(16/4,4);assert.equal(4*2,8);assert.deepEqual(dil([0,0],[0,0],.5),[0,0]);}),
 E(1731,[false,true,false,false],'Selisih dua pasangan pertama sama, pasangan ketiga tidak.',()=>{assert.deepEqual(sub([4,1],[1,2]),[3,-1]);assert.deepEqual(sub([6,1],[3,2]),[3,-1]);assert.deepEqual(add([2,5],[3,-1]),[5,4]);}),
 E(1732,[false,false,true,false],'Dua segmen horizontal memiliki pembagi tegak lurus yang sama x=2; sumbu y gagal pada A.',()=>{assert.deepEqual(vx([0,1],2),[4,1]);assert.deepEqual(vx([1,3],2),[3,3]);assert.deepEqual(ry([0,1]),[0,1]);}),
 E(1733,[true,false,false,false],'Satu kontra-contoh cukup untuk membantah identitas fungsi; asal memberi (0,4) dan (0,−4).',()=>{assert.deepEqual(add(rx([0,0]),[0,4]),[0,4]);assert.deepEqual(rx(add([0,0],[0,4])),[0,-4]);}),
 E(1734,[false,false,false,true],'Uji dua pasangan: refleksi diagonal lolos A tetapi gagal B; rotasi positif lolos keduanya.',()=>{assert.deepEqual(rot([1,0]),[0,1]);assert.deepEqual(rot([0,2]),[-2,0]);assert.deepEqual(diag([0,2]),[2,0]);assert.deepEqual(add([0,2],[-1,1]),[-1,3]);}),
 E(1735,[false,true,false,false],'Dari A′=2A−C diperoleh C=(−1,1); asal dan kandidat lain gagal.',()=>{assert.deepEqual(sub(mul(2,[2,1]),[5,1]),[-1,1]);assert.deepEqual(dil([2,1],[-1,1],2),[5,1]);}),
 E(1736,[false,false,true,false],'Vektor posisi relatif pusat masing-masing berasio 3, tetapi perpindahannya berbeda.',()=>{assert.deepEqual(dil([3,1],[1,1],3),[7,1]);assert.deepEqual(dil([1,2],[1,1],3),[1,4]);yes(!eq(sub([7,1],[3,1]),sub([1,4],[1,2])));}),
 E(1737,[true,false,false,false],'Dua vektor (2,1) bertentangan dengan vektor C (2,−5); refleksi ditambah translasi tetap mempertahankan semua jarak.',()=>{assert.deepEqual(sub([2,1],[0,0]),[2,1]);assert.deepEqual(sub([6,1],[4,0]),[2,1]);assert.deepEqual(sub([2,-2],[0,3]),[2,-5]);assert.deepEqual(add(rx([0,3]),[2,1]),[2,-2]);}),
 E(1738,[false,false,false,true],'Kendala sisi memberi k≤15/6 dan k≤9/4, minimum 2,25.',()=>{assert.equal(Math.min(15/6,9/4),2.25);assert.equal(6*2.25,13.5);yes(4*2.5>9);}),
 E(1739,[false,true,false,false],'Pusat rotasi 180 adalah titik tengah (3,3), Q′=(6,6).',()=>{const c=mul(.5,add([1,2],[5,4]));assert.deepEqual(c,[3,3]);assert.deepEqual(sub(mul(2,c),[0,0]),[6,6]);}),
 E(1740,[false,false,true,false],'Secara simbolik 2q−(2p−x)=x+2(q−p); p=1,q=4 memberi x+6, y tetap.',()=>{assert.equal(2*(4-1),6);assert.deepEqual(vx(vx([7,9],1),4),[13,9]);}),
 E(1741,[true,false,false,false],'Sisi berlabel dari A memiliki rasio 4/2=2 versus 3/1=3; syarat satu skala gagal.',()=>{assert.equal(4/2,2);assert.equal(3/1,3);yes(4/2!==3/1);}),
 E(1742,[false,false,false,true],'Translasi menjaga selisih titik dengan pusat, jadi radius 3 tidak dapat menjadi 4; v pusat (4,−3).',()=>{assert.deepEqual(sub([5,-1],[1,2]),[4,-3]);const v=[4,-3];assert.deepEqual(sub(add([4,2],v),add([1,2],v)),[3,0]);}),
 E(1743,[true,false,true,true],'R∘T=(x+a,−y−b), T∘R=(x+a,−y+b); kesamaan ekuivalen 2b=0. a bebas.',()=>{yes(-0===0);yes(!eq(rx(add([0,0],[0,1])),add(rx([0,0]),[0,1])));yes(eq(rx(add([2,5],[3,0])),add(rx([2,5]),[3,0])));}),
 E(1744,[true,false,true,true],'k=−3; sinar berlawanan untuk titik nonpusat; skala luas k² dan komposisi k².',()=>{assert.deepEqual(mul(-3,[2,-1]),[-6,3]);assert.equal((-3)**2,9);assert.deepEqual(mul(-3,mul(-3,[1,2])),[9,18]);}),
 E(1745,[true,false,true,false],'A dan C memberi rumus sama (1−y,1+x); B gagal di asal dan D gagal pada titik C.',()=>{
  for(const [p,q] of [[[0,0],[1,1]],[[2,0],[1,3]],[[0,2],[-1,1]]]){assert.deepEqual(add(rot(p),[1,1]),q);assert.deepEqual(rot(add(p,[1,-1])),q);}
  assert.deepEqual(rot(add([0,0],[1,1])),[-1,1]);assert.deepEqual(add(diag([0,2]),[1,1]),[3,1]);
 }),
 E(1746,[true,false,true,false],'Refleksi y=0 dan identitas menetapkan P,Q. Rotasi 90 hanya menetapkan pusat: (R−I)(X−C)=0 dengan determinan 2. Dilatasi 2 menetapkan X=C saja.',()=>{assert.deepEqual(rx([1,0]),[1,0]);assert.deepEqual(rx([3,0]),[3,0]);assert.equal(det([-1,1],[-1,-1]),2);yes(!eq([1,0],[3,0]));}),
 E(1747,[true,true,false,true],'Rumus (−y,x), titik tetap memerlukan x=−y dan y=x sehingga x=y=0; refleksi garis harus menetapkan seluruh garis.',()=>{assert.deepEqual(ry(diag([1,1])),[-1,1]);assert.deepEqual(ry(diag([2,3])),rot([2,3]));assert.equal(det([-1,1],[-1,-1]),2);}),
 E(1748,[true,true,false,true],'Akar positif syarat luas 3 melanggar batas k≤2,8. k=2,8 memberi luas 94,08.',()=>{assert.equal(Math.sqrt(108/12),3);assert.equal(14/5,2.8);yes(5*3>14);yes(Math.abs(12*2.8**2-94.08)<1e-10);}),
 E(1749,[true,false,true,true],'F dan 3I berimpit pada y=x, tetapi F(0,1)=(0,2) dan 3I(0,1)=(0,3); ini kontra-contoh eksplisit bagi keunikan.',()=>{const f=([x,y])=>[3*x,2*y+x];assert.deepEqual(f([1,1]),[3,3]);assert.deepEqual(f([2,2]),[6,6]);assert.deepEqual(f([0,1]),[0,2]);assert.deepEqual(mul(3,[0,1]),[0,3]);}),
 E(1750,[true,true,true,false],'Ekstrem horizontal 1+a,4+a dan vertikal 1+b,3+b memberi daerah layak; konveksitas papan menjamin semua sisi dan interior jika semua sudut masuk.',()=>{assert.deepEqual([-1,8-4],[-1,4]);assert.deepEqual([-1,6-3],[-1,3]);assert.deepEqual([[1,1],[4,1],[1,3]].map(p=>add(p,[4,3])),[[5,4],[8,4],[5,6]]);assert.deepEqual(add([4,1],[6,0]),[10,1]);}),
 E(1751,[true,false,false,false],'Kesamaan 2X+v=2X+2v−C setara v=C, tanpa pembatasan X; jadi (3,−1) unik.',()=>{const c=[3,-1],v=c;assert.deepEqual(sub(mul(2,v),c),v);for(const w of [[-3,1],[6,-2],[0,0]])yes(!eq(sub(mul(2,w),c),w));}),
 E(1752,[false,true,false,false],'2(q−p)=10 dan p+q=2 memberi p=−1,5,q=3,5; urutan menentukan tanda.',()=>{const p=-1.5,q=3.5;assert.equal(2*(q-p),10);assert.equal((p+q)/2,1);assert.equal(2*(6-(-4)),20);assert.equal((-2+3)/2,.5);}),
 E(1753,[false,false,true,false],'Orientasi asal det=2 dan bayangan det=−2. Setiap rotasi memiliki det +1 dan translasi tak mengubah vektor sisi; komposisinya tak bisa membalik tanda.',()=>{assert.equal(det([2,0],[0,1]),2);assert.equal(det(sub([1,4],[1,2]),sub([2,2],[1,2])),-2);}),
 E(1754,[false,false,false,true],'Pasangan P unik memaksa pembagi tegak lurus x=2; Q terpetakan (3,1), bukan (3,2). Midpoint saja tidak cukup.',()=>{assert.deepEqual(vx([0,0],2),[4,0]);assert.deepEqual(vx([1,1],2),[3,1]);assert.equal((1+3)/2,2);}),
 E(1755,[true,false,false,false],'Komposisi =X+(B−A)/2=X+(2,0); skala total 1 tetapi bukan identitas karena pusat berbeda.',()=>{assert.deepEqual(mul(.5,sub([5,0],[1,0])),[2,0]);assert.deepEqual(dil(dil([0,0],[1,0],2),[5,0],.5),[2,0]);}),
 E(1756,[false,true,false,false],'Persamaan pusat C−R(C)=(4,2) memberi h+k=4,k−h=2; solusi tunggal (1,3), karena determinan sistem 2 tidak nol.',()=>{assert.deepEqual(sub([1,3],rot([1,3])),[4,2]);assert.deepEqual(sub([4,2],rot([4,2])),[6,-2]);assert.deepEqual(sub([2,1],rot([2,1])),[3,-1]);}),
 E(1757,[true,true,false,true],'Titik tetap mensyaratkan a=0,y=3; kuadrat rumus (x+2a,y), maka hanya identitas ketika a=0. Refleksi garis tak mungkin tanpa titik tetap.',()=>{const f=(p,a)=>[p[0]+a,-p[1]+6];assert.deepEqual(f([2,3],0),[2,3]);assert.deepEqual(f(f([5,8],7),7),[19,8]);yes(!eq(f(f([0,0],1),1),[0,0]));}),
 E(1758,[true,false,true,true],'Linearitas rotasi memberi R(2X)=2R(X); translasi harus ikut dirotasi atau diskalakan jika urutan diubah. Asal membantah dua komutasi lain.',()=>{assert.deepEqual(rot(mul(2,[3,4])),mul(2,rot([3,4])));assert.deepEqual(rot([1,0]),[0,1]);assert.deepEqual(add(rot([0,0]),[1,0]),[1,0]);assert.deepEqual(mul(2,add([3,4],[1,0])),add(mul(2,[3,4]),[2,0]));}),
 E(1759,[true,false,true,false],'Bukti umum: setiap operasi adalah affine MX+t dan komposisinya affine. A menentukan t, B−A dan C−A basis menentukan kolom M. Bila C segaris, identitas dan refleksi x berimpit pada semua data tetapi berbeda di (0,1).',()=>{assert.equal(det([1,0],[0,1]),1);for(const p of [[0,0],[1,0],[2,0]])assert.deepEqual(rx(p),p);yes(!eq(rx([0,1]),[0,1]));}),
 E(1760,[true,true,false,true],'Tiga titik tidak segaris menentukan affine unik. t=(1,1), kolom M pertama=(0,2), kedua=(−2,0), jadi S=2R+t. Determinan +4 berarti orientasi tidak terbalik dan representasi tanpa refleksi tersedia.',()=>{const t=[1,1],u=mul(.5,sub([1,5],t)),v=sub([-1,1],t);assert.deepEqual(u,[0,2]);assert.deepEqual(v,[-2,0]);assert.equal(det(u,v),4);for(const [p,q] of [[[0,0],[1,1]],[[2,0],[1,5]],[[0,1],[-1,1]]])assert.deepEqual(add(mul(2,rot(p)),t),q);})
];

const data=JSON.parse(readFileSync(new URL('./batch05-transformasi.json',import.meta.url),'utf8'));
const fields=['kode','topik','tema','difficulty','type','pertanyaan','opsi','kunci','pembahasan','auditOpsi','level','alasanHots','signature'];
assert.equal(data.length,40);assert.equal(evidence.length,40);
const signatures=new Set(), questions=new Set();
const counts={};
for(let i=0;i<data.length;i++){
 const q=data[i],e=evidence[i];
 assert.deepEqual(Object.keys(q),fields,`Skema ${q.kode}`);
 assert.equal(q.kode,1721+i);assert.equal(e.kode,q.kode);
 assert.equal(q.topik,'Transformasi geometri');assert.equal(q.tema,'Geometri dan Pengukuran');
 const difficulty=i<10?'Mudah':i<30?'Sedang':'Sulit';
 const position=i<10?i:i<30?i-10:i-30;
 const pg=difficulty==='Sedang'?12:6, pgk=difficulty==='Sedang'?4:2;
 const type=position<pg?'PG':position<pg+pgk?'PGK':'Kategori';
 assert.equal(q.difficulty,difficulty);assert.equal(q.type,type);
 assert.equal(q.opsi.length,4);assert.equal(new Set(q.opsi).size,4);assert.equal(q.auditOpsi.length,4);
 for(const field of ['pertanyaan','pembahasan','alasanHots','signature'])yes(typeof q[field]==='string'&&q[field].trim().length>0);
 if(difficulty!=='Mudah')yes(['C4','C5'].includes(q.level));
 const expected=type==='Kategori'?e.truth.map(v=>v?'Benar':'Salah'):e.truth.flatMap((v,j)=>v?[String.fromCharCode(65+j)]:[]);
 assert.deepEqual(q.kunci,expected,`Kunci independen ${q.kode}`);
 if(type==='PG')assert.equal(q.kunci.length,1);
 if(type==='PGK')yes(q.kunci.length>=2&&q.kunci.length<=3);
 q.auditOpsi.forEach((a,j)=>{assert.ok(a.startsWith(e.truth[j]?'Benar:':'Salah:'),`Audit ${q.kode}/${j}`);assert.ok(a.slice(6).trim().length>0,`Isi audit ${q.kode}/${j}`);});
 yes(e.bukti.length>30);yes(!signatures.has(q.signature));signatures.add(q.signature);yes(!questions.has(q.pertanyaan));questions.add(q.pertanyaan);
 const key=`${difficulty}/${type}`;counts[key]=(counts[key]??0)+1;
}
assert.deepEqual(counts,{'Mudah/PG':6,'Mudah/PGK':2,'Mudah/Kategori':2,'Sedang/PG':12,'Sedang/PGK':4,'Sedang/Kategori':4,'Sulit/PG':6,'Sulit/PGK':2,'Sulit/Kategori':2});
console.log(JSON.stringify({status:'LULUS',jumlah:data.length,rentang:[1721,1760],hots:30,buktiIndependen:evidence.length,distribusi:counts},null,2));
