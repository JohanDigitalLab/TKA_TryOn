import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import spldv from './check-batch03-spldv.mjs';
import fungsi from './check-batch03-fungsi.mjs';
import barisan from './check-batch03-barisan.mjs';

const file=new URL('./batch03.json',import.meta.url);
const raw=readFileSync(file,'utf8');
const data=JSON.parse(raw);
const checks=[...spldv,...fungsi,...barisan];
const fields=['kode','topik','tema','difficulty','type','pertanyaan','opsi','kunci','pembahasan','auditOpsi','level','alasanHots','signature'].sort();
const topics=['Sistem persamaan linear dua variabel','Relasi dan fungsi','Barisan dan deret'];
const letters=['A','B','C','D'];
assert.equal(data.length,120); assert.equal(checks.length,120);
const signatures=new Set(),questions=new Set(),distribution={};
const entries=[];
for(let i=0;i<data.length;i++){
 const q=data[i],c=checks[i],j=i%40;
 assert.equal(q.kode,1481+i); assert.equal(c.kode,q.kode);
 assert.deepEqual(Object.keys(q).sort(),fields);
 assert.equal(q.topik,topics[Math.floor(i/40)]);assert.equal(q.tema,'Aljabar');
 const difficulty=j<10?'Mudah':j<30?'Sedang':'Sulit';
 const pos=j<10?j:j<30?j-10:j-30;
 const pg=difficulty==='Sedang'?12:6, pgk=difficulty==='Sedang'?4:2;
 const type=pos<pg?'PG':pos<pg+pgk?'PGK':'Kategori';
 assert.equal(q.difficulty,difficulty);assert.equal(q.type,type);
 assert.equal(q.opsi.length,4);assert.equal(new Set(q.opsi).size,4);assert.equal(q.auditOpsi.length,4);
 for(const text of [...q.opsi,...q.auditOpsi,q.pertanyaan,q.pembahasan,q.alasanHots,q.signature]) assert(typeof text==='string'&&text.trim().length>0);
 assert(!signatures.has(q.signature));signatures.add(q.signature);
 assert(!questions.has(q.pertanyaan));questions.add(q.pertanyaan);
 assert.equal(c.truth.length,4);assert(c.truth.every(v=>typeof v==='boolean'));assert(c.bukti.length>15);
 const expected=type==='Kategori'?c.truth.map(t=>t?'Benar':'Salah'):letters.filter((_,n)=>c.truth[n]);
 assert.deepEqual(q.kunci,expected,`Kunci ${q.kode}`);
 if(type==='PG')assert.equal(expected.length,1);
 if(type==='PGK')assert(expected.length>=2&&expected.length<=3);
 if(difficulty!=='Mudah')assert(['C4','C5'].includes(q.level));
 q.auditOpsi.forEach((text,n)=>assert(text.startsWith(c.truth[n]?'Benar':'Salah'),`Audit opsi ${q.kode}/${n}`));
 distribution[q.topik]??={}; distribution[q.topik][difficulty]??={PG:0,PGK:0,Kategori:0};distribution[q.topik][difficulty][type]++;
 entries.push({kode:q.kode,topik:q.topik,difficulty,type,level:q.level,status:'LULUS',kunciTerverifikasi:expected,rekalkulasi:c.bukti,opsi:q.opsi.map((opsi,n)=>({huruf:letters[n],opsi,benar:c.truth[n],alasanMatematis:q.auditOpsi[n]})),telaahHots:difficulty==='Mudah'?'Non-HOTS sesuai alokasi':q.alasanHots});
}
const references=JSON.parse(readFileSync(new URL('./batch03-referensi.json',import.meta.url),'utf8'));
assert.equal(references.hasil.length,3);assert(references.hasil.every(r=>r.ok&&r.status===200&&r.tanggalBukti==='2026-12-01'));
for(const r of references.hasil)assert(new Date(r.diaksesPada).getTime()<=fileTime());
function fileTime(){return Date.now();}
const report={batch:'batch03',tanggalBukti:'2026-12-01',diauditPada:new Date().toISOString(),status:'LULUS',jumlahSoal:120,rentangKode:[1481,1600],jumlahOpsiDiaudit:480,jumlahHots:90,distribusi:distribution,sha256:createHash('sha256').update(raw).digest('hex'),metode:'Validasi struktur dan distribusi; rekalkulasi independen per nomor melalui tiga modul pemeriksa; pencocokan 480 nilai kebenaran terhadap kunci dan audit opsi. Telaah tuntutan analisis/evaluasi dicatat per soal, bukan inferensi label otomatis.',catatanOriginalitas:'120 pertanyaan literal individual; tidak menggunakan generator parameter. Keunikan teks dan signature diperiksa dalam batch; bukan klaim pencarian kemiripan seluruh internet.',referensi:'batch03-referensi.json',hasil:entries};
writeFileSync(new URL('./batch03-audit.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({status:report.status,soal:120,opsi:480,hots:90,distribusi:distribution},null,2));
