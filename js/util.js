// Alat bantu: acak ber-seed, noise, penyusun geometri dengan warna per-vertex.
import * as THREE from 'three';
import { uTx, TXGLSL } from './tekstur.js';

// Kabut dicampur sebelum tone mapping supaya warnanya menyatu dengan langit.
THREE.ShaderChunk.opaque_fragment += '\n#ifdef USE_FOG\n gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,smoothstep(fogNear,fogFar,vFogDepth)*.96);\n#endif\n';
THREE.ShaderChunk.fog_fragment = '';

export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const TAU = Math.PI * 2;
export const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
export const dampAng = (a, b, k, dt) => a + angDiff(a, b) * (1 - Math.exp(-k * dt));
export const dist2 = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);

export function rng(seed) {
  let s = seed >>> 0 || 1;
  const f = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.range = (a, b) => a + f() * (b - a);
  f.int = (a, b) => Math.floor(a + f() * (b - a + 1));
  f.pick = a => a[Math.floor(f() * a.length)];
  return f;
}
export const hashStr = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

const P = new Uint8Array(512); { const r = rng(77), p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) P[i] = p[i & 255]; }
export function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), X = xi & 255, Y = yi & 255;
  const a = P[P[X] + Y], b = P[P[X + 1] + Y], c = P[P[X] + ((Y + 1) & 255)], d = P[P[X + 1] + ((Y + 1) & 255)];
  return ((a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v) / 127.5 - 1;
}
export function fbm(x, y, o = 4) { let s = 0, a = .5, n = 0; for (let i = 0; i < o; i++) { s += a * noise(x, y); n += a; x = x * 2.03 + 17.3; y = y * 2.03 + 9.1; a *= .5; } return s / n; }

const _c = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _v = new THREE.Vector3(), _n3 = new THREE.Matrix3();
const cache = new Map();
const geo = (k, f) => { if (!cache.has(k)) { const g = f(); cache.set(k, g); if (k[0] !== 't') g.padat = 1; } return cache.get(k); };

// Catatan benda padat: selama PADAT.L diisi daftar, tiap kotak, tabung, dan bola yang dibikin GB ikut dicatat
// letak dan ukurannya. Nanti World.pasangPadat mengubahnya jadi penghalang, jadi benda baru otomatis nggak bisa ditembus.
export const PADAT = { L: null, g: null, x: 0, y: 0, z: 0 };
// g: grup yang cuma kadang muncul (tenda acara). x, y, z: letak grupnya
export function catat(L, f, g = null, x = 0, y = 0, z = 0) { const o = { ...PADAT }; Object.assign(PADAT, { L, g, x, y, z }); try { return f(); } finally { Object.assign(PADAT, o); } }
function rekam(geom, M, mat) {
  if (!geom.boundingBox) geom.computeBoundingBox(); const b = geom.boundingBox, e = M.elements, h = [(b.max.x - b.min.x) / 2, (b.max.y - b.min.y) / 2, (b.max.z - b.min.z) / 2], A = [0, 1, 2].map(k => [e[k * 4] * h[k], e[k * 4 + 1] * h[k], e[k * 4 + 2] * h[k]]), c = _v.set((b.max.x + b.min.x) / 2, (b.max.y + b.min.y) / 2, (b.max.z + b.min.z) / 2).applyMatrix4(M);
  PADAT.L.push({ x: c.x + PADAT.x, y: c.y + PADAT.y, z: c.z + PADAT.z, A, mat, g: PADAT.g });
}

