// Suara warga: rekaman Gemini berbahasa Jepang dari folder suara/, tulisannya tetap Indonesia (terjemahannya di alat/suara/jepang.json).
// Kalau rekamannya gagal kemuat, gamenya ngucapin sendiri pakai bahasa bikinan (Kawago) lewat rakit().
// Tiap kata Indonesia selalu jadi kata Kawago yang sama, dan nama orang tetap kedengeran namanya.
import { clamp, lerp, hashStr, rng } from './util.js';
import { NPC, NI } from './data.js';
import { G } from './core.js';
import { Audio } from './audio.js';
import { rasaTeks } from './muka.js';
import { tahap } from './umur.js';
import { KLIP, RASA_KLIP, SIDIK } from './suara-data.js';

// === KAMUS === kata yang sering dipakai punya bentuk sendiri, sisanya dibentuk dari bunyi kata aslinya
const KAMUS = { ikan: 'niko', mancing: 'tsuro', pancing: 'tsuro', pemancing: 'tsuroka', kail: 'toki', joran: 'sao', umpan: 'papu', air: 'sua', kali: 'kawa', sungai: 'kawa', laut: 'maro', danau: 'mizu', hujan: 'ameru', perahu: 'fune', kapal: 'funaro', kampung: 'sato', kota: 'minago', rumah: 'yuka', kakek: 'joji', nenek: 'baba', ibu: 'mamo', bapak: 'topa', anak: 'kobi', nak: 'kobi', kak: 'nisa', makan: 'tabe', masak: 'nabe', uang: 'zeni', duit: 'zeni', juara: 'kachiru', lomba: 'kisoi', menang: 'kachi', kalah: 'make', pagi: 'asari', siang: 'hiru', sore: 'yuko', malam: 'yoru', halo: 'oyu', hai: 'oyu', permisi: 'sumari', makasih: 'arika', terima: 'ari', kasih: 'ka', maaf: 'gomena', tolong: 'tanomi', ayo: 'saiko', yuk: 'saiko', iya: 'nai', ya: 'ne', nggak: 'ma', tidak: 'ma', bukan: 'mane', jangan: 'mada', aku: 'wato', gue: 'ore', gua: 'ore', kamu: 'nata', lu: 'ome', kita: 'wami', dia: 'kano', mereka: 'kanora', ini: 'ko', itu: 'so', di: 'ni', ke: 'e', dari: 'kara', dan: 'to', sama: 'tomo', buat: 'tame', yang: 'no', besar: 'ogi', gede: 'ogi', kecil: 'chibi', bagus: 'yoshi', enak: 'umai', segar: 'nama', hari: 'hi', besok: 'asu', apa: 'nani', siapa: 'dare', mana: 'doko', kenapa: 'naze', satu: 'hito', dua: 'futa', tiga: 'mitsu', dunia: 'sekaru', pulang: 'kaeri', pergi: 'iku', lihat: 'miru', dapat: 'tore', dapet: 'tore', tunggu: 'mate', awas: 'abuna' };
const SUKU = ['ka', 'ko', 'ki', 'ta', 'to', 'mi', 'ma', 'mo', 'na', 'ni', 'no', 'ra', 'ri', 'ro', 'ru', 'sa', 'shi', 'so', 'ha', 'hi', 'ya', 'yo', 'yu', 'wa', 'pa', 'po', 'ba', 'bi', 'do', 'ga', 'go', 'zu', 'chi', 'tsu', 'ne', 're', 'e', 'a', 'o', 'nya'];
let nama = null; const punyaNama = () => nama ||= new Set([...NPC.flatMap(n => n.n.toLowerCase().split(' ')), 'doni', 'jarwo', 'haruto', 'sakura', 'kawasemi', 'minato', 'mizuumi', 'sagara', 'samudra']);
const dasar = w => { let a = w; if (a.length > 5) a = a.replace(/(nya|kan|lah|kah)$/, ''); if (a.length > 6) a = a.replace(/^(meng|mem|men|ber|ter|di|pe|se)/, ''); return a; };
export function kawago(w) { w = w.toLowerCase().replace(/[^a-z]/g, ''); if (!w) return ''; if (/^((h[aeiou])+h?|w[ao]+h|a+h|o+h?|e+h|hm+ph?|hoa+m|aduh|waduh|pf+t|woi|hore)$/.test(w) || punyaNama().has(w) || G.S?.name?.toLowerCase().split(/\s+/).includes(w)) return w; const k = dasar(w); if (KAMUS[w] || KAMUS[k]) return KAMUS[w] || KAMUS[k]; const h = hashStr(k), n = clamp(Math.round(k.length / 2.7), 1, 4); let o = ''; for (let i = 0; i < n; i++) o += SUKU[(h >>> (i * 5)) % SUKU.length]; return h % 7 === 0 ? o + 'n' : o; }

