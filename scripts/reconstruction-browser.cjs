// Browser actions against ONLY the runner-owned ephemeral production server.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('../.local/qa-browser/node_modules/playwright');
const { fixture, session, QID, tqbsSheets } = require('./reconstruction-fixtures.cjs');
const base = process.argv[2], output = process.argv[3];
if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(base) || new URL(base).port === '3100' || !output) throw Error('Explicit isolated URL/output required');
const report = { base, cases: [], contrast: [], unmeasured: [], requests: [], unexpected: [], pageErrors: [], limitations: ['No live auth/RLS/database; explicit synthetic contracts.', 'CSS contrast compositing only; gradient/image/opacity/filter cases listed as unmeasured.', 'Hover/focus scan targets visible enabled text controls; offscreen text checked default only.'] };
const save = () => fs.writeFileSync(path.join(output, 'browser-report.json'), JSON.stringify(report, null, 2));
async function check(name, fn, meta = {}) { try { await fn(); report.cases.push({ name, ...meta, status: 'PASS' }); } catch (e) { report.cases.push({ name, ...meta, status: 'FAIL', error: e.stack }); } save(); }
async function settle(page) { await page.waitForTimeout(450); await page.evaluate(async () => { await document.fonts.ready; await Promise.all(document.getAnimations().filter(a => a.effect?.getTiming().iterations !== Infinity).map(a => a.finished.catch(() => {}))); }); await page.waitForTimeout(100); }
async function contrast(page, meta, target = null) {
 const data = await page.evaluate(selector => {
  const rgba = s => (s.match(/[\d.]+/g) || []).map(Number);
  const over = (a,b) => { const alpha = a[3] ?? 1; return [0,1,2].map(i => a[i]*alpha+b[i]*(1-alpha)).concat(1); };
  const lum = c => c.slice(0,3).map(v => (v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
  const issues = [], unmeasured = []; let measured = 0;
  const elements = selector ? [document.querySelector(selector)].filter(Boolean) : [...document.querySelectorAll('body *')];
  for (const e of elements) {
   if (!e.textContent.trim() || ![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()) || e.closest('script,style,svg,option,[aria-hidden="true"],.sr-only,:disabled')) continue;
   const rect=e.getBoundingClientRect(), style=getComputedStyle(e); if (!rect.width || !rect.height || style.visibility!=='visible' || style.display==='none') continue;
   const layers=[]; let complex=false;
   for(let n=e;n;n=n.parentElement) { const s=getComputedStyle(n); if (s.backgroundImage!=='none'||Number(s.opacity)<1||s.filter!=='none') complex=true; layers.push(rgba(s.backgroundColor)); }
   const item={text:e.textContent.trim().slice(0,100),tag:e.tagName,className:typeof e.className==='string'?e.className:'',fg:style.color};
   if(complex){unmeasured.push({...item,reason:'image/gradient/opacity/filter ancestor'});continue;}
   let bg=[255,255,255,1]; for(const c of layers.reverse()) if(c.length>=3)bg=over(c,bg);
   const fg=over(rgba(style.color),bg), l1=lum(fg),l2=lum(bg), ratio=(Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05);
   const large=parseFloat(style.fontSize)>=24||(parseFloat(style.fontSize)>=18.666&&Number(style.fontWeight)>=700); measured++;
   if(ratio<(large?3:4.5))issues.push({...item,bg,ratio,threshold:large?3:4.5});
  }
  return {issues,unmeasured,measured};
 }, target);
 report.contrast.push({...meta,...data});
}
async function main() {
 const browser = await chromium.launch({ headless: true, args: ['--disable-background-networking','--disable-component-update','--disable-domain-reliability','--disable-sync','--no-pings','--proxy-server=http://127.0.0.1:9','--proxy-bypass-list=127.0.0.1','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'] });
 try {
 for (const [device, viewport] of Object.entries({mobile:{width:390,height:844},tablet:{width:768,height:1024},desktop:{width:1440,height:1000}})) for(const mode of ['light','dark']) {
  const context=await browser.newContext({viewport,colorScheme:mode,serviceWorkers:'block'});
  await context.routeWebSocket('**/*', socket => { report.unexpected.push({websocket:socket.url()}); socket.close(); });
  await context.route('**/*',async route=>{
   const req=route.request(),u=new URL(req.url()); if(u.origin===base)return route.continue();
   const result=fixture(u.href,{method:req.method(),headers:req.headers(),body:req.postData()});
   report.requests.push({path:u.pathname,method:req.method(),status:result?.status||0});
   if(!result||result.unexpected){report.unexpected.push({url:u.href,method:req.method()});return route.abort('blockedbyclient');}
   return route.fulfill({status:result.status,contentType:'application/json',headers:result.headers,body:JSON.stringify(result.data)});
  });
  const page=await context.newPage(); page.setDefaultTimeout(8000);
  page.on('pageerror',e=>report.pageErrors.push({device,mode,error:e.message}));
  async function identity(role){await context.clearCookies();await page.goto(base,{waitUntil:'networkidle'});await page.evaluate(({role,session,mode})=>{localStorage.clear();localStorage.setItem('tryon-theme',mode);if(role!=='guest')localStorage.setItem('sb-offline-auth-token',JSON.stringify(session));},{role,session:session(role),mode});}
  const meta={device,mode};
  async function visit(url){const response=await page.goto(base+url,{waitUntil:'networkidle'});assert.equal(response.status(),200);await settle(page);assert.equal(await page.locator('html').getAttribute('data-theme'),mode);}
  await identity('guest');
  for(const url of ['/','/register?method=independent','/school','/school/register','/school/join']) await check('public '+url,async()=>{await visit(url);assert.ok((await page.locator('body').innerText()).length>100);await contrast(page,{...meta,url,state:'default'});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'horizontal overflow');},meta);
  await check('landing settled hover/focus contrast and theme persistence',async()=>{
   await visit('/');
   const controls=page.locator('a:visible,button:visible,input:visible');
   const count=await controls.count();
   for(let i=0;i<count;i++) {const control=controls.nth(i);if(!(await control.isEnabled()))continue;await control.evaluate(e=>e.setAttribute('data-qa-control','current'));for(const state of ['hover','focus']){if(state==='hover')await control.hover();else await control.focus();await settle(page);await contrast(page,{...meta,url:'/',state,control:i},'[data-qa-control="current"]');}await control.evaluate(e=>e.removeAttribute('data-qa-control'));await page.mouse.move(0,0);await control.evaluate(e=>e.blur());}
   const toggle=page.locator('.theme-toggle:visible');assert.equal(await toggle.count(),1);await toggle.click();assert.equal(await page.locator('html').getAttribute('data-theme'),mode==='light'?'dark':'light');await page.reload({waitUntil:'networkidle'});assert.equal(await page.locator('html').getAttribute('data-theme'),mode==='light'?'dark':'light');await page.locator('.theme-toggle:visible').click();
   await page.screenshot({path:path.join(output,`${device}-${mode}-landing.png`),fullPage:true});
  },meta);
  await identity('student');
  await check('home resolves current student profile',async()=>{await visit('/home');await page.waitForURL(base+'/student');assert.ok(await page.getByText(/Siswa Offline/).count());},meta);
  for(const url of ['/student','/student/profile','/student/fightboss','/student/mapadventure','/student/virtualpet'])await check('student '+url,async()=>{await visit(url);if(url.includes('fightboss')||url.includes('mapadventure')||url.includes('virtualpet'))assert.ok(await page.getByText(/Gameplay belum tersedia/).count());await contrast(page,{...meta,url,state:'default'});},meta);
  await check('join action rejects actual permission error',async()=>{await visit('/school/join');await page.getByLabel('Kode undangan',{exact:true}).fill('a'.repeat(64));await page.getByRole('button',{name:'Lihat preview undangan',exact:true}).click();await page.getByRole('alert').filter({hasText:/SCHOOL_ACCESS_DENIED/}).waitFor();},meta);
  await check('settings unauthorized does not render editable config',async()=>{await visit('/admin/settings');await page.getByRole('alert').filter({hasText:/Hanya superadmin/}).waitFor();assert.equal(await page.getByRole('button',{name:'Tinjau perubahan'}).count(),0);},meta);
  await identity('admin');
  for(const url of ['/admin/questions','/admin/questions/detail?id='+QID,'/admin/import','/admin/master/education-levels','/admin/settings'])await check('admin '+url,async()=>{await visit(url);if(url.includes('/detail'))await page.getByText('Berapakah hasil 1 + 1?',{exact:true}).first().waitFor();if(url.includes('/master/'))await page.getByText('SD Offline',{exact:true}).waitFor();if(url==='/admin/settings')await page.getByLabel(/Nomor WhatsApp/).waitFor();await contrast(page,{...meta,url,state:'default'});},meta);
  await check('master explicit search action',async()=>{await visit('/admin/master/education-levels');await page.getByPlaceholder(/Cari/).fill('SD');await page.getByRole('button',{name:'Cari',exact:true}).click();await page.getByText('SD Offline',{exact:true}).waitFor();},meta);
  await check('settings save denied without success or automatic retry',async()=>{await visit('/admin/settings');await page.getByLabel(/Pesan.*siswa/i).fill('Pesan QA offline');await page.getByLabel(/Alasan perubahan/).fill('Pengujian offline');await page.getByRole('button',{name:'Tinjau perubahan'}).click();const before=report.requests.filter(r=>r.path.endsWith('/admin_platform_settings_save')).length;await page.getByRole('button',{name:'Konfirmasi dan simpan'}).click();await page.getByRole('alert').filter({hasText:/Muat ulang snapshot/}).waitFor();await page.waitForTimeout(500);assert.equal(report.requests.filter(r=>r.path.endsWith('/admin_platform_settings_save')).length,before+1);},meta);
  await check('TQBS preview upload and actual 503 gate',async()=>{await visit('/admin/import');const XLSX=require('xlsx');const book=XLSX.utils.book_new();for(const [name,rows]of Object.entries(tqbsSheets()))XLSX.utils.book_append_sheet(book,XLSX.utils.aoa_to_sheet(rows),name);await page.locator('input[type=file]').first().setInputFiles({name:'offline.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:XLSX.write(book,{type:'buffer',bookType:'xlsx'})});await page.getByRole('button',{name:/Periksa gerbang backend/}).waitFor();const response=page.waitForResponse(r=>r.url()===base+'/api/import/tqbs');await page.getByRole('button',{name:/Periksa gerbang backend/}).click();assert.equal((await response).status(),503);await page.getByText(/Backend TQBS belum tersedia/).waitFor();},meta);
  await context.close();
 }
 await check('actual server auth permission and unavailable contracts',async()=>{
  for(const game of ['bossfight','mapadventure','virtualpet'])for(const [role,method,expected]of [['', 'GET',401],['invalid','GET',401],['inactive','GET',403],['student','GET',200],['student','POST',503]]) {const r=await fetch(base+'/api/'+game,{method,headers:role?{Authorization:'Bearer offline-'+role}:{}});assert.equal(r.status,expected,`${game}/${role}/${method}`);const body=await r.json();if(expected===200||expected===503){assert.equal(body.playable,false);assert.equal(body.state,'unavailable');}}
  const payload={fileName:'offline.xlsx',sheets:tqbsSheets(),mode:'draft',rightsConfirmed:false,confirmation:''};
  for(const [role,status] of [['',401],['invalid',401],['denied',403],['admin',503]]){const r=await fetch(base+'/api/import/tqbs',{method:'POST',headers:{'Content-Type':'application/json',...(role?{Authorization:'Bearer offline-'+role}:{})},body:JSON.stringify(payload)});assert.equal(r.status,status,role);}
 });
 }finally{await browser.close();report.counts={cases:report.cases.length,pass:report.cases.filter(c=>c.status==='PASS').length,fail:report.cases.filter(c=>c.status==='FAIL').length,contrastMeasured:report.contrast.reduce((n,c)=>n+c.measured,0),contrastFailures:report.contrast.reduce((n,c)=>n+c.issues.length,0),contrastUnmeasured:report.contrast.reduce((n,c)=>n+c.unmeasured.length,0),unexpected:report.unexpected.length,pageErrors:report.pageErrors.length};save();console.log(JSON.stringify(report.counts));}
 if(report.cases.some(c=>c.status==='FAIL')||report.unexpected.length||report.pageErrors.length||report.contrast.some(c=>c.issues.length))process.exitCode=1;
}
main().catch(e=>{report.fatal=e.stack;save();console.error(e);process.exitCode=1;});
