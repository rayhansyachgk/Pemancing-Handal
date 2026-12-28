// Hujan yang berhenti di atap, plus payung dan jas hujan buat semua orang.
import * as THREE from 'three';
import { GB, MAT, clamp, damp, TAU, hashStr } from './util.js';
import { Char, B } from './char.js';
import { X0, Z0 } from './world.js';

const W = 3200, T = 128; // peta atap: tiap setengah meter, isinya tinggi atap di atas tanah per 10 cm
export const uAtap = { t: { value: null }, o: { value: new THREE.Vector2(1e6, 1e6) } };
// potongan shader: apakah titik ini ketutup atap
export const ATAP_GLSL = `uniform highp sampler2D uAt;uniform vec2 uAo;bool teduh(vec3 p){vec2 q=(p.xz-uAo)*2.;if(q.x<0.||q.y<0.||q.x>${T - 1}.||q.y>${T - 1}.)return false;return texelFetch(uAt,ivec2(q+.5),0).r>p.y;}`;

const JAS = ['#ffc21a', '#e8483a', '#2f8fd0', '#3fa860', '#ff8ab0', '#7a6ad8', '#ff8a2a'], PAYUNG = ['#e0391f', '#2f6fb8', '#ffb52e', '#2f9e7a', '#ff8ab0', '#5a4a8a'];
const BENING = new THREE.MeshPhongMaterial({ color: '#dff2ff', transparent: true, opacity: .34, side: THREE.DoubleSide, shininess: 90, depthWrite: false });
export const berjas = (L, id) => { const c = JAS[id % JAS.length], d = '#' + new THREE.Color(c).multiplyScalar(.72).getHexString(); return { ...L, apron: 0, top: { kind: 'hoodie', c, c2: d }, hat: { kind: 'tudung', c }, shoes: 'boots' }; };

let geo = null;
function bentuk() {
  const kain = c => { const g = new GB(), n = 8, m = 5, R = .66, H = .3, at = (i, j) => { const a = i / n * TAU / 2, t = j / m, l = 1 - .05 * Math.abs(Math.sin(a * n)) * t * t; return [Math.sin(a) * Math.sin(t * 1.35) / Math.sin(1.35) * R * l, H * (Math.cos(t * 1.35) - Math.cos(1.35)) / (1 - Math.cos(1.35)) + (i % 2 ? .022 * t : 0), Math.cos(a) * Math.sin(t * 1.35) / Math.sin(1.35) * R * l]; };
    for (const s of [0, 1]) { const rows = []; for (let j = 0; j <= m; j++) { const r = []; for (let i = 0; i <= n * 2; i++) { const p = at(s ? i : n * 2 - i, j); p[1] -= s * .006; r.push(p); } rows.push(r); } g.grid(rows, c && s ? new THREE.Color(c).multiplyScalar(.8) : c || '#fff', { mat: 3 }); } return g; };
  const rangka = new GB(); rangka.rod([0, -.98, 0], [0, .3, 0], .011, .009, '#e6e9ec', { seg: 7 }); rangka.sph(0, .33, 0, .014, .03, .014, '#8a4f30', { seg: 7 }); rangka.rod([0, -1.1, 0], [0, -.93, 0], .02, .018, '#8a4f30', { seg: 8, mat: 1 }); rangka.tor(0, -1.1, .045, .045, .017, '#8a4f30', { arc: Math.PI, rz: Math.PI, ry: Math.PI / 2, seg: 10 }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; rangka.rod([0, .02, 0], [Math.sin(a) * .34, .2, Math.cos(a) * .34], .004, .004, '#c9d0d6', { seg: 4 }); }
  return { kain: PAYUNG.map(c => kain(c).build()), bening: kain(null).build(), rangka: rangka.build() };
}
function buatPayung(id) {
  geo ||= bentuk(); const o = new THREE.Group(), k = id % 8, r = new THREE.Mesh(geo.rangka, MAT.item), c = k > 5 ? new THREE.Mesh(geo.bening, BENING) : new THREE.Mesh(geo.kain[k], MAT.item); c.castShadow = true; if (k > 5) c.renderOrder = 7; o.add(r, c); return o;
}
const BISA = { idle: 1, walk: 1, talk: 1, jump: 1, sad: 1 }, RIAS = { wave: 1, cheer: 1, bow: 1, kaget: 1, oleng: 1, marah: 1, tawa: 1, silang: 1 }, _p = new THREE.Vector3(), _q = new THREE.Quaternion();

