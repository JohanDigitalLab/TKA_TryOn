/**
 * Bank Matematika deterministik, sesuai docs/materi-topik.csv.
 * Jalankan langsung dengan Node untuk memvalidasi seluruh 31 × 40 keluaran.
 * Tidak mengakses aplikasi, jaringan, atau database; tidak menulis file.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
const lcm = (a, b) => a / gcd(a, b) * b;
class Rational {
  constructor(n, d = 1) {
    if (!Number.isSafeInteger(n) || !Number.isSafeInteger(d) || !d) throw new Error('Rasional tidak valid');
    const g = gcd(n, d) * Math.sign(d);
    this.n = n / g;
    this.d = d / g;
  }
  add(v) { v = R(v); return new Rational(this.n * v.d + v.n * this.d, this.d * v.d); }
  sub(v) { v = R(v); return new Rational(this.n * v.d - v.n * this.d, this.d * v.d); }
  mul(v) { v = R(v); return new Rational(this.n * v.n, this.d * v.d); }
  div(v) { v = R(v); return new Rational(this.n * v.d, this.d * v.n); }
  toString() { return this.d === 1 ? String(this.n) : `${this.n}/${this.d}`; }
}
const R = (n, d = 1) => n instanceof Rational ? n : new Rational(n, d);
const sum = a => a.reduce((s, x) => s + x, 0);
const median = a => { const s = [...a].sort((x, y) => x - y); return R(s[Math.floor((s.length - 1) / 2)] + s[Math.floor(s.length / 2)], 2); };
const f = (label, value, unit, work, step = 1) => ({ label, value: R(value), unit, work, step: R(step) });
const model = (stem, clue, facts) => ({ stem, clue, facts });
const sdTopics = [
  'Operasi hitung bilangan cacah', 'Kelipatan, faktor, KPK, dan FPB',
  'Pecahan senilai dan urutan pecahan', 'Operasi hitung pecahan', 'Pecahan, desimal, dan persen',
  'Satuan panjang, berat, dan volume', 'Waktu dan kecepatan', 'Keliling dan luas bangun datar',
  'Volume kubus dan balok', 'Bangun datar dan bangun ruang', 'Sudut',
  'Membaca tabel dan diagram', 'Rata-rata, median, dan modus',
];
const smpTopics = [
  'Bilangan real, pangkat, dan akar', 'Faktorisasi prima, KPK, dan FPB',
  'Perbandingan, skala, dan laju', 'Estimasi', 'Bentuk aljabar',
  'Persamaan dan pertidaksamaan linear', 'Sistem persamaan linear dua variabel',
  'Relasi dan fungsi', 'Barisan dan deret', 'Sudut dan garis', 'Teorema Pythagoras',
  'Kesebangunan dan kekongruenan', 'Transformasi geometri',
  'Bangun ruang: jaring-jaring dan volume', 'Keliling dan luas',
  'Penyajian data', 'Ukuran pemusatan dan penyebaran', 'Peluang',
];

function elementary(topic, i, level) {
  const n = i + 2, a = n + 5, k = level + 1;
  switch (topic) {
    case 0: {
      const boxes = n + 8, per = 12 + k * 6, sold = n * 3 + 5;
      const initial = boxes * per, left = initial - sold;
      const donation = level === 2 ? Math.floor(left / 5) : n;
      return model(`Koperasi menerima ${boxes} dus pensil, masing-masing ${per} pensil. Sebanyak ${sold} pensil terjual. ${level === 2 ? 'Seperlima dari sisa, dibulatkan ke bawah ke pensil utuh,' : `Sebanyak ${donation} pensil dari sisa`} disumbangkan. Sisanya dikemas ulang, ${k + 3} pensil per paket lengkap.`,
        'Pisahkan jumlah awal, sisa sesudah penjualan, dan sisa sesudah sumbangan. Paket lengkap tidak mencakup pensil lepas.', [
          f('jumlah pensil sebelum penjualan', initial, 'pensil', `${boxes} × ${per} = ${initial}.`),
          f('jumlah pensil setelah penjualan', left, 'pensil', `${initial} − ${sold} = ${left}.`),
          f('banyak paket lengkap setelah sumbangan', Math.floor((left - donation) / (k + 3)), 'paket', `Sumbangan ${donation}; bagi ${left - donation} dengan ${k + 3} dan ambil hasil bagi bulat.`),
          f('jumlah pensil lepas setelah pengemasan', (left - donation) % (k + 3), 'pensil', `${left - donation} = ${Math.floor((left - donation) / (k + 3))} × ${k + 3} + ${(left - donation) % (k + 3)}.`),
        ]);
    }
    case 1: {
      const x = 6 * n, y = 8 * n, g = gcd(x, y), l = lcm(x, y);
      return model(`Panitia memiliki ${x} roti dan ${y} susu kotak. Semua akan dibagi menjadi paket identik sebanyak mungkin tanpa sisa. Dua bel pengingat berbunyi setiap ${x} menit dan ${y} menit, mulai bersamaan pukul 06.00.${level ? ` Pengamatan berlangsung ${level === 2 ? 3 * l + x : 2 * l} menit setelah 06.00.` : ''}`,
        'FPB digunakan untuk pembagian paket identik; KPK digunakan untuk kejadian berulang yang bertepatan.', [
          f('jumlah paket terbanyak', g, 'paket', `FPB(${x}, ${y}) = ${g}.`),
          f('jumlah roti dalam setiap paket', x / g, 'roti', `${x} ÷ ${g} = ${x / g}.`),
          f('selang waktu dua bunyi bel yang bersamaan', l, 'menit', `KPK = ${x} × ${y} ÷ ${g} = ${l}.`),
          level ? f('banyak bunyi bersamaan selama pengamatan, termasuk pukul 06.00', level === 2 ? 4 : 3, 'kali', `Kelipatan ${l} dari 0 sampai ${level === 2 ? 3 * l + x : 2 * l}; hitung juga waktu awal.`) : f('jumlah susu dalam setiap paket', y / g, 'kotak', `${y} ÷ ${g} = ${y / g}.`),
        ]);
    }
    case 2: {
      const d = n + 6, p = R(n, d), q = R(n + 1, d), r = R(n + 2, d);
      const rem = R(1).sub(p), avg = p.add(q).add(r).div(3);
      return model(`Tiga pita sama panjang dicat: pita A ${p} bagian, B ${q} bagian, dan C ${r} bagian.${level === 2 ? ` Pita A kemudian dicat lagi sebanyak setengah bagian yang belum dicat.` : level === 1 ? ' Ketiga pita disambung tanpa tumpang tindih.' : ''} Satu pita utuh dijadikan satuan panjang.`,
        'Bandingkan pecahan dengan penyebut sama. Nyatakan panjang gabungan dalam satuan pita, bukan dalam banyak potongan.', [
          f('selisih bagian dicat pada C dan A', r.sub(p), 'pita', `${r} − ${p} = ${r.sub(p)}.`, R(1, d)),
          f('pembilang pecahan senilai dengan bagian A jika penyebutnya ' + 3 * d, 3 * n, '', `Kalikan pembilang dan penyebut ${n}/${d} dengan 3.`),
          f(level === 2 ? 'bagian A yang dicat setelah penambahan' : 'total panjang yang dicat pada ketiga pita', level === 2 ? p.add(rem.div(2)) : p.add(q).add(r), 'pita', level === 2 ? `${p} + (1 − ${p}) ÷ 2 = ${p.add(rem.div(2))}.` : `${p} + ${q} + ${r} = ${p.add(q).add(r)}.`, R(1, 2 * d)),
          f('rata-rata bagian awal yang dicat per pita', avg, 'pita', `(${p} + ${q} + ${r}) ÷ 3 = ${avg}.`, R(1, 3 * d)),
        ]);
    }
    case 3: {
      const stock = R(n + 8, 2), used = R(n + 2, 3), extra = R(k, 4), portion = R(1, k + 2);
      const left = stock.sub(used).add(extra), count = left.div(portion), full = Math.floor(count.n / count.d);
      return model(`Dapur mempunyai ${stock} kg tepung. ${used} kg dipakai dan ${extra} kg ditambahkan.${level ? ` Tepung yang tersisa ditakar menjadi kantong masing-masing ${portion} kg; hanya kantong penuh yang dihitung.` : ''}`,
        'Samakan penyebut saat menjumlahkan atau mengurangi. Pembagian pecahan dapat diubah menjadi perkalian dengan kebalikannya.', [
          f('tepung setelah pemakaian, sebelum penambahan', stock.sub(used), 'kg', `${stock} − ${used} = ${stock.sub(used)}.`, R(1, 6)),
          f('tepung setelah penambahan', left, 'kg', `${stock} − ${used} + ${extra} = ${left}.`, R(1, 12)),
          level ? f('banyak kantong penuh', full, 'kantong', `${left} ÷ ${portion} = ${count}; kantong penuh ${full}.`) : f('total tepung yang pernah tersedia', stock.add(extra), 'kg', `${stock} + ${extra} = ${stock.add(extra)}.`, R(1, 4)),
          level ? f('tepung yang tidak masuk kantong penuh', left.sub(portion.mul(full)), 'kg', `${left} − ${full} × ${portion} = ${left.sub(portion.mul(full))}.`, R(1, 12 * (k + 2))) : f('dua kali tepung yang dipakai', used.mul(2), 'kg', `2 × ${used} = ${used.mul(2)}.`, R(1, 3)),
        ]);
    }
    case 4: {
      if (i % 2 === 0) {
        const hundredths = 25 + i, decimal = `0,${String(hundredths).padStart(2, '0')}`;
        const capacity = (n + 3) * 100, filled = R(hundredths * capacity, 100), used = level === 2 ? filled.div(4) : R(0);
        return model(`Wadah berkapasitas ${capacity} mL terisi ${decimal} bagian dari kapasitasnya.${level === 2 ? ' Seperempat cairan yang ada dipakai, lalu wadah diisi lagi sampai 75% kapasitas.' : ' Cairan kemudian ditambah sampai tepat 75% kapasitas.'}`,
          'Desimal dua tempat menyatakan perseratus. Bedakan seperempat dari isi saat ini dengan seperempat dari kapasitas penuh.', [
            f('bagian kapasitas yang terisi mula-mula dalam persen', hundredths, '%', `${decimal} = ${hundredths}/100 = ${hundredths}%.`),
            f('bagian kapasitas yang terisi mula-mula sebagai pecahan', R(hundredths, 100), '', `${hundredths}/100 = ${R(hundredths, 100)}.`, R(1, 100)),
            f('volume cairan mula-mula', filled, 'mL', `${hundredths}/100 × ${capacity} = ${filled}.`, 5),
            f('volume cairan yang perlu ditambahkan', R(capacity * 3, 4).sub(filled).add(used), 'mL', `Target 3/4 × ${capacity} = ${R(capacity * 3, 4)}; isi sebelum ditambah ${filled.sub(used)}; tambahan ${R(capacity * 3, 4).sub(filled).add(used)}.`, R(1, 4)),
          ]);
      }
      const price = (n + 10) * 10000, discount = 10 + (i % 5) * 5, rate = R(discount, 100);
      const cut = rate.mul(price), net = R(price).sub(cut), fee = level === 2 ? net.mul(R(5, 100)) : R(0);
      return model(`Tas berharga Rp${price} mendapat diskon ${discount}%.${level === 2 ? ' Setelah diskon dikenakan biaya layanan 5% dari harga sesudah diskon.' : ''} Pembeli membawa Rp${price + 20000}.`,
        'Ubah persen menjadi pecahan per seratus. Jika biaya bertahap, perhatikan harga mana yang menjadi dasar persentasenya.', [
          f('diskon sebagai pecahan dari harga awal', rate, '', `${discount}% = ${discount}/100 = ${rate}.`, R(1, 100)),
          f('besar potongan harga', cut, 'rupiah', `${discount}/100 × ${price} = ${cut}.`, 1000),
          f('total yang harus dibayar', net.add(fee), 'rupiah', `Harga diskon ${net}${level === 2 ? `; biaya 5% × ${net} = ${fee}` : ''}; total ${net.add(fee)}.`, 1000),
          f('sisa uang pembeli', R(price + 20000).sub(net).sub(fee), 'rupiah', `${price + 20000} − ${net.add(fee)} = ${R(price + 20000).sub(net).sub(fee)}.`, 1000),
        ]);
    }
    case 5: {
      if (i % 3 !== 0) {
        const length = i % 3 === 1, whole = n + 4, part = 25 * (i % 4 + 1), total = whole * 1000 + part;
        const unit = length ? 'mm' : 'mL', main = length ? 'm' : 'liter', piece = length ? 125 : 250;
        const removed = (k + 1) * piece, left = total - removed;
        return model(length
          ? `Gulungan kabel sepanjang ${whole} m ditambah potongan ${part} mm. Untuk sambungan awal dipakai ${removed} mm; sisa kabel dipotong menjadi bagian masing-masing ${piece} mm tanpa limbah pemotongan.`
          : `Tangki berisi ${whole} liter sirup ditambah ${part} mL. Sebanyak ${removed} mL digunakan untuk sampel; sisanya dimasukkan ke botol berkapasitas ${piece} mL.`,
        'Samakan satuan: 1 m = 1.000 mm dan 1 liter = 1.000 mL. Bedakan banyak bagian penuh dengan sisa bahan.', [
          f('jumlah bahan sebelum dipakai', total, unit, `${whole} × 1.000 + ${part} = ${total}.`, 25),
          f('sisa bahan sesudah pemakaian', R(left, 1000), main, `(${total} − ${removed})/1.000 = ${R(left, 1000)}.`, R(1, 1000)),
          f('banyak bagian atau botol yang penuh', Math.floor(left / piece), length ? 'potongan' : 'botol', `${left} ÷ ${piece}; ambil hasil bagi bulat.`),
          f('bahan yang tersisa setelah pembagian', left % piece, unit, `${left} − ${Math.floor(left / piece)} × ${piece} = ${left % piece}.`, 25),
        ]);
      }
      const sacks = n + 4, kg = k + 2, grams = 250 * (i % 3 + 1), total = sacks * kg * 1000 + grams;
      const pack = 250, full = Math.floor(total / pack);
      return model(`Gudang menimbang ${sacks} karung beras, masing-masing ${kg} kg, ditambah ${grams} g beras lepas.${level ? ` Sebanyak ${n} kemasan berisi ${pack} g diambil. Sisa beras dikemas ulang masing-masing 500 g.` : ''} Massa kemasan diabaikan.`,
        'Gunakan satu satuan terlebih dahulu: 1 kg = 1.000 g. Banyak kemasan utuh diperoleh dari pembagian lalu dibulatkan ke bawah.', [
          f('massa seluruh beras sebelum diambil', total, 'g', `${sacks} × ${kg} × 1.000 + ${grams} = ${total}.`, 250),
          f('massa seluruh beras sebelum diambil dalam kilogram', R(total, 1000), 'kg', `${total} ÷ 1.000 = ${R(total, 1000)}.`, R(1, 4)),
          f(level ? 'massa beras setelah pengambilan' : 'banyak kemasan 250 g dari seluruh beras', level ? total - n * pack : full, level ? 'g' : 'kemasan', level ? `${total} − ${n} × 250 = ${total - n * pack}.` : `${total} ÷ 250 = ${full}.`, level ? 250 : 1),
          f(level ? 'banyak kemasan ulang 500 g yang penuh' : 'massa setengah dari seluruh beras', level ? Math.floor((total - n * pack) / 500) : R(total, 2), level ? 'kemasan' : 'g', level ? `(${total} − ${n * pack}) ÷ 500; ambil bagian bulat.` : `${total} ÷ 2 = ${R(total, 2)}.`, level ? 1 : 125),
        ]);
    }
    case 6: {
      const speed = 24 + 6 * k, minutes = 60 + 6 * n, distance = R(speed * minutes, 60), rest = 10 + n;
      const returnSpeed = speed + 6, returnMinutes = distance.div(returnSpeed).mul(60);
      return model(`Pesepeda berangkat pukul 06.00 dengan kecepatan tetap ${speed} km/jam selama ${minutes} menit, lalu beristirahat ${rest} menit.${level ? ` Ia pulang melalui rute yang sama dengan kecepatan ${returnSpeed} km/jam.` : ''}`,
        'Ubah menit ke jam untuk memakai laju km/jam. Waktu istirahat termasuk durasi perjalanan keseluruhan, tetapi bukan waktu bergerak.', [
          f('jarak rute pergi', distance, 'km', `${speed} × ${minutes}/60 = ${distance}.`, R(1, 2)),
          f('waktu sejak berangkat sampai istirahat selesai', minutes + rest, 'menit', `${minutes} + ${rest} = ${minutes + rest}.`),
          f(level ? 'lama perjalanan pulang' : 'jarak yang ditempuh dalam 30 menit pada laju pergi', level ? returnMinutes : R(speed, 2), level ? 'menit' : 'km', level ? `${distance} ÷ ${returnSpeed} × 60 = ${returnMinutes}.` : `${speed} × 1/2 = ${speed / 2}.`, R(1, 2)),
          f(level ? 'kecepatan rata-rata seluruh perjalanan, termasuk istirahat' : 'waktu yang diperlukan untuk menempuh dua kali jarak pergi pada laju yang sama', level ? distance.mul(2).div(R(minutes + rest).add(returnMinutes).div(60)) : 2 * minutes, level ? 'km/jam' : 'menit', level ? `Jarak total ${distance.mul(2)} dibagi waktu total (${minutes} + ${rest} + ${returnMinutes})/60 jam.` : `Pada laju tetap, jarak dua kali memerlukan ${2 * minutes} menit.`, R(1, 2)),
        ]);
    }
    case 7: {
      const p = n + 15, w = n + 8, border = k, inner = (p - 2 * border) * (w - 2 * border), gate = k + 1;
      return model(`Taman persegi panjang berukuran ${p} m × ${w} m.${level ? ` Di sepanjang sisi bagian dalam dibuat jalur selebar ${border} m, menyisakan petak tengah persegi panjang.` : ''} Pagar luar mempunyai satu pintu selebar ${gate} m.`,
        'Keliling menjumlahkan panjang semua sisi. Jalur di dalam mengurangi panjang dan lebar petak tengah dari kedua ujung.', [
          f('luas seluruh taman', p * w, 'm²', `${p} × ${w} = ${p * w}.`, w),
          f('panjang pagar selain pintu', 2 * (p + w) - gate, 'm', `2(${p} + ${w}) − ${gate} = ${2 * (p + w) - gate}.`),
          f(level ? 'luas petak tengah' : 'keliling taman', level ? inner : 2 * (p + w), level ? 'm²' : 'm', level ? `(${p} − 2 × ${border})(${w} − 2 × ${border}) = ${inner}.` : `2(${p} + ${w}) = ${2 * (p + w)}.`, k),
          f(level ? 'luas jalur' : 'luas separuh taman', level ? p * w - inner : R(p * w, 2), 'm²', level ? `${p * w} − ${inner} = ${p * w - inner}.` : `${p * w} ÷ 2 = ${R(p * w, 2)}.`, R(1, 2)),
        ]);
    }
    case 8: {
      const p = 2 * (n + 8), w = 2 * (n + 4), h = 2 * (k + 4), cube = 2;
      const v = p * w * h, start = R(v, 2), added = level === 2 ? p * w * 2 : p * w;
      return model(`Bak balok berukuran dalam ${p} cm × ${w} cm × ${h} cm mula-mula terisi air setengah tinggi. Ditambahkan ${added} cm³ air, tanpa tumpah. Sebagai pembanding tersedia kubus bersisi ${cube} cm.`,
        'Volume balok = panjang × lebar × tinggi. Tinggi air diperoleh dengan membagi volume air dengan luas alas; 1.000 cm³ = 1 liter.', [
          f('volume penuh bak', v, 'cm³', `${p} × ${w} × ${h} = ${v}.`, p * w),
          f('volume air setelah penambahan', start.add(added), 'cm³', `${v}/2 + ${added} = ${start.add(added)}.`, p * w),
          f('tinggi air akhir', start.add(added).div(p * w), 'cm', `${start.add(added)} ÷ (${p} × ${w}) = ${start.add(added).div(p * w)}.`),
          f(level ? 'volume ruang kosong akhir dalam liter' : 'jumlah kubus pembanding yang volumenya sama dengan bak penuh', level ? R(v).sub(start).sub(added).div(1000) : v / cube ** 3, level ? 'liter' : 'kubus', level ? `(${v} − ${start.add(added)})/1.000 = ${R(v).sub(start).sub(added).div(1000)}.` : `${v} ÷ ${cube}³ = ${v / cube ** 3}.`, level ? R(1, 1000) : 1),
        ]);
    }
    case 9: {
      if (i % 2 === 0) {
        const x = n + 4, y = n + 7, sheets = k + 3;
        return model(`Pola balok tertutup mempunyai tiga pasang bidang: dua berukuran ${x} cm × ${y} cm, dua ${x} cm × ${k + 2} cm, dan dua ${y} cm × ${k + 2} cm. Akan dibuat ${sheets} balok identik. Semua bidang dipotong terpisah, tanpa lidah perekat dan tanpa sisa bahan.`,
          'Setiap pasang bidang balok berbentuk persegi panjang yang kongruen. Hitung kebutuhan untuk satu balok sebelum menghitung beberapa balok.', [
            f('banyak bidang pembatas satu balok', 6, 'bidang', 'Tiga pasang bidang berarti 3 × 2 = 6 bidang.'),
            f('banyak rusuk satu balok', 12, 'rusuk', 'Empat rusuk pada masing-masing dua alas dan empat rusuk penghubung: 4 + 4 + 4 = 12.'),
            f('luas sepasang bidang terbesar satu balok', 2 * x * y, 'cm²', `Bidang ${x} × ${y} paling besar; luas sepasang 2 × ${x} × ${y} = ${2 * x * y}.`, x),
            f('total luas bahan untuk semua balok', sheets * 2 * (x * y + (x + y) * (k + 2)), 'cm²', `Satu balok: 2[${x} × ${y} + ${x} × ${k + 2} + ${y} × ${k + 2}]; kalikan ${sheets} menjadi ${sheets * 2 * (x * y + (x + y) * (k + 2))}.`, 2 * sheets),
          ]);
      }
      const sides = 3 + i % 6, height = n + 4, edge = n + 2;
      return model(`Sebuah prisma tegak tertutup memiliki alas segi-${sides} beraturan, panjang setiap sisi alas ${edge} cm dan tinggi ${height} cm.${level ? ` Model kerangkanya dibuat dari kawat, dengan sambungan tambahan sepanjang ${k} cm pada setiap rusuk.` : ''} Sisi berarti bidang pembatas; rusuk berarti pertemuan dua sisi.`,
        'Dua alas prisma kongruen dan sejajar. Hitung rusuk pada kedua alas serta rusuk tegaknya secara terpisah.', [
          f('jumlah sisi prisma', sides + 2, 'sisi', `${sides} sisi tegak + 2 alas = ${sides + 2}.`),
          f('jumlah rusuk prisma', 3 * sides, 'rusuk', `Dua alas menyumbang ${2 * sides} rusuk dan penghubung ${sides} rusuk.`),
          f('jumlah titik sudut prisma', 2 * sides, 'titik', `Masing-masing alas mempunyai ${sides} titik, sehingga total ${2 * sides}.`),
          f(level ? 'panjang kawat termasuk seluruh sambungan' : 'panjang seluruh rusuk tanpa sambungan', 2 * sides * edge + sides * height + (level ? 3 * sides * k : 0), 'cm', `2 × ${sides} × ${edge} + ${sides} × ${height}${level ? ` + ${3 * sides} × ${k}` : ''} = ${2 * sides * edge + sides * height + (level ? 3 * sides * k : 0)}.`, sides),
        ]);
    }
    case 10: {
      const angle = 25 + n, second = 40 + i % 17, third = 180 - angle - second;
      return model(`Segitiga ABC mempunyai ∠A = ${angle}° dan ∠B = ${second}°. Sisi BC diperpanjang melewati C ke D.${level ? ` Garis bagi sudut A memotong BC di E.` : ''}`,
        'Jumlah sudut dalam segitiga adalah 180°. Sudut berpelurus berjumlah 180°. Garis bagi membagi sudut menjadi dua sama besar.', [
          f('besar ∠ACB', third, '°', `180 − ${angle} − ${second} = ${third}.`),
          f('besar ∠ACD', angle + second, '°', `180 − ${third} = ${angle + second}.`),
          f(level ? 'besar ∠BAE' : 'jumlah ∠A dan ∠C', level ? R(angle, 2) : 180 - second, '°', level ? `${angle} ÷ 2 = ${R(angle, 2)}.` : `180 − ${second} = ${180 - second}.`, R(1, 2)),
          f(level ? 'besar ∠AEC' : 'besar sudut refleks A', level ? R(180 - third).sub(R(angle, 2)) : 360 - angle, '°', level ? `180 − ${third} − ${R(angle, 2)} = ${R(180 - third).sub(R(angle, 2))}.` : `360 − ${angle} = ${360 - angle}.`, R(1, 2)),
        ]);
    }
    case 11: {
      const data = [2 * n + 10, 3 * n + 6, 2 * n + 18, n + 14], total = sum(data), target = 4 * (n + 20);
      return model(`Tabel peminjaman buku (buku): Senin | ${data[0]}; Selasa | ${data[1]}; Rabu | ${data[2]}; Kamis | ${data[3]}.${level ? ` Target total lima hari adalah ${target + total} buku. Pada Jumat pagi tercatat ${n + 7} buku.` : ''} Setiap buku dihitung satu kali peminjaman.`,
        'Baca satuan tabel. Jumlah, selisih, dan bagian dari keseluruhan menjawab pertanyaan yang berbeda.', [
          f('jumlah peminjaman empat hari', total, 'buku', `${data.join(' + ')} = ${total}.`),
          f('selisih peminjaman Rabu dan Senin', data[2] - data[0], 'buku', `${data[2]} − ${data[0]} = ${data[2] - data[0]}.`),
          f(level ? 'kebutuhan peminjaman Jumat sore agar target tepat tercapai' : 'jumlah peminjaman Selasa dan Kamis', level ? target - n - 7 : data[1] + data[3], 'buku', level ? `${target + total} − ${total} − ${n + 7} = ${target - n - 7}.` : `${data[1]} + ${data[3]} = ${data[1] + data[3]}.`),
          f(level === 2 ? 'persentase target yang dipenuhi empat hari pertama' : 'rata-rata peminjaman empat hari', level === 2 ? R(total * 100, target + total) : R(total, 4), level === 2 ? '%' : 'buku', level === 2 ? `${total}/${target + total} × 100% = ${R(total * 100, target + total)}%.` : `${total} ÷ 4 = ${R(total, 4)}.`, R(1, 4)),
        ]);
    }
    case 12: {
      const data = [a, a + 2, a + 2, a + 4, a + 7], total = sum(data), desired = a + 4, extra = 6 * desired - total;
      return model(`Lima hasil penimbangan hasil kebun adalah ${data.join(', ')} kg.${level ? ` Satu hasil panen lagi ditambahkan agar rata-rata enam hasil menjadi ${desired} kg.` : ''}`,
        'Urutkan data untuk median, hitung frekuensi untuk modus, dan gunakan jumlah = rata-rata × banyak data.', [
          f('rata-rata lima hasil awal', R(total, 5), 'kg', `${total} ÷ 5 = ${R(total, 5)}.`, R(1, 5)),
          f('median lima hasil awal', data[2], 'kg', `Data sudah terurut; nilai ketiga adalah ${data[2]}.`),
          f('modus lima hasil awal', a + 2, 'kg', `${a + 2} muncul dua kali, lainnya sekali.`),
          f(level ? 'massa hasil panen tambahan' : 'jangkauan lima hasil awal', level ? extra : 7, 'kg', level ? `6 × ${desired} − ${total} = ${extra}.` : `${a + 7} − ${a} = 7.`),
        ]);
    }
    default: throw new Error('Topik SD tidak dikenal');
  }
}

function secondary(topic, i, level) {
  const n = i + 3, a = n + 4, k = level + 1;
  switch (topic) {
    case 0: {
      const x = n + 2, y = n + 5, root = x * y;
      return model(`Diberikan A = √${x * x}, B = √${y * y}, dan C = 2^${k + 2}.${level === 2 ? ' Sebuah persegi panjang memiliki panjang A + B dan lebar B − A.' : ''} Semua akar adalah akar utama nonnegatif.`,
        'Akar utama kuadrat bernilai nonnegatif. Gunakan identitas selisih kuadrat atau sifat pangkat sesuai bentuknya.', [
          f('nilai A × B', root, '', `√${x * x} × √${y * y} = ${x} × ${y} = ${root}.`, x),
          f('nilai (A + B)²', (x + y) ** 2, '', `(${x} + ${y})² = ${(x + y) ** 2}.`, 2 * x),
          f('nilai C ÷ 2²', 2 ** k, '', `2^${k + 2} ÷ 2² = 2^${k} = ${2 ** k}.`),
          f(level === 2 ? 'luas persegi panjang tersebut' : 'nilai B² − A²', y * y - x * x, level === 2 ? 'satuan luas' : '', `(${y} + ${x})(${y} − ${x}) = ${y * y - x * x}.`, y - x),
        ]);
    }
    case 1: {
      const x = 12 * n, y = 18 * n, g = gcd(x, y), l = lcm(x, y), end = 3 * l + g;
      return model(`Mesin P menyelesaikan siklus setiap ${x} detik dan mesin Q setiap ${y} detik. Keduanya mulai pada detik 0. Tersedia ${x} baut dan ${y} mur untuk dibuat kit identik sebanyak mungkin.${level ? ` Pengamatan berlangsung sampai detik ${end}.` : ''}`,
        'Faktorisasi prima membantu menentukan FPB dan KPK. Bedakan hitungan kejadian termasuk dan tidak termasuk awal.', [
          f('FPB jumlah baut dan mur', g, '', `FPB(${x}, ${y}) = ${g}; identik dengan FPB(12,18) × ${n}.`),
          f('waktu pertama kedua mesin menyelesaikan siklus bersamaan setelah mulai', l, 'detik', `KPK(${x},${y}) = ${x} × ${y} ÷ ${g} = ${l}.`, g),
          f('jumlah komponen per kit jika kit dibuat sebanyak mungkin', (x + y) / g, 'komponen', `(${x} + ${y}) ÷ ${g} = ${(x + y) / g}.`),
          level ? f('total siklus selesai kedua mesin selama pengamatan, tidak termasuk waktu awal', Math.floor(end / x) + Math.floor(end / y), 'siklus', `Mesin P selesai ${Math.floor(end / x)} siklus; Q ${Math.floor(end / y)} siklus; jumlah ${Math.floor(end / x) + Math.floor(end / y)}. Kejadian serentak dihitung satu siklus untuk setiap mesin.`) : f('hasil kali FPB dan KPK kedua interval', x * y, '', `${g} × ${l} = ${x * y}.`, g * g),
        ]);
    }
    case 2: {
      const scale = (n + 5) * 1000, map = 4 + k, real = R(map * scale, 100000), speed = 12 + 6 * k, delay = n;
      return model(`Peta berskala 1 : ${scale} menunjukkan rute ${map} cm. Kendaraan menempuh rute sebenarnya dengan laju ${speed} km/jam.${level ? ` Sesudah menempuh separuh rute, kendaraan berhenti ${delay} menit lalu melanjutkan dengan laju ${speed * 2} km/jam.` : ''}`,
        'Samakan satuan peta dan jarak sebenarnya. Untuk laju rata-rata, bagi seluruh jarak dengan seluruh waktu, bukan merata-ratakan dua laju.', [
          f('jarak rute sebenarnya', real, 'km', `${map} × ${scale} ÷ 100.000 = ${real}.`, R(1, 100)),
          f('lama bergerak pada separuh pertama rute', real.div(2 * speed).mul(60), 'menit', `${real}/2 ÷ ${speed} × 60 = ${real.div(2 * speed).mul(60)}.`, R(1, 10)),
          f('total waktu perjalanan', level ? real.div(2 * speed).mul(90).add(delay) : real.div(speed).mul(60), 'menit', level ? `Waktu dua bagian: ${real.div(2 * speed).mul(60)} dan ${real.div(4 * speed).mul(60)} menit; tambah ${delay}.` : `${real} ÷ ${speed} × 60 = ${real.div(speed).mul(60)}.`, R(1, 10)),
          f(level ? 'laju rata-rata termasuk berhenti' : 'jarak sebenarnya untuk 1 cm pada peta', level ? real.div(real.div(2 * speed).mul(90).add(delay)).mul(60) : R(scale, 100000), 'km' + (level ? '/jam' : ''), level ? `Jarak ${real} dibagi total waktu dalam jam.` : `${scale} cm = ${R(scale, 100000)} km.`, R(1, 100)),
        ]);
    }
    case 3: {
      const p = 200 + n * 10 + 4, q = 100 + n * 10 + 3, pp = p - 4, qq = q - 3, exact = p * q;
      const boxes = 7 + k, estimate = pp * qq, cap = Math.ceil(exact / 1000);
      return model(`Panel berukuran ${p} cm × ${q} cm. Untuk estimasi, setiap ukuran dibulatkan ke puluhan terdekat sebelum dikalikan.${level ? ` Ada ${boxes} panel identik. Satu kaleng pelapis menutup paling banyak 1.000 cm²; pelapis boleh dipakai lintas panel.` : ''}`,
        'Bedakan hasil estimasi dan hasil tepat. Kebutuhan wadah dibulatkan ke atas, sedangkan pembulatan ukuran mengikuti puluhan terdekat.', [
          f('estimasi luas satu panel', estimate, 'cm²', `${p} ≈ ${pp}, ${q} ≈ ${qq}; ${pp} × ${qq} = ${estimate}.`, 10),
          f('luas tepat satu panel', exact, 'cm²', `${p} × ${q} = ${exact}.`, 10),
          f('selisih luas tepat dan estimasi satu panel', exact - estimate, 'cm²', `${exact} − ${estimate} = ${exact - estimate}.`, 10),
          f(level ? 'jumlah kaleng minimum untuk seluruh panel' : 'jumlah kaleng minimum untuk satu panel', level ? Math.ceil(exact * boxes / 1000) : cap, 'kaleng', `Bulatkan ke atas ${exact}${level ? ` × ${boxes}` : ''} ÷ 1.000.`),
        ]);
    }
    case 4: {
      const x = n + 2, coeff = k + 2, c = n + 5;
      return model(`Persegi panjang memiliki panjang (${coeff}x + ${c}) cm dan lebar (2x + 3) cm.${level ? ` Sebuah persegi bersisi x cm dipotong dari salah satu sudutnya tanpa mengubah batas luar yang lain.` : ''} Untuk evaluasi numerik gunakan x = ${x}.`,
        'Gabungkan suku sejenis. Pada luas, kalikan setiap suku dengan setiap suku; pengurangan luas tidak sama dengan pengurangan keliling.', [
          f('koefisien x pada bentuk keliling sebelum dipotong', 2 * (coeff + 2), '', `2[(${coeff}x + ${c}) + (2x + 3)] mempunyai koefisien x = ${2 * (coeff + 2)}.`),
          f('konstanta pada bentuk keliling sebelum dipotong', 2 * (c + 3), '', `Suku tetap 2(${c} + 3) = ${2 * (c + 3)}.`),
          f('koefisien x² pada luas' + (level ? ' sesudah dipotong' : ''), 2 * coeff - (level ? 1 : 0), '', `(${coeff}x)(2x)${level ? ' − x²' : ''} menghasilkan ${2 * coeff - (level ? 1 : 0)}x².`),
          f('luas' + (level ? ' sesudah dipotong' : '') + ` ketika x = ${x}`, (coeff * x + c) * (2 * x + 3) - (level ? x * x : 0), 'cm²', `(${coeff} × ${x} + ${c})(2 × ${x} + 3)${level ? ` − ${x}²` : ''} = ${(coeff * x + c) * (2 * x + 3) - (level ? x * x : 0)}.`, x),
        ]);
    }
    case 5: {
      const fixed = 5000 + n * 100, price = 2000 + k * 500, count = n + 7, budget = fixed + price * count + 300;
      return model(`Penyewaan sepeda mengenakan biaya awal Rp${fixed} dan Rp${price} per jam penuh pemakaian. Anggaran Dita Rp${budget}.${level ? ` Jika memakai lebih dari ${n} jam, ada biaya tambahan tetap Rp${price * 2}.` : ''} Lama sewa harus bilangan bulat nonnegatif.`,
        'Susun pertidaksamaan biaya terhadap anggaran. Jika ada tarif bersyarat, periksa solusi pada kedua daerah tarif.', [
          f('biaya untuk ' + n + ' jam', fixed + price * n, 'rupiah', `${fixed} + ${price} × ${n} = ${fixed + price * n}.`, 100),
          f('lama sewa maksimum sesuai anggaran', count - (level ? 2 : 0), 'jam', level ? `Di atas ${n} jam: ${fixed} + ${price}t + ${2 * price} ≤ ${budget}; t ≤ ${count - 2} + 300/${price}. Batas ini lebih dari ${n}.` : `${price}t ≤ ${budget - fixed}; t maksimum ${count}.`),
          f('uang sisa jika menyewa selama maksimum', 300, 'rupiah', `Biaya pada batas maksimum adalah ${budget - 300}; sisa ${budget} − ${budget - 300} = 300.`, 100),
          f('biaya sewa jika memakai ' + (count + 1) + ' jam', fixed + price * (count + 1 + (level ? 2 : 0)), 'rupiah', `Biaya awal + ${count + 1} × tarif${level ? ' + tambahan dua kali tarif' : ''} = ${fixed + price * (count + 1 + (level ? 2 : 0))}.`, 100),
        ]);
    }
    case 6: {
      const p = (n + 5) * 1000, q = (n + 2) * 1000, t1 = 2 * p + 3 * q, t2 = 3 * p + 2 * q;
      const cut = level === 2 ? R(9, 10) : R(1);
      return model(`Di kantin, 2 roti dan 3 jus berharga Rp${t1}; 3 roti dan 2 jus berharga Rp${t2}. Harga satuan tetap.${level ? ` Pesanan acara berisi ${k + 2} roti dan ${k + 4} jus.${level === 2 ? ' Pesanan acara mendapat diskon 10% dari total harga normal.' : ''}` : ''}`,
        'Eliminasi salah satu variabel atau jumlahkan dan kurangkan kedua persamaan. Terapkan diskon setelah memperoleh harga satuan.', [
          f('harga satu roti', p, 'rupiah', `Dari 2p + 3q = ${t1} dan 3p + 2q = ${t2}, diperoleh p = ${p}.`, 1000),
          f('harga satu jus', q, 'rupiah', `Substitusi p = ${p} ke persamaan pertama: q = (${t1} − ${2 * p})/3 = ${q}.`, 1000),
          f('selisih harga satu roti dan satu jus', p - q, 'rupiah', `${p} − ${q} = ${p - q}.`, 500),
          f(level ? 'tagihan pesanan acara' : 'harga satu roti dan satu jus', level ? R((k + 2) * p + (k + 4) * q).mul(cut) : p + q, 'rupiah', level ? `Harga normal ${(k + 2) * p + (k + 4) * q}; dikalikan ${cut} = ${R((k + 2) * p + (k + 4) * q).mul(cut)}.` : `${p} + ${q} = ${p + q}.`, 1000),
        ]);
    }
    case 7: {
      const slope = k + 2, intercept = n + 5, x = n, image = slope * x + intercept;
      return model(`Fungsi linear f memenuhi f(1) = ${slope + intercept} dan f(3) = ${3 * slope + intercept}. Domain yang sedang ditinjau adalah {${x}, ${x + 1}, ${x + 2}}.${level ? ' Fungsi g didefinisikan oleh g(t) = 2t − 1.' : ''}`,
        'Pada fungsi linear, perubahan keluaran dibagi perubahan masukan memberikan gradien. Domain adalah masukan, bukan keluaran.', [
          f('gradien fungsi f', slope, '', `(${3 * slope + intercept} − ${slope + intercept})/(3 − 1) = ${slope}.`),
          f('nilai f(0)', intercept, '', `f(1) − ${slope} = ${intercept}.`),
          f('nilai terbesar pada range untuk domain tersebut', image + 2 * slope, '', `Gradien positif, jadi nilai terbesar f(${x + 2}) = ${slope} × ${x + 2} + ${intercept} = ${image + 2 * slope}.`, slope),
          f(level ? `nilai g(f(${x}))` : 'jumlah anggota range', level ? 2 * image - 1 : 3, '', level ? `f(${x}) = ${image}; g(${image}) = 2 × ${image} − 1 = ${2 * image - 1}.` : 'Tiga masukan berbeda mempunyai tiga keluaran berbeda karena gradien tidak nol.'),
        ]);
    }
    case 8: {
      const first = n + 7, diff = k + 2, rows = n + 5, last = first + (rows - 1) * diff, total = rows * (first + last) / 2;
      return model(`Gedung memiliki ${rows} baris kursi. Baris pertama berisi ${first} kursi, dan setiap baris berikutnya memiliki ${diff} kursi lebih banyak.${level === 2 ? ` Dua baris terbelakang ditutup. Tiket yang terjual sebanyak separuh kursi pada baris yang dibuka, dibulatkan ke bawah ke tiket utuh.` : ''}`,
        'Banyak kursi per baris membentuk barisan aritmetika. Jumlah seluruh baris berbeda dari banyak kursi pada baris terakhir.', [
          f('banyak kursi baris terakhir', last, 'kursi', `${first} + (${rows} − 1) × ${diff} = ${last}.`, diff),
          f('jumlah seluruh kursi sebelum penutupan', total, 'kursi', `${rows}(${first} + ${last})/2 = ${total}.`, diff),
          f('jumlah kursi dua baris terbelakang', 2 * last - diff, 'kursi', `${last} + (${last} − ${diff}) = ${2 * last - diff}.`, diff),
          f(level === 2 ? 'banyak tiket terjual' : 'banyak kursi lima baris pertama', level === 2 ? Math.floor((total - 2 * last + diff) / 2) : 5 * (2 * first + 4 * diff) / 2, level === 2 ? 'tiket' : 'kursi', level === 2 ? `(${total} − ${2 * last - diff})/2 = ${R(total - 2 * last + diff, 2)}; dibulatkan ke bawah menjadi ${Math.floor((total - 2 * last + diff) / 2)} tiket.` : `5[2 × ${first} + 4 × ${diff}]/2 = ${5 * (2 * first + 4 * diff) / 2}.`),
        ]);
    }
    case 9: {
      const x = n + 10, m = 2 * x + 15, adj = 180 - m;
      return model(`Garis sejajar p dan q dipotong transversal t. Salah satu sudut pada perpotongan pertama besarnya (2x + 15)°. Sudut dalam sepihak pasangannya pada perpotongan kedua adalah (3x + ${180 - 5 * x - 15})°. Kedua sudut ini berada pada sisi yang sama dari t.${level ? ' Sudut pertama dibagi dua sama besar oleh sebuah sinar.' : ''}`,
        'Sudut dalam sepihak pada dua garis sejajar berjumlah 180°. Sudut bertolak belakang sama besar, sementara pasangan berpelurus saling melengkapi sampai 180°.', [
          f('nilai x', x, '', `2x + 15 + 3x + (${180 - 5 * x - 15}) = 180, sehingga 5x = ${5 * x}, x = ${x}.`),
          f('besar sudut pertama', m, '°', `2 × ${x} + 15 = ${m}.`),
          f('besar sudut dalam sepihak pasangannya', adj, '°', `180 − ${m} = ${adj}.`),
          f(level ? 'sudut antara sinar pembagi dan sisi sudut pertama' : 'besar sudut bertolak belakang dengan sudut pertama', level ? R(m, 2) : m, '°', level ? `${m}/2 = ${R(m, 2)}.` : `Sudut bertolak belakang sama besar, yaitu ${m}°.`, R(1, 2)),
        ]);
    }
    case 10: {
      const scale = n + 1, x = 3 * scale, y = 4 * scale, hyp = 5 * scale, extend = level === 2 ? x : 0;
      return model(`Lapangan persegi panjang berukuran ${x} m × ${y} m. Tersedia jalan diagonal lurus.${level === 2 ? ` Lapangan diperluas dengan menambah ${extend} m pada sisi pendek; sisi panjang tetap.` : ''}`, 'Gunakan kuadrat kedua sisi siku-siku untuk diagonal. Perhatikan bahwa keliling, diagonal, dan luas memiliki perhitungan berbeda.', [
        f('panjang diagonal lapangan awal', hyp, 'm', `√(${x}² + ${y}²) = √${hyp * hyp} = ${hyp}.`, scale),
        f('selisih jarak sepanjang dua sisi dan diagonal awal', x + y - hyp, 'm', `${x} + ${y} − ${hyp} = ${x + y - hyp}.`, scale),
        f('luas lapangan awal', x * y, 'm²', `${x} × ${y} = ${x * y}.`, scale * scale),
        f(level === 2 ? 'kuadrat panjang diagonal lapangan setelah perluasan' : 'keliling segitiga yang dibentuk diagonal awal', level === 2 ? (x + extend) ** 2 + y ** 2 : x + y + hyp, level === 2 ? 'm²' : 'm', level === 2 ? `(${x} + ${extend})² + ${y}² = ${(x + extend) ** 2 + y ** 2}.` : `${x} + ${y} + ${hyp} = ${x + y + hyp}.`, scale),
      ]);
    }
    case 11: {
      if (i % 3 === 0) {
        const s = n + 2, x = 3 * s, y = 4 * s, z = 5 * s, gap = k;
        return model(`Segitiga siku-siku ABC dengan AB = ${x} cm, BC = ${y} cm, AC = ${z} cm kongruen dengan segitiga PQR, dengan A↔Q, B↔R, C↔P. Dibuat ${k + 2} pasang potongan ABC dan PQR.${level === 2 ? ` Setiap pasang ditempel pada kertas persegi panjang dengan sisi ${x + gap} cm dan ${y + gap} cm; kedua segitiga disusun menjadi persegi panjang ${x} cm × ${y} cm tanpa tumpang tindih.` : ''}`,
          'Gunakan korespondensi titik, bukan urutan nama yang tampak mirip. Dua segitiga siku-siku kongruen dapat membentuk satu persegi panjang.', [
            f('panjang QR', x, 'cm', 'QR bersesuaian dengan AB sehingga panjangnya sama, yaitu ' + x + ' cm.', s),
            f('panjang PQ', z, 'cm', 'PQ bersesuaian dengan CA sehingga panjangnya sama, yaitu ' + z + ' cm.', s),
            f('luas satu segitiga PQR', x * y / 2, 'cm²', `${x} × ${y} ÷ 2 = ${x * y / 2}.`, s),
            f(level === 2 ? 'total luas kertas yang tidak tertutup potongan' : 'total luas semua potongan', level === 2 ? (k + 2) * ((x + gap) * (y + gap) - x * y) : (k + 2) * x * y, 'cm²', level === 2 ? `${k + 2} × [(${x} + ${gap})(${y} + ${gap}) − ${x} × ${y}] = ${(k + 2) * ((x + gap) * (y + gap) - x * y)}.` : `${k + 2} pasang × 2 × ${x * y / 2} = ${(k + 2) * x * y}.`, k + 2),
          ]);
      }
      const x = n + 4, y = n + 7, factor = k + 1, h = n + 2;
      return model(`Dua segitiga ABC dan DEF sebangun dengan korespondensi A↔D, B↔E, C↔F. AB = ${x} cm, BC = ${y} cm, DE = ${factor * x} cm. Tinggi ABC terhadap AB adalah ${h} cm.${level === 2 ? ` Segitiga DEF dicetak pada lembar yang menyisakan bingkai seluas ${x * h} cm² di luar segitiga.` : ''}`,
        'Perbandingan sisi bersesuaian sama dengan faktor skala. Perbandingan luas adalah kuadrat faktor skala, bukan faktor skala itu sendiri.', [
          f('faktor skala ABC ke DEF', factor, '', `${factor * x}/${x} = ${factor}.`),
          f('panjang EF', factor * y, 'cm', `${y} × ${factor} = ${factor * y}.`, factor),
          f('luas DEF', R(x * h * factor ** 2, 2), 'cm²', `Luas ABC = ${x} × ${h}/2; luas DEF = ${factor}² × ${R(x * h, 2)} = ${R(x * h * factor ** 2, 2)}.`, R(1, 2)),
          f(level === 2 ? 'luas lembar cetak termasuk bingkai' : 'tinggi DEF terhadap DE', level === 2 ? R(x * h * factor ** 2, 2).add(x * h) : factor * h, level === 2 ? 'cm²' : 'cm', level === 2 ? `${R(x * h * factor ** 2, 2)} + ${x * h} = ${R(x * h * factor ** 2, 2).add(x * h)}.` : `${h} × ${factor} = ${factor * h}.`, R(1, 2)),
        ]);
    }
    case 12: {
      const x = n + 2, y = n + 6, tx = k + 2, ty = -k;
      const xx = level === 2 ? -k * (x + tx) : level === 1 ? y + ty : -x;
      const yy = level === 2 ? k * (y + ty) : level === 1 ? -(x + tx) : y;
      return model(`Titik P = (${x}, ${y}). ${level === 2 ? `P ditranslasi oleh (${tx}, ${ty}), dicerminkan terhadap sumbu-Y, lalu didilatasi berpusat O dengan faktor ${k}.` : level === 1 ? `P ditranslasi oleh (${tx}, ${ty}), kemudian diputar 90° searah jarum jam berpusat O.` : 'P dicerminkan terhadap sumbu-Y.'} Hasil akhir diberi nama P′.`,
        'Kerjakan transformasi sesuai urutannya. Refleksi sumbu-Y mengubah tanda absis; rotasi 90° searah jarum jam memetakan (x,y) menjadi (y,−x).', [
          f('absis P′', xx, '', `Urutan pemetaan menghasilkan P′ = (${xx}, ${yy}).`),
          f('ordinat P′', yy, '', `Urutan pemetaan menghasilkan P′ = (${xx}, ${yy}).`),
          f('jumlah absis dan ordinat P′', xx + yy, '', `${xx} + (${yy}) = ${xx + yy}.`),
          f('kuadrat jarak P′ dari O', xx ** 2 + yy ** 2, 'satuan kuadrat', `(${xx})² + (${yy})² = ${xx ** 2 + yy ** 2}.`, k),
        ]);
    }
    case 13: {
      const radius = 7 * (i % 5 + 1), height = n + 8, pi = R(22, 7), vol = pi.mul(radius ** 2 * height), area = pi.mul(2 * radius * height);
      return model(`Tabung tertutup berjari-jari ${radius} cm dan tinggi ${height} cm. Gunakan π = 22/7.${level === 2 ? ` Seluruh isi tabung penuh dipindahkan ke kerucut kosong dengan jari-jari sama dan tinggi ${4 * height} cm.` : ''} Selimut tabung dibentangkan menjadi persegi panjang dengan panjang sama dengan keliling alas.`,
        'Jaring-jaring tabung memuat dua lingkaran dan satu persegi panjang. Volume kerucut adalah sepertiga luas alas dikali tinggi.', [
          f('panjang persegi panjang pada jaring-jaring selimut', pi.mul(2 * radius), 'cm', `2 × 22/7 × ${radius} = ${pi.mul(2 * radius)}.`, 2),
          f('luas selimut tabung', area, 'cm²', `2 × 22/7 × ${radius} × ${height} = ${area}.`, radius),
          f('volume tabung', vol, 'cm³', `22/7 × ${radius}² × ${height} = ${vol}.`, radius ** 2),
          f(level === 2 ? 'volume ruang kosong kerucut setelah menerima seluruh isi tabung penuh' : 'luas seluruh permukaan tabung', level === 2 ? vol.div(3) : area.add(pi.mul(2 * radius ** 2)), level === 2 ? 'cm³' : 'cm²', level === 2 ? `Volume kerucut = (1/3) × 22/7 × ${radius}² × ${4 * height} = ${vol.mul(R(4, 3))}; kurangi isi tabung ${vol}, ruang kosong ${vol.div(3)}.` : `${area} + 2 × 22/7 × ${radius}² = ${area.add(pi.mul(2 * radius ** 2))}.`, radius),
        ]);
    }
    case 14: {
      const radius = 7 * (i % 5 + 1), straight = n + 10, pi = R(22, 7);
      const area = R(straight * 2 * radius).add(pi.mul(radius ** 2)), per = R(2 * straight).add(pi.mul(2 * radius)), width = k;
      return model(`Lintasan berbentuk stadion: persegi panjang panjang ${straight} m dan lebar ${2 * radius} m, dengan setengah lingkaran pada kedua sisi pendek. Gunakan π = 22/7.${level === 2 ? ` Jalur luar selebar ${width} m mengelilingi stadion; pusat kedua ujung lengkung tetap, jadi jari-jari luar bertambah ${width} m.` : ''}`,
        'Dua setengah lingkaran membentuk satu lingkaran. Pada keliling stadion, sisi pendek persegi panjang tidak termasuk batas luar.', [
          f('luas stadion semula', area, 'm²', `${straight} × ${2 * radius} + 22/7 × ${radius}² = ${area}.`, radius),
          f('keliling stadion semula', per, 'm', `2 × ${straight} + 2 × 22/7 × ${radius} = ${per}.`, 2),
          f('luas dua ujung lengkung semula', pi.mul(radius ** 2), 'm²', `Dua setengah lingkaran: 22/7 × ${radius}² = ${pi.mul(radius ** 2)}.`, radius),
          f(level === 2 ? 'luas jalur luar' : 'jarak tiga putaran di batas stadion', level === 2 ? R(straight * 2 * width).add(pi.mul((radius + width) ** 2 - radius ** 2)) : per.mul(3), level === 2 ? 'm²' : 'm', level === 2 ? `Tambahan persegi panjang ${straight} × ${2 * width}; tambahan lingkaran 22/7 × [${radius + width}² − ${radius}²]; jumlah ${R(straight * 2 * width).add(pi.mul((radius + width) ** 2 - radius ** 2))}.` : `3 × ${per} = ${per.mul(3)}.`, R(1, 7)),
        ]);
    }
    case 15: {
      const freq = [n + 5, n + 9, n + 3, n + 7], total = sum(freq), extra = n + 1;
      return model(`Survei moda ke sekolah: jalan kaki ${freq[0]}, sepeda ${freq[1]}, bus ${freq[2]}, antar keluarga ${freq[3]} siswa. Setiap siswa memilih satu moda.${level ? ` Sesudah survei, ${extra} siswa baru semuanya memilih bus.` : ''}`,
        'Persentase dan sudut diagram lingkaran memakai total responden sebagai penyebut. Pembaruan data dapat mengubah pembilang sekaligus penyebut.', [
          f('jumlah responden survei awal', total, 'siswa', `${freq.join(' + ')} = ${total}.`),
          f('sudut sektor sepeda pada diagram lingkaran awal', R(freq[1] * 360, total), '°', `${freq[1]}/${total} × 360° = ${R(freq[1] * 360, total)}°.`, R(1, 2)),
          f('persentase pejalan kaki pada survei awal', R(freq[0] * 100, total), '%', `${freq[0]}/${total} × 100% = ${R(freq[0] * 100, total)}%.`, R(1, 2)),
          f(level ? 'sudut sektor bus setelah data diperbarui' : 'selisih banyak pengguna sepeda dan bus', level ? R((freq[2] + extra) * 360, total + extra) : freq[1] - freq[2], level ? '°' : 'siswa', level ? `(${freq[2]} + ${extra})/(${total} + ${extra}) × 360° = ${R((freq[2] + extra) * 360, total + extra)}°.` : `${freq[1]} − ${freq[2]} = ${freq[1] - freq[2]}.`, R(1, 2)),
        ]);
    }
    case 16: {
      const data = [a, a + 1, a + 1, a + 3, a + 5, a + 8], total = sum(data), out = a + 20, updated = [...data, out];
      return model(`Waktu tempuh enam siswa (menit): ${data.join(', ')}.${level ? ` Data siswa ketujuh adalah ${out} menit dan ditambahkan ke data awal.` : ''} Jangkauan didefinisikan sebagai nilai maksimum dikurangi minimum.`,
        'Rata-rata peka terhadap nilai ekstrem. Untuk median setelah penambahan, susun kembali data dan tentukan posisi tengah yang baru.', [
          f('rata-rata enam data awal', R(total, 6), 'menit', `${total}/6 = ${R(total, 6)}.`, R(1, 6)),
          f('median enam data awal', median(data), 'menit', `(${data[2]} + ${data[3]})/2 = ${median(data)}.`, R(1, 2)),
          f(level ? 'median tujuh data' : 'jangkauan enam data awal', level ? median(updated) : 8, 'menit', level ? `Setelah diurutkan, nilai keempat adalah ${data[3]}.` : `${a + 8} − ${a} = 8.`),
          f(level ? 'kenaikan rata-rata setelah data ketujuh masuk' : 'modus enam data awal', level ? R(total + out, 7).sub(R(total, 6)) : a + 1, 'menit', level ? `(${total} + ${out})/7 − ${total}/6 = ${R(total + out, 7).sub(R(total, 6))}.` : `${a + 1} muncul dua kali; nilai lain hanya sekali.`, R(1, 42)),
        ]);
    }
    case 17: {
      const red = n + 3, blue = n + 1, green = k + 2, total = red + blue + green;
      return model(`Kantong berisi ${red} bola merah, ${blue} biru, dan ${green} hijau, semuanya berukuran sama. Pengambilan acak membuat setiap bola berpeluang sama.${level ? ' Dua bola diambil berurutan tanpa pengembalian.' : ' Satu bola diambil.'}`,
        'Peluang adalah banyak hasil yang sesuai dibagi banyak hasil yang mungkin. Tanpa pengembalian, jumlah bola untuk pengambilan kedua berkurang.', [
          f('peluang bola pertama merah', R(red, total), '', `${red}/${total} = ${R(red, total)}.`, R(1, total * (total - 1))),
          f('peluang bola pertama bukan hijau', R(red + blue, total), '', `(${red} + ${blue})/${total} = ${R(red + blue, total)}.`, R(1, total * (total - 1))),
          f(level ? 'peluang kedua bola merah' : 'peluang bola pertama biru', level ? R(red * (red - 1), total * (total - 1)) : R(blue, total), '', level ? `${red}/${total} × ${red - 1}/${total - 1} = ${R(red * (red - 1), total * (total - 1))}.` : `${blue}/${total} = ${R(blue, total)}.`, R(1, total * (total - 1))),
          f(level ? 'peluang mendapat satu merah dan satu biru dalam urutan apa pun' : 'peluang bola pertama hijau', level ? R(2 * red * blue, total * (total - 1)) : R(green, total), '', level ? `Dua urutan: (${red} × ${blue} + ${blue} × ${red})/(${total} × ${total - 1}) = ${R(2 * red * blue, total * (total - 1))}.` : `${green}/${total} = ${R(green, total)}.`, R(1, total * (total - 1))),
        ]);
    }
    default: throw new Error('Topik SMP tidak dikenal');
  }
}

const levelFor = i => i < 10 ? 0 : i < 30 ? 1 : 2;
const typeFor = i => [6, 7, 22, 23, 24, 25, 36, 37].includes(i) ? 'MA' : [8, 9, 26, 27, 28, 29, 38, 39].includes(i) ? 'CATEGORY' : 'SINGLE';
// Butir tunggal sulit selalu menanyakan hasil akhir rangkaian perhitungan.
const targetFor = i => levelFor(i) === 2 ? 3 : (i + Math.floor(i / 10)) % 4;
function permute(values, seed) {
  const copy = [...values];
  let state = (seed + 1) >>> 0;
  for (let j = copy.length - 1; j > 0; j--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const at = state % (j + 1);
    [copy[j], copy[at]] = [copy[at], copy[j]];
  }
  return copy;
}
function describe(value, unit) { return `${value}${unit ? ` ${unit}` : ''}`; }
function context(scope, index) {
  if (!scope || scope.Pelajaran !== 'Matematika') throw new TypeError('Scope harus baris Matematika asli');
  if (!Number.isInteger(index) || index < 0 || index > 39) throw new RangeError('index harus 0..39');
  const topics = scope.Jenjang === 'SD' ? sdTopics : scope.Jenjang === 'SMP' ? smpTopics : [];
  const topic = topics.indexOf(scope.Topik);
  if (topic < 0 || scope.Kelas !== (scope.Jenjang === 'SD' ? 'Kelas 6' : 'Kelas 9')) throw new Error('Scope matematika tidak dikenal');
  const seed = index * 47 + topic * 101 + (scope.Jenjang === 'SD' ? 0 : 10007);
  const m = (scope.Jenjang === 'SD' ? elementary : secondary)(topic, index, levelFor(index));
  return { ...m, seed, type: typeFor(index) };
}

/** Menghasilkan tepat satu soal; hasil tidak memuat metadata internal generator. */
export function generateMath(scope, index) {
  const m = context(scope, index);
  const base = { question_text: m.stem, clue: m.clue, explanation: '' };
  if (m.type === 'SINGLE') {
    const fact = m.facts[targetFor(index)];
    const candidates = [fact.value, fact.value.add(fact.step), fact.value.add(fact.step.mul(2)), fact.value.sub(fact.step)];
    // Untuk besaran nonnegatif, hindari pengecoh negatif yang tidak bermakna.
    if (fact.value.n >= 0 && candidates[3].n < 0) candidates[3] = fact.value.add(fact.step.mul(3));
    base.question_text += `\nTentukan ${fact.label}.`;
    base.explanation = fact.work;
    base.options = permute(candidates.map((value, j) => ({ option_text: describe(value, fact.unit), is_correct: j === 0 })), m.seed);
  } else {
    const trueCount = 2 + (index % 2);
    const truePositions = new Set(permute([0, 1, 2, 3], m.seed + 41).slice(0, trueCount));
    const statements = m.facts.map((fact, j) => {
      const correct = truePositions.has(j);
      const value = correct ? fact.value : fact.value.add(fact.step.mul(1 + (index + j) % 3));
      return { text: `${fact.label[0].toUpperCase()}${fact.label.slice(1)} adalah ${describe(value, fact.unit)}.`, correct, work: fact.work };
    });
    const ordered = permute(statements, m.seed + 7);
    base.explanation = ordered.map(s => `${s.correct ? 'Benar' : 'Salah'}: ${s.text} ${s.work}`).join('\n');
    if (m.type === 'MA') {
      base.question_text += '\nPilih semua pernyataan yang benar (jawaban dapat lebih dari satu).';
      base.options = ordered.map(s => ({ option_text: s.text, is_correct: s.correct }));
    } else {
      base.question_text += '\nTentukan Benar atau Salah untuk setiap pernyataan.';
      base.category_items = ordered.map(s => ({ item_text: s.text, category_label: 'Benar / Salah', correct_category: s.correct ? 'Benar' : 'Salah', explanation: s.work }));
    }
  }
  return base;
}