// kotak bersudut tumpul: tiap pojok jadi 3 titik, normalnya menyebar jadi tepinya kelihatan membulat
function softBox(w, h, d, r) {
  const g = new THREE.BufferGeometry(), p = [], n = [], ix = [], id = {}, H = [w / 2, h / 2, d / 2], k = .25;
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) for (const u of [-1, 1]) for (const v of [-1, 1]) { const b = (a + 1) % 3, c = (a + 2) % 3, q = [0, 0, 0], m = [0, 0, 0]; q[a] = s * H[a]; q[b] = u * (H[b] - r); q[c] = v * (H[c] - r); m[a] = s; m[b] = u * k; m[c] = v * k; const l = Math.hypot(...m), key = [0, 0, 0]; key[a] = s; key[b] = u; key[c] = v; id[a + '' + key] = p.length / 3; p.push(...q); n.push(m[0] / l, m[1] / l, m[2] / l); }
  const V = (a, x, y, z) => id[a + '' + [x, y, z]], tri = (i, j, l) => { const A = i * 3, B = j * 3, C = l * 3, ux = p[B] - p[A], uy = p[B + 1] - p[A + 1], uz = p[B + 2] - p[A + 2], vx = p[C] - p[A], vy = p[C + 1] - p[A + 1], vz = p[C + 2] - p[A + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; if (nx * (n[A] + n[B] + n[C]) + ny * (n[A + 1] + n[B + 1] + n[C + 1]) + nz * (n[A + 2] + n[B + 2] + n[C + 2]) < 0) ix.push(i, l, j); else ix.push(i, j, l); }, quad = (a, b, c, e) => { tri(a, b, c); tri(b, e, c); };
  const at = (a, s, b, u, c, v) => { const q = [0, 0, 0]; q[a] = s; q[b] = u; q[c] = v; return q; };
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) { const b = (a + 1) % 3, c = (a + 2) % 3; quad(V(a, ...at(a, s, b, -1, c, -1)), V(a, ...at(a, s, b, 1, c, -1)), V(a, ...at(a, s, b, -1, c, 1)), V(a, ...at(a, s, b, 1, c, 1))); for (const u of [-1, 1]) quad(V(a, ...at(a, s, b, u, c, -1)), V(b, ...at(a, s, b, u, c, -1)), V(a, ...at(a, s, b, u, c, 1)), V(b, ...at(a, s, b, u, c, 1))); }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) tri(V(0, x, y, z), V(1, x, y, z), V(2, x, y, z));
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(ix); g.padat = 1; return g;
}

// bola dari segitiga: titik yang sama persis dipakai bareng (240 titik jadi 42), bentuknya nggak berubah
const bolaIco = d => { const g = new THREE.IcosahedronGeometry(1, d); if (!d) return g; const P = g.attributes.position, N = g.attributes.normal, id = new Map(), p = [], n = [], ix = []; for (let i = 0; i < P.count; i++) { const k = Math.round(P.getX(i) * 1e4) + ',' + Math.round(P.getY(i) * 1e4) + ',' + Math.round(P.getZ(i) * 1e4); let v = id.get(k); if (v === undefined) { id.set(k, v = p.length / 3); p.push(P.getX(i), P.getY(i), P.getZ(i)); n.push(N.getX(i), N.getY(i), N.getZ(i)); } ix.push(v); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); o.setIndex(ix); return o; };

// Laci angka yang melar sendiri. Satu dunia isinya jutaan titik; kalau pakai array biasa, waktu memuat bisa makan 1 GB lebih dan Safari di iPhone nutup halamannya.
// k = pengali buat angka 0..1 yang disimpan sebagai bilangan bulat kecil
export class Laci {
  constructor(T = Float32Array, k = 0) { this.a = new T(96); this.k = k; this.length = 0; }
  push() { const m = arguments.length, n = this.length, k = this.k; if (n + m > this.a.length) { const b = new this.a.constructor(Math.ceil((n + m) * 1.5)); b.set(this.a); this.a = b; } const a = this.a; for (let i = 0; i < m; i++) { const v = arguments[i]; a[n + i] = k ? Math.round(v > 1 ? k : v < -1 ? -k : v * k) : v; } return this.length = n + m; }
  pas() { return this.a.slice(0, this.length); }
}

