// Karakter: satu mesh berkulit tulang, bentuknya dari body.js, geraknya diatur di sini.
import * as THREE from 'three';
import { clamp, lerp, smooth, damp, angDiff, TAU } from './util.js';
import { charGeo, B, D, shoulder, topOf, botOf, farGeo, naik } from './body.js';
import { clothMat } from './cloth.js';
import { GERAK } from './gerak-data.js';
import { Muka, Rangka } from './muka.js';

export { B };
export const SKINS = ['#ffd2c0', '#fdbda0', '#e8a07a', '#bd7850', '#7f4c30'], HAIRC = ['#1d1614', '#4a2a1a', '#8a4722', '#c8581a', '#e8b04a', '#c83a5a', '#4a3aff', '#d8d6d2'];
export const HAIRS = { m: ['spiky', 'pendek', 'belah', 'cepak', 'ikal'], f: ['ponytail', 'bob', 'panjang', 'twintail', 'bun'] };
export const HAIRN = { pendek: 'Pendek', spiky: 'Spiky', belah: 'Belah pinggir', cepak: 'Cepak', ikal: 'Ikal', ponytail: 'Ekor kuda', bob: 'Bob', panjang: 'Panjang', twintail: 'Kuncir dua', bun: 'Cepol', botak: 'Botak' };
const BIND = [[0, .56, 0, -1], [0, .64, 0, 0], [0, .75, 0, 1], [0, .93, 0, 2], [0, .98, 0, 3]], N = 21, SC = 1.13;
const gcache = new Map(); const _q = new THREE.Quaternion(), _e = new THREE.Euler();
export const warm = L => { const k = JSON.stringify({ ...L, h: 0 }) + false; if (!gcache.has(k)) gcache.set(k, charGeo(L, false)); const g = gcache.get(k); g.userData.far ||= farGeo(g); };
export class Char {
  constructor(look, hi = false) { this.hi = hi; this.group = new THREE.Group(); this.tgt = new Float32Array(N * 3); this.cur = new Float32Array(N * 3); this.off = [0, 0, 0]; this.offC = [0, 0, 0]; this.t = Math.random() * 10; this.ph = 0; this.anim = 'idle'; this.speed = 0; this.k = 12; this.muka = new Muka(); this.lookY = 0; this.setLook(look); }
  setLook(L) {
    this.asli = L; if (this.jas) L = Char.berjas(L, this.jas); this.look = L; if (this.mesh) { this.group.remove(this.mesh); if (this.own) { this.geo.userData.far?.dispose(); this.geo.dispose(); } }
    const f = L.g === 'f', W = L.w || 1, sw = shoulder(L), hx = D.HX * Math.sqrt(W), ax = D.AX * Math.sqrt(W), sp = Math.sin(D.PHI), cp = Math.cos(D.PHI), bd = L.bd, nk = y => bd ? naik(y, bd) : y, ak = bd?.arm || 1, a = (s, t) => [s * (sw * (bd?.sho || 1) + t * ak * sp), nk(D.SY) - t * ak * cp, 0], up = nk(D.SY) - D.SY;
    this.HY = nk(D.HY); this.L1 = this.HY - nk(D.KY); this.L2 = nk(D.KY) - D.AY; this.LEG = this.L1 + this.L2; this.lk = this.LEG / (D.HY - D.AY);
    const defs = [...BIND.map(b => [b[0], nk(b[1]), b[2], b[3]]), [...a(1, 0), 2], [...a(1, D.UA), 5], [...a(1, D.UA + D.FA), 6], [...a(-1, 0), 2], [...a(-1, D.UA), 8], [...a(-1, D.UA + D.FA), 9], [hx, nk(D.HY), 0, 0], [(hx + ax) / 2, nk(D.KY), 0, 11], [ax, D.AY, 0, 12], [-hx, nk(D.HY), 0, 0], [-(hx + ax) / 2, nk(D.KY), 0, 14], [-ax, D.AY, 0, 15], [0, D.EY + up, D.EZ, 4], [0, up + D.HC + .06, -.17, 4], [0, up + D.HC - .1, .15, 4], [0, up + D.HC + .085, .15, 4]];
    // lengan dipahat terbuka 34 derajat, jadi tulangnya diputar segitu waktu dipasang
    const inv = [new THREE.Quaternion(), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, D.PHI)), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -D.PHI))]; this.bones = defs.map(() => new THREE.Bone()); defs.forEach((d, i) => { const p = d[3] < 0 ? [0, 0, 0] : defs[d[3]], v = new THREE.Vector3(d[0] - p[0], d[1] - p[1], d[2] - p[2]); if (i === 6 || i === 7) v.applyQuaternion(inv[2]); if (i === 9 || i === 10) v.applyQuaternion(inv[1]); this.bones[i].position.copy(v); if (i === 5) this.bones[i].quaternion.copy(inv[1]); if (i === 8) this.bones[i].quaternion.copy(inv[2]); if (d[3] >= 0) this.bones[d[3]].add(this.bones[i]); }); this.rest = this.bones.map(b => b.position.clone());
    const hi = !!this.hi, key = JSON.stringify({ ...L, h: 0 }) + hi; let geo = gcache.get(key); this.own = false; if (!geo) { geo = charGeo(L, hi); if (gcache.size < 90) gcache.set(key, geo); else this.own = true; }
    this.geo = geo; this.isFar = false; const m = new THREE.SkinnedMesh(geo, clothMat(topOf(L), botOf(L), hi)); m.add(this.bones[0]); this.bones[0].updateMatrixWorld(true); m.bind(new Rangka(this.bones, this.muka), new THREE.Matrix4()); m.castShadow = true; m.receiveShadow = true; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .7, 0), 1.5); this.mesh = m; const s = (L.h || 1) * (f ? .975 : 1) * SC; m.scale.setScalar(s); this.hs = bd ? bd.hd : L.kid ? 1.12 : (L.age || 0) > .3 ? .93 : 1; this.bones[4].scale.set(this.hs * (bd?.fx || 1), this.hs * (bd?.fy || 1), this.hs); this.scale = s; { const l = (D.UA + D.FA) * ak * s, d0 = .357, dh = (nk(D.SY) - nk(.56)) * s - .367; this.grip = [2 * Math.acos(clamp(d0 / l, 0, .99)), clamp(dh / d0, -.4, .5), clamp((d0 - l) * 2.6, 0, .3)]; } this.top = (1.02 + up + .36 * this.hs) * s; this.muka.naik = D.HC + up; this.group.add(m);
  }
  // dari jauh pakai bentuk ringan dan tanpa bayangan
  lod() { if (this.hi || (this.lc = (this.lc || 0) + 1) % 10 !== 1) return; this.group.updateWorldMatrix(true, false); const e = this.group.matrixWorld.elements, d = Math.hypot(e[12] - Char.eye.x, e[13] - Char.eye.y, e[14] - Char.eye.z), far = d > Char.dekat * (this.isFar ? .87 : 1), m = this.mesh; if (far !== !!this.isFar || m.geometry === undefined) { this.isFar = far; if (far && !this.geo.userData.far) this.geo.userData.far = farGeo(this.geo); m.geometry = far ? this.geo.userData.far : this.geo; } m.castShadow = d < Char.dekat * 2.4; m.visible = d < 130; }
  hand(s = 'R', out = new THREE.Vector3()) { return this.bones[s === 'R' ? B.haR : B.haL].getWorldPosition(out).add(_v.set(0, -.05, 0)); }
  set(b, x = 0, y = 0, z = 0) { const i = b * 3; this.tgt[i] = x; this.tgt[i + 1] = y; this.tgt[i + 2] = z; }
  play(a, once = 0) { if (this.anim !== a) { this.anim = a; this.at = 0; } this.once = once; }
  // kaki dihitung dari posisi telapak (z depan, y tinggi mata kaki, pt jinjit), jadi telapaknya napak dan nggak nyeret
  foot(b, z, y, pt = 0, hy = this.HY, tilt = 0, yaw = 0, side = 0) {
    const L1 = this.L1, L2 = this.L2, LEG = this.LEG, dy = hy - y, d = clamp(Math.hypot(z, dy), .1, LEG - .0015), f = Math.atan2(z, dy), a = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), k = Math.PI - Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
    this.set(b, -(f + a) - tilt, yaw, side); this.set(b + 1, k); this.set(b + 2, pt + f + a - k);
  }
  // gerakan dari Blender: p fase 0..1, w bobot. Hasilnya ditambahin ke target tulang dan geseran pinggul
  ambil(n, p, w = 1, siklus = true) {
    if (w < .002) return; const A = GERAK[n], N = A.length, f = siklus ? (p - Math.floor(p)) * N : clamp(p) * (N - 1), i = Math.min(N - 1, Math.floor(f)), a = A[i], b = A[siklus ? (i + 1) % N : Math.min(N - 1, i + 1)], q = f - i, T = this.tgt, o = this.off;
    for (let c = 0; c < 3; c++) o[c] += lerp(a[c], b[c], q) * w; for (let k = 0; k < 12; k++) { const j = (k < 11 ? k : B.tail) * 3; for (let c = 0; c < 3; c++) T[j + c] += lerp(a[3 + k * 3 + c], b[3 + k * 3 + c], q) * w; }
  }
  // lengan direnggangin dari badan, siku nekuk santai, dan ngikut napas
  lega(w, t, go = 0) { const T = this.tgt, n = Math.sin(t * 1.7) * .025; for (const [u, s] of [[B.uaL, 1], [B.uaR, -1]]) { T[u * 3 + 2] += s * (.24 + n) * w; T[u * 3] += .05 * w * (1 - go); T[u * 3 + 3] -= (.3 - go * .08 + n) * w; T[u * 3 + 6 + 2] -= s * .12 * w; } }
  // putaran badan dan percepatan: dipakai buat miring waktu belok dan condong waktu mulai lari
  body(dt) {
    const ry = this.group.rotation.y, d = Math.max(dt, 1e-3), w = this.ry0 === undefined ? 0 : angDiff(this.ry0, ry) / d; this.ry0 = ry; this.tw = damp(this.tw || 0, Math.abs(w) > 40 ? 0 : clamp(w, -8, 8), 9, dt);
    const ac = (this.speed - (this.v0 ?? this.speed)) / d; this.v0 = this.speed; this.ac = damp(this.ac || 0, clamp(ac, -22, 22), 8, dt); this.land = Math.max(0, (this.land || 0) - dt * 3.6);
    const mv = this.anim === 'walk' || this.anim === 'rodwalk'; this.roll = damp(this.roll || 0, mv ? clamp(-this.tw * (.018 + this.speed * .0105), -.3, .3) : 0, 9, dt); this.pit = damp(this.pit || 0, mv ? clamp(this.ac * .011, -.17, .2) : 0, 9, dt); this.mesh.rotation.set(this.pit, 0, this.roll);
  }
  // mimik muka sebentar, contoh: mimik('kaget', 1). ngomong(t) bikin mulutnya gerak selama t detik
  mimik(n, t) { this.muka.pasang(n, t); }
  ngomong(t) { this.muka.ngomong(t); }
  update(dt) {
    this.lod(); this.body(dt); this.t += dt; this.at = (this.at || 0) + dt; const T = this.tgt, t = this.t, S = Math.sin, a = this.anim, L = this.look; T.fill(0); const o = this.off; o[0] = o[1] = o[2] = 0; const br = S(t * 1.7) * .02; let k = this.k;
    const old = (L.age || 0) > .85 ? .22 : 0; if (this.once && this.at > this.once) { this.once = 0; this.anim = this.speed > .1 ? 'walk' : 'idle'; }
    const arms = (lx, lz, le, rx, rz, re, ly = 0, ry = 0) => { if (lx > -.6 && Math.abs(lz) < .15) lz += .1; if (rx > -.6 && Math.abs(rz) < .15) rz -= .1; this.set(B.uaL, lx, ly, lz); this.set(B.faL, le); this.set(B.uaR, rx, ry, rz); this.set(B.faR, re); };
    if (a === 'idle' || a === 'talk' || a === 'work') {
      // berat badan pindah kiri kanan pelan, lutut ikut, dan kaki melangkah kecil waktu badan muter di tempat
      const sq = S(clamp(this.land * .5 || 0) * Math.PI) * .09, st = smooth(.7, 2.4, Math.abs(this.tw)), T6 = t / 6 + (this.t0 ||= Math.random()); if (st > .02) this.ph += dt * 13; this.ambil('diam', T6); o[0] *= 1 - st; o[1] -= sq; const hy = this.HY + o[1], j = B.hip * 3;
      for (const [b, m] of [[B.thL, 1], [B.thR, -1]]) this.foot(b, m * .014, D.AY + Math.max(0, S(this.ph + (m > 0 ? 0 : Math.PI))) * .055 * st, 0, hy, T[j], m * .1 - T[j + 1], m * .035 - o[0] / this.LEG - T[j + 2]);
      T[B.spine * 3] += old + sq * 1.6; T[B.chest * 3 + 1] += this.tw * .05; T[B.head * 3] -= old + sq; T[B.head * 3 + 1] = T[B.head * 3 + 1] * (this.lookY ? .3 : 1) + this.lookY + clamp(this.tw * .09, -.4, .4); T[B.tail * 3 + 2] -= this.tw * .06;
      this.lega(1 - st, t);
      if (a === 'talk') { arms(-.5 + S(t * 3.1) * .25, .2, -1.2 + S(t * 3.7) * .3, -.4 + S(t * 2.6 + 1) * .25, -.2, -1.3 + S(t * 3.3) * .3); this.set(B.head, S(t * 2.7) * .06 - old, S(t * 1.1) * .1 + this.lookY, S(t * 1.9) * .05); } if (a === 'work') arms(-.55 + S(t * 2.1) * .1, .1, -1 + S(t * 2.1) * .15, -.55 + S(t * 2.1 + 2) * .1, -.1, -1 + S(t * 2.1 + 2) * .15); }
    else if (a === 'walk' || a === 'rodwalk') {
      const v = this.speed / (this.scale || 1) / this.lk, run = smooth(1.9, 4.6, v), go = smooth(0, .7, v), st = .62 + .28 * v, lk = this.lk; this.ph = (this.ph + v * dt / st * TAU) % TAU; const u0 = this.ph / TAU, du = lerp(.62, .34, run), E = Math.min(st * du / 2, .285) * go * lk, C = q => Math.cos((u0 - q) * TAU); k = lerp(12, 90, smooth(0, .22, this.at));
      const sq = S(clamp(this.land * .5 || 0) * Math.PI) * .07; this.ambil('diam', t / 6 + (this.t0 || 0), 1 - go); this.ambil('jalan', u0, go * (1 - run)); this.ambil('lari', u0, go * run); o[1] -= sq; const hy = this.HY + o[1], lean = T[0], hyw = T[1], hrl = T[2];
      for (const [b, m, u] of [[B.thL, 1, u0], [B.thR, -1, (u0 + .5) % 1]]) {
        let z, y = 0, p; if (u < du) { const q = u / du; z = E * (1 - 2 * q); p = -.32 * (1 - run * .7) * Math.max(0, 1 - q / .2) + .75 * Math.pow(Math.max(0, (q - .55) / .45), 1.5); }
        else { const q = (u - du) / (1 - du), q2 = q * q, q3 = q2 * q, vv = -2 * E * (1 - du) / du * .8; z = -E * (2 * q3 - 3 * q2 + 1) + vv * (q3 - 2 * q2 + q) + E * (3 * q2 - 2 * q3) + vv * (q3 - q2); y = Math.pow(S(Math.pow(q, .78) * Math.PI), 1.15) * lerp(.045, .17, run); p = lerp(.75 + run * .5, -.32 * (1 - run * .7), smooth(.05, .85, q)); }
        p *= go; y = y * go + D.AY + (p > 0 ? .105 * S(p) : .05 * S(-p)); this.foot(b, z + run * .012, y, p, hy, lean, -hyw, m * lerp(.02, -.02, run) - o[0] / this.LEG - hrl);
      }
      T[B.spine * 3] += old + sq * 1.4; T[B.chest * 3 + 1] += this.tw * .045; T[B.head * 3] -= old + sq; T[B.head * 3 + 1] += this.lookY + clamp(this.tw * .085, -.45, .45); T[B.tail * 3 + 2] -= this.tw * .05;
      this.lega(1 - run * .55, t, go);
      if (a === 'rodwalk') { this.set(B.uaR, -.35 + T[B.uaR * 3] * .08, 0, -.12); this.set(B.faR, -.75); this.set(B.haR); } }
    else if (a === 'jump') { this.set(B.thL, -.75); this.set(B.shL, 1.1); this.set(B.thR, .15); this.set(B.shR, .6); arms(-.5, .8, -.5, -.3, -.8, -.5); this.set(B.tail, -.5); }
    else if (a === 'swim') { const s = S(t * 3.4); o[1] = -.33; this.set(B.hip, this.speed > .3 ? .9 : .15); this.set(B.head, this.speed > .3 ? -.7 : -.1); arms(-1.6 + s * .5, .9 + s * .4, -.3, -1.6 + s * .5, -.9 - s * .4, -.3); this.set(B.thL, -.1 + S(t * 7) * .3); this.set(B.thR, -.1 - S(t * 7) * .3); this.set(B.shL, .3); this.set(B.shR, .3); if (this.speed > .3) o[1] = -.24; }
    else if (a === 'bike' || a === 'moto') { o[1] = (.9 + (this.seat || -.05)) / this.scale - this.rest[0].y; this.set(B.hip, .25); this.set(B.spine, .18); this.set(B.chest, .1); this.set(B.head, -.45, this.lookY); if (a === 'bike') { const g = this.grip, u = -1.51 + g[0] / 2 + g[1]; arms(u, .2, -g[0], u, -.2, -g[0]); this.set(B.spine, .18 + g[2]); } else arms(-1.15, .12, -.35, -1.15, -.12, -.35); if (a === 'bike') { // telapak nempel di pedal: dari atas maju ke depan, turun, lalu balik lewat belakang
        this.ph = (this.ph + this.speed * dt * 1.05) % TAU; const sc = this.scale || 1, P = this.pijak || Char.PEDAL, w = clamp(this.speed / 3), hy = this.HY + o[1]; o[0] = Math.cos(this.ph) * -.012 * w; for (const [b, q, m] of [[B.thL, 0, 1], [B.thR, Math.PI, -1]]) { const c = Math.cos(this.ph + q), s = S(this.ph + q), pt = .16 - c * .2 - s * .06; this.foot(b, (P.z + P.r * s) / sc - .05, (P.y + P.r * c) / sc + D.AY + .045 * pt, pt, hy, .25, 0, m * .02 - o[0] / this.LEG); }
        this.set(B.hip, .25, 0, Math.cos(this.ph) * -.035 * w); this.set(B.spine, .18 + this.grip[2], 0, Math.cos(this.ph) * .045 * w); this.set(B.chest, .1 + Math.cos(this.ph * 2) * .012 * w); k = 40; } else { const sc = this.scale || 1, P = this.pijak || { y: .45, z: .25, x: .15 }, hy = this.HY + o[1]; for (const [b, m] of [[B.thL, 1], [B.thR, -1]]) this.foot(b, P.z / sc, P.y / sc + D.AY, .05, hy, .25, m * .12, m * Math.min(.42, (P.x / sc - .06) / Math.max(.15, hy - P.y / sc))); k = 25; }
      // berhenti: dua kaki turun ke tanah, badan tegak, ujung jempol yang nahan kalau kakinya kurang panjang
      const w = this.turun = damp(this.turun || 0, this.henti ? 1 : 0, this.henti ? 7 : 9, dt); if (w > .01) { const sc = this.scale || 1, T = this.tgt, hy = this.HY + o[1], ty = (this.pijak?.tanah ?? 0) / sc + D.AY, q = [B.thL, B.thR].map(b => T.slice(b * 3, b * 3 + 9)); for (const [n, b, m] of [[0, B.thL, 1], [1, B.thR, -1]]) { const side = m * .3, L = (hy - ty) / Math.cos(.3), up = Math.max(0, L - this.LEG * .995), naik = Math.min(up, .07); this.foot(b, a === 'moto' ? (n ? .2 : .16) : n ? .05 : .02, hy - L + naik, naik * 9, hy, .25, m * (a === 'moto' ? .3 : .1), side); for (let i = 0; i < 9; i++) T[b * 3 + i] = lerp(q[n][i], T[b * 3 + i], w); } k = 18; } }
    else if (a === 'drive' || a === 'sit') { o[1] = (.9 + (this.seat ?? -.42)) / this.scale - this.rest[0].y; for (const [b, s] of [[B.thL, 1], [B.thR, -1]]) { this.set(b, -1.45, 0, s * .1); this.set(b + 1, 1.3); } this.set(B.spine, -.06 + br); this.set(B.head, S(t * .4) * .04, S(t * .33) * .25 * (a === 'sit') + this.lookY); if (a === 'drive') { const q = this.steer || 0; arms(-1.15 + q * .25, .05, -.5, -1.15 - q * .25, -.05, -.5); } else arms(-.55, .08, -.55, -.55, -.08, -.55); }
    else if (a === 'row' || a === 'kemudi') { // duduk di bangku perahu: telapak napak di lantai, tangannya nempel ke dayung atau kemudi
      const u = a === 'row' ? (this.ayun || 0) : 0, e = this.steer || 0; o[1] = (this.duduk || .4) / this.scale - this.rest[0].y; const hy = this.HY + o[1], dy = hy - D.AY; for (const [b, m] of [[B.thL, 1], [B.thR, -1]]) this.foot(b, Math.sqrt(Math.max(.01, this.LEG * this.LEG * .86 - dy * dy)), D.AY, 0, hy, 0, m * .1, m * .09); this.set(B.spine, .12 + u * .24 + br, e * .06); this.set(B.chest, u * .08); this.set(B.head, -.1 - u * .2, this.lookY); arms(-.5, .2, -.5, -.5, -.2, -.5); if (!this.pegang?.L) this.set(B.uaL, -.52, 0, .1), this.set(B.faL, -.42); k = 18; }
    else if (a === 'helm') { for (const [b, m] of [[B.thL, 1], [B.thR, -1]]) this.foot(b, m * .02, D.AY, 0, this.HY, .03, m * .14, m * .05); const q = this.steer || 0; arms(-1.0 + q * .3, .12, -.65, -1.0 - q * .3, -.12, -.65); this.set(B.head, 0, q * .3 + this.lookY); this.set(B.spine, .04 + br); }
    else if (a === 'fish' || a === 'charge' || a === 'throw' || a === 'reel' || a === 'strike') { const p = this.pull || 0;
      if (a === 'fish') { this.ambil('diam', t / 6 + (this.t0 ||= Math.random()), .7); arms(-.62, -.22, -1.02, -.5 + br, -.12, -1.0, -.25); this.set(B.haL); this.set(B.haR); } if (a === 'charge') this.ambil('lempar', (this.pow || 0) * .14, 1, false); if (a === 'throw') { k = 50; this.ambil('lempar', this.at / .62, 1, false); }
      if (a === 'reel') { k = 34; this.ambil('gulung', (this.crank || 0) / TAU); T[B.spine * 3] -= p * .24 - S(t * 9) * .012 * p; T[B.spine * 3 + 1] += S(t * 2) * .05 * p; T[B.chest * 3] -= p * .08; T[B.uaR * 3] -= p * .3; T[B.faR * 3] += p * .2; T[B.head * 3] += p * .16; o[1] -= p * .035; o[2] -= p * .06; }
      T[B.head * 3 + 1] += this.lookY; T[B.spine * 3] += old * .5; const hy = this.HY + o[1], j = B.hip * 3; for (const [b, m] of [[B.thL, 1], [B.thR, -1]]) this.foot(b, m * .085 - o[2], D.AY, 0, hy, T[j], m * .16 - T[j + 1], m * .1 - o[0] / this.LEG - T[j + 2]);
      if (a === 'strike') { k = 26; this.set(B.spine, -.3); this.set(B.chest, -.15); arms(-1.3, -.2, -1.6, -1.9, -.1, -1.0, -.2); } }
    else if (a === 'show') { this.set(B.spine, -.06 + br); arms(-1.0 + br, -.08, -.75, -1.0 + br, .08, -.75); this.set(B.head, .05 + S(t * 2) * .03, S(t * .8) * .08); this.set(B.thL, 0, 0, .08); this.set(B.thR, 0, 0, -.08); }
    else if (a === 'cheer') { const s = Math.abs(S(t * 5)); o[1] = s * .16; arms(-2.8 + S(t * 9) * .2, .35, -.3, -2.8 - S(t * 9) * .2, -.35, -.3); this.set(B.head, -.2); this.set(B.thL, -.25 * (1 - s)); this.set(B.shL, .4 * (1 - s)); this.set(B.thR, -.25 * (1 - s)); this.set(B.shR, .4 * (1 - s)); }
    else if (a === 'clap') { const s = Math.abs(S(t * 8)); arms(-1.0, -.1 - s * .28, -1.1, -1.0, .1 + s * .28, -1.1); this.set(B.head, S(t * 3) * .05); }
    else if (a === 'wave') { arms(.02, .1, -.15, -2.7, -.25, -.35 + S(t * 9) * .3); this.set(B.faR, -.4, 0, S(t * 9) * .4); this.set(B.head, 0, this.lookY, S(t * 2) * .06); }
    else if (a === 'bow') { const p = smooth(0, .4, this.at) * smooth(1.7, 1.2, this.at); this.set(B.hip, .55 * p); this.set(B.spine, .35 * p); this.set(B.thL, -.55 * p); this.set(B.thR, -.55 * p); arms(-.35 * p, .06, -.1, -.35 * p, -.06, -.1); }
    else if (a === 'eat' || a === 'pray') { this.set(B.head, .2); arms(-1.2, -.35, -1.7 + S(t * 6) * .1 * (a === 'eat'), -1.2, .35, -1.7 + S(t * 6 + 1) * .15 * (a === 'eat')); }
    else if (a === 'crouch') { o[1] = -.2; for (const b of [B.thL, B.thR]) { this.set(b, -1.75, 0, b === B.thL ? .2 : -.2); this.set(b + 1, 2.0); this.set(b + 2, -.35); } this.set(B.spine, .4); arms(-1.0 + S(t * 5) * .15, .05, -.4, -1.0 + S(t * 5 + 1) * .15, -.05, -.4); this.set(B.head, -.1); }
    else if (a === 'sad') { this.set(B.spine, .22); this.set(B.head, .45); arms(.1, .04, -.1, .1, -.04, -.1); }
    if (a === 'marah') { const p = Math.abs(S(t * 7)); this.set(B.hip, .1); this.set(B.spine, .16 + p * .08); this.set(B.head, -.12 + S(t * 11) * .07, S(t * 5) * .16); arms(-1.9 + S(t * 13) * .35, .35, -1.5, -1.9 - S(t * 13) * .35, -.35, -1.5); this.set(B.thL, -.5 * Math.max(0, S(t * 7))); this.set(B.shL, .8 * Math.max(0, S(t * 7))); this.set(B.thR, -.5 * Math.max(0, -S(t * 7))); this.set(B.shR, .8 * Math.max(0, -S(t * 7))); o[1] = -.02 + p * .02; k = 20; }
    else if (a === 'silang') { this.set(B.spine, -.04 + br); this.set(B.head, .06, .28 + this.lookY * .4, .05); arms(-.62, .06, -1.72, -.7, -.06, -1.62, -.75, .75); this.set(B.thR, -.14 - Math.max(0, S(t * 6)) * .06); this.set(B.shR, .16); this.set(B.ftR, -Math.max(0, S(t * 6)) * .22); }
    else if (a === 'tawa') { const p = Math.abs(S(t * 8)); this.set(B.spine, .2 + p * .12); this.set(B.head, -.3 + p * .14, S(t * 3) * .1); arms(-.6, .1, -1.75, -.6, -.1, -1.75, -.35, .35); o[1] = -.015 - p * .012; k = 18; }
    else if (a === 'oleng') { const q = this.at ?? 9, e = Math.exp(-q * 1.5); this.set(B.hip, -.25 * e + S(t * 9) * .06 * e, 0, S(t * 7) * .14 * e); this.set(B.spine, -.3 * e); this.set(B.head, .2 * e, 0, S(t * 8) * .15 * e); arms(-1.5 * e + S(t * 15) * .7 * e, 1.1 * e, -.3, -1.5 * e - S(t * 15) * .7 * e, -1.1 * e, -.3); this.set(B.thL, -.5 * e * Math.max(0, S(t * 9))); this.set(B.shL, .5 * e); this.set(B.thR, -.5 * e * Math.max(0, -S(t * 9))); this.set(B.shR, .5 * e); k = 18; }
    else if (a === 'jatuh') { o[1] = .13 / this.scale - this.rest[0].y; for (const [b, s] of [[B.thL, 1], [B.thR, -1]]) { this.set(b, -1.35, 0, s * .28); this.set(b + 1, .35); this.set(b + 2, -.2); } this.set(B.spine, .12 + br); this.set(B.head, .1 + S(t * 3) * .05, S(t * 2) * .2, .12); arms(.35, .25, -.2, -2.3 + S(t * 9) * .12, -.25, -1.9); k = 16; }
    else if (a === 'kaget') { const q = this.at ?? 9, e = Math.max(0, 1 - q * 2.2); o[1] = Math.max(0, S(Math.min(1, q * 2.4) * Math.PI)) * .3; this.set(B.spine, -.12); this.set(B.head, -.15); arms(-2.4 * (.4 + e * .6), .5, -.5, -2.4 * (.4 + e * .6), -.5, -.5); this.set(B.thL, -.6 * e, 0, .1); this.set(B.shL, 1.0 * e); this.set(B.thR, -.3 * e, 0, -.1); this.set(B.shR, .8 * e); k = 22; }
    if (this.bawa && ['idle', 'walk', 'talk', 'jump'].includes(a)) { arms(-.78 + br, -.02, -.86, -.78 + br, .02, -.86); this.set(B.haL); this.set(B.haR); k = Math.max(k, 14); }
    Char.hujan?.pilih(this, dt); const pay = this.pk === 'payung'; if (pay && ['idle', 'walk', 'talk', 'jump', 'sad'].includes(a)) { this.set(B.uaR, -.78 + br, 0, -.3); this.set(B.faR, -1.36, 0, .12); this.set(B.haR, .25); k = Math.max(k, 12); }
    this.muka.update(dt, this);
    const q = 1 - Math.exp(-k * dt); for (let i = 0; i < 17; i++) { const j = i * 3; for (let c = 0; c < 3; c++) this.cur[j + c] += (T[j + c] - this.cur[j + c]) * q; _e.set(this.cur[j], this.cur[j + 1], this.cur[j + 2], 'YXZ'); this.bones[i].quaternion.setFromEuler(_e); }
    { const j = 18 * 3; for (let c = 0; c < 3; c++) this.cur[j + c] += (T[j + c] + (c === 2 ? S(t * 1.6) * .04 : 0) - this.cur[j + c]) * q * .5; this.bones[18].rotation.set(this.cur[j], this.cur[j + 1], this.cur[j + 2]); }
    const pg = this.pegang && ['row', 'kemudi', 'helm', 'bike', 'moto'].includes(a) ? this.pegang : null; if (pg && a !== 'bike') o[2] += this.maju || 0;
    for (let c = 0; c < 3; c++) this.offC[c] += (o[c] - this.offC[c]) * q; this.bones[0].position.set(this.rest[0].x + this.offC[0], this.rest[0].y + this.offC[1], this.rest[0].z + this.offC[2]);
    if (pg) { let s = 0; if (pg.L) s = this.raih(B.uaL, pg.L, 1); if (pg.R) s = Math.max(s, this.raih(B.uaR, pg.R, -1)); this.maju = clamp((this.maju || 0) + (s > 0 ? s : -.02) * Math.min(1, dt * 4), 0, .3); } else this.maju = 0; if (pay) Char.hujan.pegang(this, dt);
  }
  // tangan nempel ke titik pegangan: bahu dan siku dihitung dari jaraknya. Hasilnya berapa meter kurangnya kalau nggak sampai
  raih(b, P, m) {
    const [U, F, H] = [this.bones[b], this.bones[b + 1], this.bones[b + 2]]; P.getWorldPosition(_t); U.updateWorldMatrix(true, true); U.getWorldPosition(_a); F.getWorldPosition(_b); H.getWorldPosition(_c); const l1 = _a.distanceTo(_b), l2 = _b.distanceTo(_c) + .04 * this.scale, D0 = _a.distanceTo(_t), d = clamp(D0, Math.abs(l1 - l2) + .01, (l1 + l2) * .985);
    _d.copy(_t).sub(_a).normalize(); this.group.getWorldQuaternion(_q); _p.set(m * .75, -1, -.25).applyQuaternion(_q); _p.addScaledVector(_d, -_p.dot(_d)).normalize(); const ca = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d); _t.copy(_a).addScaledVector(_d, d); _e2.copy(_a).addScaledVector(_d, l1 * ca).addScaledVector(_p, l1 * Math.sqrt(Math.max(0, 1 - ca * ca)));
    arah(U, _b.sub(_a), _e2.clone().sub(_a)); U.updateWorldMatrix(false, true); F.getWorldPosition(_b); H.getWorldPosition(_c); arah(F, _c.sub(_b), _t.sub(_b)); H.quaternion.identity(); return D0 - (l1 + l2) * .985;
  }
}
const _v = new THREE.Vector3(), [_a, _b, _c, _d, _p, _t, _e2] = Array.from({ length: 7 }, () => new THREE.Vector3()), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
// putar tulang supaya arah lama jadi arah baru, dua-duanya di ruang dunia
const arah = (o, v, w) => { _q1.setFromUnitVectors(v.normalize(), w.normalize()); o.parent.getWorldQuaternion(_q2); o.quaternion.premultiply(_q2).premultiply(_q1).premultiply(_q2.invert()); };
Char.eye = new THREE.Vector3(); Char.PEDAL = { y: .37, z: .15, r: .115 }; // pusat gir dilihat dari dudukan pengendara
Char.dekat = 15;
