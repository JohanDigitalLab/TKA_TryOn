// Reproducible current-source verification. No dotenv, installs, live database or old server.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const cp = require('node:child_process');
const net = require('node:net');
const root = path.resolve(__dirname, '..');
const output = fs.mkdtempSync(path.join(root, '.local', 'reconstruction-'));
const build = path.join(output, 'build');
const manifest = { output, started: new Date().toISOString(), checks: [], environment: 'OS whitelist only; no dotenv; npm config isolated', files: [], limitations: ['Synthetic auth/RPC fixtures are not proof of live Supabase Auth, RLS, JWT or deployed contracts.', 'Contrast computed from CSS, not screenshot pixel/OCR; complex images/gradients reported separately.', 'School memberships intentionally empty; no staff write workflow certification.'], network: 'Node socket/DNS/UDP/TLS/fetch denial; browser route interception + loopback-only proxy + WebSocket denial', server3100: 'untouched' };
const save = () => fs.writeFileSync(path.join(output, 'manifest.json'), JSON.stringify(manifest, null, 2));
const env = {};
for (const key of ['SystemRoot','WINDIR','PATH','PATHEXT','TEMP','TMP','ComSpec','NUMBER_OF_PROCESSORS','PROCESSOR_ARCHITECTURE','LOCALAPPDATA']) {
 const actual = Object.keys(process.env).find(k => k.toLowerCase() === key.toLowerCase());
 if (actual) env[key] = process.env[actual];
}
const preload = path.join(root, 'scripts/reconstruction-network.cjs').replaceAll('\\', '/');
Object.assign(env, { NEXT_TELEMETRY_DISABLED: '1', NODE_OPTIONS: `--require="${preload}"`, OFFLINE_NETWORK_LOG: path.join(output, 'network.jsonl'), npm_config_userconfig: path.join(output, 'empty.npmrc'), npm_config_globalconfig: path.join(output, 'global.npmrc'), npm_config_cache: path.join(output, 'npm-cache'), npm_config_offline: 'true', npm_config_audit: 'false', npm_config_fund: 'false' });
fs.writeFileSync(env.npm_config_userconfig, ''); fs.writeFileSync(env.npm_config_globalconfig, '');
function run(name, command, args, cwd = root, extra = {}) {
 const log = path.join(output, name + '.log'); const fd = fs.openSync(log, 'wx');
 const result = cp.spawnSync(command, args, { cwd, env: { ...env, ...extra }, stdio: ['ignore', fd, fd], timeout: 600000 }); fs.closeSync(fd);
 const check = { name, command: [command, ...args], status: result.status, error: result.error?.message, log };
 if (name === 'test') { const text = fs.readFileSync(log, 'utf8'); check.counts = Object.fromEntries([...text.matchAll(/^[#ℹ]\s*(tests|suites|pass|fail|cancelled|skipped|todo)\s+(\d+)/gm)].map(m => [m[1], Number(m[2])])); }
 manifest.checks.push(check); save(); console.log(`${name}: ${result.status}; ${log}`); return result.status === 0;
}
function npm(name) { return process.platform === 'win32' ? run(name, env.ComSpec || 'cmd.exe', ['/d','/s','/c', name === 'test' ? 'npm test' : 'npm run lint -- .']) : run(name, 'npm', name === 'test' ? ['test'] : ['run','lint','--','.']); }
function hashTree(dir, relative = '') { for (const entry of fs.readdirSync(dir, { withFileTypes: true })) { const rel = path.join(relative, entry.name); const file = path.join(dir, entry.name); if (entry.isDirectory()) hashTree(file, rel); else manifest.files.push({ path: rel.replaceAll('\\','/'), sha256: crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex') }); } }
async function main() {
 save();
 // Wait for parent's token migration without reading any environment files.
 const deadline = Date.now() + 180000;
 while (true) {
  let unresolved = false;
  function scan(dir) { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const file = path.join(dir, e.name); if (e.isDirectory()) scan(file); else if (e.name.endsWith('.js') && /#[0-9a-fA-F]{3,8}\b|\b(?:bg|text|border(?:-[trblxy])?|ring|from|to|fill|stroke)-(?:blue|slate|indigo|red|green|emerald|amber|violet|rose)-\d/.test(fs.readFileSync(file, 'utf8'))) unresolved = true; } }
  scan(path.join(root, 'src'));
  if (!unresolved) break;
  if (Date.now() > deadline) { manifest.limitations.push('Parent token migration still pending at snapshot time; tests remain authoritative.'); break; }
  await new Promise(r => setTimeout(r, 2000));
 }
 npm('test'); npm('lint');
 fs.mkdirSync(build);
 for (const name of ['src','public','package.json','package-lock.json','next.config.mjs','jsconfig.json']) fs.cpSync(path.join(root, name), path.join(build, name), { recursive: true, filter: source => !path.basename(source).startsWith('.env') });
 hashTree(build); fs.symlinkSync(path.join(root, 'node_modules'), path.join(build, 'node_modules'), 'junction');
 const font = path.join(output, 'font-mock.cjs');
 fs.writeFileSync(font, 'module.exports = new Proxy({}, {get: () => "@font-face { font-family: Mock; src: url(https://offline.invalid/mock.woff2) format(\\\"woff2\\\"); }"});');
 const publicEnv = { NODE_ENV: 'production', NEXT_PUBLIC_SUPABASE_URL: 'https://offline.invalid', NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'offline-dummy-not-a-secret', NEXT_FONT_GOOGLE_MOCKED_RESPONSES: font };
 if (!run('build', process.execPath, [path.join(root, 'node_modules/next/dist/bin/next'), 'build', '--webpack'], build, publicEnv)) return;
 const probe = net.createServer(); await new Promise(r => probe.listen(0, '127.0.0.1', r)); const port = probe.address().port; await new Promise(r => probe.close(r));
 if (port === 3100) throw Error('Reserved old server port');
 manifest.port = port;
 const fd = fs.openSync(path.join(output, 'server.log'), 'wx');
 const server = cp.spawn(process.execPath, [path.join(root, 'node_modules/next/dist/bin/next'), 'start', '--hostname','127.0.0.1','--port',String(port)], { cwd: build, env: { ...env, ...publicEnv, OFFLINE_SERVER: '1', OFFLINE_PORT: String(port) }, stdio: ['ignore', fd, fd] });
 manifest.serverPid = server.pid; save();
 try {
  let ready = false;
  for (let i = 0; i < 120; i++) { if (server.exitCode !== null) throw Error('Own server exited early'); try { const response = await fetch(`http://127.0.0.1:${port}`); if (response.ok) { ready = true; break; } } catch {} await new Promise(r => setTimeout(r, 500)); }
  if (!ready) throw Error('Own server startup timeout');
  run('browser', process.execPath, [path.join(root, 'scripts/reconstruction-browser.cjs'), `http://127.0.0.1:${port}`, output], root, { OFFLINE_SERVER: '1', OFFLINE_PORT: String(port) });
 } finally {
  // Direct owned child only. No taskkill, PID discovery, kill-by-port or process trees.
  server.kill(); await Promise.race([new Promise(r => server.once('exit', r)), new Promise(r => setTimeout(r, 5000))]); fs.closeSync(fd); manifest.serverStopped = server.exitCode !== null || server.signalCode !== null;
 }
}
main().catch(error => { manifest.error = error.stack; console.error(error); }).finally(() => { manifest.finished = new Date().toISOString(); save(); console.log('MANIFEST ' + path.join(output, 'manifest.json')); process.exitCode = manifest.error || manifest.checks.some(c => c.status !== 0) ? 1 : 0; });
