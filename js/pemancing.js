// Pemancing lain: datang jalan kaki atau naik perahu, nyari tempat, mancing, kadang dapat ikan kadang lepas, terus pulang.
import * as THREE from 'three';
import { FI } from './data.js';
import { TAU, angDiff, clamp, damp, dampAng, dist2, rng, kg, U } from './util.js';
import { G } from './core.js';
import { Char, SKINS, HAIRC, HAIRS } from './char.js';
import { Angler, pickFish } from './fishing.js';
import { boatMesh, tempatMancing } from './models.js';
import { COAST, LAKE, CITY } from './world.js';
import { Audio } from './audio.js';

const DARAT = ['kali', 'danau', 'pantai', 'kanal', 'dermaga', 'gunung'], HAB = { dermaga: 'pantai' }, UMPAN = ['cacing', 'udang', 'adonan', 'lure'], pilih = a => a[Math.floor(Math.random() * a.length)];
const KATA = { dapat: ['Dapat {f}! {w}!', 'Nah, {f}!', 'Wih, {f} {w}!'], lepas: ['Yah, lepas...', 'Aduh, kabur!', 'Dikit lagi, padahal.'], pulang: ['Udah cukup, pulang dulu.', 'Lumayan buat makan malam.', 'Besok ke sini lagi, ah.'], kosong: ['Lagi nggak hoki. Pulang, deh.'], datang: ['Permisi, ikut mancing, ya.', 'Semoga hoki hari ini.'] };

