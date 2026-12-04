// Deliberately no dotenv, pg connection, URL argument, or workbook imports.
// Parent release process owns live migration separately.
import fs from 'node:fs';
import { createHash } from 'node:crypto';
const args = process.argv.slice(2);
if (args.some(a => !['--dry-run', '--sandbox'].includes(a)) || args.length > 1) throw new Error('Only --dry-run (default) or --sandbox is supported. No live execution.');
const sql = fs.readFileSync(new URL('../docs/database/contracts/wyogap-bank-draft-v1.sql', import.meta.url), 'utf8');
console.log(JSON.stringify({ mode: args.includes('--sandbox') ? 'ephemeral-local-sandbox' : 'read-only-dry-run', contract: 'WYOGAP_BANK_DRAFT_V1', sha256: createHash('sha256').update(sql).digest('hex'), bytes: Buffer.byteLength(sql), liveConnection: false, workbookImports: false }));
if (args.includes('--sandbox')) {
  const { createWyogapSandbox } = await import('../tests/database/wyogap-draft-sandbox.mjs');
  const db = await createWyogapSandbox();
  try {
    await db.exec(sql); await db.exec(sql);
    console.log('Migration applied twice in ephemeral local sandbox; no workbooks loaded.');
  } finally { await db.close(); }
}
