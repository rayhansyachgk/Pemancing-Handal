// Pintu masuk di Cloudflare: file game dilayani langsung, sambungan main bareng diterusin ke dunianya.
import { DurableObject } from 'cloudflare:workers';
import { Dunia } from './dunia.js';
import { MAKS, KIRIM_MS, kodeBersih } from '../js/protokol.js';
const BARU = 'pemancinghandal.pages.dev'; // alamat website yang dibuka pemain, lihat js/alamat.js

const PER_IP = 60, jawab = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'access-control-allow-origin': '*' } });
export default {
  async fetch(req, env) {
    const u = new URL(req.url), m = u.pathname.match(/^\/dunia\/(info|ws)$/); if (!m) return env.ASSETS.fetch(req);
    const kode = kodeBersih(u.searchParams.get('kode')) || 'umum', d = env.DUNIA.get(env.DUNIA.idFromName(kode)); if (m[1] === 'info') return jawab({ kode, jumlah: await d.jumlah(), maks: MAKS });
    if (req.headers.get('Upgrade') !== 'websocket') return jawab({ salah: 'butuh websocket' }, 426);
    const asal = req.headers.get('Origin'); let host = ''; try { host = new URL(asal).host; } catch {} if (host !== u.host && host !== BARU) return jawab({ salah: 'asal nggak dikenal' }, 403); return d.fetch(req);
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
