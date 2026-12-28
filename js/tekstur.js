// Tekstur permukaan bersama: satu tumpukan berisi kayu, batu, kain, genteng, tembok, rumput, tanah, dan lainnya.
// Isi piksel: r,g = kemiringan permukaan, b = terang (0,5 = tetap), a = topeng warna (lumut, karat, bunga).
import * as THREE from 'three';

const S = 512, N = 13, data = new Uint8Array(S * S * N * 4); for (let i = 0; i < data.length; i += 4) { data[i] = data[i + 1] = data[i + 2] = 128; }
export const TX = new THREE.DataArrayTexture(data, S, S, N);
TX.format = THREE.RGBAFormat; TX.wrapS = TX.wrapT = THREE.RepeatWrapping; TX.magFilter = THREE.LinearFilter; TX.minFilter = THREE.LinearMipmapLinearFilter; TX.generateMipmaps = true; TX.anisotropy = 4; TX.needsUpdate = true;
export const uTx = { value: TX };

export const TXGLSL = `
uniform mediump sampler2DArray uTx;
vec4 tx(vec2 uv,float l){return texture(uTx,vec3(uv,l));}
vec3 gN=vec3(0.);float gGl=0.;`;

// buka gambar jadi tumpukan; kalau gagal, dunia tetap jalan dengan permukaan polos
export async function muatTekstur() {
  try {
    const { default: b64 } = await import('./tekstur-data.js'), s = atob(b64.replace(/\s/g, '')), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    const im = await createImageBitmap(new Blob([u], { type: 'image/webp' })), cv = document.createElement('canvas'); cv.width = S * 4; cv.height = S; const c = cv.getContext('2d', { willReadFrequently: true });
    for (let l = 0; l < N; l++) {
      c.drawImage(im, 0, -l * S); const d = c.getImageData(0, 0, S * 4, S).data, o = l * S * S * 4;
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const k = o + (y * S + x) * 4, q = y * S * 4 + x; data[k] = d[q * 4]; data[k + 1] = d[(q + S) * 4]; data[k + 2] = d[(q + S * 2) * 4]; data[k + 3] = d[(q + S * 3) * 4]; }
      await new Promise(r => setTimeout(r));
    }
    im.close?.(); cv.width = cv.height = 0; TX.needsUpdate = true; return true;
  } catch (e) { console.warn('tekstur', e); return false; }
}
