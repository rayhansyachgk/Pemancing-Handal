// Navigasi: cari rute di darat dan air, jejak panah di tanah, dan peta penuh yang bisa digeser dan dizum.
import * as THREE from 'three';
import { X0, Z0, STEP, N, SIZE, ROADS, CITY, CITYX, CITYZ } from './world.js';
import { clamp, lerp, dist2, esc, rp, U } from './util.js';
import { G } from './core.js';
import { Audio } from './audio.js';
import { Panels } from './panels.js';
import { $, ic, iconPath } from './ui.js';

const cell = v => Math.round(v / STEP), at = (x, z) => clamp(cell(z - Z0), 0, N - 1) * N + clamp(cell(x - X0), 0, N - 1), px = k => X0 + (k % N) * STEP, pz = k => Z0 + (k / N | 0) * STEP;
const DX = [1, -1, 0, 0, 1, 1, -1, -1], DZ = [0, 0, 1, -1, 1, -1, 1, -1], len = p => { let s = 0; for (let i = 1; i < p.length; i++) s += dist2(...p[i - 1], ...p[i]); return s; };

export class Rute {
  constructor(world, town) { this.w = world; this.t = town; }
  // peta biaya: 1 di jalan, lebih mahal di rumput, 0 = nggak bisa dilewati
  grid() {
    if (this.land) return; const W = this.w, H = W.H, L = this.land = new Float32Array(N * N), S = this.sea = new Float32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i, x = X0 + i * STEP, z = Z0 + j * STEP, dep = W.waterY(x, z) - H[k];
      if (dep > .9) S[k] = 1; if (dep > .3) { if (W.RD[k] < 10 && x < CITY.x0) L[k] = 9; continue; }
      const r = Math.min(W.rdD[k], W.pd[k]); let c = r < .4 ? 1 : r < 2.5 ? 1.5 : 2.6;
      if (x > CITY.x0 - 4 && x < CITY.x1 && z > CITY.z0 && z < CITY.z1) { let d = 99; for (const a of CITYX) d = Math.min(d, Math.abs(x - a)); for (const a of CITYZ) d = Math.min(d, Math.abs(z - a)); c = Math.min(c, d < 8.5 ? 1 : 1.9); }
      const s = Math.max(Math.abs(H[k] - H[Math.min(k + 1, N * N - 1)]), Math.abs(H[k] - H[Math.min(k + N, N * N - 1)])); if (s > 1.3) c += (s - 1.3) * 6; L[k] = c;
    }
    const each = (map, f) => { const seen = new Set(); for (const a of map.values()) for (const c of a) if (!seen.has(c)) { seen.add(c); f(c); } };
    const box = (c, m, f) => { const R = c.r ? c.r + m : Math.hypot(c.w, c.d) + m; for (let j = Math.max(0, cell(c.z - R - Z0)); j <= Math.min(N - 1, cell(c.z + R - Z0)); j++) for (let i = Math.max(0, cell(c.x - R - X0)); i <= Math.min(N - 1, cell(c.x + R - X0)); i++) { const dx = X0 + i * STEP - c.x, dz = Z0 + j * STEP - c.z; if (c.r ? Math.hypot(dx, dz) < R : Math.abs(dx * c.c - dz * c.s) < c.w + m && Math.abs(dx * c.s + dz * c.c) < c.d + m) f(j * N + i); } };
    each(W.plat, p => box(p, 1.1, k => { L[k] = L[k] && L[k] < 5 ? L[k] : 1.3; S[k] = 0; }));
    const main = ROADS[0].p; for (let s = 1; s < main.length; s++) for (let t = 0; t < 6; t++) for (const o of [-STEP, 0, STEP]) { const x = lerp(main[s - 1][0], main[s][0], t / 6), z = lerp(main[s - 1][1], main[s][1], t / 6) + o; if (x < -262 && x > -318) L[at(x, z)] = o ? 1.3 : 1; }
    each(W.col, c => { if (c.r ? c.r > .8 : Math.max(c.w, c.d) > .9) box(c, .7, k => { L[k] = 0; }); });
  }
  free(g, x, z) { const c = at(x, z); if (g[c]) return c; let b = -1, d = 1e9; for (let j = -14; j <= 14; j++) for (let i = -14; i <= 14; i++) { const k = c + j * N + i; if (k < 0 || k >= N * N || !g[k]) continue; const q = i * i + j * j; if (q < d) { d = q; b = k; } } return b; }
  // A* dengan tumpukan biner
  astar(g, a, b) {
    const D = this.D ||= new Float32Array(N * N), P = this.P ||= new Int32Array(N * N), F = this.F ||= new Float32Array(N * N); D.fill(1e9); const bx = b % N, bz = b / N | 0, h = k => { const i = Math.abs(k % N - bx), j = Math.abs((k / N | 0) - bz); return Math.max(i, j) + .414 * Math.min(i, j); }, Q = [a];
    D[a] = 0; P[a] = -1; F[a] = h(a); const up = i => { const v = Q[i]; while (i) { const p = i - 1 >> 1; if (F[Q[p]] <= F[v]) break; Q[i] = Q[p]; i = p; } Q[i] = v; }, pop = () => { const r = Q[0], v = Q.pop(); if (Q.length) { let i = 0; const n = Q.length; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && F[Q[c + 1]] < F[Q[c]]) c++; if (F[Q[c]] >= F[v]) break; Q[i] = Q[c]; i = c; } Q[i] = v; } return r; };
    while (Q.length) { const u = pop(); if (u === b) { const o = []; for (let c = b; c >= 0; c = P[c]) o.push(c); return o.reverse(); } const f = D[u] + h(u); if (F[u] < f - 1e-3) continue; const i = u % N, j = u / N | 0;
      for (let q = 0; q < 8; q++) { const x = i + DX[q], z = j + DZ[q]; if (x < 0 || z < 0 || x >= N || z >= N) continue; const v = z * N + x; if (!g[v] || q > 3 && (!g[j * N + x] || !g[z * N + i])) continue; const nd = D[u] + g[v] * (q > 3 ? 1.414 : 1); if (nd < D[v] - 1e-4) { D[v] = nd; P[v] = u; F[v] = nd + h(v); Q.push(v); up(Q.length - 1); } } }
    return null;
  }
  // luruskan zigzag petak tanpa motong bangunan atau keluar jalan
  smooth(g, ks) {
    const cost = (a, b) => { const n = Math.max(1, Math.ceil(dist2(px(a), pz(a), px(b), pz(b)) / 1.6)); let s = 0; for (let i = 0; i <= n; i++) { const c = g[at(lerp(px(a), px(b), i / n), lerp(pz(a), pz(b), i / n))]; if (!c) return 1e9; s += c; } return s / (n + 1) * dist2(px(a), pz(a), px(b), pz(b)) / STEP; };
    const D = this.D, out = [ks[0]]; let i = 0; while (i < ks.length - 1) { let j = i + 1; for (const s of [24, 14, 8, 5, 3, 2]) { const t = Math.min(ks.length - 1, i + s); if (t > j && cost(ks[i], ks[t]) <= (D[ks[t]] - D[ks[i]]) * 1.05 + .5) { j = t; break; } } out.push(ks[j]); i = j; }
    let p = out.map(k => [px(k), pz(k)]); for (let r = 0; r < 2 && p.length > 2; r++) { const q = [p[0]]; for (let s = 0; s < p.length - 1; s++) { const [a, b] = [p[s], p[s + 1]]; if (s) q.push([lerp(a[0], b[0], .25), lerp(a[1], b[1], .25)]); if (s < p.length - 2) q.push([lerp(a[0], b[0], .75), lerp(a[1], b[1], .75)]); } q.push(p[p.length - 1]); p = q; } return p;
  }
  leg(g, x, z, tx, tz) { const a = this.free(g, x, z), b = this.free(g, tx, tz); if (a < 0 || b < 0) return null; const k = this.astar(g, a, b); return k && this.smooth(g, k); }
  find(x, z, tx, tz, boat) {
    this.grid(); const wet = !this.land[at(tx, tz)] && this.sea[at(tx, tz)], done = (p, cut = -1, dock) => { p[0] = [x, z]; const end = p[p.length - 1]; if (dist2(...p[p.length - 1], tx, tz) < 36) p.push([tx, tz]); return { p, cut, dock, end, len: len(p) }; };
    if (boat) { const s = this.leg(this.sea, x, z, tx, tz); if (s && (wet || dist2(...s[s.length - 1], tx, tz) < 30)) return done(s, 0); let b = null; for (const d of this.docks()) { const q = this.leg(this.sea, x, z, d[0], d[1]); if (!q) continue; const l = this.leg(this.land, d[2], d[3], tx, tz); if (!l) continue; const n = len(q) + len(l); if (!b || n < b.n) b = { n, q, l }; } if (b) return { ...done([...b.q, ...b.l]), sea0: b.q.length }; }
    if (!wet) { const l = this.leg(this.land, x, z, tx, tz); if (l) return done(l); }
    let b = null; for (const d of this.docks()) { const q = this.leg(this.sea, d[0], d[1], tx, tz); if (!q) continue; const l = this.leg(this.land, x, z, d[2], d[3]); if (!l) continue; const n = len(q) + len(l); if (!b || n < b.n) b = { n, q, l, d }; } if (b) return done([...b.l, ...b.q], b.l.length, b.d[4]);
    return { p: [[x, z], [tx, tz]], cut: 0, len: dist2(x, z, tx, tz) };
  }
  docks() { const B = this.t.boatSpot, a = f => this.t.acts.find(q => q.fn === 'boat:' + f), n = { danau: 'dermaga Danau Mizuumi', pantai: 'dermaga Pantai Shirahama', kota: 'dermaga Kota Minato' }; return ['danau', 'pantai', 'kota'].map(k => [B[k][0] + 1, B[k][1], a(k).x, a(k).z, n[k]]); }
}

