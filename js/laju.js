// Penjaga fps: jarak antar gambar dibikin rata, dan detail diturunin otomatis kalau HP keberatan.
import * as THREE from 'three';
import { clamp } from './util.js';
import { G, Save } from './core.js';

// pengurangan tiap tingkat, dipakai di atas pilihan kualitas pemain
export const TINGKAT = [
  { pr: 1, sh: 1 }, { pr: .88, sh: 1 }, { pr: .78, sh: 2, near: .75, refl: 0 }, // mulai sini cahaya dan teksturnya dihitung lebih pendek (js/ringan.js), jadi gambarnya bisa tetap tajam
  { pr: .92, sh: 2, near: .7, grass: .6, view: .85, refl: 0, ringan: 1 }, { pr: .84, sh: 2, near: .6, grass: .4, view: .72, refl: 0, ringan: 1 }, { pr: .74, near: .6, grass: .2, view: .62, refl: 0, mati: 1, ringan: 1 },
  { pr: .5, near: .5, grass: 0, view: .5, refl: 0, mati: 1, ringan: 1, hemat: 1 },
];
const TAJAM = [.5, .62, .76, .92]; // tingkat terakhir: ketajamannya naik sendiri selama fps-nya masih aman
const AKHIR = TINGKAT.length - 1, KUNCI = 7 * 864e5;
const jalan = () => (G.mode === 'play' || G.mode === 'menu') && !G.hold;
export class Laju {
  constructor(ubah, lambat, kartu) { this.ubah = ubah; this.kartu = kartu; if (G.set.laju && G.set.laju.g !== kartu) G.set.laju = undefined; // kartu grafisnya ganti: ukur dari awal
    this.awal = 0; this.batas = TAJAM.length - 1; this.berat = 0; this.ring = []; this.per = 16.7; this.last = 0; this.lastR = 0; this.raw = []; this.tw = 0; this.jeda = 4; this.buruk = this.bagus = 0; this.gagal = {}; const s = G.set.laju || {}; this.x = clamp(s.x | 0, 0, this.batas); this.mode = s.m === 30 ? 30 : 60; this.lv = clamp(s.l | 0, 0, AKHIR); this.k = Date.now() - (s.k || 0) < KUNCI ? s.k : 0; if (lambat) { this.mode = 30; this.lv = AKHIR; this.k = Date.now(); } }
  get q() { return G.set.auto ? this.lv === AKHIR ? { ...TINGKAT[AKHIR], pr: TAJAM[this.x] } : TINGKAT[this.lv] : { pr: 1, sh: 1 }; }
  get target() { const c = G.set.cap; return c === 1 ? 30 : c === 2 ? 60 : this.mode; }
  tunda(s = 4) { this.jeda = Math.max(this.jeda, s); this.raw.length = 0; this.tw = 0; }
  // balikin lama langkah dalam detik, atau 0 kalau gambar ini dilewat
  tik(t) {
    const d = t - this.last; this.last = t; if (d > 2 && d < 60) { this.ring.push(d); if (this.ring.length > 90) { const s = [...this.ring].sort((a, b) => a - b); const m = s[45]; if (s[72] - s[18] < m * .35) this.per = clamp(m, 4, 16.8); else this.per = clamp(Math.min(this.per, s[24]), 4, 16.8); this.ring.length = 0; } }
    const k = Math.max(1, Math.floor(1000 / this.target / this.per + .15)) /* jangan sampai di bawah target di layar 90 sampai 165 Hz */, iv = k * this.per; let r = t - this.lastR; if (r < iv - this.per * .4) return 0; this.lastR = t; if (r > 250) { if (r < 5000 && jalan() && ++this.berat >= 4) this.darurat(); else this.tunda(1); r = iv; } else this.berat = 0; this.catat(r, Math.max(iv, 1000 / this.target)); const n = Math.max(1, Math.round(r / this.per)); return Math.min(66, Math.abs(r - n * this.per) < this.per * .4 ? n * this.per : r) / 1000;
  }
  catat(r, iv) {
    if (!jalan()) return this.tunda(2); if (this.jeda > 0) { this.jeda -= r / 1000; return; } this.raw.push(r); if ((this.tw += r / 1000) < 2.5) return; const s = this.raw.sort((a, b) => a - b), med = s[s.length >> 1], tel = s.filter(v => v > iv * 1.45).length / s.length; this.raw = []; this.tw = 0; if (!G.set.auto) return;
    if (med > 90 && this.lv < AKHIR) return this.darurat(); if (G.set.auto && this.tahan > performance.now()) return; const buruk = med > iv * 1.3 || tel > .28, bagus = tel < .06; if (buruk) { this.bagus = 0; if (++this.buruk >= 2) { this.buruk = 0; this.gagal[this.mode + '-' + this.lv] = performance.now(); if (!this.lv) this.awal = med; if (this.lv === AKHIR && this.x) { this.batas = --this.x; } else if (this.lv >= AKHIR - 1 && this.awal && med > this.awal * .85) { this.awal = 0; this.lv = 0; this.mode = 30; this.tahan = performance.now() + 24e4; /* udah diturunin tapi fps tetap segitu: bukan salah gambarnya, jadi balikin bagus */ } else if (this.target === 60 && !G.set.cap && this.lv >= 3 && this.mode === 60) this.mode = 30; else if (this.lv < AKHIR) this.lv = Math.min(AKHIR, this.lv + (med > iv * 2 ? 2 : 1)); else return; this.simpan(); } } else { this.buruk = 0; this.bagus = bagus ? this.bagus + 1 : 0; if (this.lv === AKHIR && this.x < this.batas && this.bagus > 2) { this.bagus = 0; this.x++; return this.simpan(); } const g = this.gagal[this.mode + '-' + (this.lv - 1)]; if (this.bagus > 11 && this.lv > 0 && !(this.lv === AKHIR && this.k) && !(g && performance.now() - g < 24e4)) { this.bagus = 0; this.lv--; this.simpan(); } }
  }
  // berat banget (di bawah 11 fps): langsung ke mode ringan, nggak usah turun satu-satu
  darurat() { this.berat = 0; if (!G.set.auto || this.lv === AKHIR) return this.tunda(1); this.mode = 30; this.lv = AKHIR; this.k = Date.now(); this.simpan(); }
  simpan() { G.set.laju = { m: this.mode, l: this.lv, k: this.k, x: this.x, g: this.kartu }; Save.saveSettings(); this.ubah(); this.tunda(1.5); }
}
// bayangan versi hemat: 5 titik, bukan 17
export function bayanganHemat() { const C = THREE.ShaderChunk, s = C.shadowmap_pars_fragment, a = s.indexOf('float dx0 = - texelSize.x'), b = s.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'); if (a < 0 || b < a) return; C.shadowmap_pars_fragment = s.slice(0, a) + 'vec2 o1 = texelSize * vec2( .9, .35 ), o2 = texelSize * vec2( -.35, .9 );\nshadow = ( texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z ) + texture2DCompare( shadowMap, shadowCoord.xy + o1, shadowCoord.z ) + texture2DCompare( shadowMap, shadowCoord.xy - o1, shadowCoord.z ) + texture2DCompare( shadowMap, shadowCoord.xy + o2, shadowCoord.z ) + texture2DCompare( shadowMap, shadowCoord.xy - o2, shadowCoord.z ) ) * .2;\n' + s.slice(b); }
