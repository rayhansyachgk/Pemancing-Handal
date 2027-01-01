// Menu Tes: munculin apa aja langsung. Cuma kepasang kalau VERSI_TES di versi.js nyala.
import { FISH, FI, HAB, RAR, SEASONS, SEASON_DAYS, CARS, BOATS, RODS, WEAR, EQUIP, BASE, CROPS, RECIPES, NPC, VENUES, CTYPE, STORY, STORY_CUPS, FEST } from './data.js';
import { G, Save, CUACA, season, sday, hour, clock, weather, maxEn, namaBagian } from './core.js';
import { esc } from './util.js';
import { TAHAP } from './umur.js';
import { LEG, HARTA } from './legenda.js';
import { ACARA, HARI, hariKe } from './agenda.js';
import { PLACES } from './peta.js';
import { fishSVG } from './ui.js';
import { Audio } from './audio.js';
import { Suara } from './suara.js';

const KUNCI = 'pemancing.sebelum-tes', TAB = [['waktu', 'Cuaca'], ['kendaraan', 'Kendaraan'], ['ikan', 'Ikan'], ['lomba', 'Lomba'], ['tempat', 'Tempat'], ['acara', 'Acara'], ['warga', 'Warga'], ['aku', 'Karakter'], ['cerita', 'Cerita'], ['adegan', 'Cut scene']];
const SALJU = ['salju', 'lebat', 'beku'], AIR = ['gerimis', 'hujan', 'badai'];
const LMULAI = { hanami: ['kuil', 10], tanabata: ['lomba', 19], hanabi: ['danau', 19.1], tsukimi: ['danau', 20], tahunbaru: ['kuil', 23.7] };
const TOKO = [['pasar', 'Pasar ikan'], ['pancing', 'Pancing Taro'], ['umpan', 'Umpan Mika'], ['baju', 'Baju Yuki'], ['kendaraan', 'Bengkel Jiro'], ['warung', 'Warung'], ['bibit', 'Bibit Gondo'], ['perahu', 'Perahu Kenji'], ['pancing2', 'Pro Tackle'], ['umpan2', 'Lab Umpan'], ['baju2', 'Butik Harajuku'], ['kendaraan2', 'Mobil kota'], ['peralatan', 'Peralatan'], ['rumah', 'Properti'], ['resto', 'Restoran Umi'], ['perahu2', 'Galangan Isamu']];
const RUANG = [['desa', 'Rumah kampung'], ['kota', 'Rumah kota'], ['museum:ikan', 'Museum ikan'], ['museum:pancing', 'Museum pancingan'], ['museum:perahu', 'Museum perahu']];