// === pemandu waktu main ===
export class Navi {
  constructor(scene, world, town) {
    this.w = world; this.r = new Rute(world, town); this.i = 0; this.t = 0; const s = new THREE.Shape(); s.moveTo(-.62, -.5); s.lineTo(0, .12); s.lineTo(.62, -.5); s.lineTo(.62, 0); s.lineTo(0, .62); s.lineTo(-.62, 0); s.closePath(); const f = new THREE.ShapeGeometry(s), b = f.clone(); b.scale(1.42, 1.34, 1); b.translate(0, -.04, -.012); const g = new THREE.BufferGeometry(), A = [...b.attributes.position.array, ...f.attributes.position.array], C = [], nb = b.attributes.position.count; for (let i = 0; i < A.length / 3; i++) C.push(...(i < nb ? [1, 1, 1] : [.03, .33, 1])); g.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex([...b.index.array, ...[...f.index.array].map(i => i + nb)]); g.rotateX(Math.PI / 2);
    this.mat = new THREE.MeshBasicMaterial({ color: '#ffffff', vertexColors: true, transparent: true, opacity: .92, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, fog: false }); this.n = 16; const m = this.m = new THREE.InstancedMesh(g, this.mat, this.n); m.frustumCulled = false; m.renderOrder = 6; m.visible = false; scene.add(m); this.o = new THREE.Object3D(); this.o.rotation.order = 'YXZ';
  }
  clear() { this.route = null; this.m.visible = false; this.left = 0; }
  from() { const P = G.player, o = G.outPos(); return [o.x, o.z, P.mode === 'boat']; }
  plan(to) { const [x, z, b] = this.from(); return this.r.find(x, z, to[0], to[1], b); }
  set(to, name, story, route) { G.S.way = [to[0], to[1]]; G.S.wn = name; G.S.ws = story ? 1 : 0; this.use(route || this.plan(to)); }
  stop() { G.S.way = null; G.S.wn = null; G.S.ws = 0; this.clear(); }
  use(r) { this.route = r; this.i = 0; this.key = G.S.way.join(); this.cd = 2; this.left = r.len; const L = r.L = new Float32Array(r.p.length); for (let i = r.p.length - 2; i >= 0; i--) L[i] = L[i + 1] + dist2(...r.p[i], ...r.p[i + 1]); r.boat = G.player.mode === 'boat'; }
  update(dt) {
    const S = G.S, P = G.player, hide = this.w.room || G.contest || G.cine; if (!S.way) { if (this.route) this.clear(); return; }
    this.cd = (this.cd || 0) - dt; if (S.ws && (this.t += dt) > 2) { this.t = 0; const t = G.story.target(); if (!t) return this.stop(); if (dist2(...t, ...S.way) > 8) S.way = [t[0], t[1]]; }
    if (hide) { this.m.visible = false; return; } if (!this.route || this.key !== S.way.join() && this.cd < 0) this.use(this.plan(S.way));
    const p = this.route.p, x = P.pos.x, z = P.pos.z; let bi = this.i, bd = 1e9, bt = 0; for (let i = Math.max(0, this.i - 4); i < Math.min(p.length - 1, this.i + 40); i++) { const dx = p[i + 1][0] - p[i][0], dz = p[i + 1][1] - p[i][1], t = clamp(((x - p[i][0]) * dx + (z - p[i][1]) * dz) / (dx * dx + dz * dz || 1)), d = dist2(x, z, p[i][0] + dx * t, p[i][1] + dz * t); if (d < bd) { bd = d; bi = i; bt = t; } }
    this.i = bi; this.left = lerp(this.route.L[bi], this.route.L[bi + 1] || 0, bt) + (bd > 3 ? bd : 0);
    if (this.cd < 0 && (bd > 22 || this.route.boat !== (P.mode === 'boat'))) this.use(this.plan(S.way));
    const E = this.route.end; if (dist2(x, z, ...S.way) < 6 || E && dist2(x, z, ...E) < 2.6 && dist2(...E, ...S.way) < 14 || this.left < 4 && dist2(x, z, ...S.way) < 14) { const n = S.wn; this.stop(); G.ui.toast(n ? 'Sampai di ' + n + '.' : 'Sampai di tujuan.', 'good'); Audio.fx('quest'); G.ui.hud(); return; }
    // panah biru di depan pemain
    const gap = P.mode === 'foot' ? 2.6 : 4.6, sh = U.time.value * 1.6 % 1 * gap, k = P.mode === 'foot' ? .8 : 1.4, o = this.o; let i = bi, seg = bt * dist2(...p[bi], ...p[bi + 1] || p[bi]), n = 0, need = 2.2 + sh; this.m.visible = true;
    while (n < this.n && i < p.length - 1) { const l = dist2(...p[i], ...p[i + 1]); if (seg + need > l) { need -= l - seg; seg = 0; i++; continue; } seg += need; need = gap; const t = seg / (l || 1), ax = lerp(p[i][0], p[i + 1][0], t), az = lerp(p[i][1], p[i + 1][1], t), ry = Math.atan2(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]), s = Math.sin(ry) * .6, c = Math.cos(ry) * .6, y = (a, b) => Math.max(this.w.ground(a, b, P.pos.y + 6), this.w.waterY(a, b) + .06), y0 = y(ax - s, az - c), y1 = y(ax + s, az + c); o.position.set(ax, Math.max((y0 + y1) / 2, y(ax, az)) + .2, az); o.rotation.set(-Math.atan2(y1 - y0, 1.2), ry, 0); const f = clamp((n + sh / gap) / 1.5) * clamp((this.n - n - sh / gap) / 4); o.scale.setScalar(k * f + .001); o.updateMatrix(); this.m.setMatrixAt(n++, o.matrix); }
    this.m.count = n; this.m.instanceMatrix.needsUpdate = true;
  }
}

