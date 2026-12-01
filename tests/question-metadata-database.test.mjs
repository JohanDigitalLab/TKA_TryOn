import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { metadataPayload } from '../src/lib/admin/question-metadata.mjs';

test('audited save_question_revision SQL persists exact metadata types, revision history, permission and rollback', async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      CREATE SCHEMA auth; CREATE SCHEMA private;
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT '00000000-0000-0000-0000-000000000001'::uuid $$;
      CREATE FUNCTION private.has_admin_permission(p text) RETURNS boolean LANGUAGE sql AS $$ SELECT coalesce(current_setting('test.denied',true),'') <> p $$;
      CREATE TABLE profiles(id uuid PRIMARY KEY, account_status text);
      INSERT INTO profiles VALUES(auth.uid(),'active');
      CREATE TABLE questions(id uuid PRIMARY KEY, question_type text, theme text, topic text);
      CREATE TABLE question_versions(id uuid PRIMARY KEY,question_id uuid,version_number integer,stimulus_id uuid,
        instruction text,question_text text,explanation text,clue text,estimate_minutes numeric NOT NULL DEFAULT 2,
        scoring_rule jsonb,content_hash text,version_status text,is_current boolean,created_by uuid);
      CREATE TABLE question_stimuli(id uuid DEFAULT gen_random_uuid(),stimulus_code text,stimulus_type text,title text,
        content_text text,file_url text,media_description text,source_reference text,usage_rights text,stimulus_status text,created_by uuid);
      CREATE TABLE question_options(question_version_id uuid,option_code text,option_text text,option_order integer,is_correct boolean,explanation text);
      CREATE TABLE question_category_items(question_version_id uuid,item_number integer,item_text text,category_label text,correct_category text,explanation text);
    `);
    await db.exec(readFileSync(new URL('../docs/database/contracts/save-question-revision.sql', import.meta.url), 'utf8'));
    for (const type of ['PG_TUNGGAL', 'PGK_MA', 'PGK_KATEGORI']) {
      const q = (await db.query('INSERT INTO questions VALUES(gen_random_uuid(),$1,$2,$3) RETURNING id', [type, 'Legacy', 'Old'])).rows[0].id;
      await db.query(`INSERT INTO question_versions(id,question_id,version_number,question_text,clue,estimate_minutes,version_status,is_current)
        VALUES(gen_random_uuid(),$1,1,'Original','Old clue',9,'PUBLISHED',true)`, [q]);
      const payload = { ...metadataPayload({ theme: 'Geometri', topic: 'Sudut', clue: 'New clue', estimate_minutes: '17' }),
        question_text: 'Question', instruction: '', explanation: '', stimulus: null,
        options: [{ option_code: 'A', option_text: 'Yes', is_correct: true }, { option_code: 'B', option_text: 'No', is_correct: false }],
        category_items: [{ item_text: 'First', correct_category: 'BENAR' }, { item_text: 'Second', correct_category: 'SALAH' }] };
      const save = value => db.query('SELECT save_question_revision($1,$2::jsonb) result', [q, JSON.stringify(value)]);
      const result = (await save(payload)).rows[0].result;
      assert.equal(result.success, true); assert.equal(result.version_number, 2); assert.equal(result.is_current, false);
      const reloaded = (await db.query(`SELECT q.theme,q.topic,v.clue,v.estimate_minutes,v.version_status,v.is_current
        FROM questions q JOIN question_versions v ON v.question_id=q.id WHERE q.id=$1 ORDER BY v.version_number DESC LIMIT 1`, [q])).rows[0];
      assert.deepEqual(reloaded, { theme: 'Geometri', topic: 'Sudut', clue: 'New clue', estimate_minutes: '17', version_status: 'PENDING_REVIEW', is_current: false });
      const previous = (await db.query('SELECT clue,estimate_minutes,is_current FROM question_versions WHERE question_id=$1 AND version_number=1', [q])).rows[0];
      assert.deepEqual(previous, { clue: 'Old clue', estimate_minutes: '9', is_current: true });
      for (const value of [0, 181, 1.5]) await assert.rejects(save({ ...payload, theme: 'Must not persist', estimate_minutes: value }));
      await db.exec("SELECT set_config('test.denied','bank_soal.edit',false)");
      await assert.rejects(save(payload), error => error.code === '42501');
      await db.exec("SELECT set_config('test.denied','',false)");
      const snapshot = (await db.query('SELECT theme,(SELECT count(*)::int FROM question_versions WHERE question_id=$1) versions FROM questions WHERE id=$1', [q])).rows[0];
      assert.deepEqual(snapshot, { theme: 'Geometri', versions: 2 });
    }
  } finally { await db.close(); }
});
