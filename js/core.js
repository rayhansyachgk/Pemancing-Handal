// Keadaan permainan, simpanan, dan aturan ekonomi.
import { SEASONS, SEASON_DAYS, FI, RODS, WEAR, FEST, fishPrice, EQUIP, NI } from './data.js';
import { rng, clamp, esc, rp } from './util.js';
import { MAXLV, TAHAP, tahap } from './umur.js';
import { Audio } from './audio.js';

export const G = { S: null, mode: 'load', slot: null, set: null };
export const DEF_SET = { gfx: 'sedang', scale: 1, shadow: 1, grass: 1, refl: 1, view: 1, fps: 0, auto: 1, cap: 0, master: 80, music: 60, sfx: 80, amb: 70, voice: 90, sens: 50, ikut: 1, invY: 0, shake: 1, speed: 1, putar: 1 };
const LS = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } }, del(k) { try { localStorage.removeItem(k); } catch {} } };
export const SLOTS = ['auto', '1', '2', '3', '4', '5'];
const mem = {}; // cadangan kalau penyimpanan browser diblokir
let cloud = null; // simpanan akun (hanya ada di versi link claude.ai)
export const Save = {
  key: s => 'pemancing.save.' + s,
  read(s) { try { return JSON.parse(LS.get(this.key(s)) || mem[s] || 'null'); } catch { return null; } },
  write(s) { if (!G.S?.look) return false; const d = JSON.stringify({ ...G.S, saved: Date.now() }); mem[s] = d; const ok = LS.set(this.key(s), d); if (cloud) cloud.set(s, d); return ok || !!cloud; },
  put(s, obj) { const d = JSON.stringify(obj); mem[s] = d; LS.set(this.key(s), d); if (cloud) cloud.set(s, d); },
  del(s) { delete mem[s]; LS.del(this.key(s)); if (cloud) cloud.del(s); },
  mentah(s) { return LS.get(this.key(s)) || mem[s] || null; },
  tarik(s, d) { if (d) { mem[s] = d; LS.set(this.key(s), d); } else { delete mem[s]; LS.del(this.key(s)); } }, // isi dari akun, nggak dikirim balik
  sambung(c) { cloud = c; }, // akun Google di versi website, lihat akun.js
  any() { return SLOTS.some(s => this.read(s)); },
  latest() { return SLOTS.map(s => [s, this.read(s)]).filter(a => a[1]?.look).sort((a, b) => b[1].saved - a[1].saved)[0]; },
  settings() { try { return { ...DEF_SET, ...JSON.parse(LS.get('pemancing.set') || '{}') }; } catch { return { ...DEF_SET }; } }, hasSettings: () => !!LS.get('pemancing.set'), saveSettings() { LS.set('pemancing.set', JSON.stringify(G.set)); },
  // simpanan ikut akun: dipakai kalau game dibuka lewat link claude.ai
  async connect(onChange) { try { if (!window.claude?.use) return; const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); if (!db || !user) return; const id = await user.id(); if (!id) return; const col = db.collection('data/users/' + id); const busy = {}; const run = async s => { if (busy[s]?.on) return; busy[s].on = true; while (busy[s].next) { const f = busy[s].next; busy[s].next = null; try { await f(); } catch (e) { console.warn('simpan akun gagal', e?.message); } } busy[s].on = false; }; const q = (s, f) => { (busy[s] ||= {}).next = f; run(s); };
      const snap = await col.get(); for (const d of snap.docs) { const v = d.data(); if (!v?.data) continue; const s = d.id.replace('slot-', ''), loc = this.read(s); let rem; try { rem = JSON.parse(v.data); } catch { continue; } if (!loc || rem.saved > loc.saved) { mem[s] = v.data; LS.set(this.key(s), v.data); } }
      cloud = { set: (s, d) => q(s, () => col.doc('slot-' + s).set({ data: d, saved: Date.now() })), del: s => q(s, () => col.doc('slot-' + s).delete()) }; onChange?.(); } catch (e) { console.warn('simpanan akun tidak tersedia', e?.message); } },
};
export function newState(name, look) {
  return { v: 2, name, look: { ...look, top: look.top || 'kaos', bottom: 'pendek', hat: 'tidak', shoes: 'sandal' }, money: 500, xp: 0, lv: 1, day: 1, t: 7 * 60, pos: null, bait: { 'cacing.polos.tidak': 12, 'adonan.polos.tidak': 6 }, cur: 'cacing.polos.tidak', rods: { bambu: 0 }, rod: 'bambu', wear: { top: ['kaos'], bottom: ['pendek'], hat: ['tidak'], shoes: ['sandal'] }, fish: [], food: {}, veg: {}, seed: { lobak: 2 }, buff: null, en: 100, cars: ['sepeda'], car: 'sepeda', boats: [], boat: null, rent: null, house: 0, eq: {}, aqua: [], dex: {}, npc: {}, quests: [], qlog: {}, story: 0, prog: {}, cups: {}, tro: [], won: 0, ent: 0, garden: Array(18).fill(null), pet: null, fame: 0, fest: {}, acara: {}, job: null, kj: {}, resto: { x: 0, ord: [], stok: 0, sd: 0, baru: 1 }, museum: { cap: {}, had: [] }, cday: {}, stat: { cast: 0, sold: 0, lost: 0, cook: 0 }, played: 0 };
}
export const xpNeed = l => Math.round(150 * Math.pow(l, 1.4) / 10) * 10; // makin tinggi makin lama, puncaknya level 50
// hari di dunia: kalau lagi main bareng, semua orang pakai hari yang sama
export const hariIni = () => G.dunia?.hari ?? G.S.day;
export const season = (d = hariIni()) => Math.floor((d - 1) / SEASON_DAYS) % 5;
export const sday = (d = hariIni()) => (d - 1) % SEASON_DAYS + 1;
export const year = (d = hariIni()) => Math.floor((d - 1) / (SEASON_DAYS * 5)) + 1;
export const fest = (d = hariIni()) => FEST.find(f => f.s === season(d) && f.d === sday(d));
export const hour = () => G.S.t / 60;
export const isNight = (h = hour()) => h < 5.5 || h >= 18.5;
export const clock = (t = G.S.t) => String(Math.floor(t / 60) % 24).padStart(2, '0') + '.' + String(Math.floor(t % 60 / 10) * 10).padStart(2, '0');
// cuaca berubah tiap bagian hari: pagi, siang, sore, malam
export const CUACA = {
  cerah: { n: 'Cerah', cloud: .28, wind: 1, fl: .25 }, terik: { n: 'Terik', cloud: .1, wind: .55, terik: 1 }, berawan: { n: 'Berawan', cloud: .58, wind: 1.1, fl: .4 }, mendung: { n: 'Mendung', cloud: .93, wind: 1.4, gelap: .2, fl: .3 },
  gerimis: { n: 'Gerimis', rain: .3, cloud: .84, wind: 1.2, gelap: .06 }, hujan: { n: 'Hujan', rain: .9, cloud: .96, wind: 1.8, gelap: .24 }, badai: { n: 'Badai', rain: 1.5, cloud: 1, wind: 3, gelap: .6, badai: 1 },
  salju: { n: 'Salju', cloud: .72, wind: 1, fl: .7 }, lebat: { n: 'Salju lebat', cloud: .94, wind: 1.7, gelap: .12, fl: 1 }, beku: { n: 'Badai salju', cloud: 1, wind: 3, gelap: .42, fl: 1, badai: 1 },
};
const PELUANG = [
  { cerah: 50, berawan: 21, mendung: 11, gerimis: 11, hujan: 5, badai: 2 }, { berawan: 8, mendung: 19, gerimis: 27, hujan: 34, badai: 12 }, { terik: 66, cerah: 26, berawan: 8 }, { berawan: 22, mendung: 42, gerimis: 21, hujan: 10, badai: 5 }, { cerah: 14, berawan: 14, salju: 44, lebat: 20, beku: 8 },
], BAGIAN = ['pagi', 'siang', 'sore', 'malam'], URUT = Object.keys(CUACA);
export const bagian = (h = hour()) => { h %= 24; return h < 4.5 || h >= 18.5 ? 3 : h < 11 ? 0 : h < 15 ? 1 : 2; };
export const namaBagian = h => ['Pagi', 'Siang', 'Sore', 'Malam'][bagian(h)];
const CK = new Map(), cuacaHari = d => { if (CK.has(d)) return CK.get(d); if (CK.size > 40) CK.clear(); const T = PELUANG[season(d)], out = []; for (let i = 0; i < 4; i++) { const r = rng(d * 7919 + 13 + i * 101); if (i && r() < .42) { out.push(out[i - 1]); continue; } let k = r() * 100, id = 'cerah'; for (const q in T) { id = q; if ((k -= T[q]) < 0) break; } if (CUACA[id].badai && (d < 4 || i && out[i - 1] === id)) id = season(d) === 4 ? 'lebat' : 'hujan'; if (fest(d) && CUACA[id].rain > .5) id = 'mendung'; out.push(id); } CK.set(d, out); return out; };
const lengkap = (id, d) => ({ rain: 0, wind: 1, gelap: 0, badai: 0, ...CUACA[id], id, snow: season(d) === 4 ? 1 : 0 });
// tanpa isi: cuaca sekarang. Dengan hari: ringkasan cuaca paling berat di hari itu
export function weather(d) { const D = d ?? hariIni(), L = cuacaHari(D); if (d === undefined) { if (G.paksa?.cuaca) { const k = G.paksa.cuaca; return { ...lengkap(G.contest && CUACA[k].badai ? 'hujan' : k, D), snow: season() === 4 ? 1 : 0 }; } const h = hour(); let id = L[h < 4.5 ? 0 : bagian(h)]; if (G.contest && CUACA[id].badai) id = season() === 4 ? 'lebat' : 'hujan'; return lengkap(id, D); } return lengkap([...L].sort((a, b) => URUT.indexOf(b) - URUT.indexOf(a))[0], D); }
export const ramalan = d => { const L = cuacaHari(d), out = []; L.forEach((id, i) => { if (i && L[i - 1] === id) return; out.push(`${BAGIAN[i]} ${CUACA[id].n.toLowerCase()}`); }); return out.length > 1 ? out.join(', ') : 'seharian ' + CUACA[L[0]].n.toLowerCase(); };
export const cap = () => 12 + 8 * (G.S.eq.kulkas || 0);
export const maxEn = () => 100 + 20 * (G.S.eq.kasur || 0);
export function money(n, why) { if (G.gratis && n < 0) return; // versi tes: nggak pernah kepotong
  G.S.money = Math.max(0, G.S.money + n); G.ui?.hud(true); if (n > 0) Audio.fx('coin'); if (why) G.ui?.toast(`${n >= 0 ? '+' : '-'}${rp(Math.abs(n))} ${why}`, n >= 0 ? 'good' : ''); }
