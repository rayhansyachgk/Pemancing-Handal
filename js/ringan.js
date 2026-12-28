// Mode ringan: buat komputer atau HP yang nggak kuat, termasuk browser yang menggambar pakai prosesor.
// Bentuk dunianya sama, cuma hitungan cahaya dan tekstur per titiknya dibikin jauh lebih pendek.
import * as THREE from 'three';
import { TXGLSL } from './tekstur.js';
import { MAT } from './util.js';

let nyala = false;
const WARNA = {
  permukaan: ['varying vec3 vNw;uniform float uSnow;', 'c=mix(c,vec3(.86,.9,.96),uSnow*smoothstep(.45,.75,vNw.y));'],
  polos: ['', ''],
  daun: ['varying float vM,vId;varying vec3 vL,vNw;uniform vec3 uLeaf;uniform float uBare,uSnow;uniform sampler2D uTex;', `if(vM>5.5){vec3 a=abs(vNw);float lf=texture2D(uTex,(a.y>a.x&&a.y>a.z?vL.xz:a.x>a.z?vL.zy:vL.xy)*.62).r;if(uBare>.01&&lf<.36+uBare*.42)discard;
 float up=smoothstep(-.35,.85,vNw.y);vec3 k=uLeaf*(.95+.2*vId);c*=mix(k*vec3(.66,.78,.86),k*vec3(1.16,1.1,.86),up)*(.42+.86*lf);c=mix(c,vec3(.9,.94,1.),uSnow*smoothstep(-.35,.15,vNw.y+(lf-.6)*.8));}`],
  tanah: ['varying float vG;varying vec3 vP;varying vec3 vNw;uniform vec3 uTint;uniform float uSnow;' + TXGLSL, `c=mix(c,c*uTint,vG);float b=tx(vP.xz*.34,vG>.4?6.:vP.y<1.5?11.:7.).b;c*=.5+.95*b;c*=1.-.32*smoothstep(.55,.0,vP.y);c*=1.-.25*smoothstep(.2,.42,1.-vNw.y);c=mix(c,vec3(.84,.89,.96)*(.9+.12*b),uSnow*smoothstep(.62,.86,vNw.y)*smoothstep(.25,.9,vP.y));`],
  rumput: ['#define TEGAK\nuniform float uSnow;uniform vec3 uTint;varying float vH;', 'c*=uTint;c=mix(c,vec3(.88,.92,.97),uSnow*smoothstep(-.12,.12,vH)*.94);'],
};
const pecahan = ([kepala, isi]) => `uniform vec3 diffuse;uniform vec3 emissive;uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <packing>
varying vec3 vNormal;
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
${kepala}
void main(){vec3 c=diffuse;
#if defined(USE_COLOR)||defined(USE_COLOR_ALPHA)||defined(USE_INSTANCING_COLOR)
c*=vColor.rgb;
#endif
${isi}
vec3 n=normalize(vNormal);
#if defined(DOUBLE_SIDED)&&!defined(TEGAK)
n*=gl_FrontFacing?1.:-1.;
#endif
vec3 l=ambientLightColor;
#if NUM_HEMI_LIGHTS>0
l+=getHemisphereLightIrradiance(hemisphereLights[0],n);
#endif
#if NUM_DIR_LIGHTS>0
l+=directionalLights[0].color*max(dot(n,directionalLights[0].direction),0.)*getShadowMask();
#endif
vec4 diffuseColor=vec4(c,opacity);vec3 outgoingLight=c*l*RECIPROCAL_PI+emissive;
#include <opaque_fragment>
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`;
function jenis(m, W) {
  if (!(m.isMeshPhongMaterial || m.isMeshLambertMaterial) || m.map || m.alphaTest || m.flatShading) return '';
  if (m === W.tMat) return 'tanah'; if (m === W.grass.material) return 'rumput'; const k = Object.hasOwn(m, 'customProgramCacheKey') ? m.customProgramCacheKey() : '';
  return k.startsWith('surf') ? 'permukaan' : k.startsWith('daun') ? 'daun' : k || Object.hasOwn(m, 'onBeforeCompile') ? '' : 'polos';
}
function bungkus(m, j) {
  const f = m.onBeforeCompile, k = m.customProgramCacheKey; m.userData.ringan = 1;
  m.onBeforeCompile = function (s, r) { f.call(this, s, r); if (nyala) s.fragmentShader = pecahan(WARNA[j]); };
  m.customProgramCacheKey = function () { return k.call(this) + (nyala ? '|ringan-' + j : ''); };
}
// nyalain atau matiin. Bahan baru dari kendaraan atau orang yang baru datang ikut lewat panggilan berikutnya
export function ringan(on, scene, W) {
  const ganti = on !== nyala; if (!ganti && !on) return; nyala = on; const L = new Set(Object.values(MAT)); scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) L.add(m); });
  for (const m of L) { if (m.isShaderMaterial) { if (m.fragmentShader.includes('RINGAN') && !!m.defines.RINGAN !== on) { if (on) m.defines.RINGAN = 1; else delete m.defines.RINGAN; m.needsUpdate = true; } continue; } let baru = 0; if (!m.userData.ringan) { const j = on && jenis(m, W); if (!j) continue; bungkus(m, j); baru = 1; } if (ganti || baru) m.needsUpdate = true; }
}
// nama kartu grafis yang dipakai browser. lambat: browsernya menggambar pakai prosesor, tanpa kartu grafis
export function kartuGrafis() {
  try { const gl = document.createElement('canvas').getContext('webgl2'); if (!gl) return { nama: '', lambat: false }; const e = gl.getExtension('WEBGL_debug_renderer_info'), n = String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); gl.getExtension('WEBGL_lose_context')?.loseContext(); return { nama: n.replace(/^ANGLE \([^,]+, /, '').replace(/ ?\(0x.*| Direct3D.*|, .*/, '').slice(0, 60), lambat: /swiftshader|llvmpipe|softpipe|basic render|software/i.test(n) }; } catch { return { nama: '', lambat: false }; }
}
