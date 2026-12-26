// Pahat bentuk halus: fungsi jarak (SDF) lalu dijadikan mesh, dipakai buat karakter kartun.
import { clamp, lerp } from './util.js';

export const len = Math.hypot;
// gabungan halus: k makin besar makin lumer sambungannya
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
export const ell = (x, y, z, rx, ry, rz) => { const k0 = len(x / rx, y / ry, z / rz), k1 = len(x / (rx * rx), y / (ry * ry), z / (rz * rz)); return k1 < 1e-6 ? -Math.min(rx, ry, rz) : k0 * (k0 - 1) / k1; };
export const rbox = (x, y, z, hx, hy, hz, r) => { const a = Math.abs(x) - hx + r, b = Math.abs(y) - hy + r, c = Math.abs(z) - hz + r; return len(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - r; };
// kapsul dari A ke B dengan jari-jari beda di tiap ujung
export const cap = (x, y, z, A, B, ra, rb) => { const bx = B[0] - A[0], by = B[1] - A[1], bz = B[2] - A[2], px = x - A[0], py = y - A[1], pz = z - A[2], h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)); return len(px - bx * h, py - by * h, pz - bz * h) - lerp(ra, rb, h); };
// profil bertitik kunci [[y, ...nilai]] turun, disambung halus
export function curve(keys) {
  const n = keys.length, m = keys[0].length; return (y, i = 1) => { if (y >= keys[0][0]) return keys[0][i]; if (y <= keys[n - 1][0]) return keys[n - 1][i]; let k = 0; while (y < keys[k + 1][0]) k++; const a = keys[Math.max(0, k - 1)][i], b = keys[k][i], c = keys[k + 1][i], d = keys[Math.min(n - 1, k + 2)][i], t = (keys[k][0] - y) / (keys[k][0] - keys[k + 1][0]); return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); };
}

// surface nets: f(x,y,z) negatif di dalam. box [x0,y0,z0,x1,y1,z1], h ukuran sel.
export function sculpt(f, box, h, o = {}) {
  const [x0, y0, z0, x1, y1, z1] = box, nx = Math.ceil((x1 - x0) / h) + 2, ny = Math.ceil((y1 - y0) / h) + 2, nz = Math.ceil((z1 - z0) / h) + 2, V = new Float32Array(nx * ny * nz).fill(1), id = (i, j, k) => i + nx * (j + ny * k), B = 4;
  // lewati blok yang jelas jauh dari permukaan
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const d = f(x0 + (i + 1.5) * h, y0 + (j + 1.5) * h, z0 + (k + 1.5) * h), far = Math.abs(d) > h * B * 1.35 + .012; for (let c = k; c < Math.min(nz, k + B); c++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++) V[id(a, b, c)] = far ? d : f(x0 + a * h, y0 + b * h, z0 + c * h);
  }
  const p = [], ix = [], map = new Int32Array(nx * ny * nz).fill(-1);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let n = 0, sx = 0, sy = 0, sz = 0, m = 0; const q = id(i, j, k); for (let c = 0; c < 8; c++) if (V[q + (c & 1) + nx * ((c >> 1 & 1) + ny * (c >> 2))] < 0) m |= 1 << c; if (!m || m === 255) continue;
    for (let a = 0; a < 3; a++) for (let c = 0; c < 8; c++) { if (c >> a & 1) continue; const e = c | 1 << a; if ((m >> c & 1) === (m >> e & 1)) continue; const v0 = V[q + (c & 1) + nx * ((c >> 1 & 1) + ny * (c >> 2))], v1 = V[q + (e & 1) + nx * ((e >> 1 & 1) + ny * (e >> 2))], t = v0 / (v0 - v1); sx += (c & 1) + (a === 0 ? t : 0); sy += (c >> 1 & 1) + (a === 1 ? t : 0); sz += (c >> 2) + (a === 2 ? t : 0); n++; }
    map[q] = p.length / 3; p.push(x0 + (i + sx / n) * h, y0 + (j + sy / n) * h, z0 + (k + sz / n) * h);
  }
  const quad = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (fl) ix.push(a, c, b, a, d, c); else ix.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const q = id(i, j, k), s = V[q] < 0; if (s !== V[q + 1] < 0) quad(map[q], map[q - nx], map[q - nx - nx * ny], map[q - nx * ny], !s); if (s !== V[q + nx] < 0) quad(map[q], map[q - nx * ny], map[q - 1 - nx * ny], map[q - 1], !s); if (s !== V[q + nx * ny] < 0) quad(map[q], map[q - 1], map[q - 1 - nx], map[q - nx], !s); }
  return finish(f, p, ix, o);
}
// rapatkan titik ke permukaan, hitung normal dan bayangan lekukan
export function finish(f, p, ix, o = {}) {
  const n = new Array(p.length), ao = new Array(p.length / 3), e = o.e || .0025, mv = o.mv || .012, g = [0, 0, 0]; const grad = (x, y, z) => { g[0] = f(x + e, y, z) - f(x - e, y, z); g[1] = f(x, y + e, z) - f(x, y - e, z); g[2] = f(x, y, z + e) - f(x, y, z - e); const l = len(g[0], g[1], g[2]) || 1; g[0] /= l; g[1] /= l; g[2] /= l; return l / (2 * e); };
  for (let i = 0; i < p.length; i += 3) { let x = p[i], y = p[i + 1], z = p[i + 2]; for (let q = 0; q < 2; q++) { const d = f(x, y, z), s = grad(x, y, z), m = clamp(d / Math.max(s, .5), -mv, mv); x -= g[0] * m; y -= g[1] * m; z -= g[2] * m; } grad(x, y, z); p[i] = x; p[i + 1] = y; p[i + 2] = z; n[i] = g[0]; n[i + 1] = g[1]; n[i + 2] = g[2]; const a = o.ao || f, r = o.aoR || .03, d1 = a(x + g[0] * r, y + g[1] * r, z + g[2] * r), d2 = a(x + g[0] * r * 2.4, y + g[1] * r * 2.4, z + g[2] * r * 2.4); ao[i / 3] = clamp(1 - .55 * clamp((r - d1) / r) - .35 * clamp((r * 2.4 - d2) / (r * 2.4)), .35, 1); }
  return { p, n, ix, ao };
}