export function pay(n) { if (G.gratis) { Audio.fx('buy'); G.ui.hud(true); return true; } if (G.S.money < n) { Audio.fx('err'); G.ui.toast('Uangnya kurang. Butuh ' + rp(n) + '.', 'bad'); return false; } G.S.money -= n; Audio.fx('buy'); G.ui.hud(true); return true; }
export function xp(n) { const S = G.S; S.xp += Math.round(n * (1 + .05 * (S.eq.dekor || 0))); const t0 = tahap(S.lv); let up = 0; while (S.lv < MAXLV && S.xp >= xpNeed(S.lv)) { S.xp -= xpNeed(S.lv); S.lv++; up++; } if (S.lv >= MAXLV) S.xp = 0; if (up) { S.en = maxEn(); Audio.fx('level'); const t = tahap(S.lv), T = TAHAP[t]; if (t !== t0) { Audio.fx('rare'); G.ui.banner('Sekarang kamu ' + T.n, `Level ${S.lv}. ${T.t}`); } else G.ui.banner('Naik level ' + S.lv, S.lv >= MAXLV ? 'Level puncak.' : 'Energi penuh. Badanmu tambah tinggi sedikit.'); G.player?.grow(t !== t0); } G.ui.hud(true); }
export function energy(n) { G.S.en = clamp(G.S.en + n, 0, maxEn()); }
export const buff = id => { const b = G.S.buff; return b && b.until > G.S.day * 1440 + G.S.t && (b.id === id || b.id === 'juara'); };
export const hearts = id => { const f = G.S.npc[id]?.f || 0; return [3, 8, 15, 25, 40].filter(v => f >= v).length; };
export const AKRAB = ['Belum kenal', 'Kenalan', 'Teman', 'Teman dekat', 'Sahabat', 'Kayak keluarga'];
export function friend(id, n) { const o = G.S.npc[id] ||= { f: 0 }; const h = hearts(id); o.f += n * (fest()?.id === 'hanami' ? 2 : 1); const k = hearts(id); if (k > h) { Audio.fx('quest'); const N = NI[id] || G.sosial.info(id); G.ui.toast(`${N.n} sekarang ${AKRAB[k].toLowerCase()} (level ${k}).`, 'good'); G.sosial?.naik(id, k); if (N.shop && (k === 3 || k === 5)) G.ui.toast(`${N.n} kasih diskon ${k === 3 ? 10 : 20}% buat kamu.`, 'good'); if (id === 'nenek' && k >= 2 && !G.S.recipe) { G.S.recipe = 1; G.ui.toast('Dapat resep rahasia: Nabe hangat.', 'good'); } } }
export const disc = id => { const h = hearts(id); return h >= 5 ? .8 : h >= 3 ? .9 : 1; };
// harga pasar: tiap hari ada tiga ikan yang dicari
export function market(city, d = hariIni()) { const r = rng(d * 31 + (city ? 7 : 0)), ids = Object.keys(FI).filter(i => i !== 'sepatu' && FI[i].sea.includes(season(d)) && FI[i].r < 4 && (city || !FI[i].hab.every(h => h === 'lepas'))); const hot = {}; while (Object.keys(hot).length < 3) hot[r.pick(ids)] = 1.4 + r() * .6; return hot; }
export function sellPrice(f, city, d) { let p = fishPrice(f.id, f.w) * (city ? 1.25 : 1) * (market(city, d)[f.id] || 1); return Math.round(p * (f.q || 1) / 10) * 10; }
export const rodPow = id => RODS[id].pow * (1 + .12 * (G.S.rods[id] || 0));
export const ev = (type, data = {}) => G.story?.on(type, data);
export { esc };
