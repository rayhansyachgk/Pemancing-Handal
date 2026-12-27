// Bentuk karakter kartun 3D: kepala, mata, rambut, tangan, baju, sepatu. Semua dipahat dari nol.
import * as THREE from 'three';
import { GB, clamp, lerp, smooth, TAU, noise, hashStr, rng } from './util.js';
import { TOPS, BOTTOMS, HATS, SHOES } from './data.js';
import { curve } from './sculpt.js';
import { pasang, palet, adaBagian } from './orang.js';
import { PERAN } from './orang-data.js';

export const B = { hip: 0, spine: 1, chest: 2, neck: 3, head: 4, uaL: 5, faL: 6, haL: 7, uaR: 8, faR: 9, haR: 10, thL: 11, shL: 12, ftL: 13, thR: 14, shR: 15, ftR: 16, eyes: 17, tail: 18, mouth: 19, brow: 20 };
// ukuran rangka dalam meter sebelum diskala
export const D = { HC: 1.158, SY: .885, UA: .165, FA: .155, PHI: .6, HX: .074, HY: .5, KY: .275, AY: .075, AX: .082, EY: 1.15, EZ: .105, EX: .069, ER: .061 };
export const shoulder = L => (L.g === 'f' ? .102 : .117) * Math.sqrt(L.w || 1);
const { HC, SY, UA, FA, PHI, HX, EY, EZ, EX, ER } = D, sP = Math.sin(PHI), cP = Math.cos(PHI);
const col = c => new THREE.Color(c), mixc = (a, b, t) => col(a).lerp(col(b), t), dark = (c, k) => col(c).multiplyScalar(k);
const cache = new Map(), memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
export const topOf = l => typeof l.top === 'object' ? l.top : { ...TOPS[l.top || 'kaos'], ...(l.topC ? { c: l.topC } : {}) };
export const botOf = l => typeof l.bottom === 'object' ? l.bottom : BOTTOMS[l.bottom || 'pendek'];

const patch = (rows, flip) => { const C = rows[0].length, p = [], ix = []; for (const r of rows) for (const v of r) p.push(v[0], v[1], v[2]); for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < C - 1; j++) { const a = i * C + j, b = a + 1, c = a + C; if (flip) ix.push(a, b, c, b, c + 1, c); else ix.push(a, c, b, b, c, c + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return { p, ix, n: Array.from(g.attributes.normal.array) }; };
// batang melengkung berujung lancip dengan arah "keluar" di tiap titik
function lock(g, pts, wid, thk, c, o = {}) {
  const cv = new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(q[0], q[1], q[2]))), n = o.n || 7, m = o.seg || 8, T = new THREE.Vector3(), S = new THREE.Vector3(), O = new THREE.Vector3(), rows = [], cen = o.cen || [0, 0, 0], cols = [], base = col(c), tint = 1 + (o.v || 0);
  for (let i = 0; i <= n; i++) { const t = i / n, q = cv.getPoint(t); cv.getTangent(t, T); O.set(q.x - cen[0], (q.y - cen[1]) * (o.flat ? 0 : 1), q.z - cen[2]).normalize(); if (o.out) O.set(...o.out); S.crossVectors(T, O).normalize(); O.crossVectors(S, T).normalize(); const w = o.prof ? o.prof(t) * wid : wid * (.62 + 1.5 * t * (1 - t)) * Math.pow(Math.max(0, 1 - t * t * t), .7) + .0006, h = o.prof ? o.prof(t) * thk : thk * (.7 + 1.1 * t * (1 - t)) * Math.pow(Math.max(0, 1 - t * t * t), .7) + .0004, r = []; for (let j = 0; j <= m; j++) { const a = j / m * TAU, x = Math.cos(a), y = Math.sin(a), ry = y > 0 ? Math.pow(y, 1.25) : y * .5; r.push([q.x + S.x * x * w + O.x * ry * h, q.y + S.y * x * w + O.y * ry * h, q.z + S.z * x * w + O.z * ry * h]); const k = (.62 + .5 * smooth(0, .55, t)) * (y > .1 ? 1.08 : .74) * tint; cols.push(base.clone().multiplyScalar(k)); } rows.push(r); }
  g.raw(patch(rows, o.flip), (x, y, z, i) => cols[i], { bone: o.bone ?? B.head, mat: o.mat ?? 7, w: o.w });
}
const tube = (g, pts, r, c, o = {}) => lock(g, pts, r, r, c, { prof: t => 1, seg: 5, mat: 0, n: 8, out: [0, 0, 1], ...o, v: (o.v || 0) + .1 });

