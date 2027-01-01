# PEMANCING HANDAL

Game mancing open world 3D (kamera TPS) dengan latar kampung dan kota di Jepang. Dibuat dengan Three.js, tanpa langkah build.

## Menjalankan
Butuh server lokal karena memakai ES module:

```
npx http-server -c-1 .
```

lalu buka alamat yang muncul di browser.

## Cara main
| Tombol | Fungsi |
| --- | --- |
| WASD / Shift / Spasi | jalan, lari, lompat |
| Mouse | putar kamera, klik kiri buat mancing. Pas jalan, kamera pindah sendiri ke belakang karakter (bisa dimatiin di Pengaturan, Kontrol) |
| F | tahan buat lempar kail, tekan pas pelampung tenggelam, tahan buat gulung |
| E | ngobrol, masuk toko, naik perahu |
| V | naik atau turun kendaraan |
| B, J, M | tas, buku catatan, peta |
| K | Support Developer |
| Esc | jeda |

Di HP semua tombol muncul di layar. Simpanan ada 5 slot plus autosave, disimpan di browser. Kalau masuk dengan Google, simpanannya juga ikut akun.

Tambahkan `#uji` di alamat buat mode tes: loop gambar berhenti dan fungsi permainan bisa dipanggil lewat `window.PH`.

## Main bareng di website
Versi website itu versi resmi: `alat/situs.mjs` menyalin game ke `situs/` dan mematikan `VERSI_TES`, jadi menu tes nggak ikut. Servernya Cloudflare Worker dengan satu Durable Object per dunia, maksimal 250 orang per dunia (`MAKS` di `js/protokol.js`).

- Dunia umum terbuka buat siapa aja. Dunia sendiri pakai kode, link undangannya `?dunia=KODE`.
- Jam, musim, dan cuaca sama buat semua orang di dunia itu, satu hari game 20 menit. Cerita, uang, dan simpanan tetap punya masing-masing, di browser masing-masing.
- Hasil tangkapan dihitung di browser pemain, server cuma mengecek batas wajarnya. Jadi lomba bareng belum kebal curang.

Coba di komputer sendiri: `npx wrangler dev`. Pasang: sambungkan repo ini di Cloudflare (Workers & Pages), setelannya sudah ada di `wrangler.jsonc`. Tiap ada perubahan di `main`, website ikut diperbarui.

## Akun Google
Login nggak wajib, ditawarin sebelum bikin karakter. Nyala kalau `KLIEN` di `js/akun-id.js` diisi Client ID (console.cloud.google.com, Google Auth Platform, tipe Web application, asal JavaScript `https://pemancinghandal.pages.dev`). Client ID bukan rahasia, dan client secret nggak dipakai.

- Server memeriksa kartu dari Google (`server/google.js`), terus nyimpen simpanan di satu Durable Object per akun (`server/simpanan.js`). Nama dan email nggak disimpan di server.
- Tiap slot punya nomor versi. Kalau slot yang sama berubah di dua perangkat, pemain yang milih, dan yang nggak dipilih dipindah ke slot kosong.
- Autosave dikirim paling sering 90 detik sekali, plus waktu game ditutup atau disembunyiin.
- Tes: `node --test server/akun.test.js`.

## Jumlah pemain per hari
`js/hadir.js` lapor sekali sehari waktu ada yang mulai main, `server/catatan.js` menghitungnya per hari (WIB). Yang disimpan cuma jumlahnya: pemain, pemain baru, HP atau komputer, dan yang main bareng. Versi Claude dan website percobaan nggak ikut dihitung.

- Laporan: `GET /hadir` di server main bareng dengan `Authorization: Bearer <kunci>`. Kuncinya nggak ada di repo, yang ada cuma sidiknya (`SIDIK` di `server/index.js`).
- Tes: `node --test server/catatan.test.js`.

## Aplikasi Android (APK)
`unduh/pemancing-handal.apk` itu pembungkus tipis: isinya membuka https://pemancinghandal.pages.dev lewat Chrome, layar penuh dan landscape. Jadi perubahan game langsung kebawa tanpa bikin APK baru, dan login Google tetap jalan (Google menolak login dari WebView).