export function pasangTes(A) {
  const ui = G.ui, P = G.player, T = G.town, pk = G.paksa = {}, lm = { v: 'kali', t: 'banyak', n: 0 }; let tab = 'waktu'; G.gratis = 1;
  const S = () => G.S, ok = t => { Audio.fx('ui'); ui.toast(t, 'good'); };
  // simpan keadaan asli sekali, sebelum tes pertama ngubah apa pun
  const catat = () => { const s = S(); if (s.tes) return; if (!G.contest) G.stash(); try { localStorage.setItem(KUNCI, JSON.stringify({ slot: G.slot || 'auto', data: s })); } catch {} s.tes = 1; };
  const asli = () => { try { return JSON.parse(localStorage.getItem(KUNCI) || 'null'); } catch { return null; } };
  const keluar = () => { if (G.fish.on) G.fish.cancel(P); G.begal.reset(); if (A.room.kind && A.world.room) { A.room.close(); P.out = null; } P.exit(); P.pin = 0; P.swim = 0; P.char.group.visible = true; };
  const jalan = (f, t) => { catat(); ui.close(1); G.trans(() => { keluar(); f(); A.segar(); ui.hud(true); G.setMusic(); if (t) ok(t); }); };
  const ke = (p, ry = 0) => { P.place(p[0], p[1], ry); G.cam.yaw = P.ry; G.cam.pitch = .25; P.sync(); if (P.car) { const n = P.free(P.car.rad); P.park(n[0], n[1], P.ry); } };
  const jam = h => { S().t = h * 60; };
  const hari = d => { const s = S(); if (d === s.day) return; s.day = d - 1; A.life.newDay(); s.en = maxEn(); };
  const cariHari = f => { let d = S().day; for (let i = 0; i < 40; i++, d++) if (f(d)) return d; return S().day; };
  const musim = i => hari(cariHari(d => season(d) === i));
  const siang = () => { if (weather().badai) pk.cuaca = 'cerah'; };
  const g = (l, on) => `<div class="tes">${l.map(([d, t, c = '']) => `<button class="btn ${c || (on !== undefined && d.endsWith(':' + on) ? 'gold' : 'ghost')}" data-do="${d}">${esc(t)}</button>`).join('')}</div>`;
  const h = t => `<h3 class="s">${t}</h3>`, saklar = (k, t) => `<div class="rw"><span>${t}</span><div class="sg"><button class="${pk[k] ? '' : 'on'}" data-do="set:${k}:0">Mati</button><button class="${pk[k] ? 'on' : ''}" data-do="set:${k}:1">Nyala</button></div></div>`;
  const daftarIkan = l => `<div class="tes ik">${l.map(f => `<button class="btn ${pk.ikan === f.id ? 'gold' : 'ghost'}" data-do="ikan:${f.id}">${fishSVG(f.id)}<span>${esc(f.n)}</span></button>`).join('')}</div>`;

  const ISI = {
    waktu: () => h('Waktu, sekarang ' + clock() + ' ' + namaBagian().toLowerCase()) + g([['jam:5.2', 'Subuh'], ['jam:8', 'Pagi'], ['jam:12.5', 'Siang'], ['jam:17', 'Sore'], ['jam:21', 'Malam']]) + saklar('henti', 'Waktu berhenti') + h('Cuaca, sekarang ' + CUACA[weather().id].n.toLowerCase()) + g([...Object.keys(CUACA).map(k => ['cuaca:' + k, CUACA[k].n]), ['cuaca:', 'Ikut musim']], pk.cuaca || '') + h('Musim') + g(SEASONS.map((s, i) => ['musim:' + i, s.n]), season()) + h('Hari') + g([['besok', 'Lompat ke besok']]),
    kendaraan: () => h('Darat, langsung dinaiki') + g(Object.keys(CARS).map(k => ['mobil:' + k, CARS[k].n]), S().car) + h('Perahu di danau') + g(Object.keys(BOATS).filter(k => BOATS[k].tier < 4).map(k => ['perahu:danau:' + k, BOATS[k].n])) + h('Perahu di laut') + g(Object.keys(BOATS).filter(k => BOATS[k].tier > 1).map(k => ['perahu:kota:' + k, BOATS[k].n])),
    ikan: () => `<p class="nt">Pilih ikan, terus lempar kail di air mana aja. Yang nyambar pasti ikan itu.</p>` + saklar('cepat', 'Langsung nyambar') + saklar('gampang', 'Narik gampang') + g([['kotak', 'Isi kotak es'], ['umpan', 'Semua umpan'], ['acak', 'Balik ke ikan acak']]) + h('Ikan legendaris') + daftarIkan(LEG) + h('Harta karun') + daftarIkan(HARTA) + Object.keys(HAB).map(k => h(HAB[k]) + daftarIkan(FISH.filter(f => f.hab[0] === k))).join(''),
    lomba: () => G.contest ? h('Lomba lagi jalan') + g([['menang', 'Langsung menang', 'gold'], ['kalah', 'Selesai sekarang']]) : h('Tempat') + g(Object.keys(VENUES).map(k => ['lv:' + k, VENUES[k].n]), lm.v) + h('Tipe') + g(Object.keys(CTYPE).map(k => ['lt:' + k, CTYPE[k].n]), lm.t) + h('Waktu') + g([['ln:0', 'Siang'], ['ln:1', 'Malam']], lm.n) + g([['lomba', 'Mulai lomba ini', 'red']]) + h('Kejuaraan cerita') + g(Object.keys(STORY_CUPS).map(k => ['piala:' + k, STORY_CUPS[k].n])),
    tempat: () => h('Pindah ke') + g(PLACES.filter(p => T.pts[p[1]]).map(p => ['ke:' + p[1], p[0]])) + h('Masuk ruangan') + g(RUANG.map(r => ['masuk:' + r[0], r[1]])) + h('Buka toko dari sini') + g(TOKO.map(t => ['toko:' + t[0], t[1]])),
    acara: () => h('Acara mingguan') + g(ACARA.map(a => ['acara:' + a.id, a.n])) + h('Festival musim') + g(FEST.map(f => ['fest:' + f.id, f.n])) + h('Kebun belakang rumah') + g([['kebun:tanam', 'Tanam semua petak'], ['kebun:matang', 'Langsung matang'], ['ke:kebun', 'Pergi ke kebun']]) + h('Kejadian') + g([['pancing:sungai', 'Pemancing datang ke sungai'], ['pancing:danau', 'Pemancing datang ke danau'], ['pancing:laut', 'Perahu pemancing di laut'], ['begal', 'Dicegat Mas Jarwo'], ['koran', 'Baca koran'], ['mading', 'Lihat mading']]),
    warga: () => `<p class="nt">Pilih orangnya, nanti kamu langsung ada di depannya.</p>` + g(NPC.map(n => ['orang:' + n.id, n.n])) + h('Dengerin suaranya') + g(NPC.map(n => ['suara:' + n.id, n.n])) + h('Keakraban semua warga') + g([['akrab:0', 'Belum kenal'], ['akrab:15', 'Teman dekat'], ['akrab:40', 'Kayak keluarga']]) + h('Suasana hati semua warga') + g([['marah:1', 'Lagi marah'], ['marah:0', 'Normal']]),
    aku: () => h(`Umur, sekarang level ${S().lv}`) + g(TAHAP.map(t => ['lvl:' + (t.lv ?? 1), t.n + ', level ' + (t.lv ?? 1)]), S().lv) + g([['naik:1', 'Naik 1 level'], ['naik:5', 'Naik 5 level']]) + h('Punya semua') + g([['semua', 'Semua joran, baju, kendaraan, dan rumah', 'gold'], ['uang', 'Uang ¥9.999.999'], ['energi', 'Energi penuh'], ['bukuikan', 'Buku ikan lengkap']]) + h('Joran yang dipakai') + g(Object.keys(RODS).map(k => ['joran:' + k, RODS[k].n]), S().rod) + h('Peliharaan') + g([['hewan:kucing', 'Kucing'], ['hewan:anjing', 'Anjing Shiba'], ['hewan:', 'Nggak ada']], S().pet?.k || ''),
    adegan: () => `<p class="nt">Tonton cut scene mana aja. Ceritamu nggak berubah.</p>` + h('Festival') + g(FEST.map(f => ['adg:f:' + f.id, f.n])) + h('Acara mingguan') + g(ACARA.map(a => ['adg:a:' + a.id, a.n])) + h('Lomba') + '<p class="nt">Cut scene lomba muncul waktu lombanya mulai dan selesai. Bukanya lewat bagian Lomba.</p>' + STORY.map((c, i) => (i && STORY[i - 1].ch === c.ch ? '' : h(`Bab ${c.ch}, ${c.t}`)) + g([['adg:c:' + i, c.txt]])).join(''),
    cerita: () => `<p class="nt">Lompat ke bagian cerita mana aja. Ceritanya langsung mulai dari situ.</p>` + STORY.map((c, i) => (i && STORY[i - 1].ch === c.ch ? '' : h(`Bab ${c.ch}, ${c.t}`)) + g([['cerita:' + i, c.txt]], S().story)).join(''),
  };
  const lawan = () => G.contest ? ui.toast('Selesaiin dulu lombanya. Tombolnya ada di bagian Lomba.', 'bad') : 0;
  const dilomba = f => (...a) => { if (G.contest) { lawan(); return; } f(...a); };
  const mulai = c => { ui.close(1); catat(); G.trans(() => { keluar(); siang(); A.life.begin({ ...c }); A.segar(); }); };
  const AKSI = {
    suara: id => { const n = NPC.find(q => q.id === id), L = [...n.talk || [], ...n.story || []]; Suara.bicara(L[Math.floor(Math.random() * L.length)], n); },
    set: a => { const [k, v] = a.split(':'); pk[k] = +v; ui.refresh(); },
    jam: dilomba(a => { catat(); jam(+a); ui.close(); A.segar(); ui.hud(true); G.setMusic(); ok('Sekarang ' + clock() + '.'); }),
    cuaca: dilomba(a => { const m = SALJU.includes(a) && season() !== 4 ? 4 : AIR.includes(a) && season() === 4 ? 1 : -1; const set = () => { pk.cuaca = a || null; A.segar(); }; if (m < 0) { catat(); set(); ui.close(); ok(a ? 'Cuacanya jadi ' + CUACA[a].n.toLowerCase() + '.' : 'Cuacanya ikut musim lagi.'); } else jalan0(() => { musim(m); set(); }, `${CUACA[a].n}, musimnya pindah ke ${SEASONS[m].n.toLowerCase()}.`); }),
    musim: dilomba(a => jalan0(() => { pk.cuaca = null; musim(+a); }, 'Musimnya jadi ' + SEASONS[+a].n.toLowerCase() + '.')),
    besok: dilomba(() => jalan0(() => { hari(S().day + 1); jam(7); }, 'Udah besok paginya.')),
    kebun: a => { catat(); const s = S(), K = Object.keys(CROPS); while (s.garden.length < 18) s.garden.push(null); s.garden = s.garden.map((c, i) => a === 'tanam' ? { c: K[i % K.length], g: 0, wd: 0 } : c && { ...c, g: 99 }); A.life.gardenSync(); ui.refresh(); ok(a === 'tanam' ? 'Semua petak udah ditanami.' : 'Semua tanaman siap panen.'); },
    mobil: dilomba(k => jalan(() => { const s = S(); if (!s.cars.includes(k)) s.cars.push(k); s.car = k; P.setCar(k); P.toggleCar(); }, CARS[k].n + ' siap dipakai.')),
    perahu: dilomba(a => { const [t, k] = a.split(':'); jalan(() => { const s = S(); if (!s.boats.includes(k)) s.boats.push(k); const q = T.boatSpot[t], d = T.pts[t === 'danau' ? 'perahu' : 'dermaga']; ke(d); P.shore = P.pos.clone(); P.board(k, BOATS[k].len > 8 ? [q[0] + 3, q[1] + 6, q[2]] : q); }, BOATS[k].n + ' siap jalan.'); }),
    ikan: id => { catat(); pk.ikan = id; ui.close(); ok(`Lempar kailnya. Yang nyambar pasti ${FI[id].n}.`); }, acak: () => { pk.ikan = null; ui.refresh(); ok('Ikannya acak lagi.'); },
    kotak: () => { catat(); const s = S(), L = FISH.filter(f => f.id !== 'sepatu' && f.r < 4); for (let i = 0; i < 10; i++) { const f = L[Math.floor(Math.random() * L.length)]; s.fish.push({ id: f.id, w: +(f.w0 + Math.random() * (f.w1 - f.w0)).toFixed(2), t: s.day }); } ui.hud(true); ok('10 ikan masuk kotak es.'); },
    umpan: () => { catat(); for (const b in BASE) for (const a of ['polos', 'amis', 'manis']) S().bait[`${b}.${a}.tidak`] = 99; ui.hud(true); ok('Semua umpan dasar jadi 99.'); },
    lv: v => { lm.v = v; ui.refresh(); }, lt: v => { lm.t = v; ui.refresh(); }, ln: v => { lm.n = +v; ui.refresh(); },
    lomba: () => { const V = VENUES[lm.v]; mulai({ id: 'tes' + lm.v, venue: lm.v, type: lm.t, night: lm.n, n: 'Lomba Tes ' + V.n, fee: 0, prize: [5000, 2500, 1000], skill: .8, min: 3, xp: 80, d: '' }); },
    piala: k => mulai({ ...STORY_CUPS[k], id: k, cup: k }),
    menang: () => { const C = G.contest, m = C.me; m.n += 60; m.total += 3000; m.max = Math.max(m.max, 900); for (let i = 0; i < 30; i++) m.kinds.add('tes' + i); C.cd = 0; C.on = true; C.t = 0; ui.close(); }, kalah: () => { const C = G.contest; C.cd = 0; C.on = true; C.t = 0; ui.close(); },
    ke: dilomba(k => jalan(() => ke(T.pts[k]))),
    masuk: dilomba(k => { catat(); ui.close(1); if (A.world.room || P.mode !== 'foot') keluar(); if (!P.out) { const q = T.pts.rumah; P.place(k === 'desa' ? q[0] : P.pos.x, k === 'desa' ? q[1] + 1.5 : P.pos.z, P.ry); } A.enter(k); }),
    toko: dilomba(k => { catat(); ui.close(1); ui.shop(k); }),
    acara: dilomba(id => { const a = ACARA.find(q => q.id === id); jalan(() => { hari(cariHari(d => a.h.includes(hariKe(d)))); jam(a.j[0] + 1); pk.cuaca = 'cerah'; delete S().acara[id]; id === 'malam' && a.x ? ke([a.x + 11.5, a.z], -Math.PI / 2) : ke(T.pts['ac_' + id] || [a.x, a.z + 3], Math.PI); }, `${a.n} lagi buka. Harinya ${HARI[a.h[0]]}.`); }),
    adg: dilomba(a => { const [k, id] = a.split(':'); ui.close(1); if (k === 'f') G.adegan.festival(id); else if (k === 'a') G.adegan.mingguan(id); else G.adegan.cerita(+id, !+id || STORY[+id - 1].ch !== STORY[+id].ch); }),
    fest: dilomba(id => { const f = FEST.find(q => q.id === id), [p, j] = LMULAI[id]; jalan(() => { hari(cariHari(d => season(d) === f.s && sday(d) === f.d)); jam(j); pk.cuaca = id === 'tahunbaru' ? 'salju' : 'cerah'; ke(T.pts[p]); }, f.n + ' udah mulai.'); }),
    begal: dilomba(() => jalan(() => { jam(21.5); pk.cuaca = 'cerah'; ke(T.pts.bangku, Math.PI / 2); pk.begal = 1; G.begal.nx = 1; })),
    koran: () => { ui.close(1); ui.koran(); }, mading: () => { ui.close(1); ui.board(); },
    orang: dilomba(id => { const n = NPC.find(q => q.id === id); jalan(() => { if (hour() < 8 || hour() > 18) jam(n.shop ? 10 : 11); P.place(P.pos.x, P.pos.z, P.ry); A.life.od = -1; A.life.update(.016, P.pos); const p = A.life.people[id]; if (!p.on) return ui.toast(n.n + ' lagi nggak di luar. Coba jam lain.', 'bad'); let q = null; for (let i = 0; i < 16 && !q; i++) { const a = p.char.group.rotation.y + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .4, x = p.pos.x + Math.sin(a) * 1.7, z = p.pos.z + Math.cos(a) * 1.7; if (!A.world.solidAt(x, p.pos.y + .7, z) && A.world.depth(x, z) < 0) q = [x, z]; } q ||= [p.pos.x + 1.5, p.pos.z]; ke(q, Math.atan2(p.pos.x - q[0], p.pos.z - q[1])); }); }),
    pancing: dilomba(v => jalan(() => {
      const M = A.life.ramai.mancing, l = M.S.filter(s => v === 'sungai' ? s.hab === 'kali' : v === 'danau' ? s.hab === 'danau' && !s.p : s.p && s.hab !== 'danau' && s.x > -420 && s.x < -40), P = G.player.pos; let s = l[Math.floor(Math.random() * l.length)], b = s; if (s.p) { let d = 1e9; for (const q of M.S) if (!q.p && (q.hab === 'pantai')) { const e = Math.hypot(q.x - s.x, q.z - s.z); if (e < d) { d = e; b = q; } } s = l.reduce((a, q) => Math.hypot(q.x - b.x, q.z - b.z) < Math.hypot(a.x - b.x, a.z - b.z) ? q : a); }
      if (hour() < 7 || hour() > 18) jam(9); ke([b.x - Math.sin(b.a) * 4, b.z - Math.cos(b.a) * 4], b.a); M.bersih(); for (const q of M.S) q.in = 0; for (let i = 0; i < 8; i++) if (M.datang(s)) break;
    }, v === 'laut' ? 'Ada perahu pemancing lagi ke sini. Lihat ke laut.' : 'Ada pemancing lagi jalan ke sini. Tungguin sampai dia dapat ikan.')),
    akrab: v => { catat(); for (const n of NPC) (S().npc[n.id] ||= { f: 0 }).f = +v; ok('Keakraban semua warga diganti.'); }, marah: v => { catat(); pk.marah = +v; ok(+v ? 'Semua warga lagi marah. Coba becandain satu.' : 'Suasana hati warga normal lagi.'); },
    lvl: v => { catat(); S().lv = +v; S().xp = 0; P.dress(); ui.hud(true); ui.refresh(); ok('Sekarang level ' + v + '.'); }, naik: v => AKSI.lvl(Math.min(50, S().lv + +v)),
    semua: () => { catat(); const s = S(); for (const k in RODS) s.rods[k] ??= 0; for (const k in WEAR) s.wear[k] = Object.keys(WEAR[k]); s.cars = Object.keys(CARS); s.boats = Object.keys(BOATS); s.house = 1; for (const k in EQUIP) s.eq[k] = EQUIP[k].max; for (const k in CROPS) s.seed[k] = 20; s.recipe = 1; s.money = 9999999; ui.hud(true); ui.refresh(); ok('Semua barang udah punya. Baju sama joran bisa diganti di Tas.'); },
    uang: () => { catat(); S().money = 9999999; ui.hud(true); ok('Uangnya penuh.'); }, energi: () => { catat(); S().en = maxEn(); ui.hud(true); ok('Energi penuh.'); },
    bukuikan: () => { catat(); const s = S(); for (const f of FISH) s.dex[f.id] ||= { n: 1, max: +((f.w0 + f.w1) / 2).toFixed(2), day: s.day }; ok('Buku ikan udah lengkap.'); },
    joran: k => { catat(); S().rods[k] ??= 0; S().rod = k; ui.hud(true); ui.refresh(); }, hewan: k => { catat(); S().pet = k ? { k, love: 60 } : null; A.life.petSync(); ui.refresh(); },
    cerita: dilomba(i => jalan(() => { const s = S(); s.story = +i; s.prog = {}; s.seen = +i; if (STORY[i].goal.money) s.money = Math.min(s.money, 3000); G.story.busy = 1; ke(T.pts[STORY[i].at === 'laut' ? 'dermaga' : STORY[i].at === 'acara' ? G.agenda.titik() : STORY[i].at] || T.pts.rumah); setTimeout(() => G.story.intro(), 1200); })),
    balik: () => { const q = asli(); if (!q) return; ui.close(1); for (const k in pk) delete pk[k]; delete q.data.tes; Save.put('auto', { ...q.data, saved: Date.now() }); if (G.contest) A.life.clean(); G.load('auto'); try { localStorage.removeItem(KUNCI); } catch {} setTimeout(() => ui.toast('Balik ke keadaan sebelum tes.', 'good'), 1500); },
  };
  // ganti hari tanpa pindah tempat
  function jalan0(f, t) { catat(); ui.close(1); G.trans(() => { if (G.fish.on) G.fish.cancel(P); f(); A.segar(); ui.hud(true); G.setMusic(); ok(t); }); }
  G.bukaTes = () => { if (!G.S || G.mode !== 'play') return; if (G.contest) tab = 'lomba'; ui.panel({ title: 'Menu tes', tabs: TAB, tab, body: t => { tab = t; return ISI[t](); }, foot: () => S().tes && asli() ? '<button class="btn ghost" data-do="balik">Balikin ke sebelum tes</button><span class="nt">Semua gratis di versi ini.</span>' : '<span class="nt">Semua gratis di versi ini.</span>', do: AKSI }); };
}
