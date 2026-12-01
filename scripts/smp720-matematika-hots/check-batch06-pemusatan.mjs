import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

// Seluruh perhitungan bukti berasal dari data persoalan, tidak membaca kunci.
const sum = a => a.reduce((s, x) => s + x, 0);
const mean = a => sum(a) / a.length;
const sorted = a => [...a].sort((a, b) => a - b);
const median = a => { const b = sorted(a), n = b.length; return n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2; };
const range = a => Math.max(...a) - Math.min(...a);
const count = (a, x) => a.filter(v => v === x).length;
const modes = a => { const n = Math.max(...a.map(x => count(a, x))); return [...new Set(a)].filter(x => count(a, x) === n); };
const quartiles = a => { const b = sorted(a); return [median(b.slice(0, b.length / 2)), median(b.slice(b.length / 2))]; };
const iqr = a => { const [q1, q3] = quartiles(a); return q3 - q1; };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const fit = (a, m, r) => mean(a) === m && range(a) <= r;
const ordered = a => a.every((x, i) => !i || a[i - 1] <= x);
// Setiap entri memiliki empat uji independen sesuai makna opsi A–D.
export const evidence = [
  (() => { const a = [2,4,4,5,10], m = mean(a); return {kode:1881, truth:[m===4,m===5,m===6,m===10], bukti:`Jumlah ${sum(a)}, n=${a.length}; kandidat mean 4,5,6,10 diuji terhadap ${m}.`}; })(),
  (() => { const a = [12,8,15,9,11], m = median(a); return {kode:1882, truth:[m===8,m===9,m===11,m===12], bukti:`Urutan ${sorted(a)}; median ${m}, dibandingkan satu per satu dengan 8,9,11,12.`}; })(),
  (() => { const a = [36,37,38,37,39,37,38], m = modes(a); return {kode:1883, truth:[m.includes(36),m.includes(37),m.includes(38),m.includes(39)], bukti:`Frekuensi 36–39: ${[36,37,38,39].map(x=>count(a,x))}; modus ${m}.`}; })(),
  (() => { const a = [24,29,26,31,25], r = range(a); return {kode:1884, truth:[r===5,r===6,r===7,r===31], bukti:`Maksimum ${Math.max(...a)}, minimum ${Math.min(...a)}, rentang ${r}; uji 5,6,7,31.`}; })(),
  (() => { const a = [7,3,8,4,6,10], m = median(a); return {kode:1885, truth:[m===5,m===6,m===6.5,m===7], bukti:`Urutan ${sorted(a)}, median ${m}; uji kandidat 5,6,6.5,7.`}; })(),
  (() => { const s = sum([70,80,76]), x = 4*75-s; return {kode:1886, truth:[x===64,x===74,x===75,x===84], bukti:`Total target 300 dikurangi ${s} = ${x}; masing-masing kandidat diuji.`}; })(),
  (() => { const a = [3,5,5,7]; return {kode:1887, truth:[mean(a)===5,median(a)===5,modes(a).includes(7),range(a)===4], bukti:`Mean ${mean(a)}, median ${median(a)}, modus ${modes(a)}, rentang ${range(a)}.`}; })(),
  (() => { const a = [2,4,6,8,10,12,14,16], q = quartiles(a); return {kode:1888, truth:[q[0]===5,q[1]===13,iqr(a)===10,median(a)===8], bukti:`Q1=${q[0]}, Q3=${q[1]}, IQR=${iqr(a)}, median=${median(a)}.`}; })(),
  (() => { const a = [1,2,2,3,7]; return {kode:1889, truth:[mean(a)===3,median(a)===2,modes(a).includes(3),range(a)===6], bukti:`Mean ${mean(a)}, median ${median(a)}, modus ${modes(a)}, rentang ${range(a)}.`}; })(),
  (() => { const a = [4,6,8], b = a.map(x=>x+2); return {kode:1890, truth:[mean(b)===8,median(b)-median(a)===2,range(b)-range(a)===2,range(b)===4], bukti:`Mean baru ${mean(b)}, delta median ${median(b)-median(a)}, delta rentang ${range(b)-range(a)}, rentang baru ${range(b)}.`}; })(),
  (() => { const a = [10,10,12,13,80]; return {kode:1891, truth:[mean(a)===25&&a.every(x=>x===25),median(a)===12&&sorted(a)[2]===12,count(a,80)>a.length/2,range(a)===median(a)], bukti:`A: mean ${mean(a)} tetapi tidak semua 25; B: posisi tengah ${median(a)}; C: 80 hanya ${count(a,80)} dari 5; D: rentang ${range(a)} bukan median.`}; })(),
  (() => { const m = (10*80+30*60)/40; return {kode:1892, truth:[m===70,m===65,m===60,median([80,60])===m], bukti:`Mean berbobot ${m}; A 70 salah, B 65 benar, C 60 salah, D median dua mean ${median([80,60])} tidak sama.`}; })(),
  (() => { const a=[4,5,5,6], b=[2,5,5,8]; return {kode:1893, truth:[mean(b)<=5&&range(b)<range(a),mean(a)===5&&mean(b)===5&&range(a)===2&&range(b)===6,mean(a)===6,median(a)===median(b)&&range(a)===range(b)], bukti:`A tidak memenangkan pemutus rentang; B mean ${mean(a)},${mean(b)} rentang ${range(a)},${range(b)}; C mean A bukan 6; D median sama tidak membuat rentang sama.`}; })(),
  (() => { const a=[6,7,7,8,42], b=[6,7,7,8,9], dm=mean(a)-mean(b), dd=median(a)-median(b); return {kode:1894, truth:[dm===6.6&&dd===6.6,Math.abs(dm-6.6)<1e-9&&dd===0,dm===0&&dd===33,dm===dd], bukti:`Delta mean ${dm}, delta median ${dd}; klaim A dan D menyamakan keduanya, C membalik perubahan, B sesuai.`}; })(),
  (() => { const a=[36,36,...Array(9).fill(37),...Array(5).fill(38),...Array(4).fill(39)], mo=modes(a); return {kode:1895, truth:[mo.includes(mean(a)),mo.includes(39),mo.includes(37)&&count(a,37)===9,new Set([36,37,38,39].map(x=>count(a,x))).size===1], bukti:`Mean ${mean(a)}, modus ${mo}, frekuensi 2,9,5,4. A mean bukan kategori terlaris; B 39 bukan modus; C sah; D permintaan tidak sama.`}; })(),
  (() => { const a=[0,5,5,5,10], b=[0,0,5,10,10]; return {kode:1896, truth:[mean(a)>mean(b),range(b)>range(a),count(a,mean(a))===3&&count(b,mean(b))===1,median(a)!==median(b)], bukti:`Mean ${mean(a)},${mean(b)}; rentang ${range(a)},${range(b)}; hitungan tepat di mean 3,1; median ${median(a)},${median(b)}.`}; })(),
  (() => { const a=[8,9,11,12], ok=x=>fit([...a,x],10,4); const feasible=Array.from({length:21},(_,i)=>i).filter(ok); return {kode:1897, truth:[ok(10),ok(14),ok(6),feasible.length===0], bukti:`Total awal ${sum(a)} memaksa tambahan 10; opsi 10/14/6 menghasilkan mean ${[10,14,6].map(x=>mean([...a,x]))}; solusi ${feasible}.`}; })(),
  (() => { const sample=Array(8).fill(90), low=[...sample,...Array(24).fill(0)], high=[...sample,...Array(24).fill(180)]; return {kode:1898, truth:[median(low)===90&&median(high)===90,median(low)!==median(high),median(low)===45&&median(high)===45,8/32===1/4&&median(low)===median(high)], bukti:`Dua pelengkapan sama-sama menjaga median sampel 90, tetapi median populasi ${median(low)} dan ${median(high)}. A/D kepastian gugur; B kurang bukti sah; C kepastian 45 gugur.`}; })(),
  (() => { const a=[40,60,60,80], b=a.map(x=>x+10); return {kode:1899, truth:[range(b)===30,mean(b)===70&&range(b)===40,median(b)===60,mean(b)===60], bukti:`Baru ${b}, mean ${mean(b)}, median ${median(b)}, rentang ${range(b)}; peningkatan pusat tidak memperkecil jarak.`}; })(),
  (() => { const a=[2,4,6,8], b=[4,4,6,6], success=mean(b)>=mean(a)&&range(b)<range(a); return {kode:1900, truth:[!success&&Math.max(...b)<Math.max(...a),success&&mean(b)===5&&range(a)===6&&range(b)===2,mean(b)===6,median(a)===5&&median(b)===4], bukti:`Target terpenuhi=${success}; mean ${mean(a)}→${mean(b)}, rentang ${range(a)}→${range(b)}, median ${median(a)}→${median(b)}. Maksimum turun bukan kriteria gagal.`}; })(),
  (() => { const a=[1,2,3,4,6,7,8,49], q=quartiles(a); return {kode:1901, truth:[range(a)===iqr(a),q[0]===2.5&&q[1]===7.5&&iqr(a)===5,mean(a)===iqr(a),median(a)===range(a)], bukti:`Rentang ${range(a)}, IQR ${iqr(a)} dengan Q=${q}; mean ${mean(a)}, median ${median(a)}. Hanya B mengukur lebar 50% tengah.`}; })(),
  (() => { const a=[3,4,5], b=[3,4], newDeliveries=0; return {kode:1902, truth:[mean(b)===4,mean(b)<mean(a)&&newDeliveries===0,median(b)<median(a)&&newDeliveries>0,mean(b)===mean(a)], bukti:`A mean baru ${mean(b)} bukan 4; B mean turun tanpa pengiriman baru; C perubahan cakupan bukan perbaikan proses; D mean ${mean(a)} berubah.`}; })(),
  (() => { const a=[3,3,4,5,35]; return {kode:1903, truth:[mean(a)===10&&!a.includes(10),median(a)===4&&!a.every(x=>x===4),a.filter(x=>x>=10).length>a.length/2,modes(a).includes(3)], bukti:`Mean ${mean(a)}, ada nilai 10=${a.includes(10)}; median ${median(a)}, tidak seragam; minimal 10 sebanyak ${a.filter(x=>x>=10).length}; modus ${modes(a)}.`}; })(),
  (() => { const p=[9,10,10,11], q=[8,10,10,12]; return {kode:1904, truth:[fit(p,10,3),median(q)===10&&fit(q,10,3),mean(q)===10&&range(q)>3,mean(p)===mean(q)&&range(p)===range(q)], bukti:`P mean ${mean(p)}, rentang ${range(p)} layak; Q mean ${mean(q)}, median ${median(q)}, rentang ${range(q)} gagal. Mean sama tidak menyamakan stabilitas.`}; })(),
  (() => { const a=[2,4,6,8], b=a.map(x=>2*x); return {kode:1905, truth:[mean(a)===5&&mean(b)===10,median(b)===5,range(a)===6&&range(b)===12,range(b)===6], bukti:`Mean ${mean(a)}→${mean(b)}, median ${median(a)}→${median(b)}, rentang ${range(a)}→${range(b)}; tetapnya urutan tidak menjaga besar jarak.`}; })(),
  (() => { const a=[0,0,70,70,70], both=[...a,...a]; return {kode:1906, truth:[median(a)===70&&mean(both)!==70,mean(both)===42,median(a)===mean(a),mean(both)>70], bukti:`Contoh median ${median(a)}, total dua regu ${sum(both)}, mean ${mean(both)}. A informasi median tidak cukup; B contoh sah; C median tidak sama dengan mean; D >70 dibantah.`}; })(),
  (() => { const total=20*75+10*90, m=total/30, reported=(75+90)/2; return {kode:1907, truth:[20!==10&&reported!==m,m===80,reported>=75&&reported<=90&&reported===m,total===2400&&total/30===m], bukti:`Bobot kelompok 20 dan 10; mean tanpa bobot ${reported}, total ${total}, mean sah ${m}; berada dalam interval tidak cukup.`}; })(),
  (() => { const a=[2,3,3,4,18], b=a.filter(x=>x!==18); return {kode:1908, truth:[median(a)===3&&a.includes(18),a.every(x=>x<=3),range(a)===16,mean(b)<mean(a)], bukti:`Median ${median(a)} tetap bersama maksimum 18; nilai di atas 3 ada ${a.filter(x=>x>3)}; rentang ${range(a)}; hapus lambat menurunkan mean ${mean(a)}→${mean(b)}.`}; })(),
  (() => { const a=[4,4,6,6], b=[1,5,5,9], c=[4,4,4,9]; return {kode:1909, truth:[fit(a,5,4),fit(b,5,4),median(a)===median(b)&&fit(a,5,4)!==fit(b,5,4),Math.min(...a)===Math.min(...c)&&fit(a,5,4)!==fit(c,5,4)], bukti:`A mean ${mean(a)} rentang ${range(a)} layak; B mean ${mean(b)} rentang ${range(b)} gagal, median sama. Aturan minimum bukan ekuivalen: A dan C=${c} minimum 4, namun C mean ${mean(c)} gagal.`}; })(),
  (() => { const a=[4,5,5,6,30], b=[4,5,5,6,5]; return {kode:1910, truth:[mean(a)===10&&mean(b)===5,median(a)-median(b)===5,range(a)===26&&range(b)===2,same(a.slice(0,4),b.slice(0,4))&&mean(a)!==mean(b)], bukti:`Mean ${mean(a)}→${mean(b)}, median ${median(a)}→${median(b)}, rentang ${range(a)}→${range(b)}; empat catatan identik tidak mendukung klaim penghematan mereka.`}; })(),
  (() => { const a=[2,4,8,10], ok=b=>fit(b,6,6), possible=[]; for(let i=0;i<4;i++) for(let x=0;x<=10;x++){const b=[...a];b[i]=x;if(ok(b))possible.push(b);} return {kode:1911, truth:[ok([4,4,8,10]),ok([2,4,8,8]),ok([6,4,8,10]),possible.length===0&&range(a)===8], bukti:`A/B/C mean ${[[4,4,8,10],[2,4,8,8],[6,4,8,10]].map(mean)}; enumerasi 44 penggantian satu posisi memberi ${possible.length} solusi. Total 24 memaksa perubahan nol.`}; })(),
  (() => { const example=[0,6,8,8,8], valid=mean(example)===6&&median(example)===8, top=example.filter(x=>x>=8).length; return {kode:1912, truth:[valid&&top>=3&&sum(example.slice(0,2))<=6,valid&&median(example)===mean(example),top===2,valid&&example[0]===3&&example[1]===3], bukti:`Contoh ${example}: jumlah ${sum(example)}, median ${median(example)}, tiga atas berjumlah ${sum(example.slice(2))}; dua bawah ${example.slice(0,2)} berjumlah 6, tidak harus 3,3.`}; })(),
  (() => { const a=(90*60+10*90)/100, b=(10*55+90*85)/100; return {kode:1913, truth:[a>b,a===63&&b===82,a===75&&b===70,90/100===10/100&&a>b], bukti:`Total A=${a*100}, B=${b*100}; mean ${a},${b}. A unggul perkelompok tetapi bobot dasar 90% versus 10% membalik agregat.`}; })(),
  (() => { const a=[1,2,3,4,6,7,8,9], b=[1,2,3,4,6,7,8,99], provenError=false; return {kode:1914, truth:[iqr(a)===5&&iqr(b)===5&&range(a)===8&&range(b)===98,range(b)===8,iqr(b)-iqr(a)===90,provenError&&same(quartiles(a),quartiles(b))], bukti:`Kuartil ${quartiles(a)} dan ${quartiles(b)}; rentang ${range(a)}→${range(b)}; IQR tetap ${iqr(b)}. Tidak ada bukti kesalahan untuk menghapus 99.`}; })(),
  (() => { const p=[0,5,5,10], q=[4,4,6,6], r=[5,5,5,5], eligible=a=>mean(a)===5&&median(a)===5, min=Math.min(range(p),range(q),range(r)); return {kode:1915, truth:[eligible(p)&&range(p)===min,eligible(q)&&range(q)===min,eligible(r)&&range(r)===0&&r.every(x=>x>=0&&x<=10),range(p)===range(q)&&range(q)===range(r)], bukti:`Semua pusat sah; rentang P/Q/R=${[p,q,r].map(range)}; minimum global 0 karena max ≥ min, dicapai R.`}; })(),
  (() => { const candidates=[[4,4,6,8,8],[3,4,6,8,7],[5,4,6,8,9],[2,4,6,8,6]], ok=a=>mean(a)===6&&range(a)===4&&ordered(a); return {kode:1916, truth:candidates.map(ok), bukti:`A–D jumlah ${candidates.map(sum)}, rentang ${candidates.map(range)}, urutan sah ${candidates.map(ordered)}. Hanya A menjaga jumlah 30, rentang 4, dan urutan.`}; })(),
  (() => { const a=[0,4,6,10,10], b=[6,6,6,6,6], ok=x=>mean(x)===6&&median(x)===6; return {kode:1917, truth:[ok(a)&&!a.every(x=>x===6)&&range(a)!==0,ok(b)&&range(b)===0&&ok(a)&&range(a)!==0,same(sorted(a),sorted(b)),ok(a)&&range(a)===10&&a.every(x=>x>=0&&x<=10)], bukti:`Contoh A mean ${mean(a)} median ${median(a)} rentang ${range(a)}; B mean ${mean(b)} median ${median(b)} rentang ${range(b)}. Frekuensi berbeda; batas rentang skala 10 tercapai.`}; })(),
  (() => { const a=[1,3,7,9], candidates=[[4,3,7,6],[5,3,7,5],[1,5,5,9],[3,3,7,7]], ok=b=>b.filter((x,i)=>x!==a[i]).length===2&&b.every(x=>Number.isInteger(x)&&x>=0&&x<=10)&&fit(b,5,4); return {kode:1918, truth:candidates.map(ok), bukti:`Keempat strategi mengubah tepat dua catatan; total ${candidates.map(sum)}, rentang ${candidates.map(range)}. C mempertahankan ekstrem 1 dan 9, lainnya rentang 4.`}; })(),
  (() => { const a=[5,5,5,5], b=[0,0,10,10], c=[...a,...b], d=[...a,...a]; return {kode:1919, truth:[mean(a)===5&&mean(b)===5&&range(c)!==range(a),mean(c)===5&&sum(a)===20&&sum(b)===20,Math.min(...a)===Math.min(...b),mean(c)===mean(d)&&range(c)!==range(d)], bukti:`Regu total 20,20, rentang 0,10; gabungan mean ${mean(c)} rentang ${range(c)}. Minimum 5 versus 0; alternatif gabungan seragam memiliki mean sama dan rentang ${range(d)}.`}; })(),
  (() => { const a=[40,60,80,90,100], b=a.map(x=>Math.min(100,x+20)), newMeasurements=0; return {kode:1920, truth:[mean(b)-mean(a)===14,median(b)-median(a)===20,range(a)===60&&range(b)===40&&newMeasurements===0,a.every((x,i)=>a.every((y,j)=>x-y===b[i]-b[j]))], bukti:`Total ${sum(a)}→${sum(b)}, mean ${mean(a)}→${mean(b)}, median ${median(a)}→${median(b)}, rentang ${range(a)}→${range(b)}. Selisih dua teratas 10→0; perubahan hanya aturan skor, bukan pengukuran kemampuan baru.`}; })()
];