// ---------- topi ----------
function hatGeo(g, L, hat, hi) {
  const k = hat.kind, c = hat.c || '#fff'; if (!k) return; const M = new THREE.Matrix4().makeRotationX(-.1).setPosition(0, HC + .035, -.004), seg = hi ? 40 : 26; g.bone = B.head; g.atM(M); const w = [B.head, 1], ring = (y, rx, rz, cc = c) => ({ y, rx, rz, c: cc, w });
  const dome = (a, h, cc = c) => { const r = [], n = 9; for (let i = 0; i <= n; i++) { const t = i / n * Math.PI / 2; r.push(ring(.03 + Math.cos(t) * h, Math.max(.001, Math.sin(t) ** .82) * a, Math.max(.001, Math.sin(t) ** .82) * (a + .006), cc)); } r.push(ring(.02, a + .001, a + .007, cc), ring(.021, a - .02, a - .014, dark(cc, .5).getStyle())); g.loft(r, seg, { mat: 3 }); };
  if (k === 'cap') { dome(.206, .165); const rows = [], n = 16; for (let q = 0; q < 2; q++) for (let i = 0; i <= 6; i++) { const t = q ? 1 - i / 6 : i / 6, r = []; for (let j = 0; j <= n; j++) { const a = lerp(-1.15, 1.15, j / n), rr = .2 + t * .125 * Math.pow(Math.cos(a * 1.18), .6); r.push([Math.sin(a) * rr * .98, .04 - t * t * .016 - Math.abs(Math.sin(a)) ** 2 * .03 - (q ? .009 : 0), Math.cos(a) * rr]); } rows.push(r); } g.raw(patch(rows), dark(c, .82), { bone: B.head, mat: 3 }); g.sph(0, .197, 0, .016, .011, .016, c, { mat: 3 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .52, P = []; for (let q = 0; q <= 5; q++) { const t = q / 5 * 1.5; P.push([Math.sin(a) * Math.sin(t) ** .82 * .2075, .03 + Math.cos(t) * .1665, Math.cos(a) * Math.sin(t) ** .82 * .213]); } tube(g, P, .0022, dark(c, .7), { bone: B.head, mat: 3, n: 6, seg: 5, out: undefined }); } g.sph(0, .1, .19, .036, .027, .01, '#ffffff', { rx: -.42, seg: 18, mat: 3 }); g.sph(.004, .102, .197, .016, .009, .006, c, { rx: -.42, seg: 12, mat: 3 }); g.poly([[-.01, .102, .204], [-.026, .111, .201], [-.026, .093, .204]], c, { mat: 3 }); }
  if (k === 'bucket') { dome(.204, .15); g.loft([ring(.055, .206, .212, dark(c, .85).getStyle()), ring(.03, .222, .228), ring(-.03, .258, .264), ring(-.036, .256, .262, dark(c, .8).getStyle()), ring(.02, .2, .206, dark(c, .6).getStyle())], seg, { mat: 3 }); g.loft([ring(.078, .208, .214, dark(c, .62).getStyle()), ring(.052, .212, .218, dark(c, .62).getStyle())], seg, { mat: 3 }); }
  if (k === 'caping') { const n = 14, r = []; for (let i = 0; i <= n; i++) { const t = i / n; r.push(ring(.255 - t * .245 - Math.sin(t * Math.PI) * .012, .002 + t * .4, .002 + t * .4, i % 2 ? c : dark(c, .84).getStyle())); } r.push(ring(.002, .398, .398, dark(c, .7).getStyle()), ring(.16, .13, .13, dark(c, .5).getStyle())); g.loft(r, seg + 6, { mat: 1 }); tube(g, [...Array(17)].map((_, i) => { const a = i / 16 * TAU; return [Math.sin(a) * .4, .006, Math.cos(a) * .4]; }), .007, dark(c, .72), { bone: B.head, n: 34, out: [0, 1, 0] }); for (const s of [1, -1]) tube(g, [[s * .19, .03, .03], [s * .176, -.1, .05], [s * .06, -.215, .1]], .0045, '#c8321e', { bone: B.head }); }
  if (k === 'band') { g.loft([ring(.062, .19, .196, dark(c, .9).getStyle()), ring(.052, .202, .208), ring(.03, .203, .209), ring(.02, .19, .196, dark(c, .9).getStyle())], seg, { mat: 3 }); g.sph(0, .041, .206, .016, .016, .006, '#d8301e', { mat: 3, seg: 14 }); g.sph(0, .04, -.21, .022, .018, .018, c, { mat: 3 }); for (const s of [1, -1]) lock(g, [[0, .04, -.21], [s * .05, .03, -.245], [s * .075, -.05, -.25]], .017, .007, c, { bone: B.head, mat: 3, prof: () => 1, out: [0, 0, -1] }); }
  if (k === 'beanie') { const r = [], n = 11; for (let i = 0; i <= n; i++) { const t = i / n * Math.PI / 2; r.push(ring(.03 + Math.cos(t) * .185, Math.max(.001, Math.sin(t) ** .8) * .212, Math.max(.001, Math.sin(t) ** .8) * .218)); } g.loft(r, seg, { mat: 5 }); g.loft([ring(.075, .214, .22), ring(.068, .228, .234), ring(.012, .23, .236), ring(.002, .216, .222), ring(.01, .19, .196, dark(c, .5).getStyle())], seg, { mat: 5 }); g.ico(0, .235, 0, .05, .048, .05, '#ffffff', { d: 3, mat: 5 }); }
  if (k === 'phones') { g.at(0, HC, 0); const P = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI; P.push([Math.cos(a) * .214, .0 + Math.sin(a) * .222, -.01]); } lock(g, P, 1, 1, c, { prof: t => .013 + .008 * Math.sin(Math.PI * t), n: hi ? 26 : 16, seg: 9, bone: B.head, mat: 11 }); for (const s of [1, -1]) { g.cyl(s * .2, -.02, -.008, .052, .056, .03, '#22242c', { rz: Math.PI / 2, c: 1, seg: 24, mat: 3 }); g.cyl(s * .225, -.02, -.008, .05, .056, .03, c, { rz: Math.PI / 2, c: 1, seg: 24, mat: 11 }); g.tor(s * .24, -.02, -.008, .034, .005, '#ff4f7a', { ry: Math.PI / 2, seg: 24, mat: 9 }); } }
  if (k === 'tudung') { g.at(0, HC, 0); const rows = [], d = dark(c, .62), n = 22; for (const [z, rx, ry, cy] of [[.09, .172, .19, .0], [.125, .186, .205, .004], [.13, .206, .226, .008], [.1, .222, .24, .012], [.03, .238, .252, .01], [-.06, .24, .25, 0], [-.15, .214, .226, -.012], [-.215, .15, .166, -.03], [-.25, .06, .07, -.05], [-.254, .001, .001, -.055]]) { const r = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU, y = Math.cos(a); r.push([Math.sin(a) * rx * (1 - .16 * Math.max(0, -y)), cy + y * ry * (y < 0 ? .98 : 1), z + (y > 0 ? y * .035 : y * -.02) * (z > .05 ? 1 : 0)]); } rows.push(r); } g.raw(patch(rows, 1), (x, y, z, i) => i < (n + 1) * 2 ? d : col(c), { bone: B.head, mat: 11 }); }
  if (k === 'captain') { g.loft([ring(.15, .001, .001, '#ffffff'), ring(.146, .14, .146, '#ffffff'), ring(.125, .232, .238, '#ffffff'), ring(.1, .238, .244, '#f4f6f8'), ring(.07, .204, .21, '#e4e8ec'), ring(.07, .206, .212, '#16305a'), ring(.02, .206, .212, '#16305a'), ring(.021, .186, .192, '#0a1830')], seg, { mat: 3 }); const rows = [], n = 14; for (let q = 0; q < 2; q++) for (let i = 0; i <= 4; i++) { const t = q ? 1 - i / 4 : i / 4, r = []; for (let j = 0; j <= n; j++) { const a = lerp(-1, 1, j / n), rr = .205 + t * .08 * Math.cos(a * 1.3); r.push([Math.sin(a) * rr, .028 - t * .032 - (q ? .007 : 0), Math.cos(a) * rr]); } rows.push(r); } g.raw(patch(rows), '#101218', { bone: B.head, mat: 11 }); g.sph(0, .075, .213, .024, .026, .01, '#e6b422', { mat: 11, seg: 14 }); tube(g, [...Array(9)].map((_, i) => { const a = lerp(-1.1, 1.1, i / 8); return [Math.sin(a) * .209, .03, Math.cos(a) * .215]; }), .006, '#e6b422', { bone: B.head, mat: 11 }); }
  g.at();
}