export class Pemancing {
  constructor(scene, w, T) {
    this.scene = scene; this.w = w; this.L = []; this.t = 0; this.nx = 6; this.nb = 14; const r = rng(417), S = this.S = [];
    this.looks = Array.from({ length: 36 }, (_, i) => { const g = i % 3 === 1 ? 'f' : 'm'; return { g, skin: r.pick(SKINS), hair: HAIRS[g][i % 5], hc: i % 7 === 5 ? '#d8d6d2' : HAIRC[i % 5], top: r.pick(['rompi', 'kaos', 'hoodie', 'garis', 'rompi', 'varsity']), topC: r.pick(['#5f7a52', '#2b5f8c', '#c8321e', '#e8c36a', '#1f6f5a', '#c8653a']), bottom: r.pick(['kargo', 'jeans', 'jogger', 'pendek']), hat: r.pick(['ember', 'topi', 'ember', 'tidak']), shoes: r.pick(['boots', 'sneaker']), h: r.range(.94, 1.05), w: r.range(.94, 1.12), ...(i % 7 === 5 ? { age: .8 } : {}) }; });
    for (const v of DARAT) T.slots(v, 30).forEach((s, i) => { const q = { x: s.x, y: w.ground(s.x, s.z, 1e9), z: s.z }; w.collide(q, .3); if (i % 2 || dist2(q.x, q.z, s.x, s.z) > .05) return; S.push({ x: s.x, z: s.z, a: s.a, hab: HAB[v] || v }); });
    // tempat perahu: tengah danau dan laut sepanjang pantai
    for (const [a, b] of [[.4, .6], [2.3, .5], [4.1, .62], [5.3, .42]]) S.push({ x: LAKE.x + Math.cos(a) * LAKE.a * b, z: LAKE.z + Math.sin(a) * LAKE.b * b, hab: 'danau', p: 'sampan' });
    for (let x = -620, i = 0; x < 480; x += 62, i++) { const z = (x > CITY.x0 - 20 && x < CITY.x1 ? CITY.z1 : COAST(x)) + [46, 82, 60, 120][i % 4]; if (w.depth(x, z) > 1.3) S.push({ x, z, hab: z > COAST(x) + 48 ? 'laut' : 'pantai', p: i % 3 === 2 ? 'speed' : 'motor' }); }
  }
  // badan yang nggak boleh ditembus pemain
  badan() { const o = this.bd ||= []; o.length = 0; for (const v of this.L) if (!v.bt) o.push(v.ch.group.position); return o; }
  perahuDi(x, z, r = 1) { return this.L.some(v => v.bt && dist2(x, z, v.bx, v.bz) < v.bt.L * .42 + r); }
  orang() { for (let i = 0; i < 20; i++) { const n = Math.floor(Math.random() * this.looks.length); if (!this.L.some(v => v.n === n)) return n; } return 0; }
  bikin(s, st) {
    const n = this.orang(), ch = new Char(this.looks[n]), v = { s, n, ch, st, t: 0, x: s.x, z: s.z, k: n, anim: 'fish', dapat: 0, mau: 1 + Math.floor(Math.random() * 3), lama: 0, maks: 110 + Math.random() * 150, g: 5 + Math.random() * 26, kecil: 0 };
    v.an = new Angler(this.scene, this.w, ch, pilih(['kampung', 'sakura', 'bambu', 'take'])); v.an.yaw = s.a || 0; this.scene.add(ch.group); const u = G.sosial.diri('p' + n, this.looks[n], s.x > 70); v.org = { id: 'p' + n, kind: 'diam', ref: v, ch, pos: ch.group.position, d: 9, n: u.n, pg: u.pg, kota: u.kota };
    if (s.p) { v.bt = boatMesh(s.p); v.bx = s.x; v.bz = s.z; v.br = Math.random() * TAU; v.bv = 0; this.scene.add(v.bt.group); } this.L.push(v); return v;
  }
  buang(v) { this.scene.remove(v.ch.group); if (v.bt) this.scene.remove(v.bt.group); v.an.dispose(); this.L.splice(this.L.indexOf(v), 1); }
  bersih() { while (this.L.length) this.buang(this.L[0]); for (const s of this.S) s.in = 0; }
  // langsung lagi mancing: buat yang baru kelihatan dari jauh
  isi(s) { const v = this.bikin(s, 'mancing'); v.kecil = 1; v.lama = Math.random() * 80; if (v.bt) this.berdiri(v); else { v.ch.group.position.set(s.x, this.w.ground(s.x, s.z, 1e9), s.z); v.ch.group.rotation.y = s.a; v.an.jarak(); } v.an.st = 'wait'; return v; }
  // arah datang atau pulang yang jalannya kebuka
  jalur(s) {
    const W = this.w, P = G.player.pos; for (let i = 0; i < 26; i++) { const a = s.a + Math.PI + (Math.random() - .5) * (1.4 + i * .09), D = 26 - i * .6, sx = Math.sin(a), sz = Math.cos(a); if (dist2(s.x + sx * D, s.z + sz * D, P.x, P.z) < 12) continue; let y = W.ground(s.x, s.z, 1e9), ok = 1; for (let t = .5; t <= D; t += .5) { const x = s.x + sx * t, z = s.z + sz * t, g = W.ground(x, z, y + .8), q = { x, y: g, z }; if (W.depth(x, z) > 0 && g < W.waterY(x, z) + .1 || Math.abs(g - y) > .42) { ok = 0; break; } W.collide(q, .3); if (dist2(q.x, q.z, x, z) > .12) { ok = 0; break; } y = g; } if (ok) return [s.x + sx * D, s.z + sz * D]; } return null;
  }
  jalurAir(s) { const W = this.w; for (let i = 0; i < 20; i++) { const a = Math.random() * TAU, D = s.hab === 'danau' ? 20 : 60; let ok = 1; for (let t = 2; t <= D; t += 2) { const x = s.x + Math.sin(a) * t, z = s.z + Math.cos(a) * t; if (W.depth(x, z) < 1 || W.solidAt(x, .8, z) || this.L.some(v => v.bt && v.s !== s && dist2(x, z, v.bx, v.bz) < 7)) { ok = 0; break; } } if (ok) return [s.x + Math.sin(a) * D, s.z + Math.cos(a) * D]; } return null; }
  datang(s) {
    const q = s.p ? this.jalurAir(s) : this.jalur(s); if (!q) return null; const v = this.bikin(s, 'datang');
    if (v.bt) { v.bx = q[0]; v.bz = q[1]; v.br = Math.atan2(s.x - q[0], s.z - q[1]); this.duduk(v); } else { v.ch.group.position.set(q[0], this.w.ground(q[0], q[1], 1e9), q[1]); v.ch.group.rotation.y = Math.atan2(s.x - q[0], s.z - q[1]); } return v;
  }
  duduk(v) { const b = v.bt, g = v.ch.group; b.group.add(g); g.position.set(...b.seat); g.rotation.set(0, 0, 0); v.ch.pegang = b.pegang; v.ch.duduk = b.duduk; v.ch.play(b.anim); v.an.sembunyi(); }
  berdiri(v) { const t = tempatMancing(v.bt, [.9, -.9, 2.4, -2.4][v.n % 4]); v.sp = t.p; v.an.yaw = v.br + t.rel; v.ch.pegang = null; v.ch.duduk = 0; this.scene.add(v.ch.group); v.ch.group.rotation.set(0, v.an.yaw, 0); v.ch.speed = 0; this.ikut(v, 0); v.an.jarak(); }
  ikut(v, dt) { const b = v.bt, W = this.w, y = W.waterY(v.bx, v.bz) + W.wave(v.bx, v.bz), t = U.time.value + v.n; b.group.position.set(v.bx, y, v.bz); b.group.rotation.set(Math.sin(t * .9) * .015, v.br, Math.sin(t * 1.2) * .025, 'YXZ'); if (v.sp && v.st === 'mancing') { const s = Math.sin(v.br), c = Math.cos(v.br), q = v.sp; v.ch.group.position.set(v.bx + c * q[0] + s * q[2], y + q[1], v.bz - s * q[0] + c * q[2]); } }
  layar(v, x, z, dt) {
    const b = v.bt, dx = x - v.bx, dz = z - v.bz, l = Math.hypot(dx, dz), top = b.D.v * .55; v.br = dampAng(v.br, Math.atan2(dx, dz), 1.4, dt); const P = G.player, halang = P.mode === 'boat' && dist2(v.bx + Math.sin(v.br) * 5, v.bz + Math.cos(v.br) * 5, P.pos.x, P.pos.z) < 6; v.bv = damp(v.bv, halang ? 0 : Math.min(top, l * .6 + .3) * clamp(1.3 - Math.abs(angDiff(v.br, Math.atan2(dx, dz))), .15, 1), 1.6, dt); v.bx += Math.sin(v.br) * v.bv * dt; v.bz += Math.cos(v.br) * v.bv * dt;
    if (b.oars) { const q = b.oq = (b.oq || 0) + dt * 3; b.oars.forEach((o, i) => { const m = i ? -1 : 1; o.rotation.set(0, m * Math.cos(q) * -.46, m * Math.max(-.12, -Math.sin(q)) * .26); }); v.ch.speed = 1; v.ch.ayun = -Math.cos(q); } if ((v.rp = (v.rp || 0) - dt) < 0 && v.bv > .8) { v.rp = .22; this.w.ripple(v.bx - Math.sin(v.br) * b.L * .5, v.bz - Math.cos(v.br) * b.L * .5, clamp(v.bv / 8, .3, .9)); } return l < 1.2;
  }
  langkah(v, x, z, dt, sp) {
    const p = v.ch.group.position, W = this.w, dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz); if (l < .3) return 1; const s = Math.min(l, sp * dt), nx = dx / l, nz = dz / l, ox = p.x, oz = p.z, k = v.ksT > 0 ? v.ks : 0; v.ksT = (v.ksT || 0) - dt; const ax = nx * (k ? .35 : 1) + nz * k * .94, az = nz * (k ? .35 : 1) - nx * k * .94; p.x += ax * s; p.z += az * s; W.collide(p, .3);
    const pl = G.player; if (pl.mode === 'foot') { const ex = p.x - pl.pos.x, ez = p.z - pl.pos.z, e = Math.hypot(ex, ez); if (e < .62 && e > .01) { p.x = pl.pos.x + ex / e * .62; p.z = pl.pos.z + ez / e * .62; } } if (W.depth(p.x, p.z) > .3 && W.ground(p.x, p.z, p.y + .8) < W.waterY(p.x, p.z)) { p.x = ox; p.z = oz; }
    if (nx * (p.x - ox) + nz * (p.z - oz) < s * .5) { v.mk = (v.mk || 0) + dt; if (!(v.ksT > 0) && v.mk > .25) { v.ks = -(v.ks || 1); v.ksT = 1.2; } } p.y = damp(p.y, W.ground(p.x, p.z, p.y + .8), 16, dt); v.ch.group.rotation.y = dampAng(v.ch.group.rotation.y, Math.atan2(ax, az), 6, dt); v.ch.speed = sp; v.ch.play('walk'); return 0;
  }
  kata(v, k, f) { if (v.d > 13 || G.ui.open || G.contest) return; v.org.d = v.d; G.sosial.kata(v.org, pilih(KATA[k]).replace('{f}', f ? FI[f.id].n.toLowerCase() : '').replace('{w}', f ? kg(f.w) : ''), 2.6); }
  pulang(v, buru) { const q = v.bt ? this.jalurAir(v.s) : this.jalur(v.s); if (!q) { if (v.d > 34 || buru) this.buang(v); else { v.maks += 30; v.mau++; } return; } v.ke = q; v.st = 'pulang'; v.t = 0; v.buru = buru; if (v.bt) this.duduk(v); else { v.an.sembunyi(); v.ch.play('wave'); this.kata(v, v.dapat ? 'pulang' : 'kosong'); } }
  update(dt, P, h, badai, q, lomba) {
    if (this.w.room || lomba) { if (this.L.length) this.bersih(); return; } const R = [55, 66, 80, 95][q], RB = R + 65, kota = P.x > CITY.x0 - 30, buka = h > 5 && h < (kota ? 23 : 20.5) && !badai;
    if ((this.t -= dt) < 0) {
      this.t = .5; const mx = [5, 7, 9, 11][q], mb = [2, 3, 4, 4][q]; let n = 0, b = 0; for (const v of this.L) v.bt ? b++ : n++; const kosong = s => !this.L.some(v => dist2(v.s.x, v.s.z, s.x, s.z) < (s.p ? 14 : 4.5)) && dist2(s.x, s.z, P.x, P.z) > (s.p ? 14 : 3);
      const dekat = []; for (const s of this.S) { const d = dist2(s.x, s.z, P.x, P.z), di = d < (s.p ? RB : R); if (di && !s.in && buka && kosong(s) && (s.p ? b < mb : n < mx) && Math.random() < (s.p ? .6 : .42)) { this.isi(s); s.p ? b++ : n++; } s.in = di; if (di) dekat.push(s); }
      this.nx -= .5; this.nb -= .5; if (buka && this.nx < 0) { this.nx = 9 + Math.random() * 12; const l = dekat.filter(s => !s.p && dist2(s.x, s.z, P.x, P.z) < 48 && kosong(s)); if (l.length && n < Math.min(mx, 2 + Math.ceil(dekat.length * .5))) { const v = this.datang(pilih(l)); if (!v) this.nx = 2; } } if (buka && this.nb < 0) { this.nb = 22 + Math.random() * 20; const l = dekat.filter(s => s.p && kosong(s)); if (l.length && b < mb) this.datang(pilih(l)); }
      for (const v of [...this.L]) if (dist2(v.s.x, v.s.z, P.x, P.z) > (v.bt ? RB : R) + 25) this.buang(v); else if (!buka && v.st === 'mancing' && v.an.st === 'wait') this.pulang(v, 1);
    }
    for (const v of [...this.L]) {
      const c = v.ch, g = c.group; v.t += dt; v.d = v.bt ? dist2(v.bx, v.bz, P.x, P.z) : dist2(g.position.x, g.position.z, P.x, P.z); v.kecil = Math.min(1, v.kecil + dt * 3); const sk = v.bye ? Math.max(.01, 1 - v.bye * 3) : Math.max(.01, v.kecil); v.ch.kecil = sk;
      if (v.st === 'datang') { if (v.bt) { this.ikut(v, dt); if (v.t > 90) { this.buang(v); continue; } if (this.layar(v, v.s.x, v.s.z, dt)) { v.st = 'mancing'; v.t = 0; this.berdiri(v); v.an.st = 'cast'; v.an.t = 0; } } else { const e = this.langkah(v, v.s.x, v.s.z, dt, v.mk > 9 ? 2.2 : 1.45); v.an.bawa(); if (e) { v.hadap = 1; c.speed = 0; c.play('idle'); g.rotation.y = dampAng(g.rotation.y, v.s.a, 7, dt); if (Math.abs(angDiff(g.rotation.y, v.s.a)) < .06) { v.st = 'mancing'; v.an.yaw = v.s.a; g.rotation.y = v.s.a; v.an.jarak(); v.an.st = 'cast'; v.an.t = 0; if (Math.random() < .5) this.kata(v, 'datang'); } } else if (v.t > 60) { this.buang(v); continue; } } }
      else if (v.st === 'mancing') {
        v.lama += dt; if (v.bt) this.ikut(v, dt); const A = v.an, st = A.st; A.update(dt); if (st !== A.st) { if (A.st === 'show') { v.dapat++; this.kata(v, 'dapat', A.f); if (v.d < 25) { Audio.fx('splash', clamp(1 - v.d / 25) * .5); G.fx.splash(A.bob.position, .5); } } if (A.st === 'lepas') this.kata(v, 'lepas'); }
        if (A.st === 'wait') { if (v.dapat >= v.mau || v.lama > v.maks) { if (A.t > 1.5) this.pulang(v); } else if ((v.g -= dt) < 0) { v.g = 12 + Math.random() * 28; const f = pickFish(v.s.hab, pilih(UMPAN) + '.amis.tidak', { luck: 0, deep: !!v.bt, maxPow: v.bt ? 30 : 12 }); if (f && f.id !== 'sepatu') { A.lolos = Math.random() < .3; A.hook(f); } } }
      } else if (v.st === 'pulang') {
        if (v.bt) { this.ikut(v, dt); if (this.layar(v, v.ke[0], v.ke[1], dt) || v.t > 70) { this.buang(v); continue; } } else if (v.t > 1.3) { const e = this.langkah(v, v.ke[0], v.ke[1], dt, v.buru ? 3 : 1.5); v.an.bawa(); if (e || v.t > 50 || v.bye) { v.bye = (v.bye || 0) + dt; if (v.bye > .32) { this.buang(v); continue; } } } else v.an.bawa();
      }
      if (!v.bt) g.scale.setScalar(sk); g.visible = v.d < (v.bt ? 260 : 130); if (v.d > (v.bt ? 150 : 110)) v.an.sembunyi(); if (g.visible) c.update(dt);
    }
  }
}
