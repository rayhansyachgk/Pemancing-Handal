import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { Catatan, MAKS_IP, hariWib } from './catatan.js';

const db = () => { const d = new DatabaseSync(':memory:'); return { exec: (q, ...p) => { const r = d.prepare(q).all(...p); return { toArray: () => r }; } }; }, id = n => n.toString(16).padStart(32, '0');
test('hari ganti jam 00.00 WIB', () => { assert.equal(hariWib(Date.parse('2026-12-31T16:59:59Z')), '2026-12-31'); assert.equal(hariWib(Date.parse('2026-12-31T17:00:00Z')), '2027-01-01'); });
test('satu pemain dihitung sekali per hari', () => {
  let t = Date.parse('2026-12-31T03:00:00Z'); const s = db(), c = new Catatan(s, () => t);
  assert.ok(c.hadir({ id: id(1), baru: 1, hp: 1 }, 'a')); assert.ok(c.hadir({ id: id(1), hp: 1 }, 'a')); assert.ok(c.hadir({ id: id(1), hp: 1, bareng: 1 }, 'a')); assert.ok(c.hadir({ id: id(2) }, 'a'));
  assert.deepEqual(c.laporan().hariIni, { hari: '2026-12-31', pemain: 2, baru: 1, hp: 1, komputer: 1, bareng: 1 }); assert.deepEqual(c.laporan().lalu, []);
  t += 864e5; assert.ok(c.hadir({ id: id(1), hp: 1 }, 'a')); const l = c.laporan(); assert.equal(l.hariIni.pemain, 1); assert.equal(l.hariIni.baru, 0); assert.deepEqual(l.lalu, [{ hari: '2026-12-31', pemain: 2, baru: 1, hp: 1, komputer: 1, bareng: 1 }]);
  assert.equal(s.exec("SELECT COUNT(*) AS n FROM hadir WHERE hari < '2027-01-01'").toArray()[0].n, 0, 'tanda pemain hari lalu dihapus');
  t += 864e5; const k = new Catatan(s, () => t).laporan(); assert.equal(k.hariIni.pemain, 0); assert.deepEqual(k.lalu.map(h => [h.hari, h.pemain]), [['2027-01-01', 1], ['2026-12-31', 2]], 'server hidup lagi, angkanya tetap'); assert.equal(k.sejak, '2026-12-31T03:00:00.000Z');
});
test('kiriman ngaco dan borongan ditolak', () => {
  const c = new Catatan(db()); for (const m of [null, {}, { id: 'x' }, { id: 5 }, { id: id(1) + '0' }]) assert.equal(c.hadir(m, 'a'), false); for (let i = 0; i < MAKS_IP + 50; i++) c.hadir({ id: id(i) }, 'a'); assert.equal(c.laporan().hariIni.pemain, MAKS_IP); assert.ok(c.hadir({ id: id(9999) }, 'b'));
});
