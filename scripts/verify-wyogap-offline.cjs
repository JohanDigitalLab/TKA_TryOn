// Reuse the existing audited no-env/no-network harness without changing it.
const fs=require('node:fs');
const Module=require('node:module');
const path=require('node:path');
const filename=path.join(__dirname,'verify-reconstruction-offline.cjs');
let source=fs.readFileSync(filename,'utf8').replaceAll('\r\n','\n');
const marker=' } finally {\n  // Direct owned child only.';
if(!source.includes(marker))throw Error('Offline harness seam changed; review required');
source=source.replace(marker,"  run('wyogap-browser', process.execPath, [path.join(root, 'scripts/wyogap-browser.cjs'), 'http://127.0.0.1:' + port, output], root, { OFFLINE_SERVER: '1', OFFLINE_PORT: String(port) });\n"+marker);
const runner=new Module(filename,module);runner.filename=filename;runner.paths=module.paths;runner._compile(source,filename);
