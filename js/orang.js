// Merakit karakter dari bagian yang dipahat di Blender: kepala, rambut, baju, celana, tangan, sepatu.
import * as THREE from 'three';
import { clamp, lerp, smooth } from './util.js';
import { PERAN, LETAK, ISI } from './orang-data.js';

let buf = null; const parts = new Map();
const mentah = () => { if (!buf) { const s = atob(ISI), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); buf = a.buffer; } return buf; };
// satu bagian: titik, arah, terang, campuran, peran warna, bahan, tanda tulang, bobot, segitiga
export function bagian(nama, hi) {
  const k = nama + hi; let q = parts.get(k); if (q) return q; const b = mentah(), o = LETAK[nama][hi ? 0 : 1], [n, t] = new Uint32Array(b, o, 2); let c = o + 8; const pi = new Int16Array(b, c, n * 3), p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = pi[i] / 20000; c += n * 6; c += (n * 6) % 4; const ni = new Int8Array(b, c, n * 3), nn = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) nn[i] = ni[i] / 127; c += n * 3;
  const u = () => { const a = new Uint8Array(b, c, n); c += n; return a; }; q = { n, p, nn, sh: u(), mx: u(), r: u(), m: u(), g: u(), w: u() }; c += (n * 9) % 2; q.ix = new Uint16Array(b, c, t * 3); parts.set(k, q); return q;
}
export const adaBagian = n => !!LETAK[n];
const col = c => new THREE.Color(c), camp = (a, b, t) => col(a).lerp(col(b), t), gelap = (c, k) => col(c).multiplyScalar(k);
const _h = {};
const geser = (c, h) => { const k = col(c); k.getHSL(_h); return new THREE.Color().setHSL((_h.h + h) % 1, Math.min(.75, _h.s), clamp(_h.l, .3, .5)); };
// dua warna untuk tiap peran; tiap titik nyimpen campuran di antaranya
export function palet(L, top, bot, shoe) {
  const sk = L.skin, f = L.g === 'f', hc = L.hc || '#2a1c16', terang = ['#d8d6d2', '#e2e2e0', '#c8c4be', '#a8acb4', '#e8c36a', '#ff5a9a', '#ece8e2'].includes(hc), sc = shoe.c, putih = sc === '#f2f3f5', P = {
    kulit: [sk, camp(sk, '#ee4632', .8)], bibir: [sk, f ? camp(sk, '#c4283c', .85) : camp(sk, '#8e2e22', .62)], rongga: ['#4a0f14', '#4a0f14'], gigi: ['#fffaf0', '#fffaf0'], lidah: ['#e0606a', '#e0606a'],
    rambut: [hc, hc], alis: [gelap(hc, terang ? .72 : .62), hc], baju: [top.c, top.c2 || top.c], celana: [bot.c, camp(bot.c, '#ffffff', .3)], karet: [putih ? '#dfe5ea' : '#fbf7ee', putih ? '#7aa0b8' : sc], sepatu: [sc, putih ? '#cfd8de' : shoe.open || shoe.tall ? sc : geser(sc, .47)],
    bingkai: ['#1c1a20', '#1c1a20'], sklera: ['#fbf8f3', L.eye || '#6b3a1c'], pupil: ['#0b0706', '#0b0706'], kilau: ['#ffffff', '#ffffff'], aksen: ['#c8321e', '#c8321e'], celemek: [L.apron || '#e8e2d0', L.apron || '#e8e2d0'], putih: ['#f4f6f8', '#f4f6f8'], logam: ['#c8ced6', '#c8ced6'], emas: ['#e8b93a', '#e8b93a'], gelap: ['#22242c', '#22242c'], lidahsepatu: [putih ? '#e8edf0' : camp(sc, '#ffd24a', .7), '#ffffff'], topi: ['#ffffff', '#ffffff'] };
  return PERAN.map(k => (P[k] || P.putih).map(col)); // peran ikan dan alat pancing diwarnai di models.js
}
// tambahin satu bagian ke pembangun g. ubah(p, tanda) menggeser titik, bobot(x, y, z, tanda, w) balikin tulang
export function pasang(g, nama, hi, pal, ubah, bobot, warna) {
  const q = bagian(nama, hi), off = g.p.length / 3, muka = nama.startsWith('kepala_') || nama === 'lain_janggut', F = g.muka ||= [], v = [0, 0, 0], c = new THREE.Color();
  for (let i = 0; i < q.n; i++) {
    const j = i * 3, x = v[0] = q.p[j], y = v[1] = q.p[j + 1], z = v[2] = q.p[j + 2], t = q.g[i], pr = pal[q.r[i]], s = q.sh[i] / 127; ubah(v, t, x, y, z); g.p.push(v[0], v[1], v[2]); g.n.push(q.nn[j], q.nn[j + 1], q.nn[j + 2]);
    c.copy(pr[0]).lerp(pr[1], q.mx[i] / 255); if (warna) warna(c, x, y, z, q.r[i]); g.c.push(c.r * s, c.g * s, c.b * s); g.t.push(q.m[i]); if (muka) { const k = PERAN[q.r[i]]; F[off + i] = t === 7 ? 2 : t === 5 ? 3 : t === 6 ? 5 : k === 'sklera' || k === 'pupil' ? 4 : k === 'kilau' ? 0 : 1; } const w = bobot(x, y, z, t, q.w[i] / 255); g.si.push(w[0], w[2] || 0, w[4] || 0, w[6] || 0); g.sw.push(w[1], w[3] || 0, w[5] || 0, w[7] || 0);
  }
  for (let i = 0; i < q.ix.length; i++) g.i.push(q.ix[i] + off);
}
