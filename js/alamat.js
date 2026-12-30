// Alamat website. Yang dibuka pemain: BARU. Server main barengnya tetap di LAMA (Cloudflare Workers).
// Berkas ini jalan duluan sebelum game: pemain dari link lama dianter ke yang baru, simpanannya ikut dibawa.
export const BARU = 'pemancinghandal.pages.dev', LAMA = 'pemancing-handal.rayhansyachgk.workers.dev';
const SAVE = 'pemancing.save.', SET = 'pemancing.set', FOTO = 'pemancing.foto', CATAT = 'pemancing.pindahan', SLOT = ['auto', '1', '2', '3', '4', '5'], BATAS = 9e5; // panjang alamat yang masih diterima semua browser
export const PINTU = location.host === BARU ? `https://${LAMA}/dunia/` : new URL('dunia/', location.href).href.split('?')[0];
export const LOKET = PINTU.replace(/dunia\/$/, 'akun/'); // simpanan akun, satu server sama main bareng

const ambil = k => { try { return localStorage.getItem(k); } catch { return null; } }, urai = s => { try { return JSON.parse(s); } catch { return null; } };
const alir = async (b, C) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(C)).arrayBuffer());
export async function bungkus(o) { const b = await alir(JSON.stringify(o), new CompressionStream('gzip')); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
export async function buka(s) { const t = atob(s.replace(/-/g, '+').replace(/_/g, '/')); return JSON.parse(new TextDecoder().decode(await alir(Uint8Array.from(t, c => c.charCodeAt(0)), new DecompressionStream('gzip')))); }

// di link lama: kumpulin simpanan, terus pindah. Kalau alamat barunya nggak kebuka atau belum bisa nerima simpanan, main di sini aja
async function pindah() {
  try { const r = await fetch(`https://${BARU}/js/alamat.js`, { cache: 'no-store', signal: AbortSignal.timeout(5000) }); if (!r.ok || !(await r.text()).includes('function terima(')) return false; } catch { return false; }
  const o = { save: {}, set: ambil(SET), foto: urai(ambil(FOTO)) || [] }; for (const s of SLOT) { const d = ambil(SAVE + s); if (d) o.save[s] = d; }
  let h = ''; if (Object.keys(o.save).length) { try { h = await bungkus(o); while (h.length > BATAS && o.foto.length) { o.foto.length = Math.floor(o.foto.length * .7); h = await bungkus(o); } } catch (e) { console.warn('simpanan nggak kebawa', e); return false; } if (h.length > BATAS) return false; }
  location.replace(`https://${BARU}/${location.search}${h && '#pindah=' + h}`); return true;
}
// di alamat baru: simpanan yang lebih baru menang, yang udah pernah dibawa nggak ditimpa atau dihidupin lagi
export async function terima(teks, L = localStorage) {
  const o = await buka(teks), dulu = +L.getItem(CATAT) || 0; let akhir = dulu, n = 0;
  for (const s of SLOT) { const d = urai(o.save?.[s]); if (!d?.look || !(d.saved > dulu)) continue; akhir = Math.max(akhir, d.saved); const ini = urai(L.getItem(SAVE + s)); if (!ini || d.saved > ini.saved) { L.setItem(SAVE + s, JSON.stringify(d)); n++; } }
  if (n && !L.getItem(SET) && urai(o.set)) L.setItem(SET, o.set); L.setItem(CATAT, akhir); if (n && !L.getItem(FOTO) && Array.isArray(o.foto) && o.foto.length) try { L.setItem(FOTO, JSON.stringify(o.foto)); } catch {} return n;
}
export async function siapkan() {
  if (location.host === LAMA && location.hash !== '#uji' && top === window) return !await pindah();
  if (location.host === BARU && location.hash.startsWith('#pindah=')) { const t = location.hash.slice(8); history.replaceState(null, '', location.pathname + location.search); let asal = ''; try { asal = new URL(document.referrer).host; } catch {} if (asal === LAMA) try { await terima(t); } catch (e) { console.warn('simpanan lama nggak kebaca', e); } }
  return true;
}
