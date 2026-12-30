// Nyusun folder situs/ yang dipasang jadi website: versi resmi, tanpa Menu Tes. Kode aslinya nggak diubah.
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
const akar = fileURLToPath(new URL('..', import.meta.url)), tuju = akar + 'situs/'; rmSync(tuju, { recursive: true, force: true }); mkdirSync(tuju);
for (const f of ['index.html', 'privasi.html', 'css', 'js', 'vendor', 'suara', 'ikon', 'unduh', '.well-known']) cpSync(akar + f, tuju + f, { recursive: true });
// nomor versi: 1.<nomor PR terakhir yang di-merge>. Dibaca dari riwayat git, jadi naik sendiri tiap merge.
// Cloudflare cuma ngambil commit terakhir. Di main itu commit merge-nya, jadi cukup. Selain itu riwayatnya diambil dulu; kalau nggak bisa, pakai kode commit.
const git = (...a) => { try { return execFileSync('git', a, { cwd: akar, encoding: 'utf8', timeout: 30e3, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return ''; } };
const nomorPr = () => Math.max(0, ...[...git('log', '-60', '--format=%s').matchAll(/^Merge pull request #(\d+)|\(#(\d+)\)$/gm)].map(m => +(m[1] || m[2])));
const cabang = process.env.CF_PAGES_BRANCH || process.env.WORKERS_CI_BRANCH || 'main'; let pr = nomorPr(); if (!pr) { git('fetch', '--deepen=60', 'origin'); pr = nomorPr(); }
const versi = (pr ? '1.' + pr : git('rev-parse', '--short=7', 'HEAD').trim() || 'baru') + (cabang === 'main' ? '' : ' percobaan'), apk = +readFileSync(akar + 'android/app/build.gradle', 'utf8').match(/versionCode (\d+)/)[1];
const v = tuju + 'js/versi.js', s = readFileSync(v, 'utf8'), b = s.replace('VERSI_TES = true', 'VERSI_TES = false').replace("VERSI = ''", `VERSI = '${versi}'`).replace(/APK = \d+/, 'APK = ' + apk); if (!/VERSI_TES = false/.test(b) || !b.includes(`VERSI = '${versi}'`) || !b.includes('APK = ' + apk + ';')) throw new Error('Saklar VERSI_TES di js/versi.js nggak ketemu'); writeFileSync(v, b); writeFileSync(tuju + 'versi.json', JSON.stringify({ versi, apk }));
writeFileSync(tuju + '_headers', '/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n/suara/*\n  Cache-Control: public, max-age=86400\n/js/alamat.js\n  Access-Control-Allow-Origin: *\n/unduh/*.apk\n  Content-Type: application/vnd.android.package-archive\n  Content-Disposition: attachment; filename="pemancing-handal.apk"\n/.well-known/assetlinks.json\n  Content-Type: application/json\n/vendor/*\n  Cache-Control: public, max-age=86400\n');
console.log('situs/ siap, versi ' + versi);
