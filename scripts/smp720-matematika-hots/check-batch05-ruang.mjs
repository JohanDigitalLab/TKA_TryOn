import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const rows = JSON.parse(readFileSync(new URL('./batch05-ruang.json', import.meta.url), 'utf8'));
const near = (a, b) => Math.abs(a - b) < 1e-8;
const surface = (a,b,c) => 2*(a*b+a*c+b*c);
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const neg = a => a.map(x => x === 0 ? 0 : -x);
const same = (a,b) => a.every((x,i) => x === b[i]);
// Propagasi basis ortonormal pada engsel 90 derajat; konflik basis atau
// normal berulang menolak calon jaring. Tidak memakai kunci pada berkas soal.
function fold(points) {
  const frames = new Map([[0, [[1,0,0],[0,1,0],[0,0,1]]]]);
  const queue = [0];
  for (const i of queue) {
    const [u,v,n] = frames.get(i);
    for (let j=0;j<points.length;j++) {
      const dx=points[j][0]-points[i][0], dy=points[j][1]-points[i][1];
      if (Math.abs(dx)+Math.abs(dy)!==1) continue;
      const next = dx===1 ? [neg(n),v,u] : dx===-1 ? [n,v,neg(u)] : dy===1 ? [u,neg(n),v] : [u,n,neg(v)];
      assert(same(cross(next[0],next[1]),next[2]));
      if (frames.has(j)) {
        if (!frames.get(j).every((a,k)=>same(a,next[k]))) return {valid:false};
      } else { frames.set(j,next); queue.push(j); }
    }
  }
  const normals = points.map((_,i)=>frames.get(i)?.[2]);
  return {valid:frames.size===6 && new Set(normals.map(n=>String(n))).size===6,normals};
}
const base = [[0,0],[1,0],[2,0],[3,0],[1,1],[1,-1]];
const net = fold(base);
assert(net.valid);
const opposite = (i,j) => same(net.normals[i],neg(net.normals[j]));
const checks = [];
function record(kode, truth, proof, values = {}) {
  assert.equal(truth.length,4);
  assert(truth.every(x=>typeof x==='boolean'));
  checks.push({kode,truth,proof,values});
}
record(1761,[25,75,125,150].map(v=>v===5**3),'Tiga arah panjang 5 membentuk 125 kubus satuan.',{volume:5**3});
record(1762,[96,48,32,15].map(v=>v===8*3*4),'Volume hasil kali tiga rusuk saling tegak.',{volume:8*3*4});
record(1763,[480,240,140,80].map(v=>v===6*8/2*10),'Prisma = luas segitiga siku-siku kali panjang ekstrusi.',{volume:6*8/2*10});
record(1764,[324,162,54,108].map(v=>v===6**2*9/3),'Limas sepertiga prisma alas dan tinggi sama.',{volume:6**2*9/3});
record(1765,[770,220,154,385].map(v=>near(v,22/7*7**2*5)),'Luas lingkaran alas dikali tinggi.',{volume:22/7*7**2*5});
record(1766,[false,true,false,false],'Prisma segilima mempunyai dua tutup kongruen dan tepat lima sisi tegak; satu tutup kurang, enam sisi tegak berlebih, lima segitiga menunjukkan limas.');
record(1767,[4**3,8*4*2,16*4/3,8*8].map(v=>v===64),'Hitung empat volume dengan faktor limas 1/3.',{volumes:[64,64,64/3,64]});
record(1768,[true,true,false,true],'Kubus: enam persegi; tabung: dua cakram dan persegi panjang; kerucut: satu cakram dan juring, bukan dua cakram dan segitiga; limas segiempat: empat segitiga.');
record(1769,[10*5*4===200,10*5===50,10*5*4/1000===0.2,10*5*4/1000===200],'Konversi liter membagi cm³ dengan 1000.');
record(1770,[3**2===9,near(3**2*4/3,36),near(3**2*4/3,12),Math.hypot(3,4)===5],'Koefisien π volume kerucut adalah 12, pelukis hasil Pythagoras 5.');
record(1771,[0,2,3,5].map(j=>opposite(4,j)),'Propagasi basis pada enam persegi membuktikan hanya F berlawanan E.',{normals:net.normals});
const rectangleNet = fold([[0,0],[1,0],[2,0],[0,1],[1,1],[2,1]]);
assert.equal(rectangleNet.valid,false);
record(1772,[false,true,false,false],'Basis lipatan persegi panjang 3×2 mengalami konflik. Empat sudut 90° di simpul blok 2×2 tidak dapat menjadi simpul kubus tiga sudut. Enam sisi atau luas saja tidak cukup; delapan adalah titik sudut.');
record(1773,[true,false,false,false],'Tepi ujung sabuk panjangnya 5,12,13. SSS menjamin dua tutup cocok. Luas 30 saja tidak menentukan sisi; 5+5<12; satu tutup meninggalkan ujung terbuka.');
const ratio = (18**2*12)/(12**2*18);
record(1774,[false,false,near(ratio,1.5),near(ratio,2.25)],'V=K²h/(4π); orientasi II/I = 3/2, bukan rasio luas alas saja.',{ratio});
record(1775,[false,true,false,false],'Rusuk yang miring terhadap bidang alas mempunyai komponen horizontal d>0: tinggi Q=√(144−d²)<12. Luas alas sama menjadikan volume Q lebih kecil. Jumlah sisi tidak relevan; rumus memerlukan tinggi tegak.');
record(1776,[near(10*10*6/(30*20),1),false,false,false],'Konservasi volume air: 600 cm³ padatan mengangkat seluruh permukaan 600 cm² sebesar 1 cm; permukaan akhir 11 melebihi tinggi benda 6.',{rise:1});
const squareCandidates=[];
for(let a=1;a*a*4<=120;a++) if(120%(a*a)===0) squareCandidates.push({a,h:120/(a*a),area:surface(a,a,120/(a*a))});
assert.deepEqual(squareCandidates,[{a:1,h:120,area:482},{a:2,h:30,area:248}]);
record(1777,[false,true,false,false],'Enumerasi seluruh sisi alas bulat layak menunjukkan sisi 2 optimal; 5 memberi tinggi tidak bulat; dua contoh layak membantah mustahil.',{candidates:squareCandidates});
record(1778,[false,false,true,false],'Bagian berinterior terpisah dijumlahkan: koefisien π = 9×8+9×4/3=84. Hanya suku kerucut memerlukan faktor 1/3.',{volumeOverPi:9*8+9*4/3});
// Kontra-contoh data trapesium: sisi sejajar 10 dan 6, pergeseran x.
// Kaki sqrt(x²+d²) dan sqrt((4−x)²+d²).
const dSym=Math.sqrt(21), dRight=4.2;
assert(near(2*Math.hypot(2,dSym),10));
assert(near(dRight+Math.hypot(4,dRight),10));
record(1779,[false,false,true,false],'Satu kaki 5 memungkinkan d=3 (proyeksi 4) atau d=4 (proyeksi 3). Keliling 26 memungkinkan kaki 5+5 dengan d=√21 atau kaki 4,2+5,8 dengan d=4,2. Hanya jarak 4 memastikan luas 32 dan volume 480; titik sudut tidak menentukan ukuran.',{samePerimeterHeights:[dSym,dRight],volumeWithDistance4:32*15});
const spheresToCones=(4/3*3**3)/(1**2*3/3);
record(1780,[false,false,spheresToCones===36,spheresToCones===108],'Bahan kekal dalam volume, bukan radius linear atau luas. Bola 36π dibagi kerucut π.',{count:spheresToCones});
record(1781,[false,near(4*(1/4),1),false,false],'Rasio volume = 4×rasio tinggi. Tinggi h/2,2h,h memberi rasio 2,8,4; h/4 memberi 1.');
const coneRadius=216/360*10;
record(1782,[coneRadius===10,coneRadius===6,coneRadius===4,coneRadius===8],'Busur juring sama keliling alas: r=216/360×10=6; garis pelukis 10 dan tinggi 8.',{radius:coneRadius});
record(1783,[12*250===20*15*10,near(8*250/(20*15),20/3),13*250-20*15*10===250,10*250/(20*15)===10],'Kapasitas 3000 mL; kedalaman delapan gelas 20/3 cm; luapan gelas ke-13 250 mL; sepuluh gelas baru 25/3 cm.',{capacity:20*15*10});
record(1784,[(12/4)**3===27,(12/3)**3===64,(12/2)**3!==216,12%6===0 && 12%5!==0],'Jumlah posisi tiga arah memberi 27,64,216,8. Klaim 216 mustahil salah: enam posisi tiap arah tepat mengisi kubus. Rusuk 5 gagal keterbagian panjang meskipun perbandingan volume dapat dihitung.',{counts:[27,64,216,8],divisibility:[12%6,12%5]});
record(1785,[24*18/3===144,24*6/3===144/3,24*2/3===144,24*12/3<144],'Prisma volume 144; limas volume 8t sehingga syarat volume sama t=18.');
const cap=40*30*25/1000, spill=Math.max(0,24+7-cap);
record(1786,[cap-24===6,spill===1,spill===0,24-spill===23],'Kapasitas dibandingkan jumlah volume air dan padatan, bukan air saja.',{capacityLiters:cap,spillLiters:spill});
record(1787,[2*3*12===3*4*6,surface(2,3,12)===surface(3,4,6),surface(3,4,6)<surface(2,3,12),surface(2,3,12)===132],'Volume sama 72 tidak memaksa luas sama; kebutuhan bahan P 132 dan Q 108.',{areas:[surface(2,3,12),surface(3,4,6)]});
const first=Math.PI*10**2*7, reversed=Math.PI*(7/(2*Math.PI))**2*(20*Math.PI);
record(1788,[near(2*Math.PI*10,20*Math.PI),near(Math.PI*10,20*Math.PI),near(first,700*Math.PI),near(first,reversed)],'Kecocokan tepi memerlukan keliling 20π; orientasi terbalik mengubah kapasitas menjadi 245.',{first,reversed});
record(1789,[true,true,false,true],'Dengan luas dan tinggi sama, Vkerucut/Vtabung=1/3; dua takaran 2/3. Radius bersama dikali dua mengalikan kedua volume empat kali. Tanpa tinggi sama rasio menjadi hK/(3hT).');
const pyramidH=Math.sqrt(13**2-5**2), pyramidV=100*pyramidH/3;
record(1790,[pyramidH===12,near(pyramidV,1300/3),pyramidV===400,near(1300/3-pyramidV,100/3)],'Penampang melalui pusat dan titik tengah sisi menghubungkan apotema 13, setengah sisi 5, tinggi 12.',{height:pyramidH,volume:pyramidV});
const boxVolumes=[1,2,3,4].map(x=>x*(20-2*x)*(16-2*x));
record(1791,boxVolumes.map(v=>v===Math.max(...boxVolumes)),'Enumerasi seluruh empat opsi layak memastikan optimum diskret, bukan klaim optimum untuk semua x real.',{volumes:boxVolumes});
const netCandidates=[[0,1],[2,1],[1,-1],[4,0]].map(p=>fold([...base.slice(0,5),p]).valid);
record(1792,netCandidates,'Pengujian basis engsel menolak dua blok 2×2 dan strip lima sisi; hanya penutup sisi bawah menghasilkan enam normal berbeda.',{valid:netCandidates});
const designs=[[10,216],[8,270],[10,180]].map(([l,t])=>near(l,Math.hypot(6,8))&&near(t/360*2*Math.PI*l,12*Math.PI));
assert.deepEqual(designs,[true,false,false]);
record(1793,[true,false,false,false],'P memenuhi pelukis 10 dan busur 12π; Q hanya busur yang cocok (tinggi √28); R hanya pelukis yang cocok (radius alas 5).',{designs});
const coneFull=3**2*6/3, level=6+(36-coneFull)/3**2;
record(1794,[4,8,10,12].map(x=>x===level),'Air 36π melebihi ambang kerucut 18π; sisa 18π berada pada penampang tabung 9π.',{coneVolumeOverPi:coneFull,level});
const hyp=Math.sqrt(17**2-2*60), perimeter=17+hyp;
record(1795,[false,true,false,false],'ab=60 dan a+b=17 memberi hipotenusa 13 dan keliling 30. Tanpa jumlah kaki, contoh kaki 5,12 versus 6,10 sama luas tetapi keliling berbeda. Volume, sudut siku-siku, jumlah sisi semuanya redundan.',{hypotenuse:hyp,perimeter,netArea:60+perimeter*10});
const water=3**2*12-2*4/3*3**3;
record(1796,[108,72,36,0].map(x=>near(x,water)),'Diameter 6 membolehkan dua bola ditumpuk dalam tinggi 12. Volume tabung 108π dikurangi dua bola 72π menyisakan air 36π.',{waterOverPi:water});
const removed=2*2*6, remaining=6**3-removed, newSurface=6*6**2-2*2**2+4*2*6;
record(1797,[remaining===192,newSurface===256,newSurface===216-8,removed===24 && removed!==8],'Lubang prisma menembus 6 cm. Dua bukaan menghilangkan 8 cm², empat dinding menambah 48 cm².',{removed,remaining,newSurface});
record(1798,[12*36/3===144,12*12/3===144/3,false,true],'Vlimas=4h terlepas dari proyeksi puncak. Pergeseran horizontal mempertahankan h. Garis pelukis bukan h dan bervariasi; untuk puncak di pusat alas garis ke tengah sisi lebih dari 36 jika h=36.');
const candidates=[];
for(let a=1;a<=64;a++) for(let b=a;b<=64;b++) {const c=64/(a*b); if(Number.isInteger(c)&&c>=b) candidates.push({a,b,c,area:surface(a,b,c)});}
const minArea=Math.min(...candidates.map(v=>v.area));
assert.equal(minArea,96);
record(1799,[surface(4,4,4)===96,surface(2,4,8)===96,minArea===surface(4,4,4),surface(1,8,8)===160],'Enumerasi lengkap semua triple terurut a≤b≤c bulat dengan abc=64 membuktikan minimum global; tidak menggunakan pembahasan soal sebagai oracle.',{candidates,minArea});
const lastH=Math.sqrt(5**2-3**2),lastV=6**2*lastH/3,lastArea=6**2+4*6*5/2;
record(1800,[lastH===4,lastV===60,lastArea===96,near((12**2*(2*lastH)/3)/lastV,8)],'Penampang apotema memberikan tinggi 4, bukan 5; volume 48; luas jaring 96. Skala dua pada semua panjang memberi faktor volume delapan.',{height:lastH,volume:lastV,netArea:lastArea});

