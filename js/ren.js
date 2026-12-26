// Ren, saingan yang ikut tumbuh: latihan tiap hari, punya rekor sendiri, dan bisa ditantang duel.
import { FI, HAB, VENUES, CTYPE } from './data.js';
import { clamp, esc, rp, kg, rng } from './util.js';
import { G, season, hour, weather, money, pay, xp, friend, hearts } from './core.js';
import { pickFish } from './fishing.js';
import { fishSVG } from './ui.js';
import { Audio } from './audio.js';

const JORAN = [[1, 'kampung'], [7, 'sakura'], [12, 'take'], [18, 'raijin'], [26, 'umi'], [34, 'hanabi']], AIR = ['kali', 'danau', 'pantai', 'kanal', 'gunung', 'hulu', 'laut', 'lepas'], pilih = a => a[Math.floor(Math.random() * a.length)];
export class Ren {
  get D() { const S = G.S; return S.ren ||= { lv: Math.max(3, S.lv + 2), m: 0, k: 0, rek: {}, d: S.day, db: '' }; }
  get joran() { return JORAN.filter(j => this.D.lv >= j[0]).pop()[1]; }
  // kekuatan di lomba: makin di atas levelmu makin susah dikalahin
  kuat() { return clamp(1.1 + (this.D.lv - G.S.lv) * .022, 1, 1.42); }
  // pagi baru: Ren latihan dan kadang mecahin rekor
  harian() {
    const D = this.D, S = G.S; if (D.d === S.day) return; const n = Math.min(4, S.day - D.d); D.d = S.day; D.kab = ''; for (let i = 0; i < n; i++) { const tuju = S.lv + 2 + (D.panas ? 2 : 0); D.lv = +(D.lv + clamp((tuju - D.lv) * .22, .1, 1.1)).toFixed(2); if (Math.random() < .55) { const A = AIR.slice(0, clamp(2 + Math.floor(D.lv / 4), 2, 8)), h = pilih(A), f = pickFish(h, pilih(['cacing', 'udang', 'lure', 'adonan']) + '.amis.tidak', { luck: D.lv * .012, maxPow: 2 + D.lv * D.lv * .22, night: Math.random() < .4 }); if (f && f.id !== 'sepatu' && !(D.rek[h]?.w >= f.w)) { D.rek[h] = f; const my = S.rek?.[h]; D.kab = `Ren ngangkat ${FI[f.id].n} ${kg(f.w)} di ${HAB[h].toLowerCase()}${my && f.w > my.w ? ', ngelewatin rekormu' : ''}.`; if (my && f.w > my.w) setTimeout(() => G.S === S && G.ui.toast(D.kab), 6000); } } } D.panas = 0;
  }
  catat(f, hab) { const S = G.S; S.rek ||= {}; if (!hab || FI[f.id].harta || f.id === 'sepatu') return false; const r = S.rek[hab]; if (r && r.w >= f.w) return false; const D = this.D, q = D.rek[hab]; S.rek[hab] = { id: f.id, w: f.w, d: S.day }; if (q && f.w > q.w && !(r && r.w > q.w)) setTimeout(() => G.ui.toast(`Kamu ngelewatin rekor Ren di ${HAB[hab].toLowerCase()}!`, 'good'), 2600); return true; }
  hasilLomba(b, c) { const i = b.findIndex(x => x.me), j = b.findIndex(x => x.name === 'Ren'); if (j < 0) return; const D = this.D, menang = i < j; if (menang) { D.m++; D.panas = 1; } else D.k++; D.akhir = menang ? 1 : -1; if (c.duel) friend('ren', 2); }
  kata() {
    const D = this.D, S = G.S, sel = Math.round(D.lv) - S.lv; if (Math.random() < .25) return null; if (D.akhir) { const a = D.akhir; D.akhir = 0; return a > 0 ? pilih(['Kemarin lu menang tipis doang. Gue lagi latihan tiap pagi.', 'Oke, gue akui, lu makin jago. Tapi besok beda cerita.']) : pilih(['Gimana rasanya kalah? Latihan lagi sana.', 'Skor terakhir masih punya gue. Ingat itu.']); } if (D.kab && Math.random() < .5) return D.kab.replace(/^Ren ngangkat/, 'Gue baru ngangkat'); return sel > 3 ? 'Gue udah jauh di depan lu. Kejar kalau bisa.' : sel >= 0 ? 'Kita beda tipis sekarang. Jangan lengah.' : pilih(['Lu udah lewatin gue? Tunggu aja, gue nggak bakal diem.', 'Gue ganti joran, ganti umpan, ganti semuanya. Siap-siap.']);
  }
  tantang() {
    const S = G.S, D = this.D, h = hour(), N = 'Ren'; if (S.story < 6) return G.ui.dialog([[N, 'Duel? Naik podium lomba kampung dulu, baru ngomong sama gue.']]); if (D.db === S.day) return G.ui.dialog([[N, 'Sehari sekali cukup. Tangan gue pegal.']]); if (h < 6 || h > 22) return G.ui.dialog([[N, 'Jam segini? Besok aja.']]); if (weather().badai) return G.ui.dialog([[N, 'Badai begini? Gue berani, tapi nggak bodoh.']]);
    const r = rng(S.day * 71 + 5), v = r.pick(Object.keys(VENUES).filter(k => VENUES[k].lv <= S.lv + 1 && !VENUES[k].boat)), ty = r.pick(Object.keys(CTYPE)), t = Math.max(500, Math.round(S.lv * S.lv * 45 / 500) * 500), c = { id: 'duel' + S.day, duel: 1, venue: v, type: ty, night: h > 18.5 ? 1 : 0, n: 'Duel lawan Ren', fee: t, prize: [t * 2, 0, 0], skill: .5 + D.lv * .05, min: 1, xp: 90 + S.lv * 16, d: CTYPE[ty].d };
    G.ui.dialog([[N, D.m + D.k ? `Skor kita ${D.m} buat lu, ${D.k} buat gue.` : 'Akhirnya berani juga.'], [N, `${VENUES[v].n}, ${CTYPE[ty].n.toLowerCase()}. Taruhannya ${rp(t)}. Gimana?`]], null, [{ t: `Gas, ${rp(t)}`, cls: 'red', f: () => { if (!pay(t)) return; D.db = S.day; G.trans(() => G.life.begin(c)); } }, { t: 'Lain kali', f: () => {} }]);
  }
  // tab rekor di mading
  mading() {
    const D = this.D, S = G.S; S.rek ||= {}; for (const k in S.dex) { const h = FI[k]?.hab[0]; if (h && k !== 'sepatu' && FI[k].hab.length === 1 && !(S.rek[h]?.w >= S.dex[k].max)) S.rek[h] = { id: k, w: S.dex[k].max, d: S.dex[k].day }; } const F = G.foto?.rekorL() || {}, row = (n, r, me) => r ? `<div class="rk ${me ? 'me' : ''}">${me && F[r.id + r.w] ? `<img alt="Foto ${esc(FI[r.id].n)}" src="${F[r.id + r.w]}">` : fishSVG(r.id)}<b>${esc(n)}</b><small>${esc(FI[r.id].n)}, ${kg(r.w)}</small></div>` : `<div class="rk un"><b>${esc(n)}</b><small>Belum ada rekor</small></div>`;
    return `<p class="nt">Ren sekarang level ${Math.round(D.lv)}. Skor kalian di lomba dan duel ${D.m} lawan ${D.k}.${D.kab ? ' ' + esc(D.kab) : ''}</p>` + AIR.map(h => { const a = S.rek[h], b = D.rek[h]; return a || b ? `<h3 class="s">${HAB[h]}${a && b ? `<span class="tag2" style="background:${a.w >= b.w ? '#23803f' : '#b8321e'};margin-left:8px">${a.w >= b.w ? 'Kamu unggul' : 'Ren unggul'}</span>` : ''}</h3><div class="rkk">${row(S.name, a, 1)}${row('Ren', b)}</div>` : ''; }).join('');
  }
}
