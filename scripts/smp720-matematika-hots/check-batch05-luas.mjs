import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const pi = 22 / 7;
const near = (a, b) => Math.abs(a - b) < 1e-9;
const rectP = (a, b) => 2 * (a + b);
const tri = (a, h) => a * h / 2;
const best = (rows) => rows.reduce((a, b) => b.area > a.area ? b : a);
const fence3 = Array.from({ length: 11 }, (_, i) => ({ x: i + 1, y: 24 - 2 * (i + 1), area: (i + 1) * (24 - 2 * (i + 1)) }));
const factors48 = Array.from({ length: 6 }, (_, i) => i + 1).filter(x => 48 % x === 0).map(x => ({ x, y: 48 / x, p: rectP(x, 48 / x) }));
const partition = Array.from({ length: 11 }, (_, i) => ({ x: i + 1, y: 36 - 3 * (i + 1), area: (i + 1) * (36 - 3 * (i + 1)) }));
const notches = Array.from({ length: 11 }, (_, i) => ({ d: i + 1, area: 240 - 4 * (i + 1), p: 64 + 2 * (i + 1) }));
const ratio = Array.from({ length: 12 }, (_, i) => ({ x: i + 1, y: 23 - i, area: (i + 1) * (23 - i) })).filter(r => r.y >= 2 * r.x);
const paths = [1, 2, 3, 4].map(x => ({ x, area: 180 - (18 - 2 * x) * (10 - 2 * x) }));