export const evidence = checks.map(({kode,truth,proof,values})=>({kode,truth,kunci:truth.map((b,i)=>b?'ABCD'[i]:null).filter(Boolean),proof,values}));
const fields=['kode','topik','tema','difficulty','type','pertanyaan','opsi','kunci','pembahasan','auditOpsi','level','alasanHots','signature'];
assert.equal(rows.length,40);
assert.equal(evidence.length,40);
assert.equal(new Set(rows.map(q=>q.signature)).size,40);
const counts={};
for(let i=0;i<40;i++) {
  const q=rows[i], e=evidence[i];
  assert.equal(q.kode,1761+i);
  assert.equal(e.kode,q.kode);
  assert.deepEqual(Object.keys(q).sort(),[...fields].sort());
  assert.equal(q.topik,'Bangun ruang: jaring-jaring dan volume');
  assert.equal(q.tema,'Geometri dan Pengukuran');
  const difficulty=i<10?'Mudah':i<30?'Sedang':'Sulit';
  const local=i<10?i:i<30?i-10:i-30;
  const expectedType=local<(difficulty==='Sedang'?12:6)?'PG':local<(difficulty==='Sedang'?16:8)?'PGK':'Kategori';
  assert.equal(q.difficulty,difficulty);
  assert.equal(q.type,expectedType);
  assert.equal(q.opsi.length,4);
  assert.equal(new Set(q.opsi).size,4);
  assert.equal(q.auditOpsi.length,4);
  for(const field of ['pertanyaan','pembahasan','alasanHots','signature']) assert(q[field].length>0);
  if(i>=10) { assert(['C4','C5'].includes(q.level)); assert(q.alasanHots.length>65); }
  const expected=q.type==='Kategori'?e.truth.map(b=>b?'Benar':'Salah'):e.kunci;
  assert.deepEqual(q.kunci,expected,`Kunci ${q.kode}`);
  if(q.type==='PG') assert.equal(expected.length,1);
  if(q.type==='PGK') assert(expected.length>=2&&expected.length<4);
  q.auditOpsi.forEach((a,j)=>assert(a.startsWith(e.truth[j]?'Benar:':'Salah:'),`Audit opsi ${q.kode}/${j}`));
  counts[`${difficulty}/${q.type}`]=(counts[`${difficulty}/${q.type}`]??0)+1;
}
console.log(JSON.stringify({status:'LULUS',soal:rows.length,bukti:evidence.length,hots:rows.filter(q=>['C4','C5'].includes(q.level)).length,counts},null,2));
