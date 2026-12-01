'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = __dirname;
const read = name => JSON.parse(fs.readFileSync(path.join(root, name), 'utf8'));
const write = (name, value) => fs.writeFileSync(path.join(root, name), JSON.stringify(value, null, 2) + '\n');
const fields = ['topic','difficulty','question_type','stimulus','pertanyaan','options','categories','answers','clue','pembahasan','strategy','check'];
const source = [1,2,3].flatMap(t => read(`topic${t}-group2.json`));
const oldAudits = [1,2,3].flatMap(t => read(`audit-topic${t}-group2.json`));
const questions = source.map(q => Object.fromEntries(fields.map(k => [k, structuredClone(q[k])])));
const changes = new Map();
const reasons = new Map();
function edit(code, field, after, reason) {
  const q = questions[code - 1761];
  const before = structuredClone(q[field]);
  q[field] = after;
  if (!changes.has(code)) changes.set(code, []);
  changes.get(code).push({field, before, after, reason});
}
function option(code, index, text, reason, review) {
  const opts = [...questions[code - 1761].options]; opts[index] = text;
  edit(code, 'options', opts, reason);
  reasons.set(`${code}:${index}`, review);
}
edit(1783, 'options', [questions[22].options[0], 'Penambahan tempat sampah pada acara pertama belum mencegah terkumpulnya banyak gelas sekali pakai.', ...questions[22].options.slice(2)], 'Tidak ada data sebelum penambahan tempat sampah; banyaknya gelas tersisa tidak membuktikan tidak terjadi penurunan.');
reasons.set('1783:1', 'Banyak gelas masih ditemukan meskipun tempat sampah ditambah; pernyataan tidak lagi mengklaim perubahan jumlah tanpa data awal.');
edit(1783, 'pembahasan', 'Pada acara pertama masih terkumpul banyak gelas meskipun tempat sampah ditambah. Teks tidak menyebut jumlah sebelum penambahan tempat sampah sehingga tidak dapat dipastikan apakah jumlahnya turun. Perubahan penyediaan minum pada acara berikutnya disertai jumlah gelas lebih sedikit, bukan hilangnya seluruh jenis sampah.', 'Membatasi simpulan pada pengamatan yang tersedia, bukan efek kausal atau pembandingan tanpa data.');
edit(1785, 'strategy', 'Uji setiap pilihan: apakah merangkum tujuan tindakan tanpa menghapus kebutuhan perawatan?', 'Menghapus bocoran bahwa hanya satu pilihan benar pada soal jawaban majemuk.');
for (const [code, text] of [[1807,'Apakah setiap tindakan pilihanmu benar-benar dilakukan Raka untuk membantu Ali?'],[1809,'Apakah penilaian tiap pernyataan sesuai dengan kejadian sebelum dan sesudah barang ditemukan?'],[1810,'Apakah setiap penilaian didukung cerita, bukan kejadian yang kamu tambahkan sendiri?'],[1826,'Apakah setiap pilihan menghormati kesiapan Risa sebagaimana terlihat dalam dialog?']]) edit(code,'check',text,'Petunjuk pemeriksaan harus menguji bukti, bukan mengungkap atau mengarahkan jumlah kunci.');
edit(1804,'stimulus','Laras selesai menyeberangi kolam dengan berenang. Biasanya ia berhenti di tengah dan berpegangan pada tali pembatas, tetapi kali ini ia mencapai tepi seberang tanpa berhenti. “Latihanmu setiap sore berhasil,” kata pelatih. Laras tersenyum sambil mengangkat kedua tangannya.','Mengurangi pengulangan konteks latihan puisi dengan 1766 dan 1849; tetap menilai sebab kebanggaan dari kemajuan yang tampak.');
option(1804,0,'Ia mendapat kacamata renang baru dari pelatih.','Menyelaraskan pengecoh dengan konteks renang.','Tidak ada pemberian kacamata; kebanggaan ditandai setelah berhasil menyeberang.');
option(1804,3,'Semua temannya gagal menyeberangi kolam.','Menyelaraskan pengecoh dengan konteks renang.','Tidak ada hasil renang teman yang diceritakan.');
edit(1804,'clue','Cari hubungan antara latihan sore dan keberhasilan Laras mencapai tepi seberang.','Menyelaraskan petunjuk dengan stimulus baru.');
edit(1804,'pembahasan','Laras berhasil mencapai tepi seberang tanpa berhenti, berbeda dari kebiasaannya berpegangan pada tali di tengah kolam. Ucapan pelatih menghubungkan kemajuan itu dengan latihan. Karena itu ia bangga atas hasil usahanya.','Menyelaraskan bukti kunci C dengan stimulus baru.');
reasons.set('1804:1','Kemajuan tidak berarti latihan selanjutnya tidak diperlukan.');
reasons.set('1804:2','Keberhasilan menyeberang tanpa berhenti dan ucapan pelatih menunjukkan hasil latihan.');
edit(1805,'stimulus','Reno membeli buku tulis di koperasi. Setelah menerima uang kembalian, ia menghitungnya dan menemukan jumlahnya lebih banyak dua ribu rupiah. Reno kembali ke meja petugas. “Kembaliannya berlebih, Bu,” katanya sambil menyerahkan dua ribu rupiah itu.','Membedakan cerita dari penghapus temuan pada 1841; sifat jujur tetap ditunjukkan oleh tindakan konkret.');
edit(1805,'options',['takut menghitung uang kembalian','jujur terhadap uang yang bukan haknya','enggan berbicara kepada petugas','ingin menukar buku tulisnya'],'Menyesuaikan seluruh opsi dengan transaksi koperasi tanpa mengganti kunci B.');
['Reno justru menghitung kembalian dan mengetahui kelebihannya.','Ia mengembalikan uang yang melebihi haknya tanpa diminta.','Ia kembali dan berbicara langsung kepada petugas.','Tidak ada permintaan menukar buku; ia menyerahkan kelebihan uang.'].forEach((r,i)=>reasons.set(`1805:${i}`,r));
edit(1805,'clue','Perhatikan apa yang Reno lakukan setelah menemukan kelebihan kembalian.','Menyesuaikan petunjuk dengan bukti baru.');
edit(1805,'pembahasan','Reno menyadari uang kembaliannya berlebih dan menyerahkan kelebihan itu kepada petugas. Ia tidak mengambil uang yang bukan haknya. Tindakan ini menunjukkan kejujuran.','Menyesuaikan penalaran kunci dengan transaksi koperasi.');
edit(1805,'strategy','Nilai sifat dari keputusan tokoh ketika menerima sesuatu melebihi haknya.','Menyesuaikan strategi dengan konteks baru.');
edit(1805,'check','Apakah sifat yang dipilih sesuai dengan tindakan menghitung dan mengembalikan kelebihan uang?','Menghapus rujukan penghapus dan pertanyaan kepada kelas.');
edit(1814,'stimulus',questions[53].stimulus.replace('Paket bibit kelas datang','Sebuah paket datang'),'Menjaga sudut pengetahuan: isi paket belum diketahui Arga sebelum izin membuka.');
edit(1815,'stimulus',questions[54].stimulus.replace('Damar gagal menerima bola dan tertawa keras.', 'Damar gagal menerima bola. Ia menunduk dan wajahnya memerah, lalu tertawa keras.'),'Menambahkan penanda teramati agar tafsir rasa tidak enak tidak hanya bertumpu pada candaan.');
edit(1831,'stimulus',questions[70].stimulus.replace('Larasati menyorot kartu urutan yang disiapkannya dan memberi isyarat jeda.', 'Larasati mengangkat kartu urutan bertulisan besar yang disiapkannya agar terlihat oleh pembawa acara, lalu memberi isyarat jeda.'),'Memperjelas cara kartu dari meja lampu membantu pembawa acara; tidak mengandalkan sorotan yang tidak jelas.');
const hard = [
[1871,0,'Dahulukan hiasan panggung; Arum dapat mendengar teman membacakan buku yang tersedia.','Mengganti pengecoh normatif dangkal dengan alternatif yang tampak membantu tetapi belum memberi akses membaca mandiri.','Mendengar bacaan teman tidak memenuhi kebutuhan Arum ikut membaca; panitia menyediakan huruf besar.'],
[1872,1,'Ia memperbaiki sumber secara diam-diam agar Viko tidak perlu membahas kesalahannya dengan kelompok.','Menguji perbedaan perbaikan diam-diam dan tanggung jawab terbuka, bukan janji bebas konsekuensi yang mudah ditolak.','Nara justru melibatkan anggota lain dan guru; tindakan diam-diam tidak sesuai proses cerita.'],
[1873,0,'Pelaporan bantuan sebaiknya dihentikan sementara sampai semua keluarga bersedia difoto.','Menguji pemisahan transparansi laporan dari izin publikasi identitas.','Laporan barang dan foto paket tetap dapat diterbitkan tanpa menunggu izin foto wajah.'],
[1874,2,'Menetapkan pilihan dari suara tanpa alat merupakan cara paling adil karena kondisi ujinya lebih sederhana.','Memberi dasar penilaian alternatif yang masuk akal tetapi tidak relevan dengan kondisi lomba.','Lomba memakai pengeras suara; kesederhanaan uji tanpa alat bukan alasan mengabaikan kondisi nyata.'],
[1875,3,'Kejujuran label sudah cukup untuk melanjutkan penjualan kue tanpa memeriksa kelayakannya.','Menguji apakah pembaca menggabungkan kejujuran dengan keselamatan, bukan memilih penolakan klaim beracun yang ekstrem.','Wati meminta pemeriksaan kelayakan selain keterangan jujur; label bukan pengganti pemeriksaan.'],
[1876,0,'Janji kepada redaksi harus dipenuhi lebih dahulu; izin Nenek dapat dibicarakan lagi setelah kisah terbit.','Memperkuat konflik dua kewajiban dengan pengecoh yang memprioritaskan janji tetapi menunda persetujuan.','Persetujuan harus dihormati sebelum publikasi; Rosa merundingkan pengganti, bukan meminta izin setelah terbit.']
];
for(const [c,i,t,r,v] of hard) option(c,i,t,r,v);
// Ulasan opsi yang tidak berubah dipertahankan sesudah dibaca dan ditelaah; bukan dibuat ulang dengan templat verdict.
const tokens = s => new Set(s.toLowerCase().normalize('NFKC').match(/[a-z0-9]+/g) || []);
function compare(qs) {
 const sets=qs.map(q=>tokens(q.stimulus)), pairs=[];
 for(let i=0;i<qs.length;i++) for(let j=i+1;j<qs.length;j++) {
 const intersection=[...sets[i]].filter(w=>sets[j].has(w)).length;
 pairs.push({kode_a:1761+i,kode_b:1761+j,jaccard:intersection/(sets[i].size+sets[j].size-intersection)});
 }
 return pairs.sort((a,b)=>b.jaccard-a.jaccard || a.kode_a-b.kode_a || a.kode_b-b.kode_b);
}
const initial=compare(source), pairs=compare(questions);
const pairNotes = {
 '1766-1804':'Awalnya sama-sama latihan puisi dengan kemajuan penampilan. 1804 diganti renang; keterampilan ide pokok dan sebab kebanggaan tetap berbeda.',
 '1805-1841':'Awalnya sama-sama penghapus temuan dikembalikan. 1805 diganti kelebihan kembalian koperasi; 1841 tetap konflik keinginan memiliki barang.',
 '1855-1870':'Sama-sama komunikasi saat kewajiban terhambat. 1855 menilai permintaan maaf dan penjadwalan ulang karena urusan keluarga; 1870 menilai pencegahan lupa dan pesan keterlambatan. Tidak berbagi alur atau kunci identik.',
 '1852-1872':'Sama-sama integritas sumber: 1852 pelaporan pengamatan meski melawan dugaan; 1872 kesetiaan pada teman dan perbaikan salinan tanpa sumber. Konflik dan bukti berbeda.',
 '1813-1849':'Sama-sama bantuan/umpan balik yang menjaga perasaan. 1813 inferensi alasan bantuan privat; 1849 klasifikasi amanat kritik membangun. Dipertahankan sebagai kompetensi berbeda.',
 '1852-1877':'Kesamaan kata tanaman/kelompok tidak menjadikan konflik sama: pencatatan hasil versus pemeriksaan benturan jadwal dan pembagian kontribusi.',
 '1864-1874':'Kejelasan huruf poster dan kejelasan suara lomba sama-sama akses pesan; kerja sama keahlian berbeda dari keadilan kondisi penilaian.',
 '1802-1850':'Kewajiban sederhana berbeda: mengembalikan bola meski berjalan sendiri versus menghemat air dan melaporkan kerusakan.',
 '1815-1833':'Keduanya bertema latihan/permainan; 1815 menafsir candaan lewat latihan lanjutan, 1833 membandingkan pengetahuan individu dan mendengar tim.',
 '1792-1799':'Keduanya membatasi inferensi karena faktor pengganggu, tetapi pot/lokasi berbeda dari burung/waktu dan kebisingan; bentuk tunggal dan kategori juga berbeda.',
 '1766-1843':'Puisi dan seruling sama-sama latihan; tujuan ringkasan informasi berbeda dari amanat ketekunan. Pengulangan ketiga konteks puisi sudah dikurangi melalui 1804.',
 '1814-1842':'Kebun merupakan latar saja: izin membuka paket versus menuntaskan tugas menyiram sebelum bermain.',
 '1815-1819':'Kemajuan setelah latihan muncul pada keduanya; 1815 menafsir candaan yang berbeda dari tindakan, 1819 menafsir perubahan keberanian melalui kartu kata kunci.',
 '1786-1792':'Sama-sama pembatasan kesimpulan dari bukti: perbedaan ingatan tahun wawancara versus percobaan tanaman yang lokasinya berbeda.',
 '1842-1845':'Tanggung jawab sama sebagai tema luas, tetapi menyiram sebelum bermain berbeda dari mengakui pot pecah dan memperbaiki akibat.',
 '1766-1849':'Konteks puisi masih berulang, tetapi 1766 merangkum latihan artikulasi dan napas sedangkan 1849 menilai cara memberi kritik yang spesifik serta menghargai kesempatan orang lain. Dipertahankan dengan mencatat kemiripan tema, bukan menyatakan konteks seluruhnya berbeda.',
 '1802-1842':'Keduanya mendahulukan tanggung jawab daripada ikut teman. 1802 menilai sifat Bima dari pengembalian bola yang telanjur dibawa; 1842 menilai amanat menjalankan jadwal perawatan bibit. Kesamaan moral disengaja antarkompetensi, objek dan urutan kejadian berbeda.',
 '1761-1774':'Kesamaan kosakata kelas dan buku: 1761 merangkum pemeliharaan sudut baca, sedangkan 1774 menyimpulkan prioritas keterlacakan sumber dibanding jumlah artikel. Tidak berbagi konflik atau gagasan pokok.',
 '1792-1867':'Keduanya meminta kehati-hatian bukti, tetapi 1792 membatasi hubungan sebab akibat percobaan pot yang berbeda lokasi; 1867 menghindari tuduhan pelaku sampah tanpa pengamatan. Objek inferensi dan bentuk penilaian berbeda.'
};
const reviewedPairs = [...new Map([...initial.slice(0,15),...pairs.slice(0,15)].map(p=>[`${p.kode_a}-${p.kode_b}`,p])).values()].map(p=>({...p, editorial_review:pairNotes[`${p.kode_a}-${p.kode_b}`] || `Kemiripan leksikal diperiksa bersama tuntutan soal: ${questions[p.kode_a-1761].pertanyaan} / ${questions[p.kode_b-1761].pertanyaan}. Tema umum dapat berulang, tetapi stimulus, tindakan penentu, dan objek penilaian tidak identik. Tidak dinyatakan bebas kemiripan semantik.`}));
const provenance = 'Referensi hanya konteks karakter, bukan standar asesmen. Kutipan manifest terpotong; badan artikel lokal 2405 karakter terbaca sampai kredit penulis, kelengkapan terhadap web tidak diverifikasi ulang. Homepage hanya konteks/penemuan tautan. Pusmendik gagal diambil dan tidak digunakan. Soal orisinal, bukan adaptasi yang diklaim dari artikel.';
const items=questions.map((q,i)=>{
 const code=1761+i, a=oldAudits[i]; assert.equal(Number(a.kode_induk),code);
 const reviews=a.option_reviews.map((r,j)=>({...r,option:'ABCD'[j],text:q.options[j],reason:reasons.get(`${code}:${j}`)||r.reason}));
 const nearest=pairs.find(p=>p.kode_a===code||p.kode_b===code);
 return {kode_induk:code,index:i+1,topic_index:Math.floor(i/40)+1,index_in_topic:i%40+1,topic:q.topic,reasoning:q.pembahasan,option_reviews:reviews,
 difficulty_review:a.difficulty_review + (q.difficulty==='SULIT'?' Batas penilaian: sebagian pengecoh masih mudah ditolak; label SULIT menunjukkan integrasi bukti/konflik, bukan tingkat keberhasilan terukur.':''),
 ambiguity_review:code===1783?'B kini menyatakan gelas masih banyak, bukan mengklaim tidak berkurang tanpa data awal. A adalah kemungkinan cara mengurangi, bukan jaminan sebab tunggal.':code===1815?'Wajah memerah dan menunduk memperkuat tafsir rasa tidak enak; latihan tambahan mendukung niat memperbaiki.':a.ambiguity_review,
 similarity_review:{scope:'120 stimulus group2; tidak membandingkan group1 atau seluruh bank',nearest_pair:nearest,editorial_note:reviewedPairs.filter(p=>p.kode_a===code||p.kode_b===code).map(p=>p.editorial_review),limitation:'Jaccard token unik tanpa stopword/stemming tidak mendeteksi semua parafrasa atau kesamaan alur; penilaian semantik dilakukan secara editorial.'},
 corrections:changes.get(code)||[],historical_source_corrections:a.corrections,reference_note:provenance,
 final_review:{key:q.answers,decision:changes.has(code)?'Direvisi; kunci dan empat opsi diperiksa kembali.':'Dipertahankan setelah telaah bukti, kunci, empat opsi dan tuntutan baca.',scope:'Telaah editorial, bukan uji siswa/kalibrasi psikometrik. Catatan koreksi historis bukan perubahan integrasi.'}};
});
const manifest=read('reference-group1.json');
const body=fs.readFileSync(path.join(root,'reference-group1-article-body.txt'),'utf8');
const reference={group:2,new_fetch_performed:false,local_manifest:'reference-group1.json',sources:manifest,interpretation:provenance,article:{title:'Presiden: Guru Berperan Penting dalam Pendidikan Karakter Bangsa',url:'https://badanbahasa.kemendikdasmen.go.id/kegiatan-detail/2043/presiden:-guru-berperan-penting-dalam-pendidikan-karakter-bangsa',original_fetch_time:'2026-11-30T19:02:22.557Z',local_body:'reference-group1-article-body.txt',characters:body.length,read_scope:'Seluruh isi lokal hingga (Desliana Maulipaksi). Kutipan dalam manifest berhenti lebih awal; tampilan alat pernah memotong baris panjang. Itu bukan bukti bahwa badan lokal berhenti pada sekolah satu.',web_completeness:'Tidak diverifikasi ulang; tidak ada fetch baru.',use:'Kejujuran, integritas, kerja keras, disiplin, kerja sama, kreativitas sebagai konteks; bukan standar asesmen, sumber stimulus, atau dasar kesulitan empiris.'},homepages:{files:['reference-group1-source3.txt','reference-group1-source4.txt'],use:'Navigasi, konteks lembaga, dan penemuan tautan artikel saja; bukan materi substantif penyusunan soal.'},failed_sources:'Seluruh entri Pusmendik yang gagal pada manifest tidak dianggap telah terbaca dan tidak digunakan sebagai standar.',originality:'Stimulus ditulis orisinal; tidak diklaim sebagai adaptasi artikel.',inherited_metadata_correction:'Keterangan audit sumber bahwa badan lokal terpotong pada sekolah satu tidak diteruskan; teks lokal sebenarnya berlanjut hingga kredit penulis. read_complete pada manifest hanya bermakna pembacaan salinan lokal, bukan verifikasi kelengkapan web.'};
const checks=[];
function check(name,fn){fn(); checks.push({name,status:'PASS'});}
check('120 soal, 120 audit, 480 ulasan',()=>{assert.equal(questions.length,120);assert.equal(items.length,120);assert.equal(items.flatMap(a=>a.option_reviews).length,480);});
check('Skema urut, opsi, kunci, kategori, clue, kode',()=>questions.forEach((q,i)=>{
 assert.deepEqual(Object.keys(q),fields); assert.equal(q.options.length,4);q.options.forEach(o=>{assert.equal(typeof o,'string');assert.ok(o.trim());assert.ok(!/[\r\n]/.test(o));});assert.ok(q.clue.trim().split(/\s+/).length<100);
 assert.equal(items[i].kode_induk,1761+i);assert.deepEqual(items[i].final_review.key,q.answers);
 if(q.question_type==='PGK_KATEGORI'){assert.equal(q.categories.length,2);assert.equal(new Set(q.categories).size,2);assert.equal(q.answers.length,4);q.answers.forEach(a=>assert.ok(q.categories.includes(a)));}
 else {assert.equal(q.categories.length,0);assert.ok(q.answers.length>=1);assert.equal(new Set(q.answers).size,q.answers.length);q.answers.forEach(a=>assert.ok('ABCD'.includes(a)&&a.length===1));if(q.question_type==='PG_TUNGGAL')assert.equal(q.answers.length,1);}
}));
const distributions=[];
check('Distribusi per topik dan blok kesulitan',()=>{for(let t=0;t<3;t++){const block=questions.slice(t*40,t*40+40);assert.equal(new Set(block.map(q=>q.topic)).size,1);for(const [start,end,difficulty,counts] of [[0,10,'MUDAH',[6,2,2]],[10,30,'SEDANG',[12,4,4]],[30,40,'SULIT',[6,2,2]]]){const part=block.slice(start,end);part.forEach(q=>assert.equal(q.difficulty,difficulty));const actual=['PG_TUNGGAL','PGK_MA','PGK_KATEGORI'].map(type=>part.filter(q=>q.question_type===type).length);assert.deepEqual(actual,counts);distributions.push({topic:t+1,difficulty,PG_TUNGGAL:actual[0],PGK_MA:actual[1],PGK_KATEGORI:actual[2]});}}});
check('Stimulus unik dan seluruh 7140 pasangan dihitung',()=>{assert.equal(new Set(questions.map(q=>q.stimulus.trim().toLowerCase().replace(/\s+/g,' '))).size,120);assert.equal(pairs.length,7140);});
const categoryPatterns=questions.filter(q=>q.question_type==='PGK_KATEGORI').map(q=>q.answers.map(a=>q.categories.indexOf(a)).join(''));
check('Pola kategori bervariasi dan bukan semuanya 2:2',()=>{assert.ok(new Set(categoryPatterns).size>1);assert.ok(categoryPatterns.some(p=>[...p].filter(c=>c==='0').length!==2));});
const similarity={method:'Jaccard himpunan token huruf/angka lowercase NFKC; tanpa stopword atau stemming',pairs_compared:pairs.length,baseline_top15:initial.slice(0,15),final_top15:pairs.slice(0,15),editorially_reviewed_pairs:reviewedPairs,limitations:'Skor leksikal bukan bukti plagiarisme, bukan jaminan keunikan semantik; hanya 120 stimulus group2. Tema kerja sama, jujur, dan latihan tetap berulang sesuai topik.'};
write('group2.json',questions);
write('audit-group2.json',{group:2,scope:'Telaah seluruh 120 soal dan 480 opsi; ulasan sumber yang sesuai dipertahankan, ulasan terdampak revisi diperbarui. Tidak ada uji empiris.',codes:{first:1761,last:1880},similarity,correction_summary:{items_changed:changes.size,field_changes:[...changes.values()].flat().length},items});
write('reference-group2.json',reference);
write('validasi-group2.json',{status:'PASS',empirical_testing:false,checks,distributions,category_patterns:[...new Set(categoryPatterns)],similarity_pairs:pairs.length,highest_similarity:pairs[0],items_changed:changes.size,field_changes:[...changes.values()].flat().length});
console.log(JSON.stringify({status:'PASS',questions:questions.length,reviews:480,items_changed:changes.size,field_changes:[...changes.values()].flat().length,highest_similarity:pairs[0],distributions},null,2));
