// Preloaded into every Node child. Synthetic Supabase fetch only in server mode.
const fs = require('node:fs');
const { syncBuiltinESMExports } = require('node:module');
const net = require('node:net');
const log = record => { if (process.env.OFFLINE_NETWORK_LOG) fs.appendFileSync(process.env.OFFLINE_NETWORK_LOG, JSON.stringify({ pid: process.pid, ...record }) + '\n'); };
function deny(target) { log({ blocked: String(target) }); throw Error('OFFLINE_EGRESS_DENIED: ' + target); }
function local(host, port) { return process.env.OFFLINE_SERVER === '1' && ['127.0.0.1', '::1', 'localhost'].includes(host) && Number(port) === Number(process.env.OFFLINE_PORT); }
const connect = net.Socket.prototype.connect;
net.Socket.prototype.connect = function (...args) {
 const normalized = Array.isArray(args[0]) ? args[0] : args;
 const a = normalized[0]; const opts = typeof a === 'object' ? a : { port: a, host: typeof normalized[1] === 'string' ? normalized[1] : 'localhost' };
 if (!local(opts.host || 'localhost', opts.port)) deny(JSON.stringify(opts));
 return connect.apply(this, args);
};
for (const name of ['http', 'https']) {
 const mod = require('node:' + name);
 for (const key of ['request', 'get']) { const original = mod[key]; mod[key] = function (...args) {
  const a = args[0]; const url = typeof a === 'string' || a instanceof URL ? new URL(a) : null;
  if (!local(url?.hostname || a.hostname || a.host || 'localhost', url?.port || a.port || (name === 'https' ? 443 : 80))) deny(url || JSON.stringify(a));
  return original.apply(this, args);
 }; }
}
const tls = require('node:tls'); tls.connect = () => deny('TLS');
require('node:dgram').createSocket = () => deny('UDP');
const dns = require('node:dns');
for (const key of ['lookup', 'resolve', 'resolve4', 'resolve6', 'resolveAny', 'reverse']) { dns[key] = () => deny('DNS'); if (dns.promises[key]) dns.promises[key] = async () => deny('DNS'); }
// Next resolves its numeric bind address even though no DNS request is needed.
// Answer loopback locally; never call the operating-system resolver.
dns.lookup = (host, options, callback) => {
 if (process.env.OFFLINE_SERVER !== '1' || !['127.0.0.1', 'localhost', '::1'].includes(host)) return deny('DNS ' + host);
 if (typeof options === 'function') { callback = options; options = {}; }
 const address = host === '::1' ? '::1' : '127.0.0.1', family = host === '::1' ? 6 : 4;
 queueMicrotask(() => options?.all ? callback(null, [{ address, family }]) : callback(null, address, family));
};
dns.promises.lookup = async (host, options) => {
 if (process.env.OFFLINE_SERVER !== '1' || !['127.0.0.1', 'localhost', '::1'].includes(host)) return deny('DNS ' + host);
 const result = { address: host === '::1' ? '::1' : '127.0.0.1', family: host === '::1' ? 6 : 4 };
 return options?.all ? [result] : result;
};
const originalFetch = globalThis.fetch;
globalThis.fetch = async function (input, init = {}) {
 const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url);
 if (process.env.OFFLINE_SERVER === '1' && url.origin === 'https://offline.invalid') {
  const { fixture } = require('./reconstruction-fixtures.cjs');
  const result = fixture(url.href, { method: init.method || input.method || 'GET', headers: init.headers || input.headers, body: init.body });
  log({ mock: url.pathname, status: result.status, unexpected: !!result.unexpected });
  return new Response(JSON.stringify(result.data), { status: result.status, headers: { 'content-type': 'application/json', ...result.headers } });
 }
 if (!local(url.hostname, url.port)) deny(url.href);
 return originalFetch(input, init);
};
if (globalThis.WebSocket) globalThis.WebSocket = class { constructor() { deny('WebSocket'); } };
syncBuiltinESMExports();
