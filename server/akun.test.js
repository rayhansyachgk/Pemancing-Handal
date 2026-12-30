import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, createSign } from 'node:crypto';
import { periksa } from './google.js';
import { Simpanan } from './simpanan.js';

const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url'), A = generateKeyPairSync('rsa', { modulusLength: 2048 }), X = generateKeyPairSync('rsa', { modulusLength: 2048 });
const kartu = (isi = {}, kunci = A, kep = {}) => { const d = Math.floor(Date.now() / 1e3), s = b64({ alg: 'RS256', kid: 'a', ...kep }) + '.' + b64({ iss: 'https://accounts.google.com', aud: 'klien', sub: '123', iat: d, exp: d + 3600, ...isi }); return s + '.' + createSign('RSA-SHA256').update(s).sign(kunci.privateKey, 'base64url'); };
let ambil = 0; globalThis.fetch = async () => { ambil++; return new Response(JSON.stringify({ keys: [{ ...A.publicKey.export({ format: 'jwk' }), kid: 'a', alg: 'RS256' }] }), { headers: { 'cache-control': 'max-age=600' } }); };

test('kartu Google', async () => {
  const d = Date.now() / 1e3; assert.equal((await periksa(kartu(), 'klien')).sub, '123');
  for (const [apa, t] of Object.entries({ 'tanda tangan orang lain': kartu({}, X), 'buat aplikasi lain': kartu({ aud: 'lain' }), 'penerbit palsu': kartu({ iss: 'https://jahat.example' }), 'kedaluwarsa': kartu({ exp: d - 120 }), 'dari masa depan': kartu({ iat: d + 600 }), 'tanpa sub': kartu({ sub: '' }), 'alg none': kartu({}, A, { alg: 'none' }), 'kid ngarang': kartu({}, A, { kid: 'z' }), 'sampah': 'a.b.c', 'kosong': undefined })) assert.equal(await periksa(t, 'klien'), null, apa);
  const p = kartu().split('.'); p[1] = b64({ iss: 'https://accounts.google.com', aud: 'klien', sub: '999', exp: d + 999 }); assert.equal(await periksa(p.join('.'), 'klien'), null, 'isi diganti'); assert.equal(await periksa(kartu({ aud: '' }), ''), null, 'klien kosong'); assert.equal(ambil, 1, 'kunci Google cuma diambil sekali');
});

const gudang = () => { const m = new Map(); return { m, get: async k => structuredClone(m.get(k)), put: async (k, v) => { m.set(k, structuredClone(v)); }, deleteAll: async () => m.clear() }; }, isi = saved => JSON.stringify({ look: {}, name: 'Budi', saved });
test('simpan, versi, dan bentrok', async () => {
  const s = new Simpanan(gudang()); assert.deepEqual(await s.simpan({ auto: { r: 0, d: isi(1) } }), { auto: { r: 1 } }); assert.deepEqual(await s.simpan({ auto: { r: 0, d: isi(2) } }), { auto: { bentrok: 1, r: 1, saved: 1 } });
  assert.deepEqual(await s.simpan({ auto: { r: 0, d: isi(1) } }), { auto: { r: 1 } }, 'kiriman yang sama persis aman diulang'); assert.deepEqual(await s.simpan({ auto: { r: 1, d: isi(3) } }), { auto: { r: 2 } });
  assert.deepEqual(await s.ambil({ auto: 2 }), { auto: { r: 2, saved: 3, sama: 1 } }); assert.equal((await s.ambil({ auto: 1 })).auto.d, isi(3)); assert.deepEqual(await s.simpan({ auto: { r: 2, d: null } }), { auto: { r: 3 } }); assert.equal((await s.ambil({})).auto.d, null);
  assert.deepEqual(await s.simpan({ 1: { r: 0, d: '{}' }, 2: { r: 0, d: 'x'.repeat(5e5) }, 9: { r: 0, d: isi(1) } }), { 1: { salah: 1 }, 2: { salah: 1 } });
});
test('sesi', async () => {
  let t = 1e12; const g = gudang(), s = new Simpanan(g, () => t), k = await s.masuk(), k2 = await s.masuk(); assert.ok(await s.kenal(k)); assert.ok(!await s.kenal('0'.repeat(64))); assert.ok(!await s.kenal()); assert.ok(!JSON.stringify([...g.m]).includes(k), 'kuncinya nggak disimpan mentah');
  await s.keluar(k); assert.ok(!await s.kenal(k)); assert.ok(await s.kenal(k2)); t += 100 * 864e5; assert.ok(await s.kenal(k2)); t += 100 * 864e5; assert.ok(await s.kenal(k2), 'dipakai terus, diperpanjang'); t += 181 * 864e5; assert.ok(!await s.kenal(k2));
  const k3 = await s.masuk(); await s.simpan({ auto: { r: 0, d: isi(1) } }); await s.hapus(); assert.ok(!await s.kenal(k3)); assert.equal(g.m.size, 0);
});