Nomor versi game (`1.<nomor PR terakhir>`) diisi `alat/situs.mjs` tiap dipasang, muncul di menu utama dan tombol Download APK. Game yang lagi kebuka ngecek `versi.json` tiap 5 menit dan nawarin muat ulang kalau ada yang baru.

Bikin APK baru cuma kalau ikon, nama, alamat, atau isi `android/` berubah. Naikkan `versionCode` (pemain yang bungkusnya lama nanti lihat tombol "Perbarui aplikasi"), lalu:

```
cd android && KUNCI_APK=/alamat/kunci.properties gradle assembleRelease
cp app/build/outputs/apk/release/app-release.apk ../unduh/pemancing-handal.apk
```

Kuncinya nggak ada di repo ini. Harus kunci yang sama terus: kalau beda, HP nolak pembaruannya, dan sidik jarinya harus cocok dengan `.well-known/assetlinks.json`.

## Isi
- `index.html` halaman, gaya tampilan, dan wadah menu
- `js/data.js` ikan, umpan, joran, toko, warga, cerita, lomba, festival
- `js/world.js` tanah, sungai, danau, laut, langit, cuaca, tanaman
- `js/town.js` bangunan kampung dan kota, dermaga, titik interaksi
- `js/ramai.js` rumah tambahan, kios, lalu lintas, pengunjung, dan hewan
- `js/pemancing.js` pemancing lain yang datang, mancing, lalu pulang, di darat dan naik perahu
- Benda yang dibangun lewat `GB` otomatis padat (`catat` dan `PADAT` di `js/util.js`, `pasangPadat` di `js/world.js`). Yang boleh diinjak, misalnya bunga, dibungkus `catat(null, ...)`
- `js/peta.js` peta penuh, pencari rute, dan panah penunjuk jalan
- `js/umur.js` tahap umur dan bentuk badan pemain per level (anak 1, remaja 8, dewasa 20, tua 50)
- `js/char.js` karakter dan animasi
- `js/sculpt.js`: pemahat bentuk halus (SDF jadi mesh)
- `js/body.js`: kepala, rambut, baju, dan sepatu karakter
- `js/cloth.js`: bahan kain, kulit, rambut, dan mata
- `js/nature.js`: pohon, rumput, bunga, dan batu
- `js/vehicle.js`: bodi kendaraan dan hewan
- `js/models.js` ikan, joran, kendaraan, perahu, hewan
- `js/audio.js` musik dan efek suara
- `js/suara.js` suara warga (rekaman di `suara/`, daftar potongan di `js/suara-data.js`, cara bikinnya di `alat/suara/`)
- `js/life.js` jadwal warga, quest, lomba, cerita, rumah
- `js/fishing.js` mekanik mancing
- `js/player.js` gerak, kendaraan, perahu, kamera
- `js/ui.js`, `js/panels.js`, `js/studio.js` tampilan, toko, menu, pratinjau 3D
- `js/dukung.js` tombol Support Developer: isi nominal, QRIS dibikin ulang dengan nominal itu (pakai `vendor/qrcode.min.js`)
- `js/layar.js` landscape otomatis di HP, tombol Download APK
- `js/pembaruan.js` nomor versi di menu dan kabar kalau ada versi baru
- `js/main.js` loading, input, dan putaran utama
- `js/daring.js` main bareng: sambungan, pemain lain, obrolan, lomba bareng
- `js/laju.js` penjaga fps, `js/ringan.js` hitungan cahaya yang lebih pendek buat komputer atau HP yang nggak kuat (nyala sendiri)
- `js/akun.js` login Google dan simpanan online, `privasi.html` penjelasan datanya
- `js/protokol.js` aturan dan bentuk pesan yang dipakai game dan server
- `server/` server dunia bareng (`dunia.js` isinya, `index.js` pintu masuk Cloudflare)
- `alat/situs.mjs` pembuat versi website
- `test/` halaman untuk melihat model satu per satu