export function validate() {
  const questions = JSON.parse(readFileSync(new URL('./batch06-pemusatan.json', import.meta.url), 'utf8'));
  const schema = JSON.parse(readFileSync(new URL('./batch01.json', import.meta.url), 'utf8'));
  const refs = JSON.parse(readFileSync(new URL('./batch06-referensi.json', import.meta.url), 'utf8'));
  assert.equal(refs.tanggal, '2026-12-01');
  assert.equal(refs.referensi.length, 3);
  refs.referensi.forEach(r => { assert.equal(r.status, 200); assert.equal(r.berhasil, true); assert.match(r.waktuAkses, /^2026-12-01T/); });
  assert.equal(questions.length, 40);
  assert.equal(evidence.length, 40);
  assert.equal(new Set(evidence.map(e=>e.kode)).size, 40);
  assert.equal(new Set(questions.map(q=>q.signature)).size, 40);
  assert.equal(new Set(questions.map(q=>q.pertanyaan)).size, 40);
  const letters = ['A','B','C','D'];
  let opsiDiperiksa = 0;
  questions.forEach((q, i) => {
    const label = `kode ${q.kode}`;
    assert.equal(q.kode, 1881+i, label);
    assert.deepEqual(Object.keys(q).sort(), Object.keys(schema.find(s=>s.type===q.type)).sort(), `${label}: schema persis`);
    assert.equal(q.topik, 'Ukuran pemusatan dan penyebaran');
    assert.equal(q.tema, 'Data dan Peluang');
    assert.equal(q.difficulty, i<10?'Mudah':i<30?'Sedang':'Sulit');
    const local=i<10?i:i<30?i-10:i-30, pg=i>=10&&i<30?12:6, pgk=i>=10&&i<30?4:2;
    assert.equal(q.type,local<pg?'PG':local<pg+pgk?'PGK':'Kategori', label);
    for (const field of ['pertanyaan','pembahasan','alasanHots','signature']) assert.ok(typeof q[field]==='string'&&q[field].trim().length>8, `${label}: ${field}`);
    if (i>=10) { assert.ok(['C4','C5'].includes(q.level), `${label}: HOTS`); assert.ok(!q.alasanHots.startsWith('Bukan HOTS')); }
    else assert.ok(['C2','C3'].includes(q.level));
    assert.equal(q.opsi.length,4,label);
    assert.equal(new Set(q.opsi).size,4,label);
    assert.equal(q.auditOpsi.length,4,label);
    const e=evidence[i];
    assert.equal(e.kode,q.kode);
    assert.equal(e.truth.length,4);
    assert.ok(e.truth.every(t=>typeof t==='boolean'));
    assert.ok(typeof e.bukti === 'string' && e.bukti.length > 25, `${label}: bukti rekalkulasi`);
    e.truth.forEach((t,j)=>{ assert.ok(q.auditOpsi[j].startsWith(t?'Benar:':'Salah:'), `${label}: audit opsi ${letters[j]}`); opsiDiperiksa++; });
    const derived=q.type==='Kategori'?e.truth.map(t=>t?'Benar':'Salah'):letters.filter((_,j)=>e.truth[j]);
    assert.deepEqual(q.kunci,derived,`${label}: kunci vs rekalkulasi independen`);
    if(q.type==='PG') assert.equal(derived.length,1,label);
    if(q.type==='PGK') assert.ok([2,3].includes(derived.length),label);
    if(q.type==='Kategori') assert.equal(derived.length,4,label);
  });
  assert.equal(opsiDiperiksa,160);
  return {status:'LULUS',soal:questions.length,kode:'1881–1920',opsiDiperiksa,hots:questions.filter(q=>['C4','C5'].includes(q.level)).length,distribusi:{Mudah:{PG:6,PGK:2,Kategori:2},Sedang:{PG:12,PGK:4,Kategori:4},Sulit:{PG:6,PGK:2,Kategori:2}},referensiHTTP200:refs.referensi.length};
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log(JSON.stringify(validate(),null,2));
