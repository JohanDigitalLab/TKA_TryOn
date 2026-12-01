import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

// Setiap fungsi merekalkulasi empat klaim dari data soal, tanpa membaca kunci.
const sum = a => a.reduce((s,x)=>s+x,0);
const near = (a,b) => Math.abs(a-b)<1e-9;
const eq = (a,b) => JSON.stringify(a)===JSON.stringify(b);
const checks = [
  {kode:1841,bukti:'Maksimum frekuensi 12,18,15 adalah 18 dan terletak pada Selasa.',run:()=>{const a=[12,18,15],m=Math.max(...a);return [a[0]===m,a[1]===m,a[2]===m,new Set(a).size===1];}},
  {kode:1842,bukti:'Jumlah moda 40, sektor sepeda dihitung dari 12/40 kali 360 derajat.',run:()=>{const angle=12/sum([8,12,20])*360;return [72,90,108,120].map(x=>near(x,angle));}},
  {kode:1843,bukti:'Tujuh gambar karung dikalikan legenda empat kilogram menghasilkan 28 kilogram.',run:()=>[11,21,24,28].map(x=>x===7*4)},
  {kode:1844,bukti:'Frekuensi siswa adalah 3,5,2; penjumlahan frekuensi menghasilkan sepuluh, bukan jumlah label nilai.',run:()=>[10,15,70,210].map(x=>x===sum([3,5,2]))},
  {kode:1845,bukti:'Enam pengukuran tinggi adalah deret waktu, bukan kategori bagian keseluruhan; urutan dan legenda harus dipertahankan.',run:()=>{const weeks=[1,2,3,4,5,6];const temporal=weeks.every((x,i)=>i===0||x>weeks[i-1]);const designs=[{ordered:false,part:true,legend:true},{ordered:true,part:false,legend:true},{ordered:false,part:false,legend:false},{ordered:false,part:false,legend:true}];return designs.map(d=>temporal&&d.ordered&&!d.part&&d.legend);}},
  {kode:1846,bukti:'Frekuensi biru 15 dibagi total warna 30 menghasilkan lima puluh persen.',run:()=>[15,30,50,60].map(x=>near(x,15/sum([9,15,6])*100))},
  {kode:1847,bukti:'Total buah tiga puluh, selisih apel dan jeruk empat; mangga enam bukan separuh dan apel maksimum.',run:()=>{const a=14,j=10,m=6,n=a+j+m;return [n===30,a-j===4,m===n/2,j===Math.max(a,j,m)];}},
  {kode:1848,bukti:'Sektor olahraga setengah dari empat puluh, sektor seni dan sains masing-masing seperempat.',run:()=>{const counts=[180,90,90].map(x=>x/360*40);return [counts[0]===20,counts[1]===20,counts[2]===10,counts[1]===counts[2]];}},
  {kode:1849,bukti:'Pengunjung total enam puluh, maksimum Selasa, selisih Selasa-Senin lima dan bagian Senin sepertiga.',run:()=>{const [a,b,c]=[20,25,15],n=a+b+c;return [n===60,c===Math.max(a,b,c),b-a===5,a===n/2];}},
  {kode:1850,bukti:'Frekuensi saudara 4,8,6,2 berjumlah dua puluh, maksimum delapan, tiga saudara berfrekuensi dua.',run:()=>{const f=[4,8,6,2],n=sum(f);return [n===20,Math.max(...f)===8,f[3]===6,near(f[0]/n,.2)];}},
  {kode:1851,bukti:'Rasio asli 100/80=1,25 sedangkan rasio tinggi terpotong 30/10=3; kenaikan data asli hanya 25 persen.',run:()=>{const old=80,now=100,base=70,growth=(now-old)/old;return [now/old===3,near(growth,.25)&&(now-base)/(old-base)!==now/old,near(growth,-.2)&&now<old,now-old===70];}},
  {kode:1852,bukti:'Tingkat hadir dihitung memakai penyebut masing-masing: 27/30=90 persen dan 32/40=80 persen.',run:()=>{const rate=[27/30,32/40];const designs=[{v:[27,32],den:false,groups:true},{v:[59],den:false,groups:false},{v:[.9,.8],den:true,groups:true},{v:[1,1],den:true,groups:true}];return designs.map(d=>d.den&&d.groups&&eq(d.v,rate));}},
  {kode:1853,bukti:'Tujuh puluh pilihan dari lima puluh siswa memberi total persentase 140; pilihan ganda bukan partisi responden.',run:()=>{const n=50,choices=sum([30,25,15]),ratio=choices/n;return [ratio>1,near(ratio,1),choices-n===0,choices===n];}},
  {kode:1854,bukti:'Nilai Selasa tidak tersedia; nol dan interpolasi 22 adalah asumsi baru, sedangkan Senin tetap observasi valid.',run:()=>{const observed=[20,null,24],missing=observed[1]===null,guess=(observed[0]+observed[2])/2;return [!missing&&observed[1]===0,!missing&&observed[1]===guess,observed[0]===null,missing];}},
  {kode:1855,bukti:'Lebar interval lima dan sepuluh memberi kerapatan 2,4 dan 1,8; hanya tinggi kerapatan mempertahankan luas 12 dan 18.',run:()=>{const widths=[5,10],f=[12,18],d=f.map((x,i)=>x/widths[i]);return [eq(f.map((x,i)=>x*widths[i]),f),eq(d,[2.4,1.8])&&d[0]>d[1],eq(widths.map((x,i)=>x*widths[i]),f),d[0]===d[1]];}},
  {kode:1856,bukti:'Proporsi responden 72/90=80 persen sah, tetapi 90 anggota grup khusus bukan sampel acak dari 600 siswa.',run:()=>{const n=600,respond=90,yes=72,random=false;const valid=near(yes/respond,.8);return [valid&&random,yes/n===.8&&respond===n,valid&&!random,respond===n];}},
  {kode:1857,bukti:'Tiga kandidat memiliki empat puluh suara; menambah empat tidak memilih memberi partisi lengkap empat puluh empat.',run:()=>{const votes=[18,12,10],n=44,absent=4;return [sum(votes)+absent===n,sum(votes)===n,sum(votes)+absent===n&&votes[0]+absent===18,near(votes[2]/n,.1)];}},
  {kode:1858,bukti:'Februari 0,25 juta dikonversi menjadi 250 ribu; terhadap 200 ribu kenaikannya 25 persen, bukan penurunan.',run:()=>{const jan=200,feb=.25*1000,unitJan='ribu',unitFeb='juta';return [feb<jan,unitJan===unitFeb,jan/1000===200,feb===250&&near((feb-jan)/jan,.25)];}},
  {kode:1859,bukti:'Enumerasi bilangan bulat 40 sampai 70 memastikan rancangan 40-49,50-59,60-70 menutup setiap skor tepat sekali.',run:()=>{const scores=Array.from({length:31},(_,i)=>40+i);const covers=intervals=>scores.every(x=>intervals.filter(([a,b])=>x>=a&&x<=b).length===1);return [covers([[40,50],[50,60],[60,70]]),covers([[40,49],[50,59],[60,70]]),scores.filter(x=>x!==50&&x!==60).length===scores.length,covers([[40,50],[50,60],[60,70]])];}},
  {kode:1860,bukti:'Transisi bazar adalah +40,-40,+40; pasangan hari kedua-ketiga memberikan kontra-contoh klaim selalu naik.',run:()=>{const v=[40,80,40,80];const delta=v.slice(1).map((x,i)=>x-v[i]);const candidatePairs=[[v[0],v[3]],[sum(v),sum(v)],[v[1],v[2]],[sum(v)/4,sum(v)/4]];return candidatePairs.map(([a,b])=>b<a&&delta.some(x=>x<0));}},
  {kode:1861,bukti:'Tingkat cacat P enam per tiga ratus adalah dua persen dan Q empat per seratus empat persen; jumlah mentah tidak setara.',run:()=>{const p=6/300,q=4/100;return [near(p,.02)&&near(q,.04)&&p<q,q<p,p===q,p===0];}},
  {kode:1862,bukti:'Jumlah label asli 39,6+35,6+24,8 tepat seratus; pembulatan terpisah menghasilkan 40+36+25=101.',run:()=>{const raw=[39.6,35.6,24.8],total=sum(raw),rounded=sum(raw.map(Math.round));return [near(total,101),near(sum(raw.slice(0,2)),100),near(total,rounded),near(total,100)&&rounded===101];}},
  {kode:1863,bukti:'Kunjungan naik setengah, tetapi ikon dengan dua sisi dikali 1,5 memiliki luas 2,25 kali; batang lebar tetap menjaga rasio.',run:()=>{const r=90/60,area=1.5*1.5;const barAreaRatio=(90*1)/(60*1);return [near(r-1,.5),near(area-1,.5),near(area,2.25)&&area>r,near(barAreaRatio,r)];}},
  {kode:1864,bukti:'Komposisi tingkat 200:100 atau 2:1 membutuhkan alokasi 20:10 dari tiga puluh; alokasi sama menghasilkan komposisi berbeda.',run:()=>{const population=[200,100],n=sum(population),alloc=population.map(x=>30*x/n);const coverageOSIS=false,coverageOwners=false;return [eq(alloc,[20,10]),coverageOSIS,15/30!==population[0]/n,coverageOwners];}},
  {kode:1865,bukti:'Teater unggul dalam jumlah 24 lawan 18 tetapi tingkatnya 80 persen di bawah sains 90 persen; penyebut menjaga konteks.',run:()=>{const count=[18,24],den=[20,30],rate=count.map((x,i)=>x/den[i]);return [count[1]>count[0],rate[1]>rate[0],near(rate[0],.9)&&near(rate[1],.8),den[0]!==den[1]];}},
  {kode:1866,bukti:'Lima peristiwa kunjungan memiliki tiga identitas berbeda; deduplikasi valid untuk orang tetapi tidak untuk peristiwa.',run:()=>{const ids=['A01','A02','A01','A03','A02'],events=ids.length,people=new Set(ids).size;return [events===5,people===3,events===3,people===5];}},
  {kode:1867,bukti:'Gabungan olahraga 24+20-10=34; partisi eksklusif 14,10,10,6 lengkap dan irisan tidak boleh dijadikan sektor ganda.',run:()=>{const n=40,f=24,v=20,both=10,u=f+v-both;return [both>0,u===34,n-u===6,(f-both)+(v-both)+both===n];}},
  {kode:1868,bukti:'Penjawab enam puluh memiliki 54 puas; seluruh seratus undangan memiliki batas kepuasan 54 hingga 94 persen.',run:()=>{const yes=54,no=6,missing=40,n=yes+no+missing,lo=yes/n,hi=(yes+missing)/n;return [near(yes/(yes+no),.9),near(lo,.9)&&near(hi,.9),near(lo,.54),near(hi,1)];}},
  {kode:1869,bukti:'Selisih pohon 20 lalu 24 tidak sama, rasio kenaikan sama 20 persen; interpolasi ujung di tengah 122 bukan 120.',run:()=>{const [a,b,c]=[100,120,144],d=[b-a,c-b];return [d[0]===d[1],near(d[0]/a,.2)&&near(d[1]/b,.2),(a+c)/2===b,d[1]>d[0]];}},
  {kode:1870,bukti:'Pembulatan 4,9;5,1;5 menjadi lima ikon semuanya; data asli tetap menunjukkan maksimum 51 dan selisih dua.',run:()=>{const values=[49,51,50],icons=values.map(x=>Math.round(x/10));return [icons.every(x=>x===5),new Set(icons).size===values.length,new Set(icons).size<new Set(values).size,values[1]-values[0]===2];}},
  {kode:1871,bukti:'A memiliki tingkat 60 dan 90 persen sedangkan B 70 dan 93,33 persen; total A81 lebih tinggi dari B77 karena bobot mahir 70 lawan30.',run:()=>{const a=[18/30,63/70],b=[49/70,28/30],at=(18+63)/100,bt=(49+28)/100;return [a.every((x,i)=>x>b[i]),b.every((x,i)=>x>a[i])&&at>bt&&70/100>30/100,near(at,.6),70===30];}},
  {kode:1872,bukti:'Sepuluh tanaman kelas terakhir pasti memenuhi ambang; dari dua belas di kelas tengah nol hingga semua dapat memenuhi.',run:()=>{const possible=Array.from({length:13},(_,mid)=>10+mid),lo=Math.min(...possible),hi=Math.max(...possible);return [possible.every(x=>x===16),possible.every(x=>x===22),lo===10&&hi===22,possible.every(x=>x<=10)];}},
  {kode:1873,bukti:'Kendala total delapan puluh dan jumlah tetap bus28,jalan20 memaksa sepeda32; label jalan harus25 persen.',run:()=>{const n=80,bus=28,walk=20,bike=n-bus-walk;const valid=(b,c,w,labels,total)=>b===bus&&w===walk&&total===n&&b+c+w===total&&[b,c,w].every((x,i)=>near(x/total*100,labels[i]));return [valid(28,32,20,[35,40,30],80),valid(24,32,24,[30,40,30],80),valid(28,32,20,[35,40,30],84),valid(bus,bike,walk,[35,40,25],80)];}},
  {kode:1874,bukti:'Tingkat sampel asrama80 dan nonasrama30 persen dibobot populasi100 dan300 memberi estimasi170/400=42,5 persen.',run:()=>{const r=[32/40,12/40],w=[100,300],estimate=sum(r.map((x,i)=>x*w[i]))/sum(w);return [.425,.55,.8,.3].map(x=>near(x,estimate));}},
  {kode:1875,bukti:'Lebar interval4,6,2 dan frekuensi8,18,10 memberi tinggi2,3,5; hanya kerapatan menjaga luas dan maksimum ada di kelas terakhir.',run:()=>{const w=[4,6,2],f=[8,18,10];const valid=(h,maxIndex)=>eq(h.map((x,i)=>x*w[i]),f)&&h[maxIndex]===Math.max(...h);return [valid([8,18,10],1),valid([2,3,5],2),valid([4,6,2],1),valid([2,3,5],0)];}},
  {kode:1876,bukti:'Energi turun20 persen namun per jam tetap10; rasio batang dari75 tidak sama rasio energi dan penurunan jam menjadi perancu.',run:()=>{const before=100,after=80,h1=10,h2=8,drop=(before-after)/before,perHourDrop=1-(after/h2)/(before/h1),trueRatio=after/before,cutRatio=(after-75)/(before-75);return [near(drop,.8)&&perHourDrop>0,near(perHourDrop,.2),near(drop,.2)&&near(perHourDrop,0)&&!near(trueRatio,cutRatio),before-after===0];}},
  {kode:1877,bukti:'Gabungan peserta53; hanya seni23, hanya olahraga18, irisan12 dan tidak keduanya7 menjadi partisi enam puluh.',run:()=>{const n=60,s=35,o=30,b=12,u=s+o-b,parts=[s-b,o-b,b,n-u];return [s+o+b>n&&b>0,eq(parts,[23,18,12,7])&&sum(parts)===n,u===53,n-u===0];}},
  {kode:1878,bukti:'Dukungan dapat berkisar49 hingga99 dari120 keluarga, sehingga skenario minimum membantah jaminan mayoritas seluruh keluarga.',run:()=>{const n=120,y=49,no=21,m=n-y-no,possible=Array.from({length:m+1},(_,x)=>(y+x)/n),lo=Math.min(...possible),hi=Math.max(...possible);return [near(lo,49/120),lo>.5&&near(y/(y+no),.7),near(hi,99/120)&&near(hi,.825),possible.every(x=>near(x,.7))];}},
  {kode:1879,bukti:'K unggul80>70 dan60>50 persen per tingkat, tetapi kedua total26/40=65 persen; agregasi menutupi perbedaan.',run:()=>{const k=[8/10,18/30],l=[21/30,5/10],kt=(8+18)/40,lt=(21+5)/40;const differs=k.some((x,i)=>!near(x,l[i]));return [k.every((x,i)=>x>l[i]),near(kt,.65)&&near(lt,.65),near(kt,lt)&&!differs,differs&&near(kt,lt)];}},
  {kode:1880,bukti:'Penjumlahan transaksi menghasilkan roti3,susu6 dan pembeli2,3; unit eksklusif tetapi pembeli produk tumpang tindih.',run:()=>{const transactions=[[2,1],[1,3],[0,2]],units=[0,1].map(i=>sum(transactions.map(t=>t[i]))),buyers=[0,1].map(i=>transactions.filter(t=>t[i]>0).length),n=transactions.length;const overlap=transactions.some(t=>t.every(x=>x>0));return [eq(units,[3,6])&&sum(units)===9,eq(buyers,[2,3])&&n===3,sum(buyers)===n&&!overlap,near(buyers[1]/buyers[0],3/2)&&near(units[1]/units[0],6/3)&&!near(buyers[1]/buyers[0],units[1]/units[0])];}}
];

