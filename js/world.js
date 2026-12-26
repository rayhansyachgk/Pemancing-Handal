// Dunia: ketinggian tanah, sungai, danau, laut, langit, cuaca, pepohonan, rumput.
import * as THREE from 'three';
import { clamp, lerp, smooth, noise, fbm, rng, GB, U, MAT, TAU, damp } from './util.js';

export const X0 = -800, Z0 = -800, STEP = 2.5, N = 641, SIZE = 1600;
export const LAKE = { x: -60, z: 200, a: 118, b: 84 }, GUNUNG = { x: 200, z: -430, r: 62, y: 24 }, CITY = { x0: 330, x1: 650, z0: 90, z1: 409, y: 3.2 }, CANAL = { x: 545, hw: 8, z0: 100 };
export const COAST = x => 440 + 22 * noise(x * .008, 3.3) + 9 * noise(x * .03, 8.1);
const cat = (pts, st = 7) => { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal'); const n = Math.ceil(c.getLength() / st); return c.getSpacedPoints(n).map(v => [v.x, v.z]); };
export const RIVERS = [
  { hw: 8, p: cat([[-180, -830], [-225, -620], [-300, -440], [-285, -260], [-312, -90], [-290, 15], [-230, 110], [-150, 185]]) },
  { hw: 8, p: cat([[30, 230], [78, 310], [60, 390], [72, 480]]) },
  { hw: 4.8, p: cat([[-830, -330], [-650, -275], [-500, -240], [-380, -258], [-288, -262]]) },
  { hw: 6.2, p: cat([[-830, 120], [-660, 150], [-560, 215], [-500, 310], [-440, 400], [-420, 490]]) },
];
export const ROADS = [
  { t: 'aspal', hw: 3.6, p: cat([[-640, 26], [-540, 18], [-395, 18], [-335, 18], [-290, 15], [-240, 5], [-130, -12], [0, -10], [130, 40], [240, 110], [322, 180], [352, 180]], 6) },
  { t: 'tanah', hw: 1.7, p: cat([[-470, 18], [-471, -40], [-468, -84], [-452, -128]], 5) },
  { t: 'tanah', hw: 1.7, p: cat([[-60, -10], [-68, 40], [-60, 108]], 5) },
  { t: 'tanah', hw: 1.7, p: cat([[-420, 20], [-405, 110], [-350, 240], [-300, 340], [-285, 425]], 6) },
  { t: 'tanah', hw: 1.7, p: cat([[60, 8], [100, -110], [168, -250], [186, -352]], 6) },
  { t: 'tanah', hw: 1.5, p: cat([[-342, 18], [-338, -40], [-333, -78]], 5) },
  { t: 'tanah', hw: 1.5, p: cat([[-471, -40], [-520, -48], [-545, -60]], 5) },
];
function segDist(px, pz, a, b) { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz)); return [Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t), t]; }