// === BUNYI === formant pria dewasa, nanti dikali panjang tenggorokan tiap orang
const VOK = { a: [780, 1260, 2600], i: [290, 2250, 3000], u: [340, 960, 2350], e: [470, 1900, 2600], o: [490, 880, 2500] };
const SENGAU = { m: [260, 1050, 2200], n: [270, 1550, 2550], ng: [280, 1900, 2500], ny: [270, 2050, 2800] }, LUNCUR = { r: [410, 1350, 1750], l: [370, 1150, 2650], w: [310, 720, 2250], y: [290, 2150, 2950] };
const LETUP = { p: [900, 0], t: [3700, 0], k: [1900, 0], b: [750, 1], d: [3200, 1], g: [1700, 1], c: [3400, 0], j: [3000, 1] }, DESIS = { s: [5600, .5], sh: [3300, .55], z: [5200, .32], f: [4200, .2], ts: [5200, .5], ch: [3500, .5] };
function pecah(w) { const o = []; for (let i = 0; i < w.length; i++) { const d = w.slice(i, i + 2); if (['ng', 'ny', 'sh', 'ch', 'ts'].includes(d)) { o.push(d); i++; } else if (/[aeiou]/.test(w[i]) && o.at(-1) === w[i]) o.push(w[i]); else o.push({ v: 'f', q: 'k', x: 's' }[w[i]] || w[i]); } return o; }

// === WATAK SUARA === f0 nada dasar, tr panjang tenggorokan (makin besar makin kecil suaranya), br napas, jit serak, laju, ayun naik turunnya nada
const KHAS = { aki: { f0: 104, jit: .03, laju: .94, ayun: 1.2 }, kapten: { f0: 84, tr: .93, jit: .035, laju: .86 }, ren: { f0: 138, tr: 1.04, laju: 1.1, br: .05, ayun: .85 }, nenek: { f0: 188, laju: .8, jit: .02 }, umi: { f0: 178, laju: 1.12, ayun: 1.3, jit: .015 }, ibu: { f0: 206, laju: .93, br: .14 }, nat: { f0: 214, laju: 1.04 }, doni: { f0: 296, laju: 1.14, ayun: 1.35 }, kenji: { f0: 96, tr: .97, laju: .85 }, tani: { f0: 100, laju: .88 }, begal: { f0: 112, tr: .98, jit: .03, ayun: 1.3 } };
export function watak(id, L = {}) {
  const r = rng(hashStr(String(id)) & 0xffff), f = L.g === 'f', age = L.age || 0; let V = L.kid ? { f0: (f ? 292 : 268) + r() * 36, tr: 1.27, laju: 1.12, ayun: 1.3, br: .1, jit: .006 } : f ? { f0: 192 + r() * 44, tr: 1.13 + r() * .07, laju: .95 + r() * .16, ayun: 1.05 + r() * .25, br: .08 + r() * .1, jit: .006 } : { f0: 102 + r() * 40, tr: .96 + r() * .09, laju: .93 + r() * .16, ayun: .9 + r() * .3, br: .04 + r() * .06, jit: .008 };
  if (age > .7) V = { ...V, f0: V.f0 * (f ? .9 : 1.08), laju: V.laju * .84, jit: .022, br: V.br + .08, gemetar: .035 }; return { ...V, ...KHAS[id] };
}
const RASA = { ketawa: { n: 1.14, l: 1.08, a: 1.4, k: 1.05 }, sumringah: { n: 1.1, l: 1.06, a: 1.3, k: 1.1 }, kagum: { n: 1.17, l: .98, a: 1.6, k: 1.05 }, kaget: { n: 1.28, l: 1.15, a: 1.7, k: 1.15 }, marah: { n: 1.12, l: 1.14, a: 1.25, k: 1.3, tegang: 1 }, teriak: { n: 1.3, l: 1.12, a: 1.3, k: 1.45, tegang: 1 }, sedih: { n: .9, l: .78, a: .65, k: .8, napas: .16 }, capek: { n: .9, l: .76, a: .7, k: .78, napas: .14 }, ragu: { n: 1.04, l: .93, a: 1.15, k: .95 }, senyum: { n: 1.02, l: 1, a: 1, k: 1 } };

