// Lapor sekali sehari ke server kalau ada yang main, buat laporan jumlah pemain. Yang dikirim cuma tanda acak, baru atau lama, HP atau komputer, dan main bareng atau nggak.
import { G, Save } from './core.js';
import { VERSI } from './versi.js';
import { LOKET } from './alamat.js';

const K = 'pemancing.hadir', hari = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10); let D = null, kirim = ''; // hari ganti jam 00.00 WIB
function tanda() {
  if (D) return D; try { D = JSON.parse(localStorage.getItem(K)); } catch {}
  if (!/^[0-9a-f]{32}$/.test(D?.id)) { D = { id: [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''), baru: Save.any() ? '' : hari() }; try { localStorage.setItem(K, JSON.stringify(D)); } catch {} }
  return D;
}
export function hadir() {
  if (!VERSI || VERSI.includes('percobaan')) return; const d = tanda(), h = hari(), bareng = !!G.daring?.on, k = h + bareng; if (kirim === k || kirim === h + true) return; kirim = k;
  fetch(LOKET.replace(/akun\/$/, 'hadir'), { method: 'POST', body: JSON.stringify({ id: d.id, baru: d.baru === h, hp: !!G.touch, bareng }), keepalive: true, signal: AbortSignal.timeout(15e3) }).then(r => { if (!r.ok) throw r.status; }).catch(() => { if (kirim === k) kirim = ''; });
}
setInterval(() => { if (G.mode === 'play' && !document.hidden) hadir(); }, 6e4);