// === peta penuh ===
const PIN = { toko: ['#e08a00', 'bag'], lomba: ['#e0391f', 'trophy'], pancing: ['#1c7fd0', 'fish'], perahu: ['#0f8f9c', 'boat'], bus: ['#2f8a4a', 'bus'], rumah: ['#8a4ac0', 'home'], main: ['#c8447c', 'heart'] };
const PLACES = [['Rumahmu', 'rumah', 'rumah'], ['Pasar ikan', 'pasar', 'toko'], ['Toko pancing Taro', 'pancing', 'toko'], ['Umpan Mika', 'umpan', 'toko'], ['Baju Yuki', 'baju', 'toko'], ['Bengkel Jiro', 'kendaraan', 'toko'], ['Warung Mbah Sato', 'warung', 'main'], ['Balai Lomba', 'lomba', 'lomba'], ['Toko bibit Gondo', 'bibit', 'toko'], ['Taman bermain', 'taman', 'main'], ['Kuil', 'kuil', 'main'], ['Terminal bus kampung', 'bus', 'bus'], ['Kali kampung', 'kali', 'pancing'], ['Hulu sungai', 'hulu', 'pancing'], ['Danau Mizuumi, sewa perahu', 'perahu', 'perahu'], ['Danau Gunung', 'gunung', 'pancing'], ['Pantai Shirahama', 'pantai', 'pancing'], ['Terminal bus kota', 'bus2', 'bus'], ['Federasi Lomba', 'lomba2', 'lomba'], ['Pro Tackle Sagara', 'pancing2', 'toko'], ['Lab Umpan Sagara', 'umpan2', 'toko'], ['Butik Harajuku', 'baju2', 'toko'], ['Toko Peralatan', 'peralatan', 'toko'], ['Honda Motors', 'kendaraan2', 'toko'], ['Properti Tachi', 'agen', 'toko'], ['Pasar Ikan Minato', 'pasar2', 'toko'], ['Galangan Isamu', 'perahu2', 'perahu'], ['Rumah kota', 'rumah2', 'rumah']];
const AREA = [['Kampung Kawasemi', -440, 62], ['Danau Mizuumi', -165, 112], ['Danau Gunung', -80, -262], ['Kota Minato', 215, -72], ['Pantai Shirahama', -330, 328], ['Bukit Kuil', -450, -215], ['Hulu Sungai', -305, -330], ['Laut Lepas', -40, 640]];
const jarak = m => m < 1000 ? Math.round(m / 5) * 5 + ' m' : (m / 1000).toFixed(1).replace('.', ',') + ' km', lama = s => s < 55 ? Math.max(5, Math.round(s / 5) * 5) + ' detik' : Math.round(s / 60) + ' menit';
export const naviText = () => G.S.way && G.navi.route ? `${esc(G.S.wn || 'Titik di peta')}, ${jarak(G.navi.left)}` : '';

