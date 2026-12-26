// Tahap umur pemain. Badannya berubah bentuk sesuai level: anak, remaja, dewasa, lalu tua di level puncak.
import { clamp, lerp } from './util.js';
export const MAXLV = 50;
// h: tinggi dari awal sampai akhir tahap. bd: panjang kaki, badan, lengan, lebar bahu, dan besar kepala
export const TAHAP = [
  { n: 'Anak', lv: 1, cm: [126, 142], h: [.87, .93], w: [.97, .98], bd: { leg: .84, tor: .93, arm: .92, sho: [.96, .97], hd: 1.13, fx: 1.02, fy: .97 }, t: 'Badan mungil, kepala besar, pipi tembam.' },
  { n: 'Remaja', lv: 8, cm: [152, 166], h: [.97, 1.02], w: [.9, .94], bd: { leg: 1.08, tor: .99, arm: 1.05, sho: [1, .98], hd: 1 }, t: 'Kaki dan tangan memanjang, badan jadi ramping.' },
  { n: 'Dewasa', lv: 20, cm: [171, 180], h: [1.05, 1.09], w: [1.03, 1], bd: { leg: 1.27, tor: 1.08, arm: 1.2, sho: [1.2, 1.04], hd: .89, fx: .95, fy: 1.07 }, t: 'Tinggi, bahu lebar, dan badan tegap.' },
  { n: 'Tua', lv: MAXLV, cm: [168, 168], h: [1, 1], w: [1.16, 1.14], bd: { leg: 1.1, tor: 1.03, arm: 1.16, sho: [1.04, 1], hd: .95, fx: .98, fy: 1.03 }, t: 'Rambut memutih, muka berkeriput, dan badan agak bungkuk. Legenda.' },
];
export const tahap = lv => { let i = 0; TAHAP.forEach((t, k) => { if (lv >= t.lv) i = k; }); return i; };
const maju = lv => { const i = tahap(lv), a = TAHAP[i].lv, b = TAHAP[i + 1]?.lv ?? a + 1; return clamp((lv - a) / Math.max(1, b - 1 - a)); };
export const tinggi = (lv, g) => Math.round(lerp(...TAHAP[tahap(lv)].cm, maju(lv)) * (g === 'f' ? [1, .975, .94, .94][tahap(lv)] : 1));
export function tumbuh(look, lv = 1) {
  const i = tahap(lv), T = TAHAP[i], f = look.g === 'f' ? 1 : 0, o = { ...look, h: lerp(...T.h, maju(lv)), w: T.w[f], bd: { ...T.bd, sho: T.bd.sho[f] } };
  if (i === 0) o.kid = 1; if (i === 2 && !f) o.stub = 1; if (i === 3) { o.age = .9; o.hc = '#ece8e2'; if (!f) o.beard = 1; } return o;
}