// Penyusun geometri: semua bentuk digabung jadi satu mesh supaya ringan.
const ARAH = [0, 1, 1, 0, 1, 1, 0, 0, 1, 1]; // bahan yang polanya ikut arah hadap bangunan
export class GB {
  constructor(skin = false) { if (skin) { this.p = []; this.n = []; this.c = []; this.i = []; this.t = []; } else { this.p = new Laci(); this.n = new Laci(Int8Array, 127); this.c = new Laci(Uint16Array, 65535); this.i = new Laci(Uint32Array); this.t = new Laci(); } this.skin = skin; this.si = []; this.sw = []; this.base = new THREE.Matrix4(); this.bone = 0; this.mat = 0; this.uv = null; this.yf = 0; }
  at(x = 0, y = 0, z = 0, ry = 0, s = 1) { { const h = Math.PI / 2; this.yf = (((ry % h) + h) % h) / 3.6; if (this.yf > .435 || this.yf < .001) this.yf = 0; } this.base.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, ry, 0)), typeof s === 'number' ? _s.set(s, s, s) : _s.set(...s)); return this; }
  atM(m) { this.base.copy(m); return this; }
  // mat: 0 polos, 1 kayu, 2 batu, 3 kain, 4 genteng, 5 tembok
  add(g, color, m, o = {}) {
    const off = this.p.length / 3, P0 = g.attributes.position, N = g.attributes.normal, ix = g.index;
    const M = _m.multiplyMatrices(this.base, m); if (PADAT.L && g.padat) rekam(g, M, o.mat ?? this.mat); _n3.getNormalMatrix(M); _c.set(color);
    const m0 = o.mat ?? this.mat, mat = this.yf && !this.skin && ARAH[m0] ? m0 + this.yf : m0, ao = o.ao ?? 0;
    let lo = 0, hi = 1; if (ao) { g.computeBoundingBox(); lo = g.boundingBox.min.y; hi = g.boundingBox.max.y; }
    for (let i = 0; i < P0.count; i++) {
      _v.fromBufferAttribute(P0, i); const yy = _v.y; _v.applyMatrix4(M); this.p.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(N, i).applyMatrix3(_n3).normalize(); this.n.push(_v.x, _v.y, _v.z);
      const k = ao ? 1 - ao * (1 - (yy - lo) / (hi - lo)) : 1;
      this.c.push(_c.r * k, _c.g * k, _c.b * k); this.t.push(mat);
      if (this.skin) { const b = o.bone ?? this.bone; this.si.push(b, 0, 0, 0); this.sw.push(1, 0, 0, 0); }
    }
    if (ix) for (let i = 0; i < ix.count; i++) this.i.push(ix.getX(i) + off); else for (let i = 0; i < P0.count; i++) this.i.push(i + off);
    return this;
  }
  m(x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) { return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz)); }
  // kotak: y = sisi bawah
  box(x, y, z, w, h, d, color, o = {}) {
    const mn = Math.min(w, h, d), r = o.r ?? (o.ao === 0 ? 0 : Math.min(.09, mn * .26)); if (r > .03) { const g = softBox(w, h, d, Math.min(r, mn * .49)); this.add(g, color, this.m(x, o.c ? y : y + h / 2, z, 1, 1, 1, o.rx, o.ry, o.rz), { ao: .16, ...o }); return this; }
    return this.add(geo('box', () => new THREE.BoxGeometry(1, 1, 1)), color, this.m(x, o.c ? y : y + h / 2, z, w, h, d, o.rx, o.ry, o.rz), { ao: .16, ...o }); }
  cyl(x, y, z, r0, r1, h, color, o = {}) { const k = Math.round(r1 / Math.max(r0, 1e-4) * 50) / 50, seg = o.seg || 10, top = r0 < 1e-4; return this.add(geo(`c${top ? 'x' : k}_${seg}_${o.open ? 1 : 0}`, () => new THREE.CylinderGeometry(top ? 1 : k, top ? 0 : 1, 1, seg, 1, !!o.open)), color, this.m(x, o.c ? y : y + h / 2, z, top ? r1 : r0, h, top ? r1 : r0, o.rx, o.ry, o.rz), o); }
  sph(x, y, z, rx, ry, rz, color, o = {}) { const s = o.seg || 10; return this.add(geo('s' + s, () => new THREE.SphereGeometry(1, s, Math.max(4, Math.round(s * .7)))), color, this.m(x, y, z, rx, ry, rz, o.rx, o.ry, o.rz), o); }
  ico(x, y, z, rx, ry, rz, color, o = {}) { const d = o.d ?? 1; return this.add(geo('i' + d, () => bolaIco(d)), color, this.m(x, y, z, rx, ry, rz, o.rx, o.ry, o.rz), o); }
  tor(x, y, z, r, tube, color, o = {}) { const k = Math.round(tube / r * 100) / 100; const s = o.seg || 20; return this.add(geo(`t${k}_${s}_${o.arc || 0}`, () => new THREE.TorusGeometry(1, k, 6, s, o.arc || TAU)), color, this.m(x, y, z, r, r, r, o.rx, o.ry, o.rz), o); }
  // silinder antara dua titik
  rod(a, b, r0, r1, color, o = {}) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    const k = Math.round(r1 / r0 * 50) / 50, seg = o.seg || 6;
    return this.add(geo(`c${k}_${seg}_${o.open ? 1 : 0}`, () => new THREE.CylinderGeometry(k, 1, 1, seg, 1, !!o.open)), color, new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5), q, new THREE.Vector3(r0, L, r0)), o);
  }
  // permukaan bebas dari kisi titik [baris][kolom] = [x,y,z], normal halus
  grid(rows, color, o = {}) {
    const R = rows.length, C = rows[0].length, g = new THREE.BufferGeometry(), p = [], ix = [];
    for (const r of rows) for (const v of r) p.push(...v);
    for (let i = 0; i < R - 1; i++) for (let j = 0; j < C - 1; j++) { const a = i * C + j, b = a + 1, c = a + C, d = c + 1; ix.push(a, b, c, b, d, c); if (o.two) ix.push(a, c, b, b, c, d); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
    if (o.two) { const g2 = g.toNonIndexed(); g2.computeVertexNormals(); return this.add(g2, color, new THREE.Matrix4(), o); }
    g.computeVertexNormals(); return this.add(g, color, new THREE.Matrix4(), o);
  }
  // segitiga/poligon datar
  poly(pts, color, o = {}) { const g = new THREE.BufferGeometry(), p = []; for (let i = 1; i < pts.length - 1; i++) p.push(...pts[0], ...pts[i], ...pts[i + 1]); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return this.add(g, color, new THREE.Matrix4(), o); }
  // lembar atap tebal. rows: titik sisi bawah dari talang ke bubungan, x membesar. Tepinya ditutup gulungan genteng bulat.
  slab(rows, T, color, o = {}) {
    const top = rows.map(r => r.map(p => [p[0], p[1] + T, p[2]])), n = rows[0].length - 1, m = rows.length - 1, r = T * .66, mid = p => [p[0], p[1] + T * .5, p[2]];
    this.grid(o.rev ? top.map(r => r.slice().reverse()) : top, color, { mat: o.mat ?? 4 }); this.grid(o.rev ? rows : rows.map(r => r.slice().reverse()), o.under || '#d9a364', { mat: 1 });
    const edge = q => { for (let i = 0; i < q.length - 1; i++) { const a = q[i], b = q[i + 1], e = r * .3 / Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), t = [0, 1, 2].map(k => (b[k] - a[k]) * e); this.rod(a.map((v, k) => v - t[k]), b.map((v, k) => v + t[k]), r, r, color, { seg: 7, open: 1 }); } };
    for (const p of [rows[0][0], rows[0][n]]) this.sph(p[0], p[1] + T * .5, p[2], r, r, r, color, { seg: 7 }); edge(rows[0].map(mid)); edge(rows.map(q => mid(q[0]))); edge(rows.map(q => mid(q[n]))); if (o.tutup) edge(rows[m].map(mid));
    return this;
  }
  // atap pelana. (x,z) pusat, y = puncak dinding, w x d = ukuran dinding, h = tinggi bubungan.
  // Sisi bawah atap lewat persis di puncak dinding, jadi tidak ada celah; di luar dinding atap turun lebih landai.
  // o.det = GB lain buat detail kecil yang cuma digambar kalau dekat
  roof(x, y, z, w, d, h, color, o = {}) {
    const ov = o.over ?? .8, lift = o.curve ?? .1, hw = w / 2, hd = d / 2, W = hw + ov, D = hd + ov, k = h / hd, sc = Math.min(1, Math.max(.3, w / 7)), T = .24 * sc, wood = o.trim || '#a8683c', D2 = o.det || this;
    const xs = [-W, -hw - ov * .5, -hw, hw, hw + ov * .5, W], up = X => lift * Math.pow(Math.max(0, Math.abs(X) - hw) / ov, 2), yb = a => a <= hd ? h * (1 - a / hd) : -k * .7 * (a - hd);
    for (const s of [1, -1]) this.slab([D, hd, 0].map(a => xs.map(X => [x + X, y + yb(a) + up(X), z + s * a])), T, color, { rev: s < 0, under: o.under, mat: o.mat });
    for (const s of [1, -1]) { const X = x + s * hw, q = [[X, y - .02, z + s * hd], [X, y - .02, z - s * hd], [X, y + h + T * .5, z]]; this.poly(q, o.wall || '#efe6d3', { mat: 5 });
      // papan lis di bawah tepi atap
      if (sc > .6) for (const t of [1, -1]) { const L = Math.hypot(hd, h), an = Math.atan2(h, hd); D2.box(x + s * (W - .16), y + h / 2 - .1 + lift * .7, z + t * hd / 2, .1, .24, L, wood, { mat: 1, c: 1, rx: t * an, ao: 0 }); } }
    // kasau di bawah talang
    if (sc > .6) for (const s of [1, -1]) { const n = Math.round(w / .95), an = Math.atan(k * .7); for (let i = 0; i <= n; i++) D2.box(x - hw + i * w / n, y - k * .35 * ov - .07, z + s * (hd + ov * .46), .13, .15, ov * .9 / Math.cos(an), wood, { mat: 1, c: 1, rx: s * an, ao: 0 }); }
    const rc = o.ridge || color, ry = y + h + T + .06 * sc + 0, rr = .24 * sc; this.rod([x - W, ry + lift, z], [x - hw, ry, z], rr, rr, rc, { seg: 8, open: 1 }); this.rod([x - hw, ry, z], [x + hw, ry, z], rr, rr, rc, { seg: 8, open: 1 }); this.rod([x + hw, ry, z], [x + W, ry + lift, z], rr, rr, rc, { seg: 8, open: 1 });
    for (const s of [1, -1]) this.cyl(x + s * (W + .02), ry + lift, z, rr * 1.45, rr * 1.45, .2 * sc, rc, { c: 1, rz: Math.PI / 2, seg: 10 });
    return this;
  }
  // tabung bercincin untuk badan/lengan/kaki. rings: {x,y,z,rx,rz,c,w:[tulang,bobot,...],e}
  loft(rings, seg = 12, o = {}) {
    const p = [], ix = [], col = [], si = [], sw = [], R = rings.length;
    rings.forEach((r, i) => { for (let j = 0; j <= seg; j++) { const a = j / seg * TAU, e = r.e || 1, cs = Math.cos(a), sn = Math.sin(a); p.push((r.x || 0) + Math.sign(cs) * Math.pow(Math.abs(cs), e) * r.rx, r.y + (r.f ? r.f(cs, sn) : 0), (r.z || 0) + Math.sign(sn) * Math.pow(Math.abs(sn), e) * (r.rz ?? r.rx)); _c.set(r.cf ? r.cf(cs, sn) : r.c); col.push(_c.r, _c.g, _c.b); const w = (r.wf ? r.wf(cs, sn) : r.w) || [0, 1]; si.push(w[0], w[2] || 0, w[4] || 0, w[6] || 0); sw.push(w[1], w[3] || 0, w[5] || 0, w[7] || 0); } });
    const C = seg + 1; for (let i = 0; i < R - 1; i++) for (let j = 0; j < seg; j++) { const a = i * C + j, b = a + 1, c = a + C, d = c + 1; if (rings[i].cut) continue; ix.push(a, b, c, b, d, c); if (o.two) ix.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
    // arah: cincin turun ke bawah menghasilkan muka ke luar
    if (rings[R - 1].y > rings[0].y !== !!o.flip) { for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; g.setIndex(ix); }
    if (!o.two) g.computeVertexNormals(); else { g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i < rings.length; i++) for (let j = 0; j <= seg; j++) { const a = j / seg * TAU; N.setXYZ(i * C + j, Math.cos(a), .1, Math.sin(a)); } }
    const N = g.attributes.normal; for (let i = 0; i < R; i++) { const a = i * C, b = a + seg; const x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); }
    const off = this.p.length / 3; _n3.getNormalMatrix(this.base);
    for (let i = 0; i < p.length / 3; i++) { _v.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]).applyMatrix4(this.base); this.p.push(_v.x, _v.y, _v.z); _v.fromBufferAttribute(N, i).applyMatrix3(_n3).normalize(); this.n.push(_v.x, _v.y, _v.z); }
    for (const v of col) this.c.push(v); for (let i = 0; i < p.length / 3; i++) this.t.push(o.mat ?? this.mat);
    if (this.skin) { for (const v of si) this.si.push(v); for (const v of sw) this.sw.push(v); }
    for (const v of ix) this.i.push(v + off); return this;
  }
  // mesh hasil pahatan. col: warna atau fungsi (x,y,z,i)=>Color, w: bobot tulang (x,y,z)=>[tulang,bobot,...]
  raw(m, col, o = {}) {
    const off = this.p.length / 3, fn = typeof col === 'function' ? col : null, k = o.ao ?? 1, cc = new THREE.Color(fn ? '#fff' : col), fw = typeof o.w === 'function' ? o.w : null, fm = typeof o.mat === 'function' ? o.mat : null, fl = !!o.mirror;
    for (let i = 0; i < m.p.length; i += 3) {
      const x = m.p[i], y = m.p[i + 1], z = m.p[i + 2]; _v.set(fl ? -x : x, y, z).applyMatrix4(this.base); this.p.push(_v.x, _v.y, _v.z); _n3.getNormalMatrix(this.base); _v.set(fl ? -m.n[i] : m.n[i], m.n[i + 1], m.n[i + 2]).applyMatrix3(_n3).normalize(); this.n.push(_v.x, _v.y, _v.z);
      const c = fn ? fn(x, y, z, i / 3) : cc, a = m.ao ? 1 - k * (1 - m.ao[i / 3]) : 1; this.c.push(c.r * a, c.g * a * (.94 + .06 * a), c.b * a * (.94 + .06 * a)); this.t.push(fm ? fm(x, y, z) : o.mat ?? this.mat);
      if (this.skin) { const w = fw ? fw(fl ? -x : x, y, z) : o.w || [o.bone ?? this.bone, 1]; this.si.push(w[0], w[2] || 0, w[4] || 0, w[6] || 0); this.sw.push(w[1], w[3] || 0, w[5] || 0, w[7] || 0); }
    }
    for (let i = 0; i < m.ix.length; i += 3) if (fl) this.i.push(m.ix[i] + off, m.ix[i + 2] + off, m.ix[i + 1] + off); else this.i.push(m.ix[i] + off, m.ix[i + 1] + off, m.ix[i + 2] + off); return this;
  }
  get empty() { return !this.p.length; }
  // sesudah jadi mesh, bahan mentahnya dibuang
  lepas() { this.p = this.n = this.c = this.i = this.t = this.w = this.s = null; }
  // versi padat: arah 4 byte, warna 8 byte (yang keempat kosong, biar pas kelipatan 4)
  padat() {
    const g = new THREE.BufferGeometry(), v = this.p.length / 3, n = new Int8Array(v * 4), c = new Uint16Array(v * 4), N = this.n.a, C = this.c.a; for (let i = 0, a = 0, b = 0; i < v; i++, a += 4, b += 3) { n[a] = N[b]; n[a + 1] = N[b + 1]; n[a + 2] = N[b + 2]; c[a] = C[b]; c[a + 1] = C[b + 1]; c[a + 2] = C[b + 2]; }
    g.setAttribute('position', new THREE.BufferAttribute(this.p.pas(), 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 4, true)); g.setAttribute('color', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(c, 4), 3, 0, true)); g.setAttribute('aMat', new THREE.BufferAttribute(this.t.pas(), 1));
    const I = this.i.a.subarray(0, this.i.length); g.setIndex(new THREE.BufferAttribute(v < 65535 ? new Uint16Array(I) : I.slice(), 1)); g.computeBoundingSphere(); return g;
  }
  build() {
    if (!this.skin) return this.padat();
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aMat', new THREE.Float32BufferAttribute(this.t, 1));
    if (this.skin) { g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); for (let i = 0; i < this.sw.length; i += 4) { const w = this.sw[i] + this.sw[i + 1] + this.sw[i + 2] + this.sw[i + 3] || 1; for (let q = 0; q < 4; q++) this.sw[i + q] /= w; } g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4)); }
    g.setIndex(this.i); g.computeBoundingSphere(); return g;
  }
}

