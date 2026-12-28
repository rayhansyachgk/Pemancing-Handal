// Jendela hidup: isi ruangan, gorden, pot, kucing, orang lewat, dan pantulan langit dihitung di shader, tanpa bentuk tambahan.
import * as THREE from 'three';
import { GB, Laci, U } from './util.js';

const _n = new THREE.Vector3(), _p = new THREE.Vector3(), _c = new THREE.Vector3(), _m3 = new THREE.Matrix3();
// aW: posisi di kaca (m dari kiri, m dari bawah), lebar, tinggi. Lebar minus artinya kaca melingkar yang diulang tiap panel.
export class GBJendela extends GB {
  constructor() { super(); this.w = new Laci(); this.s = new Laci(); }
  add(g, color, m, o = {}) {
    const P = g.attributes.position, N = g.attributes.normal; super.add(g, color, m, o);
    _c.setFromMatrixPosition(m); _m3.getNormalMatrix(m); const bw = _p.copy(_c).applyMatrix4(this.base), sd = Math.abs(Math.sin(bw.x * 12.9898 + bw.y * 37.719 + bw.z * 78.233) * 43758.5453) % 1, L = [], muka = new Map(); let lengkung = 0, R = 0;
    for (let i = 0; i < P.count; i++) {
      _n.fromBufferAttribute(N, i).applyMatrix3(_m3).normalize(); _p.fromBufferAttribute(P, i).applyMatrix4(m).sub(_c); const h = Math.hypot(_n.x, _n.z), tx = h > .5 ? _n.z / h : 0, tz = h > .5 ? -_n.x / h : 0, k = Math.round(_n.x * 20) + ',' + Math.round(_n.y * 20) + ',' + Math.round(_n.z * 20), u = _p.x * tx + _p.z * tz, q = { u, v: _p.y, k, h, x: _n.x, z: _n.z }; R = Math.max(R, Math.hypot(_p.x, _p.z)); L.push(q);
      const e = muka.get(k); if (!e) muka.set(k, [u, u, _p.y, _p.y]); else { e[0] = Math.min(e[0], u); e[1] = Math.max(e[1], u); e[2] = Math.min(e[2], _p.y); e[3] = Math.max(e[3], _p.y); }
    }
    if (g.type === 'CylinderGeometry' && g.parameters?.openEnded) lengkung = 1; let y0 = 9e9, y1 = -9e9; if (lengkung) for (const q of L) { y0 = Math.min(y0, q.v); y1 = Math.max(y1, q.v); } const n = Math.max(4, Math.round(R * 2 * Math.PI / 2.4)), lb = R * 2 * Math.PI / n, uv = g.attributes.uv;
    for (let i = 0; i < L.length; i++) { const q = L[i], e = muka.get(q.k); this.s.push(sd); if (lengkung) this.w.push(uv.getX(i) * n * lb, q.v - y0, -lb, y1 - y0); else this.w.push(q.u - e[0], q.v - e[2], q.h > .5 ? e[1] - e[0] : 0, e[3] - e[2]); }
    return this;
  }
  build() { const g = super.build(); g.setAttribute('aW', new THREE.BufferAttribute(this.w.pas(), 4)); g.setAttribute('aSd', new THREE.BufferAttribute(this.s.pas(), 1)); return g; }
}

