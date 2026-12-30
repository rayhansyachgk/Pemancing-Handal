// Akun Google: simpanan ikut pemainnya, bukan cuma browsernya. Login nggak wajib, tanpa login semuanya tetap di browser.
// Tiap slot dicatat versi terakhir yang udah sama dengan akun (r: versi di akun, t: waktu simpan di sini, k: kiriman yang belum dapat jawaban).
// Yang berubah cuma satu sisi: diambil atau dikirim otomatis. Dua-duanya berubah: pemain yang milih, nggak ada yang ditimpa diam-diam.
import { G, Save, SLOTS } from './core.js';
import { esc, rp } from './util.js';
import { $ } from './ui.js';
import { Audio } from './audio.js';
import { KLIEN } from './akun-id.js';
import { LOKET } from './alamat.js';

const KUNCI = 'pemancing.akun', JEDA = 90e3, wait = ms => new Promise(r => setTimeout(r, ms));
const btn = (a, t, c = '', dis = 0) => `<button class="btn ${c}" data-do="${a}" ${dis ? 'disabled' : ''}>${t}</button>`;
const namaSlot = s => s === 'auto' ? 'Autosave' : 'Slot ' + s, kapan = t => new Date(t).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const PRIV = '<a class="pv2" href="privasi.html" target="_blank" rel="noopener">Data apa yang disimpan?</a>';
// browser di dalam aplikasi lain: Google memang nolak login dari situ
const DALAM = /; wv\)|FBAN|FBAV|Instagram|Line\/|TikTok|musical_ly|Bytedance/i.test(navigator.userAgent);
const urai = s => { try { return JSON.parse(s); } catch { return null; } };

