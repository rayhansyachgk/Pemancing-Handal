// Main bareng: sambungan ke server dunia, pemain lain yang kelihatan di game, obrolan, dan lomba bareng.
import * as THREE from 'three';
import { FI, CARS, BOATS, VENUES, CTYPE } from './data.js';
import { clamp, lerp, damp, angDiff, dist2, esc, kg, rng, hashStr, TAU, U } from './util.js';
import { MAKS, KIRIM_MS, LAMA_LOMBA, EKSPRESI, GERAK_ID, MODE, BITA, TEMPAT_LOMBA, jamDunia, tulisGerak, bacaGerak, lookBersih, kodeBersih, teks } from './protokol.js';
import { Char } from './char.js';
import { Angler } from './fishing.js';
import { carMesh, boatMesh, tempatMancing } from './models.js';
import { tumbuh } from './umur.js';
import { topOf } from './body.js';
import { G, Save, season, maxEn, money, xp } from './core.js';
import { Audio } from './audio.js';
import { PINTU } from './alamat.js';
import { $, $$, ic } from './ui.js';

const TUNDA = 330, JAUH = 140, v1 = new THREE.Vector3(), PANCING = { aim: 1, fly: 2, wait: 3, bite: 3, fight: 4, land: 5, show: 5 };
const btn = (a, t, c = '', dis = 0) => `<button class="btn ${c}" data-do="${a}" ${dis ? 'disabled' : ''}>${t}</button>`;
const lepasDari = o => o.parent?.remove(o);

