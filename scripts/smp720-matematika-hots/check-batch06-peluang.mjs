import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Data dan predikat berikut ditulis independen dari kunci/audit berkas soal.
const eq = (a,b) => Math.abs(a-b)<1e-12;
const cross = (a,b) => a.flatMap(x=>b.map(y=>[x,y]));
const dice = [1,2,3,4,5,6];
const pairs = cross(dice,dice);
const coins = cross(['A','G'],['A','G']).map(x=>x.join(''));
const prob = (s,p) => s.filter(p).length/s.length;
const choose2 = a => a.flatMap((x,i)=>a.slice(i+1).map(y=>[x,y]));
const triples = coins.flatMap(s=>['A','G'].map(x=>s+x));
const divisions = [];
for(let e=0;e<=2;e++) for(let a=0;a<=2;a++) {
  if(e+a>0&&e+a<4) divisions.push({e,a,p:(e/(e+a)+(2-e)/(4-e-a))/2});
}
export const evidence = [
  (()=>{const p=prob(dice,x=>[2,3,5].includes(x));return {kode:1921,truth:[eq(p,1/6),eq(p,1/3),eq(p,1/2),eq(p,2/3)],bukti:`Prima 2,3,5 di ruang 1–6: p=${p}; uji kandidat A=1/6 B=1/3 C=1/2 D=2/3.`};})(),
  (()=>{const s=['M','M','M','P','P','P','P','P'],p=prob(s,x=>x==='P');return {kode:1922,truth:[eq(p,3/8),eq(p,5/8),eq(p,3/5),eq(p,1/5)],bukti:`Delapan kancing fisik, putih lima: ${p}; A 3/8 merah, B 5/8 putih, C salah penyebut, D 1/5 tidak cocok.`};})(),
  (()=>{const p=prob(coins,s=>[...s].filter(x=>x==='A').length===1);return {kode:1923,truth:[eq(p,1/4),eq(p,3/4),eq(p,1),eq(p,1/2)],bukti:`Enumerasi ${coins}: AG,GA memenuhi; ${p} dibandingkan A 1/4 B 3/4 C 1 D 1/2.`};})(),
  (()=>{const p=18/50;return {kode:1924,truth:[eq(p,9/25),eq(p,16/25),eq(p,9/16),eq(p,1/18)],bukti:`Frekuensi hijau 18, total 50; rasio ${p}. Uji empat rasio 9/25,16/25,9/16,1/18 secara terpisah.`};})(),
  (()=>{const s=[1,2,3,4,5,6,7,8,9,10],p=prob(s,x=>x>7);return {kode:1925,truth:[eq(p,7/10),eq(p,1/5),eq(p,3/10),eq(p,2/5)],bukti:`Anggota 8,9,10 dari sepuluh; p=${p}. Kandidat A 7/10 B 1/5 C 3/10 D 2/5 diuji.`};})(),
  (()=>{const s=[1,1,0,0,0,0,0,0],p=prob(s,x=>x===0);return {kode:1926,truth:[eq(p,1/4),eq(p,3/4),eq(p,1/2),eq(p,1/8)],bukti:`Delapan sektor setara, enam gagal: ${p}; bandingkan 1/4,3/4,1/2,1/8 untuk A–D.`};})(),
  (()=>{const p=f=>prob(dice,f);return {kode:1927,truth:[eq(p(x=>x%2===0),1/2),eq(p(x=>x>4),1/3),eq(p(x=>x===7),1/6),eq(p(x=>x<=6),1)],bukti:'A genap {2,4,6}:3/6; B >4 {5,6}:2/6; C 7 himpunan kosong:0 bukan 1/6; D ≤6 semua:6/6.'};})(),
  (()=>{const s=['B','B','K','K','K'],p=c=>prob(s,x=>x===c);return {kode:1928,truth:[eq(p('B'),2/5),eq(p('K'),2/3),eq(p('M'),0),eq(1-p('B'),1/5)],bukti:'A biru 2/5; B kuning 3/5 bukan 2/3; C merah 0/5; D bukan biru 3/5 bukan 1/5. Lima bola fisik setara.'};})(),
  (()=>{const s=['A','G'];return {kode:1929,truth:[eq(prob(s,x=>x==='A'),1/2),eq(prob(s,x=>x==='G'),1/2),s.some(x=>x==='A'&&x==='G'),eq(prob(s,x=>x!=='A'),0)],bukti:'A dan B masing-masing satu dari dua sisi; C tidak ada satu hasil yang sekaligus A dan G; D bukan A ialah G dengan peluang 1/2.'};})(),
  (()=>{const s=[1,2,3,4],p=f=>prob(s,f);return {kode:1930,truth:[eq(p(x=>x%2===1),1/2),eq(p(x=>x%3===0),1/2),eq(p(x=>x<5),1),eq(p(x=>x<0),0)],bukti:'A {1,3}:2/4; B {3}:1/4 bukan 1/2; C semua empat <5; D tidak ada negatif. Semua kartu dicacah.'};})(),
  (()=>{const n=t=>pairs.filter(([a,b])=>a+b===t).length;return {kode:1931,truth:[n(2)===n(7),n(7)===6&&n(2)===1,n(12)===0,new Set([2,3,4,5,6,7,8,9,10,11,12].map(n)).size===1],bukti:`36 pasangan; multiplicitas jumlah 2–12: ${[2,3,4,5,6,7,8,9,10,11,12].map(n)}. A/D kesetaraan gugur; B 6 lawan 1; C (6,6) menyangkal mustahil.`};})(),
  (()=>{const s=['GGGGGA','GGGGGG'],p=prob(s,x=>x.endsWith('A'));return {kode:1932,truth:[eq(p,1),p>1/2,eq(p,1/2),eq(p,0)],bukti:`Dua kelanjutan riwayat GGGGG setara: ${s}; peluang A ${p}. A pasti salah, B >1/2 salah, C tetap 1/2 benar, D nol salah.`};})(),
  (()=>{const s=['Ani','Ani','Ani','Bima'],a=prob(s,x=>x==='Ani'),b=1-a;return {kode:1933,truth:[eq(a,b),eq(a,b)&&s.length===4,eq(b,0),eq(a,3/4)&&eq(b,1/4)&&!eq(a,b)],bukti:`Empat tiket setara berlabel ${s}: Ani ${a}, Bima ${b}. A dua nama tidak menyeimbangkan tiket; B bentuk serupa hanya adil per tiket; C Bima mungkin; D rasio benar.`};})(),
  (()=>{const s=choose2(['M1','M2','P']),mm=prob(s,a=>a.every(x=>x[0]==='M')),pp=prob(s,a=>a.every(x=>x==='P')),mix=1-mm-pp;return {kode:1934,truth:[eq(pp,0)&&eq(mm,1/3)&&eq(mix,2/3),eq(mm,pp)&&eq(pp,mix),eq(mm,0),eq(mix,1/2)],bukti:`Pasangan ${JSON.stringify(s)}: MM ${mm}, PP ${pp}, campuran ${mix}. A cocok; B kategori tidak setara; C dua merah mungkin; D bukan 1/2.`};})(),
  (()=>{const p=[180,90,90].map(x=>x/360);return {kode:1935,truth:[p.every(x=>eq(x,1/3)),eq(p[0],1/2)&&eq(p[1],1/4)&&eq(p[2],1/4),eq(p[0],1),p.every(x=>eq(x,1/3))],bukti:`Peluang dari sudut ${p}. A tiga label tidak setara, B sesuai luas, C merah bukan pasti, D penggantian label tidak mengubah vektor peluang.`};})(),
  (()=>{const witness='A'.repeat(14)+'G'.repeat(6),possible=2**(-witness.length)>0,emp=14/20;return {kode:1936,truth:[eq(emp,1/2),!possible,eq(emp,.7)&&possible,!possible],bukti:`Saksi ${witness} memiliki peluang 2^-20 positif pada koin adil. A empiris tidak harus teoritis; B tidak terbukti tidak adil; C 0,7 hanya empiris; D tepat 10 tidak wajib.`};})(),
  (()=>{const p=Array(6).fill(1/6),q=[1/4,1/4,1/8,1/8,1/8,1/8],fair=a=>a.every(x=>eq(x,a[0]));return {kode:1937,truth:[fair(p)&&fair(q),!fair(p)&&fair(q),!fair(p)&&!fair(q),fair(p)&&!fair(q)&&eq(q[0],1/4)&&eq(q[2],1/8)],bukti:`Distribusi P=${p}; Q=${q}. A keduanya salah; B hanya Q salah; C tidak ada salah; D hanya P dan rasio Q benar.`};})(),
  (()=>{const win=prob(coins,x=>x.includes('A')),over=prob(coins,x=>x==='AA');return {kode:1938,truth:[eq(win,3/4)&&eq(over,1/4),eq(win,1),eq(win,1/4),eq(win,1/2)],bukti:`${coins}: menang AA,AG,GA; irisan AA. A 3/4 dan hitung ganda terbukti; B 1 salah; C 1/4 mengabaikan AG/GA; D 1/2 mengabaikan AA.`};})(),
  (()=>{const p=1/2,q=2/10;return {kode:1939,truth:[q>p,p>q&&eq(q,1/5),eq(p,q),eq(q,1)],bukti:`Kantong P satu emas dari dua; Q dua dari sepuluh. A jumlah mutlak tidak cukup (${q}<${p}); B proporsi P unggul; C tidak sama; D delapan kegagalan menyangkal jaminan.`};})(),
  (()=>{const s=cross(digits(),digits()),a=s.filter(([x,y])=>x===y),b=s.filter(([x])=>x===0),u=s.filter(([x,y])=>x===y||x===0);return {kode:1940,truth:[u.length===20,!s.some(([x,y])=>x===0&&y===0),u.length===19&&a.length===10&&b.length===10,u.length===100],bukti:`100 pasangan digit; sama ${a.length}, awal nol ${b.length}, gabungan ${u.length}; irisan 00 satu. A 20 salah, B 00 ada, C 19 benar, D 12 tidak menang.`};})(),
  (()=>{const s=cross(cross([0,1,2,3],[0,1,2,3]),cross([0,1,2,3],[0,1,2,3])).map(x=>x.flat()),fail=prob(s,a=>a.every(x=>x!==0)),win=1-fail;return {kode:1941,truth:[eq(win,1),eq(1/4,0),!s.some(a=>a.filter(x=>x===0).length>1),eq(fail,(3/4)**4)&&fail>0],bukti:`Enumerasi ${s.length} urutan tiket: gagal semua ${fail}, minimal satu menang ${win}. A jaminan gugur; B tiap undian tetap 1/4; C 0000 memberi empat kemenangan; D 81/256 positif.`};})(),
  (()=>{const club=Array(15).fill(true),outside=Array(85).fill(false),pop=[...club,...outside],larger=[...Array(100).fill(true),...outside];return {kode:1942,truth:[club.every(Boolean)&&!pop.every(Boolean),pop.every(Boolean),eq(prob(pop,Boolean),1/2),larger.every(Boolean)],bukti:`Saksi populasi 15 suka di klub +85 tidak suka di luar: sampel 15/15 tetapi populasi 15/100. A generalisasi tak sah; B semua gugur; C 1/2 tak dipastikan; D 100 klub masih mengecualikan 85 luar.`};})(),
  (()=>{const p7=prob(pairs,([a,b])=>a+b===7),p6=prob(pairs,([a,b])=>a+b===6);return {kode:1943,truth:[p7>p6&&eq(p7,6/36)&&eq(p6,5/36),p6>p7,eq(p7,1/6),eq(p7,p6)],bukti:`36 pasangan: target7 enam, target6 lima. A penolakan berdasar multiplicitas; B angka kecil tidak unggul; C 6/36; D peluang berbeda.`};})(),
  (()=>{const s=choose2(['M1','M2','P1','P2']),same=s.filter(([a,b])=>a[0]===b[0]).length;return {kode:1944,truth:[same!==s.length-same,s.length===6,same===4,eq(same/s.length,1/3)],bukti:`${JSON.stringify(s)}. Sama M1M2,P1P2 dua; beda empat. A tidak setara benar; B enam benar; C empat sama salah; D 2/6 benar.`};})(),
  (()=>{const old=[.5/10,.5/30],fixed=[.25/10,.75/30];return {kode:1945,truth:[eq(old[0],1/20),fixed.every(x=>eq(x,1/40)),old.every(x=>eq(x,1/40)),eq(old[0],old[1])],bukti:`Awal X,Y=${old}; perbaikan=${fixed}. A X 1/20; B bobot ukuran menyamakan 1/40; C awal bukan 1/40; D pengundian kelas tetap setara masih distribusi awal yang berbeda.`};})(),
  (()=>{const gg=prob(coins,x=>x==='GG'),aa=prob(coins,x=>x==='AA');return {kode:1946,truth:[eq(gg,1/4),aa>0,eq(8/12,1/2),eq(8/10,4/5)],bukti:`Kelanjutan ${coins} setara. A GG satu dari empat; B AA mungkin membantah kepastian; C setelah GG delapan A dari 12 =2/3; D empiris 8/10=4/5.`};})(),
  (()=>{const s=cross([0,1,2,3,4],[0,1,2,3,4]).filter(([a,b])=>a!==b),m=x=>x<3,pAfterM=prob(s.filter(([a])=>m(a)),([,b])=>m(b)),pAfterB=prob(s.filter(([a])=>!m(a)),([,b])=>m(b)),mm=prob(s,([a,b])=>m(a)&&m(b));return {kode:1947,truth:[eq(pAfterM,1/2)&&pAfterM<3/5,eq(pAfterM,pAfterB),eq(pAfterB,3/4),eq(mm,(3/5)**2)],bukti:`20 pasangan berlabel tanpa pengembalian: P(M2|M1)=${pAfterM}, P(M2|B1)=${pAfterB}, P(MM)=${mm}. A turun benar; B independensi salah; C 3/4 benar; D 9/25 bukan 3/10.`};})(),
  (()=>{const e=dice.filter(x=>x%2===0),l=dice.filter(x=>x>3),inter=e.filter(x=>l.includes(x)),u=[...new Set([...e,...l])];return {kode:1948,truth:[inter.join(',')==='4,6',eq(u.length/6,2/3),inter.length===0,eq(u.length/6,1)],bukti:`E=${e}, L=${l}, irisan=${inter}, gabungan=${u}. A 4,6 ganda; B 4/6; C tidak saling lepas; D 1,3 di luar.`};})(),
  (()=>{const p=9/10,q=80/100,witnessProbability=p**9*(1-p),nextFail=1-p;return {kode:1949,truth:[p>q,q>p,nextFail===0,witnessProbability>0&&nextFail>0],bukti:`P empiris ${p}, Q ${q}; model Bernoulli p=0,9 memberi urutan sembilan sukses satu gagal peluang ${witnessProbability}>0, dan gagal berikut ${nextFail}>0. A benar; B hitungan bukan andal pasti; C jaminan gugur; D mungkin gagal.`};})(),
  (()=>{const before=2/5,w=3/6,l=2/6;return {kode:1950,truth:[eq(w,1/2)&&w>before,eq(l,before),eq(l,1/3)&&l<before,eq(w,l)],bukti:`Awal ${before}; tambah menang ${w}; tambah kalah ${l}. A meningkat benar; B tetap salah; C turun 1/3 benar; D total sama tetapi pembilang berbeda.`};})(),
  (()=>{const s=triples.filter(x=>x.includes('A')),p=prob(s,x=>[...x].filter(c=>c==='A').length===2);return {kode:1951,truth:[eq(p,1/3),s.length===7&&eq(p,3/7),eq(p,3/8),eq(p,1/2)],bukti:`Tersaring ${s}; tepat dua A: AAG,AGA,GAA. A kategori 1/2/3 A berukuran 3/3/1; B 3/7; C salah penyebut8; D dua sisi bukan dua kategori setara.`};})(),
  (()=>{const best=Math.max(...divisions.map(x=>x.p)),ps=[(1/2+1/2)/2,(1+0)/2,(1+1/3)/2,(0+2/3)/2];return {kode:1952,truth:ps.map(p=>eq(p,best)),bukti:`Semua pembagian tak kosong (emas,abu,p)=${JSON.stringify(divisions)}. Maksimum ${best}; A=${ps[0]} B=${ps[1]} C=${ps[2]} D=${ps[3]}. Hanya C optimal, bukan sekadar layak.`};})(),
  (()=>{const one=coins.map(s=>s==='AA'?'Ana':s==='AG'?'Budi':s==='GA'?'Cici':'ulang'),p=['Ana','Budi','Cici'].map(n=>prob(one,x=>x===n)),repeat=prob(one,x=>x==='ulang'),final=p.map(x=>x/(1-repeat)),biased=[2/4,1/4,1/4];return {kode:1953,truth:[final.every(x=>eq(x,1/3))&&repeat<1,eq(final[0],1/4)&&eq(final[1],1/3),eq(final[2],1),biased.every(x=>eq(x,biased[0]))],bukti:`Satu putaran ${one}: p=${p}, ulang=${repeat}; peluang akhir p/(1-ulang)=${final}. A simetri dan sisa (1/4)^n→0; B Ana bukan 1/4; C Cici bukan pasti; D GG ke Ana memberi ${biased}.`};})(),
  (()=>{const positive=[...Array(8).fill('H'),...Array(18).fill('N')],p=prob(positive,x=>x==='H');return {kode:1954,truth:[eq(p,8/10),eq(p,0),eq(p,10/100),positive.length===26&&eq(p,4/13)],bukti:`Kelompok positif berisi 8H,18N; p=${p}. A 8/10 kondisi terbalik; B H masih delapan; C bukan prevalensi 10/100; D 8/26=4/13.`};})(),
  (()=>{const boxes=[['E','E'],['E','A'],['A','A']],s=boxes.flatMap((b,i)=>b.map((x,j)=>({box:i,seen:x,left:b[1-j]}))),filtered=s.filter(x=>x.seen==='E'),p=prob(filtered,x=>x.left==='E');return {kode:1955,truth:[eq(p,1/2),filtered.length===3&&eq(p,2/3),eq(p,1),eq(p,1/3)],bukti:`Enam posisi setara; tersaring ${JSON.stringify(filtered)}. A dua kotak tidak setara setelah melihat E; B dua dari tiga sisa E; C EA memberi sisa A; D bukan 1/3.`};})(),
  (()=>{const names=['AB','AC','AD','BC','BD','CD'],q=names.map(()=>.5/3),p=names.map(()=>1/6),a=q.slice(0,3).reduce((x,y)=>x+y,0);return {kode:1956,truth:[p.every(x=>eq(x,1/6))&&!q.every(x=>eq(x,1/6)),a>1/2,q.every((x,i)=>eq(x,p[i])),eq(q[0],1/3)&&eq(q[3],1/6)],bukti:`Pasangan ${names}; P=${p}; Q=${q}; A terpilih ${a}. A hanya P gugur; B unggul A gugur; C distribusi identik benar; D AB tidak 1/3.`};})(),
  (()=>{const s=choose2([0,1,2,3,4,5,6]),p=r=>prob(s,([a,b])=>a<r&&b<r),ps=[2,3,4].map(p),valid=ps.map((x,i)=>({red:i+2,p:x})).filter(x=>x.p>=1/4);return {kode:1957,truth:[eq(p(4),2/7)&&p(4)>=1/4,p(3)>=1/4&&eq(p(3),3/7),valid.length===1&&valid[0].red===4,eq(p(2),1/21)],bukti:`21 pasangan tujuh bola; merah 2/3/4 memberi ${ps}. A dua merah tambah lolos; B satu-satu hanya 1/7 bukan3/7; C enumerasi tiga strategi hanya merah4 lolos; D tambah biru2 memberi1/21.`};})(),
  (()=>{const s=[['MM',9/16],['MB',3/16],['BM',3/16],['BB',1/16]],mb=s.find(x=>x[0]==='MB')[1],bm=s.find(x=>x[0]==='BM')[1],rep=10/16,final=[mb/(1-rep),bm/(1-rep)],changed=[(mb+9/16)/(15/16),bm/(15/16)];return {kode:1958,truth:[eq(mb,3/16)&&eq(bm,3/16),final[0]>final[1],eq(final[0],final[1])&&rep<1,eq(changed[0],changed[1])],bukti:`Distribusi ${JSON.stringify(s)}; ulang=${rep}, akhir=${final}. A produk silang sama; B Mira tidak unggul; C sisa (10/16)^n→0 dan simetri; D MM ke Mira menghasilkan akhir ${changed}, tidak adil.`};})(),
  (()=>{const s=pairs.filter(([a,b])=>a===6||b===6),both=prob(s,([a,b])=>a===6&&b===6),seven=prob(s,([a,b])=>a+b===7),intersection=pairs.filter(([a,b])=>a===6&&b===6);return {kode:1959,truth:[s.length===11,eq(both,1/6),6+6-s.length===1&&intersection.length===1,eq(seven,2/11)],bukti:`Tersaring ${JSON.stringify(s)}. A 11 pasangan; B kedua6 hanya1/11 bukan1/6; C irisan (6,6) satu; D jumlah7 (1,6),(6,1), jadi2/11.`};})(),
  (()=>{const leaf=coins.map(s=>s[0]==='A'?'A':s),pa=prob(leaf,x=>x==='A'),pga=prob(leaf,x=>x==='GA'),pgg=prob(leaf,x=>x==='GG'),win=prob(coins,x=>x[0]==='A'||x==='GA'),refined=coins.every(s=>(s[0]==='A'||s==='GA')===(s.includes('A')));return {kode:1960,truth:[eq(pa,1/2)&&eq(pga,1/4)&&eq(pgg,1/4),eq(win,2/3),refined&&coins.length===4,eq(win,3/4)],bukti:`Empat kelanjutan hipotetis ${coins} dipetakan ke daun ${leaf}. A bobot1/2,1/4,1/4; B rasio daun2/3 salah; C AA/AG sama-sama menang sehingga pemecahan sah; D tiga hasil dari empat menang.`};})()
];
function digits(){return [0,1,2,3,4,5,6,7,8,9];}

