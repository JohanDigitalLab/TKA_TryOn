// Local-only review runner. No dotenv, network, database URL or workbook loading.
import fs from 'node:fs';
import { createHash } from 'node:crypto';
const args=process.argv.slice(2);
if(args.length>1||args.some(a=>!['--dry-run','--sandbox'].includes(a))) throw new Error('Only --dry-run or --sandbox allowed. Parent owns live release.');
const sql=fs.readFileSync(new URL('../docs/database/contracts/wyogap-bank-v2.sql',import.meta.url),'utf8');
console.log(JSON.stringify({contract:'WYOGAP_BANK_V2',sha256:createHash('sha256').update(sql).digest('hex'),bytes:Buffer.byteLength(sql),liveConnection:false,workbookImports:false}));
if(args.includes('--sandbox')) {
 const {createWyogapSandbox}=await import('../tests/database/wyogap-draft-sandbox.mjs'); const db=await createWyogapSandbox();
 try { await db.exec(sql);await db.exec(sql); console.log('Applied twice to ephemeral local PGlite only; no workbook imported.'); } finally {await db.close();}
}
