const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('../.local/qa-browser/node_modules/playwright');
const {fixture,session}=require('./reconstruction-fixtures.cjs');
const base=process.argv[2],output=process.argv[3];
if(!/^http:\/\/127\.0\.0\.1:\d+$/.test(base)||new URL(base).port==='3100'||!output)throw Error('Own isolated server required');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--disable-background-networking','--disable-component-update','--disable-sync','--no-pings','--proxy-server=http://127.0.0.1:9','--proxy-bypass-list=127.0.0.1','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']});
 const report={cases:[],unexpected:[],errors:[],limitations:['Synthetic auth fixture, missing backend capability expected; no live database.']};
 try{
 for(const viewport of [{width:1440,height:1000},{width:390,height:844}]){
 const context=await browser.newContext({viewport,serviceWorkers:'block'});
 await context.routeWebSocket('**/*',s=>{report.unexpected.push(s.url());s.close();});
 await context.route('**/*',async route=>{const req=route.request(),u=new URL(req.url());if(u.origin===base)return route.continue();const r=fixture(u.href,{method:req.method(),headers:req.headers(),body:req.postData()});if(!r||r.unexpected){report.unexpected.push(u.href);return route.abort();}return route.fulfill({status:r.status,contentType:'application/json',headers:r.headers,body:JSON.stringify(r.data)});});
 const page=await context.newPage();page.setDefaultTimeout(30000);page.on('pageerror',e=>report.errors.push(e.message));
 await page.goto(base);await page.evaluate(s=>localStorage.setItem('sb-offline-auth-token',JSON.stringify(s)),session('admin'));await page.goto(base+'/admin/import',{waitUntil:'networkidle'});
 const files=fs.readdirSync(path.join(__dirname,'../storage/wyogap-original')).filter(n=>n.endsWith('.xlsx'));
 for(const [index,name] of files.entries()){await page.locator('input[type=file]').first().setInputFiles(path.join(__dirname,'../storage/wyogap-original',name));const section=page.getByRole('region',{name:'Workbook asli Wyogap'});await section.waitFor();assert.equal(await section.locator(':scope > details').count(),name.includes('smp')?6:7);const button=section.getByRole('button',{name:'Impor ke Bank Soal DRAFT + arsip private',exact:true});assert.equal(await button.isEnabled(),false);
 const maps=[['sd','BI-SD','6'],['sd','MAT-SD','6'],['smp','BI-SMP','9'],['smp','MAT-SMP','9']];const [level,subject,grade]=maps[index];
 await section.getByText(new RegExp(`${index===3?720:520} soal perlu pelengkapan metadata; 0 kelompok`)).waitFor();
 assert.equal(await section.locator('pre').count(),0);
 assert.equal(await section.getByText(/Metadata akademik wajib perlu dilengkapi; bukan kerusakan soal/).count(),1);
 await section.getByLabel('Mapping mata pelajaran',{exact:true}).selectOption(subject);
 assert.equal(await section.getByLabel('Mapping jenjang',{exact:true}).inputValue(),level);
 assert.equal(await section.getByLabel('Mapping kelas',{exact:true}).inputValue(),grade);
 assert.equal(await section.getByLabel('Mapping kelas',{exact:true}).isDisabled(),true);
 await section.getByText(/Validasi lokal lolos/).waitFor();await section.getByRole('checkbox').check();assert.equal(await button.isEnabled(),true);
 await section.getByLabel('Mapping mata pelajaran',{exact:true}).selectOption('');assert.equal(await button.isEnabled(),false);assert.equal(await section.getByRole('checkbox').isChecked(),false);
 assert.equal(await section.getByLabel('Mapping jenjang',{exact:true}).inputValue(),'');
 assert.equal(await section.getByLabel('Mapping kelas',{exact:true}).inputValue(),'');
 await section.getByLabel('Mapping jenjang',{exact:true}).selectOption('sma');
 assert.equal(await section.getByLabel('Mapping mata pelajaran',{exact:true}).locator('option[value="MAT-SMP"]').count(),0);
 await section.getByLabel('Mapping jenjang',{exact:true}).selectOption('');
 await section.getByLabel('Mapping mata pelajaran',{exact:true}).selectOption(subject);await section.getByRole('checkbox').check();
 const sourceDetails=section.locator(':scope > details').first();await sourceDetails.locator('summary').first().click();
 const raw=sourceDetails.locator('details').first();await raw.locator('summary').click();await raw.locator('pre').waitFor({state:'attached'});assert.equal(await raw.locator('pre').count(),1);await sourceDetails.locator('summary').first().click();await section.locator('pre').waitFor({state:'detached'});assert.equal(await section.locator('pre').count(),0);
 assert.equal(await section.evaluate(el=>el.scrollWidth<=el.clientWidth),true,JSON.stringify(await section.evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth,overflow:[...el.querySelectorAll('*')].filter(c=>c.getBoundingClientRect().right>el.getBoundingClientRect().right).slice(0,12).map(c=>({tag:c.tagName,text:c.textContent.slice(0,90),width:c.getBoundingClientRect().width}))}))));
 if(name===files[0]){const response=page.waitForResponse(r=>r.url().includes('/api/import/wyogap?action=import-bank'));await button.click();assert.equal((await response).status(),409);await section.getByRole('alert').filter({hasText:/Kontrak Bank Wyogap V2/}).waitFor();}
 await section.getByLabel('Mode publikasi Wyogap',{exact:true}).selectOption('PUBLISH_ALL');
 const publish=section.getByRole('button',{name:'Impor dan terbitkan SEMUA soal + arsip private',exact:true});assert.equal(await publish.isEnabled(),false);
 if(index===0) assert.equal(await section.getByLabel('Hak penggunaan Wyogap',{exact:true}).inputValue(),'');
 await section.getByLabel('Hak penggunaan Wyogap',{exact:true}).selectOption('IZIN_TERTULIS');
 await section.getByLabel('Referensi sumber/bukti izin',{exact:true}).fill('Local permission evidence');
 await section.getByLabel(/Catatan verifikasi operator/).fill('Local operator verifies all metadata and answers');
 await section.getByRole('checkbox',{name:/Saya memverifikasi hak/}).check();
 await section.getByRole('checkbox',{name:/Saya memeriksa seluruh metadata/}).check();
 await section.getByRole('checkbox',{name:/Saya secara eksplisit/}).check();assert.equal(await publish.isEnabled(),true);
 await section.getByLabel(/Catatan verifikasi operator/).fill('Changed evidence');assert.equal(await publish.isEnabled(),false);
 await section.getByLabel('Mode publikasi Wyogap',{exact:true}).selectOption('DRAFT');assert.equal(await button.isEnabled(),false);
 report.cases.push({width:viewport.width,file:name,status:'PASS'});
 }
 await page.screenshot({path:path.join(output,`wyogap-${viewport.width}.png`),fullPage:true});await context.close();
 }
 }finally{await browser.close();fs.writeFileSync(path.join(output,'wyogap-browser-report.json'),JSON.stringify(report,null,2));}
 assert.equal(report.errors.length,0);assert.equal(report.unexpected.length,0);console.log('Wyogap browser PASS '+report.cases.length);
})().catch(e=>{console.error(e);process.exitCode=1;});
