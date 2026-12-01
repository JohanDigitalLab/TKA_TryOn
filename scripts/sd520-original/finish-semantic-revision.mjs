import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
const d=path.dirname(fileURLToPath(import.meta.url)),read=f=>JSON.parse(fs.readFileSync(path.join(d,f),'utf8')),write=(f,x)=>fs.writeFileSync(path.join(d,f),JSON.stringify(x,null,2)+'\n'),sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const a=read('audit-content.json'),s=read('semantic-review-decisions.json'),r=read('semantic-revision-report.json'),g=read('group4.json'),item=a.items[1464-1081],q=g[1464-1441];
// Pemeriksaan lintas bank menemukan rancangan bidang potong terlalu dekat dengan1473.
const final={stimulus:'Kerangka kubus mempunyai titik sudut A, B, C, D berurutan pada sisi bawah dan E, F, G, H tepat di atasnya. Seekor semut berjalan dari A ke G hanya melalui rusuk kerangka; setiap rusuk panjangnya sama.',pertanyaan:'Pilih semua pernyataan yang benar.',options:['Rute A–B–C–G melalui tiga rusuk.','Jarak minimum A ke G adalah tiga rusuk.','Semut dapat mencapai G dari A hanya melalui dua rusuk.','Ruas lurus A–G merupakan rusuk kubus.'],answers:['A','B'],pembahasan:'A dan G berbeda posisi pada tiga arah: kiri-kanan, depan-belakang, dan bawah-atas. Satu rusuk hanya mengubah satu arah, sehingga diperlukan sedikitnya tiga rusuk. Rute A–B–C–G mencapai batas ini.',clue:'Satu langkah pada rusuk hanya mengubah satu dari tiga arah posisi.',strategy:'Jarak minimum pada graf kerangka kubus',check:'A: A–B–C–G memakai tiga rusuk. B: jarak minimum tiga. C: dua tidak cukup. D: A–G diagonal ruang.'};
Object.assign(q,final);const reasons=['A–B, B–C dan C–G semuanya rusuk kubus.','Tiga arah posisi harus berubah dan rute tiga rusuk tersedia.','Dua langkah hanya mengubah paling banyak dua arah posisi.','A–G adalah diagonal ruang, bukan rusuk.'];
for(const c of a.corrections.filter(c=>c.question_code===item.question_code&&c.stage==='revisi_semantik'))c.after=q[c.field];
// Kunci akhir B berbeda dari kunci historis C dan rancangan sementara A.
const key=a.corrections.find(c=>c.question_code===item.question_code&&c.field==='answers'&&c.stage==='revisi_semantik');if(key)key.after=q.answers;
item.source_question=q;item.source_sha256=sha(JSON.stringify(q));item.verified_answers=q.answers;item.reasoning=q.pembahasan;item.option_reviews=q.options.map((text,i)=>({label:'ABCD'[i],text,verdict:i<2?'memenuhi':'tidak_memenuhi',reasoning:reasons[i],reasoning_scope:'per_option_revision'}));
for(const list of [a.revisions,r.revisions]){const x=list.find(x=>x.question_code===item.question_code);x.new_strategy=q.strategy;x.option_reviews=item.option_reviews;}
for(const p of [...s.decisions,...s.additional_repetitions])if(p.b===item.question_code){p.b_full=q;p.stimulus_b=q.stimulus;p.question_b=q.pertanyaan;p.reason='1464: jaring kubus diganti menjadi jarak minimum pada graf kerangka kubus, bukan pelipatan atau relabel jaring.';}
for(const list of [s.resolved_pairs,r.resolved_pairs])list.find(x=>x.b===item.question_code).new_strategy=q.strategy;
for(const t of s.topic_reviews)if(t.topic===q.topic)t.repetition_warning=t.repetition_warning.replace('Menentukan bidang batas baru dari tiga titik potong',q.strategy);
a.summary.changed_keys=a.items.filter(x=>JSON.stringify(x.original_answers)!==JSON.stringify(x.verified_answers)).length;r.summary=a.summary;
write('group4.json',g);a.sources[3].sha256=sha(fs.readFileSync(path.join(d,'group4.json')));write('audit-content.json',a);write('semantic-review-decisions.json',s);r.cross_bank_check='Rancangan bidang potong1464 ditolak karena terlalu dekat1473; versi final memakai graf kerangka kubus.';write('semantic-revision-report.json',r);
