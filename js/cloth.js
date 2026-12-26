// Bahan karakter: kulit lembut, rambut mengkilap, mata bening, kain, dan gambar di baju.
import * as THREE from 'three';
import { U } from './util.js';
import { G } from './core.js';
import { MUKA_PARS, MUKA_NORMAL, MUKA_MAIN } from './muka.js';

const X0 = -.46, SX = .92, Y0 = .25, SY = .75; // daerah baju yang digambar, dalam meter
const GLSL = `
float ch(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float cn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ch(i),ch(i+vec2(1,0)),f.x),mix(ch(i+vec2(0,1)),ch(i+vec2(1,1)),f.x),f.y);}`;
function make(tex) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, metalness: 0 });
  m.onBeforeCompile = s => {
    s.uniforms.tCloth = { value: tex }; s.uniforms.uNight = U.night;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aMat;attribute vec3 aP0;varying float vM;varying vec3 vP;varying vec3 vN0;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=aMat;vP=aP0;vN0=normal;' + MUKA_MAIN).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + MUKA_NORMAL).replace('#include <skinning_pars_vertex>', '#include <skinning_pars_vertex>\n' + MUKA_PARS);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vM;varying vec3 vP;varying vec3 vN0;uniform sampler2D tCloth;uniform float uNight;float gM;float gR;' + GLSL)
      .replace('#include <color_fragment>', `#include <color_fragment>
 gM=floor(vM+.5);gR=.62;vec2 cq=abs(vN0.z)>abs(vN0.x)?vP.xy:vP.zy;
 if(gM==1.){gR=.75;diffuseColor.rgb*=.86+.2*cn(vec2(atan(vP.x,vP.z)*26.,vP.y*60.));}
 else if(gM==3.||gM==4.||gM==12.){gR=.92;float fw=clamp(1.-fwidth(cq.x+cq.y)*330.,0.,1.);float w=sin(cq.x*1500.)*sin(cq.y*1500.);diffuseColor.rgb*=1.+(gM==12.?.13:.06)*w*fw;diffuseColor.rgb*=.95+.1*cn(cq*46.);if(gM==12.)diffuseColor.rgb*=.9+.2*cn(vec2(cq.x*220.,cq.y*24.))*fw+.06;
  if(gM==4.){vec2 uv=vec2((vP.x-(${X0}))/${SX},(vP.y-${Y0})/${SY});vec2 dx=dFdx(uv)*vec2(.5,1.),dy=dFdy(uv)*vec2(.5,1.);if(vP.z<0.)uv.x=1.-uv.x;uv.x=clamp(uv.x,.004,.996)*.5+(vP.z<0.?.5:0.);vec4 t=textureGrad(tCloth,uv,dx,dy);t.rgb/=max(t.a,.004);diffuseColor.rgb=mix(diffuseColor.rgb,t.rgb*(.9+.1*cn(cq*46.)),t.a);}}
 else if(gM==5.){gR=.95;float a=abs(vN0.y)>.8?0.:atan(vP.x-sign(vP.x)*(abs(vP.x)>.2?.29:0.),vP.z);float f=clamp(1.-fwidth(a)*16.,0.,1.);diffuseColor.rgb*=mix(1.,.78+.3*smoothstep(-.6,.7,sin(a*64.)),f);}
 else if(gM==6.)gR=.5;
 else if(gM==7.){gR=.42;float st=cn(vec2(atan(vP.x,vP.z)*34.+vP.y*6.,vP.y*13.));float s2=cn(vec2(atan(vP.x,vP.z)*90.,vP.y*20.));diffuseColor.rgb*=.78+.3*st+.16*s2;}
 else if(gM==8.)gR=.08;else if(gM==9.)gR=.3;else if(gM==10.)gR=.35;else if(gM==11.)gR=.36;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=gR;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
 {vec3 V=normalize(vViewPosition);vec3 wn=normalize((vec4(normal,0.)*viewMatrix).xyz);float fr=pow(1.-clamp(dot(normal,V),0.,1.),3.);float day=1.-.72*uNight;vec3 dc=diffuseColor.rgb;
 #if NUM_DIR_LIGHTS>0
  float nl=dot(normal,directionalLights[0].direction);vec3 lc=directionalLights[0].color;
  if(gM==6.){reflectedLight.directDiffuse+=lc*dc*vec3(.95,.3,.2)*.075*smoothstep(-.45,.1,nl)*(1.-smoothstep(.2,.75,nl));}
  else reflectedLight.directDiffuse+=lc*dc*.035*smoothstep(-.5,.3,nl);
 #endif
  vec3 r=normalize((vec4(reflect(-V,normal),0.)*viewMatrix).xyz);vec3 env=mix(vec3(.30,.27,.22),vec3(.72,.86,1.),smoothstep(-.35,.5,r.y));float box=smoothstep(.62,.8,r.y)*smoothstep(-.75,-.1,r.x);
  float gl=gM==8.?1.:gM==11.?.55:gM==7.?.4:gM==6.?.3:gM==10.?.4:.12;float F=.04+.5*fr;
  reflectedLight.indirectSpecular+=env*F*gl*day+vec3(1.)*box*day*(gM==8.?.16:gM==11.?.07:gM==7.?.045*dc.r+.018:gM==6.?.02:0.);
  if(gM==7.){float b=wn.y*.8+dot(V,normal)*.2;reflectedLight.indirectSpecular+=(dc*1.3+.03)*exp(-pow((b-.52)*5.2,2.))*(.35+.9*cn(vec2(atan(vP.x,vP.z)*40.,1.)))*.42*day;}
  reflectedLight.indirectDiffuse+=dc*fr*(gM==6.?vec3(.5,.36,.32):vec3(.34,.38,.44))*day;
  if(gM==9.)reflectedLight.indirectDiffuse+=dc*.75;}`);
  };
  m.customProgramCacheKey = () => 'orang'; return m;
}
const mats = new Map();
export function clothMat(top, bot, hi) {
  const k = [top.kind, top.c, top.c2, top.stripe || 0, top.prize || 0, hi ? 1 : 0].join(); let m = mats.get(k); if (m) return m; const S = (hi ? 1024 : 512) >> (G.set?.gfx === 'rendah' ? 1 : 0), cv = document.createElement('canvas'); cv.width = S * 2; cv.height = S; paint(cv.getContext('2d'), top, S); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.premultiplyAlpha = true; m = make(t); mats.set(k, m); return m;
}
function paint(x, top, S) {
  const K = top.kind, c2 = top.c2 || '#fff'; for (const back of [0, 1]) {
    x.save(); x.beginPath(); x.rect(back * S, 0, S, S); x.clip(); x.translate(back * S, S); x.scale(S / SX, -S / SY); x.translate(-X0, -Y0); const L = (p, w, c, dash) => { x.strokeStyle = c; x.lineWidth = w; x.setLineDash(dash || []); x.lineCap = 'round'; x.beginPath(); p.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.stroke(); };
    const text = (t, px, py, h, c, f = 'Dela Gothic One') => { x.save(); x.translate(px, py); x.scale(h / 100, -h / 100); x.fillStyle = c; x.font = `100px "${f}", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 0, 0); x.restore(); };
    const fish = (px, py, s, c, e) => { x.fillStyle = c; x.beginPath(); x.ellipse(px, py, s, s * .55, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(px - s * .8, py); x.lineTo(px - s * 1.6, py + s * .6); x.lineTo(px - s * 1.4, py); x.lineTo(px - s * 1.6, py - s * .6); x.fill(); x.fillStyle = e; x.beginPath(); x.arc(px + s * .5, py + s * .12, s * .13, 0, 7); x.fill(); };
    const arm = () => { for (const s of [1, -1]) { x.beginPath(); [[.098, 1.02], [.112, .93], [.126, .82], [.155, .772], [.39, .43], [.6, .43], [.6, 1.02]].forEach((q, i) => i ? x.lineTo(s * q[0], q[1]) : x.moveTo(s * q[0], q[1])); x.fill(); } }; if ((K === 'jacket' && !top.prize) || K === 'jersey') { x.fillStyle = c2; arm(); }
    const seam = 'rgba(0,0,0,.2)'; for (const s of [1, -1]) if (!['jinbei', 'happi'].includes(K)) L([[s * .1, .97], [s * .112, .93], [s * .126, .82]], .0022, seam);
    if (top.stripe) { x.fillStyle = c2; for (let y = .5; y < .93; y += .056) x.fillRect(-.5, y, 1, .026); }
    else if (K === 'tee') { x.globalAlpha = 1; if (!back) { fish(.006, .775, .042, c2, top.c); L([[-.045, .715], [-.02, .721], [.005, .715], [.03, .721], [.055, .715]], .005, c2); } }
    if (K === 'happi') { x.fillStyle = c2; for (let i = -9; i < 9; i++) { x.beginPath(); x.moveTo(i * .05, .43); x.lineTo(i * .05 + .025, .475); x.lineTo(i * .05 + .05, .43); x.fill(); } if (back) { x.beginPath(); x.arc(0, .775, .066, 0, 7); x.fill(); text('祭', 0, .775, .088, top.c); } }
    if (K === 'jinbei') { x.globalAlpha = .16; for (let i = -40; i < 40; i++) L([[i * .012, .4], [i * .012, 1]], .0022, i % 2 ? '#fff' : '#000'); x.globalAlpha = 1; }
    if (K === 'jacket' && !back && !top.prize) text('K', .075, .82, .062, c2); if (K === 'jacket' && back) { if (top.prize) { text('JUARA', 0, .83, .05, c2); text('DUNIA', 0, .77, .05, c2); } else { fish(.01, .8, .055, c2, top.c); text('KAWASEMI', 0, .72, .028, c2); } } if (top.prize && !back) { x.fillStyle = c2; x.fillRect(-.5, .7, 1, .022); text('1', .075, .82, .06, '#fff'); }
    if (K === 'hoodie') { if (!back) fish(.075, .84, .017, c2, top.c); else fish(.01, .74, .06, c2, top.c); }
    if (K === 'jersey') { x.fillStyle = c2; for (const s of [1, -1]) { x.beginPath(); x.moveTo(s * .2, .5); x.lineTo(s * .085, .5); x.lineTo(s * .125, .82); x.lineTo(s * .2, .82); x.fill(); } if (back) { text('07', 0, .74, .11, '#fff'); text('HANDAL', 0, .845, .034, c2); } else { text('HANDAL', 0, .78, .034, '#fff'); fish(.07, .845, .015, c2, '#fff'); L([[0, .95], [0, .86]], .005, '#d5dae0'); } }
    if (K === 'puffer') for (let i = 0; i < 6; i++) L([[-.5, .5 + i * .0924], [.5, .5 + i * .0924]], .004, 'rgba(0,0,0,.28)'); if (!['jinbei', 'happi', 'suit', 'labcoat', 'vest'].includes(K)) L([[-.4, .512], [.4, .512]], .0016, seam, [.006, .005]);
    x.restore();
  }
}