export const evidence = checks.map(({kode,bukti,run})=>({kode,truth4:run(),bukti}));

export function validate(data=JSON.parse(readFileSync(new URL('./batch06-penyajian.json',import.meta.url),'utf8'))) {
  const fields=['kode','topik','tema','difficulty','type','pertanyaan','opsi','kunci','pembahasan','auditOpsi','level','alasanHots','signature'];
  assert.equal(data.length,40); assert.equal(evidence.length,40);
  const signatures=new Set(),questions=new Set(),counts={};
  for(let i=0;i<40;i++) {
    const q=data[i],e=evidence[i],fresh=checks[i].run();
    assert.deepEqual(fresh,e.truth4,`Rekalkulasi ${e.kode}`);
    assert.equal(fresh.length,4); assert.ok(fresh.every(x=>typeof x==='boolean'));
    assert.equal(q.kode,1841+i);assert.equal(e.kode,q.kode);
    assert.deepEqual(Object.keys(q),fields,`Schema ${q.kode}`);
    assert.equal(q.topik,'Penyajian data');assert.equal(q.tema,'Data dan Peluang');
    const difficulty=i<10?'Mudah':i<30?'Sedang':'Sulit';
    const p=i<10?i:i<30?i-10:i-30,pg=difficulty==='Sedang'?12:6,pgk=difficulty==='Sedang'?4:2;
    const type=p<pg?'PG':p<pg+pgk?'PGK':'Kategori';
    assert.equal(q.difficulty,difficulty);assert.equal(q.type,type);
    assert.equal(q.opsi.length,4);assert.equal(new Set(q.opsi).size,4);assert.equal(q.auditOpsi.length,4);
    const expected=type==='Kategori'?fresh.map(x=>x?'Benar':'Salah'):fresh.flatMap((x,j)=>x?[String.fromCharCode(65+j)]:[]);
    assert.deepEqual(q.kunci,expected,`Kunci terhadap bukti independen ${q.kode}`);
    if(type==='PG')assert.equal(expected.length,1);
    if(type==='PGK')assert.ok(expected.length===2||expected.length===3);
    if(type==='Kategori')assert.equal(expected.length,4);
    q.auditOpsi.forEach((text,j)=>{assert.ok(text.startsWith(fresh[j]?'Benar:':'Salah:'),`Audit ${q.kode}/${j}`);assert.ok(text.length>15);});
    for(const f of ['pertanyaan','pembahasan','alasanHots','signature'])assert.ok(typeof q[f]==='string'&&q[f].trim().length>0);
    assert.ok(e.bukti.length>40);
    if(difficulty!=='Mudah')assert.ok(['C4','C5'].includes(q.level),`HOTS ${q.kode}`);
    assert.ok(!signatures.has(q.signature));signatures.add(q.signature);
    assert.ok(!questions.has(q.pertanyaan));questions.add(q.pertanyaan);
    const group=`${difficulty}/${type}`;counts[group]=(counts[group]??0)+1;
  }
  assert.deepEqual(counts,{'Mudah/PG':6,'Mudah/PGK':2,'Mudah/Kategori':2,'Sedang/PG':12,'Sedang/PGK':4,'Sedang/Kategori':4,'Sulit/PG':6,'Sulit/PGK':2,'Sulit/Kategori':2});
  // Uji negatif: perubahan kunci/audit wajib ditolak; rekalkulasi tidak berubah.
  const result={valid:true,jumlah:40,kode:[1841,1880],rekalkulasiOpsi:160,hots:30,counts};
  return result;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(validate(),null,2));
  const original=JSON.parse(readFileSync(new URL('./batch06-penyajian.json',import.meta.url),'utf8'));
  for(let i=0;i<original.length;i++) {
    const changed=structuredClone(original);
    changed[i].kunci=changed[i].type==='Kategori'?['Salah','Salah','Salah','Salah']:['A','B','C','D'];
    assert.throws(()=>validate(changed),undefined,`Mutasi kunci ${changed[i].kode} harus ditolak`);
  }
  console.log('LULUS: 40 soal, 160 truth4 independen, distribusi tepat, dan 40 mutasi kunci ditolak.');
}
