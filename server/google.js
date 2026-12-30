// Periksa kartu masuk (ID token) dari Google: tanda tangannya asli, memang buat game ini, dan masih berlaku.
export const KUNCI = 'https://www.googleapis.com/oauth2/v3/certs';
const TERBIT = ['accounts.google.com', 'https://accounts.google.com'], LONGGAR = 60; // selisih jam yang masih dimaklumi, detik
const bita = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), urai = s => JSON.parse(new TextDecoder().decode(bita(s)));
let simpan = { url: '', habis: 0, ambil: 0, k: new Map() };
async function kunci(kid, url, jam) {
  if (simpan.url === url && jam < simpan.habis && simpan.k.has(kid)) return simpan.k.get(kid);
  if (simpan.url === url && jam - simpan.ambil < 30e3) return simpan.k.get(kid); // kid ngarang nggak boleh bikin kita nanya Google terus
  const r = await fetch(url); if (!r.ok) throw new Error('kunci Google nggak keambil: ' + r.status); const umur = +/max-age=(\d+)/.exec(r.headers.get('cache-control') || '')?.[1] || 3600, k = new Map();
  for (const j of (await r.json()).keys || []) if (j.kty === 'RSA' && (!j.alg || j.alg === 'RS256')) k.set(j.kid, await crypto.subtle.importKey('jwk', { kty: j.kty, n: j.n, e: j.e, alg: 'RS256', ext: true }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']));
  simpan = { url, habis: jam + umur * 1e3, ambil: jam, k }; return k.get(kid);
}
// hasilnya isi kartu kalau sah, null kalau nggak
export async function periksa(token, klien, { url = KUNCI, jam = Date.now() } = {}) {
  if (!klien || typeof token !== 'string' || token.length > 4096) return null; const b = token.split('.'); if (b.length !== 3) return null;
  let h, p, s; try { h = urai(b[0]); p = urai(b[1]); s = bita(b[2]); } catch { return null; } if (h?.alg !== 'RS256' || typeof h.kid !== 'string' || !p) return null;
  const k = await kunci(h.kid, url, jam); if (!k || !await crypto.subtle.verify('RSASSA-PKCS1-v1_5', k, s, new TextEncoder().encode(b[0] + '.' + b[1]))) return null;
  const d = jam / 1e3; if (p.aud !== klien || !TERBIT.includes(p.iss) || !(p.exp > d - LONGGAR) || p.iat > d + LONGGAR || typeof p.sub !== 'string' || !p.sub) return null; return p;
}
