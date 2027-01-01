// Dunia: ketinggian tanah, sungai, danau, laut, langit, cuaca, pepohonan, rumput.
import * as THREE from 'three';
import { uAtap, ATAP_GLSL } from './hujan.js';
import { leafTex, makeTrees, grassGeo, flowerGeo } from './nature.js';
import { clamp, lerp, smooth, noise, fbm, rng, GB, U, MAT, TAU, damp } from './util.js';
import { uTx, TXGLSL } from './tekstur.js';

export const X0 = -800, Z0 = -800, STEP = 2.5, N = 641, SIZE = 1600;
export const LAKE = { x: -165, z: 104, a: 88, b: 58 }, GUNUNG = { x: -80, z: -262, r: 62, y: 24 }, CITY = { x0: 70, x1: 390, z0: -50, z1: 269, y: 3.2 }, CANAL = { x: 285, hw: 8, z0: -40 };
export const CITYX = [92, 155, 218, 340], CITYZ = [-22, 45, 112, 179, 244]; // sumbu jalan kota
export const COAST = x => 300 + 22 * noise(x * .008, 3.3) + 9 * noise(x * .03, 8.1);
const cat = (pts, st = 7) => { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal'); const n = Math.ceil(c.getLength() / st); return c.getSpacedPoints(n).map(v => [v.x, v.z]); };
export const RIVERS = [
  { hw: 8, p: cat([[-180, -830], [-225, -620], [-300, -440], [-285, -260], [-312, -90], [-290, 15], [-272, 52], [-232, 86]]) },
  { hw: 8, p: cat([[-95, 126], [-46, 182], [-34, 250], [-28, 345]]) },
  { hw: 4.8, p: cat([[-830, -330], [-650, -275], [-500, -240], [-380, -258], [-288, -262]]) },
  { hw: 6.2, p: cat([[-830, 110], [-690, 130], [-600, 160], [-545, 215], [-505, 280], [-485, 360]]) },
];
export const ROADS = [
  { t: 'aspal', hw: 3.6, p: cat([[-640, 26], [-540, 18], [-395, 18], [-335, 18], [-290, 15], [-240, 5], [-165, -3], [-80, 0], [-10, 16], [48, 44], [74, 45], [92, 45]], 6) },
  { t: 'tanah', hw: 1.7, p: cat([[-470, 18], [-471, -40], [-468, -84], [-452, -128]], 5) },
  { t: 'tanah', hw: 1.7, p: cat([[-165, -3], [-169, 14], [-165, 32]], 5) },
  { t: 'tanah', hw: 1.7, p: cat([[-420, 20], [-412, 90], [-385, 160], [-348, 220], [-330, 282]], 6) },
  { t: 'tanah', hw: 1.7, p: cat([[-96, 0], [-94, -44], [-114, -100], [-94, -184]], 6) },
  { t: 'tanah', hw: 1.5, p: cat([[-342, 18], [-338, -40], [-333, -78]], 5) },
  { t: 'tanah', hw: 1.5, p: cat([[-471, -40], [-520, -48], [-545, -60]], 5) },
  { t: 'tanah', hw: 1.3, p: cat([[-536, -74], [-517, -80], [-500, -82.2], [-478, -82.2], [-462, -80], [-450, -78], [-425, -80], [-400, -82], [-378, -82], [-335, -78]], 5) },
  { t: 'tanah', hw: 1.3, p: cat([[-471, -28], [-440, -26], [-425, -22], [-395, -20], [-375, -21], [-339, -20]], 5) },
  { t: 'tanah', hw: 1.3, p: cat([[-546, 22], [-546, 38], [-500, 40], [-458, 39], [-414, 39], [-370, 39], [-340, 38], [-336, 22]], 5) },
  { t: 'tanah', hw: 1.6, p: cat([[-428, 222], [-390, 226], [-347, 222], [-300, 226], [-262, 220]], 5) },
  { t: 'tanah', hw: 1.4, p: cat([[-333, -78], [-341, -125], [-332, -190], [-318, -232], [-315, -246]], 5) },
  { t: 'tanah', hw: 1.4, p: cat([[-315, -277], [-313, -283], [-309, -290]], 5) },
  // 13-14 Kampung Teh, 15-16 Bukit Bunga, 17-18 Ladang Himawari, 19-20 Onsen, 21-22 Distrik Aoba, 23-24 Hanazono
  { t: 'tanah', hw: 1.9, p: cat([[-214, 0], [-217, -42], [-204, -84], [-212, -125], [-190, -165]], 5) },
  { t: 'tanah', hw: 1.6, p: cat([[-204, -84], [-160, -92], [-112, -98]], 5) },
  { t: 'tanah', hw: 1.8, p: cat([[-100, -66], [-60, -78], [-15, -92], [30, -88], [66, -70], [92, -46]], 5) },
  { t: 'tanah', hw: 1.5, p: cat([[-15, -92], [-24, -124], [4, -152], [40, -138], [30, -88]], 5) },
  { t: 'tanah', hw: 1.8, p: cat([[-492, 40], [-492.5, 70], [-500, 100], [-488, 145], [-460, 185], [-428, 222]], 5) },
  { t: 'tanah', hw: 1.5, p: cat([[-500, 100], [-535, 106], [-562, 128]], 5) },
  { t: 'tanah', hw: 1.6, p: cat([[-391, 145], [-350, 142], [-305, 138], [-274, 168], [-262, 220]], 5) },
  { t: 'tanah', hw: 1.9, p: cat([[-262, 220], [-215, 212], [-150, 204], [-95, 200], [-66, 212]], 5) },
  { t: 'tanah', hw: 2, p: cat([[21, 30], [15, 75], [14, 112], [20, 170], [18, 226]], 5) },
  { t: 'tanah', hw: 2, p: cat([[14, 112], [45, 111], [78, 112], [92, 112]], 5) },
  { t: 'tanah', hw: 2.4, p: cat([[155, -40], [155, -78], [168, -108], [205, -126], [255, -128], [305, -112], [338, -84], [340, -40]], 5) },
  { t: 'tanah', hw: 1.8, p: cat([[205, -126], [206, -164], [256, -166], [255, -128]], 5) },
];
// daerah baru: tanahnya dilandaikan supaya rumah dan taman bisa berdiri rapi. [x, z, a, b, tinggi]
export const ZONA = [[-196, -112, 74, 72, 6], [-6, -108, 84, 50, 6.4], [-502, 142, 72, 78, 3.5], [-178, 206, 104, 34, 3.2], [-312, 128, 48, 60, 3.3], [18, 160, 48, 88, 3.2], [246, -122, 124, 66, 4.6]];
function segDist(px, pz, a, b) { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz)); return [Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t), t]; }

function baseH(x, z) {
  let h = 3.4 + 1.8 * fbm(x * .008, z * .008, 3);
  h += 17 * Math.pow(smooth(-.05, .7, fbm(x * .0048 + 5, z * .0048 + 2, 3)), 1.2) * smooth(1, .4, Math.exp(-(((x + 470) / 260) ** 2 + ((z + 40) / 190) ** 2)));
  const rim = Math.max(smooth(-290, -560, z), smooth(345, 520, x) * smooth(190, -80, z), smooth(-640, -795, x) * smooth(380, 200, z));
  const ridge = 1 - Math.abs(fbm(x * .0062 + 40, z * .0062, 4));
  h += rim * (22 + 105 * Math.pow(ridge, 3) + 30 * fbm(x * .02, z * .02, 3));
  // danau gunung
  const g = Math.hypot(x - GUNUNG.x, z - GUNUNG.z); h = lerp(GUNUNG.y + 1.7, h, smooth(75, 150, g));
  // kampung rata
  const v = Math.hypot((x + 468) / 215, (z + 40) / 128); h = lerp(3.2 + .25 * noise(x * .05, z * .05), h, smooth(.85, 1.25, v));
  // tepi danau, jalan utama, dan kampung nelayan dibikin landai supaya rumahnya bisa rapat
  h = lerp(3.3 + .3 * noise(x * .04, z * .04), h, smooth(.82, 1.3, Math.hypot((x + 125) / 235, (z - 34) / 98))); h = lerp(3.2, h, smooth(.8, 1.35, Math.hypot((x + 345) / 96, (z - 215) / 62)));
  for (const [zx, zz, za, zb, zy] of ZONA) { const q = Math.hypot((x - zx) / za, (z - zz) / zb); if (q < 1.5) h = lerp(zy + .25 * noise(x * .05, z * .05), h, smooth(.9, 1.5, q)); }
  // bukit kuil
  const s = Math.hypot(x + 450, z + 178); h += 9 * smooth(62, 16, s);
  // pantai
  const c = COAST(x), d = z - c; const sea = d < 0 ? -d * .045 : -Math.min(d * .055, 30);
  h = lerp(h, sea, smooth(-85, -18, d));
  // kota
  const ex = Math.max(CITY.x0 - x, x - CITY.x1, 0), ez = Math.max(CITY.z0 - z, 0), e = Math.hypot(ex, ez); if (z < CITY.z1 + 30) h = lerp(CITY.y, h, smooth(0, 46, e));
  if (x > CITY.x0 - 46 && x < CITY.x1 + 46) { const k = smooth(46, 0, ex); h = lerp(h, z < CITY.z1 ? Math.min(h, 99) : -7 - Math.min((z - CITY.z1) * .05, 18), k * smooth(CITY.z1 - 1, CITY.z1 + 4, z)); }
  // pulau
  const isl = (ix, iz, r, hh) => { const q = Math.hypot(x - ix, z - iz) + 9 * noise(x * .04, z * .04); if (q < r * 1.8) h = lerp(hh * (1 - q / r) + 1.2, h, smooth(r * .9, r * 1.8, q)); };
  isl(-190, 550, 48, 12); isl(60, 590, 34, 16); isl(340, 500, 40, 9);
  return h;
}

