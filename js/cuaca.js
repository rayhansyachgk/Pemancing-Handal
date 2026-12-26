// Badai: petir, guntur, dan kabar waktu cuacanya ganti.
import * as THREE from 'three';
import { G, weather } from './core.js';
import { Audio } from './audio.js';

const KABAR = { mendung: 'Langitnya mendung.', gerimis: 'Mulai gerimis. Ikan biasanya rajin makan.', hujan: 'Hujan turun.', terik: 'Panasnya terik.', salju: 'Salju turun lagi.', lebat: 'Saljunya makin lebat.', cerah: 'Langitnya cerah lagi.' };
export class Cuaca {
  constructor(scene, world) { this.w = world; this.t = 3; this.fl = 0; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(60 * 9), 3)); this.m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#f4f0ff', fog: false, side: THREE.DoubleSide, transparent: true, depthWrite: false })); this.m.visible = false; this.m.frustumCulled = false; scene.add(this.m); const e = this.el = document.createElement('div'); e.id = 'kilat'; document.body.append(e); }
  // garis petir bercabang yang selalu menghadap kamera
  petir(P, cam) {
    const a = Math.atan2(cam.x, cam.z) + (Math.random() - .5) * 1.5, d = 110 + Math.random() * 90, x = P.x + Math.sin(a) * d, z = P.z + Math.cos(a) * d, rx = Math.cos(a), rz = -Math.sin(a), A = this.m.geometry.attributes.position; let n = 0; const seg = (u0, y0, u1, y1, w) => { if (n >= 58) return; const q = [[u0 - w, y0], [u0 + w, y0], [u1 - w * .8, y1], [u0 + w, y0], [u1 + w * .8, y1], [u1 - w * .8, y1]]; q.forEach(([u, y], i) => A.setXYZ(n * 3 + i, x + rx * u, y, z + rz * u)); n += 2; };
    let u = 0, y = 95; while (y > 2) { const nu = u + (Math.random() - .5) * 13, ny = y - 5 - Math.random() * 6; seg(u, y, nu, ny, .55); if (Math.random() < .3) { let bu = nu, by = ny; const s = Math.sign(Math.random() - .5); for (let i = 0; i < 3; i++) { const cu = bu + s * (3 + Math.random() * 6), cy = by - 4 - Math.random() * 4; seg(bu, by, cu, cy, .25); bu = cu; by = cy; } } u = nu; y = ny; }
    this.m.geometry.setDrawRange(0, n * 3); A.needsUpdate = true; this.m.visible = true; this.fl = 1; const jeda = 250 + d * 6; setTimeout(() => { Audio.fx('guntur', 1.3 - d / 250); if (G.S && weather().badai) G.shake(.12); }, jeda);
  }
  reset() { this.id = null; this.m.visible = false; this.fl = 0; this.el.style.opacity = 0; }
  update(dt, P, cam) {
    const c = weather(), di = !!this.w.room; if (this.id !== c.id) { const l = this.id; this.id = c.id; if (l && !G.contest) { const b = l === 'badai' || l === 'beku'; if (c.badai) { G.ui.banner(c.n + ' datang', 'Nggak bisa mancing dulu. Cari tempat berteduh.'); Audio.fx('guntur'); if (G.fish.on) G.fish.reelIn(G.player, 'Kailnya ditarik dulu, anginnya kencang banget.'); } else G.ui.toast(b ? 'Badainya reda. Udah bisa mancing lagi.' : KABAR[c.id] || 'Cuacanya berubah.', b ? 'good' : ''); G.setMusic(); } }
    if (c.badai && c.id === 'badai' && (this.t -= dt) < 0) { this.t = 4 + Math.random() * 9; if (di) Audio.fx('guntur', .4); else this.petir(P, cam); }
    if (this.fl > 0) { this.fl -= dt * 2.6; const k = Math.max(0, this.fl) * (.55 + .45 * Math.sin(this.fl * 34)); this.m.material.opacity = k; this.el.style.opacity = (k * .3).toFixed(2); this.w.hemi.intensity = (this.w.hemi0 || 1) + k * 3; if (this.fl <= 0 || di) { this.m.visible = false; this.fl = 0; this.el.style.opacity = 0; this.w.hemi.intensity = this.w.hemi0 || 1; } }
  }
}
