// Mesin cut scene: panggung dicari otomatis di dunia, pemainnya karakter sungguhan, kameranya berganti tiap kalimat.
// Naskahnya ada di js/naskah.js.
import * as THREE from 'three';
import { GB, MAT, U, TAU, clamp, lerp, smooth, damp, dampAng, dist2, esc } from './util.js';
import { G, hour, weather } from './core.js';
import { NI, STORY, VENUES } from './data.js';
import { Char } from './char.js';
import { tumbuh } from './umur.js';
import { fishMesh, trophy } from './models.js';
import { rodStatic } from './fishing.js';
import { rasaTeks } from './muka.js';
import { Suara } from './suara.js';
import { Audio } from './audio.js';
import { CERITA, FESTIVAL, MINGGUAN, TOKOH, lombaBuka, lombaTutup } from './naskah.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), _p = V(), _q = new THREE.Quaternion(), _d = V();
// benda kecil yang dipegang atau ditaruh di panggung
const BENDA = {
  poster: g => { g.cyl(-.7, 0, 0, .05, .05, 1.9, '#8f5a3a', { seg: 8, mat: 1 }); g.cyl(.7, 0, 0, .05, .05, 1.9, '#8f5a3a', { seg: 8, mat: 1 }); g.box(0, .8, 0, 1.7, 1.1, .08, '#a8683c', { mat: 1 }); g.box(0, .9, .06, 1, .9, .02, '#fff4e0', { ao: 0 }); g.box(0, 1.52, .08, .86, .18, .02, '#e0391f', { ao: 0 }); g.sph(-.05, 1.22, .08, .3, .13, .02, '#2a8fc8', { ao: 0 }); g.sph(.32, 1.22, .08, .1, .14, .02, '#2a8fc8', { ao: 0 }); },
  meja: g => { g.box(0, .34, 0, 1.3, .08, .8, '#a8683c', { mat: 1, r: .03 }); for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(a * .55, 0, b * .3, .08, .34, .08, '#8f5a3a', { mat: 1 }); for (const [x, c] of [[-.38, '#f4f0e6'], [.38, '#f4f0e6']]) { g.cyl(x, .42, .08, .14, .1, .07, c, { seg: 14 }); g.sph(x, .49, .08, .11, .05, .11, '#fffaf0'); } g.cyl(0, .42, -.05, .24, .2, .03, '#2a6fa8', { seg: 18 }); g.sph(0, .49, -.05, .19, .05, .07, '#e08a4a'); g.sph(.2, .5, -.05, .05, .07, .02, '#c86a3a'); },
  nasi: g => { g.box(0, -.06, 0, .3, .06, .2, '#a8683c', { mat: 1, r: .02 }); for (const x of [-.09, 0, .09]) { g.sph(x, .03, 0, .055, .07, .05, '#fffaf0'); g.box(x, -.02, .045, .05, .05, .012, '#22332a'); } },
  undangan: g => { g.box(0, 0, 0, .3, .2, .012, '#fff4d8', { r: .01 }); g.box(0, .03, .01, .2, .03, .006, '#d8a828'); g.cyl(0, -.07, .01, .03, .03, .012, '#c8321e', { seg: 12, rx: Math.PI / 2 }); },
  kunci: g => { g.tor(0, .05, 0, .045, .013, '#e6b422', { seg: 14 }); g.box(0, -.12, 0, .02, .14, .02, '#e6b422'); g.box(.03, -.11, 0, .045, .02, .02, '#e6b422'); },
  jangkar: g => { g.cyl(0, .1, 0, .035, .035, .6, '#6f6a60', { seg: 10 }); g.tor(0, .77, 0, .07, .02, '#6f6a60', { seg: 14 }); g.rod([-.18, .58, 0], [.18, .58, 0], .025, .025, '#6f6a60'); g.rod([0, .1, 0], [-.24, .26, 0], .04, .02, '#7a6f58'); g.rod([0, .1, 0], [.24, .26, 0], .04, .02, '#7a6f58'); },
  buku: g => { g.box(0, -.02, 0, .24, .035, .3, '#7a3a2a', { r: .01 }); g.box(0, .015, 0, .22, .02, .28, '#fff4d8'); },
  peti: g => { g.box(0, 0, 0, .8, .4, .5, '#8f5a3a', { mat: 1, r: .03 }); g.box(0, .4, -.18, .8, .3, .14, '#a8683c', { mat: 1, rx: -.4 }); for (const x of [-.3, .3]) g.box(x, 0, .01, .07, .41, .51, '#d8a828'); for (let i = 0; i < 9; i++) g.sph(-.28 + (i % 5) * .14, .42, -.08 + (i >> 2) * .1, .06, .04, .06, i % 3 ? '#ffd04a' : '#8ad4f0'); },
  koper: g => { g.box(0, .06, 0, .5, .62, .26, '#c8321e', { r: .05 }); for (const y of [.2, .48]) g.box(0, y, 0, .52, .03, .28, '#5a2a1a'); g.tor(0, .72, 0, .09, .018, '#5a2a1a', { seg: 12 }); for (const x of [-.18, .18]) g.sph(x, .05, 0, .05, .05, .05, '#22262a'); },
  lukisan: g => { for (const x of [-.4, .4]) g.rod([x, 0, .1], [x * .3, 1.7, -.1], .03, .025, '#8f5a3a'); g.rod([0, 0, -.6], [0, 1.6, -.1], .03, .025, '#8f5a3a'); g.box(0, .75, .04, .95, .7, .05, '#fffaf0', { rx: -.1 }); g.box(0, .8, .08, .85, .24, .02, '#3a9ad0', { rx: -.1, ao: 0 }); g.box(0, 1.03, .07, .85, .32, .02, '#ffd8a8', { rx: -.1, ao: 0 }); g.sph(.2, 1.2, .08, .09, .09, .02, '#ff7a4a', { ao: 0 }); },
  amplop: g => { g.box(0, 0, 0, .2, .13, .012, '#e0391f', { r: .01 }); g.box(0, .01, .01, .05, .09, .006, '#ffd04a'); },
  mik: g => { g.cyl(0, -.1, 0, .018, .022, .17, '#22262a', { seg: 10 }); g.sph(0, .1, 0, .042, .05, .042, '#c9d0d6'); },
  telepon: g => { g.box(0, 0, 0, .08, .18, .03, '#22262a', { r: .015 }); g.box(0, .02, .018, .065, .13, .004, '#8fdcf0', { ao: 0 }); },
  radio: g => { g.box(0, 0, 0, .3, .2, .14, '#c8321e', { r: .03 }); g.cyl(-.07, .1, .07, .06, .06, .02, '#22262a', { rx: Math.PI / 2, seg: 14 }); g.rod([.12, .2, 0], [.2, .5, 0], .008, .005, '#c9d0d6'); },
  lentera: (g, l) => { g.box(0, 0, 0, .34, .05, .34, '#a8683c', { mat: 1 }); l.box(0, .05, 0, .26, .32, .26, '#ffb84a'); },
  dango: g => { g.box(0, .3, 0, .6, .05, .4, '#a8683c', { mat: 1 }); for (const x of [-.22, .22]) g.box(x, 0, 0, .05, .3, .34, '#8f5a3a', { mat: 1 }); for (let i = 0; i < 6; i++) g.sph(-.13 + (i % 3) * .13, .41 + (i > 2 ? .1 : 0), i > 2 ? 0 : .04, .07, .07, .07, '#fffaf0'); },
  sampah: g => { g.sph(0, .26, 0, .3, .34, .28, '#3f4a52', { mat: 3 }); g.sph(0, .62, 0, .08, .09, .08, '#3f4a52'); },
  papan: g => { g.box(0, .7, 0, 1.6, 1, .06, '#2f5a44', { mat: 5 }); g.box(0, .66, .02, 1.7, .06, .1, '#a8683c', { mat: 1 }); for (const x of [-.7, .7]) g.box(x, 0, 0, .07, .7, .07, '#a8683c', { mat: 1 }); g.sph(-.2, 1.25, .04, .32, .14, .01, '#eaf6ee', { ao: 0 }); g.cyl(.22, 1.15, .04, .12, .02, .2, '#eaf6ee', { seg: 3, ao: 0 }); },
};
const TANGAN = new Set(['nasi', 'undangan', 'kunci', 'buku', 'amplop', 'mik', 'telepon', 'radio']);
const mata = (h, lebar, fov, asp) => { const t = Math.tan(fov * Math.PI / 360); return Math.max(h / (2 * t), lebar / (2 * t * asp)); };