const KECIL = new Set(['semak', 'ajisai', 'pakis', 'tunggul']); // tanaman pendek, nggak ngalangin jalan
export class World {
  constructor(scene) {
    this.scene = scene; this.H = new Float32Array(N * N); this.RD = new Float32Array(N * N).fill(99); this.rdD = new Float32Array(N * N).fill(99); this.pd = new Float32Array(N * N).fill(99); this.gm = new Uint8Array(N * N);
    this.plat = new Map(); this.col = new Map(); this.occ = []; this.lamps = []; this.season = 0; this.ripples = [];
  }
  // === pembuatan bertahap supaya layar loading bisa jalan ===
  *generate() {
    const H = this.H;
    for (let j = 0; j < N; j++) { for (let i = 0; i < N; i++) H[j * N + i] = baseH(X0 + i * STEP, Z0 + j * STEP); if (j % 40 === 0) yield ['Membentuk gunung dan lembah', j / N * .3]; }
    // jarak sungai
    const near = (arr, p, reach, fn) => { for (let s = 0; s < p.length - 1; s++) { const a = p[s], b = p[s + 1]; const i0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - reach - X0) / STEP)), i1 = Math.min(N - 1, Math.ceil((Math.max(a[0], b[0]) + reach - X0) / STEP)), j0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - reach - Z0) / STEP)), j1 = Math.min(N - 1, Math.ceil((Math.max(a[1], b[1]) + reach - Z0) / STEP)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const [d, t] = segDist(X0 + i * STEP, Z0 + j * STEP, a, b); if (d < reach) fn(j * N + i, d, s, t); } } };
    for (const r of RIVERS) near(this.RD, r.p, 62, (k, d) => { const v = d - r.hw; if (v < this.RD[k]) this.RD[k] = v; });
    yield ['Mengalirkan sungai', .34];
    // ketinggian jalan
    const base = (x, z) => this.hAt(x, z);
    for (const r of ROADS) {
      let y = r.p.map(p => base(p[0], p[1])); for (let q = 0; q < 10; q++) y = y.map((v, i) => i && i < y.length - 1 ? (y[i - 1] + v * 2 + y[i + 1]) / 4 : v);
      r.water = r.p.map(p => { let m = 99; for (const rv of RIVERS) for (let s = 0; s < rv.p.length - 1; s++) m = Math.min(m, segDist(p[0], p[1], rv.p[s], rv.p[s + 1])[0] - rv.hw); return m; });
      if (r.t === 'aspal') y = y.map((v, i) => Math.max(v, lerp(4.6, v, smooth(4, 34, r.water[i])))); r.y = y;
    }
    const target = new Float32Array(N * N), tw = new Float32Array(N * N).fill(99);
    for (const r of ROADS) near(null, r.p, r.hw + 12, (k, d, s, t) => { const e = d - r.hw; if (r.t === 'aspal') { if (e < this.rdD[k]) this.rdD[k] = e; } else if (e < this.pd[k]) this.pd[k] = e; if (e < tw[k]) { tw[k] = e; target[k] = lerp(r.y[s], r.y[s + 1], t); } });
    for (let k = 0; k < N * N; k++) if (tw[k] < 12) H[k] = lerp(target[k] - .05, H[k], smooth(.8, 11, tw[k]));
    yield ['Mengaspal jalan', .38];
    // ukir sungai dan danau
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i, x = X0 + i * STEP, z = Z0 + j * STEP; let h = H[k];
      const rd = this.RD[k]; if (rd < 60 && h > -3) { const bank = clamp(5 + Math.max(0, h - 3) * .8, 5, 56); const bed = -.9 - 2.1 * smooth(0, -7, rd) - .35 * noise(x * .15, z * .15); const t = smooth(-1, bank, rd); h = Math.min(h, lerp(bed, h, t)); }
      const lx = (x - LAKE.x) / LAKE.a, lz = (z - LAKE.z) / LAKE.b, le = Math.hypot(lx, lz) + .07 * noise(x * .025, z * .025); if (le < 1.35) h = Math.min(h, lerp(le < 1 ? -.6 - 9.5 * smooth(1, .35, le) : lerp(-.6, 3.2, smooth(1, 1.1, le)), h, smooth(1.02, 1.32, le)));
      const g = Math.hypot(x - GUNUNG.x, z - GUNUNG.z) + 7 * noise(x * .04, z * .04); if (g < 90) h = Math.min(h, g < GUNUNG.r ? GUNUNG.y - .5 - 8 * smooth(GUNUNG.r, 20, g) : lerp(GUNUNG.y - .5, h, smooth(GUNUNG.r, GUNUNG.r + 14, g)));
      if (Math.abs(x - CANAL.x) < CANAL.hw + 1.2 && z > CANAL.z0 && z < CITY.z1 + 8) h = -3.2;
      H[k] = h;
    }
    yield ['Mengisi danau', .44];
    this.makeColors(); yield ['Menanam rumput', .5];
    yield* this.makeTerrain();
    this.makeRoads(); this.makeSky(); this.makeWater(); this.makeWeather(); yield ['Menuang air', .66];
  }
  idx(x, z) { return [clamp((x - X0) / STEP, 0, N - 1.001), clamp((z - Z0) / STEP, 0, N - 1.001)]; }
  samp(arr, x, z) { const [u, v] = this.idx(x, z), i = u | 0, j = v | 0, fx = u - i, fz = v - j, k = j * N + i; return (arr[k] * (1 - fx) + arr[k + 1] * fx) * (1 - fz) + (arr[k + N] * (1 - fx) + arr[k + N + 1] * fx) * fz; }
  hAt(x, z) {
    if (z > Z0 + SIZE || x < X0 || x > X0 + SIZE) return z > 380 ? -28 : 60;
    const [u, v] = this.idx(x, z), i = u | 0, j = v | 0, fx = u - i, fz = v - j, k = j * N + i, H = this.H, a = H[k], b = H[k + 1], c = H[k + N], d = H[k + N + 1];
    return fx + fz < 1 ? a + (b - a) * fx + (c - a) * fz : d + (c - d) * (1 - fx) + (b - d) * (1 - fz);
  }
  waterY(x, z) { return Math.hypot(x - GUNUNG.x, z - GUNUNG.z) < GUNUNG.r + 16 ? GUNUNG.y : 0; }
  depth(x, z) { const w = this.waterY(x, z); return w + (w ? 0 : this.air || 0) - this.hAt(x, z); }
  wave(x, z, t = U.time.value) { const a = this.seaAmp * smooth(315, 500, z); const n = (this.air || 0) && !this.waterY(x, z) ? this.air : 0; return n + (a ? a * (Math.sin(x * .07 + t * .9) * .5 + Math.sin(z * .09 - t * 1.1) * .6 + Math.sin((x + z) * .045 + t * .6) * .7) : 0); }
  habitat(x, z) {
    if (Math.hypot(x - GUNUNG.x, z - GUNUNG.z) < GUNUNG.r + 16) return 'gunung';
    if (Math.abs(x - CANAL.x) < CANAL.hw + 2 && z > CANAL.z0 && z < CITY.z1) return 'kanal';
    const c = x > CITY.x0 - 20 && x < CITY.x1 ? CITY.z1 : COAST(x);
    if (z > c - 8) return z > c + 235 ? 'lepas' : z > c + 48 ? 'laut' : 'pantai';
    if (Math.hypot((x - LAKE.x) / LAKE.a, (z - LAKE.z) / LAKE.b) < 1.12) return 'danau';
    return z < -225 ? 'hulu' : 'kali';
  }
  // === tabrakan dan pijakan ===
  key(x, z) { return ((x / 16 | 0) + 500) * 2000 + ((z / 16 | 0) + 500); }
  put(map, o, r) { for (let x = o.x - r; x < o.x + r + 16; x += 16) for (let z = o.z - r; z < o.z + r + 16; z += 16) { const k = this.key(Math.min(x, o.x + r), Math.min(z, o.z + r)); if (!map.has(k)) map.set(k, []); const a = map.get(k); if (!a.includes(o)) a.push(o); } }
  addPlat(x, z, w, d, top, ry = 0, slope = 0) { this.put(this.plat, { x, z, w: w / 2, d: d / 2, top, c: Math.cos(ry), s: Math.sin(ry), slope }, Math.hypot(w, d) / 2); }
  addBox(x, z, w, d, ry = 0, h = 6, y = null) { const y0 = y ?? this.hAt(x, z) - 1; this.put(this.col, { x, z, w: w / 2, d: d / 2, c: Math.cos(ry), s: Math.sin(ry), y0, y1: y0 + h + 1 }, Math.hypot(w, d) / 2); }
  addCirc(x, z, r, h = 6) { const y0 = this.hAt(x, z) - 1; this.put(this.col, { x, z, r, y0, y1: y0 + h + 1 }, r); }
  ground(x, z, y = 1e9) {
    if (this.room) return this.room.y;
    let h = this.hAt(x, z); if (this.lt0) { const i = Math.round((x - X0) * 2), j = Math.round((z - Z0) * 2); if (i >= 0 && j >= 0 && i < 3200 && j < 3200) h += this.lt0[j * 3200 + i] / 200; } const a = this.plat.get(this.key(x, z));
    if (a) for (const p of a) { const dx = x - p.x, dz = z - p.z, u = dx * p.c - dz * p.s, v = dx * p.s + dz * p.c; if (Math.abs(u) <= p.w && Math.abs(v) <= p.d) { const t = p.top + p.slope * v; if (t > h && y > t - 1.2) h = t; } }
    const rs = this.rseg.get(this.key(x, z)), r = ROADS[0]; // permukaan aspal lebih tinggi dari tanah di bawahnya
    if (rs) { let bd = r.hw + .05, yy = null; for (const i of rs) { const [d, t] = segDist(x, z, r.p[i], r.p[i + 1]); if (d < bd) { bd = d; yy = lerp(r.y[i], r.y[i + 1], t) + .075; } } if (yy !== null && yy > h && y > yy - 1.4) h = yy; }
    return h;
  }
  collide(p, rad, h = 1.6) {
    if (this.room) { const R = this.room; p.x = clamp(p.x, R.x - R.w / 2 + rad, R.x + R.w / 2 - rad); p.z = clamp(p.z, R.z - R.d / 2 + rad, R.z + R.d / 2 - rad); for (const c of R.col) this.push(p, c, rad); return; }
    const a = this.col.get(this.key(p.x, p.z)); if (a) for (const c of a) { if (p.y > c.y1 - .15 || p.y + h < c.y0 || c.atap || c.g && !c.g.visible) continue; this.push(p, c, rad); }
  }
  // Benda yang dicatat waktu dibangun (lihat PADAT di util.js) jadi penghalang, kecuali yang rata tanah, yang di atas kepala, dan yang sudah ketutup penghalang lain
  pasangPadat(L) {
    const B = []; for (const o of L) {
      const A = o.A.map(v => [...v, Math.hypot(...v)]).sort((a, b) => b[3] - a[3]), a = A[0], g = this.ground(o.x, o.z, 1e9), m = Math.abs(a[1]) / a[3];
      if (m > .12 && m < .97 && a[3] > .35 && a[3] > 2.2 * A[1][3]) { const t = [(g + .3 - o.y) / a[1], (g + 1.35 - o.y) / a[1]].map(v => clamp(v, -1, 1)).sort((p, q) => p - q); if (t[1] - t[0] < .02) continue; const c = (t[0] + t[1]) / 2, k = (t[1] - t[0]) / 2; o.x += a[0] * c; o.y += a[1] * c; o.z += a[2] * c; for (let i = 0; i < 3; i++) a[i] *= k; } // batang miring: cuma bagian setinggi badan
      const yh = Math.abs(a[1]) + Math.abs(A[1][1]) + Math.abs(A[2][1]), y0 = o.y - yh, y1 = o.y + yh; if (y1 < g + .32 || y0 > g + 1.3) continue;
      let ux = 1, uz = 0, l = 0; for (const v of A) { const q = Math.hypot(v[0], v[2]); if (q > l + 1e-4) { l = q; ux = v[0] / q; uz = v[2] / q; } } let w = 0, d = 0; for (const v of A) { w += Math.abs(v[0] * ux + v[2] * uz); d += Math.abs(v[2] * ux - v[0] * uz); }
      if (Math.max(w, d) < .035 || o.mat === 3 && Math.min(w, d) < .07) continue; B.push({ x: o.x, z: o.z, w, d, c: ux, s: -uz, y0, y1, k: 1, g: o.g, t: g }); // kain tipis boleh ditembus
    }
    B.sort((a, b) => b.w * b.d - a.w * a.d); let n = 0;
    for (const b of B) { const isi = [[0, 0], [.8, .8], [.8, -.8], [-.8, .8], [-.8, -.8]].every(([p, q]) => { const x = b.x + p * b.w * b.c + q * b.d * b.s, z = b.z - p * b.w * b.s + q * b.d * b.c; return (this.col.get(this.key(x, z)) || []).some(c => { if (c.y1 < b.t + .45 || c.y0 > b.t + 1 || c.g && c.g !== b.g) return false; const dx = x - c.x, dz = z - c.z; return c.r ? Math.hypot(dx, dz) < c.r + .05 : Math.abs(dx * c.c - dz * c.s) < c.w + .06 && Math.abs(dx * c.s + dz * c.c) < c.d + .06; }); }); if (isi) continue; n++; this.put(this.col, b, Math.hypot(b.w, b.d)); }
    return n;
  }
  // penghalang yang cuma buat kamera: atap tenda di atas kepala
  addAtap(x, z, w, d, ry, y0, y1, g = null) { this.put(this.col, { x, z, w: w / 2, d: d / 2, c: Math.cos(ry), s: Math.sin(ry), y0, y1, atap: 1, g }, Math.hypot(w, d) / 2); }
  push(p, c, rad) {
    const dx = p.x - c.x, dz = p.z - c.z;
    if (c.r) { const d = Math.hypot(dx, dz), m = c.r + rad; if (d < m && d > 1e-4) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; } return; }
    let u = dx * c.c - dz * c.s, v = dx * c.s + dz * c.c; const W = c.w + rad, D = c.d + rad;
    if (Math.abs(u) < W && Math.abs(v) < D) { if (W - Math.abs(u) < D - Math.abs(v)) u = Math.sign(u || 1) * W; else v = Math.sign(v || 1) * D; p.x = c.x + u * c.c + v * c.s; p.z = c.z - u * c.s + v * c.c; }
  }
  // kedalaman air yang kebuka. Nol kalau di atasnya ada dermaga, jembatan, batu, atau perahu
  airBuka(x, z, m = .3) {
    const d = this.depth(x, z); if (d <= 0) return d; const y = this.waterY(x, z);
    for (const [i, j] of [[0, 0], [m, 0], [-m, 0], [0, m], [0, -m]]) if (this.ground(x + i, z + j) > this.hAt(x + i, z + j) + .25) return 0;
    const a = this.col.get(this.key(x, z)); if (a) for (const c of a) { if (y + .3 < c.y0 || y - .1 > c.y1 || c.g) continue; const dx = x - c.x, dz = z - c.z; if (c.r ? Math.hypot(dx, dz) < c.r + m : Math.abs(dx * c.c - dz * c.s) < c.w + m && Math.abs(dx * c.s + dz * c.c) < c.d + m) return 0; }
    return d;
  }
  solidAt(x, y, z) { const a = this.col.get(this.key(x, z)); if (a) for (const c of a) { if (y > c.y1 || y < c.y0 || (c.r && c.r < .6) || c.k && (c.w < .2 && c.d < .2 || c.y1 - c.y0 < .9) || c.g && !c.g.visible) continue; const dx = x - c.x, dz = z - c.z; if (c.r ? Math.hypot(dx, dz) < c.r : Math.abs(dx * c.c - dz * c.s) < c.w + .15 && Math.abs(dx * c.s + dz * c.c) < c.d + .15) return true; } return false; }

  makeColors() {
    const C = this.C = new Float32Array(N * N * 3), G = this.G = new Float32Array(N * N), H = this.H, c = new THREE.Color(), t = new THREE.Color();
    const g1 = new THREE.Color('#66b43a'), g2 = new THREE.Color('#8ccc48'), g3 = new THREE.Color('#46963a'), sand = new THREE.Color('#f4dca2'), rock = new THREE.Color('#9d9a96'), dirt = new THREE.Color('#c89c62'), bed = new THREE.Color('#8f8567'), deep = new THREE.Color('#4c5a4a'), pave = new THREE.Color('#e6d6ba'), mud = new THREE.Color('#7a6444');
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i, x = X0 + i * STEP, z = Z0 + j * STEP, h = H[k], hx = H[k + (i < N - 1 ? 1 : 0)] - H[k - (i ? 1 : 0)], hz = H[j < N - 1 ? k + N : k] - H[j ? k - N : k], sl = Math.hypot(hx, hz) / (2 * STEP);
      const n = fbm(x * .02, z * .02, 3), wy = this.waterY(x, z), rel = h - wy; c.copy(g1).lerp(g2, smooth(-.4, .5, n)).lerp(g3, smooth(8, 45, h) * .7); let g = 1;
      const mix = (cc, a) => { c.lerp(cc, a); g *= 1 - a; };
      mix(rock, smooth(.75, 1.25, sl + .25 * n)); mix(rock, smooth(85, 120, h) * .8);
      const cs = COAST(x); if (z > cs - 60) mix(sand, smooth(cs - 52, cs - 26, z + 14 * n) * smooth(.9, .5, sl));
      if (Math.abs(x + 190) < 90 && z > 600 && h < 3) mix(sand, .9);
      mix(dirt, smooth(1.2, -.4, this.pd[k] + .7 * n)); mix(t.copy(dirt).lerp(rock, .5), smooth(2.6, .4, this.rdD[k]) * .8);
      if (rel < 1.1) { t.copy(z > cs - 30 ? sand : bed).lerp(deep, smooth(-1.5, -7, rel)); mix(t, smooth(1.0, .25, rel + .3 * n)); }
      const inC = x > CITY.x0 - 3 && x < CITY.x1 + 3 && z > CITY.z0 - 3 && z < CITY.z1 + 2; if (inC && h > 1) { c.copy(pave); g = 0; }
      if (x > -652 && x < -552 && z > -124 && z < -8) { c.copy(mud).lerp(g1, .35); g = 0; }
      c.multiplyScalar(.93 + .12 * noise(x * .3, z * .3)); C[k * 3] = c.r; C[k * 3 + 1] = c.g; C[k * 3 + 2] = c.b; G[k] = g; this.gm[k] = g > .75 && h > wy + .5 && sl < .7 ? 255 : 0;
    }
  }
  *makeTerrain() {
    const mat = this.tMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uTint: U.tint, uSnow: U.snow, uWet: U.wet, uTime: U.time, uNight: U.night, uLf: { value: leafTex() }, uTx });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aG;varying float vG;varying vec3 vP;varying vec3 vNw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=aG;vP=position;vNw=normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vG;varying vec3 vP;varying vec3 vNw;uniform vec3 uTint;uniform float uSnow,uWet,uTime,uNight;uniform sampler2D uLf;uniform mat3 normalMatrix;vec3 gT=vec3(0.);