// Parser CSV mendukung BOM, koma dalam kutip, serta kutip ganda ter-escape.
function parseCSV(text) {
  const rows = []; let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (quoted && text[i + 1] === '"') { field += '"'; i++; }
      else quoted = !quoted;
    } else if (!quoted && (ch === ',' || ch === '\n')) {
      row.push(field.replace(/\r$/, '')); field = '';
      if (ch === '\n') { rows.push(row); row = []; }
    } else field += ch;
  }
  if (field || row.length) { row.push(field.replace(/\r$/, '')); rows.push(row); }
  assert.equal(quoted, false, 'CSV memiliki kutip tidak berpasangan');
  const header = rows.shift().map(s => s.replace(/^\uFEFF/, ''));
  return rows.filter(r => r.some(Boolean)).map(r => Object.fromEntries(header.map((h, j) => [h, r[j]])));
}

function selfTest() {
  const scopes = parseCSV(readFileSync(new URL('../../docs/materi-topik.csv', import.meta.url), 'utf8')).filter(s => s.Pelajaran === 'Matematika');
  assert.equal(scopes.length, 31);
  assert.equal(scopes.filter(s => s.Jenjang === 'SD').length, 13);
  assert.equal(scopes.filter(s => s.Jenjang === 'SMP').length, 18);
  assert.deepEqual(new Set(scopes.filter(s => s.Jenjang === 'SD').map(s => s.Topik)), new Set(sdTopics));
  assert.deepEqual(new Set(scopes.filter(s => s.Jenjang === 'SMP').map(s => s.Topik)), new Set(smpTopics));
  // Identitas rasional diuji melalui perkalian silang integer, tanpa float.
  for (let n = -40; n <= 40; n++) for (let d = 1; d <= 40; d++) {
    const x = R(n, d), y = R(d + 1, d + 2);
    assert.equal(x.n * d, n * x.d);
    assert.equal(gcd(x.n, x.d), 1);
    assert.equal(String(x.add(y).sub(y)), String(x));
    assert.equal(String(x.mul(y).div(y)), String(x));
  }
  // Nilai pembanding dihitung terpisah untuk hasil akhir index 31 setiap topik,
  // mencakup pembagian bersisa, diskon bertahap, rata-rata laju, komposisi,
  // geometri gabungan, pengurutan, dan pengambilan tanpa pengembalian.
  const reference31 = {
    SD: ['1', '4', '34/39', '11/60', '66225', '100', '288/7', '498', '1517/50', '464', '83', '7800/131', '47'],
    SMP: ['225', '15', '32760/7619', '2410', '15129', '162400', '402300', '417', '2423', '103/2', '63700', '12312', '27450', '8624', '3894/7', '1728/13', '17/7', '185/418'],
  };
  for (const scope of scopes) {
    const topics = scope.Jenjang === 'SD' ? sdTopics : smpTopics;
    const m = context(scope, 31);
    assert.equal(String(m.facts[3].value), reference31[scope.Jenjang][topics.indexOf(scope.Topik)], `Oracle index 31: ${scope.Topik}`);
  }
  const seen = new Set(), normalized = new Set(), counts = { SINGLE: 0, MA: 0, CATEGORY: 0 };
  const patterns = new Set();
  let maxClue = 0;
  for (const scope of scopes) for (let index = 0; index < 40; index++) {
    const q = generateMath(scope, index), m = context(scope, index);
    const where = `${scope.Jenjang}/${scope.Topik}/${index}`;
    assert.deepEqual(q, generateMath({ ...scope }, index), `Tidak deterministik: ${where}`);
    for (const key of ['question_text', 'clue', 'explanation']) assert.ok(typeof q[key] === 'string' && q[key].trim(), `${where}: ${key}`);
    assert.ok(!/NaN|Infinity|undefined|\[object Object\]/.test(JSON.stringify(q)), where);
    const words = q.clue.trim().split(/\s+/).length;
    maxClue = Math.max(maxClue, words); assert.ok(words < 100, where);
    assert.ok(!seen.has(q.question_text), `Duplikat: ${where}`); seen.add(q.question_text);
    const norm = q.question_text.toLowerCase().replace(/\s+/g, ' ').trim();
    assert.ok(!normalized.has(norm), `Duplikat ternormalisasi: ${where}`); normalized.add(norm);
    assert.equal(m.facts.length, 4);
    for (const fact of m.facts) {
      assert.ok(fact.value.d > 0 && fact.step.n > 0);
      assert.equal(gcd(fact.value.n, fact.value.d), 1);
      assert.ok(fact.work.trim());
    }
    counts[m.type]++;
    if (m.type === 'CATEGORY') {
      assert.equal(q.options, undefined); assert.equal(q.category_items.length, 4);
      assert.equal(new Set(q.category_items.map(s => s.item_text)).size, 4);
      for (const item of q.category_items) {
        assert.equal(item.category_label, 'Benar / Salah');
        assert.ok(['Benar', 'Salah'].includes(item.correct_category));
        const fact = m.facts.find(f => item.item_text.toLowerCase().startsWith(f.label.toLowerCase() + ' adalah '));
        assert.ok(fact, where);
        assert.equal(item.correct_category === 'Benar', item.item_text === `${fact.label[0].toUpperCase()}${fact.label.slice(1)} adalah ${describe(fact.value, fact.unit)}.`);
        assert.equal(item.explanation, fact.work);
      }
    } else {
      assert.equal(q.category_items, undefined); assert.equal(q.options.length, 4);
      assert.equal(new Set(q.options.map(o => o.option_text)).size, 4, where);
      q.options.forEach(o => assert.equal(typeof o.is_correct, 'boolean'));
      const correct = q.options.filter(o => o.is_correct);
      assert.equal(correct.length, m.type === 'SINGLE' ? 1 : 2 + index % 2, where);
      if (m.type === 'SINGLE') {
        const fact = m.facts[targetFor(index)];
        assert.equal(correct[0].option_text, describe(fact.value, fact.unit));
        assert.equal(q.explanation, fact.work);
      } else {
        patterns.add(q.options.map(o => Number(o.is_correct)).join(''));
        for (const option of q.options) {
          const fact = m.facts.find(f => option.option_text.toLowerCase().startsWith(f.label.toLowerCase() + ' adalah '));
          assert.ok(fact, where);
          assert.equal(option.is_correct, option.option_text === `${fact.label[0].toUpperCase()}${fact.label.slice(1)} adalah ${describe(fact.value, fact.unit)}.`);
        }
      }
    }
  }
  assert.equal(seen.size, 1240);
  assert.deepEqual(counts, { SINGLE: 744, MA: 248, CATEGORY: 248 });
  assert.ok(patterns.size >= 6, `Pola MA kurang bervariasi: ${patterns.size}`);
  for (const i of [-1, 40, 0.5, NaN]) assert.throws(() => generateMath(scopes[0], i));
  assert.throws(() => generateMath({ ...scopes[0], Topik: 'tidak ada' }, 0));
  assert.throws(() => generateMath({ ...scopes[0], Pelajaran: 'IPA' }, 0));
  console.log(JSON.stringify({ status: 'PASS', scopes: scopes.length, questions: seen.size, unique_normalized: normalized.size, counts, ma_patterns: patterns.size, max_clue_words: maxClue, rational_identity_cases: 3240, independent_reference_cases: 31 }, null, 2));
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) selfTest();