// === satu pemain lain ===
class Kawan {
  constructor(D, p) { this.D = D; this.id = p.id; this.pos = new THREE.Vector3(); this.s = []; this.d = 1e9; this.now = null; this.profil(p); }
  profil(p) { const look = JSON.stringify([p.look, p.lv]), ganti = this.look && (look !== this.look || p.mobil !== this.p.mobil || p.perahu !== this.p.perahu || p.joran !== this.p.joran); this.p = { nama: String(p.nama).slice(0, 14), look: lookBersih(p.look), lv: clamp(p.lv | 0, 1, 50), mobil: CARS[p.mobil] ? p.mobil : '', perahu: BOATS[p.perahu] ? p.perahu : '', joran: p.joran }; this.look = look; if (ganti && this.ch) { this.buang(); this.D.pilihT = 0; } }
  dorong(t, g) { const L = this.s.at(-1); if (L) { if (t <= L.t) return; if (t - L.t > 450) this.s.push({ ...L, t: Math.max(L.t + 1, t - KIRIM_MS) }); if (dist2(L.x, L.z, g.x, g.z) > 25 || L.mode !== g.mode) this.s.length = 0; } this.s.push({ ...g, t }); if (this.s.length > 8) this.s.shift(); if (!this.now) this.hitung(t); }
  // posisi pada waktu t, diambil di antara dua kabar terakhir biar geraknya halus
  hitung(t) { const S = this.s; if (!S.length) return null; while (S.length > 2 && S[1].t <= t) S.shift(); const a = S[0], b = S[1] || a, k = b === a ? 1 : clamp((t - a.t) / (b.t - a.t)), n = this.now ||= {}; for (const q of ['x', 'y', 'z', 'v', 'jauh']) n[q] = lerp(a[q], b[q], k); for (const q of ['ry', 'arah']) n[q] = a[q] + angDiff(a[q], b[q]) * k; const c = k >= 1 ? b : a; n.aux = c.mode === MODE.perahu ? a.aux + angDiff(a.aux, b.aux) * k : lerp(a.aux, b.aux, k); n.anim = c.anim; n.mode = c.mode; n.pancing = c.pancing; this.pos.set(n.x, n.y, n.z); return n; }
  buat() { this.ch = new Char(tumbuh(this.p.look, this.p.lv)); this.D.scene.add(this.ch.group); this.ch.group.position.copy(this.pos); this.md = 0; }
  buang() { this.turun(); this.an?.dispose(); this.an = null; if (this.ch) { lepasDari(this.ch.group); if (this.ch.own) { this.ch.geo.userData.far?.dispose(); this.ch.geo.dispose(); } this.ch = null; } }
  turun() { const w = this.car || this.boat; if (this.ch) { lepasDari(this.ch.group); this.D.scene.add(this.ch.group); this.ch.group.rotation.set(0, 0, 0); this.ch.pegang = null; this.ch.henti = 0; this.ch.seat = undefined; this.ch.group.visible = true; this.ch.play('idle'); } if (w) { lepasDari(w.group); w.group.traverse(m => m.geometry?.dispose()); } this.car = this.boat = null; this.dk = null; }
  // naik kendaraan atau perahu yang lagi dipakai orangnya
  naik(mode) {
    this.turun(); this.md = mode; const c = this.ch; if (mode === MODE.mobil && this.p.mobil) { const k = this.car = carMesh(this.p.mobil).pas(c); this.D.scene.add(k.group); k.group.add(c.group); c.group.position.set(...k.seat); c.play(k.anim); if (k.std) k.std.rotation.x = 1.45; if (k.closed) c.group.visible = false; }
    if (mode === MODE.perahu && this.p.perahu) { const b = this.boat = boatMesh(this.p.perahu); this.D.scene.add(b.group); this.duduk(); }
  }
  duduk() { const b = this.boat, c = this.ch; b.group.add(c.group); c.group.position.set(...b.seat); c.group.rotation.set(0, 0, 0); c.seat = undefined; c.pegang = b.pegang; c.duduk = b.duduk; c.play(b.anim); this.dk = 1; }
  berdiri(rel) { const b = this.boat, c = this.ch; if (this.dk) { lepasDari(c.group); this.D.scene.add(c.group); c.pegang = null; c.play('idle'); this.dk = 0; } const t = tempatMancing(b, rel), s = Math.sin(this.now.ry), k = Math.cos(this.now.ry), g = b.group.position; c.group.position.set(g.x + k * t.p[0] + s * t.p[2], g.y + t.p[1], g.z - s * t.p[0] + k * t.p[2]); c.group.rotation.set(0, this.now.ry + t.rel, 0); }
  gambar(dt) {
    const n = this.now, c = this.ch, W = this.D.w; if (n.mode !== this.md && n.mode !== MODE.dalam) this.naik(n.mode); const t = U.time.value; c.lookY = damp(c.lookY, 0, 4, dt);
    if (this.car) {
      const k = this.car, g = k.group, L = k.hl * .62, sx = Math.sin(n.ry), cz = Math.cos(n.ry), dekat = this.d < 60, pt = dekat ? Math.atan2(W.ground(n.x - sx * L, n.z - cz * L, n.y + .8) - W.ground(n.x + sx * L, n.z + cz * L, n.y + .8), 2 * L) : 0, dua = k.anim !== 'drive', diam = dua && Math.abs(n.v) < .7; k.pt = damp(k.pt || 0, clamp(pt, -.6, .6), 9, dt); k.ro = damp(k.ro || 0, dua ? n.aux * clamp(Math.abs(n.v) / 12) * .42 - (diam ? .045 : 0) : 0, 8, dt); g.position.set(n.x, n.y + (dua ? .035 : 0), n.z); g.rotation.set(k.pt, n.ry, k.ro, 'YXZ');
      for (const w of k.wheels) { w.m.rotation.x += n.v * dt / (w.r * k.s); if (w.front) w.p.rotation.y = -n.aux * .42; } c.henti = diam; c.speed = k.D.kind === 'bike' ? Math.max(0, n.v) : 0; c.steer = -n.aux; if (c.anim !== k.anim) c.play(k.anim); c.update(dt); if (k.crank) { k.crank.rotation.x = c.ph; for (const q of k.crank.pd) q.rotation.x = -c.ph; } return;
    }
    if (this.boat) {
      const b = this.boat, g = b.group, sx = Math.sin(n.ry), cz = Math.cos(n.ry), k = b.L * .42; g.position.set(n.x, W.wave(n.x, n.z), n.z); g.rotation.set(Math.atan2(W.wave(n.x - sx * k, n.z - cz * k) - W.wave(n.x + sx * k, n.z + cz * k), 2 * k), n.ry, Math.sin(t + this.id) * .03, 'YXZ');
      if (n.pancing) this.berdiri(n.aux); else { if (!this.dk) this.duduk(); if (b.oars) { const a = b.oa = damp(b.oa || 0, clamp(Math.abs(n.v) / 1.5), 5, dt), q = b.oq = (b.oq || 0) + dt * 3 * (n.v < -.3 ? -1 : 1); b.oars.forEach((o, i) => { const m = i ? -1 : 1; o.rotation.set(0, m * Math.cos(q) * -.46 * a, m * Math.max(-.12, -Math.sin(q)) * .26 * a); }); c.speed = a; c.ayun = -Math.cos(q) * a; } if (Math.abs(n.v) > 3 && !(this.wt > t)) { this.wt = t + .16; W.ripple(n.x - sx * b.L * .5, n.z - cz * b.L * .5, clamp(Math.abs(n.v) / 12, .3, 1.4)); } }
    } else { c.group.position.copy(this.pos); c.group.rotation.set(0, n.pancing > 2 ? n.arah : n.ry, 0); }
    if (n.pancing) this.mancing(n, dt); else { if (this.an) { this.an.dispose(); this.an = null; c.play('idle'); this.ikan = null; } if (!this.boat) { c.speed = Math.abs(n.v); if (!(c.once && c.at < c.once && c.speed < .4)) { const a = GERAK_ID[n.anim] || 'idle'; if (c.anim !== a) c.play(a); } } } c.update(dt);
  }
  // joran, senar, dan pelampungnya ikut keadaan di layar orangnya
  mancing(n, dt) {
    const c = this.ch; if (!this.an) { this.an = new Angler(this.D.scene, this.D.w, c, this.p.joran); this.an.tetap = 1; this.an.t = 0; } const a = this.an, s = n.pancing; a.yaw = n.arah; a.dist = Math.max(1.5, n.jauh);
    if (this.ikan && s >= 4) { a.hook(this.ikan); a.t = 2.61; this.ikan = null; this.pamer = 1; } if (this.pamer) { if (s === 5 || a.st === 'show' && a.t < 2.2) a.t = Math.min(a.t, a.st === 'show' ? 2.3 : 9); else { this.pamer = 0; if (a.fm) { this.D.scene.remove(a.fm); a.fm = null; } } }
    if (!this.pamer) { if (s <= 2) { if (a.st !== 'cast') { a.st = 'cast'; a.t = 0; } a.t = s === 1 ? Math.min(a.t, .4) : clamp(a.t, .5, 1.15); } else if (s === 3) { if (a.st !== 'wait') { a.st = 'wait'; a.t = 0; } } else { if (a.st !== 'reel') { a.st = 'reel'; a.t = 0; } if (a.t > 2.4) a.t -= 2.4 * Math.floor(a.t / 2.4); } } a.update(dt);
  }
}