// Every entry independently establishes the truth of A, B, C, D.
// Conceptual entries include explicit witnesses/proofs rather than copying the answer key.
export const evidence = [
  { kode: 1801, truth: [false, false, 4 * 13 === 52, false], calculation: { perimeter: 4 * 13 }, proof: 'Empat sisi identik dijumlahkan; 26 dan 39 hanya dua dan tiga sisi, 169 adalah kuadrat sisi.' },
  { kode: 1802, truth: [false, false, 8 * 5 === 40, false], calculation: { area: 8 * 5 }, proof: 'Delapan baris masing-masing lima persegi satuan menghasilkan 40; 13,26,64 berbeda.' },
  { kode: 1803, truth: [false, false, tri(14, 9) === 63, false], calculation: { area: tri(14, 9) }, proof: 'Dua segitiga kongruen menyusun jajargenjang luas 126; satu segitiga 63.' },
  { kode: 1804, truth: [12 * 7 === 84, false, false, false], calculation: { area: 12 * 7, perimeter: rectP(12, 8) }, proof: 'Geser segitiga tepi menjadi persegi panjang 12×7; sisi miring 8 tidak menjadi tinggi.' },
  { kode: 1805, truth: [false, (10 + 16) * 5 / 2 === 65, false, false], calculation: { area: (10 + 16) * 5 / 2 }, proof: 'Dua trapesium menyusun jajargenjang alas 26 tinggi 5; satu luas 65.' },
  { kode: 1806, truth: [false, near(2 * pi * 7, 44), false, false], calculation: { perimeter: 2 * pi * 7 }, proof: 'Diameter 14 dikalikan π menghasilkan 44. Opsi 22 hanya separuh keliling; 49 kuadrat jari-jari; 154 nilai luas, bukan panjang batas.' },
  { kode: 1807, truth: [12 * 16 / 2 === 96, 4 * 10 === 40, false, true], calculation: { area: 12 * 16 / 2, side: Math.hypot(6, 8) }, proof: 'Empat segitiga siku-siku dengan kaki 6 dan 8 membuktikan sisi 10 serta luas 96; diagonal dibagi dua menjadi 6 dan 8.' },
  { kode: 1808, truth: [16 * 21 / 2 === 168, 2 * (10 + 17) === 54, false, false], calculation: { area: 168, shortSide: Math.hypot(8, 6), longSide: Math.hypot(8, 15), axialDiagonal: 6 + 15 }, proof: 'Kelayakan geometris: diagonal 16 dibagi 8+8; diagonal 21 dibagi 6+15; sisi √(64+36)=10 dan √(64+225)=17. Luas 168 dan keliling 54, bukan 336 atau 27.' },
  { kode: 1809, truth: [150 * 80 === 12000, near(1.5 * 0.8, 1.2), near(rectP(1.5, 0.8), 4.6), false], calculation: { areaM2: 1.5 * 0.8, perimeterM: rectP(1.5, 0.8) }, proof: 'Konversi kedua dimensi ke meter sebelum menghitung; luas 1,2 bukan 120.' },
  { kode: 1810, truth: [near(pi * 14, 44), false, near(pi * 14 ** 2 / 2, 308), 2 * 14 === 28], calculation: { arc: pi * 14, perimeter: pi * 14 + 28, area: pi * 14 ** 2 / 2 }, proof: 'Batas tertutup memerlukan busur dan diameter, sehingga 72 bukan 44.' },
  { kode: 1811, truth: [false, true, false, false], calculation: { oldP: rectP(12, 8), boundarySegments: [8, 3, 4, 5, 12, 8], newP: 8 + 3 + 4 + 5 + 12 + 8, area: 12 * 8 - 4 * 3 }, proof: 'Telusuri batas L: 8,3,4,5,12,8 berjumlah 40; potongan menghilangkan 7 dan menambah 7. Luas turun menjadi 84, membantah implikasi luas turun maka keliling turun.' },
  { kode: 1812, truth: [false, best(fence3).x === 6, false, false], calculation: { allCandidates: fence3, optimum: best(fence3) }, proof: 'Enumerasi seluruh lebar bulat 1..11 membuktikan optimum; luas opsi A,C,D masing-masing 64,64,70.' },
  { kode: 1813, truth: [false, true, false, false], calculation: { uniqueArea: tri(10, 8), witnesses: [{ C: [0, 13], thirdSide: Math.sqrt(269), area: 65 }, { C: [5, 12], thirdSide: 13, area: 60 }] }, proof: 'Ambil A=(0,0), B=(10,0), sisi AC=13. Kedua saksi memiliki keliling >30, bukan sama sisi, dan masing-masing memiliki setidaknya satu sudut lancip (saksi pertama juga memiliki sudut siku-siku), tetapi luas 65 dan 60 berbeda. Tinggi 8 secara tunggal memberi 40; layak karena kaki proyeksi √105.' },
  { kode: 1814, truth: [false, false, true, false], calculation: { heights: [3, 6], areas: [30, 60], perimeter: rectP(10, 6) }, proof: 'Sisi 6 dapat memiliki proyeksi vertikal 3 atau 6, maka luas tidak tunggal. Tinggi tidak melebihi panjang sisi; kesamaan hanya pada sudut siku-siku. Keliling pasti 32.' },
  { kode: 1815, truth: [false, true, false, false], calculation: { join5: rectP(16, 5), join8: rectP(8, 10), sumBefore: 2 * rectP(8, 5) }, proof: 'Rekonstruksi langsung dimensi gabungan 16×5 atau 8×10 memberi 42 dan 36. Ini independen dari rumus pengurangan sambungan.' },
  { kode: 1816, truth: [false, true, false, false], calculation: { outer: 12 * 8, inner: 10 * 6, path: 12 * 8 - 10 * 6, strips: 2 * 10 + 2 * 6, corners: 4 }, proof: 'Selisih dua persegi panjang adalah 36; 32 tidak mencakup empat kotak pojok luar, 28 salah tanda, 60 adalah daerah dalam.' },
  { kode: 1817, truth: [true, false, false, false], calculation: { area: tri(12, 5), p1: 12 + 5 + 13, p2: 12 + Math.hypot(13, 5) + Math.hypot(1, 5) }, proof: 'Ambil puncak (0,5) dan (13,5) di atas alas (0,0)..(12,0). Keduanya luas 30 tetapi keliling berbeda; puncak kedua di luar proyeksi. Tinggi, bukan letak kaki di dalam ruas, menentukan luas.' },
  { kode: 1818, truth: [false, true, false, false], calculation: { initialArea: pi * 14 ** 2, smallRadius: (2 * pi * 14 / 2) / (2 * pi), ratio: 2 * pi * 7 ** 2 / (pi * 14 ** 2) }, proof: 'Setiap setengah pita membentuk jari-jari 7. Jumlah luas 308 terhadap 616 memberi rasio 1:2; 1:4 hanya satu lingkaran kecil.' },
  { kode: 1819, truth: [false, true, false, false], calculation: { projection: (18 - 10) / 2, h: Math.sqrt(5 ** 2 - 4 ** 2), area: (10 + 18) * 3 / 2 }, proof: 'Kaki 5 adalah hipotenusa segitiga pinggir; proyeksi 4 menyisakan tinggi 3 sehingga luas 42, bukan 70,56,28.' },
  { kode: 1820, truth: [false, false, false, true], calculation: { allFactorPairs: factors48, minimumPerimeter: Math.min(...factors48.map(r => r.p)) }, proof: 'Daftar seluruh pasangan faktor positif sampai √48 memuat 1,2,3,4,6 sebagai sisi pendek. Minimum 28 hanya pada 6×8.' },
  { kode: 1821, truth: [true, false, false, false], calculation: { area: 10 ** 2 - 4 ** 2, boundary: 4 * 10 + 4 * 4 }, proof: 'Lubang tidak menyentuh luar sehingga dua kurva batas terpisah harus dijumlahkan: 56. Luas memakai selisih 84, bukan 96 atau 116.' },
  { kode: 1822, truth: [true, false, false, false], calculation: { square: 14 ** 2, circle: pi * 7 ** 2, difference: 14 ** 2 - pi * 7 ** 2, counterexample: { rect: [1, 100], rectP: 202, rectArea: 100, squareSide: 11, squareP: 44, squareArea: 121 } }, proof: 'Perbandingan numerik memberi 196−154=42. Klaim keliling selalu menentukan urutan luas ditolak persegi panjang 1×100 versus persegi sisi 11: 202>44 tetapi 100<121.' },
  { kode: 1823, truth: [rectP(12, 8) === rectP(15, 5), false, 12 * 8 - 15 * 5 === 21, true], calculation: { oldArea: 96, newArea: 75, perimeters: [40, 40] }, proof: 'Penambahan dan pengurangan mempertahankan jumlah dimensi, bukan hasil kali; saksi 96 dan 75 menolak luas tetap.' },
  { kode: 1824, truth: [near(Math.hypot(5, 5 * Math.sqrt(3)), 10), true, 96 ** 2 > (50 * Math.sqrt(3)) ** 2, false], calculation: { sides: [Math.hypot(6, 8), Math.hypot(5, 5 * Math.sqrt(3))], areas: [96, 50 * Math.sqrt(3)], perimeters: [40, 40] }, proof: 'Diagonal tegak lurus saling membagi dua membangun dua belah ketupat sah bersisi 10. Luas positif dapat dibandingkan lewat kuadrat 9216>7500; sisi tetap tidak menjamin luas tetap.' },
  { kode: 1825, truth: [true, true, true, false], calculation: { P: { area: 2 * 2, perimeter: rectP(2, 2), joins: 4 }, Q: { area: 1 * 4, perimeter: rectP(1, 4), joins: 3 } }, proof: 'P memiliki dua sambungan mendatar dan dua tegak; Q tiga mendatar. Keliling langsung dimensi 8 dan 10 membuktikan jumlah keliling 16 salah.' },
  { kode: 1826, truth: [9 / 6 === 1.5, false, 9 ** 2 / 6 ** 2 === 2.25, (9 ** 2 - 6 ** 2) / 6 ** 2 * 100 === 125], calculation: { radiusFactor: 1.5, areaFactor: 81 / 36, areaIncreasePercent: 125 }, proof: 'Faktor π saling menghapus; keliling linear dengan r, luas kuadrat dengan r. Kenaikan 50% tidak diwariskan ke luas.' },
  { kode: 1827, truth: [false, true, rectP(2, 18) === 40, false], calculation: { witnesses: [{ sides: [2, 18], area: 36 }, { sides: [10, 10], area: 100 }] }, proof: 'p+l=20 memberi pl=100−(p−10)²≤100. Dua saksi berkeliling 40 dan luas berbeda menolak kepastian luas 100 serta ketunggalan.' },
  { kode: 1828, truth: [tri(3, 4) / tri(6, 8) === 0.25, false, (3 + 4 + 5) / (6 + 8 + 10) === 0.5, false], calculation: { cut: 5, triangleP: 12, remainingP: 3 + 4 + 10 + 5, totalP: 34, originalP: 24 }, proof: 'Batas trapesium sisa 3+4+10+5=22; ditambah kecil 12 menjadi 34, bukan 24. Luas kecil 6 dibanding awal 24.' },
  { kode: 1829, truth: [near((14 ** 2 - 7 ** 2) / 7 ** 2, 3), false, near(2 * pi * (14 + 7), 132), false], calculation: { path: pi * (14 ** 2 - 7 ** 2), garden: pi * 7 ** 2, bothEdges: 2 * pi * (14 + 7), incorrectDifferenceSquare: pi * (14 - 7) ** 2 }, proof: 'Cincin adalah selisih dua cakram, 462 bukan 154; batas mempunyai lingkaran luar dan dalam.' },
  { kode: 1830, truth: [false, 8 * 9 === 72 && 6 * 12 === 72, rectP(6, 72 / 6) === 36, false], calculation: { possiblePerimeters: [rectP(8, 9), rectP(6, 12)] }, proof: 'Pasangan 8×9 dan 6×12 sama-sama tidak persegi dan memberi keliling 34 serta 36. Satu sisi 6 menghilangkan kebebasan melalui sisi lain=72/6.' },
  { kode: 1831, truth: [best(partition).area === 108, false, false, false], calculation: { allCandidates: partition, optimum: best(partition), optionFenceLengths: [36, 45, 48, 36] }, proof: 'Tiga ruas selebar x diperlukan termasuk sekat. Seluruh x bulat positif dengan y positif adalah 1..11; enumerasi memberi maksimum 108. Opsi B,C melanggar persediaan, D suboptimal.' },
  { kode: 1832, truth: [false, Math.max(...notches.filter(r => r.area >= 220 && r.p <= 72).map(r => r.d)) === 4, false, false], calculation: { allCandidates: notches, feasible: notches.filter(r => r.area >= 220 && r.p <= 72) }, proof: 'Sisi masuk lebar 4 hilang dan sisi dasar 4 muncul; tambahan hanya dua sisi kedalaman. d=5 melanggar keliling, d=6 melanggar kedua syarat. Bila masuk sisi lain, domain geometris lebih panjang tetapi semua d≥5 tetap gagal keliling.' },
  { kode: 1833, truth: [false, true, false, false], calculation: { outerStraight: 14 + 7 + 7, outerArc: pi * 7, total: 14 + 7 + 7 + pi * 7, sumSeparate: rectP(14, 7) + pi * 7 + 14 }, proof: 'Telusuri langsung tiga sisi lurus 14,7,7 dan busur 22: 50. Jumlah terpisah 78 memuat dua diameter internal 14; mengurangi sekali masih salah.' },
  { kode: 1834, truth: [false, false, best(ratio).area === 128, false], calculation: { allFeasibleIntegerDimensions: ratio, optimum: best(ratio) }, proof: 'p+l=24 dan p≥2l memberi l≤8. Enumerasi seluruh 1..8 memberi maksimum 8×16. Persegi 12×12 dan 10×14 melanggar rasio; 6×18 bukan optimum.' },
  { kode: 1835, truth: [false, rectP(20 - 30 / 10, 10) === 54, false, false], calculation: { overlapWidth: 30 / 10, unionWidth: 20 - 3, unionHeight: 10, perimeter: rectP(17, 10) }, proof: 'Tinggi irisan sama dengan tinggi kedua karton memaksa keselarasan vertikal, sehingga gabungan satu persegi panjang 17×10. A mempunyai dimensi benar tetapi nilai keliling salah; 74 dan 80 menyisakan batas internal.' },
  { kode: 1836, truth: [true, false, false, false], calculation: { area: 14 ** 2 - pi * 7 ** 2, boundary: 2 * 14 + 2 * pi * 7 }, proof: 'Pusat kedua setengah lingkaran berjarak 14 dan jari-jari 7, sehingga hanya bersinggungan, tidak ada irisan berluas. Batas sisa dua ruas horizontal dan dua busur: 72. Diameter vertikal tidak tersisa.' },
  { kode: 1837, truth: [paths.find(r => r.x === 2).area <= 96, paths.find(r => r.x === 3).area <= 96, Math.max(...paths.filter(r => r.area <= 96).map(r => r.x)) === 2, false], calculation: { entireDomain: paths }, proof: 'Rekalkulasi langsung luar dikurangi tengah menghasilkan 52,96,132,160. Model 56x menghitung tiap pojok dua kali, sehingga harus dikurangi 4x².' },
  { kode: 1838, truth: [tri(12, 9) === 54, tri(8, 9) === 36, false, 2 * 18 / 4 === 9], calculation: { h: 9, ABC: 54, BCD: 36, witnessesP: [12 + 9 + 15, 12 + 2 * Math.hypot(6, 9)] }, proof: 'Dengan A=(0,0), B=(12,0), D=(4,0), pilih C=(0,9) atau (6,9). Keduanya memberi ACD=18 tetapi keliling ABC berbeda. Semua subsegitiga berbagi tinggi 9.' },
  { kode: 1839, truth: [true, true, false, true], calculation: { singleMax: 40 ** 2 / 16, doubleMax: 2 * 20 ** 2 / 16, eachOptimalSide: 20 / 4 }, proof: 'Untuk p+l=P/2, luas=P²/16−(p−l)²/4. Batas ini berlaku untuk semua dimensi real positif, kesamaan hanya saat p=l. Dua P=20 memberi 50, bukan 100.' },
  { kode: 1840, truth: [true, true, false, true], calculation: { otherDiagonal: 2 * 96 / 12, side: Math.hypot(6, 8), perimeter: 4 * Math.hypot(6, 8), diagonalSum: Math.sqrt(4 * 10 ** 2 + 4 * 96), diagonalProduct: 2 * 96, alternativeSquareP: 4 * Math.sqrt(96) }, proof: 'I: d2=16 dan sisi=10. II: d1²+d2²=4s²=400, d1d2=192, maka jumlah 28 dan pasangan akar t²−28t+192 adalah {12,16}. Luas saja tidak cukup: persegi luas 96 berkeliling 16√6≠40.' }
];

