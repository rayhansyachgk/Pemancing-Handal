// Layar di HP: game otomatis landscape, dan urusan aplikasi Android (APK).
// Android: layar penuh + putaran dikunci, browser cuma ngizinin sesudah ada sentuhan. iPhone nggak ngasih izin itu, jadi pemain diminta muter HP-nya.
import { G, Save } from './core.js';
import { $ } from './ui.js';
import { VERSI, APK } from './versi.js';

const tegak = matchMedia('(orientation:portrait)'), kunci = () => screen.orientation?.lock && document.documentElement.requestFullscreen;
const NAMA = 'pemancing.apk'; let apk = 0; // dibuka dari APK: alamat awalnya bawa ?dari=apk, lihat android/
try { const q = new URLSearchParams(location.search); if (q.get('dari') === 'apk') sessionStorage.setItem(NAMA, +q.get('apk') || 1); else if (document.referrer.startsWith('android-app://com.pemancinghandal.app') && !sessionStorage.getItem(NAMA)) sessionStorage.setItem(NAMA, APK); apk = +sessionStorage.getItem(NAMA) || 0; } catch {} // nomor bungkusnya, 0: bukan di aplikasi
const iOS = /iP(hone|ad|od)/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;

export const Layar = {
  mulai: 0, sibuk: 0, apk,
  // tombol di menu utama. Di dalam aplikasinya sendiri, di iPhone, dan di versi Claude nggak perlu
  tombolApk: () => iOS || window.claude?.use || apk >= APK ? '' : `<button data-m="apk">${apk ? 'Perbarui aplikasi' : 'Download APK'} <small>${VERSI ? 'versi ' + VERSI : 'Android'}</small></button>`,
  unduh() { const a = document.createElement('a'); a.href = 'unduh/pemancing-handal.apk'; a.download = `pemancing-handal${VERSI && '-' + VERSI.replace(/ .*/, '')}.apk`; document.body.append(a); a.click(); a.remove(); },
  mau() { return G.touch && G.set?.putar && this.mulai; },
  // dipanggil waktu layar disentuh
  async minta() {
    if (!this.mau() || this.sibuk || !kunci()) return this.cek(); this.sibuk = 1;
    try { if (!document.fullscreenElement && !apk) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation.lock('landscape'); } catch { if (document.fullscreenElement && tegak.matches) document.exitFullscreen().catch(() => {}); }
    this.sibuk = 0; setTimeout(() => this.cek(), 500);
  },
  cek() { const e = $('#putar'), on = !!(this.mau() && tegak.matches && !this.sibuk); if (e.hidden !== on) return; e.hidden = !on; if (on) { document.activeElement?.blur(); if (G.mode === 'play' && !G.ui.open && !G.hold && !G.cine) G.ui.pause(); } },
  atur() { if (G.set.putar) { if (tegak.matches) this.minta(); } else { try { screen.orientation?.unlock?.(); } catch {} if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); this.cek(); } },
  pasang() {
    const e = document.createElement('div'); e.id = 'putar'; e.hidden = true; e.innerHTML = '<svg viewBox="0 0 120 120" aria-hidden="true"><rect x="38" y="14" width="44" height="80" rx="9"/><path d="M54 84h12"/></svg><b class="dg">Putar HP-nya</b><p>Game ini dimainin landscape. Kalau layarnya nggak ikut muter, matiin dulu kunci rotasi di HP.</p><button class="btn ghost">Main tegak aja</button>'; document.body.append(e);
    $('button', e).onclick = ev => { ev.stopPropagation(); G.set.putar = 0; Save.saveSettings(); this.cek(); };
    addEventListener('click', ev => { if (tegak.matches && !ev.target.closest?.('#putar button,input')) this.minta(); }, true);
    tegak.addEventListener('change', () => setTimeout(() => this.cek(), 350)); // jeda: papan ketik dan putaran layar belum tentu selesai barengan
  },
};
