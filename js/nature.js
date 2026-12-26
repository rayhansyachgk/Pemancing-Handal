// Tanaman dan batu gaya kartun: daun bergumpal tebal, batang gemuk, rumput lebar, bunga bulat.
import * as THREE from 'three';
import { GB, MAT, U, clamp, lerp, smooth, rng, noise, TAU } from './util.js';
import { sculpt, smin, ell, cap, len } from './sculpt.js';

// lembar daun bertumpuk yang bisa diulang ke segala arah
let tex;
export function leafTex() {
  if (tex) return tex;
  const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d'), r = rng(31); c.fillStyle = '#8c8c8c'; c.fillRect(0, 0, S, S);
  for (let i = 0; i < 300; i++) { const x = r() * S, y = r() * S, a = r() * TAU, l = 15 + r() * 10, v = Math.round(lerp(128, 208, i / 300) + r() * 26 - 13); for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { if (x + ox < -30 || x + ox > S + 30 || y + oy < -30 || y + oy > S + 30) continue; c.save(); c.translate(x + ox, y + oy); c.rotate(a); c.beginPath(); c.moveTo(-l, 0); c.quadraticCurveTo(-l * .1, -l * .78, l, 0); c.quadraticCurveTo(-l * .1, l * .78, -l, 0); c.shadowColor = 'rgba(0,0,0,.38)'; c.shadowBlur = 5; c.shadowOffsetY = 2; const g = c.createLinearGradient(-l, 0, l, 0); g.addColorStop(0, `rgb(${v - 40},${v - 40},${v - 40})`); g.addColorStop(1, `rgb(${v + 22},${v + 22},${v + 22})`); c.fillStyle = g; c.fill(); c.restore(); } }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return tex = t;
}
function leafMat(o = {}) {
  leafTex(); const u = { value: new THREE.Color(o.c || '#5a9a3a') }, bare = { value: 0 }, m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uLeaf: u, uBare: bare, uTime: U.time, uWind: U.wind, uSnow: U.snow, uNight: U.night, uTex: { value: tex } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aMat;varying float vM;varying vec3 vL;varying vec3 vNw;varying float vId;uniform float uTime,uWind;').replace('#include <begin_vertex>', `#include <begin_vertex>
 vM=aMat;vL=position;vNw=normal;vec3 o=vec3(instanceMatrix[3]);vId=fract(o.x*.137+o.z*.071);float hh=max(position.y,0.);float sw=sin(uTime*1.3+o.x*.2+o.z*.17)*.5+sin(uTime*2.9+position.x*1.3+o.z)*.22;transformed.xz+=vec2(sw,sw*.6)*uWind*hh*hh*${o.sway || '.0016'};`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vM,vId;varying vec3 vL,vNw;uniform vec3 uLeaf;uniform float uBare,uSnow,uNight;uniform sampler2D uTex;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
 float lf=.7;if(vM>5.5){vec3 w=pow(abs(vNw),vec3(4.));w/=w.x+w.y+w.z;vec3 q=vL*${o.k || '.62'};lf=texture2D(uTex,q.zy).r*w.x+texture2D(uTex,q.xz).r*w.y+texture2D(uTex,q.xy).r*w.z;
  if(uBare>.01&&lf<.36+uBare*.42)discard;
  float up=smoothstep(-.35,.85,vNw.y);vec3 col=uLeaf*(.9+.2*vId);col=mix(col*vec3(.66,.78,.86),col*vec3(1.16,1.1,.86),up);col*=.42+.86*lf;diffuseColor.rgb*=col;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.9,.94,1.),uSnow*smoothstep(-.35,.15,vNw.y+(lf-.6)*.8));}
 else diffuseColor.rgb*=.86+.2*sin(vL.y*7.+sin(vL.x*22.+vL.z*17.)*1.6);`)
      .replace('#include <opaque_fragment>', `if(vM>5.5){float rm=pow(1.-abs(dot(normalize(vViewPosition),normalize(vNormal))),2.5);outgoingLight+=diffuseColor.rgb*rm*.5*(1.-.75*uNight)*step(.55,lf);}\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'daun' + (o.sway || '') + (o.k || ''); m.userData = { u, bare }; return m;
}

// gumpalan daun: bola besar lumer jadi satu, permukaannya berbonggol kecil
const puffs = (L, bump) => {
  const E = []; const r = rng(L.length * 7 + 5); for (const [x, y, z, a, b] of L) { E.push([x, y, z, a * (bump ? .93 : 1), (b || a) * (bump ? .93 : 1), 0]); if (bump) { const n = Math.round(13 * a); for (let i = 0; i < n; i++) { const v = 1 - 2 * (i + .5) / n, t = i * 2.4 + r() * .5, q = Math.sqrt(1 - v * v), k = .2 + r() * .1; E.push([x + Math.cos(t) * q * a * .82, y + v * (b || a) * .82, z + Math.sin(t) * q * a * .82, k * (a * .5 + .5) * 1.35, k * (a * .5 + .5) * 1.2, 1]); } } }
  return (x, y, z) => { let d = 9; for (const e of E) { const q = len((x - e[0]) / e[3], (y - e[1]) / e[4], (z - e[2]) / e[3]); const v = (q - 1) * Math.min(e[3], e[4]); d = e[5] ? smin(d, v, .16) : smin(d, v, .4); } return d; };
};
const boxOf = (L, m = .35) => { const b = [9, 9, 9, -9, -9, -9]; for (const [x, y, z, a, h = a] of L) { b[0] = Math.min(b[0], x - a - m); b[1] = Math.min(b[1], y - h - m); b[2] = Math.min(b[2], z - a - m); b[3] = Math.max(b[3], x + a + m); b[4] = Math.max(b[4], y + h + m); b[5] = Math.max(b[5], z + a + m); } return b; };
const crown = (g, L, h, bump) => { const b = boxOf(L), m = sculpt(puffs(L, bump), b, h, { e: .02, mv: h * .5, aoR: .16 }), lo = b[1] + .35, hi = b[4] - .35, c = new THREE.Color(); g.raw(m, (x, y) => c.setScalar(lerp(.72, 1.1, smooth(lo, hi, y))), { mat: 6, ao: bump ? .85 : .5 }); };
// batang gemuk dengan akar melebar
const trunk = (g, parts, col, h = .1) => { const f = (x, y, z) => { let d = 9; for (const [A, B, a, b] of parts) d = smin(d, cap(x, y, z, A, B, a, b), .22); const t = Math.atan2(z, x), r = len(x - parts[0][0][0], z - parts[0][0][2]); return y < .8 ? d - .2 * Math.pow(clamp((.8 - y) / 1.1), 2) * (1 + .6 * Math.cos(t * 5)) * clamp(1.2 - r) : d; }; const b = [9, -.35, 9, -9, -9, -9]; for (const [A, B, a] of parts) for (const P of [A, B]) { b[0] = Math.min(b[0], P[0] - a - .3); b[2] = Math.min(b[2], P[2] - a - .3); b[3] = Math.max(b[3], P[0] + a + .3); b[4] = Math.max(b[4], P[1] + a + .1); b[5] = Math.max(b[5], P[2] + a + .3); } g.raw(sculpt(f, b, h, { e: .01, mv: h * .5, aoR: .12 }), col, { mat: 1.2 }); };

export function makeTrees() {
  const T = {}, br = '#8a5c3c', mk = (id, mat, far, near) => { const hi = new GB(), lo = new GB(); near(hi); far(lo); T[id] = { id, mat, hi: hi.build(), lo: lo.build(), list: [] }; };
  const tree = (id, c, L, parts, col = br, o = {}) => mk(id, leafMat({ c, ...o }), g => { for (const [A, B, a, b] of parts.slice(0, 2)) g.rod(A, B, a * 1.15, b, col, { seg: 6 }); crown(g, L, o.lh || .74); }, g => { trunk(g, parts, col, .13); crown(g, L, o.h || .3, 1); });
  tree('sakura', '#ffb7cf', [[0, 4.75, 0, 1.75, 1.35], [1.65, 4, .5, 1.4, 1.1], [-1.6, 4.1, .8, 1.4, 1.1], [.1, 4.2, -1.65, 1.4, 1.1], [.5, 3.75, 1.7, 1.15, .92]], [[[0, -.4, 0], [.2, 1.7, .1], .38, .27], [[.2, 1.6, .1], [.2, 4.2, 0], .24, .12], [[.2, 1.6, .1], [1.5, 3.6, .5], .2, .1], [[.2, 1.6, .1], [-1.4, 3.7, .7], .2, .1]], '#7a5140');
  tree('daun', '#5b9c3a', [[0, 5.3, 0, 1.85, 1.7], [1.4, 4.25, .4, 1.45, 1.25], [-1.4, 4.35, -.4, 1.45, 1.25], [.1, 4.1, -1.45, 1.3, 1.1], [-.2, 4, 1.4, 1.3, 1.1]], [[[0, -.4, 0], [-.05, 2.6, 0], .42, .3], [[-.05, 2.4, 0], [0, 4.2, 0], .28, .16], [[-.05, 2.2, 0], [1.2, 3.8, .3], .18, .1], [[-.05, 2.4, 0], [-1.2, 3.9, -.3], .18, .1]]);
  tree('matsu', '#3d7a45', [[.4, 4.55, -.1, 1.5, .62], [-1.6, 3.05, .4, 1.15, .5], [2, 3.6, -.5, 1.1, .5], [.3, 3.55, 1.2, .95, .44]], [[[0, -.4, 0], [-.3, 1.5, .1], .4, .3], [[-.3, 1.5, .1], [.6, 3, 0], .29, .22], [[.6, 3, 0], [.4, 4.3, -.1], .22, .14], [[-.2, 1.7, .1], [-1.6, 2.8, .4], .17, .1], [[.5, 2.8, 0], [2, 3.4, -.5], .16, .09]], '#8a5440', { h: .23, lh: .5, k: '.8' });
  tree('semak', '#5d9440', [[0, .42, 0, .78, .62], [.6, .3, .3, .5, .42], [-.52, .3, -.3, .54, .42]], [[[0, -.1, 0], [0, .3, 0], .1, .08]], br, { h: .16, lh: .4, k: '.95' });
  // sugi: rok daun bertumpuk
  const tier = (g, n, seg, step) => { const c = new THREE.Color(); for (let i = 0; i < n; i++) { const k = i / n, r = lerp(2.15, .72, k), y = 1.5 + i * step, H = step * 1.75, rows = []; for (const [q, v] of [[.01, H], [.2, H * .8], [.52, H * .42], [.85, H * .1], [1, -.12], [.96, -.3], [.7, -.22], [.2, .05]]) { const row = []; for (let a = 0; a <= seg; a++) { const t = -a / seg * TAU, s = seg > 10 ? Math.abs(Math.sin(t * 4.5 + i * 1.3)) : .6, w = 1 + (.17 * s - .1) * smooth(.3, 1, q); row.push([Math.cos(t) * r * q * w, y + v * (r / 2.15 * .5 + .5) - .16 * s * smooth(.5, 1, q), Math.sin(t) * r * q * w]); } rows.push(row); } g.grid(rows, c.setScalar(.92 + .1 * (i % 2)).clone(), { mat: 6, ao: .42 }); } };
  mk('sugi', leafMat({ c: '#2f6a42' }), g => { g.cyl(0, -.3, 0, .34, .24, 2.4, br, { seg: 6 }); tier(g, 4, 8, 1.75); }, g => { trunk(g, [[[0, -.4, 0], [0, 2.4, 0], .38, .26]], br, .13); tier(g, 6, 36, 1.18); });
  mk('bambu', leafMat({ c: '#7fae3e', sway: '.0034', k: '1.1' }), g => { for (let i = 0; i < 4; i++) g.cyl(Math.cos(i * 2) * .5, 0, Math.sin(i * 2) * .5, .09, .06, 5.4, '#8fb84c', { seg: 5 }); crown(g, [[0, 5.3, 0, 1.25, 1.5]], .7); }, g => { const r = rng(3), L = []; for (let i = 0; i < 7; i++) { const x = r.range(-.95, .95), z = r.range(-.95, .95), h = r.range(5.2, 7.6), dx = r.range(-.6, .6), dz = r.range(-.6, .6); g.rod([x, -.3, z], [x + dx * .3, h * .55, z + dz * .3], .12, .105, '#93bd4e', { seg: 9 }); g.rod([x + dx * .3, h * .55, z + dz * .3], [x + dx, h, z + dz], .105, .06, '#9cc655', { seg: 8 }); for (let k = 1; k < 5; k++) g.tor(x + dx * .3 * k / 5, h * .55 * k / 5, z + dz * .3 * k / 5, .115, .022, '#d8e2a4', { rx: Math.PI / 2, seg: 9 }); L.push([x + dx * .8, h * .86, z + dz * .8, .62, .78]); } crown(g, L, .22, 1); });
  // batu bulat gemuk
  const rock = (h) => sculpt((x, y, z) => { let d = ell(x, y - .1, z, .92, .6, .76); d = smin(d, ell(x - .42, y + .02, z - .3, .5, .42, .46), .2); d = smin(d, ell(x + .5, y + .05, z + .22, .42, .34, .44), .2); d = Math.max(d, -(-x * .3 + y * .92 + z * .2 - .56) * -1); return d + .05 * noise(x * 2.4 + 3, y * 2.4 + z * 2.1); }, [-1.2, -.7, -1.1, 1.2, .95, 1.1], h, { e: .02, mv: h * .5, aoR: .1 });
  mk('batu', MAT.solid, g => g.raw(rock(.42), '#a3a09a', { mat: 5 }), g => g.raw(rock(.13), '#a3a09a', { mat: 5 }));
  return T;
}
export function grassGeo() {
  const g = new THREE.BufferGeometry(), p = [], c = [], n = [], r = rng(8);
  for (let b = 0; b < 6; b++) { const a = r() * TAU, h = .13 + r() * .15, w = .03 + r() * .014, x = r.range(-.17, .17), z = r.range(-.17, .17), dx = Math.cos(a), dz = Math.sin(a), lx = -dz * h * .45, lz = dx * h * .45; const at = (t, k, s) => [x + s * dx * w * k + lx * t * t, h * t, z + s * dz * w * k + lz * t * t], P = [at(0, .8, -1), at(0, .8, 1), at(.55, 1, -1), at(.55, 1, 1), at(.86, .62, -1), at(.86, .62, 1), at(1, 0, 1)], K = [.8, .8, 1.02, 1.02, 1.2, 1.2, 1.32]; for (const i of [0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6]) { p.push(...P[i]); n.push(0, 1, 0); c.push(K[i], K[i], K[i]); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g;
}
export function flowerGeo() {
  const f = new GB(); f.rod([0, 0, 0], [.02, .16, 0], .014, .012, '#5fa344', { seg: 5 }); f.rod([.02, .16, 0], [0, .3, 0], .012, .012, '#6fb34c', { seg: 5 }); for (const s of [1, -1]) f.sph(s * .06, .1, 0, .06, .012, .028, '#6fb34c', { seg: 6, rz: s * .5 });
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; f.sph(Math.cos(a) * .062, .325, Math.sin(a) * .062, .056, .024, .048, '#ffffff', { seg: 8, ry: -a, rz: .28 }); } f.sph(0, .335, 0, .042, .034, .042, '#ffc93a', { seg: 8 }); return f;
}
