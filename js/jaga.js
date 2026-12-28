// Penjaga memori HP. Safari nutup halaman tanpa ngasih tau kalau memorinya habis, jadi game ninggalin tanda selama kebuka.
// Kalau tandanya masih ada waktu dibuka lagi, berarti tadi ketutup paksa: dunia dibangun tanpa detail kecil selama seminggu.
const TANDA = 'pemancing.jaga', IRIT = 'pemancing.irit', LAMA = 7 * 864e5;
const baca = k => { try { return localStorage.getItem(k); } catch { return null; } }, tulis = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} };
let tahap = '';
export const Jaga = {
  irit: false, bekas: '',
  mulai(hp) {
    if (!hp) return; const t = baca(TANDA); if (t) tulis(IRIT, Date.now() + '|' + t); const [w, b] = (baca(IRIT) || '').split('|'); this.irit = Date.now() - w < LAMA; this.bekas = this.irit ? b : '';
    // pindah aplikasi atau nutup tab itu wajar, jadi tandanya dicabut dulu
    const cek = () => tulis(TANDA, document.hidden ? null : tahap || 'awal'); cek(); document.addEventListener('visibilitychange', cek); addEventListener('pagehide', () => tulis(TANDA, null)); addEventListener('pageshow', e => { if (e.persisted) cek(); }); this.on = true;
  },
  tahap(t) { tahap = t; if (this.on && !document.hidden) tulis(TANDA, t); },
};
