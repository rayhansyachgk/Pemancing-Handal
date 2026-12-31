// Pintu masuk di Cloudflare: file game dilayani langsung, sambungan main bareng diterusin ke dunianya.
import { DurableObject } from 'cloudflare:workers';
import { Dunia } from './dunia.js';
import { MAKS, KIRIM_MS, kodeBersih } from '../js/protokol.js';
import { KLIEN } from '../js/akun-id.js';
import { periksa } from './google.js';
import { Simpanan, SLOT, BESAR } from './simpanan.js';
import { Catatan } from './catatan.js';
const BARU = 'pemancinghandal.pages.dev'; // alamat website yang dibuka pemain, lihat js/alamat.js

const PER_IP = 60, jawab = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'access-control-allow-origin': '*' } });
const asalSah = (req, u) => { let h = ''; try { h = new URL(req.headers.get('Origin')).host; } catch {} return h === u.host || h === BARU; };
// akun: semua lewat POST teks biasa, jadi browser nggak perlu nanya izin dulu (hemat jatah permintaan). sesi = "<id gudang>.<kunci>"
async function akun(req, env, u, apa) {
  if (req.method !== 'POST') return jawab({ salah: 'harus POST' }, 405); if (!asalSah(req, u)) return jawab({ salah: 'asal nggak dikenal' }, 403); const klien = env.GOOGLE_KLIEN || KLIEN; if (!klien) return jawab({ salah: 'login belum dipasang' }, 503);
  if (+req.headers.get('content-length') > SLOT.length * BESAR * 1.5) return jawab({ salah: 'kegedean' }, 413); let m; try { m = await req.json(); } catch {} if (!m || typeof m !== 'object') return jawab({ salah: 'isinya nggak kebaca' }, 400);
  if (apa === 'masuk') { const p = await periksa(m.token, klien, { url: env.GOOGLE_KUNCI || undefined }); if (!p) return jawab({ salah: 'kartu Google ditolak' }, 401); const id = env.SIMPANAN.idFromName('google:' + p.sub), kunci = await env.SIMPANAN.get(id).masuk(); return jawab({ sesi: id + '.' + kunci, nama: String(p.name || p.email || 'Pemancing').slice(0, 60), email: String(p.email || '').slice(0, 120) }); }
  const [id, kunci] = String(m.sesi || '').split('.'); let g; try { g = env.SIMPANAN.get(env.SIMPANAN.idFromString(id)); } catch { return jawab({ salah: 'sesi habis' }, 401); }
  const r = await g.minta(kunci, apa, m); return jawab(r.d, r.s);
}
// jumlah pemain: POST /hadir dari game, GET /hadir buat laporan. Yang ditaruh di sini sidik SHA-256 kuncinya, kuncinya sendiri nggak ada di repo
const SIDIK = 'bc271711ccbdb511b3fc3109f5ea7e91545f7329c02e1fd3cb292273ba00ff87', sidik = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
async function hadir(req, env, u) {
  const c = env.CATATAN.get(env.CATATAN.idFromName('pemain')); if (req.method === 'GET') { const k = (req.headers.get('Authorization') || '').replace(/^Bearer /, ''); return k && await sidik(k) === SIDIK ? jawab(await c.laporan()) : jawab({ salah: 'nggak boleh' }, 401); }
  if (req.method !== 'POST') return jawab({ salah: 'harus POST' }, 405); if (!asalSah(req, u)) return jawab({ salah: 'asal nggak dikenal' }, 403); const s = await req.text(); if (s.length > 300) return jawab({ salah: 'kegedean' }, 413);
  let m; try { m = JSON.parse(s); } catch { return jawab({ salah: 'isinya nggak kebaca' }, 400); } return jawab({ ok: await c.hadir(m, req.headers.get('CF-Connecting-IP') || '-') ? 1 : 0 });
}
export default {
  async fetch(req, env) {
    const u = new URL(req.url), ak = u.pathname.match(/^\/akun\/(masuk|ambil|simpan|keluar|hapus)$/); if (ak) try { return await akun(req, env, u, ak[1]); } catch (e) { console.error(e); return jawab({ salah: 'server lagi bermasalah' }, 500); }
    if (u.pathname === '/hadir') try { return await hadir(req, env, u); } catch (e) { console.error(e); return jawab({ salah: 'server lagi bermasalah' }, 500); }
    const m = u.pathname.match(/^\/dunia\/(info|ws)$/); if (!m) return env.ASSETS.fetch(req);
    const kode = kodeBersih(u.searchParams.get('kode')) || 'umum', d = env.DUNIA.get(env.DUNIA.idFromName(kode)); if (m[1] === 'info') return jawab({ kode, jumlah: await d.jumlah(), maks: MAKS });
    if (req.headers.get('Upgrade') !== 'websocket') return jawab({ salah: 'butuh websocket' }, 426);
    if (!asalSah(req, u)) return jawab({ salah: 'asal nggak dikenal' }, 403); return d.fetch(req);
  },
};
export class DuniaBareng extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.d = new Dunia({ lama: +env.LAMA_LOMBA || undefined, daftar: +env.LAMA_DAFTAR || undefined }); this.ip = new Map(); }
  jumlah() { return this.d.jumlah; }
  async fetch(req) {
    const ip = req.headers.get('CF-Connecting-IP') || '-', n = this.ip.get(ip) || 0; if (n >= (+this.env.PER_IP || PER_IP)) return jawab({ salah: 'kebanyakan sambungan' }, 429); this.ip.set(ip, n + 1);
    const [a, b] = Object.values(new WebSocketPair()); b.accept(); b.binaryType = 'arraybuffer'; let o = null, habis = 0, jatah = 60, tj = Date.now(); const c = { kirim: s => { try { b.send(s); } catch {} }, tutup: (k, r) => { try { b.close(k, r); } catch {} } };
    const selesai = () => { if (habis) return; habis = 1; clearTimeout(tunggu); if (o) this.d.keluar(o); const k = (this.ip.get(ip) || 1) - 1; k > 0 ? this.ip.set(ip, k) : this.ip.delete(ip); if (!this.d.jumlah && this.tik) { clearInterval(this.tik); this.tik = 0; } }, tunggu = setTimeout(() => { if (!o) { c.tutup(4003, 'nggak kenalan'); selesai(); } }, 10e3);
    b.addEventListener('message', e => { try { const t = Date.now(); jatah = Math.min(60, jatah + (t - tj) * .02); tj = t; if (--jatah < 0) return; const s = e.data; if (typeof s !== 'string') { if (o) this.d.gerak(o, s); return; } if (o) return this.d.pesan(o, s); if (s.length > 2000) return; const m = JSON.parse(s); if (m?.k !== 'masuk') return; o = this.d.masuk(c, m.p); if (o) this.tik ||= setInterval(() => this.d.detak(), KIRIM_MS); } catch (err) { console.error(err); } });
    b.addEventListener('close', () => { selesai(); c.tutup(1000, ''); }); b.addEventListener('error', selesai); return new Response(null, { status: 101, webSocket: a });
  }
}
export class CatatanPemain extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.c = new Catatan(ctx.storage.sql); }
  hadir(m, ip) { return this.c.hadir(m, ip); }
  laporan() { return this.c.laporan(); }
}
// satu gudang per akun Google
export class GudangSimpanan extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.s = new Simpanan(ctx.storage); }
  masuk() { return this.s.masuk(); }
  async minta(kunci, apa, m) {
    if (!this.s.boleh()) return { s: 429, d: { salah: 'kebanyakan permintaan' } }; if (!await this.s.kenal(kunci)) return { s: 401, d: { salah: 'sesi habis' } };
    if (apa === 'ambil') return { s: 200, d: { slot: await this.s.ambil(m.punya) } }; if (apa === 'simpan') return { s: 200, d: { slot: await this.s.simpan(m.slot) } }; await (apa === 'hapus' ? this.s.hapus() : this.s.keluar(kunci)); return { s: 200, d: { ok: 1 } };
  }
}
