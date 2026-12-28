// Satu dunia bareng: siapa aja yang ada, geraknya, obrolan, dan lomba. Nggak tergantung tempat jalannya (Cloudflare atau komputer sendiri).
import { MAKS, VERSI, BITA, DEKAT, MAKS_LOMBA, LAMA_LOMBA, LAMA_DAFTAR, EKSPRESI, MODE, bacaGerak, profilBersih, ikanBersih, teks, sopan, nilaiLomba, tempatBersih, tipeBersih } from '../js/protokol.js';

const DIAM_MS = 75e3, SIAP_MS = 9e3, SISA_MS = 7e3;
export class Dunia {
  constructor({ maks = MAKS, jam = Date.now, lama = LAMA_LOMBA, daftar = LAMA_DAFTAR } = {}) { Object.assign(this, { maks, jam, lama, daftar }); this.orang = new Map(); this.kosong = Array.from({ length: maks }, (_, i) => maks - 1 - i); this.obrol = []; this.lomba = null; this.ke = 0; }
  get jumlah() { return this.orang.size; }
  // sambungan: { kirim(data), tutup(kode, alasan) }
  masuk(c, p) {
    if (!this.kosong.length) { c.kirim(JSON.stringify({ k: 'penuh', maks: this.maks })); c.tutup(4001, 'penuh'); return null; }
    const id = this.kosong.pop(), o = { id, c, p: profilBersih(p), g: new Uint8Array(BITA), ada: 0, x: 0, z: 0, dalam: 1, baru: 0, jauhBaru: 0, lihat: this.jam(), kuota: 6, kq: this.jam(), ikan: 0 }; this.orang.set(id, o);
    c.kirim(JSON.stringify({ k: 'halo', v: VERSI, id, t: this.jam(), maks: this.maks, orang: [...this.orang.values()].filter(q => q !== o).map(q => ({ id: q.id, ...q.p })), obrol: this.obrol, lomba: this.ringkas() }));
    this.semua({ k: 'datang', id, ...o.p }, o); for (const q of this.orang.values()) if (q !== o && q.ada) q.jauhBaru = 1; this.segar = (this.segar || new Set()).add(id); return o;
  }
  keluar(o) { if (this.orang.get(o.id) !== o) return; this.orang.delete(o.id); this.kosong.push(o.id); this.segar?.delete(o.id); this.semua({ k: 'pergi', id: o.id }); const L = this.lomba; if (L?.ikut.delete(o.id)) { L.kotor = 1; this.umumLomba(); } }
  semua(m, kecuali) { const s = JSON.stringify(m); for (const o of this.orang.values()) if (o !== kecuali) o.c.kirim(s); }
  // jatah pesan: 6 sekaligus, nambah satu tiap 0,9 detik
  boleh(o, n = 1) { const t = this.jam(); o.kuota = Math.min(6, o.kuota + (t - o.kq) / 900); o.kq = t; if (o.kuota < n) return false; o.kuota -= n; return true; }
  gerak(o, buf) { if (buf.byteLength !== BITA) return; o.lihat = this.jam(); o.g.set(new Uint8Array(buf)); const s = bacaGerak(new DataView(o.g.buffer), 0); o.x = s.x; o.z = s.z; o.dalam = s.mode === MODE.dalam; o.ada = 1; o.baru = o.jauhBaru = 1; }
  pesan(o, s) {
    o.lihat = this.jam(); if (s.length > 2000) return; let m; try { m = JSON.parse(s); } catch { return; } if (!m || typeof m !== 'object') return;
    if (m.k === 'profil') { const nama = o.p.nama; o.p = profilBersih({ ...o.p, ...m.p }); o.p.nama = nama; o.pBaru = 1; }
    else if (m.k === 'chat') { const t = sopan(teks(m.t, 120)); if (!t) return; if (!this.boleh(o)) return o.c.kirim('{"k":"pelan"}'); const c = { id: o.id, n: o.p.nama, t }; this.obrol.push(c); if (this.obrol.length > 30) this.obrol.shift(); this.semua({ k: 'chat', ...c }); }
    else if (m.k === 'ekspresi') { if (Object.hasOwn(EKSPRESI, m.e) && this.boleh(o, .5)) this.semua({ k: 'ekspresi', id: o.id, e: m.e }, o); }
    else if (m.k === 'ikan') { const f = ikanBersih(m.f, m.w), t = this.jam(); if (!f || t - o.ikan < 2500) return; o.ikan = t; this.semua({ k: 'ikan', id: o.id, ...f }, o); this.nilai(o, f, t); }
    else if (m.k === 'buka') this.bukaLomba(o, m); else if (m.k === 'ikut') this.ikut(o); else if (m.k === 'mundur') { const L = this.lomba; if (L?.ikut.delete(o.id)) { L.kotor = 1; this.umumLomba(); } }
  }
  // === lomba bareng ===
  ringkas() { const L = this.lomba; return L && { id: L.id, v: L.v, t: L.t, fase: L.fase, oleh: L.oleh, mulai: L.mulai, selesai: L.selesai, ikut: [...L.ikut.keys()] }; }
  umumLomba() { this.semua({ k: 'lomba', lomba: this.ringkas() }); }
  bukaLomba(o, m) { if (this.lomba || !this.boleh(o, 2)) return; const t = this.jam(); this.lomba = { id: ++this.ke, v: tempatBersih(m.v), t: tipeBersih(m.t), fase: 'daftar', oleh: o.p.nama, mulai: t + this.daftar, selesai: 0, ikut: new Map() }; this.ikut(o); }
  ikut(o) { const L = this.lomba; if (L?.fase !== 'daftar' || L.ikut.has(o.id) || L.ikut.size >= MAKS_LOMBA) return; L.ikut.set(o.id, { id: o.id, n: 0, total: 0, max: 0, jenis: 0, J: new Set() }); this.umumLomba(); }
  nilai(o, f, t) { const L = this.lomba, s = L?.ikut.get(o.id); if (!s || L.fase !== 'main' || t < L.mulai || t > L.selesai + SISA_MS || f.f === 'sepatu') return; s.n++; s.total = +(s.total + f.w).toFixed(3); s.max = Math.max(s.max, f.w); s.J.add(f.f); s.jenis = s.J.size; L.kotor = 1; }
  papan(L) { return [...L.ikut.values()].sort((a, b) => nilaiLomba(b, L.t) - nilaiLomba(a, L.t) || b.total - a.total).map(({ id, n, total, max, jenis }) => ({ id, nama: this.orang.get(id)?.p.nama, n, total, max, jenis })); }
  kirimIkut(L, m) { const s = JSON.stringify(m); for (const id of L.ikut.keys()) this.orang.get(id)?.c.kirim(s); }
  urusLomba(t) {
    const L = this.lomba; if (!L) return; if (!L.ikut.size) { this.lomba = null; return this.umumLomba(); }
    if (L.fase === 'daftar' && t >= L.mulai) { if (L.ikut.size < 2) { this.kirimIkut(L, { k: 'batal' }); this.lomba = null; return this.umumLomba(); } L.fase = 'main'; L.mulai = t + SIAP_MS; L.selesai = L.mulai + this.lama; L.kotor = 1; this.umumLomba(); }
    else if (L.fase === 'main') { if (L.kotor && t - (L.ks || 0) > 900) { L.kotor = 0; L.ks = t; this.kirimIkut(L, { k: 'skor', s: this.papan(L) }); } if (t > L.selesai + SISA_MS) { this.semua({ k: 'hasil', id: L.id, v: L.v, t: L.t, s: this.papan(L) }); this.lomba = null; this.umumLomba(); } }
  }
  // === dipanggil tiap 200 ms selama ada orang ===
  detak() {
    const t = this.jam(); this.n = (this.n || 0) + 1; const jauh = this.n % 12 === 0, dk = [], jh = []; for (const o of [...this.orang.values()]) { if (t - o.lihat > DIAM_MS) { o.c.tutup(4002, 'diam'); this.keluar(o); continue; } if (o.pBaru && t - (o.pk || 0) > 800) { o.pBaru = 0; o.pk = t; this.semua({ k: 'profil', id: o.id, ...o.p }, o); } if (!o.ada) continue; if (o.baru) dk.push(o); if (o.jauhBaru) jh.push(o); }
    this.urusLomba(t); const segar = this.segar?.size ? this.segar : null, L = [...this.orang.values()], D2 = DEKAT * DEKAT; if (dk.length || jauh && jh.length || segar) for (const o of L) {
      // orang yang baru masuk dapat posisi semua orang sekali. Yang jauh cukup dikabarin tiap 2,4 detik
      const sr = segar?.has(o.id), kira = sr ? L.filter(q => q.ada) : jauh ? jh : dk; const b = this.buf ||= new Uint8Array(5 + this.maks * (BITA + 1)); let n = 5; for (const q of kira) { if (q === o) continue; const dx = q.x - o.x, dz = q.z - o.z; if (!sr && !jauh && (o.dalam || dx * dx + dz * dz > D2)) continue; b[n] = q.id; b.set(q.g, n + 1); n += BITA + 1; }
      if (n > 5) { const v = new DataView(b.buffer); v.setUint8(0, 2); v.setUint32(1, t % 4294967296); o.c.kirim(b.slice(0, n)); }
    }
    for (const o of dk) o.baru = 0; if (jauh) for (const o of jh) o.jauhBaru = 0; if (segar) this.segar = null;
  }
}
