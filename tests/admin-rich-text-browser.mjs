// Opt-in only: node tests/admin-rich-text-browser.mjs (not part of *.test.mjs).
// No installs, application server, credentials, or database. Compiles the actual editor.
// Overrides: ADMIN_EDITOR_ESBUILD_MODULE, ADMIN_EDITOR_PLAYWRIGHT_MODULE (optional),
// ADMIN_EDITOR_BROWSER_EXECUTABLE. Module overrides accept absolute paths/file URLs.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { once } from 'node:events';

import { wordClipboard, expectedSources, conditionalWordFraction, wordFractionSource, mixedWordClipboard, styledWordFraction, reportedWordClipboard, reportedItalicClipboard, literalWordNumerator, literalWordSource } from './fixtures/word-math-clipboard.mjs';

import { macronWordClipboard, macronWordSource, rawMacronRun } from './fixtures/word-math-clipboard.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(import.meta.url);
const pause = ms => new Promise(done => setTimeout(done, ms));
async function tooling(name, variable, entry) {
  let source = process.env[variable];
  if (!source) { try { source = require.resolve(name); } catch { /* existing cache only */ } }
  const cache = join(process.env.LOCALAPPDATA || join(tmpdir(), 'no-cache'), 'npm-cache', '_npx');
  if (!source && existsSync(cache)) for (const directory of readdirSync(cache)) {
    const candidate = join(cache, directory, 'node_modules', name, entry);
    if (existsSync(candidate)) { source = candidate; break; }
  }
  assert.ok(source, `Unavailable ${name}: supply ${variable}; this script never installs tooling.`);
  return import(source.startsWith('file:') ? source : pathToFileURL(resolve(source)).href);
}
const editorPath = join(root, 'src/components/admin/master-rich-text-editor.js');
const source = readFileSync(editorPath, 'utf8');
const { transformSync } = require('next/dist/build/swc');
const { build } = await tooling('esbuild', 'ADMIN_EDITOR_ESBUILD_MODULE', 'lib/main.js');
const { compile } = await import('@tailwindcss/node');
// Generate real application CSS from current editor candidates, never stale .next output.
const compiler = await compile(readFileSync(join(root, 'src/app/globals.css'), 'utf8'), {
  base: join(root, 'src/app'), onDependency() {},
});
const readerPath = join(root, 'src/components/student/mapadventure/MapAdventure.jsx');
const readerSource = readFileSync(readerPath, 'utf8');
const frameSource = readFileSync(join(root, 'src/components/student/mapadventure/MaterialReaderFrame.jsx'), 'utf8');
const css = compiler.build([...[source, readerSource, frameSource].join('\n').matchAll(/[^\s"'`{}]+/g)].map(match => match[0])) + '\n' + readFileSync(join(root, 'node_modules/katex/dist/katex.min.css'), 'utf8') + '\n' + readFileSync(join(root, 'src/components/material-content.css'), 'utf8') + '\n' + readFileSync(join(root, 'src/components/student/mapadventure/mapadventure.css'), 'utf8');
const entry = `
import React, {useState} from 'react';
import {createRoot} from 'react-dom/client';
import Editor from ${JSON.stringify(editorPath)};
import MapAdventure,{MaterialReader,Quiz} from ${JSON.stringify(readerPath)};
import TryoutAccessGuard from ${JSON.stringify(join(root,'src/components/student/tryout-access-guard.jsx'))};
import {TestPortal} from '@/components/portal-guard';
window.state = {changes:[],busy:[],parents:{click:0,mouse:0,escape:0},requests:[],pending:[],mode:'success',claims:[],closed:0};
window.fetch = async (url,options) => {
  if(url==='/api/mapadventure/session'){window.bridgeCalls.push(options.method);return {ok:true,status:200,json:async()=>({userId:window.authSession?.user.id})}}
  if(url!=='/api/admin/topic-material-image') throw Error('Unmocked fetch '+url);
  state.requests.push({url,headers:options.headers,size:options.body.size,type:options.body.type});
  if(state.mode==='pending') return new Promise(resolve=>state.pending.push(resolve));
  return {ok:state.mode!=='failure',json:async()=>state.mode==='failure'?{message:'Storage gagal'}:{url:'/fixture.png'}};
};
window.finishUpload = () => state.pending.shift()?.({ok:true,json:async()=>({url:'/fixture.png'})});
function Fixture(){
  const [value,setValue]=useState('<p>AB</p>'),[busy,setBusy]=useState(false),[disabled,setDisabled]=useState(false),[material,setMaterial]=useState(null),[gameMode,setGameMode]=useState(false),[portal,setPortal]=useState({status:'allowed',user:{id:'student'}});
  window.showGame=()=>setGameMode(true);window.rerenderPortal=()=>setPortal({status:'allowed',user:{id:window.authSession?.user.id||'student'}});
  const [quiz,setQuiz]=useState(null);
  window.showQuiz=value=>{setGameMode(false);setQuiz(value)};
  if(quiz)return React.createElement(Quiz,{key:quiz.question.id,session:quiz,game:{busy:false,state:{inventory:{}},run:async(action,payload)=>{window.quizCalls.push([action,payload]);if(action==='answer'){if(window.quizOffline)return null;return {session:{...quiz,answer_payload:payload.answer_payload}}}return {session:quiz}},closeQuiz:()=>setQuiz(null)}});
  if(gameMode)return React.createElement(TestPortal,{value:portal},React.createElement(TryoutAccessGuard,{feature:'GAMIFICATION'},React.createElement(MapAdventure)));
  window.showMaterial=(text,url='',extra={})=>setMaterial({text,url,nodeId:'fixture-node',readToken:'fixture-token',...extra});
  window.hideMaterial=()=>setMaterial(null);
  window.replace=value=>setValue(value);window.disable=setDisabled;
  return React.createElement('section',{id:'ancestor',role:'dialog',style:{transform:'translateX(0)',overflow:'hidden',width:620,height:470,margin:'45px 60px'},
    onClick:()=>state.parents.click++,onMouseDown:()=>state.parents.mouse++,onKeyDown:e=>{if(e.key==='Escape')state.parents.escape++}},
    React.createElement('label',{htmlFor:'material'},'Materi',React.createElement(Editor,{id:'material',value,disabled,
      onChange:html=>{state.changes.push(html);setValue(html)},onBusy:value=>{state.busy.push(value);setBusy(value)}})),
    React.createElement('button',{id:'save',disabled:busy||disabled},'Simpan'),
    React.createElement('button',{id:'close',disabled:busy||disabled},'Tutup'),
    material && React.createElement(MaterialReader,{material,game:{busy:false,state:{nodes:material.fixtureNodes||[]},closeMaterial:()=>{state.closed++;setMaterial(null)},run:async(...args)=>{state.claims.push(args);if(window.holdClaim)await new Promise(resolve=>window.releaseClaim=resolve);return true}}}));
}
createRoot(document.getElementById('root')).render(React.createElement(React.StrictMode,null,React.createElement(Fixture)));
window.caret=(start=1,end=start)=>{
 const box=document.getElementById('material'),text=box.querySelector('p')?.firstChild||box;
 box.focus();const range=document.createRange();range.setStart(text,start);range.setEnd(text,end);
 const selection=getSelection();selection.removeAllRanges();selection.addRange(range);
 box.dispatchEvent(new MouseEvent('mouseup',{bubbles:true}));
};
window.paste=(html='',text='',bitmap=false,itemOnly=false)=>{
 const clipboard=new DataTransfer();if(html)clipboard.setData('text/html',html);if(text)clipboard.setData('text/plain',text);
 if(bitmap)clipboard.items.add(new File([new Uint8Array([137,80,78,71,13,10,26,10,0])],'diagram.png',{type:'image/png'}));
 const event=new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:clipboard});
 if(itemOnly)Object.defineProperty(event,'clipboardData',{value:{getData:t=>clipboard.getData(t),files:[],items:clipboard.items}});
 document.getElementById('material').dispatchEvent(event);return event.defaultPrevented;
};`;
const bundle = await build({ stdin: { contents: entry, resolveDir: root, loader: 'js' }, bundle: true,
  write: false, format: 'iife', platform: 'browser', define: { 'process.env.NODE_ENV': '"development"' },
  loader: { '.css': 'empty' },
  plugins: [{ name: 'actual-editor-with-mocked-session', setup(builder) {
    builder.onResolve({filter:/^@\/app\/actions\/mapadventure$/},()=>({path:'actions',namespace:'actions'}));
    builder.onLoad({filter:/.*/,namespace:'actions'},()=>({contents: `
      const names=['bootstrapMapadventure','settingsMapadventure','materialMapadventure','readCompleteMapadventure','startMapadventure','answerMapadventure','timeoutMapadventure','nextMapadventure','previousMapadventure','useToolMapadventure','buyMapadventure','mapadventure_complete_node','mapadventure_complete_island','mapadventure_open_gatcha'];
      window.gameCalls=[];window.bridgeCalls=[];
      window.gameData={subject_code:'math',settings:{SHOW_TIPS:'0',SUBJECT:'Matematika'},subjects:[],islands:[{id:'island',theme:'Bilangan',status:'UNLOCKED'}],nodes:[{id:'node',theme_id:'island',topic:'Pecahan',material_status:'UNLOCKED',practice_status:'UNLOCKED'}],wallet:{points:100},status:{stars:0},inventory:{},session:null};
      async function call(name,payload,userId){window.gameCalls.push([name,payload,userId]);await window.holdAction?.(name);return {ok:true,userId,data:structuredClone({...window.gameData,...(name==='materialMapadventure'?{material:{nodeId:'node',readToken:'proof',text:'<p>Materi panjang</p>'.repeat(100),url:''}}:{})})}}
      `+['bootstrapMapadventure','settingsMapadventure','materialMapadventure','readCompleteMapadventure','startMapadventure','answerMapadventure','timeoutMapadventure','nextMapadventure','previousMapadventure','useToolMapadventure','buyMapadventure','mapadventure_complete_node','mapadventure_complete_island','mapadventure_open_gatcha'].map(name=>`export const ${name}=(p,id)=>call('${name}',p,id);`).join('\n')}));
    builder.onResolve({filter:/^@\/components\/portal-guard$/},()=>({path:'portal',namespace:'portal'}));
    builder.onLoad({filter:/.*/,namespace:'portal'},()=>({contents:"import React from 'react';const Context=React.createContext(null);export const TestPortal=Context.Provider;export const usePortalVerification=()=>React.useContext(Context);",resolveDir:root}));
    builder.onResolve({filter:/^next\/link$/},()=>({path:'link',namespace:'link'}));
    builder.onLoad({filter:/.*/,namespace:'link'},()=>({contents:"import React from 'react';export default function Link(p){return React.createElement('a',p)}",resolveDir:root}));
    builder.onResolve({ filter: /dashboard-breadcrumb|theme-provider$/ }, () => ({path:'unused',namespace:'unused'}));
    builder.onLoad({filter:/.*/,namespace:'unused'},()=>({contents:'export default function Unused(){return null}; export const BossFightChoices=Unused,BossFightReview=Unused,useTheme=()=>({theme:"light",toggleTheme(){}});'}));
    builder.onResolve({ filter: /^@\// }, args => {
      if (args.path === '@/lib/supabase') return { path: 'supabase', namespace: 'mock' };
      const path = join(root, 'src', args.path.slice(2));
      return { path: [path, path+'.js', path+'.jsx'].find(existsSync) || path };
    });
    builder.onLoad({ filter: /.*/, namespace: 'mock' }, () => ({ contents: `
      window.authSession={access_token:'isolated-test-token',user:{id:'student'}};const listeners=new Set();
      window.authEvent=(event,id='student')=>{window.authSession=id?{access_token:'rotated-'+Math.random(),user:{id}}:null;for(const callback of [...listeners])callback(event,window.authSession)};
      const originalFetch=window.fetch;window.fetch=async(url,options)=>{if(url==='/api/mapadventure/session'){window.bridgeCalls.push(options.method);return {ok:true,status:200,json:async()=>({userId:window.authSession?.user.id})}}return originalFetch(url,options)};
      export const supabase={auth:{getSession:async()=>({data:{session:window.authSession}}),getUser:async()=>({data:{user:window.authSession?.user}}),onAuthStateChange:callback=>{listeners.add(callback);queueMicrotask(()=>{if(listeners.has(callback))callback('INITIAL_SESSION',structuredClone(window.authSession))});return {data:{subscription:{unsubscribe:()=>listeners.delete(callback)}}}}},from:()=>({select:()=>({eq:()=>({single:async()=>({data:{account_type:'STUDENT',is_subscribed:true}})})})})};
    ` }));
    builder.onLoad({ filter: /\.(js|jsx)$/ }, args => {
      if (!args.path.startsWith(join(root,'src'))) return;
      return { contents: transformSync(readFileSync(args.path,'utf8'), {
        filename: args.path, jsc: { parser: { syntax: 'ecmascript', jsx: true },
          transform: { react: { runtime: 'automatic' } }, target: 'es2022' }, module: { type: 'es6' },
      }).code, resolveDir: dirname(args.path), loader: 'js' };
    });
  } }],
});
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX1sAAAAASUVORK5CYII=', 'base64');
const requests = [];
const server = createServer((req, res) => {
  requests.push(req.url);
  if (req.url === '/bundle.js') { res.setHeader('Content-Type', 'text/javascript'); res.end(bundle.outputFiles[0].contents); }
  else if (req.url === '/style.css') { res.setHeader('Content-Type', 'text/css'); res.end(css); }
  else if (/^\/fonts\/KaTeX_[A-Za-z0-9_-]+\.(woff2?|ttf)$/.test(req.url)) { res.end(readFileSync(join(root, 'node_modules/katex/dist', req.url.slice(1)))); }
  else if (req.url === '/fixture.png') { res.setHeader('Content-Type', 'image/png'); res.end(png); }
  else if (req.url === '/delayed-image.svg') {
    setTimeout(() => { res.setHeader('Content-Type', 'image/svg+xml'); res.end('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="1600"><rect width="200" height="1600" fill="blue"/></svg>'); }, 700);
  }
  else if (req.url === '/') { res.setHeader('Content-Type', 'text/html'); res.end('<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="icon" href="data:,"><link rel="stylesheet" href="/style.css"></head><body><div id="root"></div><script src="/bundle.js"></script></body></html>'); }
  else { res.writeHead(404); res.end(); }
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const origin = `http://127.0.0.1:${server.address().port}`;
let child, profile, browser, socket, send, fixtures;
const errors = [], blocked = [], results = [];
try {
  const executable = process.env.ADMIN_EDITOR_BROWSER_EXECUTABLE || [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/chromium', '/usr/bin/google-chrome',
  ].find(existsSync);
  const listeners = new Map();
  const notify = (method, params) => { for (const callback of listeners.get(method) || []) callback(params); };
  const on = (method, callback) => listeners.set(method, [...(listeners.get(method) || []), callback]);
  if (process.env.ADMIN_EDITOR_PLAYWRIGHT_MODULE) {
    const { chromium } = await tooling('playwright', 'ADMIN_EDITOR_PLAYWRIGHT_MODULE', 'index.mjs');
    browser = await chromium.launch({ headless: true, ...(executable ? { executablePath: executable } : {}) });
    const page = await browser.newPage();
    const session = await page.context().newCDPSession(page);
    send = (method, params = {}) => session.send(method, params);
    for (const event of ['Runtime.exceptionThrown', 'Fetch.requestPaused', 'Page.fileChooserOpened']) session.on(event, params => notify(event, params));
    console.log('AUTOMATION Playwright override + CDP');
  } else {
    assert.ok(executable, 'No browser executable; set ADMIN_EDITOR_BROWSER_EXECUTABLE or ADMIN_EDITOR_PLAYWRIGHT_MODULE.');
    profile = await mkdtemp(join(tmpdir(), 'admin-editor-browser-'));
    child = spawn(executable, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
      '--no-first-run', '--no-default-browser-check', '--disable-background-networking', 'about:blank'], { stdio: 'ignore' });
    let launchError;
    child.on('error', error => { launchError = error; });
    let port;
    for (let i = 0; i < 150; i++) {
      if (launchError) throw launchError;
      try { port = Number((await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]); break; } catch { await pause(100); }
    }
    assert.ok(port, 'Browser did not expose DevToolsActivePort within 15 seconds.');
    const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
    socket = new WebSocket(target.webSocketDebuggerUrl);
    await once(socket, 'open');
    let sequence = 0;
    const pending = new Map();
    socket.addEventListener('message', event => {
      const message = JSON.parse(event.data);
      if (message.id) {
        const callback = pending.get(message.id);
        if (!callback) return;
        clearTimeout(callback.timer); pending.delete(message.id);
        if (message.error) callback.reject(Error(JSON.stringify(message.error))); else callback.resolve(message.result);
      } else notify(message.method, message.params);
    });
    send = (method, params = {}) => new Promise((resolve, reject) => {
      const id = ++sequence;
      const timer = setTimeout(() => { pending.delete(id); reject(Error(`CDP timeout: ${method}`)); }, 15000);
      pending.set(id, { resolve, reject, timer }); socket.send(JSON.stringify({ id, method, params }));
    });
    console.log('AUTOMATION native Chrome DevTools Protocol (Playwright unavailable in checked npm cache)');
  }
  on('Runtime.exceptionThrown', event => errors.push(event.exceptionDetails.exception?.description || event.exceptionDetails.text));
  on('Fetch.requestPaused', event => {
    if (event.request.url.startsWith(origin + '/') || event.request.url.startsWith('data:')) {
      void send('Fetch.continueRequest', { requestId: event.requestId });
    } else {
      blocked.push(event.request.url); void send('Fetch.failRequest', { requestId: event.requestId, errorReason: 'BlockedByClient' });
    }
  });
  await send('Runtime.enable'); await send('Page.enable');
  await send('Page.setInterceptFileChooserDialog', { enabled: true });
  let chooser;
  on('Page.fileChooserOpened', event => { chooser = event; });
  fixtures = await mkdtemp(join(tmpdir(), 'admin-editor-fixtures-'));
  const imagePath = join(fixtures, 'diagram.png');
  await writeFile(imagePath, png);
  await send('Fetch.enable', { patterns: [{ urlPattern: '*' }] });
  await send('Emulation.setDeviceMetricsOverride', { width: 1100, height: 800, deviceScaleFactor: 1, mobile: false });
  const evaluate = async expression => {
    const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
    if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result.value;
  };
  const wait = async expression => {
    for (let i = 0; i < 150; i++) { if (await evaluate(expression)) return; await pause(30); }
    throw Error(`Timed out: ${expression}`);
  };
  const click = async selector => {
    const point = await evaluate(`(()=>{const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', button: 'left', clickCount: 1, ...point });
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', clickCount: 1, ...point });
    await pause(30);
  };
  const key = async (key, code = key, modifiers = 0) => {
    const virtual = { Tab: 9, Escape: 27, v: 86 }[key];
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, modifiers, windowsVirtualKeyCode: virtual });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, modifiers, windowsVirtualKeyCode: virtual });
    await pause(30);
  };
  const reset = async (html = '<p>AB</p>') => {
    await evaluate(`replace(${JSON.stringify(html)})`);
    await wait(`document.getElementById('material').innerHTML===${JSON.stringify(html)}`);
  };
  const check = async (name, run) => {
    try { const details = await run(); results.push({ name, status: 'PASS', ...(details ? { details } : {}) }); }
    catch (error) { results.push({ name, status: 'FAIL', error: error.message }); }
  };
  console.log('BROWSER', JSON.stringify(await send('Browser.getVersion')));
  await send('Page.navigate', { url: origin });
  await wait(`!!document.getElementById('material')?.querySelector('p')`);
  await check('real mouse caret placement, label isolation, alt-input focus, native typing', async () => {
    await click('#material p');
    assert.equal(await evaluate(`document.activeElement.id`), 'material');
    await send('Input.insertText', { text: 'X' });
    assert.equal(await evaluate(`document.getElementById('material').textContent`), 'ABX');
    // Hit a measured character boundary, not a programmatically restored range.
    const boundary = await evaluate(`(()=>{const range=document.createRange();range.setStart(document.querySelector('#material p').firstChild,1);range.collapse(true);const r=range.getBoundingClientRect();return {x:r.x,y:r.y+r.height/2}})()`);
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', button: 'left', clickCount: 1, ...boundary });
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', clickCount: 1, ...boundary });
    await send('Input.insertText', { text: 'Y' });
    assert.equal(await evaluate(`document.getElementById('material').textContent`), 'AYBX', 'click preventDefault must not block middle-of-text caret placement');
    await click('[aria-label="Deskripsi gambar"]');
    await send('Input.insertText', { text: 'Diagram A' });
    assert.equal(await evaluate(`document.activeElement.getAttribute('aria-label')`), 'Deskripsi gambar');
    assert.equal(await evaluate(`document.querySelector('[aria-label="Deskripsi gambar"]').value`), 'Diagram A');
    assert.deepEqual(await evaluate('state.parents'), { click: 0, mouse: 0, escape: 0 });
  });
  await check('fullscreen viewport bounds escape transformed clipped parent; Tab/Escape/focus/selection', async () => {
    await reset(); await evaluate(`document.body.style.cssText='overflow:scroll !important;color:red';document.documentElement.style.cssText='overflow-y:scroll !important';caret();window.originalBox=document.getElementById('material');window.originalNode=getSelection().anchorNode;window.originalStyles=[document.body.style.cssText,document.documentElement.style.cssText]`);
    await click('[aria-label="Layar penuh"]');
    const metrics = await evaluate(`(()=>{const panel=document.querySelector('[aria-modal=true]'),r=panel.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,portal:panel.parentElement.parentElement===document.body,same:originalBox===document.getElementById('material'),selection:getSelection().anchorNode===originalNode,offset:getSelection().anchorOffset,focus:document.activeElement.id}})()`);
    assert.deepEqual(metrics, { x: 0, y: 0, width: 1100, height: 800, portal: true, same: true, selection: true, offset: 1, focus: 'material' });
    await key('Tab'); assert.equal(await evaluate(`document.activeElement.getAttribute('aria-label')`), 'Tebal');
    await key('Tab', 'Tab', 8); assert.equal(await evaluate(`document.activeElement.id`), 'material');
    await key('Escape');
    assert.equal(await evaluate(`document.activeElement.getAttribute('aria-label')`), 'Layar penuh');
    assert.equal(await evaluate(`document.getElementById('ancestor').contains(originalBox)`), true, 'editor returned to ancestor');
    assert.equal(await evaluate(`state.parents.escape`), 0);
    const restoredStyles = await evaluate(`({before:originalStyles,after:[document.body.style.cssText,document.documentElement.style.cssText]})`);
    assert.deepEqual(restoredStyles.after, restoredStyles.before, 'exact inline style restoration');
    return metrics;
  });
  await check('inline upload keeps saved caret while selection moves and host toggles; busy gates save', async () => {
    await reset();
    await evaluate(`state.mode='pending';caret()`);
    chooser = null;
    await click('input[aria-label="Deskripsi gambar"] + button');
    assert.ok(chooser, 'upload toolbar must activate a native file chooser');
    await send('DOM.setFileInputFiles', { files: [imagePath], backendNodeId: chooser.backendNodeId });
    await wait('state.pending.length===1');
    assert.equal(await evaluate(`document.getElementById('material').contentEditable`), 'false');
    assert.equal(await evaluate(`document.getElementById('save').disabled&&document.getElementById('close').disabled`), true);
    await evaluate('caret(2)');
    await click('[aria-label="Layar penuh"]'); await click('[aria-label="Keluar layar penuh"]');
    await evaluate(`finishUpload();state.mode='success'`);
    await wait(`!!document.querySelector('#material img')&&document.getElementById('material').contentEditable==='true'`);
    assert.equal(await evaluate(`document.getElementById('material').innerHTML`), '<p>A<img src="/fixture.png" alt="Diagram A">B</p>');
    assert.deepEqual(await evaluate(`({node:getSelection().anchorNode.nodeName,offset:getSelection().anchorOffset})`), { node: 'P', offset: 2 });
    assert.equal(await evaluate(`document.getElementById('save').disabled`), false);
    const request = await evaluate('state.requests.at(-1)');
    assert.equal(request.headers.Authorization, 'Bearer isolated-test-token');
    return request;
  });
  await check('synthetic HTML/bitmap and item-only paste, replacement semantics, failed-upload text retention', async () => {
    await reset(); await evaluate(`caret(0,2);paste('<b>Word</b><script>window.pwned=1</script><img src="file:///C:/word.png">','',true)`);
    await wait(`!!document.querySelector('#material img')&&document.getElementById('save').disabled===false`);
    assert.equal(await evaluate(`document.getElementById('material').innerHTML`), '<p><b>Word</b><img src="/fixture.png" alt="Diagram A"></p>');
    assert.equal(await evaluate('window.pwned===undefined'), true);
    assert.match(await evaluate(`document.querySelector('[role=alert]').textContent`), /Word/);
    await reset(); await evaluate(`state.mode='failure';caret();paste('',${JSON.stringify('keep\ntext')},true,true)`);
    await wait(`!!document.querySelector('[role=alert]')?.textContent.includes('Storage gagal')`);
    assert.equal(await evaluate(`document.getElementById('material').innerHTML`), '<p>Akeep<br>textB</p>');
    await evaluate(`state.mode='success'`);
  });
  await check('native system-clipboard plain-text paste at selection preserves literal entities/newlines', async () => {
    await reset(); await evaluate(`caret(0,2);navigator.clipboard.writeText(${JSON.stringify('<literal> &nbsp;\r\nline')})`);
    await key('v', 'KeyV', 2);
    await wait(`document.getElementById('material').textContent.includes('<literal>')`);
    assert.equal(await evaluate(`document.getElementById('material').innerHTML`), '<p>\u0026lt;literal\u0026gt; \u0026amp;nbsp;<br>line</p>');
  });
  await check('actual CSS: inline image, distinct heading, visible table-cell boundaries', async () => {
    await reset('<h2>Heading</h2><p>A<img src="/fixture.png" width="20" height="20">B</p><table><tbody><tr><th>H</th><td>Cell</td></tr></tbody></table>');
    await wait(`document.querySelector('#material img').complete`);
    const styles = await evaluate(`(()=>{const box=document.getElementById('material'),style=s=>getComputedStyle(box.querySelector(s));return {imageDisplay:style('img').display,imageMaxWidth:style('img').maxWidth,headingSize:style('h2').fontSize,textSize:style('p').fontSize,headingWeight:style('h2').fontWeight,cellBorder:style('td').borderTopWidth,cellPadding:style('td').paddingLeft}})()`);
    console.log('LAYOUT', JSON.stringify(styles));
    assert.equal(styles.imageDisplay, 'inline');
    assert.ok(parseFloat(styles.headingSize) > parseFloat(styles.textSize), 'Headings must be visually distinct after Tailwind preflight');
    assert.ok(parseFloat(styles.cellBorder) > 0, 'Table cells need visible borders');
    assert.ok(parseFloat(styles.cellPadding) > 0, 'Table cells need padding');
    return styles;
  });
  await check('math dialog native keyboard, stacked fraction layout, edit/display/save/reload and superscript paste', async () => {
    await reset(); await evaluate('caret()');
    await evaluate(`Array.from(document.querySelectorAll('button')).find(b=>b.textContent==='Rumus').click()`);
    await wait(`!!document.querySelector('[aria-label="Pratinjau rumus"] .mfrac')`);
    assert.equal(await evaluate(`document.activeElement.tagName`), 'TEXTAREA');
    await evaluate(`Array.from(document.querySelectorAll('button')).find(b=>b.textContent==='Terapkan rumus').click()`);
    await wait(`!!document.querySelector('#material .mfrac')`);
    const saved = await evaluate('state.changes.at(-1)');
    assert.equal(saved, '<p>A<span data-math="\\frac{1}{2}" data-display="inline"></span>B</p>');
    assert.equal(await evaluate(`getSelection().anchorOffset`), 2);
    const layout = await evaluate(`(()=>{const f=document.querySelector('#material .mfrac'),line=f.querySelector('.frac-line');return {height:f.getBoundingClientRect().height,border:getComputedStyle(line).borderBottomWidth}})()`);
    assert.ok(layout.height > 10); assert.ok(parseFloat(layout.border) > 0);
    await evaluate(`document.querySelector('#material [data-math]').focus()`);
    await key('Enter');
    await wait(`!!document.querySelector('[aria-label="Rumus matematika"]')`);
    await evaluate(`(()=>{const t=document.querySelector('textarea');t.focus();t.select()})()`);
    await send('Input.insertText', {text:'x^{2}'});
    await evaluate(`(()=>{const s=document.querySelector('[aria-label="Tampilan rumus"]');s.value='display';s.dispatchEvent(new Event('change',{bubbles:true}))})()`);
    await evaluate(`Array.from(document.querySelectorAll('button')).find(b=>b.textContent==='Terapkan rumus').click()`);
    await wait(`!!document.querySelector('#material .katex-display .msupsub')`);
    const updated = await evaluate('state.changes.at(-1)');
    assert.ok(!updated.includes('katex')); assert.ok(updated.includes('data-display="display"'));
    await reset(''); await evaluate(`replace(${JSON.stringify(updated)})`);
    await wait(`!!document.querySelector('#material .katex-display .msupsub')`);
    await click('[aria-label="Layar penuh"]');
    await evaluate(`Array.from(document.querySelectorAll('button')).find(b=>b.textContent==='Rumus').click()`);
    await key('Tab'); assert.equal(await evaluate(`document.activeElement.tagName`), 'SELECT');
    await key('Escape'); assert.equal(await evaluate(`!!document.querySelector('[aria-label="Rumus matematika"]')`), false);
    assert.equal(await evaluate(`!!document.querySelector('[aria-label="Keluar layar penuh"]')`), true);
    await key('Escape'); assert.equal(await evaluate('state.parents.escape'), 0);
    await reset(''); await evaluate(`paste('<sup>2</sup><span style="vertical-align:sub">n</span>')`);
    assert.equal(await evaluate('state.changes.at(-1)'), '<sup>2</sup><sub>n</sub>');
    return layout;
  });
  await check('actual Word OMML paste: nested stacked fractions, raised power, canonical reload/edit and surrounding content', async () => {
    await reset('');
    await evaluate(`paste(${JSON.stringify(wordClipboard)})`);
    await wait(`document.querySelectorAll('#material [data-math]').length===2`);
    assert.deepEqual(await evaluate(`Array.from(document.querySelectorAll('#material [data-math]')).map(n=>n.dataset.math)`), expectedSources);
    const saved = await evaluate('state.changes.at(-1)');
    assert.ok(saved.includes('<h2>Latihan pecahan</h2>'));
    assert.ok(saved.includes(' sesudah x<sup>3</sup> H<sub>2</sub>O <img src="/fixture.png" alt="diagram">'));
    assert.doesNotMatch(saved, /katex|xmlns|m:oMath|<!--|SourceURL/);
    const layout = await evaluate(`(()=>{const box=document.querySelector('#material [data-math]'),frac=box.querySelector('.mfrac'),power=box.querySelector('.msupsub .mord'),line=frac.querySelector('.frac-line'),base=box.querySelector('.mord.mathnormal');return {fractions:box.querySelectorAll('.mfrac').length,line:parseFloat(getComputedStyle(line).borderBottomWidth),powerTop:power.getBoundingClientRect().top,baseTop:base.getBoundingClientRect().top}})()`);
    assert.equal(layout.fractions, 2); assert.ok(layout.line>0); assert.ok(layout.powerTop<layout.baseTop, 'exponent must be raised');
    await reset(''); await evaluate(`replace(${JSON.stringify(saved)})`);
    await wait(`!!document.querySelector('#material .mfrac')`);
    await evaluate(`document.querySelector('#material [data-math]').click()`);
    await wait(`!!document.querySelector('textarea')`);
    assert.equal(await evaluate(`document.querySelector('textarea').value`), expectedSources[0]);
    await evaluate(`Array.from(document.querySelectorAll('button')).find(b=>b.textContent==='Terapkan rumus').click()`);
    assert.equal(await evaluate('state.changes.at(-1)'), saved);
    return layout;
  });
  await check('legacy Word conditional comment: inherited alias namespace renders two inline vertical fractions', async () => {
    await reset('');
    await evaluate(`paste(${JSON.stringify(conditionalWordFraction({ inherited: 'body', prefix: 'eq' }))})`);
    await wait(`document.querySelectorAll('#material .mfrac').length===2`);
    assert.equal(await evaluate(`document.querySelector('#material [data-math]').dataset.math`), wordFractionSource);
    assert.equal(await evaluate(`document.querySelector('#material [data-math]').dataset.display`), 'inline');
    const layout = await evaluate(`Array.from(document.querySelectorAll('#material .mfrac')).map(f=>{const glyphs=Array.from(f.querySelectorAll('.mathnormal')).map(n=>({text:n.textContent,top:n.getBoundingClientRect().top}));return {line:parseFloat(getComputedStyle(f.querySelector('.frac-line')).borderBottomWidth),numerator:glyphs.find(n=>n.text==='a')?.top,denominator:glyphs.find(n=>n.text==='b')?.top}})`);
    for (const fraction of layout) {
      assert.ok(fraction.line > 0, 'visible fraction bar');
      assert.ok(fraction.numerator < fraction.denominator, 'numerator above denominator');
    }
    const saved = await evaluate('state.changes.at(-1)');
    assert.doesNotMatch(saved, /Rumus Word|xmlns|<!--|katex/);
    await reset(''); await evaluate(`replace(${JSON.stringify(saved)})`);
    await wait(`document.querySelectorAll('#material .mfrac').length===2`);
    await evaluate(`document.querySelector('#material [data-math]').click()`);
    await wait(`!!document.querySelector('textarea')`);
    assert.equal(await evaluate(`document.querySelector('textarea').value`), wordFractionSource);
    await evaluate(`Array.from(document.querySelectorAll('button')).find(b=>b.textContent==='Terapkan rumus').click()`);
    assert.equal(await evaluate('state.changes.at(-1)'), saved);
    return layout;
  });
  await check('mixed Word HTML num/den: exact contents, vertical bars, canonical save/reload and safe diagnostic', async () => {
    await reset(''); await evaluate(`paste(${JSON.stringify(mixedWordClipboard())})`);
    await wait(`document.querySelectorAll('#material .mfrac').length===2`);
    const inspect = () => evaluate(`(()=>{const m=document.querySelector('#material [data-math]');return {source:m.dataset.math,display:m.dataset.display,parts:Array.from(m.querySelectorAll('mfrac')).map(f=>Array.from(f.children).map(c=>c.textContent)),layout:Array.from(m.querySelectorAll('.mfrac')).map(f=>{const glyphs=Array.from(f.querySelectorAll('.mathnormal'));return {line:parseFloat(getComputedStyle(f.querySelector('.frac-line')).borderBottomWidth),a:glyphs.find(n=>n.textContent==='a').getBoundingClientRect().top,b:glyphs.find(n=>n.textContent==='b').getBoundingClientRect().top}})}})()`);
    const before = await inspect();
    assert.equal(before.source, wordFractionSource); assert.equal(before.display, 'inline');
    assert.deepEqual(before.parts, [['a', 'b'], ['a×k', 'b×k']]);
    for (const f of before.layout) { assert.ok(f.line > 0); assert.ok(f.a < f.b); }
    const saved = await evaluate('state.changes.at(-1)');
    assert.doesNotMatch(saved, /Rumus Word|katex|xmlns|style|w:r|<!--/);
    await reset(''); await evaluate(`replace(${JSON.stringify(saved)})`);
    await wait(`document.querySelectorAll('#material .mfrac').length===2`);
    const reloaded = await inspect();
    assert.deepEqual(reloaded.parts, before.parts); assert.equal(reloaded.source, before.source);
    for (const f of reloaded.layout) { assert.ok(f.line > 0); assert.ok(f.a < f.b); }
    await evaluate(`document.querySelector('#material [data-math]').click()`);
    await wait(`!!document.querySelector('textarea')`);
    assert.equal(await evaluate(`document.querySelector('textarea').value`), wordFractionSource);
    await evaluate(`Array.from(document.querySelectorAll('button')).find(b=>b.textContent==='Terapkan rumus').click()`);
    assert.equal(await evaluate('state.changes.at(-1)'), saved);
    await reset(''); await evaluate(`paste(${JSON.stringify(mixedWordClipboard(styledWordFraction.replaceAll('<span ', '<unknown data-private="SECRET_ATTRIBUTE" ').replaceAll('</span>', '</unknown>')))})`);
    const warning = await evaluate(`document.querySelector('[role=alert]').textContent`);
    assert.match(warning, /OMML-DIAG-v1.*unknown\[undeclared;style\]/);
    assert.doesNotMatch(warning, /SECRET_ATTRIBUTE|Cambria|00112233/);
    assert.doesNotMatch(await evaluate('state.changes.at(-1)'), /OMML-DIAG/);
    return {before,reloaded};
  });
  await check('exact reported Word html40 structure without text elements: a/b vertical content before/after canonical reload', async () => {
    const details = [];
    for (const textLocation of ['run', 'span']) {
      await reset(''); await evaluate(`paste(${JSON.stringify(reportedWordClipboard({ textLocation }))})`);
      await wait(`document.querySelectorAll('#material .mfrac').length===1`);
      const inspect = () => evaluate(`(()=>{const m=document.querySelector('#material [data-math]'),f=m.querySelector('.mfrac'),glyphs=Array.from(f.querySelectorAll('.mathnormal'));return {source:m.dataset.math,parts:Array.from(m.querySelector('mfrac').children).map(n=>n.textContent),line:parseFloat(getComputedStyle(f.querySelector('.frac-line')).borderBottomWidth),a:glyphs.find(n=>n.textContent==='a').getBoundingClientRect().top,b:glyphs.find(n=>n.textContent==='b').getBoundingClientRect().top,warning:document.querySelector('[role=alert]')?.textContent||null}})()`);
      const before = await inspect();
      const saved = await evaluate('state.changes.at(-1)');
      assert.doesNotMatch(saved, /katex|xmlns|style|<!--|Rumus Word/);
      await reset(''); await evaluate(`replace(${JSON.stringify(saved)})`);
      await wait(`!!document.querySelector('#material .mfrac')`);
      const reloaded = await inspect();
      for (const state of [before, reloaded]) {
        assert.equal(state.source, '\\frac{a}{b}'); assert.deepEqual(state.parts, ['a', 'b']);
        assert.ok(state.line > 0); assert.ok(state.a < state.b); assert.equal(state.warning, null);
      }
      await evaluate(`document.querySelector('#material [data-math]').click()`);
      await wait(`!!document.querySelector('textarea')`);
      assert.equal(await evaluate(`document.querySelector('textarea').value`), '\\frac{a}{b}');
      await evaluate(`Array.from(document.querySelectorAll('button')).find(b=>b.textContent==='Terapkan rumus').click()`);
      assert.equal(await evaluate('state.changes.at(-1)'), saved);
      details.push({ textLocation, before, reloaded });
    }
    return details;
  });
  await check('reported italic and escaped literal characters: actual vertical fraction, save/reload/edit and private codepoint warning', async () => {
    const details = [];
    for (const [input, source, parts] of [
      [reportedItalicClipboard(), '\\frac{a}{b}', ['a', 'b']],
      [reportedItalicClipboard({ numerator: literalWordNumerator }), literalWordSource, ['{x}_^50%', 'b']],
    ]) {
      await reset(''); await evaluate(`paste(${JSON.stringify(input)})`);
      await wait(`!!document.querySelector('#material .mfrac')`);
      const inspect = () => evaluate(`(()=>{const m=document.querySelector('#material [data-math]'),f=m.querySelector('.mfrac'),rows=f.querySelector('.vlist').children;return {source:m.dataset.math,parts:Array.from(m.querySelector('mfrac').children).map(n=>n.textContent),scripts:m.querySelectorAll('msup,msub,msubsup').length,line:parseFloat(getComputedStyle(f.querySelector('.frac-line')).borderBottomWidth),denominator:rows[0].getBoundingClientRect().top,numerator:rows[2].getBoundingClientRect().top,warning:document.querySelector('[role=alert]')?.textContent||null}})()`);
      const before = await inspect(), saved = await evaluate('state.changes.at(-1)');
      assert.doesNotMatch(saved, /katex|xmlns|style|<!--|Rumus Word/);
      await reset(''); await evaluate(`replace(${JSON.stringify(saved)})`);
      await wait(`!!document.querySelector('#material .mfrac')`);
      const reloaded = await inspect();
      for (const state of [before, reloaded]) {
        assert.equal(state.source, source); assert.deepEqual(state.parts, parts);
        assert.equal(state.scripts, 0); assert.ok(state.line > 0);
        assert.ok(state.numerator < state.denominator); assert.equal(state.warning, null);
      }
      await evaluate(`document.querySelector('#material [data-math]').click()`);
      await wait(`!!document.querySelector('textarea')`);
      assert.equal(await evaluate(`document.querySelector('textarea').value`), source);
      await evaluate(`Array.from(document.querySelectorAll('button')).find(b=>b.textContent==='Terapkan rumus').click()`);
      assert.equal(await evaluate('state.changes.at(-1)'), saved);
      details.push({before,reloaded});
    }
    await reset(''); await evaluate(`paste(${JSON.stringify(reportedWordClipboard({ numerator: 'PRIVATE😀' }))})`);
    const warning = await evaluate(`document.querySelector('[role=alert]').textContent`);
    assert.ok(warning.includes('karakter matematika belum didukung (U+1F600)'));
    assert.doesNotMatch(warning, /PRIVATE|😀/);
    return details;
  });
  await check('macron Word fraction: visible accents, fraction and lowered subscripts survive save/reload/edit', async () => {
    const details = [];
    for (const split of [false, true]) {
      await reset(''); await evaluate(`paste(${JSON.stringify(macronWordClipboard({ split }))})`);
      await wait(`document.querySelectorAll('#material .accent-body').length===2`);
      const inspect = () => evaluate(`(()=>{const m=document.querySelector('#material [data-math]'),f=m.querySelector('.mfrac');return {source:m.dataset.math,accents:Array.from(m.querySelectorAll('.accent-body > .mord')).map(n=>{const r=n.getBoundingClientRect();return {width:r.width,height:r.height}}),bases:Array.from(m.querySelectorAll('mover')).map(n=>n.firstElementChild.textContent),subscripts:Array.from(m.querySelectorAll('msub')).map(n=>n.lastElementChild.textContent),scriptPositions:Array.from(m.querySelectorAll('.msupsub')).map(n=>({script:n.querySelector('.mord').getBoundingClientRect().top,base:(n.previousElementSibling.querySelector('.mathnormal')||n.previousElementSibling).getBoundingClientRect().top})),line:parseFloat(getComputedStyle(f.querySelector('.frac-line')).borderBottomWidth),rows:Array.from(f.querySelector('.vlist').children).map(n=>n.getBoundingClientRect().top),warning:document.querySelector('[role=alert]')?.textContent||null}})()`);
      const before = await inspect(), saved = await evaluate('state.changes.at(-1)');
      assert.doesNotMatch(saved, /katex|xmlns|style|<!--|Rumus Word/);
      await reset(''); await evaluate(`replace(${JSON.stringify(saved)})`);
      await wait(`document.querySelectorAll('#material .accent-body').length===2`);
      const reloaded = await inspect();
      for (const state of [before, reloaded]) {
        assert.equal(state.source, macronWordSource);
        assert.deepEqual(state.bases, ['x', 'a']); assert.deepEqual(state.subscripts, ['1', '2', '1', '2']);
        assert.ok(state.accents.every(a=>a.width>0 && a.height>0));
        assert.equal(state.scriptPositions.length,4);
        assert.ok(state.scriptPositions.every(p=>p.script>p.base));
        assert.ok(state.line>0); assert.ok(state.rows[2]<state.rows[0]); assert.equal(state.warning,null);
      }
      assert.deepEqual(before, reloaded);
      await evaluate(`document.querySelector('#material [data-math]').click()`);
      await wait(`!!document.querySelector('textarea')`);
      assert.equal(await evaluate(`document.querySelector('textarea').value`), macronWordSource);
      await evaluate(`Array.from(document.querySelectorAll('button')).find(b=>b.textContent==='Terapkan rumus').click()`);
      assert.equal(await evaluate('state.changes.at(-1)'), saved);
      details.push({split,before,reloaded});
    }
    return details;
  });
  await check('macron clipboard security: orphan and cross-structure marks, TeX and markup injection fail closed', async () => {
    for (const content of [rawMacronRun('\u0304'), rawMacronRun('x \u0304'), rawMacronRun('x\u0304\\href{evil}{y}'), rawMacronRun('𝑥\u0304＼def｛x｝'),
      `<m:sSub><m:e>${rawMacronRun('x')}</m:e><m:sub>${rawMacronRun('1')}</m:sub></m:sSub>${rawMacronRun('\u0304')}`,
      `${rawMacronRun('x')}<img src="https://evil.test/macron" onerror="window.pwned=1">${rawMacronRun('\u0304')}`]) {
      await reset(''); await evaluate(`paste(${JSON.stringify(mixedWordClipboard(`<m:oMath>${content}</m:oMath>`))})`);
      assert.equal(await evaluate(`!!document.querySelector('#material [data-math],#material img')`),false);
      assert.ok(await evaluate(`!!document.querySelector('[role=alert]')`));
      assert.equal(await evaluate('window.pwned===undefined'),true);
    }
  });
  await check('narrow viewport fullscreen stays within viewport and remains editable', async () => {
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });
    // Activate via keyboard-equivalent click because the deliberately wide parent is clipped offscreen.
    await evaluate(`document.querySelector('[aria-label="Layar penuh"]').click()`);
    await wait(`!!document.querySelector('[aria-modal=true]')`);
    const bounds = await evaluate(`(()=>{const p=document.querySelector('[aria-modal=true]'),r=p.getBoundingClientRect(),b=document.getElementById('material').getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,overflow:p.scrollWidth>p.clientWidth,editableHeight:b.height}})()`);
    assert.equal(bounds.x, 0); assert.equal(bounds.y, 0); assert.equal(bounds.width, 390); assert.equal(bounds.height, 844);
    assert.equal(bounds.overflow, false); assert.ok(bounds.editableHeight > 200);
    await key('Escape');
    return bounds;
  });
  await send('Emulation.setDeviceMetricsOverride', { width: 1100, height: 800, deviceScaleFactor: 1, mobile: false });
  const show = async (text, url = '') => {
    await evaluate(`hideMaterial()`); await pause(30);
    await evaluate(`showMaterial(${JSON.stringify(text)},${JSON.stringify(url)})`);
    await wait(`!!document.querySelector('.map-material-scroll .material-content')`);
    await pause(80);
  };
  await check('rich text + PDF URL is safe link only; read guard and authoritative completion payload remain', async () => {
    const before = requests.length;
    await show('<p>Materi nyata</p>', origin+'/supplement.pdf');
    assert.equal(await evaluate(`document.querySelectorAll('.map-material-reader iframe, .map-material-reader embed, .map-material-reader object').length`), 0);
    assert.equal(requests.slice(before).includes('/supplement.pdf'), false);
    assert.deepEqual(await evaluate(`(()=>{const a=document.querySelector('.map-material-reader a');return [a.target,a.rel,a.href]})()`), ['_blank','noopener noreferrer',origin+'/supplement.pdf']);
    assert.equal(await evaluate(`[...document.querySelectorAll('.map-material-footer button')][0].disabled`), true);
    // Prevent navigation in the fixture, but let the actual reader click handler run.
    await evaluate(`document.querySelector('.map-material-reader a').addEventListener('click',e=>e.preventDefault());document.querySelector('.map-material-reader a').click()`);
    await wait(`!document.querySelector('.map-material-footer button').disabled`);
    await evaluate(`document.querySelector('.map-material-footer button').click()`);
    await wait(`state.claims.length===1`);
    assert.deepEqual(await evaluate('state.claims[0]'), ['read_complete',{nodeId:'fixture-node',readToken:'fixture-token'}]);
    assert.equal(await evaluate('state.closed'), 1);
  });
  await check('URL-only and semantically empty HTML retain sandboxed PDF/non-PDF fallback; unsafe URLs rejected', async () => {
    for (const text of ['', '<p><br></p>', '<p>\u0026nbsp;</p>\n<div> </div>']) {
      await show(text,origin+'/fixture.pdf');
      assert.deepEqual(await evaluate(`(()=>{const f=document.querySelector('.map-material-reader iframe');return [!!f,f?.getAttribute('sandbox'),f?.referrerPolicy]})()`), [true,'','no-referrer']);
    }
    await show('<p><br></p>',origin+'/reference');
    assert.equal(await evaluate(`!!document.querySelector('.map-material-reader iframe')`),false);
    assert.equal(await evaluate(`!!document.querySelector('.map-material-reader a')`),true);
    for (const url of ['javascript:alert(1)','data:text/html,evil','https://user:secret@example.com/a.pdf','//evil.example/a.pdf']) {
      await show('<p><br></p>',url);
      assert.equal(await evaluate(`document.querySelectorAll('.map-material-reader a,.map-material-reader iframe').length`),0);
      assert.equal(await evaluate(`document.querySelector('.map-material-footer button').disabled`),true);
    }
    for (const text of ['<img src="/fixture.png" width="30" height="20">','<span data-math="x^{2}" data-display="inline"></span>']) {
      await show(text,origin+'/supplement.pdf');
      assert.equal(await evaluate(`!!document.querySelector('.map-material-reader iframe')`),false);
    }
  });
  await check('computed WYSIWYG typography matches actual reader; source newlines add no paragraph gaps; blank lines retained', async () => {
    await evaluate('hideMaterial()');
    const html = '<h2>Judul</h2>\\n  <p>Paragraf pertama.</p>\\n  <p>Paragraf kedua.</p>\\n<p><br></p>\\n<p>Sesudah baris kosong.</p><ul><li>Daftar</li></ul><table><tbody><tr><th>Kolom</th><td>Isi</td></tr></tbody></table><p>Gambar <img src="/fixture.png" width="30" height="20"> sebaris <span data-math="x^{2}" data-display="inline"></span></p><span data-math="\\\\frac{1}{2}" data-display="display"></span>';
    const actual = html.replaceAll('\\n','\n').replaceAll('\\\\','\\');
    await evaluate(`replace(${JSON.stringify(actual)})`);
    await wait(`!!document.querySelector('#material .katex-display')`);
    await show(actual);
    await wait(`!!document.querySelector('.map-material-reader .katex')`);
    await evaluate(`document.fonts.ready`);
    const typography = await evaluate(`(()=>{
      const editor=document.getElementById('material'),reader=document.querySelector('.map-material-scroll .material-content');
      const selectors=[':scope','h2','p','li','table','th','td','img','[data-math]','.katex','.katex-display'];
      const properties=['fontFamily','fontSize','fontWeight','lineHeight','whiteSpace','marginTop','marginBottom','paddingTop','paddingBottom','display','verticalAlign'];
      const sample=(root,selector)=>{const el=selector===':scope'?root:root.querySelector(selector);const s=getComputedStyle(el);return Object.fromEntries(properties.filter(p=>selector!==':scope'||!p.startsWith('padding')).map(p=>[p,s[p]]))};
      const comparison=selectors.map(selector=>({selector,editor:sample(editor,selector),reader:sample(reader,selector)}));
      const p=reader.querySelectorAll('p');const gap=p[1].getBoundingClientRect().top-p[0].getBoundingClientRect().bottom;
      const blank=p[3].getBoundingClientRect().top-p[1].getBoundingClientRect().bottom;
      const clone=reader.cloneNode(true);clone.innerHTML=clone.innerHTML.replace(/>\\s+</g,'><');reader.after(clone);
      const delta=Math.abs(reader.getBoundingClientRect().height-clone.getBoundingClientRect().height);clone.remove();
      return {comparison,gap,blank,delta,paragraphs:p.length,mathml:getComputedStyle(reader.querySelector('.katex-mathml')).position,imageWidth:reader.querySelector('img').getBoundingClientRect().width};
    })()`);
    for (const row of typography.comparison) assert.deepEqual(row.reader,row.editor,row.selector);
    assert.ok(typography.gap <= 8, JSON.stringify(typography));
    assert.ok(typography.blank > typography.gap+20);
    assert.ok(typography.delta < 1); assert.equal(typography.paragraphs,5);
    assert.equal(typography.mathml,'absolute'); assert.equal(typography.imageWidth,30);
    return typography;
  });
  await check('fullscreen body portal, real Tab trap, Escape priority, focus/scroll restoration and mobile visible controls', async () => {
    const text = Array.from({length:80},(_,i)=>'<p>Paragraf '+i+'</p>').join('\n');
    await show(text);
    assert.equal(await evaluate(`document.querySelector('.map-material-footer button').disabled`),true);
    for (const [width,height,mobile] of [[1100,800,false],[375,812,true]]) {
      await send('Emulation.setDeviceMetricsOverride',{width,height,mobile,deviceScaleFactor:1});
      await evaluate(`document.body.style.cssText='overflow:scroll !important';document.documentElement.style.cssText='overflow-y:scroll !important';window.styles=[document.body.style.cssText,document.documentElement.style.cssText];document.querySelector('.map-material-reader').scrollTop=100;document.querySelector('.map-material-toolbar button').focus({preventScroll:true});document.querySelector('.map-material-toolbar button').click()`);
      await wait(`!!document.querySelector('[data-material-fullscreen]')`);
      const bounds=await evaluate(`(()=>{const p=document.querySelector('[data-material-fullscreen]'),r=p.getBoundingClientRect(),s=p,b=p.querySelector('.map-material-toolbar button').getBoundingClientRect(),f=p.querySelector('.map-material-footer').getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,portal:p.parentElement.parentElement===document.body,scroll:s.scrollTop,inner:s.scrollHeight>s.clientHeight,button:b.top>=0&&b.bottom<=innerHeight,footer:f.bottom<=innerHeight,lock:getComputedStyle(document.body).overflow}})()`);
      assert.equal(bounds.x,0);assert.equal(bounds.y,0);assert.equal(bounds.width,width);assert.equal(bounds.height,height);
      assert.equal(bounds.portal,true);assert.equal(bounds.scroll,100,JSON.stringify(bounds));assert.equal(bounds.inner,true);assert.equal(bounds.button,true);assert.equal(bounds.footer,true);assert.equal(bounds.lock,'hidden');
      await key('Tab','Tab',8);assert.equal(await evaluate(`document.activeElement.classList.contains('map-material-reader')`),true);
      await key('Tab');assert.equal(await evaluate(`document.activeElement.textContent`),'Keluar layar penuh');
      await evaluate(`document.getElementById('save').focus()`);
      assert.equal(await evaluate(`document.activeElement.textContent`),'Keluar layar penuh');
      await key('Escape');
      assert.equal(await evaluate(`!!document.querySelector('[data-material-fullscreen]')`),false);
      assert.equal(await evaluate(`!!document.querySelector('[aria-label="⛺ Kemah Ilmu"]')`),true);
      assert.equal(await evaluate(`document.activeElement.textContent`),'Baca layar penuh');
      assert.deepEqual(await evaluate(`[document.body.style.cssText,document.documentElement.style.cssText]`),await evaluate('styles'));
      assert.equal(await evaluate(`document.querySelector('.map-material-reader').scrollTop`),100,'restored normal scroll');
    }
    await evaluate(`document.querySelector('.map-material-reader').scrollTop=100000`);
    await wait(`!document.querySelector('.map-material-footer button').disabled`);
    await key('Escape');
    await wait(`!document.querySelector('.map-material-reader')`);
    assert.equal(await evaluate('state.closed'),2);
  });
  await check('single actual scroll owner, outer padding 12px and auto-height content at 375px/desktop normal + fullscreen', async () => {
    // Normal app dialogs have no transformed ancestor. The preceding fullscreen
    // case deliberately keeps one to verify the body portal escape.
    await evaluate(`document.getElementById('ancestor').style.transform='none'`);
    for (const [width,height] of [[375,812],[1100,800]]) {
      await send('Emulation.setDeviceMetricsOverride',{width,height,mobile:width===375,deviceScaleFactor:1});
      await show('<p>Materi panjang dengan rumus <span data-math="x^2" data-display="inline"></span></p>'.repeat(90));
      for (const full of [false,true]) {
        if(full){await evaluate(`document.querySelector('.map-material-toolbar button').click()`);await wait(`!!document.querySelector('[data-material-fullscreen]')`)}
        const layout=await evaluate(`(()=>{
          const outer=document.querySelector('.map-material-dialog-body'),root=document.querySelector('.map-material-reader'),body=root.querySelector('.map-material-scroll');
          const owners=[outer,root,body,...root.querySelectorAll('*')].filter(el=>['auto','scroll'].includes(getComputedStyle(el).overflowY)&&el.scrollHeight>el.clientHeight+1);
          const s=getComputedStyle(body),r=root.getBoundingClientRect();
          return {outerPadding:getComputedStyle(outer).paddingTop,outerOverflow:getComputedStyle(outer).overflowY,bodyPadding:s.paddingTop,bodyOverflow:s.overflowY,bodyMax:s.maxHeight,bodyScroll:body.scrollHeight>body.clientHeight+1,owners:owners.map(el=>el.className),width:r.width,viewport:innerWidth};
        })()`);
        assert.equal(layout.outerPadding,'12px');assert.equal(layout.outerOverflow,'visible');
        assert.equal(layout.bodyPadding,'12px');assert.equal(layout.bodyOverflow,'visible');assert.equal(layout.bodyMax,'none');assert.equal(layout.bodyScroll,false);
        assert.equal(layout.owners.length,1,JSON.stringify(layout));assert.ok(layout.owners[0].includes('map-material-reader'));assert.ok(layout.width<=layout.viewport);
        assert.equal(await evaluate(`document.querySelector('.map-material-footer button').disabled`),true);
        await evaluate(`document.querySelector('.map-material-reader').scrollTop=1e6`);
        await wait(`!document.querySelector('.map-material-footer button').disabled`);
        await evaluate(`document.querySelector('.map-material-reader').scrollTop=0`);
        await wait(`document.querySelector('.map-material-footer button').disabled`);
      }
      await key('Escape');
    }
    await send('Emulation.setDeviceMetricsOverride',{width:1100,height:800,mobile:false,deviceScaleFactor:1});
  });
  await check('initial nonoverflow, real minimum clock, delayed image resize, completed revisits and per-node reset', async () => {
    await show('<p>Pendek</p>');
    await wait(`!document.querySelector('.map-material-footer button').disabled`);
    await evaluate(`showMaterial('<p>Wajib menunggu</p>'.repeat(100),'',{nodeId:'timed',readToken:'timed-token',min_read_seconds:2})`);
    await wait(`document.querySelector('.map-material-footer').textContent.includes('Waktu baca minimum')`);
    await evaluate(`document.querySelector('.map-material-reader').scrollTop=1e6`);
    await wait(`!document.querySelector('.map-material-footer').textContent.includes('Gulir')`);
    assert.equal(await evaluate(`document.querySelector('.map-material-footer button').disabled`),true,'bottom must not fake required elapsed time');
    await wait(`!document.querySelector('.map-material-footer button').disabled`);
    assert.equal(await evaluate(`document.querySelector('.map-material-footer').textContent.includes('Waktu baca minimum')`),false);
    await show('<p>Gambar menyusul</p><img src="/delayed-image.svg">');
    await wait(`!document.querySelector('.map-material-footer button').disabled`);
    await wait(`document.querySelector('.map-material-scroll img').complete&&document.querySelector('.map-material-scroll img').naturalHeight===1600`);
    await wait(`document.querySelector('.map-material-footer button').disabled`);
    await evaluate(`document.querySelector('.map-material-reader').scrollTop=1e6`);
    await wait(`!document.querySelector('.map-material-footer button').disabled`);
    const claims=await evaluate('state.claims.length');
    for(const extra of [{status:'COMPLETED'},{node:{material_status:'COMPLETED'}},{fixtureNodes:[{id:'fixture-node',material_status:'COMPLETED'}]}]){
      await evaluate(`hideMaterial()`);await pause(30);
      await evaluate(`showMaterial(${JSON.stringify('<p>Ulang</p>'.repeat(100))},'/not-opened.pdf',${JSON.stringify({...extra,min_read_seconds:120})})`);
      await wait(`!!document.querySelector('.map-material-footer button')&&!document.querySelector('.map-material-footer button').disabled`);
      assert.equal(await evaluate(`document.querySelector('.map-material-footer').textContent.includes('Gulir')`),false);
      assert.equal(await evaluate(`document.querySelector('.map-material-footer').textContent.includes('Waktu baca minimum')`),false);
      await evaluate(`document.querySelector('.map-material-footer button').click()`);
      await wait(`!document.querySelector('.map-material-reader')`);
    }
    assert.equal(await evaluate('state.claims.length'),claims);
    await show('<p>Baru</p>'.repeat(100));
    assert.equal(await evaluate(`document.querySelector('.map-material-footer button').disabled`),true);
    await evaluate(`showMaterial('<p>Node lain</p>',${JSON.stringify(origin+'/reference')},{nodeId:'different',readToken:'different'})`);
    await wait(`document.querySelector('.map-material-scroll').textContent.includes('Node lain')`);
    assert.equal(await evaluate(`document.querySelector('.map-material-footer button').disabled`),true,'URL opened state must reset');
    await show('<p>Permintaan lama</p>');
    await wait(`!document.querySelector('.map-material-footer button').disabled`);
    await evaluate(`window.holdClaim=true;document.querySelector('.map-material-footer button').click();document.querySelector('.map-material-footer button').click()`);
    await wait(`!!window.releaseClaim`);
    assert.equal(await evaluate('state.claims.length'),claims+1,'double clicks submit once');
    await evaluate(`showMaterial('<p>Pengganti</p>','',{nodeId:'replacement',readToken:'replacement'})`);
    await wait(`document.querySelector('.map-material-scroll').textContent.includes('Pengganti')`);
    await evaluate(`releaseClaim();window.holdClaim=false`);await pause(100);
    assert.equal(await evaluate(`document.querySelector('.map-material-scroll').textContent.includes('Pengganti')`),true,'old completion must not close new reader');
    await evaluate('hideMaterial()');
  });
  await check('actual guard + hook + map: StrictMode bootstrap once; refocus/session rotation preserve popup, fullscreen, scroll and map viewport', async () => {
    await evaluate('showGame()');
    await wait(`!!document.querySelector('[aria-label="Peta topik pulau"] button')`);
    assert.equal(await evaluate(`gameCalls.filter(c=>c[0]==='bootstrapMapadventure').length`),1);
    await evaluate(`document.querySelector('[aria-label="Peta topik pulau"] button').click()`);
    await wait(`!!document.querySelector('[aria-label^="Kemah Ilmu:"]')`);
    await evaluate(`window.mapNode=document.querySelector('[aria-label="Peta petualangan topik"]');window.scrollTo(0,250);document.querySelector('[aria-label^="Kemah Ilmu:"]').click()`);
    await wait(`!!document.querySelector('.map-material-scroll')`);
    assert.equal(await evaluate(`document.querySelector('.map-material-footer').textContent.includes('Penyelesaian dan hadiah diverifikasi server.')`),false);
    for(const full of [false,true]) {
      if(full){await evaluate(`document.querySelector('.map-material-toolbar button').click()`);await wait(`!!document.querySelector('[data-material-fullscreen]')`)}
      await evaluate(`document.querySelector('.map-material-reader').scrollTop=120;window.readerNode=document.querySelector('.map-material-reader');window.viewportBefore=[scrollX,scrollY,mapNode.getBoundingClientRect().top];window.callsBefore=[gameCalls.length,bridgeCalls.length]`);
      assert.equal(await evaluate(`getComputedStyle(document.querySelector('.map-material-scroll')).paddingTop`),'12px');
      await evaluate(`window.dispatchEvent(new Event('blur'));window.dispatchEvent(new Event('focus'));document.dispatchEvent(new Event('visibilitychange'));authEvent('SIGNED_IN');rerenderPortal();authEvent('TOKEN_REFRESHED');authEvent('INITIAL_SESSION')`);
      await pause(150);
      assert.deepEqual(await evaluate(`[gameCalls.length,bridgeCalls.length]`),await evaluate('callsBefore'));
      assert.equal(await evaluate(`readerNode===document.querySelector('.map-material-reader')`),true);
      assert.equal(await evaluate(`mapNode===document.querySelector('[aria-label="Peta petualangan topik"]')`),true);
      assert.equal(await evaluate('readerNode.scrollTop'),120);
      assert.deepEqual(await evaluate(`[scrollX,scrollY,mapNode.getBoundingClientRect().top]`),await evaluate('viewportBefore'));
      assert.equal(await evaluate(`!!document.querySelector('[data-material-fullscreen]')`),full);
    }
    // Explicit gameplay still traverses the authenticated bridge and action.
    await evaluate(`document.querySelector('.map-material-toolbar button').click()`);
    await wait(`!document.querySelector('[data-material-fullscreen]')`);
    await evaluate(`readerNode.scrollTop=100000;readerNode.dispatchEvent(new Event('scroll',{bubbles:true}))`);
    await wait(`!document.querySelector('.map-material-footer button').disabled`);
    await evaluate(`document.querySelector('.map-material-footer button').click()`);
    await wait(`gameCalls.some(c=>c[0]==='readCompleteMapadventure')&&!document.querySelector('.map-material-reader')`);
    assert.equal(await evaluate(`gameCalls.filter(c=>c[0]==='bootstrapMapadventure').length`),1);
  });
  await check('actual guard + hook: real account switch drops private UI, rejects old in-flight result and boots only new owner; logout clears bridge', async () => {
    await evaluate(`window.releaseOld=null;window.holdAction=name=>name==='materialMapadventure'?new Promise(resolve=>window.releaseOld=resolve):null;document.querySelector('[aria-label^="Kemah Ilmu:"]').click()`);
    await wait(`!!window.releaseOld`);
    await evaluate(`authEvent('SIGNED_IN','other');releaseOld();window.holdAction=null`);
    await wait(`gameCalls.filter(c=>c[0]==='bootstrapMapadventure'&&c[2]==='other').length===1`);
    await pause(100);
    assert.equal(await evaluate(`!!document.querySelector('.map-material-reader')`),false);
    assert.equal(await evaluate(`document.querySelectorAll('[aria-label="Peta petualangan topik"]').length`),0);
    assert.ok(await evaluate(`bridgeCalls.includes('DELETE')`));
    await evaluate(`authEvent('SIGNED_OUT',null)`);await pause(100);
    assert.equal(await evaluate(`document.querySelectorAll('.mapadventure-scope').length`),0);
    assert.equal(await evaluate(`document.querySelectorAll('.map-material-reader').length`),0);
  });
  await check('actual Quiz choices, no duplicate instruction/retry button, network recovery and accessible sidequest bar', async () => {
    await evaluate(`window.quizCalls=[];window.quizOffline=false;window.quizFixture=(type,stage='practice',id=type)=>({attempt_id:'attempt',nodeId:'node',stage,index:0,total:1,tools:[],effects:{},feedback:null,answer_payload:{},deadline_at:new Date(Date.now()+100000).toISOString(),server_now:new Date().toISOString(),remaining_seconds:100,total_seconds:100,clock_received_at:performance.now(),question:{id,type,text:'Soal browser',instruction:'Pilih satu jawaban yang paling tepat',has_clue:false,options:[{option_code:'A',option_text:'Pilihan A'},{option_code:'B',option_text:'Pilihan B'}],category_items:[{item_number:1,item_text:'Pernyataan aktual',category_label:'Benar / Salah'}]}})`);
    for(const type of ['PG_TUNGGAL','PGK_MA','PGK_KATEGORI']) {
      await evaluate(`showQuiz(quizFixture('${type}'))`); await pause(70);
      assert.equal(await evaluate(`/Pilih satu jawaban|Jawaban disimpan otomatis|Coba simpan draft lagi|Dipilih:|Terisi:/.test(document.body.textContent)`),false);
      assert.equal(await evaluate(`!!document.querySelector('[role=progressbar]')`),false);
    }
    await evaluate(`showQuiz(quizFixture('PG_TUNGGAL','practice','recovery'));quizOffline=true`);await pause(70);
    await click('[aria-pressed]');await wait(`document.body.textContent.includes('belum tersimpan')`);
    await click('[aria-label="Selesaikan sesi"]');
    assert.equal(await evaluate(`quizCalls.filter(c=>c[0]==='complete_node').length`),0);
    await evaluate(`quizOffline=false`);await click('[aria-label="Selesaikan sesi"]');
    await wait(`quizCalls.some(c=>c[0]==='complete_node')`);
    await evaluate(`showQuiz(quizFixture('PG_TUNGGAL','sidequest','timer'))`);await pause(70);
    assert.equal(await evaluate(`document.querySelector('[role=progressbar]').getAttribute('aria-valuenow')`),'100');
    await evaluate(`showQuiz({...quizFixture('PG_TUNGGAL','sidequest','timer'),clock_received_at:performance.now()-50000})`);await pause(70);
    assert.equal(await evaluate(`document.querySelector('[role=progressbar]').firstChild.style.width`),'50%');
    await evaluate(`window.dispatchEvent(new Event('focus'))`);
    assert.equal(await evaluate(`document.querySelector('[role=progressbar]').firstChild.style.width`),'50%');
    await evaluate(`showQuiz({...quizFixture('PG_TUNGGAL','sidequest','timer'),clock_received_at:performance.now()-110000})`);await pause(350);
    assert.equal(await evaluate(`document.querySelector('[role=progressbar]').firstChild.style.width`),'0%');
    assert.equal(await evaluate(`quizCalls.filter(c=>c[0]==='timeout').length`),1);
    await evaluate(`window.dispatchEvent(new Event('focus'))`);await pause(300);
    assert.equal(await evaluate(`quizCalls.filter(c=>c[0]==='timeout').length`),1);
  });
  assert.deepEqual(errors, [], 'Uncaught browser exceptions');
  assert.deepEqual(blocked, [], 'No external request should be needed');
  assert.ok(requests.every(path => ['/', '/bundle.js', '/style.css', '/fixture.png', '/fixture.pdf', '/delayed-image.svg'].includes(path) || /^\/fonts\/KaTeX_/.test(path)), 'No real API requests');
  console.log(JSON.stringify({ scope: 'isolated actual React editor + current application Tailwind CSS; mocked supabase/fetch; NOT authenticated app', results, errors, blocked, requests }, null, 2));
  if (results.some(result => result.status === 'FAIL')) process.exitCode = 1;
} finally {
  socket?.close();
  if (browser) await browser.close();
  if (child && child.exitCode === null) { const exited = once(child, 'exit'); child.kill(); await Promise.race([exited, pause(3000)]); }
  await new Promise(done => server.close(done));
  if (profile) await rm(profile, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 });
  if (fixtures) await rm(fixtures, { recursive: true, force: true });
}