// ---------- badan ----------
const PM = curve([[.955, .054, .052], [.925, .084, .07], [.885, .117, .09], [.8, .126, .106], [.7, .125, .111], [.6, .131, .114], [.5, .139, .114], [.3, .139, .114]]), PF = curve([[.955, .05, .05], [.925, .076, .067], [.885, .102, .084], [.8, .112, .102], [.7, .105, .096], [.62, .113, .102], [.54, .132, .112], [.3, .136, .114]]);
const bodyW = y => y > .925 ? [B.chest, .6, B.neck, .4] : y > .76 ? [B.chest, 1] : y > .68 ? [B.chest, (y - .68) / .08, B.spine, 1 - (y - .68) / .08] : y > .58 ? [B.spine, (y - .58) / .1, B.hip, 1 - (y - .58) / .1] : [B.hip, 1];
const armT = (x, y, sw) => (Math.abs(x) - sw) * sP - (y - SY) * cP, armU = (x, y, sw) => (Math.abs(x) - sw) * cP + (y - SY) * sP;
const armW = (t, s) => { const u = s > 0 ? B.uaL : B.uaR; if (t < UA - .035) return [u, 1]; if (t < UA + .035) { const k = smooth(UA - .035, UA + .035, t); return [u, 1 - k, u + 1, k]; } const e = UA + FA; if (t < e - .02) return [u + 1, 1]; const k = smooth(e - .02, e + .025, t); return [u + 1, 1 - k, u + 2, k]; };
const legW = (x, y) => { const s = x > 0 ? B.thL : B.thR; if (y > .33) { const k = smooth(.57, .44, y) * (y > .42 ? smooth(-.01, .035, Math.abs(x)) : 1); return [B.hip, 1 - k, s, k]; } if (y > .22) { const k = smooth(.33, .22, y); return [s, 1 - k, s + 1, k]; } if (y > .1) return [s + 1, 1]; const k = smooth(.1, .06, y); return [s + 1, 1 - k, s + 2, k]; };
const len2 = (a, b) => Math.sqrt(a * a + b * b);
// semua bagian dipahat buat badan cowok ukuran 1, lalu dilebarin atau dirampingin di sini
const T = { badan: 0, kaki: 1, rok: 2, celemek: 3, kepala: 4, mata: 5, mulut: 6, alis: 7, ekor: 8, tangan: 9, sepatu: 10, leher: 11, rahang: 12 }, SW0 = .117;
const BUKA = ['jinbei', 'happi', 'vest', 'jacket', 'suit', 'labcoat', 'hoodie']; // kerahnya kebuka, dada kelihatan
const PANJANG = ['hoodie', 'puffer', 'jacket', 'suit', 'labcoat', 'jersey', 'overalltop'], PAD = { tee: .015, jinbei: .02, happi: .024, vest: .03, hoodie: .03, puffer: .032, jacket: .026, suit: .018, labcoat: .02, jersey: .018, overalltop: .014 };
export function charGeo(L, hi = true) {
  const g = new GB(true), f = L.g === 'f', W = L.w || 1, sq = Math.sqrt(W), sw = shoulder(L), top = topOf(L), bot = botOf(L), hat = L.hat === 'captain' ? { kind: 'captain' } : typeof L.hat === 'object' && L.hat || HATS[L.hat] || {}, K = top.kind;
  const shoe = L.shoes && !(L.shoes === 'sneaker' && typeof L.top === 'object') ? SHOES[L.shoes] : bot.kind === 'long' ? SHOES.sandal : { c: ['#d8412f', '#2b6cb0', '#3a3f4a', '#4f8a52', '#e8a23a', '#8a5a3a'][hashStr(JSON.stringify(L)) % 6] };
  const bk = K === 'overalltop' ? 'overall' : bot.kind, pad = PAD[K] ?? .015, pal = palet(L, top, bot, shoe), old = (L.age || 0) > .55, kep = L.kid ? 'k' : f ? 'f' : old ? 'o' : 'm';
  const kx = y => lerp(sq, f ? PF(y, 1) / PM(y, 1) * W : W, smooth(.46, .58, y)), kz = y => lerp(sq, f ? PF(y, 2) / PM(y, 2) * W : W, smooth(.46, .58, y));
  // seberapa ikut lengan: dari jarak ke badan dibanding jarak ke lengan
  const lengan = (x, y, z) => { const t = armT(x, y, SW0), u = armU(x, y, SW0), lg = pad + .015 * smooth(.86, .76, y), rx = PM(y, 1) + lg, rz = PM(y, 2) + lg, dT = (len2(x / rx, z / rz) - 1) * rz; return smooth(-.022, .022, dT - (len2(u, z) - .06)) * smooth(-.045, .05, t); };
  const ubah = (v, t, x, y, z) => {
    if (t === T.kepala || t >= T.mata && t <= T.ekor || t === T.rahang) { v[1] += HC; return; } const s = x < 0 ? -1 : 1; if (t === T.sepatu) { v[0] += s * D.AX * (sq - 1); return; } if (t === T.leher) { const q = smooth(.93, 1.03, y), e = BUKA.includes(K) ? .985 : .9; v[0] *= lerp(Math.min(1, kx(y)) * e, 1, q); v[2] *= lerp(Math.min(1, kz(y)) * e, 1, q); return; } // dada selalu di dalam baju
    const a = t === T.tangan ? 1 : t === T.badan ? lengan(x, y, z) : 0; v[0] = lerp(x * kx(y), x + s * (sw - SW0), a); v[2] = lerp(z * kz(y), z, a); if (bk === 'overall' && t === T.badan) { const k = 1 - .15 * smooth(.7, .64, y) - .2 * smooth(.62, .55, y); v[0] *= lerp(k, 1, a); v[2] *= lerp(k, 1, a); }
  };
  const ujung = (x, y, k) => { const l = smooth(-.03, .03, x); return [B.hip, 1 - k, B.thL, k * l, B.thR, k * (1 - l)]; };
  const bobot = (x, y, z, t, w) => {
    switch (t) {
      case T.kepala: { if (L.hair === 'panjang' && y < -.1) { const k = smooth(-.1, -.3, y) * .75; return [B.head, 1 - k, B.chest, k]; } return [B.head, 1]; }
      case T.mata: return [B.eyes, 1]; case T.mulut: return [B.mouth, 1]; case T.alis: return [B.brow, 1]; case T.ekor: return [B.tail, 1]; case T.rahang: return w > .01 ? [B.head, 1 - w, B.mouth, w] : [B.head, 1];
      case T.tangan: return armW(armT(x, y, SW0), x); case T.sepatu: return y < .06 ? [x > 0 ? B.ftL : B.ftR, 1] : legW(x, y); case T.leher: { const k = smooth(.98, 1.03, y); return y > .98 ? [B.neck, 1 - k * .6, B.head, k * .6] : [B.neck, smooth(.9, .97, y), B.chest, 1 - smooth(.9, .97, y)]; }
      case T.kaki: return y > .56 ? bodyW(y) : legW(x, y); case T.celemek: return y > .55 ? bodyW(y) : ujung(x, y, smooth(.52, .36, y) * .84);
      case T.rok: { const l = smooth(-.13, .13, x), k = clamp((.56 - y) / .2) * .85, q = bk === 'long' ? clamp((.33 - y) / .18) * .7 : 0, m = l > .5; return [B.hip, 1 - k, m ? B.thL : B.thR, k * Math.max(l, 1 - l) * (1 - q), m ? B.thR : B.thL, k * Math.min(l, 1 - l), m ? B.shL : B.shR, k * Math.max(l, 1 - l) * q]; }
    }
    const a = lengan(x, y, z), b = y < .5 && a < .5 ? ujung(x, y, smooth(.51, .36, y) * .8) : bodyW(y); if (a < .015) return b; const q = armW(armT(x, y, SW0), x); if (a > .985) return q; return [b[0], b[1] * (1 - a), q[0], q[1] * a, ...(b[2] !== undefined && b[3] > .02 ? [b[2], b[3] * (1 - a)] : q[2] !== undefined ? [q[2], q[3] * a] : [])];
  };
  const put = (n, u = ubah, c) => pasang(g, n, hi || n.startsWith('kepala_'), pal, u, bobot, c), kul = PERAN.indexOf('kulit'), stub = col(L.hc || '#3a2a20').lerp(col('#5a5048'), .4);
  put('kepala_' + kep, ubah, L.stub ? (c, x, y, z, r) => { if (r === kul) c.lerp(stub, .3 * smooth(-.068, -.11, y - Math.abs(x) * .22) * smooth(-.03, .06, z)); } : null);
  const st = L.hair || 'pendek', tutup = hat.kind && !['band', 'phones'].includes(hat.kind);
  if (adaBagian('rambut_' + st)) put('rambut_' + st, tutup ? (v, t, x, y, z) => { if (t !== T.ekor && y > .015) { const h = Math.max(0, y - .055), q = Math.hypot(x / .194, h / .146, (z + .004) / .199); if (q > .985) { const k = lerp(1, .985 / q, smooth(.015, .055, y)); v[0] = x * k; v[2] = z * k; if (h > 0) v[1] = .055 + h * k; } } v[1] += HC; } : ubah);
  if (L.beard) put('lain_janggut'); if (L.glasses) put('lain_kacamata'); hatGeo(g, L, hat, hi);
  put('lain_leher'); put('atasan_' + (adaBagian('atasan_' + K) ? K : 'tee')); if (!PANJANG.includes(K)) put('lain_lengan'); put('lain_tangan'); put('bawahan_' + bk); if (['short', 'skirt', 'long'].includes(bk)) put('lain_kaki'); if (L.apron) put('lain_celemek');
  put('sepatu_' + (L.shoes === 'geta' ? 'geta' : shoe.open ? 'sandal' : shoe.tall ? 'boots' : 'sneaker'));
  const geo = g.build(), aF = new Float32Array(geo.attributes.position.count); for (const i in g.muka) aF[i] = g.muka[i]; geo.setAttribute('aF', new THREE.BufferAttribute(aF, 1)); return bentuk(geo, L);
}
// ubah proporsi: kaki, badan, lengan, dan bahu dipanjangin sendiri-sendiri. aP0 nyimpen posisi asli buat motif kain
export const naik = (y, bd) => { const a = .1, h = D.HY, s = SY; return y < a ? y : y < h ? a + (y - a) * bd.leg : a + (h - a) * bd.leg + (Math.min(y, s) - h) * bd.tor + Math.max(0, y - s); };
function bentuk(g, L) {
  const P = g.attributes.position, bd = L.bd; if (!bd) { g.setAttribute('aP0', P); return g; } g.setAttribute('aP0', P.clone()); const S = g.attributes.skinIndex, W = g.attributes.skinWeight, sw = shoulder(L), up = naik(SY, bd) - SY, isA = new Set([B.uaL, B.faL, B.haL, B.uaR, B.faR, B.haR]), isH = new Set([B.head, B.eyes, B.tail, B.mouth, B.brow]);
  for (let i = 0; i < P.count; i++) {
    let a = 0, h = 0, n = 0; for (let k = 0; k < 4; k++) { const w = W.getComponent(i, k), b = S.getComponent(i, k); n += w; if (isA.has(b)) a += w; else if (isH.has(b)) h += w; } a /= n || 1; h /= n || 1; const x = P.getX(i), y = P.getY(i), s = x < 0 ? -1 : 1, t = Math.max(0, (Math.abs(x) - sw) * sP - (y - SY) * cP) * (bd.arm - 1), wide = 1 + (bd.sho - 1) * smooth(.6, .84, y) * smooth(1.0, .93, y), ty = lerp(naik(y, bd), y + up, h), tx = lerp(x * wide, x, h);
    P.setXYZ(i, lerp(tx, x + s * (t * sP + sw * (bd.sho - 1)), a), lerp(ty, y + up - t * cP, a), P.getZ(i) * lerp(1 + (bd.sho - 1) * .35 * smooth(.6, .84, y) * smooth(1, .93, y), 1, Math.max(a, h)));
  }
  g.computeBoundingSphere(); return g;
}
// versi ringan buat dilihat dari jauh: titik yang berdekatan digabung per bahan dan per tulang
export function farGeo(g, cell = .052) {
  const P = g.attributes.position, M = g.attributes.aMat, S = g.attributes.skinIndex, W = g.attributes.skinWeight, I = g.index, key = new Map(), map = new Int32Array(P.count), keep = [];
  for (let i = 0; i < P.count; i++) { let b = 0; for (let k = 1; k < 4; k++) if (W.getComponent(i, k) > W.getComponent(i, b)) b = k; const c = P.getY(i) > 1 ? cell * .8 : cell, k = Math.round(P.getX(i) / c) + ',' + Math.round(P.getY(i) / c) + ',' + Math.round(P.getZ(i) / c) + ',' + M.getX(i) + ',' + S.getComponent(i, b) + ',' + (g.attributes.normal.getZ(i) > 0 ? 1 : 0); let v = key.get(k); if (v === undefined) { v = keep.length; key.set(k, v); keep.push(i); } map[i] = v; }
  const ix = [], seen = new Set(); for (let i = 0; i < I.count; i += 3) { const a = map[I.getX(i)], b = map[I.getX(i + 1)], c = map[I.getX(i + 2)]; if (a === b || b === c || a === c) continue; const m = Math.min(a, b, c), q = m === a ? a + '_' + b + '_' + c : m === b ? b + '_' + c + '_' + a : c + '_' + a + '_' + b; if (seen.has(q)) continue; seen.add(q); ix.push(a, b, c); }
  const o = new THREE.BufferGeometry(); for (const n in g.attributes) { const A = g.attributes[n], z = A.itemSize, T = new A.array.constructor(keep.length * z); keep.forEach((v, i) => { for (let k = 0; k < z; k++) T[i * z + k] = A.array[v * z + k]; }); o.setAttribute(n, new THREE.BufferAttribute(T, z, A.normalized)); } o.setIndex(ix); o.boundingSphere = g.boundingSphere; return o;
}
