// Mimik muka: bentuk mulut, alis, kelopak, dan arah mata tiap karakter, dihitung di shader dari 16 angka per orang.
import * as THREE from 'three';
import { clamp, damp } from './util.js';

// urutan: lebar mulut, lengkung (minus = cemberut), bukaan, gigi, geser mulut, miring sebelah, alis naik, alis marah (minus = sedih), kelopak, kelopak miring, pipi naik, beda alis
const M = (lebar, lengkung, buka, o = {}) => [lebar, lengkung, buka, o.gigi ?? 0, o.geser || 0, o.miring || 0, o.alis || 0, o.marah || 0, o.lid || 0, o.sipit || 0, o.pipi || 0, o.beda || 0];
export const MIMIK = {
  santai: M(.72, .75, .06, { lid: .1 }), senyum: M(.94, 1.35, .07, { pipi: .3, alis: .002, lid: .08 }), sumringah: M(1, 1.15, .62, { gigi: 1, pipi: .5, alis: .006 }), ketawa: M(1.04, 1.2, 1.08, { gigi: 1, pipi: 1, lid: .42, alis: .009 }),
  kaget: M(.5, -.7, 1.12, { alis: .017, lid: -.14 }), kagum: M(.62, .8, .72, { alis: .014, lid: -.1, pipi: .1 }), marah: M(.78, -1.5, .1, { marah: 1, lid: .16, sipit: 1, pipi: .3 }), teriak: M(.96, -.9, .95, { gigi: 1, marah: 1.15, lid: .08, sipit: 1, pipi: .4 }),
  sedih: M(.66, -1.5, .06, { marah: -1, lid: .3, sipit: -.7, alis: .003 }), capek: M(.6, -.35, .06, { marah: -.45, lid: .5, sipit: -.3 }), nguap: M(.62, -.5, 1.25, { lid: .8, alis: .012, marah: -.4, pipi: .3 }), ngotot: M(.92, .1, .34, { gigi: 1, marah: .8, lid: .1, sipit: .6, pipi: .7 }),
  fokus: M(.56, .15, .05, { marah: .4, lid: .16, sipit: .3 }), ragu: M(.66, .1, .05, { miring: 1, beda: .009, lid: .12 }), usil: M(.88, .9, .08, { miring: 1, beda: .007, pipi: .35, lid: .1 }), malu: M(.52, 1, .06, { marah: -.55, pipi: .35, lid: .2 }),
  sakit: M(.88, -.6, .42, { gigi: 1, marah: -.7, lid: .82, pipi: .9 }), merem: M(.62, .8, .05, { lid: 1 }), enak: M(.8, 1.3, .06, { lid: .95, pipi: .6, alis: .006 }), kesal: M(.62, -1.1, .05, { marah: .7, lid: .28, sipit: .6, miring: .5 }),
};
// muka diam ganti-ganti sesuai suasana hati
const DIAM = { biasa: ['santai', 'santai', 'senyum', 'ragu', 'fokus', 'santai', 'usil'], senang: ['senyum', 'senyum', 'sumringah', 'usil', 'santai', 'kagum'], marah: ['marah', 'kesal', 'kesal', 'marah', 'fokus'], capek: ['capek', 'capek', 'sedih', 'nguap', 'santai'] };
const GERAK_MUKA = { cheer: 'ketawa', show: 'sumringah', wave: 'sumringah', clap: 'sumringah', tawa: 'ketawa', silang: 'kesal', sad: 'sedih', pray: 'merem', bow: 'malu', strike: 'ngotot', throw: 'ngotot', charge: 'fokus', reel: 'ngotot', oleng: 'kaget', jatuh: 'sakit', kaget: 'kaget', swim: 'ngotot', row: 'ngotot', jump: 'kagum', crouch: 'fokus', work: 'fokus', drive: 'fokus' };
// bentuk mulut waktu ngomong: lebar, lengkung, bukaan, gigi
const SUARA = [[.8, .5, .62, .6], [.55, .2, .55, 0], [.92, .7, .3, 1], [.7, .5, .06, 0], [.86, .4, .85, .7], [.5, .1, .35, 0], [.78, .6, .42, .8]];