const SR = 22050, FR = 110; // 5 milidetik per bingkai
export function rakit(teks, V, rasa = 'senyum', acak = 1) {
  const E = RASA[rasa] || RASA.senyum, r = rng((hashStr(teks) & 0xffff) + acak), F = []; let last = VOK.a, kata = 0;
  const dor = (n, o) => { for (let i = 0; i < n; i++) F.push({ f: o.f || last, v: o.v || 0, h: o.h || 0, s: o.s || 0, q: o.q || 3000, p: o.p ? o.p(i / n) : 1 }); };
  const fr = s => Math.max(1, Math.round(s * 200 / (V.laju * E.l)));
  for (const kal of teks.replace(/\.\.\./g, ',').match(/[^.!?,;:]+[.!?,;:]*/g) || []) {
    const W = kal.split(/\s+/).map(kawago).filter(Boolean); if (!W.length) continue; if ((kata += W.length) > 34) break; const tanya = kal.includes('?'), seru = kal.includes('!'), P = W.map(pecah), tot = P.reduce((a, p) => a + p.filter(c => VOK[c]).length, 0) || 1; let k = 0;
    P.forEach((p, wi) => { const tekan = 1 + (.05 + r() * .09) * V.ayun * E.a, akhir = wi === P.length - 1;
      p.forEach((c, ci) => { const u = k / tot, turun = lerp(1 + .1 * V.ayun * E.a, 1 - .13 * V.ayun * E.a, u), hd = p.slice(ci + 1).find(x => VOK[x]), T = hd ? VOK[hd] : last;
        if (VOK[c]) { const ujung = akhir && !p.slice(ci + 1).some(x => VOK[x]), a = turun * (k % 2 ? 1 : tekan) * (seru ? 1.08 : 1), b = ujung ? tanya ? 1.38 : seru ? .92 : .84 : .985; last = VOK[c]; dor(fr((ujung ? .17 : .088) + r() * .022), { f: last, v: (seru ? 1.1 : 1) * (ujung ? .92 : 1), p: t => a * lerp(1, b, tanya && ujung ? t * t : t) }); k++; }
        else if (SENGAU[c]) dor(fr(.056), { f: SENGAU[c], v: .42, p: () => turun }); else if (LUNCUR[c]) dor(fr(c === 'r' ? .034 : .046), { f: LUNCUR[c], v: c === 'r' ? .5 : .68, p: () => turun });
        else if (DESIS[c]) { if (c === 'ts' || c === 'ch') dor(fr(.028), { f: T }); dor(fr(c === 's' || c === 'sh' ? .08 : .052), { f: T, s: DESIS[c][1], q: DESIS[c][0], v: c === 'z' ? .3 : 0, p: () => turun }); }
        else if (LETUP[c]) { const [q, vo] = LETUP[c]; dor(fr(vo ? .034 : .046), { f: [220, T[1], T[2]], v: vo * .14, p: () => turun }); dor(2, { f: T, s: .55, q, v: vo * .4 }); if (!vo) dor(fr(.014), { f: T, h: .3 }); }
        else if (c === 'h') dor(fr(.05), { f: T, h: .5, v: .12, p: () => turun });
      }); if (!akhir && r() < .22) dor(fr(.018), { v: .12, p: () => 1 }); });
    dor(fr(/[.!?]/.test(kal.slice(-1)) ? .2 : .11), {});
  }
  // === SINTESIS === getaran pita suara lewat lima rongga gema
  const n = F.length * FR, d = new Float32Array(n), Y = new Float64Array(12), A = new Float64Array(18); if (!n) return d;
  let ph = 0, av = 0, ah = 0, as = 0, f1 = last[0], f2 = last[1], f3 = last[2], sq = 3000, f0 = V.f0, sp = 0, jt = 1, x1 = 0, dc = 0, yo = 0; const oq = E.tegang ? .5 : .62, br = V.br + (E.napas || 0), th = Math.PI * 2 / SR;
  const res = (i, f, b) => { const c = -Math.exp(-2 * Math.PI * b / SR), e = 2 * Math.exp(-Math.PI * b / SR) * Math.cos(th * Math.min(f, SR * .47)); A[i * 3 + 1] = e; A[i * 3 + 2] = c; A[i * 3] = 1 - e - c; };
  for (let i = 0; i < F.length; i++) {
    const q = F[i], g = q.v < av ? .45 : .36; const v0 = av, h0 = ah, s0 = as; av += (q.v - av) * g; ah += (q.h - ah) * .5; as += (q.s - as) * .55; f1 += (q.f[0] - f1) * .3; f2 += (q.f[1] - f2) * .27; f3 += (q.f[2] - f3) * .27; if (q.s) sq = q.q; f0 += (V.f0 * E.n * q.p * (1 + (V.gemetar || 0) * Math.sin(i * .16)) - f0) * .3;
    const t = V.tr; res(0, f1 * t, 70 + 40 * br * 5); res(1, f2 * t, 95); res(2, f3 * t, 140); res(3, 3450 * t, 240); res(4, 4300 * Math.min(t, 1.15), 320); res(5, sq * lerp(1, t, .4), 900);
    for (let j = 0; j < FR; j++) {
      const m = j / FR, a = v0 + (av - v0) * m, h = h0 + (ah - h0) * m, s = s0 + (as - s0) * m, w = Math.random() * 2 - 1; ph += f0 * jt / SR; if (ph >= 1) { ph -= 1; jt = 1 + (Math.random() - .5) * 2 * V.jit; }
      const x = ph / oq; let e = x < 1 ? (2 * x - 3 * x * x) * a * 1.6 : 0; e += w * (h * .32 + a * br * (x < 1 ? .5 : .15)); sp += (e - sp) * .72; let y = sp;
      for (let k = 0; k < 5; k++) { const z = A[k * 3] * y + A[k * 3 + 1] * Y[k * 2] + A[k * 3 + 2] * Y[k * 2 + 1]; Y[k * 2 + 1] = Y[k * 2]; Y[k * 2] = z; y = z; }
      const z = A[15] * w * s * 1.6 + A[16] * Y[10] + A[17] * Y[11]; Y[11] = Y[10]; Y[10] = z; y += z * .5; yo = y - dc + .994 * yo; dc = y; d[i * FR + j] = yo;
    }
  }
  let rms = 0; for (let i = 0; i < n; i++) rms += d[i] * d[i]; const kr = .13 * E.k / Math.sqrt(rms / n + 1e-9); for (let i = 0; i < n; i++) { const v = d[i] * kr; d[i] = v / (1 + Math.abs(v) * .6); } return d;
}

