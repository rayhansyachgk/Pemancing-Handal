// Aturan main bareng yang dipakai bersama oleh game di browser dan server dunia.
import { FI, RODS, CARS, BOATS, TOPS, BOTTOMS, HATS, SHOES, VENUES, CTYPE } from './data.js';

export const MAKS = 250, VERSI = 1, KIRIM_MS = 200, HARI_MS = 20 * 60e3, DEKAT = 150, MAKS_LOMBA = 40, LAMA_LOMBA = 210e3, LAMA_DAFTAR = 45e3;
export const EKSPRESI = { wave: 'Dadah', cheer: 'Hore', clap: 'Tepuk tangan', bow: 'Hormat', tawa: 'Ketawa', kaget: 'Kaget', sad: 'Sedih', silang: 'Ngambek' };
export const GERAK_ID = ['idle', 'walk', 'swim', 'jump', 'crouch', 'show', 'pray', 'eat', 'sad', 'talk'];
export const MODE = { kaki: 0, mobil: 1, perahu: 2, dalam: 3 };
// pancing: 0 nggak mancing, 1 ancang-ancang, 2 lempar, 3 nunggu, 4 narik, 5 pamer ikan
export const TEMPAT_LOMBA = Object.keys(VENUES).filter(v => !VENUES[v].boat);

// jam dunia: semua orang lihat jam, musim, dan cuaca yang sama. Satu hari 20 menit, dari jam 6 pagi sampai jam 2 malam
const AWAL = Math.floor(Date.UTC(2026, 11, 28) / HARI_MS);
export const jamDunia = ms => { const h = Math.floor(ms / HARI_MS); return { hari: h - AWAL + 1, t: 360 + (ms - h * HARI_MS) / HARI_MS * 1200 }; };

// === gerak, 13 bita per orang ===
export const BITA = 13, SK = 32;
const i16 = v => Math.max(-32768, Math.min(32767, Math.round(v))), u8 = v => Math.max(0, Math.min(255, Math.round(v))), TAU = Math.PI * 2, sudut = a => Math.round((a % TAU + TAU) % TAU / TAU * 256) & 255;
export function tulisGerak(d, o, s) { d.setInt16(o, i16(s.x * SK)); d.setInt16(o + 2, i16(s.y * SK)); d.setInt16(o + 4, i16(s.z * SK)); d.setUint8(o + 6, sudut(s.ry)); d.setUint8(o + 7, u8(Math.abs(s.v) * 4)); d.setUint8(o + 8, s.anim); d.setUint8(o + 9, s.mode | s.pancing << 2 | (s.v < 0 ? 32 : 0)); d.setUint8(o + 10, s.mode === MODE.perahu ? sudut(s.aux) : u8(s.aux * 100 + 128)); d.setUint8(o + 11, u8(s.jauh * 4)); d.setUint8(o + 12, sudut(s.arah)); }
export function bacaGerak(d, o) { const m = d.getUint8(o + 9), mode = m & 3; return { x: d.getInt16(o) / SK, y: d.getInt16(o + 2) / SK, z: d.getInt16(o + 4) / SK, ry: d.getUint8(o + 6) / 256 * TAU, v: d.getUint8(o + 7) / 4 * (m & 32 ? -1 : 1), anim: d.getUint8(o + 8), mode, pancing: m >> 2 & 7, aux: mode === MODE.perahu ? d.getUint8(o + 10) / 256 * TAU : (d.getUint8(o + 10) - 128) / 100, jauh: d.getUint8(o + 11) / 4, arah: d.getUint8(o + 12) / 256 * TAU }; }

// === yang datang dari orang lain selalu dibersihin dulu ===
const HEX = /^#[0-9a-f]{6}$/i, RAMBUT = ['pendek', 'spiky', 'belah', 'cepak', 'ikal', 'ponytail', 'bob', 'panjang', 'twintail', 'bun', 'botak'], punya = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k), warna = (c, d) => typeof c === 'string' && HEX.test(c) ? c : d, dari = (o, k, d) => punya(o, k) ? k : d;
export const teks = (s, n) => [...String(s ?? '').normalize('NFC').replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cn}\p{Zl}\p{Zp}]/gu, ' ').replace(/\p{M}{3,}/gu, '').replace(/\s+/g, ' ').trim()].slice(0, n).join('').trim();
const KASAR = /\b(a+n+j+i+n+g+|anjg|anjir?ng|b+a+n+g+s+a+t+|k+o+n+t+o+l+|m+e+m+e+k+|n+g+e+n+t+o+t*|ngentod|j+e+m+b+u+t+|p+e+r+e+k+|lonte|pelacur|bajingan|fuck\w*|shit|bitch|nigg\w+)\b/giu;
export const sopan = s => s.replace(KASAR, m => m[0] + '*'.repeat(m.length - 1)).replace(/(https?:\/\/|www\.)\S+|\b[\w-]+\.(com|net|org|id|xyz|io|me|co|link|site|shop)\b\S*/giu, '[link]');
export const namaBersih = s => sopan(teks(s, 14)) || 'Pemancing';
export function lookBersih(l) { l = l && typeof l === 'object' ? l : {}; const g = l.g === 'f' ? 'f' : 'm', o = { g, skin: warna(l.skin, '#fdbda0'), hair: RAMBUT.includes(l.hair) ? l.hair : 'pendek', hc: warna(l.hc, '#1d1614'), top: dari(TOPS, l.top, 'kaos'), bottom: dari(BOTTOMS, l.bottom, 'pendek'), hat: dari(HATS, l.hat, 'tidak'), shoes: dari(SHOES, l.shoes, 'sandal') }; if (warna(l.topC, '')) o.topC = l.topC; if (warna(l.eye, '')) o.eye = l.eye; return o; }
export function profilBersih(p) { p = p && typeof p === 'object' ? p : {}; return { nama: namaBersih(p.nama), look: lookBersih(p.look), lv: Math.max(1, Math.min(50, p.lv | 0)), mobil: dari(CARS, p.mobil, ''), perahu: dari(BOATS, p.perahu, ''), joran: dari(RODS, p.joran, 'bambu') }; }
export const ikanBersih = (id, w) => { if (!punya(FI, id) || !(w > 0)) return null; const f = FI[id]; return { f: id, w: Math.min(+Number(w).toFixed(3), f.w1 ?? 1) }; };
export const kodeBersih = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12);
export const nilaiLomba = (s, t) => t === 'banyak' ? s.n : t === 'berat' ? s.max : t === 'total' ? s.total : s.jenis;
export const tempatBersih = v => TEMPAT_LOMBA.includes(v) ? v : 'kali', tipeBersih = t => punya(CTYPE, t) ? t : 'banyak';
