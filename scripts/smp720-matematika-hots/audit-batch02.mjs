import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
const dir = path.dirname(fileURLToPath(import.meta.url));
const file = path.join(dir, 'batch02.json');
const data = JSON.parse(fs.readFileSync(file, 'utf8'));
const errors = [];
const check = (ok, label) => { if (!ok) errors.push(label); };
// Matriks keputusan hasil telaah matematis editorial per opsi A–D.
// Tidak diturunkan dari kunci atau awalan auditOpsi; 1 berarti opsi benar.
const decisions = [
'1000','1000','0010','0010','0100','0100','1101','1100','1011','1110',
'1000','0010','0100','0010','0100','0010','1000','0100','0100','0100','0010','1000',
'1101','1101','1011','1101','1010','1010','1101','1010',
'0100','0010','0010','0010','0100','0100','1101','1011','1010','0111',
'1000','0010','0100','0010','1000','0100','1010','1100','1101','1101',
'0100','0100','0100','0100','0100','0100','0100','1000','0100','1000','0100','0100',
'1101','1101','1101','1011','1110','1011','1011','1101',
'0100','1000','0100','0100','0100','0100','1101','1101','1010','1101',
'1000','1000','0100','0100','0010','0010','1101','1101','1101','1011',
'1000','0100','0100','0010','0100','1000','1000','0100','1000','1000','1000','1000',
'1101','1101','1101','1101','1101','1101','1101','1101',
'1000','1000','0100','0010','0100','0100','1101','1101','1101','1101'
];
check(data.length === 120, 'Jumlah soal bukan 120');
check(decisions.length === 120, 'Matriks telaah bukan 120');
const required = ['kode','topik','tema','difficulty','type','pertanyaan','opsi','kunci','pembahasan','auditOpsi','level','alasanHots','signature'];
const topics = ['Estimasi','Bentuk aljabar','Persamaan dan pertidaksamaan linear'];
const distribution = {};
const seen = { signature: new Set(), pertanyaan: new Set() };
const review = [];
for (const [i,q] of data.entries()) {
  const id=q.kode;
  check(id===1361+i, `${id}: kode/urutan`);
  check(required.every(k=>Object.hasOwn(q,k)), `${id}: schema`);
  check(Object.keys(q).length===required.length, `${id}: field tambahan/tidak lengkap`);
  const topic=topics[Math.floor(i/40)];
  const local=i%40;
  const difficulty=local<10?'Mudah':local<30?'Sedang':'Sulit';
  const offset=local<10?local:local<30?local-10:local-30;
  const size=difficulty==='Sedang'?20:10;
  const type=offset<size*.6?'PG':offset<size*.8?'PGK':'Kategori';
  check(q.topik===topic && q.difficulty===difficulty && q.type===type, `${id}: distribusi/urutan`);
  check(q.tema===(topic==='Estimasi'?'Bilangan':'Aljabar'),`${id}: tema`);
  check(q.opsi.length===4 && new Set(q.opsi).size===4 && q.auditOpsi.length===4,`${id}: empat opsi/audit`);
  check(q.type==='Kategori'?q.kunci.length===4&&q.kunci.every(k=>['Benar','Salah'].includes(k)):q.kunci.every(k=>'ABCD'.includes(k))&&new Set(q.kunci).size===q.kunci.length&&(q.type==='PG'?q.kunci.length===1:[2,3].includes(q.kunci.length)),`${id}: kardinalitas kunci`);
  check(difficulty==='Mudah'||(['C4','C5'].includes(q.level)&&q.alasanHots.trim().length>0&&!q.alasanHots.startsWith('Bukan HOTS')),`${id}: level/alasan HOTS`);
  for(const key of Object.keys(seen)){check(!seen[key].has(q[key]),`${id}: duplikat ${key}`);seen[key].add(q[key]);}
  const expected=decisions[i];
  const optionReview=q.opsi.map((text,j)=>{
    const benar=expected?.[j]==='1';
    const keyed=q.type==='Kategori'?q.kunci[j]==='Benar':q.kunci.includes('ABCD'[j]);
    const explained=q.auditOpsi[j].startsWith(benar?'Benar:':'Salah:');
    check(benar===keyed,`${id}/${'ABCD'[j]}: kunci berbeda dari telaah`);
    check(explained && q.auditOpsi[j].split(':').slice(1).join(':').trim().length>0,`${id}/${'ABCD'[j]}: alasan opsi tidak konsisten/kosong`);
    return {opsi:'ABCD'[j],teks:text,hasilTelaah:benar?'Benar':'Salah',sesuaiKunci:benar===keyed,alasanMatematis:q.auditOpsi[j]};
  });
  review.push({kode:id,level:q.level,signature:q.signature,jenisTelaah:'Telaah editorial matematis per opsi; pemeriksaan otomatis konsistensi terhadap matriks keputusan independen',opsi:optionReview,alasanHots:q.alasanHots});
  const group=distribution[topic]??={};
  const diff=group[difficulty]??={total:0,PG:0,PGK:0,Kategori:0};
  diff.total++;diff[q.type]++;
}
// Verifikasi numerik terpisah untuk saksi, batas dan keputusan yang rawan.
const numeric = [
['1371 batas atas anggaran',23*19700<460000&&23*20000===460000],
['1373 galat produk simetris',50*50-49*51===1&&49*51-49*50===49],
['1375 tepung tidak cukup',10*.48<5&&11*.48>5],
['1381 luas dan batas bawah tidak memadai',18.8*10.9<205&&18.9*10.9>205],
['1386 galat relatif maksimum',Math.abs(20-19)/19===1/19&&1/21<1/19],
['1392 dua kantong tidak menjamin',20.4*10.4>210&&20.5*10.5<315],
['1393 saksi rasio gagal',98/51<2&&102/49>2],
['1394 batas tercapai dengan 25 biaya ,50 dan total pembulatan 1000',25*Math.round(39.5)===1000&&1000-25*39.5===12.5],
['1396 batas biaya',2.05*80000===164000&&1.95*80000===156000],
['1398 potongan robust dan mustahil',9*1.02<=10&&10*1.02>10&&11*.94>10&&10*.94<=10],
['1400 rasio dan galat',3.95>1.9*2.05&&4.05<2.1*1.95&&3.96/2.04<2],
['1414 model kursi',2*3+2===8&&2*4+2===10],
['1415 diskon perbarang',3*(20000-5000)===3*20000-15000],
['1420 selisih biaya tetap',[0,1,7,100].every(x=>4*(x+2)+3*x-(7*x+6)===2)],
['1427 selisih tidak pernah hilang',[-10,0,2,100].every(x=>(4*x+5)-(4*x-5)===10)],
['1429 pembatalan domain',[-5,0,3,7].every(x=>(x*x-4)/(x-2)===x+2)],
['1432 parameter dua titik',2*2+3===7],
['1433 selisih luas tetap',[5,10,100].every(x=>x*x-(x+4)*(x-4)===16)],
['1434 selisih rasional', [1,2,3].every(x=>Math.abs(((x+1)/x-x/(x+1))-(2*x+1)/(x*(x+1)))<1e-12)],
['1435 maksimum produk',[-6,-1,0,1,6].every(t=>(5+t)*(5-t)===25-t*t)],
['1436 sisa tiga kuadrat',[-5,0,1,9].every(n=>(n-1)**2+n*n+(n+1)**2===3*n*n+2)],
['1440 dua ekstrem',[-8,0,2,6].every(t=>(6+t)**2+(6-t)**2===72+2*t*t&&(6+t)*(6-t)===36-t*t)],
['1452 sepeda maksimum',12000+4*8000<=50000&&12000+5*8000>50000],
['1455 lift maksimum',5*72+5*18===450&&5*72+6*18>450],
['1459 rata-rata bobot',4*72+87===5*75],
['1462 cadangan tangki',140-12*9===32&&140-12*10<32],
['1471 subsidi cadangan',60000+13000*16===268000&&60000+13000*17>268000],
['1473 skor minimum bulat',.4*68+.6*79<75&&.4*68+.6*80>=75],
['1475 robust beban',4*75+15*8===420&&4*75+15*9>420],
['1476 cadangan baterai',100-9-7*10>=16&&100-9-7*11<16],
['1478 laba kapasitas',5000*24-80000<45000&&5000*25-80000===45000],
['1480 kendala aktif',25000+7000*13===116000&&25000+7000*14>116000]
].map(([uji,lulus])=>({uji,lulus}));
for(const t of numeric)check(t.lulus,t.uji);
const references=JSON.parse(fs.readFileSync(path.join(dir,'batch02-referensi.json'),'utf8'));
check(references.tanggalBukti==='2026-12-01'&&references.hasil.every(r=>r.status===200&&r.diaksesPada.startsWith('2026-12-01')&&r.sha256), 'Bukti fetch referensi');
const report={tanggalAudit:new Date().toISOString(),file:'batch02.json',sha256:crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),status:errors.length?'GAGAL':'LULUS',jumlahSoal:data.length,jumlahOpsi:data.length*4,hotsSedangSulit:data.filter(q=>q.difficulty!=='Mudah'&&['C4','C5'].includes(q.level)).length,distribusi:distribution,metodologi:{penulisan:'120 objek soal literal individual; tidak ada pembangkit soal atau variasi angka otomatis',telaah:'Keputusan matematis editorial 480 opsi dituangkan ke matriks literal independen; alasan per opsi dicatat lengkap.',otomatis:'Schema, kode, urutan, proporsi, domain kunci, level, keunikan teks/signature, matriks opsi dan pemeriksaan numerik saksi/batas.',batasan:'Pemeriksaan numerik adalah verifikasi saksi/batas, bukan pembuktian universal; bukti umum dinilai secara editorial dalam pembahasan dan audit opsi. Orisinalitas dinilai dari penulisan baru, bukan deteksi plagiarisme seluruh internet.'},pemeriksaanNumerik:numeric,kesalahan:errors,telaahPerSoal:review};
fs.writeFileSync(path.join(dir,'batch02-audit.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({status:report.status,jumlah:report.jumlahSoal,opsi:report.jumlahOpsi,hots:report.hotsSedangSulit,distribusi:distribution,numerik:numeric.length,errors},null,2));
if(errors.length)process.exitCode=1;