// === REKAMAN === satu berkas per suara, isinya mp3 pendek yang disambung. KLIP nyatet letak byte tiap potongan
const isi = new Map(); // nama suara -> { q: janji, d: byte yang sudah kemuat, x: gagal }
function muat(v) { let m = isi.get(v); if (m && !(m.x && performance.now() > m.x)) return m; m = { d: null, x: 0 }; m.q = fetch(`suara/${v}.mp3?${SIDIK}`) /* sidiknya ganti tiap rekaman baru, biar browser nggak makai simpanan lama yang letak potongannya beda */.then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(d => m.d = d).catch(e => { console.warn('rekaman', v, e); m.x = performance.now() + 60000; return null; }); isi.set(v, m); return m; }
const PRIA = ['jiro', 'aki', 'ren', 'leo', 'dealer', 'pasarkota', 'taro', 'drsagara'], WANITA = ['mika', 'budi', 'yuki', 'hana', 'rin', 'emi', 'agen', 'umi', 'ibu'], KAKEK = ['warung', 'kenji', 'broto', 'kapten', 'tani'], NENEK = ['nenek', 'kinoko'];
const TITIP = { guru: 'drsagara', pedagang: 'pasarkota', panitia: 'emi', juri: 'hana', penjaga: 'warung', radio: 'aki' };
// orang yang nggak punya rekaman sendiri minjem suara yang cocok, tingginya digeser sedikit biar nggak kembar
export function pita(id, L = {}) { id = String(id); if (KLIP[id]) return [id, 1]; if (TITIP[id]) return [TITIP[id], 1]; const h = hashStr(id), g = ((h >>> 8) % 100) / 100; if (L.kid) return ['doni', .92 + g * .16]; const D = (L.age || 0) > .6 ? L.g === 'f' ? NENEK : KAKEK : L.g === 'f' ? WANITA : PRIA; return [D[h % D.length], .94 + g * .13]; }
const LAIN = { teriak: 'marah', capek: 'sedih', kaget: 'kagum' }, TENANG = new Set(['senyum', 'ragu', 'sumringah', 'kagum']);
function pilihKlip(v, teks, rasa, laju, acak) {
  const D = KLIP[v], h = hashStr(teks); let k = D.find(c => c[4] === h); if (k) return k; rasa = LAIN[rasa] || rasa; const hoam = /^hoa+m/i.test(teks), hm = /^hm+ph/i.test(teks); if (hoam || hm) { k = D.find(c => c[3] === (hoam ? 7 : 8)); if (k) return k; rasa = hoam ? 'sedih' : 'marah'; }
  const mau = clamp(.35 + teks.length * .052, .6, 7) * laju, nilai = c => { const r = RASA_KLIP[c[3]]; return Math.abs(Math.log(c[2] / 1000 / mau)) + (r === rasa ? 0 : TENANG.has(r) && TENANG.has(rasa) ? .3 : 1.3); };
  const L = D.filter(c => c[3] < 7).map(c => [nilai(c), c]).sort((a, b) => a[0] - b[0]), n = L.filter(q => q[0] < L[0][0] + .25).slice(0, 4); return n[(h + acak) % n.length][1];
}

