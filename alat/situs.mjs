// Nyusun folder situs/ yang dipasang jadi website: versi resmi, tanpa Menu Tes. Kode aslinya nggak diubah.
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const akar = fileURLToPath(new URL('..', import.meta.url)), tuju = akar + 'situs/'; rmSync(tuju, { recursive: true, force: true }); mkdirSync(tuju);
for (const f of ['index.html', 'privasi.html', 'css', 'js', 'vendor', 'suara', 'ikon', 'unduh', '.well-known']) cpSync(akar + f, tuju + f, { recursive: true });
const v = tuju + 'js/versi.js', s = readFileSync(v, 'utf8'), b = s.replace('VERSI_TES = true', 'VERSI_TES = false'); if (!/VERSI_TES = false/.test(b)) throw new Error('Saklar VERSI_TES di js/versi.js nggak ketemu'); writeFileSync(v, b);
writeFileSync(tuju + '_headers', '/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n/suara/*\n  Cache-Control: public, max-age=86400\n/js/alamat.js\n  Access-Control-Allow-Origin: *\n/unduh/*.apk\n  Content-Type: application/vnd.android.package-archive\n  Content-Disposition: attachment; filename="pemancing-handal.apk"\n/.well-known/assetlinks.json\n  Content-Type: application/json\n/vendor/*\n  Cache-Control: public, max-age=86400\n');
console.log('situs/ siap');