export function validate() {
  const load = name => JSON.parse(readFileSync(new URL(name,import.meta.url),'utf8'));
  const qs=load('./batch06-peluang.json'),schema=load('./batch01.json'),refs=load('./batch06-referensi.json');
  assert.equal(refs.tanggal,'2026-12-01');
  assert.equal(refs.referensi.length,3);
  for(const r of refs.referensi){assert.equal(r.status,200);assert.equal(r.berhasil,true);assert.match(r.waktuAkses,/^2026-12-01T/);}
  assert.equal(qs.length,40);assert.equal(evidence.length,40);
  for(const field of ['kode','signature','pertanyaan'])assert.equal(new Set(qs.map(q=>q[field])).size,40);
  assert.equal(new Set(evidence.map(e=>e.kode)).size,40);
  const letters=['A','B','C','D'];
  let opsiDiperiksa=0;
  qs.forEach((q,i)=>{
    const label=`kode ${1921+i}`,local=i<10?i:i<30?i-10:i-30,pg=i>=10&&i<30?12:6,pgk=i>=10&&i<30?4:2;
    assert.equal(q.kode,1921+i,label);
    assert.equal(q.type,local<pg?'PG':local<pg+pgk?'PGK':'Kategori',label);
    assert.deepEqual(Object.keys(q).sort(),Object.keys(schema.find(s=>s.type===q.type)).sort(),`${label}: schema persis`);
    assert.equal(q.topik,'Peluang');assert.equal(q.tema,'Data dan Peluang');
    assert.equal(q.difficulty,i<10?'Mudah':i<30?'Sedang':'Sulit');
    assert.ok((i<10?['C2','C3']:['C4','C5']).includes(q.level),label);
    for(const f of ['pertanyaan','pembahasan','alasanHots','signature'])assert.ok(typeof q[f]==='string'&&q[f].trim().length>8,`${label}: ${f}`);
    if(i>=10)assert.ok(!q.alasanHots.startsWith('Bukan HOTS'));
    assert.equal(q.opsi.length,4,label);assert.equal(new Set(q.opsi).size,4,label);assert.equal(q.auditOpsi.length,4,label);
    const e=evidence[i];assert.equal(e.kode,q.kode);assert.equal(e.truth.length,4);
    assert.ok(e.truth.every(t=>typeof t==='boolean'));assert.ok(e.bukti.length>40);
    e.truth.forEach((t,j)=>{assert.ok(q.auditOpsi[j].startsWith(t?'Benar:':'Salah:'),`${label}: audit ${letters[j]}`);opsiDiperiksa++;});
    const key=q.type==='Kategori'?e.truth.map(t=>t?'Benar':'Salah'):letters.filter((_,j)=>e.truth[j]);
    assert.deepEqual(q.kunci,key,`${label}: kunci vs rekalkulasi`);
    if(q.type==='PG')assert.equal(key.length,1,label);
    if(q.type==='PGK')assert.ok(key.length===2||key.length===3,label);
    if(q.type==='Kategori'){assert.equal(key.length,4);assert.ok(key.every(k=>['Benar','Salah'].includes(k)));}
  });
  assert.equal(opsiDiperiksa,160);
  return {soal:qs.length,opsiDiperiksa,hots:qs.filter(q=>['C4','C5'].includes(q.level)).length,kode:'1921–1960',distribusi:['10 Mudah: 6PG/2PGK/2Kategori','20 Sedang: 12PG/4PGK/4Kategori','10 Sulit: 6PG/2PGK/2Kategori']};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log(JSON.stringify(validate(),null,2));
