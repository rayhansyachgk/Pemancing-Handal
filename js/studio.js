// Etalase 3D kecil di jendela toko: joran, baju, kendaraan, perahu.
import * as THREE from 'three';
import { Rod, carMesh, boatMesh } from './models.js';
import { Char } from './char.js';
import { MAT } from './util.js';
import { $ } from './ui.js';

export class Studio {
  constructor() {
    const s = this.scene = new THREE.Scene(); s.background = new THREE.Color('#2a98a6'); s.fog = new THREE.Fog('#2a98a6', 60, 200); this.cam = new THREE.PerspectiveCamera(32, 1, .1, 200); s.add(new THREE.HemisphereLight('#e8f6ff', '#4a8a90', 1.7)); const l = new THREE.DirectionalLight('#fff2da', 3); l.position.set(3, 6, 5); s.add(l); const r = new THREE.DirectionalLight('#9fe8ff', 1.4); r.position.set(-4, 3, -5); s.add(r);
    this.disc = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.04, .08, 64), new THREE.MeshLambertMaterial({ color: '#f5faf8' })); this.disc.position.y = -.04; s.add(this.disc); this.ring = new THREE.Mesh(new THREE.RingGeometry(1.06, 1.16, 64), new THREE.MeshBasicMaterial({ color: '#ffc32e' })); this.ring.rotation.x = -Math.PI / 2; this.ring.position.y = -.05; s.add(this.ring); this.hold = new THREE.Group(); s.add(this.hold); this.a = .5;
  }
  clear() { this.hold.clear(); this.obj = null; this.upd = null; }
  put(o, r, h, dist, y, upd) { this.clear(); this.obj = o; this.hold.add(o); this.disc.scale.set(r, 1, r); this.ring.scale.setScalar(r); this.D = [dist, y, h]; this.upd = upd; }
  rod(id) { const R = new Rod(id); R.group.traverse(m => { if (m.isMesh) m.frustumCulled = false; }); const g = new THREE.Group(); R.group.rotation.set(.16, 0, .2); R.group.position.set(.12, .75, 0); g.add(R.group); this.put(g, .6, 1, 6.6, 1.45, (dt, t) => R.update(dt, .12 + Math.sin(t * 2) * .06)); }
  char(look) { if (this.ch && this.obj === this.ch.group) { this.ch.setLook(look); return; } const c = this.ch = new Char(look, true); this.put(c.group, .62, 1, 4.6, .92, dt => c.update(dt)); }
  car(id) { const c = carMesh(id), k = c.rad > 1.4 ? 2.5 : 1.3; this.put(c.group, k, 1, k * 4.4, .7); }
  boat(id) { const b = boatMesh(id), k = b.L * .56; b.group.position.y = .7; this.put(b.group, k, 1, k * 4.2, k * .22 + .4); }
  render(R, dt, t) { const e = $('#panel .pv'); if (!this.obj || !e) return; const r = e.getBoundingClientRect(); if (r.width < 20) return; const H = innerHeight; this.upd?.(dt, t); this.a += dt * .55; this.hold.rotation.y = this.a; const [d, y] = this.D, asp = r.width / r.height, k = asp < .8 ? .8 / asp * .9 + .1 : 1; this.cam.aspect = asp; this.cam.position.set(0, y + d * .24, d * k); this.cam.lookAt(0, y, 0); this.cam.updateProjectionMatrix(); const y0 = H - r.bottom; R.setViewport(r.left, y0, r.width, r.height); R.setScissor(r.left, y0, r.width, r.height); R.setScissorTest(true); const sh = R.shadowMap.enabled; R.render(this.scene, this.cam); R.setScissorTest(false); R.setViewport(0, 0, innerWidth, H); }
}