export function rasaTeks(t) {
  t = t.toLowerCase(); if (/haha|hehe|lucu|wkwk/.test(t)) return 'ketawa'; if (/maaf|sedih|kangen|sayang banget|capek|pinggang|mundur supaya/.test(t)) return 'sedih'; if (/kesal|emosi|marah|awas kamu|hmph|berani-berani|woi/.test(t)) return 'marah'; if (/astaga|waduh|hah|serius|beneran|kaget|wah/.test(t)) return 'kagum'; if (t.includes('?')) return 'ragu'; if (t.includes('!')) return 'sumringah'; return 'senyum';
}
export class Muka {
  constructor() { this.v = Float32Array.from(MIMIK.santai); this.diam = 'santai'; this.ganti = Math.random() * 3; this.lx = this.ly = this.gx = this.gy = 0; this.lt = Math.random() * 2; this.kedip = Math.random() * 3; this.st = 0; this.su = SUARA[3]; this.ng = 0; this.data = new Float32Array(16); this.naik = 0; }
  // nama mimik dan lamanya, dipakai kejadian khusus
  pasang(n, t = 2) { this.over = n; this.ot = t; }
  ngomong(t) { this.ng = Math.max(this.ng, t); }
  update(dt, ch) {
    const a = ch.anim, rasa = ch.rasa || 'biasa', R = Math.random; if (this.over && (this.ot -= dt) < 0) this.over = null; if ((this.ganti -= dt) < 0) { const L = DIAM[rasa], n = L[Math.floor(R() * L.length)]; this.diam = n; this.ganti = n === 'nguap' ? 1.9 : 2.2 + R() * 4; } if (rasa !== this.rasa) { this.rasa = rasa; this.diam = DIAM[rasa][0]; }
    let n = this.over || GERAK_MUKA[a] || this.diam; if (a === 'marah') n = Math.sin(ch.t * 5) > -.3 ? 'teriak' : 'marah'; if (a === 'walk' && ch.speed > 5 && !this.over) n = 'ngotot'; if (a === 'eat') n = ch.at % 3 > 2 ? 'enak' : 'senyum'; if (a === 'reel' && (ch.pull || 0) < .35 && !this.over) n = 'fokus';
    const E = MIMIK[n], v = this.v, k = 1 - Math.exp(-(n === 'kaget' ? 22 : 9) * dt), bicara = this.ng > 0 || a === 'talk' && !this.over && Math.sin(ch.t * .9) > -.55; if (this.ng > 0) this.ng -= dt;
    for (let i = 4; i < 12; i++) v[i] += (E[i] - v[i]) * k; let m = E;
    if (a === 'eat') { m = [.7, .6, .1 + .3 * Math.abs(Math.sin(ch.t * 8)), 0]; } else if (bicara && n !== 'ketawa' && n !== 'kaget') { if ((this.st -= dt) < 0) { this.st = .07 + R() * .1; this.su = SUARA[Math.floor(R() * SUARA.length)]; } const s = this.su, q = n === 'teriak' || n === 'marah' ? 1.25 : 1; m = [s[0], s[1] + E[1] * .45, s[2] * q, s[3]]; }
    const km = bicara || a === 'eat' ? 1 - Math.exp(-20 * dt) : k; for (let i = 0; i < 4; i++) v[i] += (m[i] - v[i]) * km; const tawa = n === 'ketawa' ? Math.abs(Math.sin(ch.t * 9)) * .22 : 0;
    // lirikan kecil, kadang ke samping
    if ((this.lt -= dt) < 0) { this.lt = .7 + R() * 2.6; const j = R() < .35 ? 1 : .25; this.lx = (R() - .5) * .75 * j; this.ly = (R() - .5) * .3 * j; } const tx = n === 'malu' ? .1 : n === 'ragu' || n === 'usil' ? this.lx + .22 : this.lx, ty = n === 'malu' || n === 'sedih' ? .24 : a === 'reel' || a === 'fish' ? .08 : this.ly, kg = 1 - Math.exp(-26 * dt); this.gx += (clamp(tx, -.4, .4) - this.gx) * kg; this.gy += (ty - this.gy) * kg;
    if ((this.kedip -= dt) < 0) this.kedip = R() < .18 ? .3 : 1.6 + R() * 3.6; const b = this.kedip < .15 ? Math.sin(clamp(this.kedip / .15) * Math.PI) : 0;
    const D = this.data; D[0] = v[0]; D[1] = v[1]; D[2] = Math.max(.04, v[2] - tawa); D[3] = v[3]; D[4] = v[4]; D[5] = v[5]; D[6] = v[6] + tawa * .01; D[7] = v[7]; D[8] = Math.max(b, v[8]); D[9] = v[9]; D[10] = v[10]; D[11] = v[11]; D[12] = this.gx; D[13] = this.gy; D[14] = this.naik;
  }
}
// angka mimik nebeng di tekstur tulang, jadi orang-orang tetap bisa berbagi satu bahan
export const TULANG_MUKA = 21;
export class Rangka extends THREE.Skeleton {
  constructor(bones, muka) { super([...bones, new THREE.Bone()]); this.muka = muka; }
  update() { super.update(); this.boneMatrices.set(this.muka.data, TULANG_MUKA * 16); }
}
// kode aF: 1 kulit muka dan janggut, 2 alis, 3 kelopak, 4 bola mata, 5 gigi dan lidah
export const MUKA_PARS = `
attribute float aF;
float mkT(float u){return -.1+.017*u*u+.003*cos(u*3.1);}
float mkB(float u){return mkT(u)-.046*sqrt(max(0.,1.-pow(abs(u),2.3)));}
float mkZ(float x,float y){float a=x*x;return .2389+y*(2.2109+y*(20.7217+y*68.7285))+a*(7.0389+89.179*y+103.4214*a);}
vec3 putX(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(v.x,c*v.y-s*v.z,s*v.y+c*v.z);}
vec3 putY(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(c*v.x+s*v.z,v.y,c*v.z-s*v.x);}
vec3 putZ(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(c*v.x-s*v.y,s*v.x+c*v.y,v.z);}
vec3 mimik(vec3 p,mat4 M){
 vec4 A=M[0],B=M[1],C=M[2],D=M[3];p.y-=D.z;float s=p.x<0.?-1.:1.;vec3 E=vec3(s*.069,-.008,.105);
 if(aF>1.5&&aF<2.5){float q=(abs(p.x)-.069)/.045,d=B.z+s*C.w+B.w*.012*q;p.y+=d;p.z-=abs(d)*.25;}
 else if(aF>2.5&&aF<3.5){vec3 v=p-E;v=putX(v,C.x*1.34*mix(1.,.3,smoothstep(.95,1.7,atan(v.y,v.z))))*(1.+.085*max(0.,C.x)*smoothstep(.75,1.05,atan(v.y,v.z)));p=putZ(v,s*C.y*.2*(1.-C.x*.7))+E;}
 else if(aF>3.5&&aF<4.5)p=putX(putY(p-E,D.x),D.y)+E;
 else if(aF>.5){
  vec3 e=p-E;float r=length(e);if(aF<1.5&&e.z>0.){float w=(1.-smoothstep(.069,.1,r))*(1.-smoothstep(-.45,-.1,e.y/r));p=putX(e,-.42*C.z*w)+E;}
  if(p.z>.03&&p.y<-.03){float u=clamp(p.x/.056,-1.,1.),T=mkT(u),L=mkB(u),h=T-L,ax=abs(p.x)/.056;
   float c=B.x-.1+.017*A.y*u*u+B.y*.012*u,T1=c+.003*cos(u*3.1),L1=T1-h*A.z,y=p.y;if(aF>4.5&&A.w<.99){y=mix(T-.001,y,A.w);p.z-=.012*(1.-A.w);}
   float f=1.-smoothstep(1.,2.1,ax),y1;if(y>T)y1=y+(T1-T)*f*(1.-smoothstep(0.,.05,y-T));else if(y>L)y1=T1-(T-y)*A.z;else y1=y+(L1-L)*f*(1.-smoothstep(0.,.085,L-y));
   if(ax>1.&&y<=T&&y>L)y1=y+(T1-T)*f;
   float x1=p.x*mix(1.,A.x,(1.-smoothstep(1.,2.3,ax))*(1.-smoothstep(.0,.05,max(y-T,L-y))));
   if(aF<1.5||aF>4.5)p.z+=clamp(mkZ(x1,y1)-mkZ(p.x,p.y),-.03,.03)*smoothstep(.03,.09,p.z);p.x=x1;p.y=y1;}
 }
 p.y+=D.z;return p;}
`;
// arah permukaan ikut muter bareng kelopak, dan kulit di sekitar mulut yang nutup dibikin rata lagi
export const MUKA_NORMAL = `#ifdef USE_SKINNING
if(aF>.5){mat4 FM=getBoneMatrix(${TULANG_MUKA}.);vec3 p=position;p.y-=FM[3].z;float s=p.x<0.?-1.:1.;
 if(aF>2.5&&aF<3.5)objectNormal=putZ(putX(objectNormal,FM[2].x*1.34),s*FM[2].y*.2*(1.-FM[2].x*.7));
 else if(aF<1.5&&p.z>.06){float u=clamp(p.x/.056,-1.,1.),T=mkT(u),d=max(max(p.y-T,mkB(u)-p.y),0.),w=(1.-smoothstep(.004,.03,d))*(1.-smoothstep(1.,1.7,abs(p.x)/.056))*(1.-smoothstep(.05,.6,FM[0].z))*.9,e=.004;
  vec3 n=normalize(vec3(-(mkZ(p.x+e,p.y)-mkZ(p.x-e,p.y))/(2.*e),-(mkZ(p.x,-.115+e)-mkZ(p.x,-.115-e))/(2.*e),1.));objectNormal=normalize(mix(objectNormal,n,w));}}
#endif`;
export const MUKA_MAIN = `if(aF>.5)transformed=mimik(position,getBoneMatrix(${TULANG_MUKA}.));`;
