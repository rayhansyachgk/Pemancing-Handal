// Simpanan online satu akun. Tiap slot punya nomor versi: perangkat yang mau nimpa harus tau versi terakhirnya,
// jadi dua perangkat nggak bisa saling nimpa diam-diam. Nggak nyimpen nama atau email, cuma simpanan dan sidik kunci masuk.
export const SLOT = ['auto', '1', '2', '3', '4', '5'], BESAR = 4e5, SESI_MS = 180 * 864e5, MAKS_SESI = 10;
const HARI = 864e5, hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''), sidik = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
export class Simpanan {
  // gudang: get, put, delete, deleteAll kayak penyimpanan Durable Object
  constructor(gudang, jam = Date.now) { this.g = gudang; this.jam = jam; this.jatah = 40; this.tj = jam(); }
  async sesi() { const t = this.jam(); return (await this.g.get('sesi') || []).filter(s => s.habis > t); }
  async masuk() { const kunci = hex(crypto.getRandomValues(new Uint8Array(32))), h = await sidik(kunci), L = await this.sesi(); L.push({ h, habis: this.jam() + SESI_MS }); await this.g.put('sesi', L.slice(-MAKS_SESI)); return kunci; }
  async kenal(kunci) { if (typeof kunci !== 'string' || kunci.length !== 64) return false; const h = await sidik(kunci), L = await this.sesi(), s = L.find(s => s.h === h); if (!s) return false; if (s.habis - this.jam() < SESI_MS - HARI) { s.habis = this.jam() + SESI_MS; await this.g.put('sesi', L); } return true; }
  // jatah: 40 permintaan sekaligus, nambah satu tiap 3 detik
  boleh() { const t = this.jam(); this.jatah = Math.min(40, this.jatah + (t - this.tj) / 3e3); this.tj = t; return this.jatah >= 1 && !!this.jatah--; }
  // slot yang versinya sama dengan punya perangkat nggak dikirim ulang isinya
  async ambil(punya) { const o = {}; for (const s of SLOT) { const v = await this.g.get('slot:' + s); if (v) o[s] = punya?.[s] === v.r ? { r: v.r, saved: v.saved, sama: 1 } : v; } return o; }
  async simpan(slot) {
    const o = {}; for (const s of SLOT) { if (!slot || !Object.hasOwn(slot, s)) continue; const m = slot[s], v = await this.g.get('slot:' + s), r = v?.r || 0;
      let saved = 0; if (m?.d != null) { if (typeof m.d !== 'string' || m.d.length > BESAR) { o[s] = { salah: 1 }; continue; } let d; try { d = JSON.parse(m.d); } catch {} if (!d?.look || !(d.saved > 0)) { o[s] = { salah: 1 }; continue; } saved = +d.saved; if (v?.d === m.d) { o[s] = { r }; continue; } }
      if (m?.r !== r) { o[s] = { bentrok: 1, r, saved: v?.saved || 0 }; continue; } await this.g.put('slot:' + s, { r: r + 1, saved, d: m.d ?? null }); o[s] = { r: r + 1 }; }
    return o;
  }
  async keluar(kunci) { const h = await sidik(kunci); await this.g.put('sesi', (await this.sesi()).filter(s => s.h !== h)); }
  hapus() { return this.g.deleteAll(); }
}