const GLSL = `
varying vec4 vW;flat varying float vSd;varying vec3 vPj,vNj;uniform float uNight,uTime,uSnow;uniform vec3 uSun;
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
vec3 pal(float s,vec3 a,vec3 b,vec3 c,vec3 d){return s<.25?a:s<.5?b:s<.75?c:d;}
// ruangan kotak di balik kaca. p: titik di kaca, d: arah pandang (x kanan, y atas, z ke dalam)
vec3 ruang(vec3 p,vec3 d,float W,float H,float s,float toko,float on){
 float x0=-.7,x1=W+.7,y0=toko>.5?-.1:-.85,y1=H+.35,D=toko>.5?3.4:2.7;vec3 tm=vec3(d.x>0.?(x1-p.x)/d.x:(x0-p.x)/min(d.x,-1e-4),d.y>0.?(y1-p.y)/max(d.y,1e-4):(y0-p.y)/min(d.y,-1e-4),D/d.z);float t=min(tm.x,min(tm.y,tm.z));vec3 q=p+d*t;
 vec3 wl=pal(h1(s+1.),vec3(.95,.82,.62),vec3(.72,.84,.78),vec3(.93,.72,.66),vec3(.7,.78,.9)),c;
 if(t==tm.z){c=wl;vec2 a=q.xy-vec2(W*.5,0.);
  if(toko>.5){float r=fract(q.y/.62),b=floor(q.y/.62),i=floor(q.x/.3+b*.37),k=h1(i+b*17.+s*31.);c*=.8;if(q.y<2.45){c=vec3(.42,.28,.18);if(r>.12&&r<.3+.55*k&&fract(q.x/.3+b*.37)>.12)c=pal(h1(k*9.),vec3(.88,.24,.18),vec3(1.,.72,.2),vec3(.24,.52,.78),vec3(.4,.68,.38));}}
  else{float j=h1(s+2.);if(j<.5){vec2 f=abs(a-vec2(-.3,1.25))-vec2(.42,.3);if(max(f.x,f.y)<0.)c=max(f.x,f.y)>-.06?vec3(.45,.27,.16):mix(vec3(.4,.65,.8),vec3(.9,.6,.4),smoothstep(.95,1.45,q.y));}
   else{vec2 f=abs(a-vec2(.35,.55))-vec2(.62,1.05);if(max(f.x,f.y)<0.){float b=floor(q.y/.42),r=fract(q.y/.42),i=floor(q.x/.09),k=h1(i+b*13.+s*7.);c=r<.12||r>.5+.42*k?vec3(.36,.22,.14):pal(k,vec3(.8,.3,.25),vec3(.95,.8,.5),vec3(.3,.5,.6),vec3(.5,.62,.4));}}
   if(q.y<.0+.18&&a.x<.1&&a.x>-1.3)c=pal(h1(s+5.),vec3(.7,.3,.28),vec3(.3,.5,.52),vec3(.85,.65,.35),vec3(.45,.4,.62));}}
 else if(t==tm.y)c=d.y>0.?vec3(.94,.9,.84):vec3(.58,.38,.24)*(.88+.12*step(.5,fract(q.x*2.5)));else c=wl*.8;
 vec3 lp=vec3(W*.5,H+.05,1.3);float l=length(q-lp);
 // lampu gantung
 vec3 v=lp-p;float b=dot(v,d),g=length(v-d*b);if(b<t&&g<.2)c=mix(vec3(.9,.6,.3),vec3(1.7,1.5,1.1),on);
 return c*mix(.34+.3*exp(-q.z*.9),1.35/(1.+l*l*.22),on)*mix(vec3(1.),vec3(1.12,.95,.72),on);}
vec4 kaca(vec3 P,vec3 N,vec3 col){
 float W=abs(vW.z),H=vW.w;vec2 u=vW.xy;float s=vSd;if(vW.z<0.){s=fract(s+floor(u.x/W)*.6180339);u.x=mod(u.x,W);}
 float day=1.-uNight;if(W<.38||H<.38)return vec4(col*mix(.8,1.,uNight),1.);
 vec3 T=normalize(vec3(N.z,0.,-N.x)),V=normalize(P-cameraPosition),d=vec3(dot(V,T),V.y,max(-dot(V,N),.02));float jr=distance(P,cameraPosition),aa=clamp(jr*.0016,.004,.2);
 float toko=step(1.85,H)*step(.45,h1(s*3.+.7)+step(2.3,H)*.4),fr=min(.07,W*.07);
 // kusen, lalu kaca masuk 9 cm supaya ada tebal dan bayangan dinding
 vec2 e=min(u,vec2(W,H)-u);float m=min(e.x,e.y);if(m<fr)return vec4(0.,0.,0.,-1.);
 vec2 g=u+d.xy/d.z*.09;vec2 eg=min(g,vec2(W,H)-g)-fr;float dl=min(eg.x,eg.y);if(dl<0.)return vec4(0.,0.,0.,H-fr-g.y<0.?-3.:-2.);
 float n=max(1.,floor(W/1.25+.5)),pn=W/n,bx=abs(mod(g.x+pn*.5,pn)-pn*.5);if(n>1.5&&g.x>pn*.5&&g.x<W-pn*.5&&bx<.028+aa*.3)return vec4(0.,0.,0.,-1.);
 float on=step(.12,col.r)*step(.16,h1(s+floor(uTime/47.+s*9.)*.31)),lit=on*uNight,hangat=step(.95,col.r);vec3 c;
 if(jr<75.){
  c=ruang(vec3(g,0.),d,W,H,s,toko,lit);
  // orang lewat di dalam
  if(h1(s+8.)<.4&&toko<.5){vec2 q=g+d.xy/d.z*1.35;float x=W*.5+sin(uTime*(.12+.1*s)+s*40.)*(W*.5+.9);vec2 a=q-vec2(x,H*.5-.05);float b=min(length(a*vec2(1.,1.))-.19,max(abs(a.x)-.2-.05*step(a.y,-.4),a.y+.18));if(b<0.)c=mix(c*.35,vec3(.16,.1,.09)+c*.12,.8);}
  // gorden, tirai gulung, atau tanpa apa-apa
  vec2 q=g+d.xy/d.z*.14;float j=h1(s+3.);vec3 k=pal(h1(s+4.),vec3(1.,.95,.86),vec3(.92,.45,.38),vec3(.35,.6,.66),vec3(.98,.78,.42));float gd=0.,f=.8+.2*sin(q.x*34.);
  if(toko<.5){if(j<.55){float w=W*(.13+.17*h1(s+6.));float y=q.y/H;w*=.72+.4*abs(y-.42);gd=step(min(q.x,W-q.x),w);if(H-q.y<.16){gd=1.;f=.72+.2*sin(q.x*26.);}}else if(j<.78){gd=step(H*(.35+.5*h1(s+7.)),q.y);f=.86+.1*step(.5,fract(q.y*9.));}else if(j<.86){gd=1.;}}
  if(gd>.5)c=k*f*mix(.62,.9,on*uNight)*mix(1.,.16+.95*on,uNight)*mix(vec3(1.),vec3(1.1,.9,.66),lit);
  // benda di ambang jendela
  if(H<2.2&&gd<.5){vec2 a=g+d.xy/d.z*.07-vec2(W*(.28+.44*h1(s+9.)),fr);float o=h1(s+10.);float br=mix(.75,.12+.55*on,uNight);
   if(o<.36){if(abs(a.x)<.085-.03*(.13-a.y)&&a.y<.14)c=vec3(.78,.38,.22)*br;for(int i=0;i<5;i++){float z=float(i);vec2 l=a-vec2((z-2.)*.055,.23+.05*h1(z+s*9.));if(length(l*vec2(1.2,.8))<.068)c=vec3(.28,.56+.08*z*.5,.24)*br;}}
   else if(o<.5){float w=sin(uTime*1.3+s*20.)*.03;float b=min(length((a-vec2(0.,.12))*vec2(1.,.72))-.1,length(a-vec2(.03,.27))-.068);b=min(b,max(abs(a.x-.03)-.062,abs(a.y-.33)-.04+abs(abs(a.x-.03)-.045)));b=min(b,length((a-vec2(-.15+w,.05))*vec2(.45,1.6))-.05);if(b<0.)c=(h1(s+11.)<.5?vec3(.93,.6,.28):vec3(.24,.22,.24))*br;}}
 }else c=mix(vec3(.3,.36,.4),mix(vec3(.05,.06,.1),vec3(1.,.78,.46)*(.7+.3*s),on),uNight);
 if(hangat<.5)c=mix(c,c*vec3(.8,.98,1.2),lit*.8);
 // bayangan kusen di kaca dan pantulan langit
 c*=.55+.45*smoothstep(0.,.22,H-fr-g.y);vec3 R=reflect(V,N);float F=.1+.62*pow(1.-clamp(d.z,0.,1.),2.6),az=atan(R.x,R.z)*6.,kt=.05+.2*h1(floor(az)+3.)*step(.3,h1(floor(az)));
 vec3 sky=mix(vec3(.82,.92,1.),vec3(.34,.62,.95),smoothstep(0.,.8,R.y));sky=mix(sky,vec3(1.),.6*smoothstep(.45,.75,sin(R.x*7.+R.y*9.)*.5+.5)*smoothstep(.05,.4,R.y));sky=mix(vec3(.42,.5,.52),sky,smoothstep(kt-.01,kt+.02,R.y));
 float gs=smoothstep(.42,.46,fract((g.x*.55+g.y)*.42+s))*smoothstep(.6,.56,fract((g.x*.55+g.y)*.42+s));
 c=mix(c,sky*mix(.92,.1,uNight),(F+gs*.13)*mix(1.,.55,uNight));c+=vec3(1.,.9,.7)*pow(max(dot(R,uSun),0.),350.)*1.6*day;
 c+=vec3(.86,.93,1.)*uSnow*.35*smoothstep(.16,.0,g.y-fr-.05*sin(g.x*5.+s*9.))*mix(1.,.3,uNight);
 return vec4(c,1.);}
`;
export function bahanJendela() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uNight: U.night, uTime: U.time, uSnow: U.snow, uSun: U.sunDir });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aW;attribute float aSd;varying vec4 vW;flat varying float vSd;varying vec3 vPj,vNj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=aW;vSd=aSd;vPj=(modelMatrix*vec4(position,1.)).xyz;vNj=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL).replace('#include <color_fragment>', `vec4 kj=kaca(vPj,normalize(vNj),vColor);vec3 ks=fract(vSd*7.)<.5?vec3(.97,.95,.9):vec3(.46,.29,.18);
 if(kj.a<0.)diffuseColor.rgb=ks*(kj.a<-2.5?.3:kj.a<-1.5?.58:1.);else diffuseColor.rgb=vec3(0.);`).replace('#include <emissivemap_fragment>', 'if(kj.a>0.)totalEmissiveRadiance+=kj.rgb;');
  };
  m.customProgramCacheKey = () => 'jendela'; return m;
}