export class Adegan {
  constructor(scene, w, T) {
    this.scene = scene; this.w = w; this.T = T; this.on = false; this.ct = 0; const e = this.el = document.createElement('div'); e.id = 'adg'; e.hidden = true;
    e.innerHTML = `<i class="at"></i><i class="bw"></i><div class="jd"></div><div class="tx" aria-live="polite"><b></b><p></p></div><button class="lw" type="button">Lewati</button>`; document.body.append(e);
    this.tx = e.querySelector('.tx'); this.jd = e.querySelector('.jd'); e.addEventListener('pointerdown', q => { Audio.init(); q.stopPropagation(); if (q.target.closest('.lw')) return; q.preventDefault(); this.lanjut(); }); e.querySelector('.lw').onclick = q => { q.stopPropagation(); this.lewati(); };
    addEventListener('keydown', q => { if (!this.on) return; if (['Escape', 'KeyE', 'Space', 'Enter'].includes(q.code)) { q.preventDefault(); if (!q.repeat) q.code === 'Escape' ? this.lewati() : this.lanjut(); } q.stopImmediatePropagation(); }, true);
  }
  // === panggung ===
  // tempat datar dan kosong di dekat titik, dengan arah kamera yang paling lega
  cariPanggung(X, Z, o = {}) {
    const W = this.w; let best = null, bs = -1e9; const datar = (x, z) => { const y = W.hAt(x, z); if (W.depth(x, z) > -.12 || W.occupied(x, z, 1.1)) return null; let lo = y, hi = y; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, px = x + Math.cos(a) * 1.5, pz = z + Math.sin(a) * 1.5, h = W.hAt(px, pz); lo = Math.min(lo, h); hi = Math.max(hi, h); if (W.depth(px, pz) > -.05 || W.solidAt(px, h + .8, pz)) return null; } return hi - lo < .55 ? hi - lo : null; };
    for (let r = 0; r <= (o.R || 20); r += 2) for (let i = 0, n = r ? Math.max(6, Math.round(r * 1.6)) : 1; i < n; i++) {
      const q = i / n * TAU, x = X + Math.cos(q) * r, z = Z + Math.sin(q) * r, d = datar(x, z); if (d === null) continue; const y = W.hAt(x, z) + 1.1;
      for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; let s = -r * .09 - d * 1.5; for (const az of [-.75, -.35, 0, .35, .75]) s += this.bebas(x, y, z, x + Math.sin(a + az) * 5.5, y + .5, z + Math.cos(a + az) * 5.5) * .8;
        if (o.lihat === 'air') { let n = 0; for (const m of [3, 5, 8, 12]) for (const c of [-.35, 0, .35]) n += W.depth(x - Math.sin(a + c) * m, z - Math.cos(a + c) * m) > .1 ? 1 : 0; s += n * .22; } else { let n = 0; for (const m of [5, 8, 12]) for (const c of [-.4, 0, .4]) { const px = x - Math.sin(a + c) * m, pz = z - Math.cos(a + c) * m; n += W.occupied(px, pz, 0) ? 1 : 0; } s += Math.min(n, 5) * .14; }
        if (s > bs) { bs = s; best = { x, z, a }; } }
      if (r >= 8 && bs > 4.1) return best;
    }
    return best || { x: X, z: Z, a: 0 };
  }
  // seberapa jauh garis dari A ke B bebas dari tembok dan bukit, 0 sampai 1
  bebas(ax, ay, az, bx, by, bz) { const W = this.w, l = Math.hypot(bx - ax, by - ay, bz - az), n = Math.max(4, Math.ceil(l / .45)); for (let i = 1; i <= n; i++) { const u = i / n; if (u * l < .5) continue; const x = lerp(ax, bx, u), y = lerp(ay, by, u), z = lerp(az, bz, u); if (W.hAt(x, z) + .25 > y || W.solidAt(x, y, z)) return Math.max(0, (u * l - .5) / l); } return 1; }
  dunia(x, z) { const s = this.st, c = Math.cos(s.a), n = Math.sin(s.a); return [s.x + c * x + n * z, s.z - n * x + c * z]; }
  letak(A) { A.ch.group.updateWorldMatrix(true, false); A.ch.group.getWorldPosition(_p); A.ch.group.getWorldQuaternion(_q); _d.set(0, 0, 1).applyQuaternion(_q); return { x: _p.x, y: _p.y, z: _p.z, r: Math.atan2(_d.x, _d.z), h: (A.ch.top || 1.4) }; }

  // === main ===
  // N: { at, tetap, j, lihat, buka, dur, judul, m, o: [[id, x, z, gerak, {dari}]], l: [[siapa, teks, kamera, gerak]], b: benda, fx, akhir }
  main(N, done, o = {}) {
    if (this.on) this.beres(); const S = G.S; this.on = true; this.N = N; this.done = done; this.o = o; G.ui.open = true; G.unlock?.(); for (const k in this.tekan || {}) this.tekan[k] = 0; const mulai = () => { try { this.siapkan(); } catch (e) { console.error(e); this.selesai(1); } }; this.siap = 0; if (o.langsung) mulai(); else { G.ui.wipe(mulai); } return S;
  }
  siapkan() {
    const N = this.N, S = G.S, P = G.player; this.asal = { t: S.t, p: P.pos.clone(), room: this.w.room, cine: G.cine, cuaca: G.paksa?.cuaca, vis: P.char.group.visible };
    this.A = {}; this.bd = []; this.i = -1; this.tt = 0; this.f = 0; this.fxT = 0; this.akh = 0; document.body.classList.add('adg'); this.el.hidden = false; this.tx.classList.remove('on'); this.jd.innerHTML = '';
    if (N.nyata) { for (const k in N.nyata) this.A[k] = { id: k, ch: N.nyata[k], nyata: 1 }; const q = N.panggung; this.st = { x: q.x, z: q.z, a: q.a }; }
    else {
      this.w.room = null; if (N.j !== undefined) S.t = N.j * 60; (G.paksa ||= {}).cuaca = N.cuaca || 'cerah'; const p = N.tetap ? null : typeof N.at === 'string' ? this.T.pts[N.at] : N.at; this.st = N.tetap || this.cariPanggung(p[0], p[1], { lihat: N.lihat, R: N.R }); P.pos.set(this.st.x, this.w.hAt(this.st.x, this.st.z), this.st.z); P.char.group.visible = false; G.life.od = -1; G.fresh = 1;
    }
    this.y = N.nyata ? N.panggung.y : this.w.ground(this.st.x, this.st.z);
    const n = (N.o || []).length; (N.o || []).forEach(([id, x, z, an, q = {}], i) => { if (x === undefined || x === null) { x = n === 1 ? 0 : n === 2 ? (i ? .62 : -.62) : (i / (n - 1) - .5) * (n - 1) * .95; z = n > 2 && i % 2 ? -.35 : 0; } const look = id === 'aku' ? tumbuh(S.look, S.lv) : NI[id]?.look || TOKOH[id]?.look, ch = new Char(look, i < 3); this.scene.add(ch.group); const A = this.A[id] = { id, ch, x, z, an: an || 'idle', q }; const s = q.dari || [x, z]; this.taruh(A, s[0], s[1]); A.ry = q.dari ? this.arah(A, x, z) : this.st.a + (q.hadap ?? 0); ch.group.rotation.y = A.ry; if (!q.dari) ch.play(A.an); });
    for (const [k, a, b, q = {}] of N.b || []) this.benda(k, a, b, q);
    this.hadapin(null); if (N.fest) for (const k of N.fest) G.life[k].visible = true; G.instan?.(); if (N.m) Audio.music(N.m); Audio.engine(false); if (N.agenda && G.agenda.g[N.agenda]) G.agenda.g[N.agenda].visible = true; if (N.agenda === 'malam') G.pasar.g.visible = true; this.saring(); this.siap = 1; this.dur = N.dur || (N.judul ? 4.2 : 3); this.pasangKamera(N.buka || 'crane', N.mulai ? this.A[N.mulai] : this.utama(), this.dur); if (N.judul) { this.jd.innerHTML = `<small>${esc(N.judul[0])}</small><b class="dg">${esc(N.judul[1])}</b>`; Audio.fx('gong'); } this.kamera(0, 1);
  }
  utama() { const k = Object.keys(this.A); return this.A[this.N.l?.find(l => this.A[l[0]])?.[0]] || this.A[k[0]]; }
  taruh(A, x, z) { const [X, Z] = this.dunia(x, z); A.cx = x; A.cz = z; A.ch.group.position.set(X, this.w.ground(X, Z), Z); }
  arah(A, x, z) { const [X, Z] = this.dunia(x, z); return Math.atan2(X - A.ch.group.position.x, Z - A.ch.group.position.z); }
  benda(k, a, b, q) {
    let m, dua = 0; if (k === 'ikan') { m = fishMesh(q.id || 'koi', q.w || 2); dua = 1; } else if (k === 'joran') m = new THREE.Mesh(rodStatic(q.id || 'bambu', .05).g, MAT.item); else if (k === 'piala') m = trophy(q.c); else { const g = new GB(), l = new GB(); BENDA[k](g, l); m = new THREE.Group(); if (!g.empty) { const s = new THREE.Mesh(g.build(), MAT.item); s.castShadow = s.receiveShadow = true; m.add(s); } if (!l.empty) m.add(new THREE.Mesh(l.build(), new THREE.MeshBasicMaterial({ vertexColors: true }))); }
    if (k === 'lentera' && typeof a === 'string') dua = 1; this.scene.add(m); const e = { k, m, q, dua }; if (typeof a === 'string') { e.A = this.A[a]; e.tangan = 1; } else { const [X, Z] = this.dunia(a, b); m.position.set(X, this.w.ground(X, Z), Z); m.rotation.y = this.st.a + (q.ry || 0); } this.bd.push(e);
  }
  // semua orang nengok ke yang lagi ngomong, badannya agak serong ke kamera
  hadapin(S) {
    const L = Object.values(this.A).filter(a => !a.nyata); for (const A of L) { if (A.jalan) continue; if (!S && A.q.hadap !== undefined) { A.tr = this.st.a + A.q.hadap; continue; } const B = A === S || !S ? L.filter(b => b !== A).sort((p, q) => Math.hypot(p.x - A.x, p.z - A.z) - Math.hypot(q.x - A.x, q.z - A.z))[0] : S; if (!B || B === A) { A.tr = this.st.a + .3; continue; } const r = Math.atan2(...(([X, Z], [x, z]) => [X - x, Z - z])(this.dunia(B.x, B.z), this.dunia(A.x, A.z))), d = Math.atan2(Math.sin(this.st.a - r), Math.cos(this.st.a - r)); A.tr = r + d * .38; }
  }
  // === kamera === tiap jenis ngasih titik lihat, arah (0 = depan panggung), tinggi, dan bidang yang harus kelihatan
  pasangKamera(jenis, S, dur) {
    const k = this.k = { jenis, S, dur: Math.max(dur, .5), t: 0, sisi: 1, jk: 1 }; if (!S) return; let bs = -1e9, pas = [jenis, 1, 1]; const ganjil = this.i % 2 ? 1 : -1, awal = this.i < 0, U0 = awal ? [.08, .25, .42, .6, .8, 1] : [.12, .55, 1], J = awal ? [jenis, 'orbit', 'geser', 'langit', 'lebar'] : [jenis, 'dekat', 'dua'];
    // coba sisi, jarak, terus jenis lain, sampai orangnya nggak ketutup apa-apa
    cari: for (const jn of new Set(J)) for (const jk of [1, .78, .6]) for (const sd of [ganjil, -ganjil]) { k.jenis = jn; k.sisi = sd; k.jk = jk; let n = 0, m = 1; for (const u of U0) { const c = this.hitung(k, u), q = this.jalurKamera(c) - this.tutupan(c) * .9; n += q / U0.length; m = Math.min(m, q); } n = n * .5 + m * .5 - (1 - jk) * .4 - (jn === jenis ? 0 : .12); if (n > bs + .02) { bs = n; pas = [jn, sd, jk]; } if (bs > .84) break cari; }
    [k.jenis, k.sisi, k.jk] = pas;
  }
  // segitiga bangunan di sekitar panggung dikumpulin sekali. Tenda, tiang, dan papan nggak punya kotak tabrakan, jadi dicek dari bentuk aslinya
  saring() {
    const S = this.st, c = V(), tanah = this.tanah ||= new Set(this.w.chunks.map(q => q.m)), T = [], a = V(), b = V(), d = V(), y0 = this.y + .15, y1 = this.y + 9, R = 11; this.T.cn = 0; this.T.cull(V(S.x, this.y, S.z), 60);
    const ambil = (m, M) => { const g = m.geometry, P = g.attributes.position, I = g.index, n = I ? I.count : P.count; const e = M.elements; const X = i => e[0] * P.getX(i) + e[4] * P.getY(i) + e[8] * P.getZ(i) + e[12]; const Z = i => e[2] * P.getX(i) + e[6] * P.getY(i) + e[10] * P.getZ(i) + e[14]; for (let i = 0; i < n; i += 3) { const p = I ? I.getX(i) : i; const x = X(p) - S.x, z = Z(p) - S.z; if (x > R || x < -R || z > R || z < -R) continue; const q = I ? I.getX(i + 1) : i + 1, r = I ? I.getX(i + 2) : i + 2; a.fromBufferAttribute(P, p).applyMatrix4(M); b.fromBufferAttribute(P, q).applyMatrix4(M); d.fromBufferAttribute(P, r).applyMatrix4(M); if (Math.max(a.y, b.y, d.y) < y0 || Math.min(a.y, b.y, d.y) > y1) continue; T.push(a.x, a.y, a.z, b.x - a.x, b.y - a.y, b.z - a.z, d.x - a.x, d.y - a.y, d.z - a.z); } };
    this.scene.updateMatrixWorld(); this.scene.traverseVisible(m => { if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || !m.geometry.attributes.position || m.material.transparent || tanah.has(m)) return; const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const B = g.boundingSphere; c.copy(B.center).applyMatrix4(m.matrixWorld); if (B.radius < .25 || B.radius > 400 || Math.hypot(c.x - S.x, c.z - S.z) > B.radius + R || this.bd.some(e => e.m === m || e.m === m.parent)) return; ambil(m, m.matrixWorld); }); this.seg = new Float32Array(T); const tg = this.tiang = [], ada = new Set(); for (const a of this.w.col.values()) for (const q of a) if (q.r && !ada.has(q) && Math.hypot(q.x - S.x, q.z - S.z) < R) { ada.add(q); tg.push(q); }
  }
  // ada segitiga di antara o dan o + d (d belum dinormalkan)
  kena(ox, oy, oz, dx, dy, dz) { const l2 = dx * dx + dz * dz || 1e-6; for (const c of this.tiang) { const u = clamp(((c.x - ox) * dx + (c.z - oz) * dz) / l2), y = oy + dy * u; if (y < c.y1 + 1.5 && y > c.y0 && Math.hypot(ox + dx * u - c.x, oz + dz * u - c.z) < c.r + .06) return true; } const T = this.seg; for (let i = 0; i < T.length; i += 9) { const ax = T[i + 3], ay = T[i + 4], az = T[i + 5], bx = T[i + 6], by = T[i + 7], bz = T[i + 8], px = dy * bz - dz * by, py = dz * bx - dx * bz, pz = dx * by - dy * bx, D = ax * px + ay * py + az * pz; if (D < 1e-9 && D > -1e-9) continue; const v = 1 / D, tx = ox - T[i], ty = oy - T[i + 1], tz = oz - T[i + 2], u = (tx * px + ty * py + tz * pz) * v; if (u < 0 || u > 1) continue; const qx = ty * az - tz * ay, qy = tz * ax - tx * az, qz = tx * ay - ty * ax, w = (dx * qx + dy * qy + dz * qz) * v; if (w < 0 || u + w > 1) continue; const t = (bx * qx + by * qy + bz * qz) * v; if (t > 0 && t < 1) return true; } return false; }
  // bagian layar yang ketutup benda di depan orangnya, 0 sampai 1
  tutupan(c) {
    const t = this.titik(c), p = V(...t.p), l = V(...t.l), f = l.clone().sub(p), d = f.length(); f.normalize(); const r = V(-f.z, 0, f.x).normalize(), u = V().crossVectors(r, f), h = Math.tan(t.fov * Math.PI / 360) * d * .8, w = h * innerWidth / innerHeight, q = V(); let n = 0; const B = [[0, .1], [0, .75], [-.8, .5], [.8, .5], [0, -.5], [-.8, -.4], [.8, -.4]];
    for (const [x, y] of B) { q.copy(l).addScaledVector(r, x * w).addScaledVector(u, y * h).sub(p).multiplyScalar(.82); if (this.kena(p.x, p.y, p.z, q.x, q.y, q.z)) n += y === .1 ? 2.5 : 1; } return n / (B.length + 1.5);
  }
  hitung(k, u) {
    const L = this.letak(k.S), all = Object.values(this.A), sd = k.sisi, a = this.st.a, e = smooth(0, 1, u), top = L.h, muka = L.y + top * .84; let cx = 0, cz = 0, cy = 0, lb = 0; const near = all.filter(q => !q.nyata); for (const q of near.length ? near : [k.S]) { const p = this.letak(q); cx += p.x; cz += p.z; cy += p.y; lb = Math.max(lb, Math.hypot(p.x - L.x, p.z - L.z)); } const m = near.length || 1; cx /= m; cz /= m; cy /= m; const lawan = near.filter(q => q !== k.S).map(q => this.letak(q)).sort((p, q) => Math.hypot(p.x - L.x, p.z - L.z) - Math.hypot(q.x - L.x, q.z - L.z))[0];
    const R = (l, az, el, h, w, fov = 40) => ({ l, az, el, h, w, fov }), O = y => [cx, cy + y, cz], hd = top / 1.4, g = this.N.skala || 1;
    switch (k.jenis) {
      case 'dekat': return R([L.x, muka - .06, L.z], L.r + sd * .42, .05, lerp(1.02, .92, e) * hd, .86, 34);
      case 'wajah': return R([L.x, muka, L.z], L.r + sd * .2, .02, lerp(.78, .62, e) * hd, .62, 30);
      case 'bahu': if (lawan) { const r = Math.atan2(lawan.x - L.x, lawan.z - L.z); return { ...R([L.x, muka - .1, L.z], r + sd * .36, .1, 1.5, 1.1, 36), min: Math.hypot(lawan.x - L.x, lawan.z - L.z) + 1.1 }; } return R([L.x, muka - .1, L.z], L.r - sd * .5, .06, 1.2, .9, 36);
      case 'dua': return R(O(top * .62), a + sd * lerp(.12, .3, e), .08, 1.75 * hd, Math.max(1.5, lb + 1), 38);
      case 'sisi': return R([L.x, muka - .12, L.z], L.r + sd * lerp(1.15, 1, e), .04, 1.15, .95, 36);
      case 'rendah': return R([L.x, L.y + top * .66, L.z], L.r + sd * .35, lerp(-.2, -.12, e), 1.75, 1.2, 46);
      case 'lebar': return R(O(top * .75), a + sd * lerp(.55, .35, e), .16, 3.2 * g, Math.max(3, lb * 1.7 + 1.6), 42);
      case 'punggung': return R([L.x, muka - .1, L.z], L.r + Math.PI + sd * lerp(.55, .4, e), .1, 2.1, 1.5, 48);
      case 'atas': return R(O(.6), a + sd * lerp(.2, .75, e), lerp(1.25, 1.1, e), lerp(7, 5, e) * g, 4, 42);
      // pembuka
      case 'crane': return R(O(lerp(2.2, top * .7, e)), a + sd * lerp(.9, .25, e), lerp(.75, .1, e), lerp(11, 2.6, e) * g, lerp(6, lb + 1.6, e), 44);
      case 'orbit': return R(O(top * .7), a + sd * lerp(-1.25, .35, e), lerp(.3, .1, e), lerp(4.2, 2.7, e) * g, lb + 1.8, 42);
      case 'geser': { const s = sd * lerp(2.4, 0, e) * g; return { ...R(O(top * .7), a + sd * .15, .07, 2.7 * g, lb + 1.6, 42), geser: s }; }
      case 'jauh': return R(O(lerp(2.6, 1.1, e)), a + sd * .3, lerp(.2, .12, e), lerp(13, 3.2, e) * g, lb + 1.8, 34);
      case 'langit': return { ...R(O(lerp(7, top * .68, e)), a + sd * .25, lerp(-.12, .06, e), 2.8 * g, lb + 1.6, 46), datar: 1 };
      case 'putar': return R(O(.7), a + sd * lerp(2.4, .4, e), lerp(1.3, .3, e), lerp(12, 3.4, e) * g, lb + 2, 42);
      case 'ikut': return R([L.x, muka - .15, L.z], L.r + Math.PI + sd * lerp(.75, .35, e), lerp(.22, .1, e), lerp(3, 2.3, e), 1.8, 50);
      case 'kaki': return R([L.x, L.y + lerp(.15, top * .8, e), L.z], L.r + sd * .5, lerp(.02, .05, e), lerp(.8, 1.5, e), 1.1, 38);
    }
    return R(O(1), a, .1, 3, 3);
  }
  titik(c) { const asp = innerWidth / innerHeight, por = asp < .8, d = Math.max(mata(c.h, c.w, c.fov, asp) * (this.k?.jk || 1), c.min || 0, .85), ce = Math.cos(c.el), l = [c.l[0], c.l[1] - c.h * (por ? .13 : .09), c.l[2]], x0 = l[0] + Math.cos(c.az) * (c.geser || 0), z0 = l[2] - Math.sin(c.az) * (c.geser || 0); return { l: [x0, l[1], z0], p: [x0 + Math.sin(c.az) * ce * d, (c.datar ? Math.min(l[1], this.y + 1.2) : l[1]) + Math.sin(c.el) * d, z0 + Math.cos(c.az) * ce * d], fov: c.fov }; }
  jalurKamera(c) { const t = this.titik(c), k = this.k; let n = this.bebas(...t.l, ...t.p); const lw = k.jenis === 'bahu' ? Object.values(this.A).filter(a => a !== k.S && !a.nyata).sort((p, q) => { const P = this.letak(p), Q = this.letak(q), S = this.letak(k.S); return Math.hypot(P.x - S.x, P.z - S.z) - Math.hypot(Q.x - S.x, Q.z - S.z); })[0] : 0; if (k.jenis === 'dua' || k.jenis === 'lebar') return n; // jangan sampai orang lain berdiri di depan lensa
    const dx = t.l[0] - t.p[0], dz = t.l[2] - t.p[2], q = dx * dx + dz * dz || 1; for (const A of Object.values(this.A)) { if (A === k.S || A === lw || A.nyata) continue; const L = this.letak(A), u = ((L.x - t.p[0]) * dx + (L.z - t.p[2]) * dz) / q; if (u < -.1 || u > .9) continue; const e = Math.hypot(L.x - t.p[0] - dx * u, L.z - t.p[2] - dz * u); if (e < .8) n -= (.8 - e) * .8; } return n; }
  kamera(dt, snap) {
    const k = this.k; if (!k?.S) return; k.t += dt; const c = this.hitung(k, clamp(k.t / k.dur)), t = this.titik(c), W = this.w; if (!c.datar) { const b = this.bebas(...t.l, ...t.p); k.b = snap || k.b === undefined ? b : b < k.b ? b : damp(k.b, b, 2, dt); if (k.b < 1) for (let i = 0; i < 3; i++) t.p[i] = lerp(t.l[i], t.p[i], Math.max(.22, k.b - .04)); }
    const y0 = Math.max(W.hAt(t.p[0], t.p[2]) + .3, W.depth(t.p[0], t.p[2]) > 0 ? W.waterY(t.p[0], t.p[2]) + W.wave(t.p[0], t.p[2]) + .4 : -1e9); t.p[1] = Math.max(t.p[1], y0); const s = Math.sin(U.time.value * .7) * .012; G.cine = { p: V(t.p[0], t.p[1] + s, t.p[2]), l: V(...t.l), fov: t.fov, k: 400 }; if (snap) G.potong?.();
  }
  // === urutan ===
  lanjut() { if (!this.on || !this.siap) return; if (this.i < 0 && this.tt < .5) return; Suara.stop(); this.maju(); }
  lewati() { if (!this.on || !this.siap || this.tutup) return; Suara.stop(); Audio.fx('ui'); this.selesai(); }
  maju() {
    const N = this.N, L = N.l || []; this.i++; this.tt = 0; if (this.i > 0 || L.length) this.jd.classList.add('of'); for (const A of Object.values(this.A)) if (A.jalan || A.q?.dari && !A.tiba) { this.taruh(A, A.x, A.z); A.tiba = 1; A.jalan = 0; A.ch.speed = 0; A.ch.play(A.an); }
    if (this.i >= L.length) { if (N.akhir && !this.akh) { this.akh = 1; this.tx.classList.remove('on'); const [kam, ger, dur, fx] = N.akhir; this.dur = dur || 2; for (const id in ger || {}) { const A = this.A[id]; if (A) { A.ch.play(ger[id]); A.ch.muka.pasang(({ sad: 'sedih', silang: 'usil', pray: 'merem' })[ger[id]] || 'sumringah', 4); } } this.pasangKamera(kam, this.A[Object.keys(ger || {})[0]] || this.utama(), this.dur); this.kamera(0, 1); if (fx) this.efek(fx, 1); return; } return this.selesai(); }
    const [who, t, kam, ger] = L[this.i], A = this.A[who], nama = who === 'aku' ? G.S.name : NI[who]?.n || TOKOH[who]?.n || A?.nama || who, V0 = who === 'aku' ? 'aku' : { id: who, look: A?.ch.look || TOKOH[who]?.look || NI[who]?.look };
    const lama = Suara.bicara(t, V0) || 1; this.dur = Math.max(lama + .6, 1 + t.length * .052); this.tx.querySelector('b').textContent = nama; this.tx.querySelector('p').textContent = t; this.tx.classList.remove('on'); void this.tx.offsetWidth; this.tx.classList.add('on');
    if (A) { const e = rasaTeks(t); A.ch.mimik(e, this.dur + 1); A.ch.ngomong(lama); if (ger || !A.nyata) A.ch.play(ger || (A.an === 'show' ? 'show' : 'talk')); for (const B of Object.values(this.A)) if (B !== A) { if (!B.nyata && B.an === 'idle') B.ch.play('idle'); B.ch.mimik(e === 'ketawa' || e === 'sumringah' ? 'senyum' : e === 'marah' ? 'kaget' : e === 'sedih' ? 'sedih' : 'santai', this.dur); } this.hadapin(A); for (const B of Object.values(this.A)) if (!B.nyata && this.i === 0) B.ry = B.tr ?? B.ry; for (const B of Object.values(this.A)) if (!B.nyata) B.ch.group.rotation.y = B.ry; }
    this.pasangKamera(kam || ['dekat', 'bahu', 'dua'][this.i % 3], A || (N.nyata && !(this.i % 2) ? this.A.aku : this.utama()), this.dur); this.kamera(0, 1);
  }
  selesai(paksa) {
    if (this.tutup) return; this.tutup = 1; this.siap = 0; const f = () => { const d = this.done; this.beres(); d?.(); }; if (this.o.langsung || paksa) f(); else G.ui.wipe(f);
  }
  beres() {
    if (!this.on) return; const P = G.player, a = this.asal, N = this.N; this.on = false; this.tutup = 0; Suara.stop(); this.el.hidden = true; document.body.classList.remove('adg'); this.jd.classList.remove('of'); for (const A of Object.values(this.A || {})) if (!A.nyata) this.scene.remove(A.ch.group); for (const e of this.bd || []) this.scene.remove(e.m); this.A = {}; this.bd = [];
    if (a) { if (!N.nyata) { G.S.t = a.t; P.pos.copy(a.p); this.w.room = a.room; if (G.paksa) G.paksa.cuaca = a.cuaca; P.char.group.visible = a.vis; G.life.od = -1; G.fresh = 1; G.cuaca.id = weather().id; if (N.fest) G.life.festSync(); } G.cine = a.cine; } this.asal = null; G.ui.open = false; P.lk = null; P.cs = 1; G.instan?.(); if (!N.nyata || N.m) G.setMusic(); G.relock?.();
  }
  // simpanan harus dari keadaan asli, bukan dari panggung
  sebentar(f) { const a = this.asal; if (!this.on || !a || this.N.nyata) return f(); const P = G.player, S = G.S, t = S.t, p = P.pos.clone(); S.t = a.t; P.pos.copy(a.p); try { return f(); } finally { S.t = t; P.pos.copy(p); } }
  efek(k, sekali) {
    const s = this.st, n = -Math.sin(s.a), c = -Math.cos(s.a), F = G.fx; if (k === 'confetti') { F.confetti(V(s.x, this.y, s.z)); if (sekali) Audio.fx('cheer'); } if (k === 'hati') F.hearts(V(s.x, this.y, s.z)); if (k === 'kembang') { const d = 60 + Math.random() * 30, q = (Math.random() - .5) * 50; F.burst(s.x + n * d + c * q, this.y + 20 + Math.random() * 14, s.z + c * d - n * q, [['#ff5a3a', '#ffd27a'], ['#6ad0ff', '#ffffff'], ['#ff7ad0', '#ffe04a'], ['#8aff7a', '#fff6c0']][Math.floor(Math.random() * 4)]); Audio.fx('boom', .5); }
    if (k === 'lentera') { const e = this.bd.length; this.benda('lentera', (Math.random() - .5) * 9, -3 - Math.random() * 7, {}); this.bd[e].naik = .35 + Math.random() * .4; }
  }
  update(dt) {
    const N = this.N; if (!this.siap) { if (this.A) for (const A of Object.values(this.A)) A.ch.update(dt); return; } this.tt += dt; this.f += dt; const S = this.st;
    if (N.agenda && G.agenda.g[N.agenda]) G.agenda.g[N.agenda].visible = true; if (N.agenda === 'malam') G.pasar.g.visible = true; for (const e of G.kerja.L) e.m.visible = false;
    if (!N.nyata) { G.player.char.group.visible = false; for (const id in G.life.people) { const p = G.life.people[id]; if (this.A[id] || dist2(p.pos.x, p.pos.z, S.x, S.z) < 3.6) p.char.group.visible = false; } for (const w of G.life.walkers) if (dist2(w.pos.x, w.pos.z, S.x, S.z) < 4) w.char.group.visible = false; for (const e of G.life.ramai.extras) if (e.ch && dist2(e.ch.group.position.x, e.ch.group.position.z, S.x, S.z) < 2.6) e.ch.group.visible = false; for (const c of G.life.ramai.cars || []) if (c.m && dist2(c.m.position.x, c.m.position.z, S.x, S.z) < 9) c.m.visible = false; const q = G.life.pet; if (q && dist2(q.group.position.x, q.group.position.z, S.x, S.z) < 3) q.group.visible = false; }
    for (const A of Object.values(this.A)) { if (A.nyata) { if (A.ch === G.player.char || N.gerak) A.ch.update(dt); continue; } if (A.q.dari && !A.tiba) { const d = Math.hypot(A.x - A.cx, A.z - A.cz), v = Math.max(1.1, Math.hypot(A.x - A.q.dari[0], A.z - A.q.dari[1]) / Math.max(1, this.dur - .6)); if (d < v * dt + .02) { A.tiba = 1; A.jalan = 0; A.ch.speed = 0; this.taruh(A, A.x, A.z); A.ch.play(A.an); this.hadapin(null); } else { A.jalan = 1; A.ry = dampAng(A.ry, this.arah(A, A.x, A.z), 10, dt); this.taruh(A, A.cx + (A.x - A.cx) / d * v * dt, A.cz + (A.z - A.cz) / d * v * dt); A.ch.speed = v; A.ch.play('walk'); } } else if (A.tr !== undefined) A.ry = dampAng(A.ry, A.tr, 6, dt); A.ch.group.rotation.y = A.ry; A.ch.update(dt); }
    for (const e of this.bd) { if (e.tangan && e.A) { const h = e.A.ch.hand('R', V(0, 0, 0)); if (e.dua) { h.add(e.A.ch.hand('L', V(0, 0, 0))).multiplyScalar(.5); h.y += e.k === 'piala' || e.k === 'lentera' ? -.2 : .05; } else if (e.k === 'piala') h.y -= .08; e.m.position.copy(h); e.m.rotation.y = e.A.ry + (e.dua ? Math.PI / 2 : 0); if (e.k === 'joran') e.m.rotation.set(-1.1, e.A.ry, 0, 'YXZ'); } if (e.naik) { e.m.position.y += e.naik * dt; e.m.rotation.y += dt * .2; } }
    if (N.fx && (this.fxT -= dt) < 0) { this.fxT = ({ kembang: .8, lentera: 1.1, hati: 3, confetti: 2.5 })[N.fx] || 2; this.efek(N.fx); }
    this.kamera(dt); if (this.tt > this.dur) this.maju();
  }

  // === yang manggil ===
  cerita(i, bab, done) { const c = STORY[i], n = CERITA[i], l = (c.intro || []).map(([w, t], j) => { const id = w === '*' ? 'aku' : Object.keys(NI).find(k => NI[k].n === w) || w; return [id, t, n.g?.[j]?.[0], n.g?.[j]?.[1]]; }); this.main({ ...n, l, judul: bab ? ['BAB ' + c.ch, c.t] : null }, done); }
  tandai(k) { (G.S.adg ||= {})[k] = G.S.day; }
  festival(id, done) { this.main({ ...FESTIVAL[id], judul: ['FESTIVAL', FESTIVAL[id].n] }, done); }
  mingguan(id, done) { const a = G.agenda.info(id); if (!a || a.x === undefined) return done?.(); this.main({ ...MINGGUAN[id], agenda: id, tetap: id === 'malam' ? { x: a.x, z: a.z, a: Math.PI / 2 } : { x: a.x, z: a.z + 3.5, a: 0 }, j: clamp(hour(), a.j[0] + .2, Math.min(a.j[1], 23) - .3), judul: ['ACARA MINGGUAN', a.n] }, done); }
  // festival dan pasar malam: muncul sekali, waktu pemain lagi santai di luar
  cek(dt, bebas) {
    if ((this.ct -= dt) > 0 || !bebas) return; this.ct = 1; const S = G.S, P = G.player; if (this.w.room || P.mode !== 'foot' || P.swim || P.pin || G.story.busy || G.begal?.aktif || S.story < 2) return; const f = G.festHari?.(), d = S.adg ||= {};
    if (f && FESTIVAL[f.id] && d['f:' + f.id] !== S.day && hour() >= FESTIVAL[f.id].mulai && hour() < 23) { this.tandai('f:' + f.id); return this.festival(f.id); }
    if (G.pasar?.dekat && !d['a:malam'] && G.agenda.info('malam').x !== undefined) { this.tandai('a:malam'); this.mingguan('malam'); }
  }
  pemainLomba(C) { const n = { aku: G.player.char }; C.ppl.forEach(p => { n[p.name === 'Ren' ? 'ren' : p.name] = p.ch; }); return n; }
  lomba(C) {
    const P = G.player; P.sync(); const c = C.c, V0 = VENUES[c.venue], k = 'l:' + (c.duel ? 'duel' : c.cup || c.venue), baru = (G.S.adg ||= {})[k] === undefined, g = P.char.group.getWorldPosition(V(0, 0, 0)); this.tandai(k); C.tahan = 1; const n = this.pemainLomba(C); let mc = null; const pembawa = V0.boat ? 'radio' : V0.town === 'kota' ? 'nat' : 'aki';
    if (C.stage) { mc = new Char(NI[pembawa].look, true); const s = C.stage, x = s.x + Math.sin(s.a) * 2.2, z = s.z + Math.cos(s.a) * 2.2; mc.group.position.set(x, this.w.ground(x, z), z); mc.group.rotation.y = s.a; this.scene.add(mc.group); C.obj.push(mc.group); (C.crowd ||= []).push(mc); C.mc = mc; n[pembawa] = mc; }
    const N = lombaBuka(c, { baru, lawan: C.ppl.some(p => p.name === 'Ren') ? 'ren' : C.ppl[0]?.name, pembawa, hab: V0.hab }); this.main({ ...N, mulai: 'aku', nyata: n, panggung: { x: g.x, y: g.y, z: g.z, a: P.ry } }, () => { C.tahan = 0; }, { langsung: 1 });
  }
  juara(b, rank, done) { const C = G.contest, c = C.c, V0 = VENUES[c.venue], n = this.pemainLomba(C), P = G.player, pembawa = V0.boat ? 'radio' : V0.town === 'kota' ? 'nat' : 'aki', w = b[0], id = w.me ? 'aku' : w.name === 'Ren' ? 'ren' : w.name; if (C.mc) { n[pembawa] = C.mc; const s = C.stage, f = [Math.sin(s.a), Math.cos(s.a)], r = [Math.cos(s.a), -Math.sin(s.a)], x = s.x + f[0] * 3.6 - r[0] * 3.6, z = s.z + f[1] * 3.6 - r[1] * 3.6; C.mc.group.position.set(x, this.w.ground(x, z), z); C.mc.group.rotation.y = s.a + .4; } const g = n[id].group.getWorldPosition(V(0, 0, 0)); if (rank > 3 && !C.stage) P.char.play('clap'); this.main({ ...lombaTutup(c, { rank, juara: id, nama: w.me ? G.S.name : w.name, pembawa }), mulai: id, nyata: n, panggung: { x: g.x, y: g.y, z: g.z, a: C.stage ? C.stage.a : P.ry } }, done, { langsung: 1 }); }
}
