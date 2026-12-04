// Offline verification only. Does not load .env files or reuse .next/server3100.
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const root = process.cwd();
const output = path.join(root, '.local', `admin-verification-${Date.now()}`);
fs.mkdirSync(output, { recursive: true });
const offline = path.join(output, 'offline.cjs');
fs.writeFileSync(offline, `for (const name of ['http','https']) { const m = require(name); m.request = m.get = () => { throw Error('NETWORK_DISABLED'); }; }
for (const name of ['net','tls']) { const m = require(name); m.connect = m.createConnection = () => { throw Error('NETWORK_DISABLED'); }; }
require('dgram').createSocket = () => { throw Error('NETWORK_DISABLED'); };
globalThis.fetch = async () => { throw Error('NETWORK_DISABLED'); };`);
const env = {};
for (const key of ['SystemRoot','WINDIR','PATH','PATHEXT','TEMP','TMP','ComSpec','NUMBER_OF_PROCESSORS','PROCESSOR_ARCHITECTURE']) if (process.env[key]) env[key] = process.env[key];
Object.assign(env, { NEXT_TELEMETRY_DISABLED: '1', NODE_OPTIONS: `--require=${offline}` });
const results = { output, externalNetwork: 'disabled', environment: 'OS whitelist only; no dotenv', checks: [] };
function run(name, args, cwd = root, extra = {}) {
  const log = path.join(output, `${name}.log`);
  const fd = fs.openSync(log, 'w');
  const result = cp.spawnSync(process.execPath, args, { cwd, env: { ...env, ...extra }, stdio: ['ignore', fd, fd] });
  fs.closeSync(fd);
  results.checks.push({ name, status: result.status, error: result.error?.message, log });
  fs.writeFileSync(path.join(output, 'results.json'), JSON.stringify(results, null, 2));
  console.log(`${name}: exit ${result.status}; ${log}`);
}
const tests = fs.readdirSync(path.join(root, 'tests')).filter(name => name.endsWith('.test.mjs')).map(name => `tests/${name}`);
run('admin-focused', ['--test', 'tests/admin-master-settings.test.mjs', 'tests/admin-settings-sql.test.mjs', 'tests/portal-routing.test.mjs']);
run('suite', ['--test', ...tests]);
run('non-sql', ['--test', ...tests.filter(name => !/pglite|admin-settings-sql/.test(name))]);
run('lint', [path.join(root, 'node_modules/eslint/bin/eslint.js'), '.']);
const build = path.join(output, 'build');
fs.mkdirSync(build);
for (const name of ['src','public','package.json','package-lock.json','next.config.mjs','jsconfig.json']) fs.cpSync(path.join(root, name), path.join(build, name), { recursive: true });
fs.symlinkSync(path.join(root, 'node_modules'), path.join(build, 'node_modules'), 'junction');
const font = path.join(output, 'font-mock.cjs');
fs.writeFileSync(font, 'module.exports = new Proxy({}, {get: () => "@font-face { font-family: Mock; src: url(https://offline.invalid/mock.woff2) format(\\\"woff2\\\"); }"});');
run('build', [path.join(root, 'node_modules/next/dist/bin/next'), 'build', '--webpack'], build, { NODE_ENV: 'production', NEXT_PUBLIC_SUPABASE_URL: 'https://offline.invalid', NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'offline-dummy-not-a-secret', NEXT_FONT_GOOGLE_MOCKED_RESPONSES: font });
console.log(JSON.stringify(results, null, 2));
process.exitCode = results.checks.some(check => check.status !== 0) ? 1 : 0;