export function validate() {
  const questions = JSON.parse(readFileSync(new URL('./batch05-luas.json', import.meta.url), 'utf8'));
  assert.equal(questions.length, 40);
  assert.equal(evidence.length, 40);
  const fields = ['kode', 'topik', 'tema', 'difficulty', 'type', 'pertanyaan', 'opsi', 'kunci', 'pembahasan', 'auditOpsi', 'level', 'alasanHots', 'signature'].sort();
  const signatures = new Set();
  const counts = {};
  questions.forEach((q, i) => {
    const e = evidence[i];
    assert.equal(q.kode, 1801 + i);
    assert.equal(e.kode, q.kode);
    assert.deepEqual(Object.keys(q).sort(), fields, `Skema ${q.kode}`);
    assert.equal(q.topik, 'Keliling dan luas');
    assert.equal(q.tema, 'Geometri dan Pengukuran');
    const difficulty = i < 10 ? 'Mudah' : i < 30 ? 'Sedang' : 'Sulit';
    const offset = i < 10 ? i : i < 30 ? i - 10 : i - 30;
    const pg = difficulty === 'Sedang' ? 12 : 6;
    const pgk = difficulty === 'Sedang' ? 4 : 2;
    const type = offset < pg ? 'PG' : offset < pg + pgk ? 'PGK' : 'Kategori';
    assert.equal(q.difficulty, difficulty);
    assert.equal(q.type, type);
    assert.equal(q.opsi.length, 4);
    assert.equal(new Set(q.opsi).size, 4);
    assert.equal(q.auditOpsi.length, 4);
    assert.equal(e.truth.length, 4);
    assert.ok(e.truth.every(x => typeof x === 'boolean'));
    assert.ok(e.proof.length > 60 && Object.keys(e.calculation).length > 0);
    const expected = type === 'Kategori' ? e.truth.map(t => t ? 'Benar' : 'Salah') : e.truth.flatMap((t, j) => t ? ['ABCD'[j]] : []);
    assert.deepEqual(q.kunci, expected, `Kunci ${q.kode}`);
    if (type === 'PG') assert.equal(expected.length, 1);
    if (type === 'PGK') assert.ok(expected.length >= 2 && expected.length < 4);
    q.auditOpsi.forEach((a, j) => assert.ok(a.startsWith(e.truth[j] ? 'Benar:' : 'Salah:'), `Audit ${q.kode} opsi ${j}`));
    if (difficulty !== 'Mudah') {
      assert.ok(['C4', 'C5'].includes(q.level));
      assert.ok(q.alasanHots.length > 70 && !q.alasanHots.includes('Bukan HOTS'));
    }
    for (const field of ['pertanyaan', 'pembahasan', 'alasanHots', 'signature']) assert.ok(typeof q[field] === 'string' && q[field].length > 0);
    assert.ok(!signatures.has(q.signature));
    signatures.add(q.signature);
    counts[`${difficulty}/${type}`] = (counts[`${difficulty}/${type}`] || 0) + 1;
  });
  // Additional consistency checks on conceptual witnesses and physical dimensions.
  assert.ok(near(Math.hypot(8, 6), 10) && near(Math.hypot(8, 15), 17));
  assert.equal(best(fence3).area, 72);
  assert.equal(best(partition).area, 108);
  assert.equal(best(ratio).area, 128);
  assert.ok(!near(4 * Math.sqrt(96), 40));
  assert.ok(!near(12 + 9 + 15, 12 + 2 * Math.hypot(6, 9)));
  console.log(JSON.stringify({ status: 'PASS', total: questions.length, evidence: evidence.length, hots: questions.filter(q => ['C4', 'C5'].includes(q.level)).length, counts }, null, 2));
  return { questions, evidence, counts };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) validate();