// === sambungan dan semua yang tampil ===
export class Daring {
  constructor(scene, world, town, cam) {
    Object.assign(this, { scene, w: world, town, cam }); this.K = new Map(); this.bisu = new Set(); this.obrol = []; this.lomba = null; this.ws = null; this.on = false; this.ada = false; this.kode = 'umum'; this.mau = null; this.out = new Uint8Array(BITA); this.dv = new DataView(this.out.buffer); this.st = 0; this.pilihT = 0; this.gagal = 0; this.lm = { v: 'kali', t: 'banyak' }; this.undang = kodeBersih(new URLSearchParams(location.search).get('dunia'));
    const m = (g, c) => { const q = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color: c }), MAKS); q.count = 0; q.frustumCulled = false; scene.add(q); return q; }, T = (g, y, s) => { if (s) g.scale(...s); return g.translate(0, y, 0); }; this.figur = [m(T(new THREE.CapsuleGeometry(.2, .3, 3, 8), .78), '#fff'), m(T(new THREE.CapsuleGeometry(.15, .34, 3, 8), .33), '#39465a'), m(T(new THREE.SphereGeometry(.25, 10, 8), 1.24), '#fff'), m(T(new THREE.SphereGeometry(.275, 10, 6, 0, TAU, 0, 1.7), 1.27), '#fff')]; this.M = new THREE.Matrix4(); this.C = new THREE.Color();
    this.nm = document.createElement('div'); this.nm.id = 'nama'; document.body.append(this.nm); this.lb = []; const h = $('#hmm'), b = this.chip = document.createElement('button'); b.className = 'onl'; b.hidden = true; b.setAttribute('aria-label', 'Main bareng'); b.onclick = () => { b.blur(); this.panel(this.lomba ? 'lomba' : undefined); }; h.append(b); this.kb = document.createElement('div'); this.kb.className = 'kbr'; $('#hud').append(this.kb);
    setInterval(() => { if (!this.on) return; if (document.hidden) { if (++this.sembunyi > 24) return this.keluar(); } else this.sembunyi = 0; this.kirim({ k: 'ping' }); }, 25e3); this.sembunyi = 0; addEventListener('pagehide', () => { if (this.ws) { const w = this.ws; this.ws = null; w.close(); this.putus(); } }); this.cari();
  }
  // server cuma ada di versi website. Di link Claude tombolnya nggak muncul
  async cari() { if (window.claude?.use || !location.protocol.startsWith('http')) return; try { const r = await fetch(PINTU + 'info?kode=' + (this.undang || 'umum')); if (!r.ok || !/json/.test(r.headers.get('content-type') || '')) return; this.info = await r.json(); this.ada = this.info.maks > 0; if (this.ada && !$('#menu').hidden && $('#menu nav')) G.ui.menu(); } catch {} }
  get jam() { return Date.now() + (this.beda || 0); }
  get jumlah() { return this.K.size + 1; }
  kirim(m) { if (this.ws?.readyState === 1) this.ws.send(typeof m === 'object' && m.k ? JSON.stringify(m) : m); }
  profil() { const S = G.S, P = G.player; return { nama: S.name, look: S.look, lv: S.lv, mobil: P.car?.id || S.car || '', perahu: P.boat?.id || '', joran: S.rod }; }

  // === masuk dan keluar dunia ===
  mulai(kode) { this.mau = kodeBersih(kode) || 'umum'; if (G.S && G.mode === 'play') { if (this.on || this.ws) this.keluar(1); return; } const L = Save.latest(); if (L) G.load(L[0]); else G.create(); }
  sambung(kode) {
    this.kode = kode; this.mau = null; const w = this.ws = new WebSocket(PINTU.replace(/^http/, 'ws') + 'ws?kode=' + kode); w.binaryType = 'arraybuffer'; if (!this.gagal) G.ui.toast('Nyambung ke dunia bareng...'); setTimeout(() => { if (w === this.ws && !this.on) { w.close(); w.onclose?.(); } }, 8000); /* kelamaan nyambung: coba lagi */ w.onopen = () => { if (w === this.ws) { this.pf = JSON.stringify(this.profil()); w.send(`{"k":"masuk","p":${this.pf}}`); } };
    w.onmessage = e => { if (w !== this.ws) return; try { typeof e.data === 'string' ? this.terima(JSON.parse(e.data)) : this.gerak(e.data); } catch (err) { console.error(err); } }; w.onclose = () => { if (w !== this.ws) return; this.ws = null; const on = this.on; this.putus(); if (this.stop) { this.stop = 0; return; } if (++this.gagal > 7) { this.gagal = 0; G.ui.toast('Dunia barengnya nggak kesambung. Kamu main sendiri dulu.', 'bad'); return; } if (on) G.ui.toast('Sambungan putus, nyambung lagi.', 'bad'); this.ulang = setTimeout(() => { if (G.S && G.mode === 'play') this.mau = kode; }, Math.min(15e3, 700 * 2 ** this.gagal)); };
  }
  keluar(diam) { clearTimeout(this.ulang); if (!diam) this.mau = null; this.gagal = 0; const w = this.ws, on = this.on; this.ws = null; w?.close(); this.putus(); if (on && !diam) G.ui.toast('Kamu keluar dari dunia bareng.'); }
  putus() { const on = this.on; this.on = false; for (const k of this.K.values()) k.buang(); this.K.clear(); for (const f of this.figur) f.count = 0; this.lomba = null; this.chip.hidden = true; this.nm.replaceChildren(); this.lb = []; this.kb.replaceChildren(); if (on) { G.dunia = null; if (G.contest?.bareng) { G.life.clean(); G.ui.toast('Lomba barengnya berhenti karena sambungan putus.', 'bad'); } this.musim(); } if (G.ui.pn?.daring) G.ui.close(1); }
  musim() { if (!G.S || G.mode !== 'play') return; this.w.setSeason(season()); G.life.festSync(); }
  terima(m) {
    const k = this.K.get(m.id), ui = G.ui; switch (m.k) {
      case 'penuh': this.stop = 1; ui.toast(`Dunianya penuh, udah ${m.maks} orang. Coba bikin dunia sendiri pakai kode.`, 'bad'); break;
      case 'halo': this.beda = m.t - Date.now(); this.id = m.id; this.maks = m.maks; this.on = true; this.gagal = 0; this.off = null; this.st = 0; this.out.fill(0); for (const p of m.orang) this.K.set(p.id, new Kawan(this, p)); this.obrol = m.obrol; this.belum = 0; G.dunia = { hari: jamDunia(this.jam).hari }; this.musim(); this.setLomba(m.lomba); this.chipSet(); Audio.fx('quest'); ui.toast(m.orang.length ? `Kamu masuk dunia bareng. Ada ${m.orang.length} orang lain di sini.` : 'Kamu masuk dunia bareng. Belum ada orang lain, ajak teman yuk.', 'good'); break;
      case 'datang': this.K.get(m.id)?.buang(); this.K.set(m.id, new Kawan(this, m)); this.chipSet(); this.segarkan('orang'); break;
      case 'pergi': if (k) { k.buang(); this.K.delete(m.id); this.bisu.delete(m.id); this.chipSet(); this.segarkan('orang'); } break;
      case 'profil': k?.profil(m); break;
      case 'pelan': ui.toast('Kebanyakan ngetik. Tunggu sebentar, ya.', 'bad'); break;
      case 'chat': if (this.bisu.has(m.id)) break; this.obrol.push(m); if (this.obrol.length > 60) this.obrol.shift(); if (k) k.kata = { t: m.t, s: 6 }; if (m.id === this.id) this.aku = { t: m.t, s: 6 }; if (!this.lagiObrol()) { if (m.id !== this.id) { this.belum++; this.kabar(m.n, m.t); Audio.fx('hover'); } this.chipSet(); } else this.isiObrol(); break;
      case 'ekspresi': if (k && EKSPRESI[m.e]) { k.kata = { t: EKSPRESI[m.e] + '!', s: 2.2 }; if (k.ch && !k.now?.pancing && k.md === 0) k.ch.play(m.e, 2.4); } break;
      case 'ikan': if (k && FI[m.f]) { k.ikan = { id: m.f, w: m.w }; setTimeout(() => { if (k.ikan?.id === m.f) k.ikan = null; }, 3000); if (FI[m.f].r >= 3) this.kabar(k.p.nama, `dapat ${FI[m.f].n} ${kg(m.w)}!`); else if (k.d < 30) k.kata = { t: `${FI[m.f].n}, ${kg(m.w)}`, s: 3.5 }; } break;
      case 'lomba': this.setLomba(m.lomba); break; case 'batal': ui.toast('Lombanya batal, pesertanya cuma satu. Ajak teman dulu.', 'bad'); break; case 'skor': this.skor(m.s); break; case 'hasil': this.hasil(m); break;
    }
  }
  gerak(buf) { const d = new DataView(buf); if (d.getUint8(0) !== 2) return; const s0 = this.jam, W = 4294967296; let t = d.getUint32(1); t += W * Math.round((s0 - t) / W); const off = Date.now() - t; this.off = this.off === null || off < this.off ? off : this.off + Math.min(4, (off - this.off) * .02); for (let o = 5; o + BITA < d.byteLength; o += BITA + 1) this.K.get(d.getUint8(o))?.dorong(t, bacaGerak(d, o + 1)); }

  // === posisi kita dikirim ===
  lapor() {
    const P = G.player, f = G.fish, c = P.char, room = this.w.room, s = { x: P.pos.x, y: P.pos.y, z: P.pos.z, ry: P.ry, v: 0, anim: Math.max(0, GERAK_ID.indexOf(c.anim)), mode: MODE.kaki, pancing: PANCING[f.st] || 0, aux: 0, jauh: 0, arah: P.ry };
    if (room) { const o = P.out || P.pos; Object.assign(s, { x: o.x, z: o.z, y: 0, mode: MODE.dalam, pancing: 0, anim: 0 }); } else if (P.mode === 'car') Object.assign(s, { mode: MODE.mobil, ry: P.car.ry, v: P.car.v, aux: P.car.st || 0, y: P.car.pos.y }); else if (P.mode === 'boat') { const b = P.boat; Object.assign(s, { mode: MODE.perahu, x: b.pos.x, y: 0, z: b.pos.z, ry: b.ry, v: Math.abs(b.v) < .15 ? 0 : b.v, aux: angDiff(b.ry, P.ry), anim: 0 }); } else { const j = c.anim === 'walk' || c.anim === 'swim'; s.v = j ? P.sp || 0 : 0; if (P.char.once) s.anim = 0; }
    if (s.pancing) { const b = f.bob.position; s.arah = s.pancing > 2 ? Math.atan2(b.x - P.pos.x, b.z - P.pos.z) : P.ry; s.jauh = f.st === 'show' || f.st === 'land' ? 3 : s.pancing > 1 ? clamp(f.st === 'fly' ? f.d : dist2(b.x, b.z, P.pos.x, P.pos.z), 0, 60) : 0; s.anim = 0; }
    const lama = this.out.slice(); tulisGerak(this.dv, 0, s); if (this.out.every((v, i) => v === lama[i])) return false; this.ws.send(this.out.slice()); return true;
  }
  update(dt) {
    if (G.mode !== 'play' || !G.S) return; if (this.mau && !this.ws && !G.hold) this.sambung(this.mau); if (!this.on) return; const P = G.player, now = performance.now(), jd = jamDunia(this.jam);
    // hari baru buat semua orang: kebun tumbuh, energi penuh, dan musim ganti bareng
    if (jd.hari !== G.dunia.hari) { G.dunia.hari = jd.hari; this.hariBaru = 1; } if (this.hariBaru && !G.contest && !G.adegan.on && !G.ui.open && !G.fish.on && !G.hold) { this.hariBaru = 0; const L = G.life.newDay(); G.S.en = maxEn(); G.life.od = -1; Save.write('auto'); G.ui.hud(); G.ui.morning(L); }
    if (!G.contest || G.contest.bareng) { if (!G.adegan.on) G.S.t = jd.t; }
    if (now > this.st) { const pf = JSON.stringify(this.profil()); if (pf !== this.pf) { this.pf = pf; this.kirim({ k: 'profil', p: JSON.parse(pf) }); } const sepi = this.dekat > JAUH, diem = G.fish.on && G.fish.st !== 'fly'; this.st = now + (this.lapor() ? sepi ? 1000 : diem ? 400 : KIRIM_MS : 100); }
    const t = Date.now() - (this.off ?? 0) - TUNDA, E = this.cam.position, pf = P.pos; this.dekat = 1e9; for (const k of this.K.values()) { const n = k.hitung(t); k.d = n && n.mode !== MODE.dalam ? dist2(n.x, n.z, pf.x, pf.z) : 1e9; if (n && k.d < this.dekat) this.dekat = k.d; k.e = n ? E.distanceTo(k.pos) : 1e9; }
    if (now > this.pilihT) { this.pilihT = now + 350; this.pilih(); } let i = 0; for (const k of this.K.values()) { if (k.kata && (k.kata.s -= dt) < 0) k.kata = null; if (!k.ch) continue; i++; const jd2 = k.d > 45 ? 3 : 1; k.ak = (k.ak || 0) + dt; if ((this.fr + i) % jd2) continue; k.gambar(Math.min(.1, k.ak)); k.ak = 0; } this.fr = (this.fr || 0) + 1; if (this.aku && (this.aku.s -= dt) < 0) this.aku = null; this.orangJauh(); this.label(); if (this.lomba && now > (this.lt || 0)) { this.lt = now + 500; this.chipSet(); this.segarkan('lomba', 1); }
  }
  // yang dekat pakai karakter lengkap, sisanya bentuk ringan biar HP tetap lancar walau rame
  pilih() { const N = (G.touch ? [12, 16, 22, 28] : [22, 32, 44, 60])[G.set.view] * (G.hemat ? .5 : 1), room = this.w.room, L = [...this.K.values()].filter(k => !room && k.now && k.d < 95).sort((a, b) => a.d - b.d), pakai = new Set(L.slice(0, N)); for (const k of this.K.values()) if (k.ch && !pakai.has(k) && (k.d > 105 || room || L.indexOf(k) > N + 3 || k.d === 1e9)) k.buang(); let baru = 0, ada = 0; for (const k of this.K.values()) if (k.ch) ada++; for (const k of L.slice(0, N)) if (!k.ch && baru < 2 && ada < N + 4) { k.buat(); baru++; ada++; } }
  orangJauh() { const F = this.figur; let n = 0; if (!this.w.room) for (const k of this.K.values()) { if (k.ch || k.d > 260 || !k.now || n >= MAKS) continue; const y = k.now.mode === MODE.perahu ? this.w.wave(k.now.x, k.now.z) + .4 : k.pos.y; this.M.makeRotationY(k.now.ry).setPosition(k.pos.x, y, k.pos.z); const L = k.p.look; for (const [i, c] of [topOf(L).c, 0, L.skin, L.hc].entries()) { F[i].setMatrixAt(n, this.M); if (c) F[i].setColorAt(n, this.C.set(c)); } n++; } for (const f of F) { f.count = n; if (n) { f.instanceMatrix.needsUpdate = true; if (f.instanceColor) f.instanceColor.needsUpdate = true; } } }
  // nama di atas kepala, sama omongannya kalau lagi ngetik
  label() {
    const tutup = G.ui.pn || G.ui.dl || G.adegan.on || this.w.room || G.foto?.on, L = tutup ? [] : [...this.K.values()].filter(k => k.d < (k.kata ? 32 : 24)).sort((a, b) => a.d - b.d).slice(0, G.touch ? 9 : 16); if (this.aku && !tutup) L.push({ aku: 1, kata: this.aku, d: 0 }); let n = 0; const w = innerWidth, h = innerHeight;
    for (const k of L) { const c = k.aku ? G.player.char : k.ch, p = k.aku ? G.player.pos : k.ch && !this.K.get(k.id)?.car ? c.group.getWorldPosition(v1) : k.pos; const v = v1.set(p.x, p.y + (c?.top || 1.5) + (k.car ? .5 : .28), p.z).project(this.cam); if (v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1) continue; const e = this.lb[n] ||= this.nm.appendChild(document.createElement('div')), sg = (k.aku ? '' : k.p.nama + '|' + k.p.lv) + '|' + (k.kata?.t || ''); if (e.sg !== sg) { e.sg = sg; e.replaceChildren(); if (k.kata) { const q = document.createElement('p'); q.textContent = k.kata.t; e.append(q); } if (!k.aku) { const q = document.createElement('span'); q.textContent = k.p.nama; const l = document.createElement('i'); l.textContent = k.p.lv; q.prepend(l); e.append(q); } } e.hidden = false; e.style.transform = `translate(${((v.x * .5 + .5) * w).toFixed(1)}px,${((-v.y * .5 + .5) * h).toFixed(1)}px) translate(-50%,-100%)`; e.style.zIndex = 1000 - Math.round(k.d * 10); e.style.opacity = k.d > 18 && !k.kata ? .75 : 1; n++; } for (; n < this.lb.length; n++) this.lb[n].hidden = true;
  }
  tanda() { const L = []; if (this.on) for (const k of this.K.values()) if (k.now && k.d < 400) L.push([k.pos.x, k.pos.z]); return L; }
  dekatku(r = 2.2) { if (!this.on) return null; let b = null; for (const k of this.K.values()) if (k.ch && k.d < r && k.now.mode === MODE.kaki) { r = k.d; b = k; } return b; }
  chipSet() { const b = this.chip; b.hidden = !this.on; if (!this.on) return; const L = this.lomba, s = L?.fase === 'daftar' ? Math.max(0, Math.ceil((L.mulai - this.jam) / 1000)) : 0, h = L?.fase === 'daftar' ? `${ic('trophy')}Lomba ${s} dtk` : `${ic('people')}${this.jumlah}${this.belum ? `<em>${Math.min(99, this.belum)}</em>` : ''}`; if (h !== this.ch0) { this.ch0 = h; b.innerHTML = h; } b.classList.toggle('lm', L?.fase === 'daftar'); }
  kabar(n, t) { if (G.contest || G.adegan.on) return; const e = document.createElement('div'), b = document.createElement('b'); b.textContent = n; e.append(b, ' ' + t); this.kb.append(e); while (this.kb.children.length > 3) this.kb.firstChild.remove(); setTimeout(() => e.remove(), 6000); }

  // === jendela Main bareng ===
  lagiObrol() { return G.ui.pn?.daring && G.ui.pn.tab === 'obrol'; }
  segarkan(tab, pelan) { const p = G.ui.pn; if (!p?.daring || p.tab !== tab) return; clearTimeout(this.sg); this.sg = setTimeout(() => { if (G.ui.pn === p && p.tab === tab) G.ui.refresh(); }, pelan ? 0 : 400); }
  isiObrol() { const e = $('#obr'); if (!e) return; const bw = e.parentNode; e.innerHTML = this.obrol.filter(m => !this.bisu.has(m.id) || m.id === this.id).map(m => `<p class="${m.id === this.id ? 'me' : ''}"><b>${esc(m.n)}</b> ${esc(m.t)}</p>`).join('') || '<p class="nt">Belum ada yang ngobrol. Sapa duluan, yuk.</p>'; bw.scrollTop = 1e6; }
  ekspresi(e) { const P = G.player; if (P.mode !== 'foot' || P.swim || G.fish.on || !EKSPRESI[e]) return G.ui.toast('Berdiri dulu di darat, baru bisa berekspresi.'); P.char.play(e, 2.4); this.kirim({ k: 'ekspresi', e }); }
  // jendela masuk dari menu utama atau jeda
  pintu() {
    let kode = this.undang || ''; const i = this.info || {}; G.ui.panel({ title: 'Main bareng', cls: 'sm', body: () => `<p>Masuk ke dunia yang sama bareng pemancing lain. Satu dunia muat sampai ${i.maks || MAKS} orang.</p>${this.undang ? '' : `<div class="it"><span class="m"><b>Dunia umum</b><small>${i.kode === 'umum' ? i.jumlah + ' orang lagi main' : 'Siapa aja boleh masuk'}</small></span>${btn('masuk:umum', 'Masuk', 'red')}</div>`}<h3 class="s">${this.undang ? 'Kamu diajak ke dunia ini' : 'Dunia sendiri'}</h3><p>${this.undang ? 'Tekan Masuk buat ketemu temanmu.' : 'Bikin kode bebas, terus kasih ke temanmu. Yang pakai kode sama masuk ke dunia yang sama.'}</p><div class="kd"><input id="kdn" data-in="kode" maxlength="12" autocomplete="off" autocapitalize="off" placeholder="contoh: mancing7" aria-label="Kode dunia" value="${esc(kode)}">${btn('kode', 'Masuk', this.undang ? 'red' : 'gold')}</div>${this.undang ? `<p style="margin-top:14px">${btn('masuk:umum', 'Ke dunia umum aja', 'ghost')}</p>` : ''}`, input: (k, v) => { kode = v; }, do: { masuk: k => { G.ui.close(1); this.mulai(k); }, kode: () => { const k = kodeBersih(kode); if (k.length < 3) return G.ui.toast('Kodenya minimal 3 huruf atau angka.', 'bad'); G.ui.close(1); this.mulai(k); } } });
    if (!this.undang) fetch(PINTU + 'info?kode=umum').then(r => r.json()).then(j => { this.info = j; Object.assign(i, j); if ($('#kdn') && document.activeElement !== $('#kdn')) G.ui.refresh(); }).catch(() => {});
  }
  tautan() { return location.origin + location.pathname + (this.kode === 'umum' ? '' : '?dunia=' + this.kode); }
  async ajak() { const url = this.tautan(); try { if (G.touch && navigator.share) return await navigator.share({ title: 'Pemancing Handal', text: 'Mancing bareng, yuk!', url }); await navigator.clipboard.writeText(url); G.ui.toast('Link-nya udah disalin. Kirim ke temanmu.', 'good'); } catch (e) { if (e?.name !== 'AbortError') G.ui.toast('Kirim link ini ke temanmu: ' + url); } }
  panel(tab = this.belum ? 'obrol' : 'orang') {
    if (!this.on) return this.pintu(); const ui = G.ui, arah = k => { const n = k.now; return !n ? 'Baru datang' : n.mode === MODE.dalam ? 'Lagi di dalam rumah' : (n.pancing ? 'Lagi mancing' : n.mode === MODE.perahu ? 'Lagi naik perahu' : n.mode === MODE.mobil ? 'Lagi di jalan' : 'Lagi jalan-jalan') + (k.d < 1e6 ? `, ${Math.round(k.d)} m` : ''); };
    const isi = {
      orang: () => `<p class="nt">Dunia ${this.kode === 'umum' ? 'umum' : '<b>' + esc(this.kode) + '</b>'}, ${this.jumlah} dari ${this.maks} orang.</p>` + ([...this.K.values()].sort((a, b) => a.d - b.d || a.p.nama.localeCompare(b.p.nama)).map(k => `<div class="it"><span class="m"><b>${esc(k.p.nama)}</b><small>Level ${k.p.lv}. ${arah(k)}</small></span>${btn('ke:' + k.id, 'Samperin', 'ghost', !k.now || k.now.mode === MODE.dalam || G.contest)}${btn('bisu:' + k.id, this.bisu.has(k.id) ? 'Buka bisu' : 'Bisukan', 'ghost')}</div>`).join('') || '<p>Belum ada orang lain. Ajak temanmu lewat tombol di bawah.</p>'),
      obrol: () => '<div id="obr"></div>', ekspresi: () => `<div class="tes">${Object.keys(EKSPRESI).map(e => btn('eks:' + e, EKSPRESI[e], 'ghost')).join('')}</div>`, lomba: () => this.isiLomba(),
    };
    ui.panel({ daring: 1, title: 'Main bareng', tabs: [['orang', 'Orang'], ['obrol', 'Obrolan'], ['ekspresi', 'Ekspresi'], ['lomba', 'Lomba']], tab, body: t => isi[t](), foot: t => t === 'obrol' ? `<form class="kd" id="obf"><input id="obi" maxlength="120" autocomplete="off" placeholder="Tulis pesan" aria-label="Tulis pesan"><button class="btn red">Kirim</button></form>` : t === 'orang' ? btn('ajak', 'Ajak teman', 'red') + '<span class="sp"></span>' + btn('keluar', 'Keluar dari dunia ini', 'ghost', G.contest) : '',
      after: () => { if (!this.lagiObrol()) return; this.belum = 0; this.chipSet(); this.isiObrol(); const f = $('#obf'), i = $('#obi'); f.onsubmit = e => { e.preventDefault(); const t = teks(i.value, 120); if (t) this.kirim({ k: 'chat', t }); i.value = ''; }; if (!G.touch) setTimeout(() => i.focus({ preventScroll: true }), 50); },
      do: { ajak: () => this.ajak(), keluar: () => { ui.close(1); this.keluar(); }, ke: id => this.samperin(this.K.get(+id)), bisu: id => { id = +id; this.bisu.has(id) ? this.bisu.delete(id) : this.bisu.add(id); ui.refresh(); }, eks: e => { ui.close(1); this.ekspresi(e); }, lv: v => { this.lm.v = v; ui.refresh(); }, lt: t => { this.lm.t = t; ui.refresh(); }, buka: () => this.kirim({ k: 'buka', v: this.lm.v, t: this.lm.t }), ikut: () => { this.kirim({ k: 'ikut' }); Audio.fx('quest'); }, batal: () => this.kirim({ k: 'mundur' }) } });
  }
  sapa(k) { const P = G.player; if (P.mode === 'foot') P.ry = Math.atan2(k.pos.x - P.pos.x, k.pos.z - P.pos.z); G.ui.panel({ title: k.p.nama, cls: 'sm', body: () => `<p>Level ${k.p.lv}</p><div class="tes">${Object.keys(EKSPRESI).map(e => btn('eks:' + e, EKSPRESI[e], 'ghost')).join('')}</div><div class="tes">${btn('obrol', 'Ngobrol', 'red')}${btn('bisu', this.bisu.has(k.id) ? 'Buka bisu' : 'Bisukan', 'ghost')}</div>`, do: { eks: e => { G.ui.close(1); this.ekspresi(e); }, obrol: () => this.panel('obrol'), bisu: () => { this.bisu.has(k.id) ? this.bisu.delete(k.id) : this.bisu.add(k.id); G.ui.refresh(); } } }); }
  // === pindah tempat ===
  siap() { const P = G.player; if (G.fish.on) G.fish.cancel(P); G.begal.reset(); if (this.w.room) G.tutupRuang(); P.exit(); P.pin = 0; P.swim = 0; P.char.group.visible = true; }
  samperin(k) { if (!k?.now || G.contest) return; const P = G.player, W = this.w, n = k.now; let q = null; for (let r = 1.6; r < 9 && !q; r += .8) for (let i = 0; i < 12 && !q; i++) { const a = n.ry + i / 12 * TAU, x = n.x + Math.sin(a) * r, z = n.z + Math.cos(a) * r, y = W.ground(x, z, 1e9); if (W.depth(x, z) < 0 && Math.abs(y - (n.mode === MODE.perahu ? y : n.y)) < 1.5 && !W.solidAt(x, y + .7, z)) q = [x, z]; } if (!q) return G.ui.toast(`${k.p.nama} lagi di tengah air. Samperin pakai perahu, ya.`, 'bad'); G.ui.close(1); G.trans(() => { this.siap(); P.place(q[0], q[1], Math.atan2(n.x - q[0], n.z - q[1])); G.cam.yaw = P.ry; G.cam.pitch = .25; P.sync(); if (P.car) { const f = P.free(P.car.rad); P.park(f[0], f[1], P.ry); } G.segarDunia(); }); }

  // === lomba bareng ===
  setLomba(L) {
    const lama = this.lomba; this.lomba = L; this.chipSet(); this.segarkan('lomba', 1); if (!L) return; if (L.fase === 'daftar' && lama?.id !== L.id && !L.ikut.includes(this.id)) { G.ui.toast(`${L.oleh} buka lomba bareng di ${VENUES[L.v].n}. Ikut lewat tombol lomba di bawah peta.`, 'good'); Audio.fx('taiko'); }
    if (L.fase === 'main' && L.ikut.includes(this.id) && !G.contest) { if (G.adegan.on || G.mode !== 'play') return this.kirim({ k: 'mundur' }); this.begin(L); }
  }
  isiLomba() {
    const L = this.lomba, g = (l, on, a) => `<div class="tes">${l.map(([k, t]) => btn(a + ':' + k, t, k === on ? 'gold' : 'ghost')).join('')}</div>`; if (!L) return `<p>Adu mancing sama orang beneran di tempat dan waktu yang sama. Lamanya ${String(Math.round(LAMA_LOMBA / 6e3) / 10).replace('.', ',')} menit, gratis.</p><h3 class="s">Tempat</h3>${g(TEMPAT_LOMBA.map(k => [k, VENUES[k].n]), this.lm.v, 'lv')}<h3 class="s">Yang dinilai</h3>${g(Object.keys(CTYPE).map(k => [k, CTYPE[k].n]), this.lm.t, 'lt')}${btn('buka', 'Buka lomba', 'red', G.contest)}`;
    const ikut = L.ikut.includes(this.id), s = Math.max(0, Math.ceil((L.mulai - this.jam) / 1000)), nm = L.ikut.map(i => i === this.id ? G.S.name : this.K.get(i)?.p.nama).filter(Boolean); return `<h3 class="s">${esc(VENUES[L.v].n)}, ${CTYPE[L.t].n.toLowerCase()}</h3><p>${CTYPE[L.t].d}</p><p class="nt">${L.fase === 'daftar' ? `Mulai ${s} detik lagi.` : 'Lombanya lagi jalan. Tunggu selesai buat buka yang baru.'}</p>${L.fase === 'daftar' ? ikut ? btn('batal', 'Batal ikut', 'ghost') : btn('ikut', 'Ikut lomba', 'red', G.contest) : ''}<h3 class="s">${nm.length} peserta</h3><p>${nm.map(esc).join(', ')}</p>`;
  }
  begin(L) {
    const ui = G.ui, P = G.player; if (ui.pn) ui.close(1); if (ui.dl) ui.dlgEnd(); if (ui.pop) { $('#pop').innerHTML = ''; ui.pop = 0; ui.open = false; document.body.classList.remove('hsl'); } G.trans(() => {
      if (!this.on || this.lomba?.id !== L.id) return; this.siap(); const V = VENUES[L.v], sl = this.town.slots(L.v, 40), i = L.ikut.indexOf(this.id), s = sl[i % sl.length], b = Math.floor(i / sl.length) * 1.3, x = s.x - Math.sin(s.a) * b, z = s.z - Math.cos(s.a) * b;
      const C = G.contest = { bareng: 1, id: L.id, c: { id: 'bareng', n: 'Lomba bareng', venue: L.v, type: L.t, fee: 0, prize: [], min: 3, xp: 0 }, on: false, t: (L.selesai - L.mulai) / 1000, mulai: L.mulai, selesai: L.selesai, ppl: [], me: { n: 0, total: 0, max: 0, kinds: new Set() }, obj: [], season: season(), dirty: 1 }; C.catch = f => { if (C.done || !C.on && !C.habis || f.id === 'sepatu') return; G.life.score(C.me, f); C.dirty = 1; }; for (const id of L.ikut) if (id !== this.id) C.ppl.push({ id, name: this.K.get(id)?.p.nama || 'Pemancing', n: 0, total: 0, max: 0, kinds: { size: 0 } });
      P.mode = 'foot'; P.pos.set(x, s.y ?? this.w.ground(x, z), z); P.ry = G.cam.yaw = s.a; G.cam.pitch = .22; P.vel.set(0, 0, 0); P.sync(); P.cs = 1; C.home = P.pos.clone(); Audio.music('lomba'); ui.contest(C); G.segarDunia(); G.buzz(40); ui.banner(V.n, CTYPE[L.t].d);
    });
  }
  skor(s) { const C = G.contest; if (!C?.bareng) return; C.ppl = s.filter(q => q.id !== this.id).map(q => ({ id: q.id, name: q.nama || 'Pemancing', n: q.n, total: q.total, max: q.max, kinds: { size: q.jenis } })); C.dirty = 1; }
  lombaUpdate() { const C = G.contest, t = this.jam, f = G.fish; if (C.done) return; if (t < C.mulai) { const n = Math.ceil((C.mulai - t) / 1000); if (n <= 3 && n !== C.a) { C.a = n; G.ui.count(n); Audio.fx('taiko'); } } else if (!C.on && !C.habis) { C.on = true; G.ui.count('MULAI!'); Audio.fx('gong'); } C.t = (C.selesai - Math.max(t, C.mulai)) / 1000; if (C.on && C.t < 10 && Math.ceil(C.t) !== C.lt && C.t > 0) { C.lt = Math.ceil(C.t); Audio.fx('hover'); } G.ui.contestTick(C); if (C.t <= 0 && !C.habis) { C.habis = 1; C.on = false; Audio.fx('gong'); } if (C.t < -5 && f.on && f.st !== 'show') f.cancel(G.player); }
  mundur() { if (!G.contest?.bareng) return; this.kirim({ k: 'mundur' }); G.trans(() => { if (G.fish.on) G.fish.cancel(G.player); G.life.clean(); }); G.ui.toast('Kamu mundur dari lomba bareng.'); }
  hasil(m) {
    const C = G.contest, i = m.s.findIndex(q => q.id === this.id), w = m.s[0]; if (!C?.bareng || C.id !== m.id || i < 0) { if (w) this.kabar(w.nama || 'Pemancing', `juara lomba bareng di ${VENUES[m.v].n}!`); return; } if (G.fish.on && G.fish.st !== 'show') G.fish.cancel(G.player); this.skor(m.s); const me = m.s[i]; Object.assign(C.me, { n: me.n, total: me.total, max: me.max, kinds: { size: me.jenis } }); C.done = 1; C.on = false; const S = G.S, b = m.s.map(q => { const o = { n: q.n, total: q.total, max: q.max, kinds: { size: q.jenis } }; return { p: o, name: q.id === this.id ? S.name : q.nama || 'Pemancing', v: G.life.val(o, m.t), me: q.id === this.id ? 1 : 0 }; }), n = m.s.length, dapat = me.n > 0, rank = i + 1, hadiah = dapat ? Math.round(([900, 500, 300][i] || 60) * n / 100) * 100 : 0, e = dapat ? Math.round((60 + n * 12) * ([1, .7, .5][i] || .25)) : 10;
    if (dapat && rank <= 3) { S.tro.push({ n: C.c.n, r: rank, d: S.day, cup: 0 }); S.fame += 6; if (rank === 1) S.won++; G.fx.confetti(G.player.pos); } G.player.char.play(rank <= 3 && dapat ? 'cheer' : 'clap', 3); Audio.fx(rank <= 3 ? 'cheer' : 'quest'); G.ui.results(b, rank, hadiah, e, C.c, () => { G.trans(() => { if (G.contest !== C) return; G.life.clean(); if (hadiah) money(hadiah, 'hadiah lomba bareng'); xp(e); Save.write('auto'); }); });
  }
  tangkap(f) { if (this.on) this.kirim({ k: 'ikan', f: f.id, w: f.w }); }
}