Panels.prototype.map = function () {
  const S = G.S, T = G.town, B = G.baseMap, nav = G.navi, [mx, mz] = nav.from(); const pl = PLACES.filter(p => T.pts[p[1]] && (p[1] !== 'rumah2' || S.house)).map(p => { const a = T.acts.find(q => q.fn === 'shop:' + p[1]), o = a ? [a.x, a.z] : T.pts[p[1]]; return { n: p[0], x: o[0], z: o[1], c: PIN[p[2]][0], i: PIN[p[2]][1] }; }); const st = G.story.target(), car = G.player.car, boat = G.player.boat;
  if (boat && G.player.mode !== 'boat') pl.unshift({ n: 'Perahumu', x: boat.pos.x, z: boat.pos.z, c: '#0f8f9c', i: 'boat' }); if (car && G.player.mode !== 'car') pl.unshift({ n: 'Kendaraanmu', x: car.pos.x, z: car.pos.z, c: '#2f8a4a', i: 'bus' });
  for (const id in G.life.people) { const p = G.life.people[id]; if (p.on && (p.mk.visible || p.mk2.visible)) pl.unshift({ n: p.d.n + (p.mk2.visible ? ', lapor quest' : ', ada quest'), x: p.pos.x, z: p.pos.z, c: p.mk2.visible ? '#2f9e5b' : '#ff7a1f', t: p.mk2.visible ? '?' : '!' }); } if (st) pl.unshift({ n: 'Tujuan cerita', x: st[0], z: st[1], c: '#e0391f', t: '★', story: 1 });
  const v = this.mv ||= { s: 1.6 }; v.x = mx; v.z = mz; v.s = clamp(v.s, 1.1, 5); let sel = null, cv, c, W, H, D, hit = [], pre = null; const ptr = new Map(); let pin0 = 0, moved = 0;
  const X = x => (x - v.x) * v.s + W / 2, Z = z => (z - v.z) * v.s + H / 2, min = () => Math.max(.42, Math.min(W / 1050, H / 1000));
  const lim = () => { v.s = clamp(v.s, min(), 7); v.x = clamp(v.x, X0 + 60, X0 + SIZE - 200); v.z = clamp(v.z, Z0 + 180, Z0 + SIZE - 60); }; const F = (w, s) => `${w} ${s}px "M PLUS Rounded 1c",sans-serif`;
  const line = (p, a, b) => { c.beginPath(); for (let i = a; i < b; i++) i === a ? c.moveTo(X(p[i][0]), Z(p[i][1])) : c.lineTo(X(p[i][0]), Z(p[i][1])); c.stroke(); };
  const rute = (r, col) => { const p = r.p, cut = r.cut < 0 ? p.length : Math.max(r.cut, 0); c.lineCap = c.lineJoin = 'round'; for (const [w, k] of [[10, '#fff'], [6, col]]) { c.lineWidth = w; c.strokeStyle = k; if (cut > 1) line(p, 0, cut); if (cut < p.length) { c.setLineDash(w > 6 ? [] : [10, 10]); line(p, Math.max(0, cut - 1), p.length); c.setLineDash([]); } } };
  const draw = () => {
    if (!cv?.isConnected) return; const r = cv.getBoundingClientRect(); D = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; if (cv.width !== Math.round(W * D) || cv.height !== Math.round(H * D)) { cv.width = Math.round(W * D); cv.height = Math.round(H * D); } lim(); c = cv.getContext('2d'); c.setTransform(D, 0, 0, D, 0, 0); c.fillStyle = '#12606e'; c.fillRect(0, 0, W, H); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(B.cv, X(B.x0), Z(B.z0), SIZE * v.s, SIZE * v.s);
    c.lineCap = c.lineJoin = 'round'; for (const pass of [0, 1]) { for (const q of ROADS) { const w = Math.max(q.hw * 2 * v.s, q.t === 'aspal' ? 3.4 : 1.8); c.lineWidth = w + (pass ? 0 : 2.4); c.strokeStyle = pass ? q.t === 'aspal' ? '#fff6dc' : '#f0d8a4' : '#b89a64'; line(q.p, 0, q.p.length); } const w = Math.max(9 * v.s, 3); c.lineWidth = w + (pass ? 0 : 2.4); c.strokeStyle = pass ? '#fff6dc' : '#b89a64'; for (const x of CITYX) line([[x, -40], [x, 256]], 0, 2); for (const z of CITYZ) line([[78, z], [382, z]], 0, 2); }
    if (v.s > 1.5) { for (const b of this.mapBox ||= this.boxes()) { const x = X(b.x), y = Z(b.z), q = b.q * v.s; if (x < -q || y < -q || x > W + q || y > H + q) continue; c.setTransform(D * b.c, -D * b.s, D * b.s, D * b.c, D * x, D * y); c.fillStyle = b.f; c.fillRect(-b.w * v.s, -b.d * v.s, b.w * 2 * v.s, b.d * 2 * v.s); } c.setTransform(D, 0, 0, D, 0, 0); }
    if (S.way && nav.route && !pre) rute({ ...nav.route, p: nav.route.p }, '#1f7bf0'); if (pre) rute(pre, '#1f7bf0');
    const used = [], box = (x, y, w, h) => { for (const u of used) if (x < u[0] + u[2] && x + w > u[0] && y < u[1] + u[3] && y + h > u[1]) return false; used.push([x, y, w, h]); return true; }; c.textAlign = 'center'; c.textBaseline = 'middle'; hit = [];
    const R = v.s > 1.1 ? 14 : 11, pin = (p, on) => { const x = X(p.x), y = Z(p.z), q = on ? R + 5 : R; if (x < -30 || y < -30 || x > W + 30 || y > H + 40) return; if (!on && !p.t && used.some(u => u[4] && Math.hypot(u[5] - x, u[6] - y) < R * 1.35)) return; hit.push([x, y - q * .5, p]); used.push([x - q, y - q * 2, q * 2, q * 2, 1, x, y]); c.beginPath(); c.moveTo(x, y); c.lineTo(x - q * .55, y - q * .75); c.arc(x, y - q * 1.25, q, Math.PI * .8, Math.PI * 2.2); c.closePath(); c.fillStyle = p.c; c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.fill(); c.stroke(); if (p.t) { c.fillStyle = '#fff'; c.font = F(900, q * 1.35); c.fillText(p.t, x, y - q * 1.2); } else { c.save(); const k = q * 1.2 / 24; c.translate(x - 12 * k, y - q * 1.25 - 12 * k); c.scale(k, k); c.strokeStyle = '#fff'; c.lineWidth = 2.6; c.stroke(new Path2D(iconPath(p.i))); c.restore(); } };
    if (sel) pin(sel, 1); else if (S.way) pin({ x: S.way[0], z: S.way[1], c: '#1f7bf0', i: 'pin', n: S.wn || 'Tujuan' }, 1); for (const p of pl) if (p !== sel) pin(p);
    const text = (t, x, y, f, h, col = '#fff', br = '#0c2f3a') => { c.font = f; c.lineWidth = 4; c.strokeStyle = br; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); }; for (const [n, x, z] of AREA) { c.font = F(900, 17); const w = c.measureText(n).width, a = X(x), b = Z(z); if (v.s < 2.6 && box(a - w / 2, b - 10, w, 20)) text(n, a, b, F(900, 17), 20); } if (v.s > 1.35 || sel) for (const [x, y, p] of [...hit]) { if (v.s <= 1.35 && p !== sel) continue; c.font = F(800, 13); const n = p.n.split(',')[0], w = c.measureText(n).width; if (box(x - w / 2, y + 10, w, 16)) text(n, x, y + 18, F(800, 13), 16, '#0c2f3a', '#fff'); }
    const a = X(mx), b = Z(mz); c.beginPath(); c.arc(a, b, 19, 0, 7); c.fillStyle = 'rgba(40,120,224,.25)'; c.fill(); c.save(); c.translate(a, b); c.rotate(Math.PI - G.player.ry); c.beginPath(); c.moveTo(0, -14); c.lineTo(10, 11); c.lineTo(0, 5); c.lineTo(-10, 11); c.closePath(); c.fillStyle = '#2878e0'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#fff'; c.stroke(); c.restore();
  };
  const card = () => {
    const e = $('#panel .mc'); if (!e) return; const on = !sel && S.way && nav.route, r = pre || nav.route; e.hidden = !sel && !on; if (e.hidden) return; $('#panel .mh')?.classList.add('off'); const m = sel ? r.len : nav.left, v2 = G.player.mode === 'car' ? 9 : 5.2, sea = r.dock ? `<br>Naik perahu dari ${r.dock}.` : r.cut === 0 && G.player.mode !== 'boat' ? '<br>Belum ada jalan ke sini, ini garis lurusnya.' : '';
    e.innerHTML = `<div class="m"><b>${esc(sel ? sel.n : S.wn || 'Titik di peta')}</b><span>${jarak(m)}, sekitar ${lama(m / v2)}${G.player.mode === 'car' ? ' berkendara' : G.player.mode === 'boat' ? ' naik perahu' : ' lari'}${sea}</span></div>${sel ? `<button class="btn red" data-do="rute">Rute ke sini</button><button class="btn ghost" data-do="batal" aria-label="Batal pilih">${ic('x')}</button>` : '<button class="btn ghost" data-do="clr">Hapus rute</button>'}`;
  };
  const pick = (p, fly) => { sel = p; pre = nav.plan([p.x, p.z]); if (fly) { const q = pre.p, xs = q.map(a => a[0]), zs = q.map(a => a[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs); v.x = (x0 + x1) / 2; v.z = (z0 + z1) / 2; v.s = clamp(Math.min((W - 90) / (x1 - x0 + 20), (H - 230) / (z1 - z0 + 20)), min(), 3.4); v.z += 40 / v.s; } draw(); card(); };
  const zoom = (k, x = W / 2, y = H / 2) => { const wx = v.x + (x - W / 2) / v.s, wz = v.z + (y - H / 2) / v.s; v.s = clamp(v.s * k, min(), 7); v.x = wx - (x - W / 2) / v.s; v.z = wz - (y - H / 2) / v.s; draw(); };
  const near = pl.map((p, i) => [p, i, dist2(p.x, p.z, mx, mz)]).sort((a, b) => a[2] - b[2]), qs = near.filter(o => o[0].t && !o[0].story).sort((a, b) => (b[0].t === '?') - (a[0].t === '?')), top = [...near.filter(o => o[0].story), ...qs.slice(0, 3)], order = [...top, ...near.filter(o => !o[0].t), ...qs.slice(3)]; let ro;
  this.panel({
    title: 'Peta', cls: 'mapf', body: () => `<div class="mw"><canvas id="mapc" aria-label="Peta dunia, geser dan cubit buat zum"></canvas><div class="mz"><button data-do="in" aria-label="Perbesar">+</button><button data-do="out" aria-label="Perkecil">−</button><button data-do="me" aria-label="Posisi kamu">${ic('pin')}</button></div><p class="mh">Ketuk tempat buat bikin rute. Geser dan cubit buat lihat sekitar.</p><div class="mc" hidden></div></div><div class="ml">${order.map(([p, i, d]) => `<button data-do="go:${i}"><i style="background:${p.c}">${p.t || ic(p.i)}</i><span><b>${esc(p.n.split(',')[0])}</b><small>${jarak(d)}</small></span></button>`).join('')}</div>`,
    do: { in: () => zoom(1.5), out: () => zoom(1 / 1.5), me: () => { v.x = mx; v.z = mz; v.s = Math.max(v.s, 1.8); draw(); }, go: i => pick(pl[+i], 1), batal: () => { sel = pre = null; draw(); card(); }, rute: () => { nav.set([sel.x, sel.z], sel.n.split(',')[0], sel.story, pre); const n = sel.n; this.close(); this.hud(); this.toast('Rute ke ' + n.split(',')[0] + ' dipasang. Ikutin panah biru.', 'good'); }, clr: () => { nav.stop(); this.hud(); draw(); card(); this.toast('Rute dihapus.'); } },
    after: e => {
      cv = $('#mapc', e); ro?.disconnect(); ro = new ResizeObserver(draw); ro.observe(cv); draw(); card(); const pos = q => { const r = cv.getBoundingClientRect(); return [q.clientX - r.left, q.clientY - r.top]; };
      cv.onpointerdown = q => { cv.setPointerCapture?.(q.pointerId); ptr.set(q.pointerId, pos(q)); if (ptr.size === 1) moved = 0; else moved = 99; const a = [...ptr.values()]; if (a.length === 2) pin0 = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); $('.mh', e)?.classList.add('off'); };
      cv.onpointermove = q => { const o = ptr.get(q.pointerId); if (!o) return; const p = pos(q); if (ptr.size === 1) { moved += Math.hypot(p[0] - o[0], p[1] - o[1]); if (moved > 7) { v.x -= (p[0] - o[0]) / v.s; v.z -= (p[1] - o[1]) / v.s; draw(); } ptr.set(q.pointerId, p); } else { const m0 = [...ptr.values()]; ptr.set(q.pointerId, p); const a = [...ptr.values()], d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]), cx = (a[0][0] + a[1][0]) / 2, cy = (a[0][1] + a[1][1]) / 2, ox = (m0[0][0] + m0[1][0]) / 2, oy = (m0[0][1] + m0[1][1]) / 2; v.x -= (cx - ox) / v.s; v.z -= (cy - oy) / v.s; zoom(d / (pin0 || d), cx, cy); pin0 = d; } };
      cv.onpointerup = q => { const p = ptr.get(q.pointerId); ptr.delete(q.pointerId); if (!p || moved > 7) return; let b = null, d = 26; for (const [x, y, k] of hit) { const l = Math.hypot(x - p[0], y - p[1]); if (l < d) { d = l; b = k; } } Audio.fx('ui'); if (b && b.i !== 'pin') pick(b); else { const x = v.x + (p[0] - W / 2) / v.s, z = v.z + (p[1] - H / 2) / v.s; pick({ n: 'Titik di peta', x: clamp(x, -780, 555), z: clamp(z, -615, 780), c: '#2878e0', i: 'pin' }); } }; cv.onpointercancel = q => ptr.delete(q.pointerId); cv.onwheel = q => { q.preventDefault(); zoom(q.deltaY < 0 ? 1.18 : 1 / 1.18, ...pos(q)); };
    }, closed: () => ro?.disconnect(),
  });
};
Panels.prototype.boxes = function () { const s = new Set(), o = [], C = ['#d8673f', '#4a7fb0', '#c8506a', '#5a8f6a', '#c98a3a']; for (const a of G.town.w.col.values()) for (const c of a) if (!s.has(c) && !c.r && Math.min(c.w, c.d) > 1.4 && c.w < 40) { s.add(c); const city = c.x > CITY.x0 && c.z > CITY.z0; o.push({ x: c.x, z: c.z, w: c.w, d: c.d, c: c.c, s: c.s, q: Math.hypot(c.w, c.d), f: city ? ['#b9a48c', '#a9b4bd', '#cdb597'][Math.abs(c.x * 7 + c.z | 0) % 3] : C[Math.abs(c.x * 3 + c.z * 5 | 0) % 5] }); } return o; };