function baseH(x, z) {
  let h = 3.4 + 1.8 * fbm(x * .008, z * .008, 3);
  h += 17 * Math.pow(smooth(-.05, .7, fbm(x * .0048 + 5, z * .0048 + 2, 3)), 1.2) * smooth(1, .4, Math.exp(-(((x + 470) / 260) ** 2 + ((z + 40) / 190) ** 2)));
  const rim = Math.max(smooth(-300, -760, z), smooth(600, 790, x) * smooth(330, 60, z), smooth(-640, -795, x) * smooth(380, 200, z));
  const ridge = 1 - Math.abs(fbm(x * .0062 + 40, z * .0062, 4));
  h += rim * (22 + 105 * Math.pow(ridge, 3) + 30 * fbm(x * .02, z * .02, 3));
  // danau gunung
  const g = Math.hypot(x - GUNUNG.x, z - GUNUNG.z); h = lerp(GUNUNG.y + 1.7, h, smooth(75, 150, g));
  // kampung rata
  const v = Math.hypot((x + 468) / 215, (z + 40) / 128); h = lerp(3.2 + .25 * noise(x * .05, z * .05), h, smooth(.85, 1.25, v));
  // bukit kuil
  const s = Math.hypot(x + 450, z + 178); h += 9 * smooth(62, 16, s);
  // pantai
  const c = COAST(x), d = z - c; const sea = d < 0 ? -d * .045 : -Math.min(d * .055, 30);
  h = lerp(h, sea, smooth(-85, -18, d));
  // pulau
  const isl = (ix, iz, r, hh) => { const q = Math.hypot(x - ix, z - iz) + 9 * noise(x * .04, z * .04); if (q < r * 1.8) h = lerp(hh * (1 - q / r) + 1.2, h, smooth(r * .9, r * 1.8, q)); };
  isl(-190, 690, 48, 12); isl(300, 730, 34, 16); isl(620, 640, 40, 9);
  // kota
  const ex = Math.max(CITY.x0 - x, x - CITY.x1, 0), ez = Math.max(CITY.z0 - z, 0), e = Math.hypot(ex, ez); if (z < CITY.z1 + 30) h = lerp(CITY.y, h, smooth(0, 46, e));
  if (x > CITY.x0 - 46 && x < CITY.x1 + 46) { const k = smooth(46, 0, ex); h = lerp(h, z < CITY.z1 ? Math.min(h, 99) : -7 - Math.min((z - CITY.z1) * .05, 18), k * smooth(CITY.z1 - 1, CITY.z1 + 4, z)); }
  return h;
}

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
      if (Math.abs(x - CANAL.x) < CANAL.hw + 1.2 && z > CANAL.z0) h = -3.2;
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
  depth(x, z) { return this.waterY(x, z) - this.hAt(x, z); }
  wave(x, z, t = U.time.value) { const a = this.seaAmp * smooth(455, 640, z); return a ? a * (Math.sin(x * .07 + t * .9) * .5 + Math.sin(z * .09 - t * 1.1) * .6 + Math.sin((x + z) * .045 + t * .6) * .7) : 0; }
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
    let h = this.hAt(x, z); const a = this.plat.get(this.key(x, z));
    if (a) for (const p of a) { const dx = x - p.x, dz = z - p.z, u = dx * p.c - dz * p.s, v = dx * p.s + dz * p.c; if (Math.abs(u) <= p.w && Math.abs(v) <= p.d) { const t = p.top + p.slope * v; if (t > h && y > t - 1.2) h = t; } }
    const r = ROADS[0]; if (Math.abs(z - 15) < 14 && x < -262 && x > -318) { for (let s = 0; s < r.p.length - 1; s++) { const [d, t] = segDist(x, z, r.p[s], r.p[s + 1]); if (d < r.hw + .5) { const yy = lerp(r.y[s], r.y[s + 1], t) + .08; if (yy > h && y > yy - 1.4) h = yy; } } }
    return h;
  }
  collide(p, rad, h = 1.6) {
    if (this.room) { const R = this.room; p.x = clamp(p.x, R.x - R.w / 2 + rad, R.x + R.w / 2 - rad); p.z = clamp(p.z, R.z - R.d / 2 + rad, R.z + R.d / 2 - rad); for (const c of R.col) this.push(p, c, rad); return; }
    const a = this.col.get(this.key(p.x, p.z)); if (a) for (const c of a) { if (p.y > c.y1 - .15 || p.y + h < c.y0) continue; this.push(p, c, rad); }
  }
  push(p, c, rad) {
    const dx = p.x - c.x, dz = p.z - c.z;
    if (c.r) { const d = Math.hypot(dx, dz), m = c.r + rad; if (d < m && d > 1e-4) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; } return; }
    let u = dx * c.c - dz * c.s, v = dx * c.s + dz * c.c; const W = c.w + rad, D = c.d + rad;
    if (Math.abs(u) < W && Math.abs(v) < D) { if (W - Math.abs(u) < D - Math.abs(v)) u = Math.sign(u || 1) * W; else v = Math.sign(v || 1) * D; p.x = c.x + u * c.c + v * c.s; p.z = c.z - u * c.s + v * c.c; }
  }
  solidAt(x, y, z) { const a = this.col.get(this.key(x, z)); if (a) for (const c of a) { if (y > c.y1 || y < c.y0 || (c.r && c.r < .6)) continue; const dx = x - c.x, dz = z - c.z; if (c.r ? Math.hypot(dx, dz) < c.r : Math.abs(dx * c.c - dz * c.s) < c.w + .15 && Math.abs(dx * c.s + dz * c.c) < c.d + .15) return true; } return false; }

  makeColors() {
    const C = this.C = new Float32Array(N * N * 3), G = this.G = new Float32Array(N * N), H = this.H, c = new THREE.Color(), t = new THREE.Color();
    const g1 = new THREE.Color('#6fa63c'), g2 = new THREE.Color('#8dbb4a'), g3 = new THREE.Color('#4d8a34'), sand = new THREE.Color('#e8d3a0'), rock = new THREE.Color('#8d8a82'), dirt = new THREE.Color('#a98a5c'), bed = new THREE.Color('#8f8567'), deep = new THREE.Color('#4c5a4a'), pave = new THREE.Color('#a9acae'), mud = new THREE.Color('#7a6444');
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
      Object.assign(s.uniforms, { uTint: U.tint, uSnow: U.snow, uWet: U.wet, uTime: U.time, uNight: U.night });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aG;varying float vG;varying vec3 vP;varying vec3 vNw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=aG;vP=position;vNw=normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vG;varying vec3 vP;varying vec3 vNw;uniform vec3 uTint;uniform float uSnow,uWet,uTime,uNight;
float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
 vec2 q=vP.xz;float fine=vn(q*7.)*.5+vn(q*19.)*.5;float broad=vn(q*.35)*.6+vn(q*1.4)*.4;
 float slope=1.-vNw.y;vec3 c=diffuseColor.rgb;
 c=mix(c,c*uTint,vG);
 c*=mix(.86+.28*fine,.78+.42*fine,vG)*(.88+.24*broad);
 float strata=vn(vec2(q.x*.5+q.y*.5,vP.y*2.2));c*=mix(1.,.62+.6*strata,smoothstep(.22,.5,slope));
 float peb=smoothstep(.62,.8,vn(q*3.3));c=mix(c,c*1.35,peb*(1.-vG)*smoothstep(1.2,-.5,vP.y)*step(-8.,vP.y));
 float ly=vP.y>12.&&distance(q,vec2(200.,-430.))<80.?24.:0.;float und=smoothstep(.05,-.3,vP.y-ly);
 float ca=pow(1.-abs(vn(q*1.6+uTime*.35)-vn(q*1.9-uTime*.3+9.)),9.);c+=c*ca*.75*und*smoothstep(-6.,-.3,vP.y-ly)*(1.-uNight);
 float damp1=smoothstep(.55,.0,vP.y-ly);c*=1.-.32*damp1;c*=1.-.2*uWet;
 c=mix(c,vec3(.84,.89,.96)*(.9+.12*fine),uSnow*smoothstep(.62,.86,vNw.y+.12*broad)*smoothstep(.25,.9,vP.y-ly));
 diffuseColor.rgb=c;`);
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
    const g = new GB(); const strip = (r, off0, off1, dy, col, dash) => { const rows = [[], []]; let run = 0; const flush = () => { if (rows[0].length > 1) g.grid([rows[0], rows[1]], col, { mat: 0 }); rows[0] = []; rows[1] = []; };
      for (let i = 0; i < r.p.length; i++) { const a = r.p[Math.max(0, i - 1)], b = r.p[Math.min(r.p.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), nx = -dz / l, nz = dx / l; if (dash && i % 2) { flush(); } const P = (o) => [r.p[i][0] + nx * o, r.y[i] + dy, r.p[i][1] + nz * o]; rows[0].push(P(off1)); rows[1].push(P(off0)); } flush(); };
    const r = ROADS[0]; strip(r, -r.hw, r.hw, .07, '#565b62'); strip(r, -.09, .09, .1, '#f2f2ee', true); strip(r, r.hw - .4, r.hw - .22, .1, '#e8e8e2'); strip(r, -r.hw + .22, -r.hw + .4, .1, '#e8e8e2');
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
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.07+3.1;a*=.5;}return s;}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,zen,pow(smoothstep(.03,.8,y),.78));
 float s=max(dot(v,sun),0.);c+=sunC*(pow(s,900.)*4.*(1.-cloud*.8)+pow(s,18.)*.22+pow(s,4.)*.12);
 vec2 st=v.xz/(abs(v.y)+.35)*120.;float r=h(floor(st));c+=vec3(.9,.95,1.)*step(.985,r)*smoothstep(.45,.1,length(fract(st)-.5))*night*smoothstep(.02,.3,v.y)*(.5+.5*sin(time*2.+r*90.))*(1.-cloud);
 float md=dot(v,moon);c+=vec3(1.,.97,.86)*smoothstep(.9993,.9996,md)*night+vec3(.4,.5,.7)*pow(max(md,0.),60.)*.3*night;
 if(v.y>.01){vec2 p=v.xz/(v.y+.14)*1.15+time*.006;float f=fb(p);float k=smoothstep(.78-cloud*.55,1.02-cloud*.35,f+.12*fb(p*3.));float lit=clamp(fb(p+sun.xz*.12)-f,-.2,.2)*2.2;c=mix(c,cc*(1.-lit)+sunC*.12*pow(s,3.),k*smoothstep(.01,.16,v.y)*.92);}
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` })); m.frustumCulled = false; m.renderOrder = -10; m.scale.setScalar(500); this.skyMesh = m; this.scene.add(m);
    this.sun = new THREE.DirectionalLight('#fff', 2); this.sun.castShadow = true; const sc = this.sun.shadow; sc.mapSize.set(2048, 2048); sc.bias = -.0006; sc.normalBias = .05; this.scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight('#fff', '#668', 1); this.scene.add(this.hemi); this.scene.fog = new THREE.Fog('#cde', 60, 700);
    this.pl = [0, 1, 2, 3].map(() => { const l = new THREE.PointLight('#ffc27a', 0, 22, 1.4); this.scene.add(l); return l; }); this.setShadow(70);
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
void main(){vec2 uv=(w.xz-vec2(${X0}.,${Z0}.))/${(N - 1) * STEP}.;uv=(uv*${N - 1}.+.5)/${N}.;bool inn=uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.;float bed=inn?texture2D(tD,uv).r*16.-12.:-12.;float dep=lvl>1.?clamp((66.-distance(w.xz,vec2(${GUNUNG.x}.,${GUNUNG.z}.)))*.16,0.,9.):w.y-bed;if(!inn&&w.z<380.)discard;
 float sea=lvl>1.?0.:smoothstep(440.,600.,w.z);float far=distance(cameraPosition,w);
 vec2 a=texture2D(tN,w.xz*.035+time*vec2(.006,.012)).xy-.5,b=texture2D(tN,w.zx*.09+time*vec2(-.016,.011)).xy-.5,c=texture2D(tN,w.xz*.008+time*.002).xy-.5;
 float k=mix(.32,.75,sea)*(1.+rain*.5);vec2 d2=texture2D(tN,w.xz*.31+time*vec2(.03,-.022)).xy-.5;vec2 g=(a*1.1+b*.85+c*1.4+d2*.45*smoothstep(60.,4.,far))*k/(1.+far*.006);
 for(int i=0;i<8;i++){float t=time-rip[i].z;if(t<0.||t>3.2)continue;vec2 q=w.xz-rip[i].xy;float d=length(q);float s=d-t*1.7;g+=q/max(d,.05)*sin(s*9.)*exp(-s*s*5.)*rip[i].w*exp(-t*1.1);}
 if(rain>.01&&far<50.){for(int i=0;i<2;i++){vec2 q=w.xz*(1.3+float(i)*.7)+float(i)*7.3;vec2 id=floor(q),f=fract(q)-.5;float r=h1(id);float t=fract(time*1.3+r);float d=length(f+(vec2(h1(id+3.),h1(id+5.))-.5)*.4);float s=d-t*.45;g+=normalize(f+1e-4)*sin(s*50.)*exp(-s*s*500.)*(1.-t)*.6*rain;}}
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
    this.rain = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time: U.time, a: { value: 0 }, lit: this.litU || { value: 1 } }, vertexShader: 'attribute float e;uniform float time;varying float v;void main(){vec3 c=cameraPosition-vec3(20.,9.,20.);vec3 p=position+vec3(time*3.,-time*26.,0.);p=c+mod(p-c,vec3(40.,22.,40.));p+=vec3(-.07,.62,0.)*e;v=e;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'uniform float a;varying float v;void main(){gl_FragColor=vec4(.75,.83,.92,a*(.12+.3*v));}' })); this.rain.frustumCulled = false; this.rain.visible = false; this.rain.renderOrder = 8; this.scene.add(this.rain);
    const m = 1600, q = new Float32Array(m * 3), s = new Float32Array(m); for (let i = 0; i < m; i++) { q.set([r() * 50, r() * 24, r() * 50], i * 3); s[i] = r(); }
    const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.BufferAttribute(q, 3)); h.setAttribute('s', new THREE.BufferAttribute(s, 1));
    this.flake = new THREE.Points(h, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time: U.time, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, size: { value: 1 }, v: { value: 1 }, dens: { value: 1 }, px: { value: 600 }, leaf: { value: 0 } }, vertexShader: 'attribute float s;uniform float time,size,v,dens,px;varying float k;varying float an;varying float f;void main(){vec3 c=cameraPosition-vec3(25.,8.,25.);vec3 p=position+vec3(time*.9+sin(time*.8+s*40.)*1.2,-time*v*(.7+.6*s),cos(time*.6+s*30.)*1.2);p=c+mod(p-c,vec3(50.,24.,50.));k=s;an=time*(1.+s*2.)+s*20.;f=step(s,dens);vec4 q=viewMatrix*vec4(p,1.);gl_PointSize=f*min(px*.022,size*(.6+.8*fract(s*17.))*px/max(-q.z,.4)*.08);gl_Position=projectionMatrix*q;}', fragmentShader: 'uniform vec3 c1,c2;uniform float leaf;varying float k,an,f;void main(){if(f<.5)discard;vec2 p=gl_PointCoord-.5;float c=cos(an),s=sin(an);p=mat2(c,-s,s,c)*p;p.y*=mix(1.,1.7+.9*sin(an*1.3),leaf);float d=length(p);if(d>.45)discard;gl_FragColor=vec4(mix(c1,c2,fract(k*7.)),mix(smoothstep(.45,.1,d)*.9,.95,leaf));\n#include <colorspace_fragment>\n}' })); this.flake.frustumCulled = false; this.flake.renderOrder = 8; this.scene.add(this.flake);
  }

  // === tanaman ===
  occupied(x, z, r = 0) { for (const o of this.occ) if (Math.abs(x - o[0]) < o[2] + r && Math.abs(z - o[1]) < o[3] + r) return true; return false; }
  makePlants() {
    const leafMat = (o = {}) => { const u = { value: new THREE.Color(o.c || '#5a9a3a') }, bare = { value: 0 }; const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
      m.onBeforeCompile = s => { Object.assign(s.uniforms, { uLeaf: u, uBare: bare, uTime: U.time, uWind: U.wind, uSnow: U.snow, uNight: U.night }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aMat;varying float vM;varying vec3 vL;varying vec3 vNw;varying float vId;uniform float uTime,uWind;').replace('#include <begin_vertex>', `#include <begin_vertex>
 vM=aMat;vL=position;vNw=normal;vec3 o=vec3(instanceMatrix[3]);vId=fract(o.x*.137+o.z*.071);float hh=max(position.y,0.);float sw=sin(uTime*1.3+o.x*.2+o.z*.17)*.5+sin(uTime*2.9+position.x*1.3+o.z)*.22;transformed.xz+=vec2(sw,sw*.6)*uWind*hh*hh*${o.sway || '.0016'};`);
        s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vM,vId;varying vec3 vL,vNw;uniform vec3 uLeaf;uniform float uBare,uSnow,uNight;
float h31(vec3 p){p=fract(p*vec3(.1031,.1030,.0973)*7.);p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float v3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
          .replace('#include <color_fragment>', `#include <color_fragment>
 if(vM>5.5){float a=v3(vL*4.5),b=v3(vL*10.);float edge=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));if(a*.55+b*.45<edge*.62-.12+uBare*.62)discard;
  vec3 lf=uLeaf*(.78+.42*a)*(.88+.24*vId)*(.88+.2*smoothstep(.3,.62,b));lf=mix(lf,lf*vec3(1.18,1.05,.75),smoothstep(.55,.8,b));diffuseColor.rgb*=lf;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.92,.98),uSnow*smoothstep(.1,.6,vNw.y+a*.4-.1));}
 else diffuseColor.rgb*=.75+.5*v3(vL*vec3(9.,2.,9.));`); }; m.customProgramCacheKey = () => 'leaf' + (o.sway || ''); m.userData = { u, bare }; return m; };
    const blob = (g, x, y, z, r, ry = r * .8, c = '#ffffff', d = 1) => { const geo = new THREE.IcosahedronGeometry(1, d); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), k = 1 + .22 * noise(X * 2.1 + x * 3, Y * 2.1 + Z * 2.4 + z * 5); p.setXYZ(i, X * k, Y * k, Z * k); } const n = geo.attributes.normal; for (let i = 0; i < p.count; i++) { const l = Math.hypot(p.getX(i), p.getY(i), p.getZ(i)); n.setXYZ(i, p.getX(i) / l, p.getY(i) / l, p.getZ(i) / l); } const off = g.c.length; g.add(geo, c, g.m(x, y, z, r, ry, r), { mat: 6 }); const lo = y - ry, span = ry * 2; for (let i = off; i < g.c.length; i += 3) { const yy = g.p[i + 1], k = .5 + .55 * clamp((yy - lo) / span); g.c[i] *= k; g.c[i + 1] *= k; g.c[i + 2] *= k; } };
    const T = {};
    const mk = (id, mat, far, near) => { const hi = new GB(), lo = new GB(); near(hi); far(lo); T[id] = { id, mat, hi: hi.build(), lo: lo.build(), list: [] }; };
    const br = '#6b4c36';
    mk('sakura', leafMat({ c: '#ffb7cf' }), g => { g.cyl(0, 0, 0, .28, .16, 2.4, br, { seg: 5 }); blob(g, 0, 4, 0, 2.9, 2); }, g => { g.rod([0, -.4, 0], [.2, 1.7, .1], .34, .24, br, { seg: 8 }); for (const [x, y, z] of [[1.6, 3.6, .5], [-1.5, 3.7, .7], [.2, 4.1, -1.6], [.3, 4.6, .4]]) g.rod([.2, 1.6, .1], [x, y, z], .18, .06, br); blob(g, 0, 4.7, 0, 1.9, 1.35, '#fff', 2); blob(g, 1.7, 4, .5, 1.5, 1.1, '#fff', 2); blob(g, -1.6, 4.1, .8, 1.5, 1.1, '#fff', 2); blob(g, .1, 4.2, -1.7, 1.5, 1.1, '#fff', 2); blob(g, .5, 3.7, 1.7, 1.2, .9, '#fff', 2); });
    mk('daun', leafMat({ c: '#5b9c3a' }), g => { g.cyl(0, 0, 0, .3, .2, 2.6, br, { seg: 5 }); blob(g, 0, 4.7, 0, 2.7, 2.6); }, g => { g.rod([0, -.4, 0], [-.1, 2.8, 0], .36, .24, br, { seg: 8 }); g.rod([-.1, 2.4, 0], [1.2, 4, .3], .16, .07, br); g.rod([-.1, 2.6, 0], [-1.2, 4.1, -.4], .16, .07, br); blob(g, 0, 5.4, 0, 2, 1.8, '#fff', 2); blob(g, 1.4, 4.3, .4, 1.6, 1.3, '#fff', 2); blob(g, -1.4, 4.4, -.4, 1.6, 1.3, '#fff', 2); blob(g, .1, 4.1, -1.5, 1.4, 1.1, '#fff', 2); blob(g, -.2, 4, 1.4, 1.4, 1.1, '#fff', 2); });
    mk('sugi', leafMat({ c: '#2f6a42' }), g => { g.cyl(0, 0, 0, .25, .12, 2, br, { seg: 5 }); for (let i = 0; i < 3; i++) g.cyl(0, 1.2 + i * 2.2, 0, 2 - i * .5, 0.0001 + .01, 3.4, i % 2 ? '#e8f0e8' : '#fff', { seg: 7, mat: 6 }); }, g => { g.cyl(0, -.4, 0, .3, .12, 4, br, { seg: 7 }); for (let i = 0; i < 6; i++) { const r = 2.15 - i * .32, y = 1.3 + i * 1.18; const rows = [[], [], []]; for (let a = 0; a <= 14; a++) { const t = a / 14 * TAU, w = 1 + .16 * Math.sin(t * 7 + i); rows[2].push([Math.cos(-t) * r * w, y - .25 * w, Math.sin(-t) * r * w]); rows[1].push([Math.cos(-t) * r * .55, y + .55, Math.sin(-t) * r * .55]); rows[0].push([0, y + 1.7, 0]); } g.grid(rows, i % 2 ? '#d5e2d2' : '#fff', { mat: 6, ao: .5 }); } });
    mk('matsu', leafMat({ c: '#3d7a45' }), g => { g.rod([0, 0, 0], [.7, 3.6, 0], .24, .14, '#7a4a34', { seg: 5 }); blob(g, .7, 4, 0, 2.2, .7); blob(g, -.7, 3, .3, 1.4, .5); }, g => { g.rod([0, -.4, 0], [-.3, 1.5, .1], .32, .25, '#7a4a34', { seg: 8 }); g.rod([-.3, 1.5, .1], [.6, 3, 0], .25, .17, '#7a4a34', { seg: 8 }); g.rod([.6, 3, 0], [.4, 4.2, -.1], .17, .1, '#7a4a34'); g.rod([-.2, 1.7, .1], [-1.6, 2.7, .4], .13, .07, '#7a4a34'); g.rod([.5, 2.8, 0], [2, 3.3, -.5], .12, .06, '#7a4a34'); blob(g, .4, 4.5, -.1, 1.5, .55, '#fff', 2); blob(g, -1.6, 2.95, .4, 1.2, .42, '#fff', 2); blob(g, 2, 3.5, -.5, 1.15, .42, '#fff', 2); blob(g, .3, 3.6, 1.2, 1, .36, '#fff', 2); });
    mk('bambu', leafMat({ c: '#7fae3e', sway: '.0034' }), g => { for (let i = 0; i < 4; i++) g.cyl(Math.cos(i * 2) * .5, 0, Math.sin(i * 2) * .5, .06, .04, 6, '#86a84a', { seg: 4 }); blob(g, 0, 5.2, 0, 1.3, 1.7); }, g => { const r = rng(3); for (let i = 0; i < 8; i++) { const x = r.range(-.9, .9), z = r.range(-.9, .9), h = r.range(5.5, 8), dx = r.range(-.7, .7), dz = r.range(-.7, .7); g.rod([x, -.3, z], [x + dx * .3, h * .55, z + dz * .3], .07, .06, '#8aae48', { seg: 6 }); g.rod([x + dx * .3, h * .55, z + dz * .3], [x + dx, h, z + dz], .06, .03, '#93b84e', { seg: 5 }); for (let k = 1; k < 5; k++) g.cyl(x + dx * .3 * k / 5, h * .55 * k / 5, z + dz * .3 * k / 5, .085, .085, .05, '#cfd8a0', { seg: 6 }); blob(g, x + dx * .8, h * .85, z + dz * .8, .65, .8, '#fff', 1); } });
    mk('semak', leafMat({ c: '#5d9440' }), g => blob(g, 0, .45, 0, .9, .6), g => { blob(g, 0, .45, 0, .85, .6, '#fff', 2); blob(g, .6, .3, .3, .5, .4, '#fff', 2); blob(g, -.5, .3, -.3, .55, .4, '#fff', 2); });
    mk('batu', MAT.solid, g => g.ico(0, .15, 0, .9, .6, .8, '#8f8d86', { d: 0, mat: 2 }), g => { const geo = new THREE.IcosahedronGeometry(1, 2), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + .3 * noise(p.getX(i) * 1.7, p.getY(i) * 1.7 + p.getZ(i) * 2); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * .68, p.getZ(i) * k * .85); } geo.computeVertexNormals(); g.add(geo, '#94918a', g.m(0, .12, 0, .95, .95, .95), { mat: 5 }); });
    this.T = T; const r = rng(2024), add = (id, x, z, s, o = {}) => { const y = this.hAt(x, z); T[id].list.push({ x, y, z, s, ry: r() * TAU, v: .86 + r() * .28 }); if (id === 'batu' ? s > 1 : id !== 'semak') this.addCirc(x, z, id === 'batu' ? s * .8 : id === 'bambu' ? .9 * s : .36 * s, id === 'batu' ? s * .8 : 5); };
    const free = (x, z, m = 2) => { const k = Math.round((z - Z0) / STEP) * N + Math.round((x - X0) / STEP); return this.H[k] > this.waterY(x, z) + .7 && this.RD[k] > m && this.rdD[k] > 3 && this.pd[k] > 2 && !this.occupied(x, z, 2.2) && this.G[k] > .5; };
    // pohon sakura di sepanjang kali kampung dan jalan kuil
    for (const p of RIVERS[0].p) if (p[1] > -170 && p[1] < 100) for (const s of [-1, 1]) { const x = p[0] + s * (15 + r() * 3), z = p[1] + r.range(-2, 2); if (r() < .75 && free(x, z)) add('sakura', x, z, r.range(.95, 1.35)); }
    for (let i = 0; i < 26; i++) { const a = r() * TAU, d = r.range(22, 46), x = -450 + Math.cos(a) * d, z = -178 + Math.sin(a) * d; if (free(x, z)) add('sakura', x, z, r.range(1, 1.4)); }
    for (let i = 0; i < 40; i++) { const a = r() * TAU, x = LAKE.x + Math.cos(a) * (LAKE.a + r.range(12, 24)), z = LAKE.z + Math.sin(a) * (LAKE.b + r.range(12, 24)); if (free(x, z)) add(r() < .5 ? 'sakura' : 'matsu', x, z, r.range(.9, 1.3)); }
    let tries = 0, made = 0; while (made < 5600 && tries++ < 42000) {
      const x = r.range(-790, 790), z = r.range(-790, 435); if (!free(x, z)) continue; const h = this.hAt(x, z), f = fbm(x * .011 + 9, z * .011, 3); const vil = Math.hypot((x + 468) / 200, (z + 40) / 120) < 1; if (r() > smooth(-.35, .25, f) * (vil ? .16 : 1) + (h > 14 ? .55 : 0)) continue;
      const q = r(); let id = h > 20 ? (q < .72 ? 'sugi' : q < .86 ? 'matsu' : 'daun') : z > 370 ? 'matsu' : f > .22 && x < -100 && q < .4 ? 'bambu' : q < .55 ? 'daun' : q < .72 ? 'sugi' : q < .84 ? 'sakura' : 'matsu'; if (h > 95) continue; add(id, x, z, r.range(.8, 1.5) * (h > 20 ? 1.2 : 1)); made++;
    }
    for (let i = 0; i < 2600; i++) { const x = r.range(-790, 790), z = r.range(-790, 430); if (free(x, z, 1)) add('semak', x, z, r.range(.5, 1.2)); }
    for (let i = 0; i < 900; i++) { const x = r.range(-790, 790), z = r.range(-790, 430); const k = Math.round((z - Z0) / STEP) * N + Math.round((x - X0) / STEP); if (this.rdD[k] > 3 && this.pd[k] > 2 && !this.occupied(x, z, 2) && !(x > CITY.x0 - 6 && z > CITY.z0 - 6)) add('batu', x, z, r.range(.3, 1.6)); }
    for (const rv of RIVERS) for (const p of rv.p) if (r() < .8 && !(p[0] > -330 && p[0] < -255 && p[1] > -5 && p[1] < 35)) { const s = r() < .5 ? -1 : 1, x = p[0] + s * (rv.hw + r.range(-2, 1.5)), z = p[1] + r.range(-3, 3); if (z < 420) add('batu', x, z, r.range(.35, 1.05)); }
    for (const t of Object.values(T)) { const n = t.list.length; t.hm = new THREE.InstancedMesh(t.hi, t.mat, 420); t.lm = new THREE.InstancedMesh(t.lo, t.mat, Math.min(n, 2200)); for (const m of [t.hm, t.lm]) { m.frustumCulled = false; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count * 3).fill(1), 3); m.count = 0; this.scene.add(m); } t.hm.castShadow = true; t.hm.receiveShadow = true; }
    this.makeGrass();
  }
  makeGrass() {
    const g = new THREE.BufferGeometry(), p = [], c = [], n = [], r = rng(8); for (let b = 0; b < 7; b++) { const a = r() * TAU, h = .13 + r() * .2, w = .02 + r() * .012, x = r.range(-.2, .2), z = r.range(-.2, .2), dx = Math.cos(a), dz = Math.sin(a), lx = -dz * h * .35, lz = dx * h * .35; const P = [[x - dx * w, 0, z - dz * w], [x + dx * w, 0, z + dz * w], [x - dx * w * .7 + lx * .4, h * .6, z - dz * w * .7 + lz * .4], [x + dx * w * .7 + lx * .4, h * .6, z + dz * w * .7 + lz * .4], [x + lx, h, z + lz]]; for (const i of [0, 1, 2, 1, 3, 2, 2, 3, 4]) { p.push(...P[i]); n.push(0, 1, 0); const k = i < 2 ? .8 : i < 4 ? 1.02 : 1.3; c.push(k, k, k); } }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.onBeforeCompile = s => { Object.assign(s.uniforms, { uTime: U.time, uWind: U.wind, uP: U.player, uSnow: U.snow, uTint: U.tint }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime,uWind;uniform vec3 uP;varying float vH;').replace('#include <begin_vertex>', `#include <begin_vertex>
 vec3 o=vec3(instanceMatrix[3]);vH=position.y;float sw=sin(uTime*1.7+o.x*.35+o.z*.22)*.6+sin(uTime*3.7+o.x*1.7)*.25;transformed.xz+=vec2(sw,sw*.5)*position.y*position.y*1.1*uWind;vec2 d=o.xz-uP.xz;float l=length(d);transformed.xz+=normalize(d+1e-4)*smoothstep(.9,.0,l)*position.y*1.4;transformed.y*=1.-.6*smoothstep(.7,.0,l);`).replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal=normalMatrix*vec3(0.,1.,0.);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSnow;uniform vec3 uTint;varying float vH;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=uTint;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.92,.97),uSnow*smoothstep(-.12,.12,vH)*.94);').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); };
    this.grassN = 0; this.grass = new THREE.InstancedMesh(g, m, 16000); this.grass.frustumCulled = false; this.grass.receiveShadow = true; this.grass.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(16000 * 3).fill(1), 3); this.grass.count = 0; this.scene.add(this.grass);
    const f = new GB(); f.cyl(0, 0, 0, .008, .008, .3, '#5f9a44', { seg: 4 }); for (let i = 0; i < 5; i++) f.sph(Math.cos(i / 5 * TAU) * .055, .31, Math.sin(i / 5 * TAU) * .055, .045, .02, .045, '#ffffff', { seg: 5 }); f.sph(0, .32, 0, .03, .025, .03, '#ffc93a', { seg: 5 }); this.flow = new THREE.InstancedMesh(f.build(), new THREE.MeshLambertMaterial({ vertexColors: true }), 500); this.flow.frustumCulled = false; this.flow.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(1500).fill(1), 3); this.flow.count = 0; this.scene.add(this.flow);
  }
  refreshPlants(x, z, cam) {
    const M = this._m ||= new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(); const near = this.treeNear || 80, far = this.treeFar || 380;
    for (const t of Object.values(this.T)) { const small = t.id === 'semak' || t.id === 'batu', n1 = small ? near * .55 : near, f1 = small ? far * .4 : far; let a = 0, b = 0; for (const o of t.list) { const dx = o.x - x, dz = o.z - z, d = dx * dx + dz * dz; if (d > f1 * f1) continue; const hi = d < n1 * n1; if (hi ? a >= t.hm.instanceMatrix.count : b >= t.lm.instanceMatrix.count) continue; M.compose(v.set(o.x, o.y - .05, o.z), q.setFromEuler(e.set(0, o.ry, 0)), s.setScalar(o.s)); const m = hi ? t.hm : t.lm, i = hi ? a++ : b++; m.setMatrixAt(i, M); m.instanceColor.setXYZ(i, o.v, o.v, o.v); } t.hm.count = a; t.lm.count = b; t.hm.instanceMatrix.needsUpdate = t.lm.instanceMatrix.needsUpdate = t.hm.instanceColor.needsUpdate = t.lm.instanceColor.needsUpdate = true; }
  }
  refreshGrass(px, pz) {
    const max = this.grassN; if (!max) { this.grass.count = this.flow.count = 0; return; } const R = this.grassR || 34, cell = Math.sqrt(Math.PI * R * R / max), M = this._m ||= new THREE.Matrix4(); let n = 0, fn = 0; const i0 = Math.floor((px - R) / cell), i1 = Math.ceil((px + R) / cell), j0 = Math.floor((pz - R) / cell), j1 = Math.ceil((pz + R) / cell), C = this.C, fc = [[1, .55, .7], [1, 1, 1], [.75, .65, 1], [1, .85, .35]];
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const h1 = Math.abs(Math.sin(i * 127.1 + j * 311.7) * 43758.5453) % 1, h2 = Math.abs(Math.sin(i * 269.5 + j * 183.3) * 43758.5453) % 1, x = (i + h1) * cell, z = (j + h2) * cell, d = Math.hypot(x - px, z - pz); if (d > R) continue; const k = Math.round((z - Z0) / STEP) * N + Math.round((x - X0) / STEP); if (!this.gm[k] || this.occupied(x, z, .3)) continue; const s = (.75 + h1 * .8) * smooth(R, R * .7, d), y = this.hAt(x, z), a = h2 * 6.283, c = Math.cos(a) * s, sn = Math.sin(a) * s; M.set(c, 0, sn, x, 0, s, 0, y - .02, -sn, 0, c, z, 0, 0, 0, 1);
      if (h1 > .955 && fn < 500 && this.season !== 4) { for (const q of [0, 2, 5, 8, 10]) M.elements[q] *= .62; this.flow.setMatrixAt(fn, M); this.flow.instanceColor.setXYZ(fn, ...fc[(h2 * 97 | 0) % 4]); fn++; continue; } if (n >= 16000) break; this.grass.setMatrixAt(n, M); this.grass.instanceColor.setXYZ(n, C[k * 3] * 1.05, C[k * 3 + 1] * 1.05, C[k * 3 + 2]); n++; }
    this.grass.count = n; this.flow.count = fn; this.grass.instanceMatrix.needsUpdate = this.grass.instanceColor.needsUpdate = this.flow.instanceMatrix.needsUpdate = this.flow.instanceColor.needsUpdate = true;
  }

  // === musim ===
  setSeason(s) {
    this.season = s; const T = this.T, L = (id, c, b = 0) => { T[id].mat.userData.u.value.set(c); T[id].mat.userData.bare.value = b; };
    const tint = ['#f2ffdc', '#c4e6c0', '#fff0a0', '#ffd49a', '#d8e4ea'][s]; U.tint.value.set(tint); if (s === 1) U.tint.value.multiplyScalar(.95);
    L('sakura', ['#ff9fc0', '#5f9c44', '#7da83c', '#e0662e', '#c9b6b0'][s], [0, 0, 0, .12, .95][s]); L('daun', ['#7cba48', '#3f8a3a', '#8aa832', '#e08a24', '#b8a898'][s], [0, 0, 0, .1, .8][s]); L('sugi', ['#3a7c48', '#2c6a42', '#4a7a3a', '#3c6440', '#3a6450'][s]); L('matsu', ['#478a48', '#357540', '#5c8a3a', '#4a703c', '#3f6a4c'][s]); L('bambu', ['#93c24a', '#6faa3e', '#a8b444', '#a89c3c', '#86a45e'][s]); L('semak', ['#7ab54a', '#448a3a', '#98a83a', '#c8702c', '#8a9a80'][s]);
    const f = this.flake.material.uniforms; this.flake.visible = s !== 1 && s !== 2; if (s === 0) { f.c1.value.set('#ffc0d6'); f.c2.value.set('#fff0f5'); f.size.value = 1; f.v.value = 1.1; f.dens.value = .28; f.leaf.value = 1; } if (s === 3) { f.c1.value.set('#d8521e'); f.c2.value.set('#e8a62a'); f.size.value = 1.5; f.v.value = 1.4; f.dens.value = .16; f.leaf.value = 1; } if (s === 4) { f.c1.value.set('#ffffff'); f.c2.value.set('#eaf4ff'); f.size.value = .85; f.v.value = 1.9; f.dens.value = 1; f.leaf.value = 0; }
  }
  // jam 0..24, w: {rain, cloud, snow}
  updateSky(hour, w, dt, focus) {
    const inst = dt > 5, k = (a, b, r) => inst ? b : damp(a, b, r, dt); this.fx = focus.x; this.fz = focus.z;
    const S = this.sky, a = (hour - 6) / 12 * Math.PI, el = Math.sin(a), day = smooth(-.12, .16, el), gold = smooth(.42, .02, Math.abs(el - .06)) * smooth(-.2, .02, el);
    U.sunDir.value.set(Math.cos(a) * .86, el, .42 + .18 * Math.cos(a)).normalize(); S.moon.value.set(-Math.cos(a) * .7, Math.max(-el, .12) + .25, .5).normalize(); U.night.value = 1 - day;
    this.cl = k(this.cl ?? w.cloud, w.cloud, .3); this.rn = k(this.rn ?? w.rain, w.rain, .4); U.snow.value = k(U.snow.value, w.snow, .2); U.wet.value = k(U.wet.value, w.rain, .15); U.wind.value = k(U.wind.value, w.wind ?? 1, .3); const cl = this.cl, C = (h) => new THREE.Color(h);
    const zen = C('#0a1330').lerp(C('#2a74d0'), day).lerp(C('#4a5fa8'), gold * .55), hor = C('#1c2a4a').lerp(C('#bfe0f4'), day).lerp(C('#ffa45e'), gold * .8); const gz = C('#1a2130').lerp(C('#7d8a98'), day), gh = C('#222b3a').lerp(C('#b9c3cb'), day); const oc = smooth(.35, .95, cl) * .9; zen.lerp(gz, oc); hor.lerp(gh, oc);
    S.zen.value.copy(zen); S.hor.value.copy(hor); S.cloud.value = cl; S.cc.value.copy(C('#222c44').lerp(C('#ffffff'), day).lerp(C('#ffc09a'), gold * .6)).multiplyScalar(1 - oc * .28);
    const sc = C('#9db8ff').lerp(C('#fff0d6'), day).lerp(C('#ff9a4a'), gold * .75); S.sunC.value.copy(sc).multiplyScalar(day * (1 - oc * .85));
    const L = el > -.06 ? U.sunDir.value : S.moon.value; const inten = el > -.06 ? 3.1 * smooth(-.06, .25, el) * (1 - oc * .66) : .85 * (1 - oc * .5);
    this.sun.color.copy(sc); this.sun.intensity = inten; const sr = this.shR, tx = 2 * sr / 2048; const fx = Math.round(focus.x / tx / 8) * tx * 8, fz = Math.round(focus.z / tx / 8) * tx * 8; this.sun.target.position.set(fx, focus.y, fz); this.sun.position.set(fx, focus.y, fz).addScaledVector(L, 200);
    this.hemi.color.copy(C('#5a78b8').lerp(C('#cfe6ff'), day)); this.hemi.groundColor.copy(C('#26304a').lerp(C('#8a9468'), day).lerp(C('#dfe8f0'), U.snow.value * .4 * day)); this.hemi.intensity = lerp(1.45, 1.6, day) * (1 + oc * .2);
    const f = this.scene.fog; f.color.copy(hor).lerp(zen, .12); const vd = this.viewDist || 700, mist = 1 - .45 * oc - .25 * gold * (hour < 12 ? 1 : .2) - .15 * w.rain; f.near = vd * .12 * mist; f.far = vd * mist; this.fogR.value.set(f.near, f.far); this.litU.value = lerp(.16, 1, day) * (1 - oc * .3);
    this.rainU.value = this.rn; this.rain.visible = this.rn > .03; this.rain.material.uniforms.a.value = this.rn; this.seaAmp = this.ampU.value = .28 + .3 * this.rn + .1 * cl; this.iceU.value = U.snow.value;
    this.water.position.set(focus.x, 0, focus.z); this.day = day; this.gold = gold;
    // lampu jalan terdekat
    if (this.lamps.length) { this.lt = (this.lt || 0) - dt; if (this.lt <= 0) { this.lt = .5; this.ln = this.lamps.map(l => [l, (l[0] - focus.x) ** 2 + (l[2] - focus.z) ** 2]).sort((p, q) => p[1] - q[1]).slice(0, 4).map(v => v[0]); } this.pl.forEach((p, i) => { const l = this.ln[i]; if (l) p.position.set(l[0], l[1], l[2]); p.intensity = (this.noLamp ? 0 : 1) * 26 * (1 - day); }); }
  }
}
