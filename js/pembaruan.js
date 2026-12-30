// Kabar versi baru: game yang lagi kebuka (di browser atau aplikasi Android) ngecek versi.json, terus nawarin muat ulang.
import { G } from './core.js';
import { VERSI } from './versi.js';

const JEDA = 5 * 60e3; let akhir = 0;
export const Baru = {
  versi: '',
  async cek() {
    if (!VERSI || this.versi || document.hidden || Date.now() - akhir < JEDA) return; akhir = Date.now();
    try { const r = await fetch('versi.json', { cache: 'no-store', signal: AbortSignal.timeout(8000) }), v = r.ok && (await r.json()).versi; if (typeof v !== 'string' || !/^[\w. ]{1,24}$/.test(v) || v === VERSI) return; this.versi = v; } catch { return; }
    if (G.mode === 'menu' && !document.querySelector('#menu').hidden) { if (!G.ui.pn) G.ui.menu(); } else if (G.mode === 'play') G.ui.toast(`Versi ${this.versi} udah ada. Simpan dan balik ke menu buat memperbarui.`, 'good');
  },
  tombol() { return this.versi ? `<button data-m="baru">Perbarui <small>ke versi ${this.versi}</small></button>` : ''; },
  tulisan: () => VERSI ? `<p class="ft">Versi ${VERSI}</p>` : '',
  pasang() { if (!VERSI) return; akhir = Date.now(); setInterval(() => this.cek(), JEDA + 1000); document.addEventListener('visibilitychange', () => this.cek()); },
};