export const Akun = {
  bisa: !!KLIEN && !window.claude?.use && location.protocol.startsWith('http'), D: { base: {} }, bentrok: new Map(), kabar: '', main: 0, nanti: 0, antre: Promise.resolve(), sibuk: null, akhir: 0,
  get ada() { return !!this.D.sesi; },
  catat() { try { localStorage.setItem(KUNCI, JSON.stringify(this.D)); } catch {} },

  mulai() {
    if (!this.bisa) return; let d; try { d = urai(localStorage.getItem(KUNCI)); } catch {} if (d?.base) this.D = d; G.akun = this;
    Object.defineProperty(G, 'cloudNote', { configurable: true, get: () => this.ada ? `<p class="nt">${this.status()}</p>` : '<p class="nt">Simpanan cuma ada di browser ini. Biar bisa dilanjut di perangkat lain, masuk dengan Google dari menu utama.</p>' });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.sembunyi = Date.now(); if (this.ada && this.kotor().length) this.dorong(1); } else if (this.ada && !this.main && Date.now() - this.sembunyi > 6e4) this.samain(); });
    addEventListener('online', () => this.ada && this.jadwal(2e3)); if (this.ada) { this.sambung(); this.samain(); }
  },
  // sesudah semua fungsi permainan ada: tanya login sebelum bikin karakter, dan tunggu simpanan akun sebelum lanjut main
  pasang() {
    if (!this.bisa) return; const buat = G.create, muat = G.load;
    G.create = () => { if (this.ada) { this.main = 1; buat(); } else this.tanya(() => { this.main = 1; buat(); }); };
    G.load = async s => { if (this.sibuk && !this.main) { G.ui.toast('Ngecek simpanan di akun...'); await Promise.race([this.sibuk, wait(5000)]); if (this.bentrok.size && !this.nanti) return this.pilih(); } this.main = 1; muat(s); };
  },
  // dipanggil tiap menu utama tampil
  diMenu() { if (!this.ada) { this.main = 0; return; } if (this.main) { this.main = 0; this.nanti = 0; this.samain(); } else if (this.bentrok.size && !this.nanti && !G.ui.pn) this.pilih(); },
  tombol() { return !this.bisa ? '' : this.ada ? `<button data-m="akun">Akun Google <small>${esc(this.D.nama.split(' ')[0])}</small></button>` : '<button data-m="akun">Masuk dengan Google</button>'; },
  segarMenu() { if (G.mode === 'menu' && !this.main && !$('#menu').hidden && $('#menu nav')) G.ui.menu(); },
  status() { return this.bentrok.size ? 'Ada simpanan yang beda antara perangkat ini dan akunmu. Pilih dulu dari menu utama, bagian Akun Google.' : this.kabar === 'putus' ? 'Lagi nggak nyambung ke akun. Simpanan aman di perangkat ini, nanti dikirim sendiri.' : this.kotor().length ? 'Simpanan terbaru lagi nunggu dikirim ke akunmu.' : 'Semua simpanan udah aman di akun Google-mu.'; },

  // === bicara sama server ===
  async kirim(apa, isi = {}, tahan) {
    const body = JSON.stringify(apa === 'masuk' ? isi : { sesi: this.D.sesi, ...isi }), r = await fetch(LOKET + apa, { method: 'POST', body, keepalive: !!tahan && body.length < 6e4, signal: AbortSignal.timeout(15e3) });
    const j = await r.json().catch(() => ({})); if (r.ok) return j; const e = new Error(j.salah || 'server ' + r.status); e.kode = r.status; throw e;
  },
  giliran(f) { const p = this.antre.then(f, f); this.antre = p.catch(() => {}); return p; },
  gagal(e) { if (e?.kode === 401) { this.lepas(); G.ui?.toast('Sesi Google-mu habis. Masuk lagi dari menu utama, simpanan di sini tetap aman.', 'bad'); this.segarMenu(); return; } console.warn('simpanan akun:', e?.message); this.kabar = 'putus'; if (this.kotor().length) this.jadwal(JEDA); },
  sambung() { Save.sambung({ set: s => { if (document.hidden) this.dorong(1); else this.jadwal(s === 'auto' && this.main ? Math.max(1500, this.akhir + JEDA - Date.now()) : 1500); }, del: s => { if (this.D.base[s]) { this.D.base[s].x = 1; this.catat(); } this.jadwal(1500); } }); },
  jadwal(ms) { const t = Date.now() + ms; if (this.tm && this.tmT <= t) return; clearTimeout(this.tm); this.tmT = t; this.tm = setTimeout(() => { this.tm = 0; this.dorong(); }, ms); },

  berubah(s) { const L = Save.read(s), b = this.D.base[s]; return L ? L.saved !== b?.t : !!b?.x; },
  kotor() { return SLOTS.filter(s => !this.bentrok.has(s) && this.berubah(s)); },
  dorong(tahan) {
    clearTimeout(this.tm); this.tm = 0; return this.giliran(async () => {
      if (!this.ada) return; const K = this.kotor(), B = this.D.base; if (!K.length) return; const slot = {}, t = {}; for (const s of K) { const d = Save.mentah(s); t[s] = d ? urai(d).saved : 0; slot[s] = { r: B[s]?.r || 0, d }; const b = B[s] ||= { r: 0 }; b.k = [...b.k || [], t[s]].slice(-6); } this.catat(); this.akhir = Date.now(); const sesi = this.D.sesi;
      let R; try { R = (await this.kirim('simpan', { slot }, tahan)).slot; } catch (e) { if (this.D.sesi === sesi) this.gagal(e); return; } if (this.D.sesi !== sesi) return; this.kabar = ''; let ulang = 0, beda = 0;
      for (const s of K) {
        const h = R[s], b = B[s]; if (!h || !b) continue; if (h.salah) { console.warn('simpanan ditolak server', s); b.t = t[s]; } else if (!h.bentrok) B[s] = { r: h.r, t: t[s], ...(t[s] && !Save.read(s) && { x: 1 }) };
        else if (h.saved && b.k.includes(h.saved)) { B[s] = { r: h.r, t: h.saved }; ulang = 1; } else beda = 1; // kiriman sendiri yang jawabannya hilang di jalan bukan bentrok
      }
      this.catat(); if (ulang) this.jadwal(1500); if (beda) { if (this.main) { if (!this.sudah) { this.sudah = 1; G.ui?.toast('Akunmu juga dipakai main di perangkat lain. Simpanan di sini aman, nanti pilih di menu utama.', 'bad'); } } else setTimeout(() => this.samain()); }
    });
  },
  // samain isi perangkat dan akun. Yang lagi dimainin nggak pernah diganti di tengah jalan
  samain() {
    const p = this.giliran(async () => {
      if (!this.ada) return; const B = this.D.base, punya = {}, sesi = this.D.sesi; for (const s of SLOTS) if (B[s]?.r && (Save.read(s) || B[s].x)) punya[s] = B[s].r;
      let R; try { R = (await this.kirim('ambil', { punya })).slot; } catch (e) { if (this.D.sesi === sesi) this.gagal(e); return; } if (this.D.sesi !== sesi) return; this.kabar = ''; if (this.main) return; this.bentrok.clear();
      for (const s of SLOTS) {
        const v = R[s], L = Save.read(s), b = B[s], sini = this.berubah(s); if (!v) { if (b) B[s] = L ? { r: 0 } : undefined; continue; } const milik = v.saved && b?.k?.includes(v.saved), sana = v.r !== b?.r && !milik;
        if (L && v.saved === L.saved) B[s] = { r: v.r, t: L.saved }; else if (!sini) { if (!v.sama) { Save.tarik(s, v.d); B[s] = { r: v.r, t: v.saved }; } }
        else if (!sana) { b.r = v.r; } else if (!L) { Save.tarik(s, v.d); B[s] = { r: v.r, t: v.saved }; } else if (!v.d) B[s] = { r: v.r }; else this.bentrok.set(s, v);
      }
      this.catat(); if (this.kotor().length) this.jadwal(300);
    }).finally(() => { if (this.sibuk === p) this.sibuk = null; this.segarMenu(); }); return this.sibuk = p;
  },

  // === dua simpanan beda: pemain yang milih ===
  pilih() {
    const [s, v] = this.bentrok.entries().next().value || [], ui = G.ui; if (!s) return; const L = Save.read(s), A = urai(v.d); if (!L || !A) { this.bentrok.delete(s); return this.samain(); }
    const kosong = SLOTS.slice(1).find(k => !Save.read(k)), kartu = (k, j, d, baru) => `<div class="sl"><span class="m"><b>${j}${baru ? ' <i class="br">terbaru</i>' : ''}</b><small>${esc(d.name)}, level ${+d.lv}, hari ${+d.day}, ${rp(+d.money)}<br>Disimpan ${kapan(d.saved)}</small></span>${btn('ambil:' + k, 'Pakai ini', baru ? 'red' : '')}</div>`;
    const beres = k => { const lain = k === 'sini' ? A : L; if (kosong) Save.put(kosong, lain); if (k === 'sini') this.D.base[s] = { r: v.r }; else { Save.tarik(s, v.d); this.D.base[s] = { r: v.r, t: v.saved }; } this.catat(); this.bentrok.delete(s); this.jadwal(300); Audio.fx('quest'); ui.toast(kosong ? `Beres. Yang satunya disimpan di slot ${kosong}.` : 'Beres.', 'good'); if (this.bentrok.size) this.pilih(); else { ui.close(); this.segarMenu(); } };
    ui.panel({ title: 'Pilih simpanan', cls: 'sm', body: () => `<p><b>${namaSlot(s)}</b> di perangkat ini beda sama yang di akunmu. Mau lanjut yang mana?</p>${kartu('sini', 'Di perangkat ini', L, L.saved >= A.saved)}${kartu('akun', 'Di akun Google', A, A.saved > L.saved)}<p class="nt">${kosong ? `Yang nggak dipilih tetap disimpan, dipindah ke slot ${kosong}.` : 'Semua slot penuh, jadi yang nggak dipilih bakal hilang.'}</p>`, foot: () => btn('nanti', 'Nanti aja', 'ghost'), do: { nanti: () => { this.nanti = 1; ui.close(); }, ambil: k => kosong ? beres(k) : ui.sure('Pilih simpanan', `Simpanan ${k === 'sini' ? 'di akun' : 'di perangkat ini'} bakal hilang dan nggak bisa dibalikin. Lanjut?`, 'Lanjut', () => beres(k)) } });
  },

  // === masuk ===
  async google(el, sesudah) {
    const info = t => { if (el.isConnected) el.innerHTML = `<p class="nt">${t}</p>`; }; if (DALAM) return info('Google nggak ngizinin login dari browser di dalam aplikasi lain. Buka pemancinghandal.pages.dev di Chrome atau Safari dulu, ya.');
    try { this.gsi ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client?hl=id'; s.onload = ok; s.onerror = no; document.head.append(s); }); await Promise.race([this.gsi, wait(12e3).then(() => { throw new Error('kelamaan'); })]); if (!window.google?.accounts?.id) throw new Error('kosong'); } catch { this.gsi = null; return info('Tombol Google nggak kebuka. Cek internet atau pemblokir iklan, terus buka lagi layar ini.'); }
    if (!el.isConnected) return; const id = window.google.accounts.id; id.initialize({ client_id: KLIEN, ux_mode: 'popup', callback: r => this.masuk(r.credential, sesudah) }); el.innerHTML = '<div></div>'; id.renderButton(el.firstChild, { theme: 'filled_blue', size: 'large', shape: 'pill', text: 'continue_with', locale: 'id', width: Math.min(320, el.clientWidth || 280) });
  },
  async masuk(token, sesudah) {
    if (this.lagi || this.ada) return; this.lagi = 1; const ui = G.ui, e = $('#panel .gg'); if (e) e.innerHTML = '<p class="nt">Lagi masuk dan ngecek simpananmu...</p>';
    try {
      const j = await this.kirim('masuk', { token }), id = j.sesi.split('.')[0], beda = this.D.dulu && this.D.dulu !== id; const pakai = async () => { this.D = { sesi: j.sesi, nama: j.nama, email: j.email, dulu: id, base: beda ? {} : this.D.base }; this.nanti = 0; this.catat(); this.sambung(); await this.samain(); if (!this.ada) return; Audio.fx('quest'); ui.toast(this.kabar ? 'Udah masuk, tapi simpanan akun belum keambil. Nanti dicoba lagi sendiri.' : `Halo, ${j.nama.split(' ')[0]}! Simpananmu sekarang ikut akun Google.`, this.kabar ? '' : 'good'); if (this.bentrok.size) return this.pilih(); ui.close(); sesudah?.(); };
      if (beda && Save.any()) ui.dialog([['Akun Google', 'Simpanan di perangkat ini dari akun yang lain. Mau dibawa ke akun ini? Kalau dihapus, yang belum sempat kekirim ke akun lama ikut hilang.']], null, [{ t: 'Bawa', cls: 'red', f: pakai }, { t: 'Hapus dari sini', f: () => { for (const s of SLOTS) Save.tarik(s, null); pakai(); } }, { t: 'Batal', f: () => ui.close() }]); else await pakai();
    } catch (x) { console.warn('login gagal', x); ui.toast(x?.kode === 401 ? 'Google nolak loginnya. Coba lagi, ya.' : 'Belum bisa masuk. Cek internet terus coba lagi.', 'bad'); const g = $('#panel .gg'); if (g) this.google(g, sesudah); } finally { this.lagi = 0; }
  },
  lepas() { delete this.D.sesi; delete this.D.nama; delete this.D.email; this.catat(); Save.sambung(null); clearTimeout(this.tm); this.tm = 0; this.bentrok.clear(); this.kabar = ''; try { window.google?.accounts.id.disableAutoSelect(); } catch {} },
  // pilihan sebelum bikin karakter
  tanya(lanjut) {
    const ui = G.ui, sesudah = () => Save.any() ? this.segarMenu() : lanjut();
    ui.panel({ title: 'Mau main gimana?', cls: 'sm', body: () => '<h3 class="s">Masuk dengan Google</h3><p>Simpanan ikut akunmu. Ganti HP atau PC, tinggal masuk lagi terus lanjut.</p><div class="gg"><p class="nt">Nyiapin tombol Google...</p></div><h3 class="s">Main tanpa login</h3><p>Langsung main. Simpanan cuma ada di browser ini, dan bisa hilang kalau data browsernya dihapus. Login bisa nyusul kapan aja.</p>' + '<div class="gg">' + btn('tanpa', 'Main tanpa login', 'ghost') + '</div>', foot: () => PRIV, do: { tanpa: () => { ui.close(1); lanjut(); } } }); this.google($('#panel .gg'), sesudah);
  },
  panel() {
    const ui = G.ui; if (!this.ada) { ui.panel({ title: 'Akun Google', cls: 'sm', body: () => '<p>Masuk biar simpananmu ikut akun. Ganti HP, PC, atau browser, ceritanya tetap lanjut.</p><div class="gg"><p class="nt">Nyiapin tombol Google...</p></div><p class="nt">Simpanan yang udah ada di sini ikut dibawa. Album foto dan pengaturan tetap di perangkat ini.</p>', foot: () => PRIV }); return this.google($('#panel .gg'), () => this.segarMenu()); }
    if (this.bentrok.size) return this.pilih();
    ui.panel({ title: 'Akun Google', cls: 'sm', body: () => `<div class="sl"><span class="m"><b>${esc(this.D.nama)}</b><small>${esc(this.D.email)}</small></span></div><p>${this.status()}</p><p class="nt">Yang ikut akun: autosave dan slot 1 sampai 5. Album foto dan pengaturan tetap di perangkat ini.</p>${btn('hapus', 'Hapus data akun', 'ghost')}`, foot: () => btn('keluar', 'Keluar akun', 'ghost') + '<span class="sp"></span>' + PRIV + btn('cek', 'Cek sekarang'), do: {
      cek: async () => { await this.samain(); await this.dorong(); if (!this.ada) return ui.close(); if (this.bentrok.size) return this.pilih(); ui.refresh(); ui.toast(this.kabar ? 'Belum nyambung ke akun. Coba lagi nanti.' : 'Simpanan udah sama di perangkat ini dan akun.', this.kabar ? 'bad' : 'good'); },
      keluar: async () => { await this.dorong(); if (!this.ada) return; const sisa = this.kotor().length, pergi = bersih => { this.kirim('keluar').catch(() => {}); this.lepas(); if (bersih) { for (const s of SLOTS) Save.tarik(s, null); this.D = { base: {} }; this.catat(); } ui.close(); this.segarMenu(); ui.toast('Udah keluar dari akun.'); };
        ui.dialog([['Akun Google', sisa ? 'Ada simpanan yang belum kekirim ke akun. Tetap keluar? Simpanannya masih ada di perangkat ini.' : 'Simpanan di perangkat ini mau ditinggal, atau dibersihin juga? Yang di akun tetap aman.']], null, [{ t: sisa ? 'Keluar' : 'Keluar, tinggalin', cls: 'red', f: () => pergi() }, ...(sisa ? [] : [{ t: 'Keluar dan bersihin', f: () => pergi(1) }]), { t: 'Batal' }]); },
      hapus: () => ui.sure('Hapus data akun', 'Semua simpanan online kamu dihapus dan nggak bisa dibalikin. Yang ada di perangkat ini tetap ada. Hapus?', 'Hapus', async () => { try { await this.kirim('hapus'); } catch (e) { return ui.toast(e.kode === 401 ? 'Sesinya habis. Masuk lagi dulu, baru hapus.' : 'Belum kehapus. Cek internet terus coba lagi.', 'bad'); } this.lepas(); this.D = { base: {} }; this.catat(); ui.close(); this.segarMenu(); ui.toast('Data akunmu udah dihapus.', 'good'); }) } });
  },
};
