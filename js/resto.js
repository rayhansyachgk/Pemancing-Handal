// Restoran seafood Chef Umi: pesanan ikan, setor stok harian, pangkat pemasok, dan menu makan.
import { FISH, FI, fishPrice, RAR } from './data.js';
import { rng, rp, kg, esc, clamp } from './util.js';
import { G, season, sellPrice, money, xp, friend } from './core.js';
import { fishSVG } from './ui.js';
import { Audio } from './audio.js';
import { bodySetor, setorKebun } from './kebun.js';
import { SEAFOOD, baris, makan } from './menu.js';

export const PANGKAT = [['Pemasok baru', 0, 1.6], ['Pemasok langganan', 4, 1.8], ['Pemasok andalan', 12, 2], ['Mitra dapur', 25, 2.25], ['Legenda dapur', 45, 2.6]];
const LAUT = ['pantai', 'laut', 'lepas', 'kanal'], MENU = SEAFOOD.flatMap(k => k[1]);
// tiap hari satu menu diskon 30%
const promo = () => (G.S.day * 7 + 3) % MENU.length, harga = i => { const m = [...MENU[i]]; if (i === promo()) { m[1] = Math.round(m[1] * .7 / 10) * 10; m[3] = 'Menu hari ini, diskon 30%. ' + m[3]; } return m; };
export const pangkat = () => PANGKAT.filter(p => G.S.resto.x >= p[1]).length - 1;
export const seafood = id => id !== 'sepatu' && FI[id].hab.some(h => LAUT.includes(h));
function isi() {
  const S = G.S, R = S.resto, k = pangkat(); R.ord = R.ord.filter(o => o.due >= S.day && o.c < o.n); if (R.sd !== S.day) { R.sd = S.day; R.stok = 0; R.baru = 1; } if (!R.baru) return; R.baru = 0; const r = rng(S.day * 211 + 17), P = FISH.filter(f => seafood(f.id) && f.sea.includes(season()) && f.r <= [1, 1, 2, 3, 4][k] && (k > 1 || f.hab.some(h => h === 'pantai' || h === 'kanal')) && !R.ord.some(o => o.f === f.id)); while (R.ord.length < 3 && P.length) { const f = P.splice(Math.floor(r() * P.length), 1)[0], n = f.r > 2 ? 1 : f.r > 1 ? r.int(1, 2) : r.int(2, 4); R.ord.push({ f: f.id, n, c: 0, due: S.day + r.int(2, 4), u: Math.round(fishPrice(f.id, f.w0 + (f.w1 - f.w0) * .32) * 1.25 * n * PANGKAT[k][2] / 10) * 10 + 300, x: Math.round((26 + f.r * 26) * n * (1 + S.lv * .03)) }); }
}
export function pasangResto(P, btn) {
  P.s_resto = function (o) {
    const S = G.S, R = S.resto; isi(); o.tabs = [['pesan', 'Pesanan'], ['stok', 'Setor stok'], ['kebun', 'Hasil kebun'], ['makan', 'Makan']]; const ada = id => S.fish.filter(f => f.id === id).length;
    o.body = t => { const k = pangkat(), nx = PANGKAT[k + 1]; const kop = `<div class="ps"><b>${PANGKAT[k][0]}</b><span class="bar"><i style="width:${nx ? (R.x - PANGKAT[k][1]) / (nx[1] - PANGKAT[k][1]) * 100 : 100}%"></i></span><small>${nx ? `${nx[1] - R.x} pesanan lagi jadi ${nx[0].toLowerCase()}, bayarannya naik` : `Menu "Ikan ${esc(S.name)}" selalu habis duluan`}</small></div>`;
      if (t === 'pesan') return kop + (R.ord.map((q, i) => { const f = FI[q.f], a = ada(q.f); return `<div class="it">${fishSVG(f.id)}<span class="m"><b>${esc(f.n)} ${q.c}/${q.n}</b><small>${q.due === S.day ? 'Terakhir hari ini' : `Sampai ${q.due - S.day} hari lagi`}. Kamu punya ${a}</small><small class="up">${rp(q.u)} dan ${q.x} EXP</small></span>${btn('set:' + i, 'Setor', 'red', !a)}</div>`; }).join('') || '<p class="nt">Semua pesanan beres. Besok ada lagi.</p>') + '<p class="nt">Boleh dicicil. Bayaran keluar kalau jumlahnya lengkap.</p>';
      if (t === 'stok') { const L = S.fish.map((f, i) => [f, i]).filter(([f]) => seafood(f.id)); return `<p class="nt">Dapur nerima ${6 - R.stok} ikan laut lagi hari ini, 15% lebih mahal dari pasar kota.</p>` + (L.map(([f, i]) => `<div class="it">${fishSVG(f.id)}<span class="m"><b>${esc(FI[f.id].n)}</b><small>${kg(f.w)}</small></span><span class="pr">${rp(this.hrg(f))}</span>${btn('jual:' + i, 'Setor', 'red', R.stok >= 6)}</div>`).join('') || '<p class="nt">Belum ada ikan laut di tasmu.</p>'); }
      if (t === 'kebun') return bodySetor(btn);
      let i = 0; return '<h3 class="s">Menu hari ini</h3>' + baris(harga(promo()), 'eat:' + promo()) + SEAFOOD.map(([n, L]) => `<h3 class="s">${n}</h3>` + L.map(() => { const k = i++; return k === promo() ? '' : baris(harga(k), 'eat:' + k); }).join('')).join(''); };
    this.hrg = f => Math.round(sellPrice(f, 1) * 1.15 / 10) * 10;
    o.do = { kebun: setorKebun, set: i => { const q = R.ord[+i], a = S.fish.map((f, j) => [f, j]).filter(v => v[0].id === q.f).sort((x, y) => x[0].w - y[0].w)[0]; if (!a) return; S.fish.splice(a[1], 1); q.c++; Audio.fx('pick'); if (q.c >= q.n) { const k = pangkat(); R.x++; R.ord.splice(+i, 1); money(q.u, 'dari Chef Umi'); xp(q.x); friend('umi', 3); S.fame += 1; if (pangkat() > k) { Audio.fx('rare'); G.ui.banner(PANGKAT[pangkat()][0], 'Bayaran pesananmu naik.'); } } G.ui.hud(); G.ui.refresh(); }, jual: i => { const f = S.fish.splice(+i, 1)[0]; if (!f) return; R.stok++; S.stat.sold++; money(this.hrg(f)); xp(3 + FI[f.id].r * 3); G.ui.hud(); G.ui.refresh(); }, eat: i => { if (makan(harga(+i))) this.refresh(); } };
  };
}
export function hariResto(out) { const S = G.S, k = pangkat(); S.resto.baru = 1; if ((S.day - 1) % 7 === 0 && k >= 3) { const u = k * 3000; S.money += u; out.push(`Bagi hasil restoran ${rp(u)}`); } }