${TXGLSL}
float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
 vec2 q=vP.xz;float slope=1.-vNw.y;vec3 c=diffuseColor.rgb;vec4 bt=tx(q*.03,0.);float broad=clamp(.5+(bt.b-.5)*1.6,0.,1.);c=mix(c,c*uTint,vG);
 float kota=step(70.,vP.x)*step(vP.x,390.)*step(-50.,vP.z)*step(vP.z,269.)*step(vG,.05);
 vec4 tr=tx(q*.34,6.),td=kota>.5?tx(q*.42,9.):tx(q*.3,vP.y<1.5?11.:7.);vec4 t0=mix(td,tr,smoothstep(.25,.75,vG+(tr.b-.5)*.5));float fine=t0.b;
 float lf=texture2D(uLf,q*.42).r*.6+texture2D(uLf,q.yx*.17+.3).r*.4;c*=mix(1.,.62+.62*lf,vG)*(.55+.9*t0.b)*(.88+.24*broad);gT=vec3(t0.r-.502,0.,t0.g-.502)*mix(1.7,1.3,vG);
 float rk=smoothstep(.2,.42,slope);if(rk>.01){vec3 an=abs(vNw);vec2 ru=an.x>an.z?vP.zy:vP.xy;vec4 k=tx(ru*.13,12.);c*=mix(1.,.42+1.05*k.b,rk);gT=mix(gT,(an.x>an.z?vec3(0.,k.g-.502,k.r-.502):vec3(k.r-.502,k.g-.502,0.))*2.4,rk);}
 float ly=vP.y>12.&&distance(q,vec2(200.,-430.))<80.?24.:0.;float und=smoothstep(.05,-.3,vP.y-ly);
 if(und>.01){float ca=pow(1.-abs(vn(q*1.6+uTime*.35)-vn(q*1.9-uTime*.3+9.)),9.);c+=c*ca*.75*und*smoothstep(-6.,-.3,vP.y-ly)*(1.-uNight);}
 float damp1=smoothstep(.55,.0,vP.y-ly);c*=1.-.32*damp1;c*=1.-.2*uWet;
 c=mix(c,vec3(.84,.89,.96)*(.9+.12*fine),uSnow*smoothstep(.62,.86,vNw.y+.12*broad)*smoothstep(.25,.9,vP.y-ly));
 diffuseColor.rgb=c;`).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(normal+normalMatrix*gT);');
    };
    const CH = 16, Q = (N - 1) / CH; this.chunks = []; const H = this.H;
    const nor = new Float32Array(N * N * 3); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, dx = (H[k - (i ? 1 : 0)] - H[k + (i < N - 1 ? 1 : 0)]), dz = (H[j ? k - N : k] - H[j < N - 1 ? k + N : k]), l = Math.hypot(dx, 2 * STEP, dz); nor[k * 3] = dx / l; nor[k * 3 + 1] = 2 * STEP / l; nor[k * 3 + 2] = dz / l; } this.nor = nor;
    const build = (ci, cj, st) => {
      const n = Q / st, M = n + 3, p = new Float32Array(M * M * 3), no = new Float32Array(M * M * 3), co = new Float32Array(M * M * 3), ag = new Float32Array(M * M), ix = [];
      for (let b = 0; b < M; b++) for (let a = 0; a < M; a++) { const sk = a === 0 || b === 0 || a === M - 1 || b === M - 1, i = ci * Q + clamp(a - 1, 0, n) * st, j = cj * Q + clamp(b - 1, 0, n) * st, k = j * N + i, m = b * M + a; p[m * 3] = X0 + i * STEP; p[m * 3 + 1] = H[k] - (sk ? 2.5 + st : 0); p[m * 3 + 2] = Z0 + j * STEP; for (let c = 0; c < 3; c++) { no[m * 3 + c] = nor[k * 3 + c]; co[m * 3 + c] = this.C[k * 3 + c]; } ag[m] = this.G[k]; }
      for (let b = 0; b < M - 1; b++) for (let a = 0; a < M - 1; a++) { const q = b * M + a; ix.push(q, q + M, q + 1, q + 1, q + M, q + M + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(no, 3)); g.setAttribute('color', new THREE.BufferAttribute(co, 3)); g.setAttribute('aG', new THREE.BufferAttribute(ag, 1)); g.setIndex(ix); g.computeBoundingSphere(); return g;
    };
    for (let cj = 0; cj < CH; cj++) { for (let ci = 0; ci < CH; ci++) { const m = new THREE.Mesh(build(ci, cj, 4), mat); m.receiveShadow = true; const c = { m, lo: m.geometry, hi: null, ci, cj, x: X0 + (ci + .5) * 100, z: Z0 + (cj + .5) * 100 }; this.scene.add(m); this.chunks.push(c); } yield ['Menyusun tanah', .5 + cj / CH * .12]; }
    this.buildChunk = build;
  }
  updateChunks(x, z, budget = 1) {
    const R = this.hiR || 190; for (const c of this.chunks) { const d = Math.max(Math.abs(c.x - x), Math.abs(c.z - z)); if (d < R) { if (!c.hi) { if (budget-- <= 0) continue; c.hi = this.buildChunk(c.ci, c.cj, 1); } c.m.geometry = c.hi; } else if (d > R + 30) c.m.geometry = c.lo; }
  }
  makeRoads() {
    this.rseg = new Map(); { const r = ROADS[0]; for (let i = 0; i < r.p.length - 1; i++) { const a = r.p[i], b = r.p[i + 1], q = r.hw + .3; for (let x = Math.min(a[0], b[0]) - q; x < Math.max(a[0], b[0]) + q + 16; x += 8) for (let z = Math.min(a[1], b[1]) - q; z < Math.max(a[1], b[1]) + q + 16; z += 8) { const k = this.key(x, z); if (!this.rseg.has(k)) this.rseg.set(k, []); const l = this.rseg.get(k); if (!l.includes(i)) l.push(i); } } }
    const g = new GB(); const strip = (r, off0, off1, dy, col, dash) => { const rows = [[], []]; let run = 0; const flush = () => { if (rows[0].length > 1) g.grid([rows[0], rows[1]], col, { mat: dash === undefined && off1 - off0 > 2 ? 8 : 0 }); rows[0] = []; rows[1] = []; };
      for (let i = 0; i < r.p.length; i++) { const a = r.p[Math.max(0, i - 1)], b = r.p[Math.min(r.p.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), nx = -dz / l, nz = dx / l; if (dash && i % 2) { flush(); } const P = (o) => [r.p[i][0] + nx * o, r.y[i] + dy, r.p[i][1] + nz * o]; rows[0].push(P(off1)); rows[1].push(P(off0)); } flush(); };
    const r = ROADS[0]; strip(r, -r.hw, r.hw, .07, '#747988'); strip(r, -.09, .09, .1, '#f2f2ee', true); strip(r, r.hw - .4, r.hw - .22, .1, '#e8e8e2'); strip(r, -r.hw + .22, -r.hw + .4, .1, '#e8e8e2');
    // jembatan merah
    for (let i = 0; i < r.p.length - 1; i++) if (r.water[i] < 9 || r.water[i + 1] < 9) { const a = r.p[i], b = r.p[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ry = Math.atan2(b[0] - a[0], b[1] - a[1]), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, y = (r.y[i] + r.y[i + 1]) / 2; g.at(x, y, z, ry); g.box(0, -.55, 0, r.hw * 2 + 1.2, .55, L + .1, '#7a4a34', { mat: 1 }); for (const s of [1, -1]) { g.box(s * (r.hw + .4), 0, 0, .2, 1.05, .2, '#d6301e'); g.box(s * (r.hw + .4), .92, 0, .16, .14, L + .1, '#e03a26'); g.box(s * (r.hw + .4), .45, 0, .1, .1, L + .1, '#e03a26'); if (i % 2) { g.sph(s * (r.hw + .4), 1.15, 0, .15, .2, .15, '#20242a'); g.cyl(s * (r.hw - .6), -6, 0, .3, .3, 5.6, '#8a2a1e'); } this.addBox(x + Math.cos(ry) * s * (r.hw + .4), z - Math.sin(ry) * s * (r.hw + .4), .3, L, ry, 2.2, y - .6); } }
    g.at(); const m = new THREE.Mesh(g.build(), MAT.solid); m.receiveShadow = true; this.scene.add(m);
  }

  // === langit ===
  makeSky() {
    const u = this.sky = { zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, sun: U.sunDir, moon: { value: new THREE.Vector3() }, night: U.night, time: U.time, cloud: { value: .4 }, cc: { value: new THREE.Color() } };
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: u, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}', fragmentShader: `
varying vec3 d;uniform vec3 zen,hor,sunC,sun,moon,cc;uniform float night,time,cloud;
float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
#ifdef RINGAN
#define OK 2
#else
#define OK 5
#endif
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<OK;i++){s+=a*n(p);p=p*2.07+3.1;a*=.5;}return s;}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,zen,pow(smoothstep(.03,.8,y),.78));
 float s=max(dot(v,sun),0.);c+=sunC*(pow(s,900.)*4.*(1.-cloud*.8)+pow(s,18.)*.22+pow(s,4.)*.12);
 vec2 st=v.xz/(abs(v.y)+.35)*120.;float r=h(floor(st));c+=vec3(.9,.95,1.)*step(.985,r)*smoothstep(.45,.1,length(fract(st)-.5))*night*smoothstep(.02,.3,v.y)*(.5+.5*sin(time*2.+r*90.))*(1.-cloud);
 float md=dot(v,moon);c+=vec3(1.,.97,.86)*smoothstep(.9993,.9996,md)*night+vec3(.4,.5,.7)*pow(max(md,0.),60.)*.3*night;
 if(v.y>.01){vec2 p=v.xz/(v.y+.14)*1.15+time*.006;float f=fb(p);float k=smoothstep(.76-cloud*.5,.9-cloud*.32,f+.12*fb(p*3.));float lit=clamp(fb(p+sun.xz*.12)-f,-.2,.2)*2.2;c=mix(c,cc*(1.-lit)+sunC*.12*pow(s,3.),k*smoothstep(.01,.16,v.y)*.92);}
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` })); m.frustumCulled = false; m.renderOrder = -10; m.scale.setScalar(500); this.skyMesh = m; this.scene.add(m);
    this.sun = new THREE.DirectionalLight('#fff', 2); this.sun.castShadow = true; const sc = this.sun.shadow; sc.mapSize.set(2048, 2048); sc.bias = -.0006; sc.normalBias = .05; this.scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight('#fff', '#668', 1); this.scene.add(this.hemi); this.scene.fog = new THREE.Fog('#cde', 60, 700);
    this.pl = (document.body.classList.contains('tc') ? [0, 1] : [0, 1, 2, 3]).map(() => { const l = new THREE.PointLight('#ffc27a', 0, 22, 1.4); this.scene.add(l); return l; }); this.setShadow(70);
  }
  setShadow(r) { const c = this.sun.shadow.camera; this.shR = r; c.left = -r; c.right = r; c.top = r; c.bottom = -r; c.near = 1; c.far = 420; c.updateProjectionMatrix(); }
  makeWater() {
    const n = 512, data = new Uint8Array(n * n * 4); // tekstur kedalaman
    const D = new Uint8Array(N * N); for (let k = 0; k < N * N; k++) D[k] = clamp((this.H[k] + 12) / 16) * 255; const dt = this.depthTex = new THREE.DataTexture(D, N, N, THREE.RedFormat); dt.minFilter = dt.magFilter = THREE.LinearFilter; dt.unpackAlignment = 1; dt.needsUpdate = true;
    { const hh = (x, y) => { let s = 0; for (const [a, b, p, w] of [[3, 1, .3, .5], [-2, 4, 1.7, .4], [5, -3, 4.1, .28], [7, 6, 2.2, .18], [-9, 5, .7, .13], [12, -11, 3.3, .08], [4, 15, 5.2, .07], [-17, -8, 1.1, .05]]) s += w * Math.sin((x * a + y * b) / n * TAU + p + .6 * Math.sin((x * b - y * a) / n * TAU)); return s; };
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = hh(x, y), dx = (hh(x + 1, y) - a) * 11, dy = (hh(x, y + 1) - a) * 11, k = (y * n + x) * 4; data[k] = clamp(dx * .5 + .5) * 255; data[k + 1] = clamp(dy * .5 + .5) * 255; data[k + 2] = 255; data[k + 3] = 255; } }
    const nt = new THREE.DataTexture(data, n, n); nt.wrapS = nt.wrapT = THREE.RepeatWrapping; nt.minFilter = THREE.LinearMipmapLinearFilter; nt.magFilter = THREE.LinearFilter; nt.generateMipmaps = true; nt.needsUpdate = true;
    this.refl = new THREE.WebGLRenderTarget(512, 288, { type: THREE.HalfFloatType }); this.rMat = new THREE.Matrix4(); this.rip = Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, -99, 0));
    const mk = lvl => new THREE.ShaderMaterial({ transparent: true, fog: false, uniforms: { tD: { value: dt }, tN: { value: nt }, tR: { value: this.refl.texture }, rM: { value: this.rMat }, useR: this.useR ||= { value: 0 }, lvl: { value: lvl }, time: U.time, zen: this.sky.zen, hor: this.sky.hor, sunC: this.sky.sunC, sun: U.sunDir, night: U.night, amp: this.ampU ||= { value: .4 }, rain: this.rainU ||= { value: 0 }, ice: this.iceU ||= { value: 0 }, rip: { value: this.rip }, fogC: { value: this.scene.fog.color }, fogR: this.fogR ||= { value: new THREE.Vector2(60, 700) }, lit: this.litU ||= { value: 1 } },
      vertexShader: `varying vec3 w;varying vec4 rp;uniform float time,amp,lvl;uniform mat4 rM;void main(){vec4 p=modelMatrix*vec4(position,1.);float a=lvl>1.?0.:amp*smoothstep(455.,640.,p.z);p.y+=a*(sin(p.x*.07+time*.9)*.5+sin(p.z*.09-time*1.1)*.6+sin((p.x+p.z)*.045+time*.6)*.7);w=p.xyz;rp=rM*p;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader: `varying vec3 w;varying vec4 rp;uniform sampler2D tD,tN,tR;uniform float time,lvl,night,amp,rain,useR,lit,ice;uniform vec3 zen,hor,sunC,sun,fogC;uniform vec2 fogR;uniform vec4 rip[8];
float h1(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
void main(){vec2 uv=(w.xz-vec2(${X0}.,${Z0}.))/${(N - 1) * STEP}.;uv=(uv*${N - 1}.+.5)/${N}.;bool inn=uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.;float bed=inn?texture2D(tD,uv).r*16.-12.:-12.;float dep=lvl>1.?clamp((${GUNUNG.r + 4}.-distance(w.xz,vec2(${GUNUNG.x}.,${GUNUNG.z}.)))*.16,0.,9.):w.y-bed;if(!inn&&w.z<240.)discard;
 float sea=lvl>1.?0.:smoothstep(440.,600.,w.z);float far=distance(cameraPosition,w);
 vec2 a=texture2D(tN,w.xz*.035+time*vec2(.006,.012)).xy-.5,b=texture2D(tN,w.zx*.09+time*vec2(-.016,.011)).xy-.5,c=texture2D(tN,w.xz*.008+time*.002).xy-.5;
 float k=mix(.32,.75,sea)*(1.+rain*.5);vec2 d2=texture2D(tN,w.xz*.31+time*vec2(.03,-.022)).xy-.5;vec2 g=(a*1.1+b*.85+c*1.4+d2*.45*smoothstep(60.,4.,far))*k/(1.+far*.006);
 if(far<45.)for(int i=0;i<8;i++){float t=time-rip[i].z;if(t<0.||t>3.2)continue;vec2 q=w.xz-rip[i].xy;float d=length(q);float s=d-t*1.7;g+=q/max(d,.05)*sin(s*9.)*exp(-s*s*5.)*rip[i].w*exp(-t*1.1);}
#ifndef RINGAN
 if(rain>.01&&far<50.){for(int i=0;i<2;i++){vec2 q=w.xz*(1.3+float(i)*.7)+float(i)*7.3;vec2 id=floor(q),f=fract(q)-.5;float r=h1(id);float t=fract(time*1.3+r);float d=length(f+(vec2(h1(id+3.),h1(id+5.))-.5)*.4);float s=d-t*.45;g+=normalize(f+1e-4)*sin(s*50.)*exp(-s*s*500.)*(1.-t)*.6*rain;}}
#endif
 vec3 n=normalize(vec3(-g.x,1.,-g.y)),v=normalize(cameraPosition-w);float fr=.03+.97*pow(1.-max(dot(n,v),0.),4.6);
 vec3 r=reflect(-v,n);r.y=abs(r.y);vec3 sk=mix(hor,zen,pow(smoothstep(.03,.8,r.y),.78));
 if(useR>.5){vec2 q=rp.xy/rp.w+g*vec2(.10,.16);sk=mix(sk,texture2D(tR,clamp(q,.002,.998)).rgb,.88);}
 vec3 sh=mix(vec3(.17,.47,.40),vec3(.08,.42,.50),sea),dp=mix(vec3(.025,.16,.17),vec3(.012,.10,.22),sea);float e=1.-exp(-max(dep,0.)*mix(.36,.3,sea));vec3 col=mix(sh,dp,e)*lit;
 float crest=sea*smoothstep(.35,1.1,(w.y-lvl)/max(amp,.05));col+=vec3(.05,.2,.18)*crest*lit;
 col=mix(col,sk,clamp(fr,0.,1.)*.92);
 vec3 hv=normalize(sun+v);col+=sunC*pow(max(dot(n,hv),0.),420.)*2.6*(1.-rain*.8);col+=sunC*pow(max(dot(n,hv),0.),60.)*.12;
 float ft=texture2D(tN,w.xz*.16+time*.03).x+texture2D(tN,w.zx*.23-time*.02).y;float wv=sin(dep*5.-time*1.6)*.5+.5;float foam=smoothstep(mix(.28,.95,sea),0.,dep)*smoothstep(.85,1.12,ft+wv*.25)+sea*smoothstep(.75,1.25,(w.y-lvl)/max(amp,.05)*.7+ft*.35)*.5*step(.3,amp);col=mix(col,vec3(.95,.98,1.)*max(lit,.12),clamp(foam,0.,.85));
 float al=clamp(1.-exp(-max(dep,0.)*1.05)+fr*.8+foam,0.,1.);al*=smoothstep(0.,.09,dep);
 if(ice>.01&&lvl>1.){float ic=ice*smoothstep(3.2,1.,dep+ft*.8);col=mix(col,vec3(.82,.91,.97)*lit,ic*.8);al=max(al,ic);}
 float fg=smoothstep(fogR.x,fogR.y,far);col=mix(col,fogC,fg);
 gl_FragColor=vec4(col,mix(al,1.,fg*step(.05,dep)));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` });
    // jala melingkar yang rapat di dekat kamera
    const R = 74, A = 120, p = [0, 0, 0], ix = []; for (let i = 1; i <= R; i++) { const r = 1.5 * Math.pow(1.107, i) + i * .8; for (let a = 0; a < A; a++) p.push(Math.cos(a / A * TAU) * r, 0, Math.sin(a / A * TAU) * r); }
    for (let a = 0; a < A; a++) ix.push(0, 1 + (a + 1) % A, 1 + a); for (let i = 0; i < R - 1; i++) for (let a = 0; a < A; a++) { const q = 1 + i * A + a, w = 1 + i * A + (a + 1) % A; ix.push(q, w, q + A, w, w + A, q + A); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); this.water = new THREE.Mesh(g, mk(0)); this.water.frustumCulled = false; this.water.renderOrder = 5; this.scene.add(this.water);
    const cg = new THREE.CircleGeometry(GUNUNG.r + 14, 64); cg.rotateX(-Math.PI / 2); this.water2 = new THREE.Mesh(cg, mk(GUNUNG.y)); this.water2.position.set(GUNUNG.x, GUNUNG.y, GUNUNG.z); this.water2.renderOrder = 5; this.scene.add(this.water2); this.seaAmp = .4;
  }
  ripple(x, z, s = .6) { const r = this.rip[this.ri = ((this.ri || 0) + 1) % 8]; r.set(x, z, U.time.value, s); }
  reflect(renderer, cam, hide) {
    if (!this.useR.value) return; const y = this.waterY(this.fx || 0, this.fz || 0), c = this.rCam ||= new THREE.PerspectiveCamera();
    const pos = cam.getWorldPosition(new THREE.Vector3()), dir = cam.getWorldDirection(new THREE.Vector3()); if (pos.y < y + .1) return;
    c.fov = cam.fov; c.aspect = cam.aspect; c.near = cam.near; c.far = Math.min(cam.far, 420); c.position.set(pos.x, 2 * y - pos.y, pos.z); c.up.set(0, 1, 0); c.lookAt(pos.x + dir.x, 2 * y - pos.y - dir.y, pos.z + dir.z); c.updateProjectionMatrix(); c.updateMatrixWorld();
    this.rMat.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const vis = hide.map(o => o.visible); hide.forEach(o => o.visible = false); const sh = renderer.shadowMap.autoUpdate, tm = renderer.toneMapping; renderer.shadowMap.autoUpdate = false; renderer.toneMapping = THREE.NoToneMapping;
    renderer.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), -y + .05)]; renderer.setRenderTarget(this.refl); renderer.clear(); renderer.render(this.scene, c); renderer.setRenderTarget(null); renderer.clippingPlanes = [];
    renderer.shadowMap.autoUpdate = sh; renderer.toneMapping = tm; hide.forEach((o, i) => o.visible = vis[i]);
  }
  makeWeather() {
    const n = 2600, r = rng(5), p = new Float32Array(n * 2 * 3), e = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = r() * 40, y = r() * 22, z = r() * 40; for (let k = 0; k < 2; k++) { p.set([x, y, z], (i * 2 + k) * 3); e[i * 2 + k] = k; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 1));
    this.rain = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time: U.time, uAt: uAtap.t, uAo: uAtap.o, a: { value: 0 }, lit: this.litU || { value: 1 } }, vertexShader: 'attribute float e;uniform float time;varying float v;' + ATAP_GLSL + 'void main(){vec3 c=cameraPosition-vec3(20.,9.,20.);vec3 p=position+vec3(time*3.,-time*26.,0.);p=c+mod(p-c,vec3(40.,22.,40.));if(teduh(p)){gl_Position=vec4(2.,2.,2.,1.);return;}p+=vec3(-.07,.62,0.)*e;v=e;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'uniform float a;varying float v;void main(){gl_FragColor=vec4(.75,.83,.92,a*(.2+.42*v));}' })); this.rain.frustumCulled = false; this.rain.visible = false; this.rain.renderOrder = 8; this.scene.add(this.rain);
    const m = 1600, q = new Float32Array(m * 3), s = new Float32Array(m); for (let i = 0; i < m; i++) { q.set([r() * 50, r() * 24, r() * 50], i * 3); s[i] = r(); }
    const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.BufferAttribute(q, 3)); h.setAttribute('s', new THREE.BufferAttribute(s, 1));
    this.flake = new THREE.Points(h, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time: U.time, uAt: uAtap.t, uAo: uAtap.o, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, size: { value: 1 }, v: { value: 1 }, dens: { value: 1 }, px: { value: 600 }, leaf: { value: 0 } }, vertexShader: 'attribute float s;uniform float time,size,v,dens,px;varying float k;varying float an;varying float f;' + ATAP_GLSL + 'void main(){vec3 c=cameraPosition-vec3(25.,8.,25.);vec3 p=position+vec3(time*.9+sin(time*.8+s*40.)*1.2,-time*v*(.7+.6*s),cos(time*.6+s*30.)*1.2);p=c+mod(p-c,vec3(50.,24.,50.));k=s;an=time*(1.+s*2.)+s*20.;f=step(s,dens)*(teduh(p)?0.:1.);vec4 q=viewMatrix*vec4(p,1.);gl_PointSize=f*min(px*.022,size*(.6+.8*fract(s*17.))*px/max(-q.z,.4)*.08);gl_Position=projectionMatrix*q;}', fragmentShader: 'uniform vec3 c1,c2;uniform float leaf;varying float k,an,f;void main(){if(f<.5)discard;vec2 p=gl_PointCoord-.5;float c=cos(an),s=sin(an);p=mat2(c,-s,s,c)*p;p.y*=mix(1.,1.7+.9*sin(an*1.3),leaf);float d=length(p);if(d>.45)discard;gl_FragColor=vec4(mix(c1,c2,fract(k*7.)),mix(smoothstep(.45,.1,d)*.9,.95,leaf));\n#include <colorspace_fragment>\n}' })); this.flake.frustumCulled = false; this.flake.renderOrder = 8; this.scene.add(this.flake);
  }

  // === tanaman ===
  // daftar tempat terisi dibagi per kotak 16 m supaya pencariannya cepat
  occupied(x, z, r = 0) {
    const O = this.occ; if (!this.og || O.length < this.on) { this.og = new Map(); this.on = 0; } const K = (i, j) => (i + 500) * 2000 + j + 500, F = Math.floor;
    for (; this.on < O.length; this.on++) { const o = O[this.on]; for (let i = F((o[0] - o[2]) / 16); i <= F((o[0] + o[2]) / 16); i++) for (let j = F((o[1] - o[3]) / 16); j <= F((o[1] + o[3]) / 16); j++) { const k = K(i, j), a = this.og.get(k); if (a) a.push(o); else this.og.set(k, [o]); } }
    for (let i = F((x - r) / 16), i1 = F((x + r) / 16); i <= i1; i++) for (let j = F((z - r) / 16), j1 = F((z + r) / 16); j <= j1; j++) { const a = this.og.get(K(i, j)); if (a) for (const o of a) if (Math.abs(x - o[0]) < o[2] + r && Math.abs(z - o[1]) < o[3] + r) return true; } return false;
  }
  // tinggi lantai (trotoar, plaza, jalan paving) di atas tanah, dibaca dari bidang datar yang lebar
  ukurLantai() {
    const W = 3200, L = this.lt0 = new Uint8Array(W * W), v = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; this.scene.updateMatrixWorld(true);
    this.scene.traverse(m => {
      if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || m.material === this.tMat || m.material.transparent) return; const g = m.geometry, p = g.attributes.position; if (!p || m === this.sky) return; const A = p.array, st = p.isInterleavedBufferAttribute ? 0 : p.itemSize; if (!st) return; const ix = g.index?.array, n = ix ? ix.length : p.count, e = m.matrixWorld.elements, id = e[0] === 1 && e[5] === 1 && e[10] === 1;
      for (let t = 0; t < n; t += 3) {
        const i0 = (ix ? ix[t] : t) * st, i1 = (ix ? ix[t + 1] : t + 1) * st, i2 = (ix ? ix[t + 2] : t + 2) * st; if (Math.abs(A[i0 + 1] - A[i1 + 1]) > .4 || Math.abs(A[i0 + 1] - A[i2 + 1]) > .4 || !id && !(e[1] === 0 && e[9] === 0)) continue;
        [i0, i1, i2].forEach((i, k) => { const x = A[i], y = A[i + 1], z = A[i + 2]; v[k][0] = e[0] * x + e[4] * y + e[8] * z + e[12]; v[k][1] = e[5] * y + e[13]; v[k][2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }); const [a, b, c] = v, D = (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]); if (D > -1.2) continue;
        const h0 = Math.min(a[1] - this.hAt(a[0], a[2]), b[1] - this.hAt(b[0], b[2]), c[1] - this.hAt(c[0], c[2])); if (h0 > 1.4) continue; const ux = b[0] - a[0], uz = b[2] - a[2], wx = c[0] - a[0], wz = c[2] - a[2];
        for (let i = Math.max(0, Math.ceil((Math.min(a[0], b[0], c[0]) - X0) * 2)), iE = Math.min(W - 1, (Math.max(a[0], b[0], c[0]) - X0) * 2); i <= iE; i++) for (let j = Math.max(0, Math.ceil((Math.min(a[2], b[2], c[2]) - Z0) * 2)), jE = Math.min(W - 1, (Math.max(a[2], b[2], c[2]) - Z0) * 2); j <= jE; j++) { const X = i / 2 + X0 - a[0], Z = j / 2 + Z0 - a[2], s = (X * wz - Z * wx) / D, q = (ux * Z - uz * X) / D; if (s < -1e-3 || q < -1e-3 || s + q > 1.001) continue; const d = a[1] + s * (b[1] - a[1]) + q * (c[1] - a[1]) - this.hAt(i / 2 + X0, j / 2 + Z0), h = Math.round(d * 200); if (h > 5 && h < 71 && h > L[j * W + i]) L[j * W + i] = h; }
      }
    });
  }
  makePlants() {
    const t0 = performance.now(), T = makeTrees(); this.msPohon = performance.now() - t0;
    this.T = T; const r = rng(2024), add = (id, x, z, s, o = {}) => { const y = this.hAt(x, z); T[id].list.push({ x, y, z, s, ry: r() * TAU, v: .86 + r() * .28 }); if (id === 'tunggul') this.addCirc(x, z, .5 * s, .5); else if (id === 'semak' || id === 'ajisai') { if (s > .7) this.addCirc(x, z, .34 * s, .7 * s); } else if (id === 'batu' ? s > .6 : !KECIL.has(id)) this.addCirc(x, z, id === 'batu' ? s * .8 : id === 'bambu' ? .9 * s : id === 'kusu' ? .66 * s : .36 * s, id === 'batu' ? s * .8 : 5); };
    const free = (x, z, m = 2) => { const k = Math.round((z - Z0) / STEP) * N + Math.round((x - X0) / STEP); return this.H[k] > this.waterY(x, z) + .7 && this.RD[k] > m && this.rdD[k] > 3 && this.pd[k] > 2 && !this.occupied(x, z, 2.2) && this.G[k] > .5; };
    const hutan = this.hutan(r, add);
    // pohon sakura di sepanjang kali kampung dan jalan kuil
    for (const p of RIVERS[0].p) if (p[1] > -170 && p[1] < 100) for (const s of [-1, 1]) { const x = p[0] + s * (15 + r() * 3), z = p[1] + r.range(-2, 2); if (r() < .75 && free(x, z)) add('sakura', x, z, r.range(.95, 1.35)); }
    for (let i = 0; i < 26; i++) { const a = r() * TAU, d = r.range(22, 46), x = -450 + Math.cos(a) * d, z = -178 + Math.sin(a) * d; if (free(x, z)) add('sakura', x, z, r.range(1, 1.4)); }
    for (let i = 0; i < 40; i++) { const a = r() * TAU, x = LAKE.x + Math.cos(a) * (LAKE.a + r.range(12, 24)), z = LAKE.z + Math.sin(a) * (LAKE.b + r.range(12, 24)); if (free(x, z)) add(r() < .5 ? 'sakura' : 'matsu', x, z, r.range(.9, 1.3)); }
    // pohon peneduh di trotoar kota
    for (const cx of CITYX) for (let z = -30; z < 252; z += 23) if (!CITYZ.some(h => Math.abs(h - z) < 9)) for (const s of [-1, 1]) if (!this.occupied(cx + s * 5.8, z, .1)) add((z + 460) % 46 < 23 ? 'sakura' : 'daun', cx + s * 5.8, z, r.range(.56, .68));
    for (const [id, x, z, k] of this.pohonKota || []) add(id, x, z, k);
    let tries = 0, made = 0; while (made < 4300 && tries++ < 42000) {
      const x = r.range(-790, 590), z = r.range(-650, 295); if (!free(x, z)) continue; if (hutan(x, z)) continue; const h = this.hAt(x, z), f = fbm(x * .011 + 9, z * .011, 3); const vil = Math.hypot((x + 468) / 200, (z + 40) / 120) < 1; if (r() > smooth(-.35, .25, f) * (vil ? .16 : 1) + (h > 14 ? .55 : 0)) continue;
      const q = r(); let id = h > 20 ? (q < .72 ? 'sugi' : q < .86 ? 'matsu' : 'daun') : z > 230 ? 'matsu' : f > .22 && x < -100 && q < .4 ? 'bambu' : q < .55 ? 'daun' : q < .72 ? 'sugi' : q < .84 ? 'sakura' : 'matsu'; if (h > 95) continue; add(id, x, z, r.range(.8, 1.5) * (h > 20 ? 1.2 : 1)); made++;
    }
    for (let i = 0; i < 2300; i++) { const x = r.range(-740, 540), z = r.range(-560, 292); if (free(x, z, 1)) add('semak', x, z, r.range(.5, 1.2)); }
    for (let i = 0; i < 700; i++) { const x = r.range(-740, 540), z = r.range(-560, 292); const k = Math.round((z - Z0) / STEP) * N + Math.round((x - X0) / STEP); if (this.rdD[k] > 3 && this.pd[k] > 2 && !this.occupied(x, z, 2) && !(x > CITY.x0 - 6 && z > CITY.z0 - 6)) add('batu', x, z, r.range(.3, 1.6)); }
    for (const rv of RIVERS) for (const p of rv.p) if (r() < .8 && !(p[0] > -330 && p[0] < -255 && p[1] > -5 && p[1] < 35)) { const s = r() < .5 ? -1 : 1, x = p[0] + s * (rv.hw + r.range(-2, 1.5)), z = p[1] + r.range(-3, 3); if (z < 285) add('batu', x, z, r.range(.35, 1.05)); }
    const LB = { sakura: 2.9, daun: 2.7, matsu: 2.7, sugi: 2.1, momi: 1.6, bambu: 1.7, momiji: 2.8, ginkgo: 1.5, birch: 1.4, kusu: 4.2, kaki: 2 }; for (const id in LB) T[id].list = T[id].list.filter(t => !(this.tapak || []).some(b => { const dx = t.x - b.x, dz = t.z - b.z; if (Math.abs(dx) + Math.abs(dz) > 60) return false; const c = Math.cos(b.ry), s = Math.sin(b.ry); return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - b.w / 2), Math.max(0, Math.abs(dx * s + dz * c) - b.d / 2)) < LB[id] * t.s * .9; }));
    for (const t of Object.values(T)) { const n = t.list.length; t.hm = new THREE.InstancedMesh(t.hi, t.mat, 420); t.lm = new THREE.InstancedMesh(t.lo, t.mat, Math.min(n, 1600)); t.vm = t.vl && new THREE.InstancedMesh(t.vl, t.mat, Math.min(n, 2600)); for (const m of [t.hm, t.lm, t.vm]) if (m) { m.frustumCulled = false; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count * 3).fill(1), 3); m.count = 0; this.scene.add(m); } t.hm.castShadow = true; t.hm.receiveShadow = true; }
    this.makeGrass();
  }
  makeGrass() {
    const g = grassGeo();
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.onBeforeCompile = s => { Object.assign(s.uniforms, { uTime: U.time, uWind: U.wind, uP: U.player, uSnow: U.snow, uTint: U.tint }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime,uWind;uniform vec3 uP;varying float vH;').replace('#include <begin_vertex>', `#include <begin_vertex>
 vec3 o=vec3(instanceMatrix[3]);vH=position.y;float sw=sin(uTime*1.7+o.x*.35+o.z*.22)*.6+sin(uTime*3.7+o.x*1.7)*.25;transformed.xz+=vec2(sw,sw*.5)*position.y*position.y*1.1*uWind;vec2 d=o.xz-uP.xz;float l=length(d);transformed.xz+=normalize(d+1e-4)*smoothstep(.9,.0,l)*position.y*1.4;transformed.y*=1.-.6*smoothstep(.7,.0,l);transformed*=smoothstep(.9,2.6,length(o-cameraPosition));`).replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal=normalMatrix*vec3(0.,1.,0.);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSnow;uniform vec3 uTint;varying float vH;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=uTint;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.92,.97),uSnow*smoothstep(-.12,.12,vH)*.94);').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); };
    this.grassN = 0; this.grass = new THREE.InstancedMesh(g, m, 16000); this.grass.frustumCulled = false; this.grass.receiveShadow = true; this.grass.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(16000 * 3).fill(1), 3); this.grass.count = 0; this.scene.add(this.grass);
    const f = flowerGeo(); this.flow = new THREE.InstancedMesh(f.build(), new THREE.MeshLambertMaterial({ vertexColors: true }), 500); this.flow.frustumCulled = false; this.flow.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(1500).fill(1), 3); this.flow.count = 0; this.scene.add(this.flow);
  }
  // hutan campur di daerah yang jauh dari bangunan, ladang, jalan, dan tepi air. Hasilnya fungsi: titik ini masuk hutan atau nggak
  hutan(r, add) {
    const C = 10, M = SIZE / C, jr = new Float32Array(M * M).fill(99), ij = (x, z) => clamp((z - Z0) / C | 0, 0, M - 1) * M + clamp((x - X0) / C | 0, 0, M - 1), R = 34;
    for (const o of this.occ) { if (Math.max(o[2], o[3]) < 1.4) continue; for (let x = Math.floor((o[0] - o[2] - R - X0) / C); x <= (o[0] + o[2] + R - X0) / C; x++) for (let z = Math.floor((o[1] - o[3] - R - Z0) / C); z <= (o[1] + o[3] + R - Z0) / C; z++) { if (x < 0 || z < 0 || x >= M || z >= M) continue; const X = X0 + (x + .5) * C, Z = Z0 + (z + .5) * C, d = Math.hypot(Math.max(0, Math.abs(X - o[0]) - o[2]), Math.max(0, Math.abs(Z - o[1]) - o[3])), k = z * M + x; if (d < jr[k]) jr[k] = d; } }
    const isi = (x, z) => { const k = Math.round((z - Z0) / STEP) * N + Math.round((x - X0) / STEP), h = this.H[k]; if (h < this.waterY(x, z) + 1 || h > 100 || z > 288 || this.RD[k] < 6 || this.rdD[k] < 8 || this.pd[k] < 4 || jr[ij(x, z)] < 15 || x > CITY.x0 - 14 && x < CITY.x1 + 8 && z > CITY.z0 - 14) return false; const le = Math.hypot((x - LAKE.x) / LAKE.a, (z - LAKE.z) / LAKE.b); if (le < 1.22 || Math.hypot(x - GUNUNG.x, z - GUNUNG.z) < GUNUNG.r + 17) return false; return fbm(x * .017 + 40, z * .017 + 7, 2) > -.3; };
    const RENDAH = ['daun', 'kusu', 'momiji', 'ginkgo', 'daun', 'kaki', 'birch', 'sakura'], BUKIT = ['sugi', 'momiji', 'birch', 'momi', 'daun', 'sugi', 'ginkgo'], GUNUNGAN = ['momi', 'sugi', 'birch', 'momi', 'sugi'], S = 7.4; let n = 0;
    for (let z = Z0 + 14; z < 290; z += S) for (let x = X0 + 14; x < X0 + SIZE - 14; x += S) {
      const X = x + r.range(-2.9, 2.9), Z = z + r.range(-2.9, 2.9); if (!isi(X, Z)) continue; const h = this.hAt(X, Z), k = Math.round((Z - Z0) / STEP) * N + Math.round((X - X0) / STEP); if (this.RD[k] < 17 && r() < .62 || r() < .1) continue;
      const f = fbm(X * .013 + 9, Z * .013, 2), q = clamp(.5 + fbm(X * .009 - 30, Z * .009 + 55, 2) * 1.5, 0, .999), P = h > 42 ? GUNUNGAN : h > 15 ? BUKIT : RENDAH; let id = Z > 222 ? r() < .75 ? 'matsu' : 'daun' : f > .34 && h < 40 ? 'bambu' : P[r() < .58 ? q * P.length | 0 : r.int(0, P.length - 1)]; if (id === 'kusu' && r() < .55) id = 'daun';
      add(id, X, Z, r.range(.85, 1.4) * (id === 'kusu' ? .95 : h > 20 ? 1.12 : 1)); n++;
      const a = r() * TAU, d = r.range(1.9, 3.4), sx = X + Math.cos(a) * d, sz = Z + Math.sin(a) * d; if (h < 60 && isi(sx, sz)) { const u = r(); if (u < .3) add('pakis', sx, sz, r.range(.8, 1.7)); else if (u < .46) add('semak', sx, sz, r.range(.6, 1.2)); else if (u < .55) add('ajisai', sx, sz, r.range(.7, 1.15)); else if (u < .59) add('tunggul', sx, sz, r.range(.8, 1.3)); }
    }
    // tanah di bawah hutan lebih gelap, jadi dari jauh tetap kebaca hutan
    for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const x = X0 + i * STEP, z = Z0 + j * STEP; if (z > 290 || !isi(x, z)) continue; const k = (j * N + i) * 3, m = .72 + .1 * noise(x * .2, z * .2); this.C[k] *= m * .92; this.C[k + 1] *= m; this.C[k + 2] *= m * .88; }
    for (const c of this.chunks) { const g = this.buildChunk(c.ci, c.cj, 4), pakai = c.m.geometry === c.lo; c.lo.dispose(); c.lo = g; if (pakai) c.m.geometry = g; }
    this.nHutan = n; return isi;
  }
  refreshPlants(x, z, cam) {
    const M = this._m ||= new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(); const near = (this.treeNear || 80) * (this.kNear || 1), far = this.treeFar || 380, D = cam?.d, hf = cam ? cam.h + .4 : 9;
    // jatah pohon paling detail: di hutan yang rapat jaraknya mengecil sendiri biar fps tetap rata
    const B = this._bin ||= new Uint16Array(40); B.fill(0); for (const t of Object.values(this.T)) { if (!t.vm) continue; for (const o of t.list) { const dx = o.x - x, dz = o.z - z, d = dx * dx + dz * dz; if (d < 14400) B[Math.sqrt(d) / 3 | 0]++; } }
    let kN = 0; { const J = near < 20 ? 26 : near < 50 ? 60 : near < 80 ? 110 : 190; let n = 0; while (kN < 40 && (n += B[kN]) < J) kN++; } const dekat = Math.min(near, Math.max(12, kN * 3));
    for (const t of Object.values(this.T)) { const small = KECIL.has(t.id) || t.id === 'batu', n1 = small ? near * .55 : dekat, f1 = small ? Math.min(150, far * .4) : far, n2 = t.vm ? Math.max(42, dekat * 1.6) : 1e9; let a = 0, b = 0, c = 0; for (const o of t.list) { const dx = o.x - x, dz = o.z - z, d = dx * dx + dz * dz; if (d > f1 * f1) continue; const hi = d < n1 * n1; if (D && d > 500) { const l = Math.sqrt(d); if ((dx * D[0] + dz * D[1]) / l < Math.cos(Math.min(3.1, hf + 9 / l))) continue; } const m = hi ? t.hm : d < n2 * n2 ? t.lm : t.vm, i = m === t.hm ? a : m === t.lm ? b : c; if (i >= m.instanceMatrix.count) continue; if (m === t.hm) a++; else if (m === t.lm) b++; else c++; M.compose(v.set(o.x, o.y - .05, o.z), q.setFromEuler(e.set(0, o.ry, 0)), s.setScalar(o.s)); m.setMatrixAt(i, M); m.instanceColor.setXYZ(i, o.v, o.v, o.v); } t.hm.count = a; t.lm.count = b; if (t.vm) { t.vm.count = c; t.vm.instanceMatrix.needsUpdate = t.vm.instanceColor.needsUpdate = true; } t.hm.instanceMatrix.needsUpdate = t.lm.instanceMatrix.needsUpdate = t.hm.instanceColor.needsUpdate = t.lm.instanceColor.needsUpdate = true; }
  }
  refreshGrass(px, pz) {
    const max = this.grassN; if (!max) { this.grass.count = this.flow.count = 0; return; } const R = this.grassR || 34, cell = Math.sqrt(Math.PI * R * R / max), M = this._m ||= new THREE.Matrix4(); let n = 0, fn = 0; const i0 = Math.floor((px - R) / cell), i1 = Math.ceil((px + R) / cell), j0 = Math.floor((pz - R) / cell), j1 = Math.ceil((pz + R) / cell), C = this.C, fc = [[1, .55, .7], [1, 1, 1], [.75, .65, 1], [1, .85, .35]];
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const h1 = Math.abs(Math.sin(i * 127.1 + j * 311.7) * 43758.5453) % 1, h2 = Math.abs(Math.sin(i * 269.5 + j * 183.3) * 43758.5453) % 1, x = (i + h1) * cell, z = (j + h2) * cell, d = Math.hypot(x - px, z - pz); if (d > R) continue; const k = Math.round((z - Z0) / STEP) * N + Math.round((x - X0) / STEP); if (!this.gm[k] || this.occupied(x, z, .3)) continue; const s = (.75 + h1 * .8) * smooth(R, R * .7, d), y = this.hAt(x, z), a = h2 * 6.283, c = Math.cos(a) * s, sn = Math.sin(a) * s; M.set(c, 0, sn, x, 0, s, 0, y - .02, -sn, 0, c, z, 0, 0, 0, 1);
      if (h1 > .955 && fn < 500 && this.season !== 4) { for (const q of [0, 2, 5, 8, 10]) M.elements[q] *= .62; this.flow.setMatrixAt(fn, M); this.flow.instanceColor.setXYZ(fn, ...fc[(h2 * 97 | 0) % 4]); fn++; continue; } if (n >= 16000) break; this.grass.setMatrixAt(n, M); this.grass.instanceColor.setXYZ(n, C[k * 3] * 1.05, C[k * 3 + 1] * 1.05, C[k * 3 + 2]); n++; }
    this.grass.count = n; this.flow.count = fn; this.grass.instanceMatrix.needsUpdate = this.grass.instanceColor.needsUpdate = this.flow.instanceMatrix.needsUpdate = this.flow.instanceColor.needsUpdate = true;
  }

  // === musim ===
  setSeason(s) {
    this.season = s; this.air = [0, .08, -.5, 0, 0][s]; const T = this.T, L = (id, c, b = 0) => { T[id].mat.userData.u.value.set(c); T[id].mat.userData.bare.value = b; };
    const tint = ['#f2ffdc', '#c4e6c0', '#fff0a0', '#ffd49a', '#d8e4ea'][s]; U.tint.value.set(tint); if (s === 1) U.tint.value.multiplyScalar(.95);
    L('sakura', ['#ff9cc4', '#5f9c44', '#7da83c', '#e0662e', '#d8b8b4'][s], 0); L('daun', ['#7cba48', '#3f8a3a', '#8aa832', '#e08a24', '#c8b090'][s], 0); L('sugi', ['#3a7c48', '#2c6a42', '#4a7a3a', '#3c6440', '#3a6450'][s]); L('matsu', ['#478a48', '#357540', '#5c8a3a', '#4a703c', '#3f6a4c'][s]); L('bambu', ['#93c24a', '#6faa3e', '#a8b444', '#a89c3c', '#86a45e'][s]); L('momiji', ['#8fb044', '#5f9a3a', '#c86a34', '#d8301e', '#b8a08c'][s]); L('ginkgo', ['#9cc04a', '#7aa83c', '#b8b83c', '#f2b81e', '#c8b88c'][s]); L('birch', ['#a4cc58', '#7fb04a', '#a8b048', '#e8c03a', '#c0b490'][s]); L('kusu', ['#5a9e44', '#3a7a34', '#6a8c38', '#5f7f38', '#5c7a58'][s]); L('kaki', ['#7fb448', '#5a9438', '#8c9c3a', '#c8622a', '#a89478'][s]); L('momi', ['#2f6a56', '#265a4c', '#3c6448', '#345c48', '#3c6a60'][s]); L('ajisai', ['#5ea04c', '#3f8c42', '#7c943c', '#8a7a3c', '#7c8a78'][s]); L('pakis', ['#62ac44', '#3f9238', '#8c9c3a', '#a87a34', '#8a9078'][s]); L('semak', ['#7ab54a', '#448a3a', '#98a83a', '#c8702c', '#8a9a80'][s]);
    const f = this.flake.material.uniforms; this.flake.visible = s !== 1 && s !== 2; if (s === 0) { f.c1.value.set('#ffc0d6'); f.c2.value.set('#fff0f5'); f.size.value = 1; f.v.value = 1.1; f.dens.value = .28; f.leaf.value = 1; } if (s === 3) { f.c1.value.set('#d8521e'); f.c2.value.set('#e8a62a'); f.size.value = 1.5; f.v.value = 1.4; f.dens.value = .16; f.leaf.value = 1; } if (s === 4) { f.c1.value.set('#ffffff'); f.c2.value.set('#eaf4ff'); f.size.value = .85; f.v.value = 1.9; f.dens.value = 1; f.leaf.value = 0; }
  }
  // jam 0..24, w: {rain, cloud, snow}
  updateSky(hour, w, dt, focus) {
    if (dt < 5 && (this._sk = (this._sk || 0) + 1) % 3) { this.sdt = (this.sdt || 0) + dt; this.water.position.set(focus.x, this.air || 0, focus.z); return; } dt += this.sdt || 0; this.sdt = 0;
    const inst = dt > 5, k = (a, b, r) => inst ? b : damp(a, b, r, dt); this.fx = focus.x; this.fz = focus.z;
    const S = this.sky, a = (hour - 6) / 12 * Math.PI, el = Math.sin(a), day = smooth(-.12, .16, el), gold = smooth(.42, .02, Math.abs(el - .06)) * smooth(-.2, .02, el);
    U.sunDir.value.set(Math.cos(a) * .86, el, .42 + .18 * Math.cos(a)).normalize(); S.moon.value.set(-Math.cos(a) * .7, Math.max(-el, .12) + .25, .5).normalize(); U.night.value = 1 - day;
    this.cl = k(this.cl ?? w.cloud, w.cloud, .3); this.rn = k(this.rn ?? w.rain, w.rain, .4); U.snow.value = k(U.snow.value, w.snow, .2); U.wet.value = k(U.wet.value, Math.min(1, w.rain * 1.4), .15); if (this.season === 4) this.flake.material.uniforms.dens.value = w.fl ?? 1; U.wind.value = k(U.wind.value, Math.min(2.3, w.wind ?? 1), .3); this.gl = k(this.gl ?? 0, w.gelap || 0, .35); const gl = this.gl; const cl = this.cl, C = (h) => new THREE.Color(h);
    const zen = C('#0a1330').lerp(C('#1670ea'), day).lerp(C('#4a5fa8'), gold * .55), hor = C('#1c2a4a').lerp(C('#8fd6ff'), day).lerp(C('#ffa45e'), gold * .8); const gz = C('#1a2130').lerp(C('#7f9fc4'), day), gh = C('#222b3a').lerp(C('#c8dae8'), day); const oc = smooth(.42, .95, cl) * .85; zen.lerp(gz, oc).lerp(C('#141c28'), gl * day * 1.3); hor.lerp(gh, oc).lerp(C('#3c4753'), gl * day * 1.3);
    S.zen.value.copy(zen); S.hor.value.copy(hor); S.cloud.value = cl; S.cc.value.copy(C('#222c44').lerp(C('#ffffff'), day).lerp(C('#ffc09a'), gold * .6)).multiplyScalar((1 - oc * .28) * (1 - gl * .95));
    const sc = C('#9db8ff').lerp(C('#fff0cf'), day).lerp(C('#ff9a4a'), gold * .75); S.sunC.value.copy(sc).multiplyScalar(day * (1 - oc * .85));
    const L = el > -.06 ? U.sunDir.value : S.moon.value; const inten = el > -.06 ? 3.5 * smooth(-.06, .25, el) * (1 - oc * .66) : .85 * (1 - oc * .5);
    this.sun.color.copy(sc); this.sun.intensity = inten * (1 - gl * .7); const sr = this.shR, tx = 2 * sr / 2048; const fx = Math.round(focus.x / tx / 8) * tx * 8, fz = Math.round(focus.z / tx / 8) * tx * 8; this.sun.target.position.set(fx, focus.y, fz); this.sun.position.set(fx, focus.y, fz).addScaledVector(L, 200);
    this.hemi.color.copy(C('#7d98d0').lerp(C('#d8ecff'), day)); this.hemi.groundColor.copy(C('#4a5474').lerp(C('#b0ae78'), day).lerp(C('#dfe8f0'), U.snow.value * .4 * day)); this.hemi.intensity = lerp(1.75, 1.9, day) * (1 + oc * .2) * (1 - gl * .38); this.hemi0 = this.hemi.intensity; (this.hemiC ||= new THREE.Color()).copy(this.hemi.color);
    const f = this.scene.fog; f.color.copy(hor).lerp(zen, .12); const vd = this.viewDist || 700, mist = 1 - .45 * oc - .25 * gold * (hour < 12 ? 1 : .2) - .12 * w.rain; f.near = vd * .2 * mist; f.far = vd * mist; this.fogR.value.set(f.near, f.far); this.litU.value = lerp(.16, 1, day) * (1 - oc * .3);
    this.rainU.value = this.rn; this.rain.visible = this.rn > .03; this.rain.material.uniforms.a.value = this.rn; this.seaAmp = this.ampU.value = .28 + .3 * this.rn + .1 * cl + (w.badai ? .5 : 0); this.iceU.value = U.snow.value;
    this.water.position.set(focus.x, this.air || 0, focus.z); this.day = day; this.gold = gold;
    // lampu jalan terdekat
    if (this.lamps.length) { this.lt = (this.lt || 0) - dt; if (this.lt <= 0) { this.lt = .5; this.ln = this.lamps.map(l => [l, (l[0] - focus.x) ** 2 + (l[2] - focus.z) ** 2]).sort((p, q) => p[1] - q[1]).slice(0, 4).map(v => v[0]); } this.pl.forEach((p, i) => { const l = this.ln[i]; if (l) p.position.set(l[0], l[1], l[2]); p.intensity = (this.noLamp ? 0 : 1) * 26 * (1 - day); }); }
  }
}