// Uniform bersama untuk seluruh dunia
export const U = { time: { value: 0 }, night: { value: 0 }, snow: { value: 0 }, wet: { value: 0 }, wind: { value: 1 }, tint: { value: new THREE.Color(1, 1, 1) }, player: { value: new THREE.Vector3() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, detail: { value: 1 } };

// Material permukaan bertekstur timbul. Nomor bahan: 1 kayu, 2 batu, 3 kain, 4 genteng, 5 tembok, 7 kaca, 8 aspal, 9 ubin, 10 kulit kayu.
// Pecahan nomor bahan menyimpan arah hadap bangunan supaya papan dan genteng ikut miring bersama bangunannya.
const TEXGLSL = TXGLSL + `
float surf(vec3 p,vec3 n,float mm,inout vec3 c,float wet){float m=floor(mm+.5);if(m>6.5&&m<7.5)return 1.;
 float w=max(fract(mm+.5)-.5,0.)*3.6,cw=cos(w),sw=sin(w);vec3 P=vec3(cw*p.x-sw*p.z,p.y,sw*p.x+cw*p.z),M=vec3(cw*n.x-sw*n.z,n.y,sw*n.x+cw*n.z),a=abs(M),T,B;vec2 q;
 if(a.y>a.x&&a.y>a.z){q=P.xz;T=vec3(1,0,0);B=vec3(0,0,1);}else if(a.x>a.z){q=P.zy;T=vec3(0,0,1);B=vec3(0,1,0);}else{q=P.xy;T=vec3(1,0,0);B=vec3(0,1,0);}
 vec2 uv=q*.31;float l=0.,k=0.,f=1.;
 if(m<.5);else if(m<1.5){uv=q*vec2(.65,.4);l=1.;k=.85;}else if(m<2.5){uv=q*vec2(.4,.6);l=2.;k=1.1;}else if(m<3.5){uv=q*3.6;l=3.;k=.5;}
 else if(m<4.5){if(a.z>a.x){q=vec2(P.x,P.y);T=vec3(1,0,0);B=normalize(vec3(0,a.z,a.y*-sign(M.z))+1e-5);}else{q=vec2(P.z,P.y);T=vec3(0,0,1);B=normalize(vec3(a.y*-sign(M.x),a.x,0)+1e-5);}uv=q*vec2(.358,.65);l=4.;k=1.15;}
 else if(m<5.5){uv=q*.45;l=5.;k=.9;f=1.+.2*(1.-a.y);}else if(m<8.5){uv=q*.5;l=8.;k=.8;}else if(m<9.5){uv=q*.62;l=9.;k=1.;}else{uv=q*.6;l=10.;k=1.;}
 vec4 t=tx(uv,l);if(l<.5)return .97+.06*t.r;
 vec3 g=T*(t.r-.502)+B*(t.g-.502);g=vec3(cw*g.x+sw*g.z,g.y,cw*g.z-sw*g.x);gN=g*2.*k;gGl=t.a;
 if(l==1.)c=mix(c,vec3(dot(c,vec3(.33))),t.a*.4);else if(l==2.||l==9.)c=mix(c,c*vec3(.62,.86,.42),t.a*(l==2.?.75:.35));else if(l==4.)c=mix(c,c*.7+vec3(.05,.06,.03),t.a*.45);else if(l==5.)c*=1.-vec3(.05,.08,.13)*t.a;else if(l==8.){c*=1.-.16*t.a;}
 return t.b*2.*f;
}`;
export function surfaceMat(o = {}) {
  const skinned = o.skin, m = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: o.shine || 34, specular: '#ffffff', side: o.two ? THREE.DoubleSide : THREE.FrontSide });
  m.onBeforeCompile = s => {
    s.uniforms.uTx = uTx; s.uniforms.uSnow = U.snow; s.uniforms.uWet = U.wet; s.uniforms.uNight = U.night;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aMat;varying float vM;varying vec3 vP;varying vec3 vNw;varying vec3 vL;varying vec3 vNl;varying vec3 vV;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=aMat;vL=position;vNl=normal;' + (skinned ? 'vP=position;vNw=normal;' : 'vP=(modelMatrix*vec4(position,1.)).xyz;vNw=normalize(mat3(modelMatrix)*normal);'))
      .replace('#include <project_vertex>', '#include <project_vertex>\nvV=-mvPosition.xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vM;varying vec3 vP;varying vec3 vNw;varying vec3 vL;varying vec3 vNl;varying vec3 vV;uniform float uSnow;uniform float uWet;uniform float uNight;uniform mat3 normalMatrix;\n' + TEXGLSL)
      .replace('#include <color_fragment>', `#include <color_fragment>
 {vec3 sc=diffuseColor.rgb;float sa=surf(vL,vNl,vM,sc,uWet);diffuseColor.rgb=sc*sa;}` + (skinned ? '' : `
 // dinding bangunan: noda air turun, warna belang halus, dan pudar kena matahari
 if(abs(vNw.y)<.45&&(vM<.5||(vM>1.5&&vM<2.5)||(vM>4.5&&vM<5.5))){float wh=dot(vP.xz,vec2(vNw.z,-vNw.x)),wk=vM>4.5?1.:.55;float wa=tx(vec2(wh*.13+vP.y*.012,vP.y*.045),0.).r,wb=tx(vec2(wh*.047+3.,vP.y*.06),0.).r,wc=tx(vec2(wh*.9,vP.y*.8),0.).r;
 float ws=smoothstep(.5,.9,wa)*.11+(wb-.5)*.2+(wc-.5)*.08;diffuseColor.rgb*=1.-clamp(ws,-.1,.3)*wk;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.93,.9,.8),smoothstep(.5,.9,wa)*.4*wk);}`) + (o.snow === false || skinned ? '' : ` diffuseColor.rgb*=1.-.22*uWet*step(.4,vNw.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.9,.96),uSnow*smoothstep(.45,.75,vNw.y+.12*tx(vP.xz*.2,0.).r));`))
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
${skinned ? '' : 'normal=normalize(normal+normalMatrix*gN);'}`)
      .replace('#include <specularmap_fragment>', `float sm=floor(vM+.5);float specularStrength=sm<.5?.2:sm<1.5?.09:sm<2.5?.05:sm<3.5?.03:sm<4.5?.14:sm<5.5?.03:sm<7.5?.75:.05;specularStrength*=1.+uWet*(sm>7.5?3.+9.*gGl:2.);`)
      .replace('#include <opaque_fragment>', `float rim=pow(1.-clamp(dot(normalize(vV),normalize(vNormal)),0.,1.),3.);${skinned ? '' : 'if(vM>6.5&&vM<7.5){vec3 rf=reflect(normalize(vP-cameraPosition),normalize(vNw));float sk=smoothstep(-.05,.9,rf.y);outgoingLight+=(vec3(.5,.62,.75)*sk+.25*smoothstep(.62,.7,rf.y))*(.12+.5*rim)*(1.-.8*uNight);}'}outgoingLight+=diffuseColor.rgb*rim*${skinned ? '.55' : '.2'}*(1.-.6*uNight);\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'surf' + (skinned ? 1 : 0) + (o.snow === false ? 1 : 0);
  return m;
}
export const MAT = { solid: surfaceMat(), item: surfaceMat({ snow: false }), char: surfaceMat({ skin: true }), two: surfaceMat({ snow: false, two: true }) };

export function mesh(gb, mat = MAT.solid, sh = true) { const m = new THREE.Mesh(gb.build(), mat); m.castShadow = sh; m.receiveShadow = sh; return m; }
export const rp = n => '¥' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const kg = w => w < 1 ? Math.round(w * 1000) + ' g' : w.toFixed(w < 10 ? 2 : 1).replace('.', ',') + ' kg';
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
