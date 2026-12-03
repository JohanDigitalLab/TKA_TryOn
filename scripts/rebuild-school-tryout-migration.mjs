// Retired one-time repair utility. Intentionally cannot overwrite reviewed SQL.
// The historical generator targeted scheduled_tryouts/tryout_recipients and no longer
// represents the explicitly approved canonical tryouts/tryout_participants contract.
// Edit docs/database/migration-school-tryouts.sql and school-tryouts-reconcile.sql
// together; tests assert the embedded preflight is identical. Never connects to a DB.
throw new Error('Retired migration generator: edit reviewed SQL and run school-tryouts tests; no files were changed.');