export class Hujan {
  constructor(world) { this.w = world; this.basah = 0; this.jatah = 0; this.o = [1e6, 1e6]; this.data = new Float32Array(T * T); const t = this.tex = new THREE.DataTexture(this.data, T, T, THREE.RedFormat, THREE.FloatType); t.needsUpdate = true; uAtap.t.value = t; uAtap.o.value.set(1e6, 1e6); Char.hujan = this; this.no = 0; }
  // dibaca sekali waktu loading: tiap segitiga yang menghadap ke atas dan ada di atas kepala dianggap atap
  ukur(L) {
    const A = this.A = new Uint8Array(W * W), w = this.w, v = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (const m of L) { m.updateWorldMatrix(true, false); const g = m.geometry, p = g.attributes.position.array, A0 = g.attributes.normal, N = A0.array, s = A0.itemSize, b = A0.normalized ? 32 : .25, ix = g.index.array, e = m.matrixWorld.elements;
      for (let t = 0; t < ix.length; t += 3) { if (N[ix[t] * s + 1] < b && N[ix[t + 1] * s + 1] < b) continue; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let k = 0; k < 3; k++) { const i = ix[t + k] * 3, x = v[k * 3] = p[i] + e[12]; v[k * 3 + 1] = p[i + 1] + e[13]; const z = v[k * 3 + 2] = p[i + 2] + e[14]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
        if ((x1 - x0) * (z1 - z0) < .04) continue; const ux = v[3] - v[0], uz = v[5] - v[2], wx = v[6] - v[0], wz = v[8] - v[2], D = ux * wz - uz * wx; if (Math.abs(D) < .03) continue; const gy = w.hAt((x0 + x1) / 2, (z0 + z1) / 2); if (Math.max(v[1], v[4], v[7]) < gy + 1.9) continue;
        for (let i = Math.max(0, Math.ceil((x0 - X0) * 2 - .5)), iE = Math.min(W - 1, (x1 - X0) * 2 + .5); i <= iE; i++) for (let j = Math.max(0, Math.ceil((z0 - Z0) * 2 - .5)), jE = Math.min(W - 1, (z1 - Z0) * 2 + .5); j <= jE; j++) { const X = clamp(i / 2 + X0, x0, x1) - v[0], Z = clamp(j / 2 + Z0, z0, z1) - v[2], s = (X * wz - Z * wx) / D, q = (ux * Z - uz * X) / D; if (s < -.02 || q < -.02 || s + q > 1.02) continue; const h = Math.min(255, Math.round((v[1] + s * (v[4] - v[1]) + q * (v[7] - v[1]) - w.hAt(i / 2 + X0, j / 2 + Z0)) * 10)); if (h >= 19 && h > A[j * W + i]) A[j * W + i] = h; } }
    }
  }
  atap(x, z) { if (!this.A) return 0; const i = Math.round((x - X0) * 2), j = Math.round((z - Z0) * 2); return i < 0 || j < 0 || i >= W || j >= W ? 0 : this.A[j * W + i] / 10; }
  update(cam, room) {
    this.basah = !room && this.w.rn > .12; this.jatah = 1; if (room || !this.A) return; const x = Math.round((cam.x - T / 4) / 4) * 4, z = Math.round((cam.z - T / 4) / 4) * 4; if (Math.abs(x - this.o[0]) < 5 && Math.abs(z - this.o[1]) < 5) return; this.o = [x, z];
    const i0 = Math.round((x - X0) * 2), j0 = Math.round((z - Z0) * 2), d = this.data; for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) { const a = i + i0, b = j + j0, h = a < 0 || b < 0 || a >= W || b >= W ? 0 : this.A[b * W + a]; d[j * T + i] = h ? h / 10 + this.w.hAt(x + i / 2, z + j / 2) : -1e4; } uAtap.o.value.set(x, z); this.tex.needsUpdate = true;
  }
  // dipanggil tiap Char.update: pilih payung atau jas, lalu pasang atau simpan
  pilih(c, dt) {
    if (c.hi && !c.aku) return; const id = c.noH ??= this.no++ * 5 + 3; if ((c.jh = (c.jh || 0) - dt) < 0) {
      c.jh = .35 + (id % 5) * .05; let mau = ''; if (this.basah && c.group.visible) { c.group.getWorldPosition(_p); if (_p.distanceToSquared(Char.eye) < 3000 && !(c.beratap || this.atap(_p.x, _p.z))) mau = !c.bawa && BISA[c.anim] && (c.aku || id % 9 < 5 || c.pk === 'payung') ? 'payung' : RIAS[c.anim] ? c.pk || 'jas' : 'jas'; else if (c.pk === 'jas' && c.aku && _p.distanceToSquared(Char.eye) < 3000) mau = 'jas'; }
      if (mau !== (c.pk || '')) { const jas = mau === 'jas'; if (jas !== !!c.jas) { if (this.jatah < 1) { c.jh = 0; return; } this.jatah--; c.jas = jas ? c.aku ? 7 : id + 1 : 0; c.setLook(c.asli); } if (mau === 'payung') { c.pay ||= buatPayung(id); c.group.add(c.pay); } else c.pay?.removeFromParent(); c.pk = mau; c.pw = 0; }
    }
  }
  // gagang di tangan kanan, kainnya di atas kepala
  pegang(c, dt) { const o = c.pay, s = c.scale || 1; c.pw = damp(c.pw || 0, 1, 7, dt); const h = c.bones[B.haR]; c.group.updateWorldMatrix(true, false); h.updateWorldMatrix(true, false); h.getWorldPosition(_p); c.group.worldToLocal(_p); o.position.set(_p.x + .012, _p.y + 1.0 * s, _p.z + .012); const k = .1; o.rotation.set(-.07, 0, -k); o.position.x += Math.sin(k) * 1.0 * s; o.position.z -= .07 * s; o.scale.set(s * c.pw, s * (.6 + .4 * c.pw), s * c.pw); }
}