// === SIAPA YANG NGOMONG ===
const suaraAku = () => { const S = G.S, i = tahap(S.lv), f = S.look.g === 'f', V = watak('aku' + S.name, { g: S.look.g, kid: i === 0, age: i === 3 ? 1 : 0 }); return i === 1 ? { ...V, f0: f ? 238 : 172, tr: f ? 1.2 : 1.12 } : V; };
const pitaAku = () => { const S = G.S; return ['aku_' + (S.look.g === 'f' ? 'f' : 'm'), [1.2, 1.08, 1, .91][tahap(S.lv)]]; };
// balikin [watak suara buatan, rekaman, laju]
function siapa(n) { if (n === 'aku' || n === G.S.name) return [suaraAku(), ...pitaAku()]; const dua = (id, L) => [watak(id, L), ...pita(id, L)]; if (typeof n === 'object') return dua(n.id, n.look); const q = NPC.find(p => p.n === n || n.startsWith(p.n + ',')) || NPC.find(p => n.startsWith(p.n)); if (q) return dua(q.id, q.look); if (/Jarwo/.test(n)) return dua('begal', { g: 'm' }); const o = G.sosial?.semua(G.player.pos, 7).find(o => n.startsWith(o.n) || n.startsWith(o.pg)); if (o) return dua(o.id, o.ch.asli); return dua(n, { g: /^(Bu|Mbak|Nenek|Ibu)\b/.test(n) ? 'f' : 'm' }); }
let utama = null, ramai = 0;
export const Suara = {
  // teks diucapin sama n. Balikin lamanya dalam detik supaya mulutnya pas
  bicara(teks, n, o = {}) {
    const kira = .4 + teks.length * .05; if (!Audio.ready() || !Audio.vol.voice || !G.S) return kira; const [V, v, laju] = siapa(n), rasa = o.rasa || rasaTeks(teks); if (!o.latar) this.stop(); else if (ramai > 1 || (o.k ?? 1) < .06) return kira;
    const m = muat(v), k = m.x ? null : pilihKlip(v, teks, rasa, laju, G.S.day), O = { gain: o.k ?? 1, pan: o.pan || 0, bisik: !o.latar }, buat = () => { const d = rakit(teks, V, rasa, G.S.day); return d.length ? [Audio.voice(d, SR, O), d.length / SR] : []; }; let h, t;
    if (k) { t = k[2] / 1000 / laju; h = Audio.rekaman(m.q.then(d => d && d.slice(k[0], k[0] + k[1])), { ...O, laju, cadangan: () => buat()[0] }); }
    else [h, t] = buat();
    if (!h) return kira; if (o.latar) { ramai++; setTimeout(() => ramai--, t * 1000); } else utama = h; return t;
  },
  // ambil semua rekaman satu-satu di belakang layar biar obrolan pertama nggak nunggu
  async siapin() { if (this.jalan) return; this.jalan = 1; const P = G.S ? [pitaAku()[0], 'ibu'] : []; for (const v of new Set([...P, ...Object.keys(KLIP)])) { if (v.startsWith('aku_') && G.S && v !== pitaAku()[0]) continue; await muat(v).q; await new Promise(r => setTimeout(r, 120)); } },
  stop() { utama?.(); utama = null; },
};
