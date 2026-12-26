# PEMANCING HANDAL

Game mancing open world 3D (kamera TPS) dengan latar kampung dan kota di Jepang. Dibuat dengan Three.js, tanpa langkah build.

## Menjalankan
Butuh server lokal karena memakai ES module:

```
npx http-server -c-1 .
```

lalu buka alamat yang muncul di browser.

## Isi
- `index.html` halaman, gaya tampilan, dan wadah menu
- `js/data.js` ikan, umpan, joran, toko, warga, cerita, lomba, festival
- `js/world.js` tanah, sungai, danau, laut, langit, cuaca, tanaman
- `js/town.js` bangunan kampung dan kota, dermaga, titik interaksi
- `js/char.js` karakter dan animasi
- `js/models.js` ikan, joran, kendaraan, perahu, hewan
- `js/audio.js` musik dan efek suara
- `test/` halaman untuk melihat model satu per satu
