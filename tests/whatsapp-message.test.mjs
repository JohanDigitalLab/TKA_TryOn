import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { formatWhatsAppMessage } from '../src/lib/student/whatsapp-message.mjs';

test('mengganti semua field, pengulangan, dan variasi kapital/spasi', () => {
  assert.equal(formatWhatsAppMessage('::full_name:: ::email:: :: EMAIL :: ::nisn::', {
    full_name: 'Siswa & Uji', email: 'siswa+uji@example.com', nisn: '0012345678',
  }), 'Siswa & Uji siswa+uji@example.com siswa+uji@example.com 0012345678');
});

test('nilai kosong/tidak dikenal bukan object/prototype; false dan nol tetap tersedia', () => {
  assert.equal(formatWhatsAppMessage('::missing::::full_name::::toString::::nested::|::is_subscribed::|::tryout_counter::', {
    full_name: null, nested: {}, is_subscribed: false, tryout_counter: 0,
  }), '|false|0');
  assert.equal(formatWhatsAppMessage(null), '');
});

test('replacement literal tidak dievaluasi ulang dan teks biasa tetap utuh', () => {
  assert.equal(formatWhatsAppMessage('Halo ::full_name::!', { full_name: '$& ::email::' }), 'Halo $& ::email::!');
});

const source = await readFile(new URL('../src/app/student/page.js', import.meta.url), 'utf8');
const handler = source.slice(source.indexOf('function normalizeWhatsAppNumber'), source.indexOf('export function SubscriptionPlans'));

test('tautan WA kedua paket menggunakan profil pemilik login dan email autentikasi, lalu di-encode', async () => {
  for (const messageSetting of ['WA_MSG_SISWA', 'WA_MSG_SEKOLAH']) {
    const opened = [];
    const context = {
      formatWhatsAppMessage,
      window: { open: (...args) => opened.push(args) },
      supabase: {
        rpc: async (_name, { p_name }) => ({ data: p_name === 'WA_NUMBER' ? '08123456789' : 'Halo ::full_name::, ::email:: / ::wa_number::' }),
        auth: { getUser: async () => ({ data: { user: { id: 'owner', email: 'uji+1@example.com' } } }) },
        from: (table) => {
          assert.equal(table, 'profiles');
          return { select: () => ({ eq: (key, id) => {
            assert.equal(key, 'id'); assert.equal(id, 'owner');
            return { maybeSingle: async () => ({ data: { full_name: 'Uji & Siswa', wa_number: '08999', email: 'stale@example.com' } }) };
          } }) };
        },
      },
    };
    await vm.runInNewContext(`${handler}\nopenActivationWhatsApp({ messageSetting: '${messageSetting}' })`, context);
    assert.equal(opened.length, 1);
    const url = new URL(opened[0][0]);
    assert.equal(url.pathname, '/628123456789');
    assert.equal(url.searchParams.get('text'), 'Halo Uji & Siswa, uji+1@example.com / 08999');
    assert.equal(opened[0][2], 'noopener,noreferrer');
  }
});

test('gagal autentikasi atau profil tidak membuka WA dengan data keliru', async () => {
  for (const authFailed of [true, false]) {
    const context = {
      formatWhatsAppMessage,
      window: { open: () => assert.fail('WA tidak boleh dibuka') },
      supabase: {
        rpc: async () => ({ data: '08123456789' }),
        auth: { getUser: async () => authFailed ? { error: new Error('auth') } : { data: { user: { id: 'owner' } } } },
        from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ error: new Error('profile') }) }) }) }),
      },
    };
    await vm.runInNewContext(`${handler}\nopenActivationWhatsApp({ messageSetting: 'WA_MSG_SISWA' })`, context);
  }
});
